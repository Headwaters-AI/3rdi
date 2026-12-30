import { test, expect } from 'claude-code/testing'
import { clearGarden, petals } from '../hooks/flowers'
import { APP0, AT_BOTTOM, checkCard, checkPaid, draw, loadAccount, loadGoals, firstMove, goalsOf, moveOver, NEWEST, toAwaken } from '../hooks/app'

const P = (number: string | null, key: string, o: any = {}) => ({ type: 'premise', number, key, parent: null, role: null, truth: 'open', status: 'stated', op: null, await: null, tasked_to: null, children: [], ...o })
const goal = (n: number, key: string, part: string, o: any = {}) => [P(`${n}`, key, { role: 'goal', op: 'and', children: [part] }), P(`${n}.1`, part, { parent: key, ...o })]
const items = [...goal(1, 'The bakery is thriving', 'the oven is chosen', { await: 'authority' }), ...goal(2, 'I am strong and rested', 'I sleep eight hours')] as any
const face = () => ({ alias: 'me', name: 'Ada', specialty: '', stateId: 'fs_h', shared: [], goals: goalsOf('fs_h', items) })
const task = (goal: string) => ({ state: 'fs_h', id: 'prp_t', kind: 'task', note: null, author: null, goal, what: 'x', task: { key: 'the step', do: 'Do it' }, refs: [], applies: true, whyNot: null, says: [] })
const at = (o: any = {}) => ({ ...APP0, page: 'home', stage: 2, filter: 'home', free: true, working: { fs_h: 'The bakery is thriving' }, feedsLoaded: true,
  feeds: [{ feed: 'gmail', title: 'Gmail', blurb: '', problem: null, status: 'done', phase: 3, pct: 1, note: '' }], faces: [face()], next: { fs_h: { picks: [], order: [] } }, changes: { fs_h: [] }, ...o })
const spans = (rs: any[]): any[] => rs.flatMap(r => r.flatMap((x: any) => x.block ? spans(x.block.rows) : [x]))
const world = (a: any) => { const w = { a, n: 1, kept: {} as any, v: {} as any, spawned: [] as any[] }
  return { w, $: { plugin: { root: '/p' }, fs: { read: () => new Promise(() => undefined) }, state: { get: async () => ({ value: w.a, version: w.n }), set: async (_: any, v: any, o: any) => { if (o?.ifVersion !== undefined && o.ifVersion !== w.n) return { isSet: false }; w.a = v; w.n++; return { isSet: true } } },
    store: { get: async (k: string, o?: any) => o?.isVersioned ? { value: w.kept[k], version: w.v[k] ?? 0 } : w.kept[k], set: async (k: string, v: any, o?: any) => { if (o?.ifVersion !== undefined && o.ifVersion !== (w.v[k] ?? 0)) return { isSet: false }; w.kept[k] = v; w.v[k] = (w.v[k] ?? 0) + 1; return { isSet: true } } } } as any } }
const see = async (a: any) => { const x = world(a); return { ...x, s: spans(await draw(x.$, {} as any, 108, 'ada', 0, 48)) } }

