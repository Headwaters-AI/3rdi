// What waits for the person's word on one state, in the order Home shows it: one at a time, the first at the
// bottom of the map until it is accepted or dismissed (#2840). Home, the yellow number and a face's N NEW all
// read this list, so they never disagree. Pure: nothing here reads or writes anything.
import type { Change, GoalInfo, Help } from '../types'

export type Eyebrow = 'CREATE GOAL' | 'UPDATE GOAL' | 'COMPLETE GOAL' | 'COMPLETE STEP' | 'EXPAND GOAL' | 'DEFINE PURPOSE' | 'UNBLOCK' | 'TASK'
  | 'CONNECT FEED' | 'AWAKEN ~ME' | '~ME IS AWAKE' | 'UPDATE FACE' | 'CREATE FACE' | 'CREATE TEAM'
export type Entry = {
  /** the same between two reads, so what is shown stays */
  id: string
  eyebrow: Eyebrow
  /** what it says, in a line */
  line: string
  /** accepting it opens JOIN: the account has never paid, and this needs a plan or credits */
  paid: boolean
  goal?: GoalInfo; change?: Change; help?: Help
}
/** one place in the agent's ranking ("what helps most now"): a step, a proposal or a proposed goal */
export type Pick = { key?: string; proposal?: string; goal?: string }
export type Hold = {
  goals: readonly GoalInfo[]; changes: readonly Change[]; steps: readonly Help[]; picks: readonly Pick[]
  /** what 3rdI itself offers (awakening ~me): it comes first among what the agent did not rank */
  own?: readonly Entry[]
  /** the one goal a never-paid account works on, null before it is chosen; undefined for an account that paid */
  working?: string | null
  /** the first task is behind them (done, rejected, or none was found): from then on, what needs a plan and what is free
   *  take turns, ~me's awakening first */
  begun?: boolean
  /** they know what ~me is and chose to go on without it for now: it waits behind all else, until its flower is pressed */
  later?: boolean
  /** the entry the person is looking at: it stays where it is, whatever the ranking says */
  open?: string | null
  /** whether the entry they looked at last needed a plan: the next one is of the other kind */
  openPaid?: boolean
}

const OFFER: Record<string, Eyebrow> = { connect_feed: 'CONNECT FEED', create_face: 'CREATE FACE', update_face: 'UPDATE FACE', create_team: 'CREATE TEAM' }
// what needs a plan whatever goal it is about: it changes several goals, or runs on our side
const ALWAYS_PAID = new Set<Eyebrow>(['EXPAND GOAL', 'DEFINE PURPOSE', 'AWAKEN ~ME', 'UPDATE FACE', 'CREATE FACE', 'CREATE TEAM'])
const ALWAYS_FREE = new Set<Eyebrow>(['CREATE GOAL', 'CONNECT FEED'])

/** it only marks one step, or a goal, as done (what comes with that, a wait that ends and a new detail, is part of it) */
const completes = (ch: Change): boolean => ch.says?.length === 1 && ch.says[0]!.changes.some(x => x.what === 'done') && ch.says[0]!.changes.every(x => ['done', 'unblock', 'detail'].includes(x.what))
/** why a step is done, to be read after "because": what happened, without the date or the word before its colon
 *  ("accepted on 21 May: the school took the deposit"), else the proposal's own reason */
export const becauseOf = (value: unknown, note?: string | null): string | null => {
  const v = typeof value === 'string' ? value.trim() : '', t = (/\s/.test(v) ? v.replace(/^[^:.]{1,40}:\s+(?=\S+\s)/, '') : note?.trim() ?? '')
    .replace(/^because\s+/i, '').replace(/([a-z0-9)]{3,}[.!?])\s+[A-Z].*$/s, '$1').replace(/[.\s]+$/, '')
  return t ? t.replace(/^(The|A|An|Your|You|It|Its|They|Their|He|She|His|Her|We|Our|This|That|There|Both|All|No|In|On|At)\b/, w => w.toLowerCase()) : null
}
export const eyebrowOf = (ch: Change): Eyebrow => ch.purpose ? 'DEFINE PURPOSE' : ch.broad ? 'EXPAND GOAL' : ch.task ? 'TASK'
  : OFFER[ch.kind] ?? (ch.kind === 'new_goal' ? 'CREATE GOAL' : completes(ch) ? ch.says[0]!.key === ch.goal ? 'COMPLETE GOAL' : 'COMPLETE STEP' : 'UPDATE GOAL')

