import { test, expect } from 'claude-code/testing'
import { APP0, AT_BOTTOM, pageFor, started, draw, goalsOf, lightUp, nextTaskColor, K } from '../hooks/app'
import { answerSetup } from '../hooks/register'
import { PLACES, isPlace, setupSteps, welcomeNext } from '../hooks/setup'

const flat = (rows: any[]): string => rows.map(r => r.map((x: any) => x.block ? flat(x.block.rows) : x.input ? x.input.value : x.t).join('')).join('\n')
const spans = (rs: any[]): any[] => rs.flatMap(r => r.flatMap((x: any) => x.block ? spans(x.block.rows) : [x]))
const P = (number: string, key: string, o: any = {}) => ({ type: 'premise', number, key, parent: null, role: null, truth: 'open', status: 'stated', op: null, await: null, tasked_to: null, children: [], ...o })
const items = [P('1', 'The bakery is thriving', { role: 'goal', op: 'and', children: ['the quotes are compared', 'the lease is renewed'] }),
  P('1.1', 'the quotes are compared', { parent: 'The bakery is thriving' }), P('1.2', 'the lease is renewed', { parent: 'The bakery is thriving', truth: 'proved' })] as any
const task = { state: 'fs_s', id: 'prp_t', kind: 'task', note: null, author: null, goal: 'The bakery is thriving', what: 'the quotes are compared', refs: [], applies: true, whyNot: null, says: [], task: { key: 'the quotes are compared', prompt: 'compare them' } }
const at = (o: any = {}) => ({ ...APP0, page: 'home', stage: 4, free: false, feedsLoaded: true, feeds: [], next: { fs_s: { picks: [], order: [] } }, changes: { fs_s: [] },
  faces: [{ alias: 'me', name: 'Ada', specialty: '', stateId: 'fs_s', shared: [], goals: goalsOf('fs_s', items) }], ...o })
const world = (a: any) => { const w = { a, version: 1, kept: {} as any, filled: '' }
  return { w, $: { state: { get: async () => ({ value: w.a, version: w.version }), set: async (_: any, v: any) => { w.a = v; w.version++; return { isSet: true } } }, ui: { invalidate: () => undefined, toast: () => undefined },
    store: { get: async (k: string) => w.kept[k], set: async (k: string, v: any) => { w.kept[k] = v; return { isSet: true } } }, prompt: { fill: async (x: any) => { w.filled = x.text; return { isFilled: true } } } } as any } }
const see = (a: any, tick = 0) => (AT_BOTTOM.id = null, draw(world(a).$, {} as any, 108, 'ada', tick, 48))
const all = { monthly: true, specialty: 'A baker', description: 'Bakes.', trust: 'some', sources: { waiting: 0, tokens: 0, compiled: 3 }, files: true, chatgpt: true }