test('before joining: HOME has no menu, JOIN is there, and a task on the working goal is free', async () => {
  const { s } = await see(at({ changes: { fs_h: [task('The bakery is thriving')] } })), t = s.map(x => x.t ?? '').join('')
  expect(t.includes('⢿⡷ 3rdI') && !t.includes('HOME')).toBe(true)
  expect(s.some(x => x.k === 'join')).toBe(true)
  expect(s.some(x => x.k === 'acc-prp_t')).toBe(true)
  expect(s.some(x => x.k === 'home-add-feed')).toBe(true)
  // no JOIN, and no + beside the feeds, while every goal is still only proposed
  const early = await see(at({ faces: [{ ...face(), goals: face().goals.map((y: any) => ({ ...y, proposed: true })) }] }))
  expect(early.s.some(x => ['join', 'home-add-feed'].includes(x.k))).toBe(false)
  const paid = await see(at({ free: false, working: {} }))
  expect(paid.s.some(x => x.k === 'join')).toBe(false)
  expect(paid.s.map(x => x.t ?? '').join('').includes('HOME ▽')).toBe(true)
})
test('work on a second goal opens JOIN and changes nothing; closing JOIN finds the proposal where it was', async () => {
  const { w, s, $ } = await see(at({ changes: { fs_h: [task('I am strong and rested')] } }))
  await s.find(x => x.k === 'acc-prp_t')!.on()
  expect([w.a.page, w.a.join.step, w.a.changes.fs_h.length]).toEqual(['join', 'plans', 1])
  const j = spans(await draw($, {} as any, 108, 'ada', 0, 48))
  expect(j.map(x => x.k).filter(k => k?.startsWith('plan-'))).toEqual(['plan-connect', 'plan-pro'])
  await j.find(x => x.k === 'close-join')!.on()
  expect([w.a.page, w.a.join]).toEqual(['home', null])
})
test('a plan chosen asks for its own payment page, and waits there', async () => {
  const { w, s, $ } = await see(at({ page: 'join', join: { step: 'plans' }, prev: 'home' })), ran: string[][] = []
  $.process = { run: async (x: any) => { const v = Array.isArray(x) ? x : x.argv; ran.push(v); return { exitCode: 0, stdout: JSON.stringify({ plan: 'pro', checkout_url: 'https://pay.example/pro' }), stderr: '' } } }
  await s.find(x => x.k === 'plan-pro')!.on()
  expect(ran.some(v => v[1] === 'account:activate' && v.includes('pro'))).toBe(true)
  expect(w.a.join).toEqual({ step: 'pay', plan: 'pro', url: 'https://pay.example/pro' })
})
test('~me is offered to be compiled once an agent has finished something, and from what it kept', async () => {
  const src = [{ id: 'd1', type: 'document', title: 'mail', tokens: 90, status: 'not_compiled', answered: null, style: false }]
  const has = async (o: any) => (await see(at({ sources: src, ...o }))).s.some(x => x.t?.includes('AWAKEN ~ME'))
  expect(await has({})).toBe(false)
  expect(await has({ begun: ['fs_h'] })).toBe(true)
  expect(await has({ begun: ['fs_h'], awakenNo: true })).toBe(false)
  expect(toAwaken(at({ sources: [...src, { ...src[0], id: 'd2', status: 'compiled' }] }) as any)).toBe(null)
  // never paid, and no text kept yet: offered all the same, and it says what it would be made from
  const bare = await see(at({ sources: [], begun: ['fs_h'] })); expect(bare.s.map(x => x.t ?? '').join('')).toContain('AWAKEN ~ME')
  expect(toAwaken(at({ sources: [], free: false, working: {} }) as any)).toBe(null)
  // before joining it has one button, and no ✕; an account that pays compiles right there
  const { s } = await see(at({ sources: src, begun: ['fs_h'] }))
  expect(s.map(x => x.k).filter(k => /^(awaken|sure|keep)/.test(k ?? ''))).toEqual(['awaken-learn'])
  const paid = await see(at({ sources: src, begun: ['fs_h'], free: false, working: {} }))
  expect(paid.s.map(x => x.k).filter(k => /^awaken-(go|learn)/.test(k ?? ''))).toEqual(['awaken-go'])
})
test("~me's flower is there after the first sync; it opens its proposal only once every first goal is answered", async () => {
  const mine = (s: any[]) => s.filter(x => x.scope === 'fl-own:awaken' || x.k?.startsWith('fl-own:awaken')), box = (s: any[]) => s.some(x => x.t?.includes('AWAKEN ~ME'))
  const base = at({ sources: [] }) as any, goals = base.faces.find((f: any) => f.alias === 'me').goals
  const wait = { ...goals[0], key: 'The garden feeds us', id: 'g9', proposed: true }
  const faces = base.faces.map((f: any) => f.alias === 'me' ? { ...f, goals: [...goals.slice(0, 2), wait] } : f)
  clearGarden(); AT_BOTTOM.id = null
  const first = await see({ ...base, faces }); expect([petals(Date.now() + 9000).some(p => p.id === 'own:awaken'), mine(first.s).length, box(first.s)]).toEqual([true, 0, false])
  clearGarden(); AT_BOTTOM.id = null
  const { s, $ } = await see(base); expect([mine(s).length > 0, box(s)]).toEqual([true, false])
  await mine(s).find(x => x.on)!.on()
  expect(box(spans(await draw($, {} as any, 108, 'ada', 0, 48)))).toBe(true)
  // never once it was turned down, nor for an account that pays
  for (const o of [{ awakenNo: true }, { free: false, working: {} }]) { clearGarden(); AT_BOTTOM.id = null; expect(mine((await see(at({ sources: [], ...o }))).s).length).toBe(0) }
})
test('the first task rejected, or none found, AWAKEN ~ME is next: not while one waits or an agent works', async () => {
  const busy = items.map((x: any) => x.key === 'I sleep eight hours' ? { ...x, tasked_to: 'claude' } : x)
  const read = async (o: any, now = items) => {
    const x = world(at({ moved: 1, sources: [], ...o })); x.$.process = { run: async (v: string[]) => ({ exitCode: 0, stdout: v.includes('state:get') ? JSON.stringify({ data: now }) : '/bin/hwai', stderr: '' }) }; x.$.clock = { sleep: async () => undefined }; x.$.agent = { list: async () => [] }
    await loadGoals(x.$, {} as any, 'fs_h').catch(() => null); for (let i = 0; i < 200; i++) await Promise.resolve()
    AT_BOTTOM.id = null; AT_BOTTOM.paid = undefined
    return [x.w.a.begun?.includes('fs_h') ?? false, spans(await draw(x.$, {} as any, 108, 'ada', 0, 48)).some(y => y.t?.includes('AWAKEN ~ME'))]
  }
  expect(await read({})).toEqual([true, true])
  expect(await read({ changes: { fs_h: [task('The bakery is thriving')] } })).toEqual([false, false])
  expect(await read({ moved: Date.now() })).toEqual([false, false])
  expect(await read({ changes: undefined })).toEqual([false, false])
  expect((await read({}, busy))[0]).toBe(false)
})
test('the first move is looked for once, only when the new map has goals and nothing waits', async () => {
  const go = async (o: any) => { const x = world(at({ working: { fs_h: null }, ...o })); x.$.agent = { spawn: async (p: any) => { x.w.spawned.push(p); return { agentId: 'a' } } }; x.$.process = { run: async () => ({ exitCode: 0, stdout: '', stderr: '' }) }; await firstMove(x.$).catch(() => undefined); return x.w }
  for (const o of [{ begun: ['fs_h'] }, { changes: { fs_h: [task('The bakery is thriving')] } }, { faces: [{ ...face(), goals: [] }] }, { mapping: true }])
    expect(Object.keys((await go(o)).kept).length).toBe(0)
})

