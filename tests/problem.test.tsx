import { CLOCK } from '../hooks/film'
import { closeChat } from '../hooks/chat'
import { test, expect } from 'claude-code/testing'
import { APP0, AT_BOTTOM, draw, feedDone, isNew, loadGoals, onboarding, poll, syncFailed, syncNow } from '../hooks/app'
import { welcomePage } from '../hooks/start'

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

const told = (x: any) => { const sent: string[] = [], bells: string[] = []; x.$.prompt = { submit: async (q: any) => { sent.push(q.text) }, fill: async (q: any) => { sent.push(q.text); return { isFilled: true } }, read: async () => null }
  const run = x.$.process.run
  x.$.process.run = async (v: any, i: any) => { if (v[0] !== 'osascript') return run(v, i); bells.push(/notification "(.*?)" with/.exec(v[2])![1]!); return { exitCode: 0, stdout: '', stderr: '' } }
  return { sent, bells } }
const at = (sid: string) => ({ face: 'me', sid })

test('a failed sync is told to the agent once, until the feed works again', async () => {
  const x = world('fs_p1', { feeds: [row('mail', { title: 'Apple Mail' })], alerts: { notify: true, chime: false } }), { sent, bells } = told(x)
  const fail = (error: string) => syncFailed(x.$, { at: at('fs_p1'), feed: 'mail', step: 'plan', error, tries: 1 })
  await fail('Mail could not be opened.'); await fail('Mail could not be opened.')
  expect([sent.length, bells]).toEqual([1, ['I could not read Apple Mail']])
  expect(sent[0]!.startsWith('[3rdI problem] 3rdI could not read Apple Mail.')).toBe(true)
  const d = JSON.parse(sent[0]!.split('\n')[1]!)
  expect([d.feed, d.face, d.state, d.step, d.error]).toEqual(['mail', 'me', 'fs_p1', 'plan', 'Mail could not be opened.'])
  // the same step again is no news, though its words change each time; another step is, once
  for (const n of [1, 2, 3]) await fail(`Mail could not be opened (try ${n}, 14:0${n}).`)
  expect(sent.length).toBe(1)
  for (const n of [1, 2]) await syncFailed(x.$, { at: at('fs_p1'), feed: 'mail', step: 'upload', error: `Refused: request ${n}`, tries: 1 })
  expect(sent.length).toBe(2)
  // and all of it is again once a sync has worked
  await feedDone(x.$, 'mail', at('fs_p1')); await fail('Mail could not be opened.'); expect(sent.length).toBe(3)
})
test('two sessions tell a failure once between them, and with 3rdI on screen nothing rings', async () => {
  const kept: any = {}
  const one = world('fs_p2', { feeds: [row('mail')], alerts: { notify: true, chime: false } }, { kept }), two = world('fs_p2', { feeds: [row('mail')] }, { kept, session: 'S2' })
  const a = told(one), b = told(two); one.$.ui.panes = async () => [{ id: '3rdi', isShown: true }]
  const f = { at: at('fs_p2'), feed: 'mail', step: 'upload' as const, error: 'It was refused.', tries: 1 }
  await syncFailed(one.$, f); await syncFailed(two.$, f)
  expect([a.sent.length, b.sent.length, a.bells.length]).toEqual([1, 0, 0])
})
test('what is tried again by itself, and what the person stopped, tells nobody', async () => {
  const x = world('fs_p3', { feeds: [row('mail')] }, { hw: (a: string[]) => a[0] === 'feed:pull' ? DROP : undefined }), { sent } = told(x)
  await syncNow(x.$, c, 'mail'); await settle()
  expect([x.feed('mail').status, sent.length]).toEqual(['error', 0])
  await syncFailed(x.$, { at: at('fs_p3'), feed: 'mail', step: 'connect', error: 'The sign-in was not approved.', tries: 1 })
  expect(sent.length).toBe(0)
})

const upd = { cli: { have: '9.0.0', latest: '9.0.1', notes: [] }, mod: null, skill: { dir: '/s', plugin: true, ready: true, have: '0.0.1', latest: '0.0.2' }, checked: Date.now() }
test('no update is offered before onboarding is over; what 3rdI cannot go on without still is', async () => {
  const shows = async (o: any) => flat(await see(world('fs_u', { free: true, upd, ...o }).$)).includes(' UPDATE ')
  expect(await shows({})).toBe(false)
  expect(await shows({ stage: 1, page: 'feeds' })).toBe(false)
  expect(await shows({ joined: ['fs_u'] })).toBe(true)
  expect(await shows({ free: false })).toBe(true)
  // too old an hwai, or no skill at all: nothing works, so it is said
  expect(await shows({ upd: { ...upd, cli: { have: '0.3.1', latest: '9.0.1' } } })).toBe(true)
  expect(await shows({ upd: { ...upd, skill: null } })).toBe(true)
})
test('while it updates, the popup says so without the mark', async () => {
  const popup = async (o: any) => { const p = flat(await see(world('fs_u', { free: false, upd: { ...upd, ...o } }).$)); return p.slice(p.indexOf(' UPDATE ')).split('\n').slice(0, 5).join('\n') }
  const busy = await popup({ busy: 'Updating…' })
  expect([(await popup({})).includes('⢿⡷'), busy.includes('Updating…'), busy.includes('⢿⡷')]).toEqual([true, true, false])
})
// ~me's state as hwai gives it: a goal, proposed or accepted, and one step of it, tasked or done
const stateOf = (status: string, step: any = {}) => [
  { type: 'premise', number: '1', key: 'The bakery is thriving', role: 'goal', status, truth: 'open', op: 'and', children: ['the oven is chosen'], parent: null, await: null, tasked_to: null },
  { type: 'premise', number: '1.1', key: 'the oven is chosen', role: null, status: 'stated', truth: 'open', op: null, children: [], parent: 'The bakery is thriving', await: null, tasked_to: null, ...step }]