/** would accepting it open JOIN? `goal`: the goal it is in */
export const needsPlan = (e: Eyebrow, goal: string | null | undefined, working: string | null | undefined): boolean =>
  working !== undefined && !ALWAYS_FREE.has(e) && (ALWAYS_PAID.has(e) || (working !== null && !!goal && goal !== working))

/** free and paid in turn, each kind in its own order; once one runs out the other goes on */
const inTurn = (xs: Entry[], paidFirst: boolean): Entry[] => {
  const free = xs.filter(x => !x.paid), paid = xs.filter(x => x.paid)
  return Array.from({ length: Math.max(free.length, paid.length) }, (_, i) => paidFirst ? [paid[i], free[i]] : [free[i], paid[i]]).flat().filter((x): x is Entry => !!x)
}

/** a proposed goal's entry, by its lasting id: a rename keeps it open, or skipped */
const goalId = (g: GoalInfo) => `goal:${g.id ?? g.key}`

/** a proposed team: what it is for, and who the agent suggests inviting, on a last line `Invite: a@x.org, b@x.org` */
export const teamOffer = (text: string | undefined): { about: string; invite: string[] } => {
  const m = /(?:^|\n)\s*invite:[ \t]*([^\n]*)\s*$/i.exec(text ?? '')
  return { about: (m ? text!.slice(0, m.index) : text ?? '').trim(), invite: m ? whoIn(m[1]!) : [] }
}
/** the emails and usernames in what was typed or proposed, each once */
export const whoIn = (s: string): string[] => [...new Set(s.split(/[\s,;]+/).map(x => x.replace(/^[<(]+|[>).]+$/g, '').replace(/^@/, '').toLowerCase())
  .filter(x => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(x) || /^[a-z0-9][a-z0-9_-]*$/.test(x)))]

export function hopper(h: Hold): Entry[] {
  const goalOfStep = (k: string) => h.goals.find(g => !g.proposed && g.waits.some(w => w.what === k))?.key
  const proposed = h.goals.filter(g => g.proposed).map((g): Entry => ({ id: goalId(g), eyebrow: 'CREATE GOAL', line: g.key, paid: false, goal: g }))
  const changes = h.changes.filter(c => c.applies).map((c): Entry => {
    const e = eyebrowOf(c)
    return { id: `prp:${c.id}`, eyebrow: e, line: c.offer ?? c.broad?.into ?? c.task?.key ?? c.what, paid: needsPlan(e, c.goal, h.working), change: c }
  })
  const steps = h.steps.map((s): Entry => ({ id: `step:${s.key}`, eyebrow: 'UNBLOCK', line: s.do, paid: needsPlan('UNBLOCK', goalOfStep(s.key), h.working), help: s }))
  const all = new Map([...(h.own ?? []), ...proposed, ...changes, ...steps].map(e => [e.id, e]))
  const named = new Map(h.goals.map(g => [g.key, goalId(g)]))      // the agent ranks a goal by its name
  const ranked = h.picks.map(p => all.get(p.proposal ? `prp:${p.proposal}` : p.goal ? named.get(p.goal) ?? '' : `step:${p.key ?? ''}`)).filter((e): e is Entry => !!e)
  // a Set keeps the first place each has: the agent's ranking, then the rest as they came
  let out = [...new Set([...ranked, ...all.values()])]
  // what is open stands apart: what follows it is of the other kind
  const turns = (xs: Entry[]): Entry[] => { const now = xs.find(e => e.id === h.open); return [...(now ? [now] : []), ...inTurn(xs.filter(e => e !== now), !(now?.paid ?? h.openPaid))] }
  if (h.working !== undefined) out = h.begun ? turns([...new Set([...(h.later ? [] : h.own ?? []), ...out])]) : [...out.filter(e => !e.paid), ...out.filter(e => e.paid)]
  if (h.later) out = [...out.filter(e => !h.own?.includes(e)), ...out.filter(e => h.own?.includes(e))]
  // a team comes right before the goal it was proposed for, so the goal can then go to it. Not where it needs a plan:
  // the goal does not wait for one
  for (const t of out.filter(e => e.eyebrow === 'CREATE TEAM' && !e.paid)) {
    const i = out.findIndex(e => e.goal && e.goal.key === t.change?.goal)
    if (i >= 0 && out.indexOf(t) > i) { out = out.filter(e => e !== t); out.splice(i, 0, t) }
  }
  const open = h.open ? out.find(e => e.id === h.open) : undefined
  return open ? [open, ...out.filter(e => e !== open)] : out
}