test('before joining there is only Home: a face, a goal\'s page, a list, a team or a search is never drawn', async () => {
  clearGarden()
  const home = (await see(at())).s.map(x => x.t ?? '').join('|')
  for (const o of [{ openFace: 'me' }, { open: { state: 'fs_h', number: '1', key: 'The bakery is thriving' }, selected: '1.1' }, { filter: 'faces' }, { filter: 'teams', openTeam: 't' }, { newFace: true }, { newPick: { kind: 'pick' } },
    { search: { q: '', busy: false, faces: null, fit: null } }, { openFace: 'me', open: { state: 'fs_h', number: '2', key: 'I am strong and rested' } }])
    expect((await see(at(o))).s.map(x => x.t ?? '').join('|')).toBe(home)
})
test('before joining, a press on the map puts in the chat what CHAT on its page would, and stays on Home', async () => {
  const said = async (o: any, find: (x: any) => boolean) => {
    const x = await see(at(o)), got: string[] = []
    ;(x.$ as any).prompt = { fill: async (p: any) => { got.push(p.text ?? p); return { isFilled: true } } }
    await x.s.find(find)!.on()
    return { got: got.join(''), a: x.w.a }
  }
  const on = (scope: string) => (x: any) => x.scope === scope && !!x.on
  const step = await said({}, on('p-fs_h-2.1')), blocked = await said({}, on('p-fs_h-1.1'))
  expect(step.got.includes('I want to discuss premise 2.1 "I sleep eight hours" (open) of the goal "I am strong and rested" (state fs_h).')).toBe(true)
  expect((await see(at({}))).s.some(on('p-fs_h-2'))).toBe(false)   // the goal's own name is only read
  expect(blocked.got.includes('help me unblock it')).toBe(true)
  for (const r of [step, blocked]) expect([r.a.open, r.a.openFace, r.a.page]).toEqual([null, null, 'home'])
  // the same words as the page's own CHAT
  const page = await said({ free: false, working: {}, open: { state: 'fs_h', number: '2', key: 'I am strong and rested' }, selected: '2.1' }, x => x.k === 'discuss-premise')
  expect(step.got.replace("I'm new to 3rdI. ", '')).toBe(page.got)
  // joined, the press opens the page with the step picked
  const paid = await said({ free: false, working: {} }, on('p-fs_h-2.1'))
  expect([paid.a.open?.number, paid.a.selected, paid.got]).toEqual(['2', '2.1', ''])
})
test('before joining, a feed opens its own box on Home, above the line', async () => {
  const x = await see(at()); await x.s.find(y => y.k === 'home-feed-gmail')!.on()
  const s = spans(await draw(x.$, {} as any, 108, 'ada', 0, 48))
  expect([x.w.a.openFace, s.some(y => y.k === 'sync-gmail'), s.some(y => y.k === 'feed-set-gmail')]).toEqual([null, true, true])
})

