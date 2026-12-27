// VIEW: a goal's map in the browser, on this machine only. 3rdI holds a small server (view/server.mjs), sends
// it the goals it reads anyway, and passes what the person writes there to this chat.
import type { Hook } from 'claude-code'
import { atom, read, update } from 'claude-code'
import type { GoalInfo, Help } from '../types'
import { hwPath } from './cli'
type Api = Parameters<Hook<'ui.focus'>>[0]
type Premise = { type: string; key: string; number: string | null; parent: string | null; truth: string; op: string | null; needs?: unknown; value?: unknown; description?: string | null; updated_at?: string | null }
/** a step as the page draws it. `at` is its place in the tree (g.2.1): a nameless group has a place and no number */
export type ViewNode = { at: string; number: string | null; key: string; op: string | null; truth: string; group?: boolean; agent?: boolean; why?: string; value?: string; when?: string | null }
export type ViewGoal = { id: string; state: string; key: string; updated: string; nodes: ViewNode[]; purpose?: boolean; next?: Help[] }
// purpose: its state's, with every goal there under it. next: what helps most now that is in it, best first (absent until known)
type Said = { who: 'you' | 'agent' | 'note'; goal: string; step?: string; text: string }

// what a step needs, as written: "(x and y) or z" keeps its nameless group
type Need = string | { op: 'and' | 'or'; of: Need[] }
const needOf = (x: unknown): Need | null => {
  if (typeof x === 'string') return x
  if (!x || typeof x !== 'object') return null
  for (const op of ['and', 'or'] as const) {
    const of = (x as Record<string, unknown>)[op]
    if (Array.isArray(of)) return { op, of: of.map(needOf).filter((n): n is Need => n !== null) }
  }
  return null
}
const textOf = (v: unknown): string => v == null ? '' : typeof v === 'string' ? v : typeof v === 'object' ? ('draft' in v ? '' : JSON.stringify(v)) : String(v)

/** a state's goals as the page draws them, from its items and the goals 3rdI made of them */
export const viewOf = (state: string, items: readonly Premise[], goals: readonly GoalInfo[]): ViewGoal[] => goals.filter(x => !x.proposed).map(x => {
  const drawn = new Map(x.nodes.map(n => [n.key, n])), item = new Map(items.filter(p => p.type === 'premise' && drawn.has(p.key)).map(p => [p.key, p]))
  const nodes: ViewNode[] = [], placed = new Set<string>()
  const step = (key: string, at: string) => {
    const n = drawn.get(key)!, p = item.get(key)
    placed.add(key)
    const node: ViewNode = { at, number: n.number, key, op: n.op ?? null, truth: p?.truth === 'refuted' ? 'refuted' : n.truth,
      ...(n.sprite ? { agent: true } : {}), why: p?.description ?? '', value: textOf(p?.value), when: p?.updated_at ?? null }
    nodes.push(node)
    const kids = [...item.values()].filter(k => k.parent === key).map(k => k.key)
    const need = needOf(p?.needs), all: Need[] = need && typeof need !== 'string' ? need.of : need ? [need] : []
    if (need && typeof need !== 'string') node.op = need.op
    const named = (y: Need): string[] => typeof y === 'string' ? [y] : y.of.flatMap(named)
    const said = new Set(all.flatMap(named))
    lay([...all, ...kids.filter(k => !said.has(k))], at)
  }
  const lay = (of: Need[], at: string) => {
    let i = 0
    for (const y of of) {
      if (typeof y === 'string') { if (drawn.has(y) && !placed.has(y)) step(y, `${at}.${++i}`); continue }
      const here = `${at}.${++i}`, from = nodes.length
      // steps needed together are one sheet with no name; "any one of" is a step of its own, as it has ways to be reached
      const node: ViewNode = { at: here, number: null, key: y.op === 'or' ? 'any one of these' : '', op: y.op, truth: 'open', ...(y.op === 'and' ? { group: true } : {}) }
      nodes.push(node)
      lay(y.of, here)
      const mine = nodes.slice(from + 1).filter(n => n.at.split('.').length === here.split('.').length + 1)
      if (!mine.length) { nodes.splice(from); i--; continue }
      if (y.op === 'and' ? mine.every(n => n.truth === 'proved') : mine.some(n => n.truth === 'proved')) node.truth = 'proved'
    }
  }
  step(x.key, 'g')
  return { id: `${state} ${x.key}`, state, key: x.key, updated: x.updated ?? '', nodes, ...(x.goals ? { purpose: true } : {}) }
})

/** what goes to the chat for words written about a step on the page */
export const sayText = (g: ViewGoal | string[], at: string | null, text: string): string => {
  const said = (about: string) => `[3rdI discuss] I want to discuss ${about}. I wrote this on its page in the browser, where your answer shows too.\n===\n${text}`
  // the page of all the goals, no step pressed: the states they are in
  if (Array.isArray(g)) return said(`my goals (${g.length === 1 ? 'state' : 'states'} ${g.join(', ')})`)
  // a nameless group is spoken of by the step it is under
  let n = g.nodes.find(x => x.at === (at ?? 'g'))
  while (n && !n.number) { const up = n.at.split('.').slice(0, -1).join('.'); n = g.nodes.find(x => x.at === up) }
  const about = !n || n.at === 'g' ? `${g.purpose ? 'my purpose' : 'the goal'} "${g.key}" (state ${g.state})` : `premise ${n.number} "${n.key}" of ${g.purpose ? 'my purpose' : 'the goal'} "${g.key}" (state ${g.state})`
  return said(about)
}

