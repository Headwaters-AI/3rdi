import { test, expect } from 'claude-code/testing'
import { APP0, AT_BOTTOM, FIRST_SYNC, draw, enterApp, goalsOf, isDue, loadFeeds, poll, resetApp, setMeName, started, syncNow } from '../hooks/app'
import { sameAccount } from '../hooks/register'

const flat = (rows: any[]): string => rows.map(r => r.map((x: any) => x.block ? flat(x.block.rows) : x.input ? x.input.value : x.t).join('')).join('\n')
const spans = (rs: any[]): any[] => rs.flatMap(r => r.flatMap((x: any) => x.block ? spans(x.block.rows) : [x]))
const P = (number: string | null, key: string, o: any = {}) => ({ type: 'premise', number, key, parent: null, role: null, truth: 'open', status: 'stated', op: null, await: null, tasked_to: null, children: [], ...o })
const goal = [P('1', 'The bakery is thriving', { role: 'goal', op: 'and', children: ['the oven is chosen'] }), P('1.1', 'the oven is chosen', { parent: 'The bakery is thriving' })]
const fed = (title: string, value: any = {}) => [P('9', 'all feeds up to date', { role: 'goal', children: [`the ${title} feed is up to date`] }), P('9.1', `the ${title} feed is up to date`, { parent: 'all feeds up to date', value })]
const ada = { alias: 'me', name: 'Ada', state: 'fs_s', attributes: { age: '34', gender: 'woman' } }
const gmail = { feed: 'gmail', title: 'Gmail', blurb: '', problem: null, status: 'new', phase: 0, pct: 0, note: '', modes: ['read', 'drafts'] }
const me = (goals: any[]) => [{ alias: 'me', name: 'Ada', specialty: '', stateId: 'fs_s', shared: [], goals }]
// an account whose hwai answers from `said`, and fails for the commands in `fails`
const world = (a: any, said: Record<string, any> = {}, fails: Record<string, string> = {}) => {
  const w = { held: { app: { ...APP0, ...a }, me: 'ada' } as any, n: 1, kept: {} as any, calls: [] as string[], said: { 'account:balance': { is_active: true }, 'face:get': ada, 'feed:list': { feeds: [{ feed: 'gmail', title: 'Gmail', problem: null }] }, 'feed:status': { feeds: [] }, 'state:get': { data: [] }, ...said } as any, fails }
  const $: any = {
    state: { get: async (r: any) => ({ value: w.held[r.key], version: w.n }), set: async (r: any, v: any, o: any) => { if (o?.ifVersion !== undefined && o.ifVersion !== w.n) return { isSet: false }; w.held[r.key] = v; w.n++; return { isSet: true } } },
    ui: { invalidate: () => undefined, toast: () => undefined, scroll: async () => undefined, open: async () => ({ isPlaced: true }), focus: async () => ({}), status: () => undefined },
    store: { get: async (k: string, o?: any) => o?.isVersioned ? { value: w.kept[k], version: 0 } : w.kept[k], set: async (k: string, v: any) => { w.kept[k] = v; return { isSet: true } }, delete: async () => undefined },
    clock: { sleep: async () => undefined }, tool: { list: async () => [] }, agent: { list: async () => [] },
    process: { run: async (x: any) => { const v = Array.isArray(x) ? x : x.argv
      if (v[0] !== 'hwai') return { exitCode: 0, stdout: '', stderr: '' }
      w.calls.push(v.slice(1).join(' '))
      return w.fails[v[1]] ? { exitCode: 2, stdout: '', stderr: `Error: ${w.fails[v[1]]}` } : { exitCode: 0, stdout: JSON.stringify(w.said[v[1]] ?? {}), stderr: '' } } } }
  return { w, $, a: () => w.held.app }
}
const c = { focus: () => undefined, logout: async () => undefined } as any
const see = async ($: any) => (AT_BOTTOM.id = null, draw($, c, 108, 'ada', 0, 48))
const fresh = async ($: any) => { await resetApp($); FIRST_SYNC.on = false }