test('after the first goals, no UNBLOCK shows while the first task is looked for; one does once that ends with none', async () => {
  const next = { fs_h: { picks: [{ key: 'the oven is chosen', do: 'Choose the oven', frees: 'It can be ordered.' }], order: [] } }, none = { fs_h: null }
  const has = async (o: any) => { const t = (await see(at({ working: none, next, ...o }))).s.map(x => x.t ?? '').join(''); return [t.includes('UNBLOCK'), t.includes('I\'m finding what Agent'), t.includes('SPAWN AGENT')] }
  NEWEST.set('fs_h', 1 as any)      // the goals were read
  expect(await has({})).toEqual([false, true, false])                       // about to be looked for
  expect(await has({ moved: Date.now() })).toEqual([false, true, false])    // being looked for
  expect(await has({ moved: Date.now(), changes: { fs_h: [task('The bakery is thriving')] } })).toEqual([false, false, true])
  expect(await has({ moved: 1 })).toEqual([true, false, false])             // over, with nothing found
  // over when its agent is, not before; and for good
  const x = world(at({ working: none, next, moved: Date.now() })), d = 'Find the first move on your map', sets: any[] = []
  let list: any[] = [{ id: 'a', description: d, status: 'running' }]
  Object.assign(x.$, { agent: { list: async () => list }, process: { run: async () => ({ exitCode: 1, stdout: '', stderr: '' }) } })
  ;(x.$ as any).store = { get: async () => undefined, set: async (k: string, v: any) => { sets.push([k, v]); return { isSet: true } } }
  await moveOver(x.$ as any, {} as any)
  expect([x.w.a.moved === 1, sets.length]).toEqual([false, 0])
  list = [{ id: 'a', description: d, status: 'completed' }]
  await moveOver(x.$ as any, {} as any)
  expect([x.w.a.moved, sets.some(([k, v]) => k === 'first-move:fs_h' && v === 1)]).toEqual([1, true])
  NEWEST.delete('fs_h')
})
test('the account page says what the plan gives in full, however narrow; the box grows and its button stays', async () => {
  const words = '1 face, 1 state and 1 working goal, until you add $5 of credits or choose a plan.'
  for (const w of [108, 88, 60]) {
    const x = world(at({ page: 'account', account: { sub: { plan: 'free' }, conn: [] } }))
    const rows = await draw(x.$, {} as any, w, 'ada', 0, 48), t = rows.map((r: any) => spans([r]).map(z => z.t ?? '').join(''))
    const i = t.findIndex((l: string) => l.includes('1 face')), j = t.findIndex((l: string) => l.includes('a plan.') || l.includes('UPGRADE PLAN'))
    expect([i > 0, t.slice(i, j + 1).join(' ').replace(/UPGRADE PLAN|[║│]/g, ' ').replace(/\s+/g, ' ').includes(words), t.join('').includes('UPGRADE PLAN')]).toEqual([true, true, true])
  }
})
test('JOIN: the two plans are boxes side by side, near square; one under the other in a narrow pane', async () => {
  for (const [w, both] of [[120, true], [88, true], [72, true], [60, false]] as const) {
    const rows = await draw(world(at({ page: 'join', join: { step: 'plans' } })).$, {} as any, w, 'ada', 0, 48), t = rows.map((r: any) => spans([r]).map(z => z.t ?? '').join(''))
    const tops = t.filter((l: string) => l.includes('╔')), box = tops.find((l: string) => /╔═+╗/.test(l))!.match(/╔═+╗/)![0].length
    expect([tops.some((l: string) => l.split('╔').length === 3), t.some((l: string) => l.includes('CONNECT') && l.includes('PRO')), box <= 36]).toEqual([both, both, true])
    expect(Math.max(...t.map((l: string) => [...l].length))).toBeLessThanOrEqual(w)
    expect(t.join(' ').includes('1.5M source tokens') && t.join(' ').replace(/\s+/g, ' ').includes('add a card and $5 on your account page')).toBe(true)
  }
})
test('a card added in the browser shows by itself with $5 to add, and paying lifts the free limits at once', async () => {
  let card = false, active = false
  const x = world(at({ page: 'account', account: { sub: { plan: 'free' }, conn: [], cards: [], cardUrl: 'https://pay.example' }, accountTab: 'credits' }))
  ;(x.$ as any).process = { run: async (argv: string[]) => { const l = argv.join(' ')
    return { exitCode: 0, stderr: '', stdout: JSON.stringify(l.includes('account:cards') ? { data: card ? [{ brand: 'visa', last4: '4242' }] : [] } : l.includes('account:balance') ? { is_active: active, balance_usd: active ? 5 : 0 } : l.includes('account:subscription') ? { plan: 'free' } : {}) } } }
  Object.assign(x.$, { env: { get: async () => undefined } })
  await checkCard(x.$ as any, {} as any)
  expect(x.w.a.account.cardUrl).toBe('https://pay.example')
  card = true
  await checkCard(x.$ as any, {} as any)
  const s = spans(await draw(x.$, {} as any, 108, 'ada', 0, 48))
  expect([x.w.a.account.cardUrl, s.some(z => z.k === 'topup-5'), x.w.a.free]).toEqual([undefined, true, true])
  active = true
  await s.find(z => z.k === 'topup-5')!.on()
  expect([x.w.a.free, x.w.a.working]).toEqual([false, {}])
})
test('with nothing to say, the line under Home\'s map is the map\'s legend; a note takes its place, and with no map there is neither', async () => {
  const words = async (o: any, w = 108) => (await draw(world(at(o)).$, {} as any, w, 'ada', 0, 48)).map((r: any) => spans([r]).map(z => z.t ?? '').join(''))
  const quiet = { free: false, working: {}, begun: ['fs_h'], changes: {} }
  const all = ['done', 'open', 'blocked', 'waiting', 'tasked']
  NEWEST.set('fs_h', 1 as any)      // the goals were read
  const wide = (await words(quiet)).filter((l: string) => l.includes('◆ blocked'))
  expect([wide.length, all.every(k => wide[0]!.includes(k))]).toEqual([1, true])
  const narrow = (await words(quiet, 44)).join('\n')
  expect(all.every(k => narrow.includes(` ${k}`))).toBe(true)
  expect((await words({ changes: { fs_h: [task('The bakery is thriving')] } })).join('').includes('◆ blocked')).toBe(false)
  expect((await words({ ...quiet, faces: [{ ...face(), goals: [] }] })).join('').includes('◆ blocked')).toBe(false)
  NEWEST.delete('fs_h')
})