test('what is left of the set-up is read from the account, in order; ChatGPT only on a monthly plan', () => {
  expect(setupSteps(all).every(x => x.done)).toBe(true)
  const none = setupSteps({ monthly: true, specialty: '', description: '', trust: 'none', sources: { waiting: 4, tokens: 12500, compiled: 0 }, files: false, chatgpt: false })
  expect(none.map(x => x.id)).toEqual(['describe', 'compile', 'live', 'files', 'chatgpt'])
  expect(none.some(x => x.done)).toBe(false)
  expect(none[1]!.now.includes('4 source texts wait (12500 tokens)')).toBe(true)
  expect(setupSteps({ ...all, monthly: false, chatgpt: false }).map(x => x.id).includes('chatgpt')).toBe(false)
  expect(setupSteps({ ...all, sources: { waiting: 1, tokens: 9, compiled: 3 } })[1]!.done).toBe(false)     // something still waits
  expect(setupSteps({ ...all, sources: { waiting: 0, tokens: 0, compiled: 0 } })[1]!.done).toBe(false)     // nothing to compile is not compiled
  expect(isPlace('sources') && !isPlace('toString') && !isPlace(undefined)).toBe(true)
  expect(setupSteps(all).every(x => PLACES[x.place].keys.length > 0)).toBe(true)
})
test('an account is told once, the first time it pays; one that had already paid never is', () => {
  expect(welcomeNext(undefined, false)).toBe('free')
  expect(welcomeNext('free', true)).toBe('due')
  expect(welcomeNext('due', true)).toBe('due')
  expect(welcomeNext('seen', true)).toBe('seen')
  expect(welcomeNext(undefined, true)).toBe(undefined)
  expect(welcomeNext('seen', false)).toBe('seen')
})
test('WELCOME! stands above the map\'s own row, on Home, until CHAT or the X is pressed', async () => {
  const p = flat(await see(at({ welcome: true })))
  expect(p.indexOf('WELCOME!') > 0 && p.indexOf('WELCOME!') < p.indexOf(' FIT ')).toBe(true)
  expect(p.includes('Your plan opens many new features')).toBe(true)
  for (const o of [{}, { free: true, welcome: true }, { welcome: true, filter: 'faces' }]) expect(flat(await see(at(o))).includes('WELCOME!')).toBe(false)
  for (const k of ['welcome-chat', 'welcome-close']) {
    const { w, $ } = world(at({ welcome: true }))
    await spans(await draw($, {} as any, 108, 'ada', 0, 48)).find(x => x.k === k)!.on()
    expect(w.a.welcome).toBe(false)
    expect(w.filled.startsWith('[3rdI setup]')).toBe(k === 'welcome-chat')
  }
  // it fits the pane, with the map giving way
  const rows = await see(at({ welcome: true }))
  expect(rows.length <= 48 && Math.max(...flat(rows).split('\n').map(l => [...l].length)) <= 108).toBe(true)
})
test('My Account keeps the way back while something is left, and drops it after', async () => {
  const acc = (setup: any) => at({ page: 'account', account: { sub: { plan: 'connect', status: 'active', allowances: {} }, conn: [], cards: [], setup } })
  expect(flat(await see(acc(setupSteps({ ...all, files: false, trust: 'none' }))))).toMatch(/FINISH SET-UP +LOG OUT/)
  expect(flat(await see(acc(setupSteps(all))))).not.toMatch(/FINISH SET-UP/)
  expect(flat(await see(acc(undefined)))).not.toMatch(/FINISH SET-UP/)
})
test('the button the agent shows is yellow with its ghost beside it, and goes dark once pressed', async () => {
  const did: string[] = [], b = (k: string) => ({ t: ` ${k} `, fg: '#fff', bg: '#111', k, on: async () => { did.push(k) } })
  const rows: any[] = [[{ t: '     ' }, b('one'), { t: '  ' }, b('two')], [{ t: '', block: { w: 20, rows: [[{ t: '   ' }, b('three')]] } }]]
  const lit = lightUp(rows, ['gone', 'two'], 0, async () => { did.push('off') }), two = lit[0]!.find((x: any) => x.k === 'two')!
  expect(two.bg).toBe(K.wait)
  expect(/[ᗣᗧ]  two /.test(flat(lit)) && flat(lit).split('\n')[0]!.length === flat(rows).split('\n')[0]!.length).toBe(true)
  await two.on!(); expect(did).toEqual(['off', 'two'])
  expect(spans(lightUp(rows, ['three'], 0, async () => undefined)).find(x => x.k === 'three')!.bg).toBe(K.wait)
  expect(lightUp(rows, ['gone'], 0, async () => undefined)).toBe(rows)
  expect(lightUp(rows, null, 0, async () => undefined)).toBe(rows)
})
test('the step a TASK is about goes to and fro in the task\'s colour; with no task it does not', async () => {
  const step = async (a: any, tick: number) => spans(await see(a, tick)).filter(x => String(x.k).startsWith('hm-fs_s-1.1-')), hue = nextTaskColor('fs_s')
  const has = (xs: any[]) => xs.some(x => x.fg === hue || x.bg === hue)
  const a = at({ changes: { fs_s: [task] } })
  const rest = await step(a, 0), lit = await step(a, 2)
  expect(rest.length > 0 && !has(rest) && has(lit)).toBe(true)
  expect(rest.map(x => x.t)).toEqual(lit.map(x => x.t))                     // only its colour moves
  expect(has(await step(at(), 2))).toBe(false)
  // the step beside it, already done, keeps its colours
  const other = async (tick: number) => spans(await see(a, tick)).filter(x => String(x.k).startsWith('hm-fs_s-1.2-')).map(x => [x.fg, x.bg])
  expect(await other(0)).toEqual(await other(2))
})