test('the step an account opens on is read from what it holds', async () => {
  const rows: [string, any[], number][] = [
    ['nothing', [], 1], ['a goal and no feed', goal, 1], ['a folder and a goal', [...goal, ...fed('Files')], 1],
    ['a feed that was disconnected, and a goal', [...goal, ...fed('Gmail', { disconnected: true })], 1],
    ['a feed', fed('Gmail'), 2], ['a feed that is disabled', fed('Gmail', { disabled: true }), 2],
    ['a feed and a goal only proposed', [...goal.map(x => x.role ? { ...x, status: 'proposed', number: null } : x), ...fed('Gmail')], 2],
    ['a feed and a purpose with no goal under it', [P('1', 'I live well', { role: 'goal', purpose: true }), ...fed('Gmail')], 2],
    ['a feed and a goal', [...goal, ...fed('Gmail')], 3]]
  for (const [what, data, stage] of rows) {
    const { $, a } = world({}, { 'state:get': { data } }); await fresh($)
    await enterApp($, c)
    expect([what, a().stage, a().page]).toEqual([what, stage, stage < 2 ? (a().page === 'home' ? 'WRONG' : a().page) : 'home'])
  }
})
test('an account that cannot be read says so and can be tried again: never a new account, never a new state', async () => {
  for (const cmd of ['face:get', 'state:get']) {
    const { w, $, a } = world({}, { 'state:get': { data: [...goal, ...fed('Gmail')] } }, { [cmd]: 'The server did not answer.' }); await fresh($)
    await enterApp($, c)
    expect([cmd, w.calls.some(x => x.startsWith('state:create')), a().unread]).toEqual([cmd, false, true])
    const s = await see($), t = flat(s)
    expect(t.includes('could not be read') && !t.includes('Tell them who you are')).toBe(true)
    w.fails = {}
    await spans(s).find(x => x.k === 'enter-again')!.on()
    expect([a().stage, a().page, a().unread, a().stateId]).toEqual([3, 'home', false, 'fs_s'])
  }
  // only a face that says it has none is given a state
  const { w, $ } = world({}, { 'face:get': { ...ada, state: null }, 'state:create': { id: 'fs_new' } }); await fresh($)
  await enterApp($, c)
  expect(w.calls.filter(x => x.startsWith('state:create')).length).toBe(1)
})
test('a first feed that could not be connected leaves the person choosing one, with the reason', async () => {
  const { $, a } = world({ stage: 1, page: 'feeds', stateId: 'fs_s', addFeed: true, addPick: 'gmail', addTrust: 'some', feeds: [gmail], feedsLoaded: true, faces: me([]) }, {}, { 'feed:connect': 'The sign-in was not approved.' })
  FIRST_SYNC.on = false
  await spans(await see($)).find(x => x.k === 'feed-connect')!.on()
  for (let i = 0; i < 20 && a().stage !== 1; i++) await Promise.resolve()
  expect([a().stage, a().page, FIRST_SYNC.on]).toEqual([1, 'feeds', false])
  const t = flat(await see($))
  expect(t.includes('The sign-in was not approved') && t.includes('GMAIL') && !t.includes('CREATE GOAL')).toBe(true)
})
test('the step follows the account while 3rdI is open: a feed connected elsewhere goes on, the only one gone comes back', async () => {
  const one = world({ stage: 1, page: 'feeds', stateId: 'fs_s', about: { name: 'Ada', age: '34', gender: 'woman' }, faces: me([]) }, { 'state:get': { data: [...goal, ...fed('Gmail')] } }); await resetApp({ ...one.$, state: { get: async () => ({ value: APP0, version: 1 }), set: async () => ({ isSet: true }) } })
  await poll(one.$, c)
  expect([one.a().stage, one.a().page]).toEqual([3, 'home'])
  const two = world({ stage: 2, page: 'home', stateId: 'fs_s', about: { name: 'Ada', age: '34', gender: 'woman' }, faces: me(goalsOf('fs_s', goal as any)) }, { 'state:get': { data: goal } }); await resetApp({ ...two.$, state: { get: async () => ({ value: APP0, version: 1 }), set: async () => ({ isSet: true }) } })
  await poll(two.$, c)
  expect([two.a().stage, two.a().page, started(two.a())]).toEqual([1, 'feeds', false])
})
test('another account signed in outside 3rdI starts from its own beginning', async () => {
  const { w, $, a } = world({ stage: 3, page: 'home', filter: 'faces', stateId: 'fs_old', faces: me(goalsOf('fs_s', goal as any)) }, { 'account:whoami': { username: 'bo' }, 'face:get': { ...ada, name: 'Bo', state: 'fs_b' } })
  await sameAccount($)
  expect([w.held.me, a().stage, a().stateId, a().faces.length, started(a())]).toEqual(['bo', 1, 'fs_b', 0, false])
})