test('JOIN says what was pressed when a proposal that needs a plan opened it, and nothing when JOIN itself did', async () => {
  const text = (rs: any[]) => rs.map(r => r.map((x: any) => x.t ?? '').join('')).join('\n')
  const team = { state: 'fs_h', id: 'prp_t', kind: 'create_team', offer: 'a team for the bakery', note: null, author: null, goal: 'The bakery is thriving', what: '', refs: [], applies: true, whyNot: null, says: [] }
  const x = world(at({ changes: { fs_h: [team] } })), d = async () => await draw(x.$, {} as any, 108, 'ada', 0, 48)
  await spans(await d()).find(y => y.k === 'acc-prp_t')!.on()
  expect([x.w.a.page, text(await d()).includes('Creating a team needs a plan.')]).toEqual(['join', true])
  const y = world(at()), e = async () => await draw(y.$, {} as any, 108, 'ada', 0, 48)
  await spans(await e()).find(q => q.k === 'join')!.on()
  expect([y.w.a.page, text(await e()).includes('needs a plan.')]).toEqual(['join', false])
})
test('ABOUT stands left of JOIN; its film takes the place of the page under the top row, in the middle, and closes', async () => {
  const text = (rs: any[]) => rs.map(r => r.map((x: any) => x.t ?? '').join(''))
  for (const cols of [62, 80, 108]) {
    const x = world(at()), d = async () => await draw(x.$, {} as any, cols, 'ada', 0, 48, 1_000_000), before = await d()
    const keys = before[0]!.filter((y: any) => y.k).map((y: any) => y.k)
    expect(keys.indexOf('about-film')).toBe(keys.indexOf('join') - 1)
    expect(text(before)[0]).toContain('⏵ ABOUT ')
    await spans(before).find(y => y.k === 'about-film')!.on()
    const open = await d(), t = text(open), a0 = t.findIndex(l => l.includes('╔═ ABOUT')), b0 = t.findIndex(l => l.includes('╚'))
    expect(b0 - a0).toBeGreaterThan(8)
    // in the middle of the pane, whole, with nothing else but the top row
    expect(Math.abs(a0 - (47 - b0))).toBeLessThanOrEqual(1)
    expect(t[0]).toBe(text(before)[0])
    expect(t.slice(1, a0).join('').trim() + t.slice(b0 + 1).join('').trim()).toBe('')
    expect(Math.max(...t.map(l => [...l].length))).toBeLessThanOrEqual(cols)
    await spans(open).find(y => y.k === 'about-close')!.on()
    expect(text(await d())).toEqual(text(before))
  }
  // another page closes it. On JOIN's page the top row has only JOIN ✕, at the far right, and ABOUT is in the page
  const y = world(at({ film: true })), page = async () => await draw(y.$, {} as any, 108, 'ada', 0, 48, 1_000_000)
  await spans(await page()).find(q => q.k === 'join')!.on()
  expect([y.w.a.page, y.w.a.film]).toEqual(['join', false])
  const j = await page(), jt = text(j), h = jt.findIndex(l => l.includes('JOIN HEADWATERS'))
  expect(j[0]!.filter((q: any) => q.k).map((q: any) => q.k)).toEqual(['back-home', 'close-join'])
  expect(jt[0]!.trimEnd().endsWith('JOIN ✕')).toBe(true)
  expect(jt[h]).toContain('JOIN HEADWATERS   ⏵ ABOUT ')     // two cells, then the button's own
  // ABOUT is the page's one yellow button; both plans are the app's primary
  const look = (k: string) => spans(j).find(q => q.k === k)!.bg
  expect(look('plan-connect')).toBe(look('plan-pro'))
  expect(look('plan-connect') === look('about-film')).toBe(false)
  await spans(j).find(q => q.k === 'about-film')!.on()
  const film = await page()
  expect(text(film).some(l => l.includes('╔═ ABOUT')) && !text(film).some(l => l.includes('CHOOSE A PLAN'))).toBe(true)
  // ✕ goes back to JOIN
  await spans(film).find(q => q.k === 'about-close')!.on()
  expect([y.w.a.page, text(await page())]).toEqual(['join', jt])
  // on every page, whoever it is: before the first goal, once joined, on My Account, choosing a feed, and who you are
  const none = { ...face(), goals: face().goals.map((g: any) => ({ ...g, proposed: true })) }
  for (const o of [{ faces: [none] }, { free: false, working: {} }, { free: false, working: {}, page: 'account' }, { page: 'account' }, { stage: 1, page: 'feeds', addFeed: true }, { stage: 0, page: 'about' }]) for (const cols of [80, 108]) {
    const z = world(at(o)), d = async () => await draw(z.$, {} as any, cols, 'ada', 0, 48, 1_000_000), rows = await d(), b = rows[0]!.find((q: any) => q.k === 'about-film') as any
    expect([o, !!b, Math.max(...text(rows).map(l => [...l].length)) <= cols]).toEqual([o, true, true])
    await b.on()
    const open = await d()
    expect([text(open).some(l => l.includes('╔═ ABOUT')), text(open)[0]]).toEqual([true, text(rows)[0]])
    await spans(open).find(q => q.k === 'about-close')!.on()
    expect(text(await d())).toEqual(text(rows))
  }
})