const free = (kept: any, now?: { items: any }) => ({ kept, hw: (v: string[]) => v[0] === 'account:balance' ? { is_active: false } : v[0] === 'state:get' && now ? { data: now.items } : undefined })
const goal = (sid: string, o: any = {}) => ({ state: sid, id: 'g1', number: '1', key: 'The bakery is thriving', description: '', proposed: false, achieved: false, nodes: [], waits: [], active: [], parts: [], refs: [], ...o })
test('a free account is offered an update only once it accepted a proposal that needs a plan and was taken to JOIN', async () => {
  const kept: any = {}, x = world('fs_o', { free: true, stage: 4, upd, begun: ['fs_o'], awakenNo: false }, free(kept))
  const offered = async (y: any) => flat(await see(y.$)).includes(' UPDATE ')
  await poll(x.$, c); await settle()
  Object.assign(x.w.held.app, { page: 'home', stage: 4, free: true, faces: [{ ...faces('fs_o')[0], goals: [goal('fs_o')] }], sources: [{ id: 'd1', kind: 'document', title: 'Notes', status: 'not_compiled' }] })
  // JOIN in the top row is a look around, not that
  const press = async (k: RegExp) => { const b = spans(await see(x.$)).find((s: any) => k.test(s.k ?? '')); expect(!!b).toBe(true); await b.on() }
  await press(/^join$/); expect([x.a().page, onboarding(x.a())]).toEqual(['join', true])
  x.w.held.app.page = 'home'; expect(await offered(x)).toBe(false)
  await press(/^awaken-learn$/); expect([x.a().page, onboarding(x.a())]).toEqual(['home', true])
  const real = CLOCK.now; CLOCK.now = () => real() + 43_000      // Together, at its buttons
  try { await press(/^together-join$/) } finally { CLOCK.now = real }
  expect([x.a().page, onboarding(x.a()), kept['join.taken']]).toEqual(['join', false, ['fs_o']])
  x.w.held.app.page = 'home'; expect(await offered(x)).toBe(true)
  // the next session reads it back
  const y = world('fs_o', { free: true }, free(kept)); await poll(y.$, c); await settle()
  expect(onboarding(y.a())).toBe(false)
  expect(onboarding({ ...y.a(), joined: [], free: undefined })).toBe(true)
})
test('whoever pays first is new until an agent finished their first task: no update and none of the steps for ~me before that', async () => {
  const kept: any = {}, now = { items: stateOf('proposed') as any }, x = world('fs_n', { upd, welcome: true, stage: 4 }, { kept, hw: (v: string[]) => v[0] === 'state:get' ? { data: now.items } : undefined })
  const read = async (y: any = x) => { const g = await loadGoals(y.$, c, 'fs_n'); await settle(); y.w.held.app.faces[0].goals = g!.goals; const p = flat(await see(y.$)); return [isNew(y.a()), p.includes(' UPDATE '), p.includes('What is your purpose?')] }
  await read(); now.items = stateOf('stated'); expect(await read()).toEqual([true, false, false])
  // kept: the next session still knows
  const y = world('fs_n', { upd, welcome: true, stage: 4 }, { kept, hw: (v: string[]) => v[0] === 'state:get' ? { data: now.items } : undefined }); expect(await read(y)).toEqual([true, false, false])
  now.items = stateOf('stated', { tasked_to: { author: 'an agent' } }); expect(await read()).toEqual([true, false, false])
  now.items = stateOf('stated', { status: 'verified', truth: 'proved' }); expect((await read())[0]).toBe(false); expect(flat(await see(x.$)).includes('What is your purpose?')).toBe(true)
})
test('someone who had goals before is not new', async () => {
  const x = world('fs_old', { upd, stage: 4 }, { hw: (v: string[]) => v[0] === 'state:get' ? { data: stateOf('stated') } : undefined })
  for (const _ of [1, 2]) { x.w.held.app.faces[0].goals = (await loadGoals(x.$, c, 'fs_old'))!.goals; await settle() }
  expect([isNew(x.a()), onboarding(x.a())]).toEqual([false, false])
})
test('an error on the first screen is said whole, at any width', () => {
  const said = 'I need Node.js 18 or newer for the hwai CLI. Install it from nodejs.org, then press this again.'
  for (const w of [60, 80, 110]) {
    const rows = welcomePage([], w, 40, 0, [], said), one = welcomePage([], w, 40, 0, [], null)
    expect([w, rows.length, flat(rows).replace(/\s+/g, ' ').includes(said)]).toEqual([w, one.length, true])
  }
})
test('CHAT says the person is new while they are, and not after', async () => {
  const g = { state: 'fs_c', id: 'p1', number: null, key: 'The bakery is thriving', description: '', proposed: true, achieved: false, nodes: [], waits: [], active: [], parts: [], refs: [] }
  for (const [begun, says] of [[[], true], [['fs_c'], false]] as const) {
    const x = world('fs_c', { free: true, stage: 4, fresh: ['fs_c'], begun, awakenNo: true }), { sent } = told(x)
    x.w.held.app.faces[0].goals = [g]; x.w.held.app.goals = [g]; closeChat()
    const chat = spans(await see(x.$)).find((s: any) => /^(chat|talk|discuss)/.test(s.k ?? '') && /Chat/i.test(`${s.t}${s.name}`))
    await chat.on()
    expect([sent[0]!.startsWith("[3rdI discuss] I'm new to 3rdI. "), sent.length]).toEqual([says, 1])
  }
})