test('the agent\'s tool: what is left, a place opened with its button lit, and nothing before the account has paid', async () => {
  const calls: string[] = [], opened: string[] = []
  const said: Record<string, unknown> = { 'account:show': { plan: 'connect', subscription_status: 'active' }, 'account:connections': [], 'account:balance': { is_active: true }, 'account:subscription': { plan: 'connect' }, 'account:cards': [], 'account:usage': {}, 'account:preferences': {},
    'face:get': { alias: 'me', state: 'fs_s', specialty: 'A baker', description: '', trust: 'none' }, 'feed:list': { feeds: [], coming: [] }, 'feed:status': { feeds: [] }, 'state:get': { data: items },
    'face:sources': { documents: [{ id: 'd1', type: 'doc', label: 'Letters', token_count: 900, compile_status: 'not_compiled' }], threads: [] } }
  const tool = (a: any, me: string | null) => {
    const held: Record<string, any> = { me }, w = world(a)
    w.$.state = { get: async (r: any) => ({ value: r.key === 'app' ? w.w.a : held[r.key], version: w.w.version }),
      set: async (r: any, v: any, o: any) => { if (o?.ifVersion !== undefined && o.ifVersion !== w.w.version) return { isSet: false }; if (r.key === 'app') w.w.a = v; else held[r.key] = v; w.w.version++; return { isSet: true } } }
    w.$.ui = { toast: () => undefined, open: async (x: any) => { opened.push(x.id); return { isPlaced: true } }, scroll: async () => undefined, focus: async () => undefined, status: () => undefined }
    w.$.clock = { sleep: async () => undefined }
    w.$.process = { run: async (x: any) => { const argv = Array.isArray(x) ? x : x.argv; calls.push(argv.slice(1).join(' ')); return { exitCode: 0, stdout: JSON.stringify(said[argv[1]] ?? {}), stderr: '', isStdoutTruncated: false, isStderrTruncated: false } } }
    return { w: w.w, ask: (show?: string, o: any = {}) => answerSetup(w.$, { ...(show ? { show } : {}), ...o } as any) as Promise<any> }
  }
  // on the way in, the agent's tool opens nothing and tells it to stop
  for (const show of [undefined, ...Object.keys(PLACES)]) {
    const t = tool(at({ stage: 1, page: 'feeds', faces: [] }), 'ada')
    expect((await t.ask(show)).deny.includes('first steps')).toBe(true)
    expect([t.w.a.page, t.w.a.stage]).toEqual(['feeds', 1])
  }
  const { w, ask } = tool(at(), 'ada')
  expect(JSON.parse((await ask()).result).left).toEqual(['describe', 'compile', 'live', 'files', 'chatgpt'])
  // each place opens where it is, its button lit and nothing pressed
  for (const [p, k, there] of [['sources', 'compile-all', 'sources'], ['live', 'face-trust', 'goals'], ['files', 'add-folder', 'files'], ['speciality', 'ed-pen-speciality', 'goals']] as const) {
    const r = await ask(p)
    expect(r.result.startsWith('Shown: ')).toBe(true)
    // where a level is chosen, the agent gets the box's own words for each
    expect(/ EDIT: .+ AUTO: ./.test(r.result)).toBe(p === 'live' || p === 'files')
    expect([w.a.openFace, w.a.faceTab, w.a.lit.includes(k), /Only the person/.test(r.result)]).toEqual(['me', there, true, p === 'live' || p === 'files'])
  }
  await ask('chatgpt'); expect([w.a.page, w.a.accountTab, w.a.lit]).toEqual(['account', 'links', ['chat-link']])
  await ask('new'); expect([w.a.page, w.a.openFace, w.a.lit]).toEqual(['home', null, ['new']])
  await ask('home'); expect(w.a.lit).toEqual([])
  expect(opened.length).toBe(7)
  expect(calls.filter(x => /make|edit|trust|connect /.test(x))).toEqual([])      // it only looks
  expect(/no such place/.test((await ask('nowhere')).deny)).toBe(true)
  expect(/chat with the person/.test((await ask('home', { agentId: 'a1' })).deny)).toBe(true)
  expect(/signed in/.test((await tool(at(), null).ask()).deny)).toBe(true)
  const free = tool(at({ free: true }), 'ada')
  expect(/JOIN/.test((await free.ask('sources')).deny) && free.w.a.openFace == null).toBe(true)
})

test('before a feed and a first goal, 3rdI is the way in and nothing else, however the account was made and paid', async () => {
  const me = (goals: any[]) => [{ alias: 'me', name: 'Ada', specialty: '', stateId: 'fs_s', shared: [], goals }], mine = goalsOf('fs_s', items)
  const offered = goalsOf('fs_s', items.map((x: any) => x.role === 'goal' ? { ...x, status: 'proposed' } : x) as any)
  const deep = { openFace: 'me', faceTab: 'sources', filter: 'faces', openTeam: 't', search: { q: '', busy: false, faces: null, fit: null }, newPick: { kind: 'pick' }, welcome: true }
  const account = { sub: { plan: 'free', status: 'active', allowances: {} }, conn: [], cards: [], setup: setupSteps({ ...all, files: false }) }
  for (const free of [true, false]) for (const [stage, goals] of [[0, mine], [1, []], [1, mine], [2, []], [2, offered]] as [number, any[]][]) {
    const o = { free, stage, faces: me(goals) }, on = stage < 2 ? ['about', 'feeds'][stage] : 'home'
    expect(started(at(o) as any)).toBe(false)
    // whatever page something asked for, the step they are on is the page; only My Account opens beside it
    for (const page of ['home', 'join', 'feeds', 'about']) expect(pageFor(at({ ...o, page }) as any)).toBe(on)
    expect(pageFor(at({ ...o, page: 'account' }) as any)).toBe('account')
    const p = flat(await see(at({ ...o, ...deep, page: 'home' })))
    for (const no of ['WELCOME!', ' FACES ', ' TEAMS ', ' NEW ', ' JOIN ', 'HOME ▽', ...(stage < 2 ? [] : ['⌕'])]) expect([stage, no, p.includes(no)]).toEqual([stage, no, false])
    const acc = flat(await see(at({ ...o, page: 'account', account })))
    expect([acc.includes('LOG OUT'), acc.includes('FINISH SET-UP'), acc.includes('UPGRADE PLAN')]).toEqual([true, false, false])
  }
  // a feed and a goal: open, at once and from then on
  expect(started(at({ stage: 2 }) as any) && started(at({ stage: 3, faces: [] }) as any)).toBe(true)
  expect(flat(await see(at({ stage: 2, page: 'account', account }))).includes('FINISH SET-UP')).toBe(true)
})