test('the plan paid for counts: the one chosen or TEAM goes on, another one is said and BACK shows the account', async () => {
  const pay = async (plan: string, got: string, status = 'active') => {
    const x = world(at({ page: 'join', prev: 'home', join: { step: 'pay', plan, url: 'https://pay.example/x' } }))
    x.$.process = { run: async (argv: string[]) => { const d: any = argv[1] === 'account:show' ? { plan: got, subscription_status: status } : argv[1] === 'account:subscription' ? { plan: got, status } : {}; return { exitCode: argv[1] === 'account:connect' ? 1 : 0, stdout: JSON.stringify(d), stderr: '' } }, spawn: () => (async function* () { return { code: 1 } })() }
    await checkPaid(x.$, {} as any)
    return x
  }
  for (const [plan, got] of [['pro', 'pro'], ['connect', 'connect'], ['pro', 'team'], ['connect', 'team']] as const) {
    const { w } = await pay(plan, got)
    expect([plan, got, w.a.join.step, w.a.join.got, w.a.free]).toEqual([plan, got, 'link', got, false])
  }
  for (const [got, status] of [['free', 'active'], ['pro', 'incomplete'], ['team', 'past_due']] as const) expect((await pay('pro', got, status)).w.a.join).toEqual({ step: 'pay', plan: 'pro', url: 'https://pay.example/x' })
  for (const [plan, got] of [['pro', 'connect'], ['connect', 'pro']] as const) {
    const { w, $ } = await pay(plan, got), page = async () => spans(await draw($, {} as any, 108, 'ada', 0, 48)), s = await page(), t = s.map(x => x.t ?? '').join('').replace(/[\s║]+/g, ' ')
    expect([w.a.join.step, w.a.free]).toEqual(['pay', false])
    expect(t).toContain(`YOU ARE ON ${got.toUpperCase()}`); expect(t).toContain(`You chose ${plan.toUpperCase()} here`)
    // no link left to pay a second time
    expect(s.map(x => x.k).filter(k => k?.startsWith('pay-'))).toEqual(['pay-back']); expect(t).not.toContain('pay.example')
    await s.find(x => x.k === 'pay-back')!.on(); await new Promise<void>(r => { (globalThis as any).setTimeout(r, 20) })
    expect([w.a.page, w.a.join, w.a.account?.sub?.plan]).toEqual(['account', null, got])
    expect((await page()).map(x => x.t ?? '').join('')).toContain(got.toUpperCase())
  }
})