test('an account with a feed and a goal is still asked who it is, once, and then goes to its map', async () => {
  const { w, $, a } = world({}, { 'face:get': { ...ada, attributes: {} }, 'state:get': { data: [...goal, ...fed('Gmail')] } }); await fresh($)
  await enterApp($, c)
  expect([a().stage, a().page]).toEqual([0, 'about'])
  // what is typed is not given until NEXT: the step does not move on under the person's hands
  await $.state.set({ key: 'app' }, { ...a(), about: { name: 'Ada', age: '34', gender: 'woman' } }); w.n = 1
  await poll($, c)
  expect(a().stage).toBe(0)
  await spans(await see($)).find(x => x.k === 'about-continue')!.on()
  expect([a().stage, a().page, w.calls.some(x => /^face:edit .*age=34/.test(x))]).toEqual([3, 'home', true])
})
test('while nobody can say if an account has paid, only Home is open', async () => {
  const { w, $, a } = world({}, { 'state:get': { data: [...goal, ...fed('Gmail')] } }, { 'account:balance': 'HTTP 500' }); await fresh($)
  await enterApp($, c)
  const keys = async () => spans(await see($)).filter(x => x.on && x.k).map(x => x.k)
  expect([a().free, a().stage]).toEqual([null, 3])
  const k = await keys(); expect(k.includes('new') || k.includes('search')).toBe(false)
  // one failed look later does not take a known answer away
  await $.state.set({ key: 'app' }, { ...a(), free: false })
  expect((await keys()).includes('new')).toBe(true)
})
test('the one state a never-paid account made with hwai becomes the state of ~me', async () => {
  setMeName('ada')
  const no = 'HTTP 402: An account that has never paid has one state. Add $5 of credits or choose a plan to lift this.'
  const st = (id: string, o: any = {}) => ({ id, owner: 'ada', belongs_to: null, ...o })
  const one = world({}, { 'face:get': { ...ada, state: null }, 'state:list': { data: [st('fs_shared', { owner: 'bo' }), st('fs_mine')] } }, { 'state:create': no }); await fresh(one.$)
  await enterApp(one.$, c)
  expect([one.a().stateId, one.w.calls.filter(x => x.startsWith('face:edit'))]).toEqual(['fs_mine', ['face:edit me --state fs_mine --json']])
  // only someone else's: nothing is taken, and the reason shows
  const two = world({}, { 'face:get': { ...ada, state: null }, 'state:list': { data: [st('fs_shared', { owner: 'bo' })] } }, { 'state:create': no }); await fresh(two.$)
  await enterApp(two.$, c)
  expect([two.a().stateId, two.w.calls.some(x => x.startsWith('face:edit'))]).toEqual([null, false])
})
test('a sync the connection cut off is tried again in seconds, twice, then waits the hour; any other failure waits the hour', async () => {
  // a feed of its own each time: what failed before is remembered
  const at = async (error: string, times: number) => {
    const feed = `mail${error.length}`
    const { $, a } = world({ stage: 3, page: 'home', stateId: `fs_${error.length}`, faces: me([]), feeds: [{ ...gmail, feed, status: 'connected', due: true }], feedsLoaded: true }, {}, { 'feed:pull': error, 'feed:status': 'no', 'feed:list': 'no' })
    for (let i = 0; i < times; i++) await syncNow($, c, feed)
    const f = a().feeds[0]
    return { f, soon: isDue(f, Date.now() + 61_000) }
  }
  const drop = 'Gmail: the pull stopped: HTTP 0: Could not reach https://api.headwaters.ai (UND_ERR_SOCKET) for /v1/x.'
  const one = await at(drop, 1)
  expect([one.f.status, one.soon, /dropped. Trying again in a moment/.test(one.f.note), /UND_ERR/.test(one.f.note)]).toEqual(['error', true, true, false])
  expect((await at(`${drop} `, 2)).soon).toBe(true)
  const three = await at(`${drop}  `, 3)
  expect([three.soon, /Trying again in a moment/.test(three.f.note)]).toEqual([false, false])
  expect((await at('Gmail: the sign-in has ended.', 1)).soon).toBe(false)
})
