import { test, expect } from 'claude-code/testing'
import { APP0, AT_BOTTOM, addSource, afterPulls, deleteTeam, draw, feedDone, goalsOf, loadTeams, poll, sendDraft, loadFeeds, resetApp, stateFor, toBlocked } from '../hooks/app'
import { connectorGuard } from '../hooks/register'

const flat = (rows: any[]): string => rows.map(r => r.map((x: any) => x.block ? flat(x.block.rows) : x.input ? x.input.value : x.t).join('')).join('\n')
const spans = (rows: any[]): any[] => rows.flatMap(r => r.flatMap((x: any) => x.block ? spans(x.block.rows) : [x]))
const ada = { alias: 'me', name: 'Ada', state: 'fs_s', attributes: { age: '34', gender: 'woman' } }
const row = (feed: string, o: any = {}) => ({ feed, title: feed.replace(/^\w/, c => c.toUpperCase()), blurb: '', problem: null, status: 'connected', phase: 0, pct: 0, note: '', modes: ['read'], due: true, ...o })
const faces = (sid: string) => [{ alias: 'me', name: 'Ada', specialty: '', stateId: sid, shared: [], goals: [] }, { alias: 'ben', name: 'Ben', specialty: '', stateId: `${sid}_ben`, shared: [], goals: [] }]
const DROP = 'the pull stopped: HTTP 0: Could not reach https://api.headwaters.ai (UND_ERR_SOCKET) for /v1/x.'
function world(sid: string, a: any, o: any = {}) {
  const w: any = { held: { app: { ...APP0, stage: 3, page: 'home', stateId: sid, faces: faces(sid), feedsLoaded: true, about: { name: 'Ada', age: '34', gender: 'woman' }, free: false, ...a }, me: 'ada' }, n: 1,
    kept: o.kept ?? {}, calls: [] as string[], stdin: [] as string[], limits: [] as number[], asked: [] as any[], spawned: [] as any[], agents: o.agents ?? [], stopped: [] as string[] }
  const $: any = {
    state: { get: async (r: any) => ({ value: w.held[r.key], version: w.n }), set: async (r: any, v: any, x: any) => { if (x?.ifVersion !== undefined && x.ifVersion !== w.n) return { isSet: false }; w.held[r.key] = v; w.n++; return { isSet: true } } },
    ui: { invalidate: () => undefined, toast: () => undefined, scroll: async () => undefined, open: async () => ({ isPlaced: true }), focus: async () => ({}), status: () => undefined, panes: async () => [], copy: async () => ({ isCopied: true }) },
    store: { get: async (k: string, x?: any) => x?.isVersioned ? { value: w.kept[k], version: 1 } : w.kept[k], set: async (k: string, v: any) => { w.kept[k] = JSON.parse(JSON.stringify(v)); return { isSet: true } }, delete: async (k: string) => { delete w.kept[k] } },
    clock: { sleep: async () => undefined }, session: { id: async () => o.session ?? 'S1' },
    tool: { list: async () => [], call: async (x: any) => { w.stopped.push(x.task_id); return { result: {} } } },
    agent: { list: async () => w.agents, spawn: async (x: any) => { w.spawned.push(x); const id = `ag_${sid}_${w.spawned.length}`; w.agents.push({ id, status: 'running', description: x.description }); return { agentId: id } } },
    model: { complete: async (x: any) => { w.asked.push(x); return o.model ? o.model(x, w) : sorts(x) } },
    process: { run: async (x: any, init: any) => {
      const v: string[] = Array.isArray(x) ? x : x.argv
      const out = (stdout: string, exitCode = 0) => ({ exitCode, stdout, stderr: '' })
      if (v[0] === 'sh') return out(/installed_plugins/.test(v[2] ?? '') ? JSON.stringify({ plugins: { 'headwaters-ai@x': [{ installPath: '/s', version: '9.9.9' }] } }) + '\n---\n' : '/bin/hwai')
      if (v[0] === 'test') return out('')
      if (!v[0]!.endsWith('hwai')) return out('')
      const args = v.slice(1, -1); w.calls.push(args.join(' '))
      if (init?.stdin !== undefined && args[0] === 'feed:pull') w.stdin.push(init.stdin)
      if (args.includes('--plan')) w.limits.push(init.timeoutMs)
      const r = await o.hw?.(args, w)
      if (r === 'TIMEOUT') throw new Error('timed out')
      if (typeof r === 'string') return { exitCode: 2, stdout: '', stderr: `Error: ${r}` }
      const d: Record<string, unknown> = { 'account:balance': { is_active: true }, 'face:get': ada, 'feed:list': { feeds: (w.held.app.feeds ?? []).map((f: any) => ({ feed: f.feed, title: f.title, problem: null })) }, 'feed:status': { feeds: [] }, 'state:get': { data: [] } }
      return out(JSON.stringify(r ?? d[args[0]!] ?? {}))
    } },
  }
  return { w, $, a: () => w.held.app, feed: (f: string) => w.held.app.feeds.find((x: any) => x.feed === f) }
}
const c = { focus: () => undefined, logout: async () => undefined } as any
const see = async ($: any) => (AT_BOTTOM.id = null, await draw($, c, 108, 'ada', 0, 48))
const settle = async (n = 300) => { for (let i = 0; i < n; i++) await Promise.resolve() }
// a plan of B batches of one conversation each, and a model that sorts them
const plan = (B: number) => ({ plan: 'p1', conversations: B, system: { route: 'R', separate: 'S', extract: 'E' }, batches: Array.from({ length: B }, (_, i) => ({ route: `### k${i} | x`, separate: [{ key: `k${i}`, text: 't' }], extract: [{ key: `k${i}`, text: 't' }] })) })
const sorts = (x: any) => ({ isAnswered: true, text: JSON.stringify(x.system === 'R' ? { routes: [{ key: 'C1', state: true, style: true }] } : x.system === 'E' ? { evidence: [{ kind: 'promise' }] } : {}) })
const done = (n: number) => ({ feeds: [{ ok: true, summary: `Read ${n} items`, counts: { evidence: n } }] })
const connected = (feed: string) => (a: string[]) => a[0] === 'feed:status' ? { feeds: [{ feed, last_pull: '2026-01-01T00:00:00Z', every_seconds: 3600 }] } : undefined
const uploads = (w: any) => w.calls.filter((x: string) => x.includes('--apply'))
const pulls = (B: number, apply: (w: any) => unknown = () => done(B)) => (a: string[], w: any) => a[0] === 'feed:pull' ? a.includes('--plan') ? plan(B) : apply(w) : undefined