const acct = (plan: string, linked: boolean, o: any = {}) => at({ page: 'account', free: plan === 'free', account: { sub: { plan, status: 'active', allowances: {} }, conn: linked ? [{ provider: 'openai' }] : [], cards: [] }, ...o })
const lines = async (a: any, w = 108) => { const x = world(a), rows = await draw(x.$, {} as any, w, 'ada', 0, 48); return { ...x, s: spans(rows), t: rows.map((r: any) => spans([r]).map(z => z.t ?? '').join('')) } }
test('MY ACCOUNT: the plan button is quiet but where there is a larger plan to go to, and LOG OUT is quiet', async () => {
  const quiet = (s: any[], k: string) => { const b = s.find(x => x.k === k); return [b.t.trim(), b.bg === '#2a383e'] }
  for (const [plan, label, dim] of [['free', 'UPGRADE PLAN', false], ['connect', 'UPGRADE PLAN', false], ['pro', 'CHANGE PLAN', true], ['team', 'CHANGE PLAN', true]] as const) {
    const { s } = await lines(acct(plan, true))
    expect(quiet(s, 'change-plan')).toEqual([label, dim]); expect(quiet(s, 'logout')).toEqual(['LOG OUT', true])
  }
})
test('MY ACCOUNT: opens on LINKS, in yellow, only for a monthly plan without ChatGPT; else on USAGE', async () => {
  for (const [plan, linked, opens] of [['team', false, 'CHATGPT'], ['connect', false, 'CHATGPT'], ['pro', true, 'ALLOWANCES'], ['free', false, 'ALLOWANCES']] as const) {
    const { s } = await lines(acct(plan, linked)), tab = s.find(x => x.t === ' LINKS ')
    expect([s.some(x => x.t === opens), tab.bg === '#c8ff37', tab.k === undefined]).toEqual([true, opens === 'CHATGPT', opens === 'CHATGPT'])
  }
  // read, the page keeps the tab it opened on, or the one pressed; a list of links that could not be read is not "none"
  for (const [plan, conn, was, tab] of [['team', '[]', null, 'links'], ['team', '[{"provider":"openai"}]', null, 'usage'], ['team', '[]', 'credits', 'credits'], ['team', null, null, 'usage']] as const) {
    const x = world(at({ page: 'account', accountTab: was }))
    ;(x.$ as any).process = { run: async (argv: string[]) => ({ exitCode: argv[1] === 'account:connections' && !conn ? 1 : 0, stderr: '', stdout: argv[1] === 'account:connections' ? conn ?? '' : JSON.stringify(argv[1] === 'account:subscription' ? { plan } : {}) }) }
    await loadAccount(x.$, {} as any)
    expect(x.w.a.accountTab).toBe(tab)
  }
})
test('MY ACCOUNT: each tab shows its own sections and no other', async () => {
  const all = { usage: ['ALLOWANCES', 'USAGE'], links: ['CHATGPT'], credits: ['API CREDITS'], settings: ['VERSIONS', '3RDI SETTINGS'] }, heads = Object.values(all).flat()
  for (const [k, own] of Object.entries(all)) { const { s } = await lines(acct('pro', true, { accountTab: k })); expect(heads.filter(h => s.some(x => x.t === h))).toEqual(own) }
  const x = await lines(acct('pro', true, { accountTab: 'usage' })); await x.s.find(z => z.k === 'account-tab-settings')!.on(); expect(x.w.a.accountTab).toBe('settings')
})
test('LINK CHATGPT is yellow and on the first line of its text, which is never cut', async () => {
  for (const w of [108, 70, 50]) {
    const { s, t } = await lines(acct('team', false), w), i = t.findIndex((l: string) => l.includes('LINK CHATGPT')), b = s.find(x => x.k === 'chat-link')
    expect([t[i]!.includes('Run qualifying'), b.bg]).toEqual([true, '#c8ff37'])
    expect(t.slice(i, i + 5).join(' ').replace('LINK CHATGPT', ' ').replace(/\s+/g, ' ')).toContain('Run qualifying OpenAI decoders on your ChatGPT plan, at no extra cost.')
    expect(Math.max(...t.map((l: string) => [...l].length))).toBeLessThanOrEqual(w)
  }
})