// where the page was served, kept across a reload of 3rdI: an open page finds the new server at the same address
const place = atom({ plugin: '3rdi', key: 'view' } as const, null)
const GOALS = new Map<string, ViewGoal[]>(), NEXT = new Map<string, Help[] | null>()
let child: Awaited<ReturnType<Api['process']['open']>>['token'] | null = null
let url: Promise<string | null> | null = null
let watch: string[] = []       // the states of the goals a page shows
let sent = '', chat: Said[] = [], asked: string | null = null

/** whether a state's goals are here to show: a reload of 3rdI forgets them until the state is read again */
export const viewKnows = (state: string) => GOALS.has(state)
/** the states a page in the browser shows: none when no page is open */
export const watched = () => watch

async function tell($: Api, o: { goals?: ViewGoal[]; chat?: Said[] }) {
  if (child) await $.process.send({ token: child, text: `${JSON.stringify(o)}\n` }).catch(() => undefined)
}
/** a goal with the next steps that are in it */
export const withNext = (x: ViewGoal, next?: Help[] | null): ViewGoal => next ? { ...x, next: next.filter(s => x.nodes.some(n => n.key === s.key)) } : x
async function tellGoals($: Api) {
  const goals = [...GOALS.values()].flat().sort((p, q) => q.updated.localeCompare(p.updated)).map(x => withNext(x, NEXT.get(x.state))), text = JSON.stringify(goals)
  if (child && text !== sent) { sent = text; await tell($, { goals }) }
}
/** a state was read: its goals, and to the page when it is open */
export async function viewRead($: Api, state: string, items: readonly Premise[], goals: readonly GoalInfo[]) {
  GOALS.set(state, viewOf(state, items, goals))
  await tellGoals($)
}
/** a state's next steps were chosen again */
export async function viewNext($: Api, state: string, next: Help[] | null) {
  NEXT.set(state, next)
  await tellGoals($)
}
async function heard($: Api, m: { watch?: { states: string[] } | null; say?: { id: string; at: string | null; text: string } }) {
  if ('watch' in m) watch = m.watch?.states ?? []
  const text = m.say?.text?.trim(), id = m.say?.id, g = [...GOALS.values()].flat().find(x => x.id === id)
  if (!text || !id || (!g && id !== 'goals')) return
  chat = [...chat, { who: 'you' as const, goal: id, step: g?.nodes.find(n => n.at === m.say!.at && n.at !== 'g')?.key, text }].slice(-60)
  await tell($, { chat })
  // into the running turn when there is one, else a turn of its own
  const r = await $.prompt.submit({ text: sayText(g ?? watch, m.say!.at, text), asUser: true, wait: false }).catch(() => null)
  if (r && r.drop === undefined) { asked = id; return }
  chat = [...chat, { who: 'note' as const, goal: id, text: 'It did not reach Claude Code. Try again.' }]
  await tell($, { chat })
}
/** the chat's turn ended: its answer, on the page that asked */
export async function viewAnswer($: Api, e: { answer: string; agentId?: string }) {
  if (!asked || e.agentId) return
  chat = [...chat, { who: 'agent' as const, goal: asked, text: e.answer.trim() || 'It stopped before it answered.' }].slice(-60)
  asked = null
  await tell($, { chat })
}
async function listen($: Api, token: NonNullable<typeof child>, ready: (u: string | null) => void) {
  let buf = ''
  try {
    for (;;) {
      const p = await $.process.read({ token })
      if ('exit' in p) break
      if (p.stream !== 'stdout' || !('text' in p)) continue
      buf += p.text
      for (let i = buf.indexOf('\n'); i >= 0; i = buf.indexOf('\n')) {
        const m = JSON.parse(buf.slice(0, i)) as { url?: string; port?: number; token?: string }
        buf = buf.slice(i + 1)
        if (m.url) { await update($, place, () => ({ port: m.port!, token: m.token! })); ready(m.url) }
        else void heard($, m as Parameters<typeof heard>[1]).catch(() => undefined)
      }
    }
  } catch { /* the child went away */ }
  ready(null)
  if (child === token) { child = null; url = null; watch = []; sent = '' }
}
async function serve($: Api): Promise<string | null> {
  // node from beside hwai when it is there: an app's PATH may not have it
  const dir = (await hwPath($)).replace(/\/?[^/]*$/, '')
  const { token } = await $.process.open({ argv: ['sh', '-c', 'PATH="$1:$PATH" exec node "$2"', 'sh', dir || '/usr/local/bin', `${$.plugin.root}/view/server.mjs`] })
  child = token; sent = ''
  const up = new Promise<string | null>(ready => { void listen($, token, ready) })
  await $.process.send({ token, text: `${JSON.stringify((await read($, place)) ?? {})}\n` })
  await tellGoals($)
  return up
}
/** the page's address, its server started when it is not up */
export function viewUrl($: Api): Promise<string | null> {
  url ??= serve($).catch(() => { url = null; return null })
  return url
}
/** after a reload of 3rdI: the server again, when a page was served in this session */
export async function viewBack($: Api) { if (await read($, place)) await viewUrl($) }
/** a goal, or a purpose with its goals round it, in the browser */
export async function openView($: Api, state: string, key: string | null): Promise<boolean> {
  const at = await viewUrl($)
  if (!at) return false
  const link = `${at}#${key === null ? 'goals' : encodeURIComponent(`${state} ${key}`)}`   // no key: every goal at once
  for (const app of ['open', 'xdg-open']) {
    try { if ((await $.process.run([app, link], { timeoutMs: 10_000 })).exitCode === 0) return true } catch { /* not on this machine */ }
  }
  return false
}