const edits = (w: any) => w.calls.filter((x: string) => x.startsWith('state:edit')).length
test('a draft goes out once, however often SEND is pressed; marking its step is what is tried again', async () => {
  let free: () => void = () => undefined, saves = false
  const x = world('fs_d1', {}, { hw: async (a: string[]) => a[0] === 'feed:release' ? (await new Promise<void>(ok => { free = ok }), {}) : a[0] === 'state:edit' && !saves ? 'The server did not answer.' : undefined })
  const go = () => sendDraft(x.$, c, 'fs_d1', 'the reply is sent', 'mail-draft:1'), sent = () => x.w.calls.filter((y: string) => y.startsWith('feed:release')).length
  const first = go(); await settle(); await go()
  expect(sent()).toBe(1)
  free(); await first
  expect([sent(), edits(x.w), /It was sent/.test(x.a().error)]).toEqual([1, 1, true])
  saves = true; await go()
  expect([sent(), edits(x.w), x.a().error]).toEqual([1, 2, null])
})
test('a draft that did not go out can be sent again', async () => {
  let ok = false
  const x = world('fs_d2', {}, { hw: (a: string[]) => a[0] === 'feed:release' ? ok ? {} : 'Mail is not open.' : undefined })
  await sendDraft(x.$, c, 'fs_d2', 'k', 'mail-draft:2'); expect(edits(x.w)).toBe(0)
  ok = true; await sendDraft(x.$, c, 'fs_d2', 'k', 'mail-draft:2')
  expect([x.w.calls.filter((y: string) => y.startsWith('feed:release')).length, edits(x.w)]).toEqual([2, 1])
})
test('a source added on a face goes to that face', async () => {
  const add = async (openFace: string | null, type: string) => {
    const x = world('fs_a', { openFace, addSource: { type, from: 'file', path: '/x.txt', title: 'Notes', medium: 'essay', compile: 'later' } }), run = x.$.process.run, seen: string[][] = []
    x.$.process.run = async (v: any, i: any) => { if (v[0] === 'sh' && /face:(doc:create|upload)/.test(v[2])) { seen.push(v); return { exitCode: 0, stdout: '{"id":"d1"}', stderr: '' } } return run(v, i) }
    await addSource(x.$, c)
    // the face is the argument the command names
    const [, , cmd, , ...args] = seen[0]!, n = Number(/face:(?:doc:create|upload) "\$(\d)"/.exec(cmd!)![1])
    return args[n - 1]
  }
  expect([await add('ben', 'document'), await add('ben', 'thread'), await add(null, 'document')]).toEqual(['ben', 'ben', 'me'])
})
const T = { id: 'g1', name: 'Bakery', kind: 'team', members: [] }
test('a list of states that cannot be read empties no team, and makes no second state', async () => {
  const was = { id: 'g1', name: 'Bakery', faces: [], states: [{ id: 'fs_t', name: null }], goals: [], invite: null, manager: true, invites: [] }
  const x = world('fs_t1', { teams: [was] }, { hw: (a: string[]) => a[0] === 'group:list' ? [T] : a[0] === 'state:list' ? 'The server did not answer.' : undefined })
  await loadTeams(x.$, c); expect(x.a().teams[0].states).toEqual(was.states)
  x.w.held.app.teams = [{ ...was, states: [] }]
  expect('error' in await stateFor(x.$, 'team:g1')).toBe(true)
  const y = world('fs_t2', { teams: [{ ...was, states: [] }] }, { hw: (a: string[]) => a[0] === 'state:list' ? { data: [{ id: 'fs_there', team: 'g1' }] } : undefined })
  expect(await stateFor(y.$, 'team:g1')).toEqual({ sid: 'fs_there' })
  expect([...x.w.calls, ...y.w.calls].some((z: string) => z.startsWith('state:create'))).toBe(false)
  await deleteTeam(y.$, c, 'g1'); expect(y.w.calls.some((z: string) => z.startsWith('group:delete g1 --yes'))).toBe(true)
})
test('what an agent of ours may do through a connector: only what is known to read, and drafts at EDIT', async () => {
  let raw = 'not json', agents: any = async () => [{ id: 'ag', spawnedBy: '3rdi' }]
  const x = world('fs_g', {}); x.$.agent.list = () => agents(); x.$.process.run = async () => ({ exitCode: 0, stdout: raw, stderr: '' })
  const may = async (server: string, tool: string) => !(await connectorGuard(x.$, { tool: `mcp__${server}__${tool}`, agentId: 'ag' }))
  // what they allow cannot be read: nothing is assumed
  expect([await may('none', 'send_message'), await may('none', 'get_thread')]).toEqual([false, true])
  raw = JSON.stringify({ 'goals:connector:none': 'ask', 'goals:connector:some': 'settle', 'goals:connector:full': 'edit' })
  for (const y of ['get_thread', 'search_threads', 'notion-query-data-sources', 'get_draft', 'list_drafts', 'suggest_time']) expect([y, await may('none', y)]).toEqual([y, true])
  for (const y of ['send_message', 'create_draft', 'mark_thread_spam', 'notion-convert-page-to-skill', 'respond_to_event', 'something_new', 'search_and_delete']) expect([y, await may('none', y)]).toEqual([y, false])
  for (const [y, ok] of [['create_draft', true], ['update_draft', true], ['send_draft', false], ['delete_draft', false], ['send_message', false]] as const) expect([y, await may('some', y)]).toEqual([y, ok])
  expect([await may('full', 'send_message'), await may('no_feed', 'send_message')]).toEqual([true, true])
  // which agent it is cannot be read: held as one of ours. One the person started is theirs to direct
  agents = async () => { throw new Error('no list') }; expect(await may('none', 'send_message')).toBe(false)
  agents = async () => [{ id: 'ag', spawnedBy: 'user' }]; expect(await may('none', 'send_message')).toBe(true)
})
test('findings that come while another session writes the goals wait for it, and are lost by nobody', async () => {
  for (const [sid, workedIn, agents] of [['fs_w1', false, 1], ['fs_w2', true, 0]] as const) {
    const kept: any = { [`mapper:${sid}`]: { by: 'S9', until: Date.now() + 60_000 } }
    const x = world(sid, { feeds: [row('mail', { status: 'done', found: 2 })] }, { kept, hw: (a: string[]) => a[0] === 'state:get' ? { data: [{ key: 'the state reflects the feeds', type: 'premise', role: 'condition', status: workedIn ? 'verified' : 'open', truth: workedIn ? 'verified' : 'open' }] } : undefined })
    const at = { face: 'me', sid }
    await feedDone(x.$, 'mail', at); await afterPulls(x.$, c, at); await settle()
    expect([x.w.spawned.length, x.a().mapping]).toEqual([0, false])
    // the other one is done: looked at again, and written only when it had not worked these in
    delete kept[`mapper:${sid}`]
    await afterPulls(x.$, c, at); await settle()
    expect([sid, x.w.spawned.length]).toEqual([sid, agents])
    // an agent of this one is over before the next state is tried
    if (agents) { x.w.agents[0].status = 'completed'; await poll(x.$, c); await poll(x.$, c); await settle() }
  }
})
test("the band opens a team's step in its team, a face's in its face, and only Home before joining", () => {
  const x = { ...APP0, page: 'home', stage: 4, filter: 'home', account: { plan: 'connect', active: true } } as any
  const i = { state: 'fs_t', number: '1.2', key: 'k', goal: { number: '1', key: 'the bakery opens' } }
  const t = toBlocked(x, { ...i, face: null, team: 'g1' }), f = toBlocked(x, { ...i, face: 'ben' })
  expect([t.filter, t.openTeam, t.openFace, t.teamTab, t.selected]).toEqual(['teams', 'g1', null, 'goals', '1.2'])
  expect([f.openFace, f.openTeam ?? null, f.faceTab]).toEqual(['ben', null, 'goals'])
  expect(f.filter).toBe('faces')
})
test('a step shows what it holds: an answer, work given back; never "not yet", nor a draft as text', () => {
  const p = (key: string, number: string, value: any, o = {}) => ({ key, number, value, type: 'premise', role: 'condition', truth: 'open', status: 'open', parent: 'g', ...o })
  const [goal] = goalsOf('fs_s', [p('g', '1', 'not yet', { role: 'goal', parent: null }), p('a', '1.1', 'Written, in letter.md'), p('b', '1.2', { cost: 12 }), p('c', '1.3', { draft: 'mail-draft:1' }), p('d', '1.4', 'Not yet.')] as any)
  expect(goal!.nodes.map(n => n.value ?? null)).toEqual([null, 'Written, in letter.md', '{"cost":12}', null, null])
})
test('a feed list whose read was lost to a reload, or failed, is asked for again by the regular check', async () => {
  const lists = (x: any) => x.w.calls.filter((y: string) => y === 'feed:list').length
  for (const page of [{ stage: 1, page: 'feeds', addFeed: true }, { stage: 3, page: 'home' }]) {
    let down = true
    await resetApp(world('fs_none', {}).$)
    const x = world('fs_lost', { ...page, feedsLoaded: false, feeds: [] }, { hw: (a: string[]) => a[0] === 'feed:list' ? down ? 'The list could not be read.' : { feeds: [{ feed: 'mail', title: 'Mail', problem: null }] } : undefined })
    await poll(x.$, c); await settle(2000); expect([x.a().feedsLoaded, x.a().error, lists(x) > 0]).toEqual([false, 'The list could not be read.', true])
    down = false; await poll(x.$, c); await settle(2000); expect([x.a().feedsLoaded, x.a().error, x.a().feeds.map((f: any) => f.feed)]).toEqual([true, null, ['mail']])
  }
  // one still under way is waited for, never asked twice
  let free: () => void = () => undefined
  await resetApp(world('fs_none', {}).$)
  const y = world('fs_slow', { stage: 1, page: 'feeds', addFeed: true, feedsLoaded: false, feeds: [] }, { hw: async (a: string[]) => a[0] === 'feed:list' ? (await new Promise<void>(ok => { free = ok }), { feeds: [] }) : undefined })
  for (let i = 0; i < 3; i++) { await poll(y.$, c); await settle() }
  expect(lists(y)).toBe(1); free(); await settle(2000); expect(y.a().feedsLoaded).toBe(true)
})
test('choosing the first feed, the list shows as soon as this computer has it, never waiting for the server', async () => {
  const hold = (what: string) => { let free: () => void = () => undefined; return { free: () => free(), hw: async (a: string[]) => a[0] === what ? (await new Promise<void>(ok => { free = ok }), { feeds: [] }) : a[0] === 'feed:list' ? { feeds: [{ feed: 'notes', title: 'Notes', problem: null }] } : undefined } }
  const at = { stage: 1, page: 'feeds', addFeed: true, feedsLoaded: false, feeds: [] }, server = hold('feed:status'), x = world('fs_quick', at, server)
  await resetApp(world('fs_none', {}).$)
  void loadFeeds(x.$, c); await settle(2000)
  expect([x.a().feedsLoaded, x.a().feeds.map((f: any) => [f.feed, f.status]), flat(await see(x.$)).includes('Looking for feeds')]).toEqual([true, [['notes', 'new']], false])
  server.free(); await settle(2000); expect(x.a().feeds.map((f: any) => f.feed)).toEqual(['notes'])
  // read once here already, it is there before it has been read again
  const slow = hold('feed:list'), y = world('fs_quick2', at, slow); void loadFeeds(y.$, c); await settle(2000)
  expect([y.a().feedsLoaded, y.a().feeds.map((f: any) => f.feed)]).toEqual([true, ['notes']]); slow.free()
  // on Home the server's word is waited for: a connected feed is never shown as one to choose
  const home = hold('feed:status'), z = world('fs_quick3', { ...at, stage: 3, page: 'home' }, home); void loadFeeds(z.$, c); await settle(2000)
  expect(z.a().feedsLoaded).toBe(false); home.free(); await settle(2000); expect(z.a().feedsLoaded).toBe(true)
})