test('SETTINGS: alerts, then Sync default in line with them; PLAY IT is on the chime row and only plays the sound', async () => {
  const o = { accountTab: 'settings' }, a = acct('pro', true, o); a.account.prefs = { feed_sync_seconds: 3600 }
  const { $, s, t } = await lines(a), row = (x: string) => t.findIndex((l: string) => l.includes(x)), col = (x: string) => t[row(x)]!.indexOf(x)
  const order = ['Focus', 'Notifications', 'Chime', 'Sync default', 'how often new feeds'].map(row)
  expect([order.every(n => n >= 0), [...order].sort((p, q) => p - q)]).toEqual([true, order])
  // the hints, the first choice's button and the words under it start in one column
  expect([col('make this a'), col('a soft sound'), col('how often'), t[row('Sync default')]!.search(/ [●○] /)]).toEqual([27, 27, 27, 27])
  expect(t[row('Chime')]!.trimEnd().endsWith('PLAY IT')).toBe(true)
  let played = 0, told = 0; ($ as any).audio = { play: async () => { played++ } }; ($ as any).process = { run: async () => { told++; return { exitCode: 0 } } }
  await s.find(x => x.k === 'al-play')!.on(); expect([played, told]).toEqual([1, 0])
  for (const w of [70, 50]) { const n = { ...a }; expect(Math.max(...(await lines(n, w)).t.map((l: string) => [...l].length))).toBeLessThanOrEqual(w) }
})

test('MY ACCOUNT: the box says how the plan stands, in words', async () => {
  for (const [sub, say] of [[{ status: 'active' }, 'plan active'], [{ status: 'past_due' }, 'plan past due'], [{ status: 'active', cancel_at_period_end: true }, 'plan ends']] as const) {
    const a = acct('pro', true); Object.assign(a.account.sub, sub)
    expect((await lines(a)).t.find((l: string) => l.includes(' PRO '))).toContain(say)
    expect((await lines(a)).t.some((l: string) => /USAGE  since/.test(l))).toBe(true)
  }
})
