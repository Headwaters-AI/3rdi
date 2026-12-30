import { CLOCK } from '../hooks/film'
import { unmap } from '../hooks/mapped'
import { test, expect } from 'claude-code/testing'
import { clearWeather } from '../hooks/weather'
import { clearGarden } from '../hooks/flowers'
import { evenly, NEWEST, READING, wrap, heldRows, launch, redone, lively, withTaken, holdTime, nextAt, onTheClock, APP0, AT_BOTTOM, FIRST_SYNC, PREMIERE, NEXT, chosenOf, draw, paint, goalsOf, nextTaskColor, openFaceAt } from '../hooks/app'

const P = (number: string | null, key: string, o: any = {}) => ({ type: 'premise', number, key, parent: null, role: null, truth: 'open', status: 'stated', op: null, await: null, tasked_to: null, children: [], ...o })
const tree = (n: number, key: string, parts: [string, any?][]) => [P(`${n}`, key, { role: 'goal', op: 'and', children: parts.map(p => p[0]) }), ...parts.map(([k, o], i) => P(`${n}.${i + 1}`, k, { parent: key, ...o }))]
const DONE = { truth: 'proved' }, YOU = { await: 'authority' }
const items = [
  ...tree(1, 'The bakery on Elm Street is thriving', [['the lease is renewed', DONE], ['the oven is chosen', YOU], ['somebody opens every morning'], ['the quotes are compared', { tasked_to: { author: 'an agent' } }], ['the shop is painted', DONE]]),
  ...tree(2, 'I am strong and rested', [['I sleep eight hours'], ['I swim on Tuesdays', DONE], ['the knee is looked at', YOU]]),
  ...tree(3, 'The choir sings somewhere new every season', [['two venues are asked'], ['the spring date is set', YOU], ['the music is printed', DONE]]),
  P(null, 'The garden feeds us', { role: 'goal', status: 'proposed', description: 'You wrote about seeds three times.' }),
] as any
const feed = (title: string, o: any = {}) => ({ feed: title.toLowerCase(), title, blurb: '', problem: null, status: 'done', phase: 3, pct: 0, note: '', at: Date.now() + 272 * 60_000 + 5000, ...o })
const face = (goals: any[]) => ({ alias: 'me', name: 'Ada', specialty: '', stateId: 'fs_h', shared: [], goals })
const change = (o: any = {}) => ({ state: 'fs_h', id: 'prp_1', kind: 'new_step', note: null, author: null, goal: 'I am strong and rested', what: 'a walk every evening', refs: [], applies: true, whyNot: null, says: [], ...o })
const PICK = { key: 'the oven is chosen', do: 'Choose the oven', frees: 'Agent can order it.', minutes: 5 }
const at = (o: any = {}) => ({ ...APP0, page: 'home', stage: 4, feedsLoaded: true, feeds: [feed('Gmail'), feed('Signal')], faces: [face(goalsOf('fs_h', items))],
  next: { fs_h: { picks: [PICK], order: [PICK, { goal: 'The garden feeds us' }] } }, changes: { fs_h: [change()] }, ...(AT_BOTTOM.id = o.bottom ?? null, o) })
// where the map starts: its first row of clouds
const mapAt = (t: string) => t.search(/\n[^\n]*[\u2801-\u28ff]{5}/)
const flat = (rows: any[]): string => rows.map(r => r.map((x: any) => x.block ? flat(x.block.rows) : x.input ? x.input.value : x.t).join('')).join('\n')
const spans = (rs: any[]): any[] => rs.flatMap(r => r.flatMap((x: any) => x.block ? spans(x.block.rows) : [x]))
const world = (a: any) => { const w = { a, version: 1 }; return { w, $: { state: { get: async () => ({ value: w.a, version: w.version }), set: async (_: any, v: any, o: any) => { if (o?.ifVersion !== undefined && o.ifVersion !== w.version) return { isSet: false }; w.a = v; w.version++; return { isSet: true } } } } as any } }
// `bottom`: what the person was looking at when this is drawn
const rowsOf = async (a: any, cols = 108, h = 48) => (AT_BOTTOM.id = a.bottom ?? null, draw)(world(a).$, {} as any, cols, 'ada', 0, h)
const page = async (a: any, cols?: number, h?: number) => flat(await rowsOf(a, cols, h))

test('Home is where the app opens: the feeds, every goal on one map with its name, one thing at the bottom', async () => {
  for (const filter of ['home', 'goals', 'all']) {
    const p = await page(at({ filter })), i = (t: string) => p.indexOf(t)
    expect(p.includes('⢿⡷ HOME ▽')).toBe(true)
    const order = ['ᗧ 1  ', ' ◔ VIEW ', ' ADD FEED ', ' GMAIL ', ' SIGNAL ', ' in 4h32m', 'The bakery on', ' UNBLOCK', ' CLEAR   ᗣ AGENT ', 'Choose the oven', 'Agent can order it.'].map(i)
    expect(order.every((x, n) => x > (order[n - 1] ?? -1))).toBe(true)
    expect(p.includes('The garden feeds us') || p.includes('a walk every evening')).toBe(false)   // one at a time
  }
})
test('it fits the pane: no row wider than it, and the map gives way to the box', async () => {
  for (const [w, h] of [[108, 48], [80, 40], [62, 30]] as const) for (const bottom of [null, 'step:the oven is chosen']) {
    const rows = await rowsOf(at({ bottom }), w, h)
    expect(Math.max(...flat(rows).split('\n').map(l => [...l].length)) <= w).toBe(true)
    if (h >= 40) expect(rows.length <= h).toBe(true)
  }
})
test('one at a time, whole, with no MORE or SKIP; it stays until it is answered, whatever comes in', async () => {
  const s0 = await page(at())
  expect([' MORE ', ' SKIP ', ' LESS '].some(t => s0.includes(t))).toBe(false)
  // another becomes the agent's first choice: what is there stays, and the new one comes after it
  const { w, $ } = world(at()), see = async () => flat(await draw($, {} as any, 108, 'ada', 0, 48))
  expect((await see()).includes('Choose the oven')).toBe(true)
  w.a = { ...w.a, next: { fs_h: { picks: [PICK], order: [{ goal: 'The garden feeds us' }, PICK] } } }
  expect((await see()).includes('Choose the oven')).toBe(true)
  w.a = { ...w.a, next: { fs_h: { picks: [], order: [{ goal: 'The garden feeds us' }] } } }
  expect((await see()).includes('The garden feeds us')).toBe(true)
  const open = await page(at({ bottom: 'goal:The garden feeds us' }))
  expect(['You wrote about seeds three times.', 'CREATE GOAL ✕ ', ' ✎ EDIT ', ' ᗣ AGENT ', ' ACCEPT '].every(t => open.includes(t)) && !open.includes(' MORE ') && !open.includes(' LESS ')).toBe(true)
  expect((await page(at({ bottom: 'prp:gone' }))).includes('Choose the oven')).toBe(true)      // what was open is gone: the next one
})
test('a proposed goal renamed with its pen stays where it is', async () => {
  const as = (key: string) => [face(goalsOf('fs_h', items.map((x: any) => x.key === 'The garden feeds us' ? { ...x, key, id: 'prem_garden' } : x.parent === 'The garden feeds us' ? { ...x, parent: key } : x)))]
  for (const key of ['The garden feeds us', 'The garden feeds the street']) {
    const open = await page({ ...at({ bottom: 'goal:prem_garden' }), faces: as(key) })
    expect([key, 'You wrote about seeds three times.', ' ACCEPT '].every(t => open.includes(t)) && !open.includes(' MORE ')).toBe(true)
  }
})
test('CLEAR on a step takes it off Home, for good unless the step changes; its goal keeps it', async () => {
  const { w, $ } = world(at({ bottom: 'step:the oven is chosen' })), kept: any = {}
  $.store = { set: async (k: string, v: any) => { kept[k] = v } }
  const open = spans(await draw($, {} as any, 108, 'ada', 0, 48))
  expect(open.filter(x => ['home-clear', 'home-unblock'].includes(x.k)).map(x => x.t)).toEqual([' CLEAR ', ' ᗣ AGENT '])
  await open.find(x => x.k === 'home-clear')!.on()
  expect(Object.keys(kept['home.cleared'])).toEqual(['fs_h the oven is chosen'])
  const after = await page(w.a)
  expect(after.includes('Choose the oven') || !after.includes('The garden feeds us')).toBe(false)
  expect(w.a.faces[0].goals.some((y: any) => y.waits.some((q: any) => q.what === 'the oven is chosen'))).toBe(true)
  const changed = items.map((x: any) => x.key === 'the oven is chosen' ? { ...x, updated_at: '2027-01-02T00:00:00Z' } : x)
  expect((await page({ ...w.a, faces: [face(goalsOf('fs_h', changed))] })).includes('Choose the oven')).toBe(true)
})
test('ADD FEED opens over the map, on Home, and the map keeps its size below it', async () => {
  clearWeather(); clearGarden()
  const { w, $ } = world(at()), see = async () => draw($, {} as any, 108, 'ada', 0, 48), before = await see()
  Object.assign($, { process: { run: async () => ({ exitCode: 1, stdout: '', stderr: '' }) }, tool: { list: async () => [] }, store: { get: async () => undefined, set: async () => ({}) } })
  await spans(before).find(x => x.k === 'home-add-feed')!.on()
  const t = flat(await see()), at0 = [' FIT ', 'Custom local feeds', 'The bakery on', ' UNBLOCK'].reduce((i, x) => i < 0 ? i : t.indexOf(x, i), 0)
  expect([w.a.openFace, w.a.addFeed, at0 > 0]).toEqual([null, true, true])
  expect(t.slice(mapAt(t))).toBe(flat(before).slice(mapAt(flat(before))))
  // it takes the feeds' whole place, trust step too: only its box is there, and its ✕ brings them back
  for (const pick of [null, 'gmail']) {
    w.a = { ...w.a, addPick: pick }
    const ls = await see(), top = flat(ls).slice(0, mapAt(flat(ls)))
    expect([spans(ls).some(x => x.k === 'home-add-feed'), top.includes('Add as many'), top.includes('Each feed has'), spans(ls).some(x => x.k === 'home-feed-gmail'), spans(ls).some(x => x.k === 'add-close')]).toEqual([false, false, false, false, true])
  }
  await spans(await see()).find(x => x.k === 'add-close')!.on()
  expect(flat(await see())).toBe(flat(before))
})
test('a feed opens ~me on FEEDS with its N NEW closed and its own settings open', async () => {
  for (const [k, add] of [['home-feed-gmail', false]] as const) {
    const { w, $ } = world(at())
    const scrolled: string[] = []
    Object.assign($, { clock: { sleep: async () => undefined }, ui: { invalidate: () => undefined, scroll: async (x: any) => { scrolled.push(x.to.key); return {} } }, process: { run: async () => ({ exitCode: 1, stdout: '', stderr: '' }) }, store: { get: async () => undefined, set: async () => ({}) } })
    await spans(await draw($, {} as any, 80, 'ada', 0, 48)).find(x => x.k === k)!.on()
    expect([w.a.openFace, w.a.faceTab, w.a.addFeed, w.a.propsOpen]).toEqual(['me', 'feeds', add, ['shut:feeds:me']])
    expect(scrolled).toEqual(['feed-set-gmail'])
    // Home's feeds are there at once, and only the pressed one shows its settings
    const ks = spans(await draw($, {} as any, 80, 'ada', 0, 48)).map(x => [x.k, x.name])
    expect(ks.filter(x => String(x[0]).startsWith('feed-set-')).map(x => `${x[0]} ${x[1]}`)).toEqual(['feed-set-gmail Close settings', 'feed-set-signal ⚙︎ ◐'])
    expect([ks.some(x => x[0] === 'disc-gmail'), ks.some(x => x[0] === 'disc-signal')]).toEqual([true, false])
  }
})
test('a face closed, HOME shows no feeds of its own, and reads ~me\'s again', async () => {
  const { w, $ } = world(at({ openFace: 'soprano' })), ran: string[] = []
  Object.assign($, { process: { run: async (x: any) => { ran.push(JSON.stringify(x)); return { exitCode: 1, stdout: '', stderr: '' } } }, store: { get: async () => undefined, set: async () => ({}) } })
  await openFaceAt($, {} as any, null)
  expect([w.a.openFace, w.a.feeds, w.a.feedsLoaded]).toEqual([null, [], false])
})
test('a task and an offer are rejected, discussed or taken where they are', async () => {
  const none = { goals: [], next: {}, waiting: [] }
  const task = change({ id: 'prp_t', kind: 'task', what: 'the oven is chosen', goal: 'the bakery is on solid ground', task: { key: 'Compare the three oven quotes', prompt: 'Read them and set them side by side' } })
  const offer = change({ id: 'prp_o', kind: 'create_face', what: '', offer: 'A pastry chef who knows your bakery', about: 'Made from 40 recipes you sent yourself.' })
  for (const [ch, eyebrow, take, says] of [[task, 'TASK', ' SPAWN AGENT ', 'the oven is chosen'], [offer, 'CREATE FACE', ' CREATE FACE ', '⢿⡷ Made from 40 recipes you sent yourself']] as const) {
    const a = at({ ...none, changes: { fs_h: [ch] }, faces: [face([])] })
    const open = spans(await draw(world(a).$, {} as any, 108, 'ada', 0, 48))
    expect(open.filter(x => [`dis-${ch.id}`, `chat-${ch.id}`, `acc-${ch.id}`].includes(x.k)).map(x => x.t)).toEqual([' ✕ ', ' ᗣ AGENT ', take])
    const text = await page(a)
    expect(text.includes(`${eyebrow} ✕ `) && !text.includes('REJECT') && text.includes(says)).toBe(true)
    if (eyebrow === 'TASK') expect(open.find(x => x.k === `acc-${ch.id}`)!.bg).toBe(nextTaskColor('fs_h'))
  }
})
test('nothing waits: only the map; and before any goal, the person\'s own first one', async () => {
  const quiet = await page(at({ next: {}, changes: {}, faces: [face(goalsOf('fs_h', items.filter((x: any) => x.status !== 'proposed')))] }))
  expect(quiet.includes('The bakery on') && !quiet.includes(' SKIP ') && !quiet.includes(' MORE ')).toBe(true)
  const none = await page(at({ next: {}, changes: {}, feeds: [], faces: [{ ...face([]), stateId: null }] }))
  expect(none.includes('What do you want to be true?') && none.includes('No feed yet') && !none.includes('will appear here')).toBe(true)
})
test('from CONNECT until the goals are there Home waits: a goal of your own is asked for only after', async () => {
  const none = { next: {}, changes: {}, faces: [{ ...face([]), stateId: null }], free: true }, ask = 'What do you want to be true?'
  const gm = (o: any) => [{ ...feed('Gmail'), ...o }], has = async (o: any) => { const t = await page(at({ ...none, ...o })); return [t.includes(ask), t] as const }
  try {
    FIRST_SYNC.on = true; PREMIERE.over = true          // (the film was skipped: film.test.ts has it playing)
    // the feed is being connected; it is connected and not read yet; it was read and the goal agent is not started yet
    for (const o of [{ feeds: [], busy: 'Connecting…' }, { feeds: [] }, { feeds: gm({ status: 'done' }) }]) {
      const [asked, t] = await has(o)
      expect([asked, t.includes('No feed yet'), t.includes('ADD FEED'), t.includes('⢿⡷ I\'m reading')]).toEqual([false, false, false, true])
    }
    // it could not be read: nothing to wait for
    expect((await has({ feeds: gm({ status: 'error', note: 'x' }) }))[0]).toBe(true)
    FIRST_SYNC.on = false
    expect((await has({ feeds: gm({ status: 'done' }), rejected: 3 }))[0]).toBe(true)
  } finally { FIRST_SYNC.on = false }
})
test('the first sync: the center says what was found, while reading and while the goals are made', async () => {
  const none = { next: {}, changes: {}, faces: [{ ...face([]), stateId: null }] }, gm = (o: any) => [{ ...feed('Gmail'), ...o }]
  const bears = 'I found 2 promises, 3 plans and 1 deadline.', say = 'So far I found 2 promises, 3 plans and 1 deadline'
  expect((await page(at({ ...none, feeds: gm({ status: 'running', phase: 0 }) }))).includes("I'm looking for your plans, promises and deadlines…")).toBe(true)
  expect((await page(at({ ...none, feeds: gm({ status: 'running', phase: 2, bears, note: 'Sending what was found.' }) }))).includes(say)).toBe(true)
  expect((await page(at({ ...none, mapping: true, feeds: gm({ status: 'done', phase: 3, bears }) }))).includes(say)).toBe(true)
  // read by an agent, which only counts what it found
  expect((await page(at({ ...none, mapping: true, feeds: gm({ status: 'done', phase: 3, hits: 4 }) }))).includes('So far I found 4 things that bear on your plans')).toBe(true)
})
test('editing a proposal: Return keeps what was typed; in the goal it goes on to the description, there it saves', async () => {
  const key = 'The garden feeds us', focused: string[] = [], ran: string[][] = []
  const { w, $ } = world(at({ bottom: `goal:${key}`, editing: `prop-fs_h-${key}` }))
  Object.assign($, { clock: { sleep: async () => undefined }, process: { run: async (argv: string[]) => { ran.push(argv); return { exitCode: 1, stdout: '', stderr: 'no network' } } } })
  const inputs = async () => spans(await draw($ as any, { focus: async (k: string) => { focused.push(k) } } as any, 108, 'ada', 0, 48)).filter(x => x.input).map(x => x.input)
  const [name] = await inputs()
  await name.submit('The garden feeds all of us')
  const [name2, about] = await inputs()
  expect([name2.value, name2.key !== name.key, focused.at(-1) === about.key]).toEqual(['The garden feeds all of us', true, true])
  // it could not be saved: both stay as typed
  await about.submit('Seeds, three times.')
  expect(ran.some(r => r.includes('state:edit') && r.includes('The garden feeds all of us') && r.includes('Seeds, three times.'))).toBe(true)
  const [name3, about2] = await inputs()
  expect([name3.value, about2.value, about2.key !== about.key, !!w.a.editing]).toEqual(['The garden feeds all of us', 'Seeds, three times.', true, true])
})
test('the first goals: one at a time, each whole, with its place among them, until all are answered', async () => {
  const NAMES = ['The bakery on Elm Street is thriving', 'I am strong and rested', 'The garden feeds us']
  const first = (accepted: number, stateId: string | null = null) => at({ next: {}, changes: {}, feeds: [feed('Gmail')], faces: [{ ...face([]), stateId, goals: goalsOf('fs_h', NAMES.map((k, i) =>
    P(i < accepted ? `${i + 1}` : null, k, { role: 'goal', status: i < accepted ? 'stated' : 'proposed', description: `Why ${i}.` })) as any) }] })
  const say = ['I found three goals in Gmail. Edit to align them or ✕ to dismiss.', 'Address the remaining goals to advance to the next step.', 'Address the remaining goal to advance to the next step.']
  const boxes = (p: string) => p.split('CREATE GOAL').length - 1
  for (const [accepted, left] of [[0, 3], [1, 2], [2, 1]] as const) {
    AT_BOTTOM.id = null
    const p = await page(first(accepted)), ks = spans(await rowsOf(first(accepted))).map(x => x.k)
    expect([p.includes(say[accepted]!), boxes(p), p.split(' ACCEPT ').length - 1, ks.includes('home-more'), ks.includes('home-skip')]).toEqual([true, 1, 1, false, false])
    expect([left, [0, 1, 2].slice(accepted).filter(i => p.includes(`Why ${i}.`)).length, p.includes(`${accepted + 1}/3`)]).toEqual([left, 1, true])
  }
  // later goals come one at a time again
  const later = await page({ ...first(1, 'fs_h'), begun: ['fs_h'] })
  expect([boxes(later), later.split(' ACCEPT ').length - 1]).toEqual([1, 1])
})
test('the first goals can be looked through before any is answered: with next, or by pressing its flower', async () => {
  const NAMES = ['The bakery on Elm Street is thriving', 'I am strong and rested', 'The garden feeds us']
  const { $ } = world(at({ bottom: null, next: {}, changes: {}, feeds: [feed('Gmail')], awakenNo: false, faces: [{ ...face([]), stateId: null, goals: goalsOf('fs_h', NAMES.map((k, i) => P(null, k, { role: 'goal', status: 'proposed', description: `Why ${i}.` })) as any) }] }))
  AT_BOTTOM.id = null
  let t = Date.now()
  const see = async () => draw($, {} as any, 80, 'ada', 0, 48, t += 8000)
  const shown = (rs: any) => { const p = flat(rs); return [NAMES.findIndex((_, i) => p.includes(`Why ${i}.`)), /(\d)\/3/.exec(p)?.[1]] }
  let rs = await see()
  expect(shown(rs)).toEqual([0, '1'])
  for (const want of [[1, '2'], [2, '3'], [0, '1']]) { await spans(rs).find(x => x.k === 'goal-next')!.on(); expect(shown(rs = await see())).toEqual(want as any) }
  const flowers = [...new Set(spans(rs).filter(x => x.k?.startsWith('fl-')).map(x => x.scope))]
  expect(flowers.sort()).toEqual(['fl-goal:I am strong and rested', 'fl-goal:The bakery on Elm Street is thriving', 'fl-goal:The garden feeds us'])
  await spans(rs).find(x => x.scope === 'fl-goal:The garden feeds us')!.on()
  expect(shown(rs = await see())).toEqual([2, '3'])
  AT_BOTTOM.id = null
})
test('feeds that do not fit are behind ..., which shows them all above the map and pushes the map down', async () => {
  clearWeather()
  const names = ['Gmail', 'Signal', 'Calendar', 'Notion', 'Stripe', 'Slack', 'Figma', 'Outlook', 'Messages', 'Notes', 'GitHub Issues', 'Linear', 'Drive']
  const { w, $ } = world(at({ feeds: names.map(t => feed(t)) })), see = async () => draw($, {} as any, 80, 'ada', 0, 48)
  const shut = await see(), p = flat(shut)
  expect(p.includes(' GMAIL ') && p.includes(' ... ') && !p.includes(' DRIVE ')).toBe(true)
  await spans(shut).find(x => x.k === 'home-feeds')!.on()
  const open = await see(), t = flat(open), line = mapAt(t)
  expect(names.every(n => { const i = t.indexOf(` ${n.toUpperCase()} `); return i > 0 && i < line })).toBe(true)
  expect(Math.max(...t.split('\n').map(l => [...l].length))).toBeLessThanOrEqual(80)
  expect(open.length).toBeGreaterThan(shut.length)      // the map keeps its size: it moves down
  // ... has become ...LESS, after the last feed; every feed is as quiet as it is, and and so is ADD FEED
  expect([t.includes(' ... '), t.indexOf(' ...LESS ') > t.indexOf(' DRIVE ') && t.indexOf(' ...LESS ') < line]).toEqual([false, true])
  const look = (ls: any, k: string) => { const x = spans(ls).find(y => y.k === k)!; return [x.fg, x.bg] }
  expect(look(shut, 'home-feed-gmail')).toEqual(look(shut, 'home-feeds'))
  expect(look(open, 'home-feed-drive')).toEqual(look(open, 'home-feeds'))
  expect(look(shut, 'home-add-feed')).toEqual(look(shut, 'home-feeds'))
  await spans(open).find(x => x.k === 'home-feeds')!.on()
  expect(flat(await see())).toBe(p)
})
test('the number is ~me\'s proposals, and opens them on FACES; at none there is no number', async () => {
  const { w, $ } = world(at()), b = spans(await draw($, {} as any, 108, 'ada', 0, 48)).find(x => x.k === 'waiting')!
  expect(b.t).toBe(' 2 ')
  await b.on()
  expect([w.a.filter, w.a.propsOpen]).toEqual(['faces', ['me']])
  expect(spans(await rowsOf(at({ changes: {}, faces: [face([])] }))).some(x => x.k === 'waiting')).toBe(false)
})
test('a step on the map lights with what is under it, says its number and words in place of the note, and opens; the arrows move the map', async () => {
  const { w, $ } = world(at()), all = spans(await draw($, {} as any, 70, 'ada', 0, 36))
  const says = all.find(x => x.reveals)!.reveals.map((x: any) => [x.scope, flat(x.rows).trim()])
  expect(says).toContainEqual(['p-fs_h-1.2', '◆ 1.2 the oven is chosen'])
  expect(says.some((x: any) => x[0] === 'p-fs_h-1')).toBe(false)   // the goal's own name says nothing
  // the step itself is what answers, in the colour of what it waits on, and it follows its goal
  const step = all.find(x => x.scope === 'p-fs_h-1.2')!
  expect([step.follow, step.name, step.lit.bg ?? step.lit.fg]).toEqual([['p-fs_h-1'], '1.2 the oven is chosen', '#c8ff37'])
  // said under the map, where the note is: after the last of the map's cells
  const rows = await draw($, {} as any, 70, 'ada', 0, 36), at0 = rows.findIndex((r: any) => r.some((x: any) => x.reveals))
  expect(at0).toBeGreaterThan(rows.reduce((m: number, r: any, i: number) => r.some((x: any) => x.k?.startsWith('hm-')) ? i : m, 0))
  // the map's row, above the feeds, which stand on the map: zoom, FIT, the arrows, VIEW and CHAT; what can do nothing now cannot be pressed
  const row = async () => spans(await draw($, {} as any, 70, 'ada', 0, 36)).filter(x => /^home-(zoom|pan|view|chat)/.test(x.k ?? '')).map(x => x.k)
  const text = flat(await draw($, {} as any, 70, 'ada', 0, 36)), order = [' − ', ' + ', ' FIT ', ' ← ', ' ↑ ', ' ↓ ', ' → ', ' ◔ VIEW ', ' ᗣ AGENT ', ' GMAIL ']
  expect(order.reduce((at, t) => at < 0 ? at : text.indexOf(t, at), 0)).toBeGreaterThan(0)
  const press = async (k: string) => spans(await draw($, {} as any, 70, 'ada', 0, 36)).find(x => x.k === k)!.on()
  const side = (await row()).find(k => k.startsWith('home-pan'))!
  await press(side); expect(w.a.homeAt).toBeTruthy()
  await press('home-zoom-in'); expect(w.a.homeZoom).toBe(1.5)
  await press('home-zoom-fit'); expect([w.a.homeZoom <= 1, w.a.homeAt]).toEqual([true, null])
  const fitted = await row(); if (w.a.homeZoom > 0.4) expect(fitted.some(k => k.startsWith('home-pan') || k === 'home-zoom-fit')).toBe(false)
  expect(['home-zoom-in', 'home-chat'].every(k => fitted.includes(k))).toBe(true)
  // the arrows are there only while one of them can move the map; − and FIT always, darker than a dim button when they can do nothing
  for (const [cols, z] of [[70, 1], [108, 1], [108, 2], [108, 0.4]] as const) {
    const m = world(at({ homeZoom: z })), all2 = spans(await draw(m.$, {} as any, cols, 'ada', 0, 48)), t2 = all2.map(x => x.t ?? '')
    const live = all2.some(x => x.k?.startsWith('home-pan'))
    expect(['←', '↑', '↓', '→'].map(q => t2.includes(` ${q} `))).toEqual([live, live, live, live])
    expect([t2.includes(' − '), t2.includes(' FIT ')]).toEqual([true, true])
    const dim = all2.find(x => x.k === 'home-add-feed')!, view = all2.find(x => x.t === ' ◔ VIEW ')!
    // VIEW keeps its place but is off for now: no press, and darker than a dim button
    expect([view.k, view.on, view.bg === dim.bg]).toEqual([undefined, undefined, false])
  }
  // the goal's own name is only read: no press, no hover
  expect(all.some(x => x.k?.startsWith('hm-fs_h-1-'))).toBe(false)
  expect(all.filter(x => x.k?.startsWith('hm-')).length).toBeGreaterThan(0)
})
test('the ranking keeps proposals and proposed goals as well as steps', () => {
  const order = [{ proposal: 'prp_1' }, PICK, { goal: 'The garden feeds us' }]
  expect(chosenOf([P('9', NEXT, { value: JSON.stringify({ picks: order }) })] as any)).toEqual({ picks: [PICK], order })
})

test('a proposal shows only what a yes needs; CHAT has the agent read the rest', async () => {
  const ch = change({ id: 'prp_t', kind: 'task', what: 'the reply is drafted', goal: 'the bakery is on solid ground', note: 'the supplier asked twice', refs: ['gmail://1a2b/3c'],
    task: { key: 'the reply is drafted', prompt: 'Read the supplier thread (messages 1a2b, 3c4d) and draft a reply; send nothing.\nUse the quotes in 1a2b.' }, says: [{ key: 'the reply is drafted', changes: [{ what: 'task', text: 'start work on it' }] }] })
  const a = at({ goals: [], next: {}, waiting: [], changes: { fs_h: [ch] }, bottom: 'prp:prp_t', faces: [face([])] }), t = await page(a)
  expect(['TASK', 'goal: the bakery is on solid ground', 'the reply is drafted'].every(x => t.includes(x))).toBe(true)
  expect(['→ ', 'Read the supplier thread', 'start work', 'because', 'asked twice', '1a2b', 'send nothing', "for ~me's"].some(x => t.includes(x))).toBe(false)
  const { $ } = world(a), got: string[] = []
  ;($ as any).prompt = { fill: async (p: any) => { got.push(p.text ?? p); return { isFilled: true } } }
  await spans(await draw($, {} as any, 108, 'ada', 0, 48)).find(x => x.k === 'chat-prp_t')!.on()
  expect(['prp_t', 'state:proposals --state-id fs_h', 'why it was proposed'].every(x => got.join('').includes(x))).toBe(true)
  // several changes: three, then how many more
  const many = change({ id: 'prp_m', kind: 'restructure', what: '', goal: 'the bakery is on solid ground', says: [1, 2, 3, 4, 5].map(n => ({ key: `step ${n}`, changes: [{ what: 'done', text: 'mark it done' }] })) })
  const m = await page({ ...a, changes: { fs_h: [many] }, bottom: 'prp:prp_m' })
  expect([m.includes('step 3'), m.includes('step 4'), m.includes('and 2 more changes')]).toEqual([true, false, true])
  for (const w of [52, 80]) expect(Math.max(...(await page(a, w)).split('\n').map(l => [...l].length))).toBeLessThanOrEqual(w)
})
test('what a sync does is said at the right, after every feed; the figure beside VIEW moves', async () => {
  const names = ['Gmail', 'Signal', 'Calendar', 'Notion', 'Stripe', 'Slack', 'Figma'], line = (p: string, t: string) => p.split('\n').findIndex(l => l.includes(t))
  const running = names.map((t, i) => feed(t, i < 2 ? { status: 'running' } : {}))
  for (const [cols, homeFeeds] of [[108, false], [70, false], [70, true], [52, true]] as const) {
    const p = await page(at({ feeds: running, homeFeeds }), cols), said = 'syncing 2', y = line(p, said), l = p.split('\n')[y]!
    expect([...l.trimEnd()].length).toBe(cols - 1)
    const last = p.includes(' ...LESS ') ? ' ...LESS ' : p.includes(' ... ') ? ' ... ' : ' FIGMA ', at_ = line(p, last)
    expect(y > at_ || (y === at_ && l.indexOf(said) > l.indexOf(last))).toBe(true)
    expect(Math.max(...p.split('\n').map(x => [...x].length))).toBeLessThanOrEqual(cols)
  }
  const w = world(at()), fig = async (tick: number) => flat(await draw(w.$, {} as any, 108, 'ada', tick, 48)).match(/([ᗣᗧ]) 1 +◔ VIEW/)![1]
  expect([await fig(0), await fig(2)]).toEqual(['ᗧ', 'ᗣ'])
})
test('back on Home, by any way, ADD FEED and ... are closed again', async () => {
  const names = ['Gmail', 'Signal', 'Calendar', 'Notion', 'Stripe', 'Slack', 'Figma', 'Outlook', 'Messages', 'Notes', 'Linear', 'Drive']
  const run = { process: { run: async () => ({ exitCode: 1, stdout: '', stderr: '' }) }, tool: { list: async () => [] }, store: { get: async () => undefined, set: async () => ({}) }, clock: { sleep: async () => undefined }, ui: { invalidate: () => undefined, scroll: async () => ({}) } }
  const base = at({ feeds: names.map(t => feed(t)) }), shut = [false, false]
  for (const left of [{ page: 'account' }, { openFace: 'me' }, { filter: 'faces' }]) {
    const { w, $ } = world({ ...base, homeFeeds: true, addFeed: true, ...left }); Object.assign($, run)
    const ls = spans(await draw($, {} as any, 108, 'ada', 0, 48))
    const back = left.filter ? 'top-filter' : ls.some(x => x.k === 'close-face') ? 'close-face' : 'back-home'
    let b = ls.find(x => x.k === back) ?? ls.find(x => /^(me-close|close-face|x-face)/.test(x.k ?? '')) ?? ls.find(x => x.k === 'top-filter')!
    await b.on()
    // a face closed lands on FACES: Home is one press further
    if (w.a.filter === 'faces' && !w.a.topFilterOpen) await spans(await draw($, {} as any, 108, 'ada', 0, 48)).find(x => x.k === 'top-filter')!.on()
    if (w.a.topFilterOpen) await spans(await draw($, {} as any, 108, 'ada', 0, 48)).find(x => x.k === 'f-home')!.on()
    expect([w.a.page, w.a.openFace ?? null, w.a.addFeed, w.a.homeFeeds]).toEqual(['home', null, ...shut])
  }
  // staying on Home leaves them as they are
  const { w, $ } = world(base); Object.assign($, run)
  await spans(await draw($, {} as any, 80, 'ada', 0, 48)).find(x => x.k === 'home-feeds')!.on()
  expect(w.a.homeFeeds).toBe(true)
})
test('a step that waits on someone else, or on a day to come, has only CHAT; one open, or waiting for a test, has TASK too', async () => {
  const day = new Date(Date.now() + 9 * 864e5).toISOString()
  for (const [o, task] of [[{ await: 'environment' }, false], [{ await: '@bo' }, false], [{ await: 'authority', await_from: day }, false], [{ await: 'the kitchen test passes' }, true], [{ await: null }, true]] as const) {
    const xs = items.map((x: any) => x.key === 'the oven is chosen' ? { ...x, await_from: null, ...o } : x)
    const ks = spans(await rowsOf(at({ faces: [face(goalsOf('fs_h', xs))], filter: 'faces', openFace: 'me', open: { state: 'fs_h', number: '1' }, selected: '1.2' }))).map(x => x.k)
    expect([ks.includes('discuss-premise'), ks.includes('task-premise')]).toEqual([true, task])
  }
})
const drawAt = (a: any, now: number, tick = 0) => draw({ state: { get: async () => ({ value: a, version: 1 }), set: async () => ({}) } } as any, {} as any, 108, 'ada', tick, 48, now)
test('a feed that syncs rains on the map from its own button and leaves other clouds behind; when it ends the last drops land', async () => {
  clearWeather()
  const t0 = Date.now() + 1e7, run = at({ feeds: [feed('Gmail', { status: 'running' }), feed('Signal')] }), calm = flat(await drawAt(at(), t0 - 9e6))
  const drop = (rs: any[]) => spans(rs).filter(x => /[⡇⠇]/.test(x.t) && x.fg === '#e4eef1')
  await drawAt(run, t0)
  const rs = await drawAt(run, t0 + 100), t = flat(rs), ls = t.split('\n'), top = ls.findIndex(l => l.includes(' GMAIL ')), i = ls[top]!.indexOf(' GMAIL ')
  expect([t.includes('syncing 1'), t.includes('Reading'), t.includes('reading Gmail'), lively(t0 + 100)]).toEqual([true, false, false, true])
  let col = -1; { let x = 0; for (const s of rs[top + 1]!) { if (s.fg === '#e4eef1' || /[⡇]/.test(s.t) && drop([[s]]).length) { col = x; break } x += [...s.t].length } }
  if (col >= 0) expect(col >= i - 6 && col <= i + 14).toBe(true)
  let fell = 0
  for (let k = 2; k < 30; k++) fell = Math.max(fell, drop(await drawAt(run, t0 + k * 100)).length)
  expect(fell).toBeGreaterThan(3)
  const two = await drawAt(at({ feeds: [feed('Gmail', { status: 'running' }), feed('Signal', { status: 'running' })] }), t0 + 3000)
  expect(flat(two).includes('syncing 2')).toBe(true)
  await drawAt(at(), t0 + 3100); await drawAt(at(), t0 + 9000)
  const after = flat(await drawAt(at(), t0 + 9100)), clouds = (p: string) => p.slice(mapAt(p)), bare = (p: string) => clouds(p).replace(/[\u2800-\u28ff ]/g, '')
  expect([lively(t0 + 9100), bare(after) === bare(calm), clouds(after) === clouds(calm)]).toEqual([false, true, false])
})
test('SPAWN AGENT: its box goes at once, then the next one comes while its ghost goes from its flower to its step, which takes its colour only then; the map does not move', async () => {
  clearWeather()
  const t0 = Date.now() + 2e7, key = 'somebody opens every morning'
  const ch = change({ id: 'prp_9', kind: 'task', goal: 'The bakery on Elm Street is thriving', what: key, task: { key, prompt: 'ask three people' } }), next = { fs_h: { picks: [], order: [{ proposal: 'prp_9' }] } }
  const calm = await drawAt(at({ changes: { fs_h: [ch] }, next }), t0), box = flat(calm).split('\n').findIndex(l => l.includes('SPAWN AGENT')); launch('acc-prp_9', 'fs_h', key, false, t0)
  const tasked = items.map((x: any) => x.key === key ? { ...x, tasked_to: { author: '3rdi' } } : x.tasked_to ? { ...x, tasked_to: null } : x), a = at({ changes: { fs_h: [] }, next, faces: [face(goalsOf('fs_h', tasked))] })
  const hue = goalsOf('fs_h', tasked)[0]!.nodes.find((n: any) => n.key === key)!.color!
  const seen = async (now: number) => { const rs = await drawAt(a, now), ls = flat(rs).split('\n'); return { rows: ls, step: spans(rs).filter(x => x.k?.startsWith('hm-') && (x.fg === hue || x.bg === hue)).length, ghost: rs.map((r: any) => r.some((x: any) => /^[ᗣᗧ] $/.test(x.t) && x.fg === hue)).lastIndexOf(true) } }
  const one = await seen(t0 + 50), mid = await seen(t0 + 800), end = await seen(t0 + 9000)
  const has = (x: { rows: string[] }, w: string) => x.rows.some(l => l.includes(w)), name = (x: { rows: string[] }) => x.rows.findIndex(l => l.includes('I am strong and'))
  expect([one.ghost, has(one, 'SPAWN AGENT'), has(one, 'UPDATE GOAL'), one.step]).toEqual([box - 5, false, false, 0])       // the moment between
  expect([mid.ghost > 0 && mid.ghost < box, has(mid, 'SPAWN AGENT'), has(mid, 'The garden feeds us'), has(mid, '╧'), mid.step]).toEqual([true, false, true, true, 0])
  expect([name(one), name(mid), one.rows.length, mid.rows.length]).toEqual([name({ rows: flat(calm).split('\n') }), name(one), calm.length, calm.length])
  expect([has(end, 'The garden feeds us'), end.step > 0, lively(t0 + 9000)]).toEqual([true, true, false])
  expect(Math.max(...mid.rows.map(l => [...l].length))).toBeLessThanOrEqual(108)
})
test('an accepted first goal: its tall box goes, and the map fills the room it leaves, with the flowers at its foot', async () => {
  clearWeather(); clearGarden()
  const t0 = Date.now() + 4e8, key = 'The garden feeds us', P1 = (o: any) => ({ ...P(null, key, { role: 'goal', status: 'proposed', description: 'x '.repeat(400) }), ...o })
  const first = [P1({}), P(null, 'a second goal', { role: 'goal', status: 'proposed' })], none = { next: {}, changes: {} }
  const calm = await drawAt(at({ ...none, faces: [face(goalsOf('fs_h', first as any))] }), t0)
  launch(`spawn-fs_h-${key}`, 'fs_h', key, true, t0)
  // We map your goals has played (mapped.test.ts)
  const real = CLOCK.now, then = real() + 41_000; CLOCK.now = () => then
  const a = at({ ...none, faces: [face(goalsOf('fs_h', withTaken(new Set([key]), first as any)))] })
  for (const ms of [700, 3000, 6000]) {
    const rs = await drawAt(a, t0 + ms), ls = flat(rs).split('\n'), sky = ls.map(l => /[\u2801-\u28ff]/.test(l.replaceAll('⢿⡷', ''))), from = sky.indexOf(true), to = sky.lastIndexOf(true)
    expect([ms, rs.length, sky.slice(from, to + 1).every(Boolean)]).toEqual([ms, calm.length, true])
    // nothing empty between the clouds and what is said under them
    expect(ls.slice(to + 1).filter(l => !l.replace('│', '').trim()).length).toBeLessThanOrEqual(2)
  }
  CLOCK.now = real; unmap()
  clearWeather(); clearGarden()
})
test('what a sync finds for a goal makes it glow; the same proposals seen again do not', async () => {
  clearWeather()
  const t0 = Date.now() + 3e7, run = { feeds: [feed('Gmail', { status: 'running' })] }, KEY = 'I am strong and rested'
  await drawAt(at({ ...run, changes: { fs_h: [] } }), t0)
  const cols = (rs: any[]) => spans(rs).filter(x => x.k?.startsWith('hm-fs_h-2.2-')).map(x => `${x.fg}${x.bg}`).join()
  const had = cols(await drawAt(at({ ...run, changes: { fs_h: [change({ id: 'n1', goal: KEY })] } }), t0 + 100))
  const open = (rs: any[]) => spans(rs).filter(x => x.k?.startsWith('hm-fs_h-2.1-')).map(x => x.fg).join()
  const a = at({ ...run, changes: { fs_h: [change({ id: 'n1', goal: KEY })] } }), before = open(await drawAt(a, t0 + 110))
  let lit = 0; for (let k = 1; k < 45; k++) if (open(await drawAt(a, t0 + 100 + k * 100)) !== before) lit++
  expect([lit > 5, open(await drawAt(a, t0 + 9000)) === before, had.length > 0]).toEqual([true, true, true])
})
test('the button of a feed that syncs breathes, or ... when it is behind it; the others stay quiet', async () => {
  clearWeather()
  const names = ['Gmail', 'Signal', 'Calendar', 'Notion', 'Stripe', 'Slack', 'Figma', 'Outlook', 'Messages', 'Notes', 'Linear', 'Drive', 'GitHub Issues', 'Discord'], t0 = Math.ceil((Date.now() + 5e7) / 1800) * 1800
  for (const [who, lit, rest] of [['Gmail', 'home-feed-gmail', 'home-feed-signal'], ['Discord', 'home-feeds', 'home-feed-gmail']] as const) {
    const a = at({ feeds: names.map(n => feed(n, n === who ? { status: 'running' } : {})) }), bg = async (k: string, ms: number) => spans(await drawAt(a, t0 + ms)).find(x => x.k === k)!.bg
    expect(await bg(lit, 0) === await bg(lit, 900)).toBe(false)
    expect(await bg(rest, 0)).toBe(await bg(rest, 900))
    await drawAt(at(), t0 + 1000)
  }
})
const born = [...items, P(null, 'two rows are dug', { parent: 'The garden feeds us', status: 'proposed' }), P(null, 'the seeds are bought', { parent: 'The garden feeds us', status: 'proposed' })]
test('an accepted goal is on the map at once with its parts, numbered after the others; nothing else changes', () => {
  const was = JSON.stringify(born), xs = withTaken(new Set(['The garden feeds us']), born as any), g4 = goalsOf('fs_h', xs).find(y => y.key === 'The garden feeds us')!
  expect([g4.proposed, g4.number, g4.nodes.map(n => n.number)]).toEqual([false, '4', ['4', '4.1', '4.2']])
  expect([JSON.stringify(born) === was, withTaken(undefined, born as any) === born, withTaken(new Set(['nothing']), born as any).length]).toEqual([true, true, born.length])
})
test("CREATE GOAL: ACCEPT lets a ghost go, which builds the goal where it lands; until then it is not there", async () => {
  clearWeather()
  const t0 = Date.now() + 6e7, key = 'The garden feeds us', none = { changes: { fs_h: [] }, next: { fs_h: { picks: [], order: [] } } }, btn = `spawn-fs_h-${key}`
  const calm = await drawAt(at({ ...none, faces: [face(goalsOf('fs_h', born as any))] }), t0), row = calm.findIndex((r: any) => r.some((x: any) => x.k === btn))
  expect(row).toBeGreaterThan(0)
  launch(btn, 'fs_h', key, true, t0)
  const a = at({ ...none, faces: [face(goalsOf('fs_h', withTaken(new Set([key]), born as any)))] })
  const see = async (ms: number) => { const rs = await drawAt(a, t0 + ms); return { ghost: rs.findIndex((r: any) => r.some((x: any) => /^[ᗣᗧ] $/.test(x.t) && x.fg === '#c8ff37')), goal: spans(rs).filter(x => x.k?.startsWith('hm-fs_h-4.')).length, box: rs.findIndex((r: any) => r.some((x: any) => x.k?.startsWith(btn))), text: flat(rs) } }
  const one = await see(50), mid = await see(900), end = await see(16000)
  expect([one.ghost, one.box, one.goal]).toEqual([row - 5, -1, 0])   // its box is gone at once
  expect([mid.ghost < row && mid.ghost > 0, mid.box, mid.goal]).toEqual([true, -1, 0])
  expect([end.ghost, end.box, end.goal > 0, end.text.includes('The garden')]).toEqual([-1, -1, true, true])
})
test('it rains while a feed is read, not while the goals are written', async () => {
  clearWeather()
  const t0 = Date.now() + 8e7, a = at({ mapping: true, mappingId: 'x', changes: { fs_h: [] } })
  for (let k = 0; k < 20; k++) await drawAt(a, t0 + k * 100)
  const p = flat(await drawAt(a, t0 + 2000))
  expect([lively(t0 + 2000), p.includes('syncing'), p.includes(' in 4h32m')]).toEqual([false, false, true])
})
test('a sync by hand leaves the next one where it was, even when it runs past it', () => {
  const HOUR = 3600, mark = onTheClock(Date.now(), HOUR), read_ = (ms: number) => nextAt('held', { last_pull: new Date(ms).toISOString(), every_seconds: HOUR })
  expect(read_(mark - 20 * 60_000)).toBe(mark)
  holdTime('held', mark, mark - 60_000)
  expect([read_(mark - 30_000), read_(mark + 90_000)]).toEqual([mark, mark])     // read a minute before, or done after it: still due then
  expect(nextAt('free', { last_pull: new Date(mark + 90_000).toISOString(), every_seconds: HOUR })).toBe(mark + HOUR * 1000)
  holdTime('late', mark, mark + 1)                                               // one already due is what the sync by hand does
  expect(nextAt('late', { last_pull: new Date(mark + 5000).toISOString(), every_seconds: HOUR })).toBe(mark + HOUR * 1000)
})
test('↺ stands last beside the feeds and syncs every one that can be', async () => {
  clearWeather()
  const names = ['Gmail', 'Signal', 'Calendar', 'Notion', 'Stripe', 'Slack', 'Figma', 'Outlook', 'Messages', 'Notes', 'Linear', 'Drive']
  for (const [cols, homeFeeds, before] of [[80, false, ' ... '], [80, true, ' ...LESS '], [52, false, ' ... ']] as const) {
    const p = await page(at({ feeds: names.map(t => feed(t)), homeFeeds }), cols)
    expect(p.indexOf(' ↺ ') > p.indexOf(before) && p.indexOf(' ↺ ') < mapAt(p)).toBe(true)
    expect(Math.max(...p.split('\n').map(l => [...l].length))).toBeLessThanOrEqual(cols)
  }
  const { w, $ } = world(at({ feeds: [feed('Gmail'), feed('Signal', { status: 'disabled' }), feed('Notion', { note: 'Its sign-in has ended.', status: 'error' }), feed('Stripe')] }))
  void Promise.resolve(spans(await draw($, {} as any, 108, 'ada', 0, 48)).find(x => x.k === 'home-sync-all')!.on()).catch(() => undefined)
  const seen = new Set<string>()
  for (let i = 0; i < 40; i++) { await Promise.resolve(); for (const f of w.a.feeds) if (f.status === 'running') seen.add(f.title) }
  expect([...seen].sort()).toEqual(['Gmail', 'Stripe'])
  const busy = await rowsOf(at({ feeds: [feed('Gmail', { status: 'running' })] }))
  expect([flat(busy).includes(' ↺ '), spans(busy).some(x => x.k === 'home-sync-all')]).toEqual([true, false])
})
test('a feed that could not be read says so on its button, and the time is that of the next read', async () => {
  const look = (rs: any, k: string) => spans(rs).find(x => x.k === k)!.fg
  const rs = await rowsOf(at({ feeds: [feed('Gmail', { failed: true, note: 'It gave no answer.' }), feed('Signal')] }))
  expect(look(rs, 'home-feed-gmail')).not.toBe(look(rs, 'home-feed-signal'))
  expect(flat(rs).includes(' in 4h32m')).toBe(true)
  // the reason takes the place of what the marks mean, on as many rows
  for (const cols of [52, 80, 108]) {
    const ill = (o: any) => page(at({ next: { fs_h: { picks: [], order: [] } }, changes: { fs_h: [] }, feeds: [feed('Gmail', o), feed('Signal')], faces: [face(goalsOf('fs_h', (items as any[]).filter((x: any) => x.status !== 'proposed') as any))] }), cols)
    const well = await ill({}), sick = await ill({ failed: true, note: `The model gave no answer: ${'it is busy '.repeat(20)}` })
    expect([well.includes('tasked'), sick.includes('tasked'), sick.includes('⢿⡷ I could not read Gmail'), sick.split('\n').length === well.split('\n').length]).toEqual([true, false, true, true])
    expect(Math.max(...sick.split('\n').map(l => [...l].length))).toBeLessThanOrEqual(cols)
  }
  const names = ['Gmail', 'Signal', 'Calendar', 'Notion', 'Stripe', 'Slack', 'Figma', 'Outlook', 'Messages', 'Notes', 'Linear', 'Drive']
  const far = await draw(world(at({ feeds: names.map(t => feed(t, t === 'Drive' ? { failed: true } : {})) })).$, {} as any, 80, 'ada', 0, 48)
  expect(look(far, 'home-feeds')).toBe(look(rs, 'home-feed-gmail'))
})
test('rain changes no size: the page has the same rows, the map at the same place, idle, syncing and writing goals', async () => {
  const names = ['Gmail', 'Signal', 'Calendar', 'Notion', 'Stripe', 'Slack', 'Figma', 'Outlook', 'Messages', 'Notes', 'Linear', 'Drive']
  for (const n of [2, 12]) for (const homeFeeds of [false, true]) for (const cols of [60, 80, 108]) {
    const shape = async (o: any, f: any = {}) => { clearWeather(); const l = flat(await rowsOf(at({ homeFeeds, feeds: names.slice(0, n).map((t, i) => feed(t, i < 2 ? f : {})), ...o }), cols)).split('\n'); return l.map(x => x.replace(/[\u2800-\u28ff]/g, ' ').trimEnd()).slice(mapAt(l.join('\n').slice(0)) > 0 ? l.findIndex(x => /[\u2801-\u28ff]{3}/.test(x)) : 0) }
    const idle = await shape({})
    expect(await shape({}, { status: 'running' })).toEqual(idle)
    expect(await shape({ mapping: true, mappingId: 'x' })).toEqual(idle)
  }
})
test('an accepted goal is typed onto the map: row by row, one way and then back, and nothing below the ghost is there yet', async () => {
  clearWeather()
  const t0 = Date.now() + 9.5e8, key = 'The garden feeds us', none = { changes: { fs_h: [] }, next: { fs_h: { picks: [], order: [] } } }, btn = `spawn-fs_h-${key}`
  await drawAt(at({ ...none, faces: [face(goalsOf('fs_h', born as any))] }), t0)
  launch(btn, 'fs_h', key, true, t0)
  const a = at({ ...none, faces: [face(goalsOf('fs_h', withTaken(new Set([key]), born as any)))] })
  const see = async (ms: number) => {
    const rs: any[] = await drawAt(a, t0 + ms)
    let ghost: number[] | null = null; const cells: number[] = []
    rs.forEach((r, y) => { let x = 0; for (const s of r) { if (s.reveals) continue; if (/^[ᗣᗧ] $/.test(s.t) && s.fg === '#c8ff37') ghost = [y, x]; if (s.k?.startsWith('hm-fs_h-4.') || s.t.includes('garden')) cells.push(y); x += [...s.t].length } })
    return { ghost: ghost as number[] | null, low: Math.max(-1, ...cells), cells: cells.length }
  }
  await see(50)
  const log: Awaited<ReturnType<typeof see>>[] = []
  for (let ms = 3100; ms < 40_000; ms += 180) { const x = await see(ms); log.push(x); if (!x.ghost) break }
  const on = log.filter(x => x.ghost)
  expect([on.length > 15, log[log.length - 1]!.ghost, lively(t0 + 41_000)]).toEqual([true, null, false])
  for (let i = 1; i < on.length; i++) expect(on[i]!.ghost![0]! >= on[i - 1]!.ghost![0]! && on[i]!.low <= on[i]!.ghost![0]!).toBe(true)
  // it goes both ways
  const ways = new Set(on.slice(1).flatMap((x, i) => x.ghost![0] === on[i]!.ghost![0] ? [Math.sign(x.ghost![1]! - on[i]!.ghost![1]!)] : []))
  expect([ways.has(1), ways.has(-1)]).toEqual([true, true])
})

const grown = [...items.map((x: any) => x.key === 'I am strong and rested' ? { ...x, children: [...x.children, 'a walk every evening'] } : x), P('2.4', 'a walk every evening', { parent: 'I am strong and rested' })] as any
const onlyChange = (o: any = {}) => ({ next: { fs_h: { picks: [], order: [{ proposal: 'prp_1' }] } }, changes: { fs_h: [change({ at: 'I am strong and rested', ...o })] } })
const YELLOW = '#c8ff37', ghostsOf = (rs: any[]) => rs.reduce((n, r) => n + r.filter((x: any) => /^[ᗣᗧ] $/.test(x.t) && x.fg === YELLOW).length, 0)
const mapText = (rs: any[]) => flat(rs.slice(0, 40)).slice(mapAt(flat(rs))).replace(/[\u2800-\u28ffᗣᗧ ]/g, '')
test('UPDATE GOAL: ACCEPT lets a ghost go; the map stays as it was until the change is saved, then ghosts redraw it', async () => {
  clearWeather()
  const t0 = Date.now() + 9e7, was = at(onlyChange()), calm = await drawAt(was, t0)
  expect(flat(calm).includes('UPDATE GOAL')).toBe(true)
  launch('acc-prp_1', 'fs_h', 'I am strong and rested', 'redo', t0)
  const none = { changes: { fs_h: [] }, next: { fs_h: { picks: [], order: [] } } }, old = at(none), a = at({ ...none, faces: [face(goalsOf('fs_h', grown))] })
  const has = (rs: any[]) => spans(rs).some(x => x.k?.startsWith('hm-fs_h-2.4-'))
  const fly = await drawAt(old, t0 + 900), busy = [await drawAt(old, t0 + 4000), await drawAt(old, t0 + 9000)]
  expect([ghostsOf(fly), ...busy.map(ghostsOf), lively(t0 + 9000)]).toEqual([1, 1, 1, true])      // saving takes long: it keeps at it
  redone(true)
  const first = await drawAt(a, t0 + 9100)
  expect([ghostsOf(first) > 0, has(first)]).toEqual([true, false])
  let ms = 9200, now = first
  for (; ms < 60_000 && ghostsOf(now = await drawAt(a, t0 + ms)); ms += 200);
  clearWeather()
  expect([ghostsOf(now), has(now), ms > 10_000 && ms < 50_000]).toEqual([0, true, true])
  expect(mapText(now)).toBe(mapText(await drawAt(a, t0 + ms + 9000)))
})
test('UPDATE GOAL: a change the map does not draw still has its ghost go over the step, and one not saved leaves no ghost', async () => {
  clearWeather()
  const t0 = Date.now() + 1.1e8, none = at({ changes: { fs_h: [] }, next: { fs_h: { picks: [], order: [] } } })
  for (const saved of [true, false]) {
    const t = t0 + (saved ? 0 : 1e6)
    await drawAt(at(onlyChange({ at: 'the knee is looked at' })), t); launch('acc-prp_1', 'fs_h', 'the knee is looked at', 'redo', t)
    for (const ms of [100, 3200]) await drawAt(none, t + ms)
    redone(saved)
    expect(ghostsOf(await drawAt(none, t + 3300))).toBe(saved ? 1 : 0)
    for (let ms = 3400; ms < 30_000; ms += 400) await drawAt(none, t + ms)
    expect([ghostsOf(await drawAt(none, t + 30_000)), lively(t + 30_000)]).toEqual([0, false])
  }
})
test('ACCEPT and REJECT answer at the press; what was not saved comes back with the reason', async () => {
  for (const [k, ok] of [['acc-prp_1', false], ['acc-prp_1', true]] as const) {
    clearWeather()
    const { w, $ } = world(at(onlyChange({ id: 'prp_1' }))); let done: (v: any) => void = () => undefined; const ran: string[][] = []
    Object.assign($, { process: { run: (args: string[]) => { ran.push(args); return args.includes('--accept') ? new Promise(r => { done = r }) : Promise.resolve({ exitCode: 1, stdout: '{"error":"no"}', stderr: '' }) } }, ui: { invalidate: () => undefined, toast: () => undefined }, clock: { sleep: async () => undefined }, store: { get: async () => undefined, set: async () => undefined } })
    const b = spans(await draw($, {} as any, 108, 'ada', 0, 48)).find(x => x.k === k)!
    void Promise.resolve(b.on()).catch(() => undefined)
    const tick = async () => { for (let i = 0; i < 60; i++) await Promise.resolve() }
    await tick()
    expect([w.a.changes.fs_h.length, ran.some(x => x.includes('--accept'))]).toEqual([0, true])
    done(ok ? { exitCode: 0, stdout: '{}', stderr: '' } : { exitCode: 1, stdout: '{"error":"It was changed meanwhile."}', stderr: '' }); await tick()
    expect([w.a.changes.fs_h.length, w.a.error ?? null]).toEqual(ok ? [0, null] : [1, 'It was changed meanwhile.'])
    redone(false)
  }
})

test('REJECT on a task takes it away at the press; not saved, it is back, and Home says why', async () => {
  for (const ok of [false, true]) {
    clearWeather()
    const task = { id: 'prp_1', kind: 'task', what: 'the knee is looked at', task: { key: 'the knee is looked at', prompt: 'Book it' } }
    const { w, $ } = world(at(onlyChange(task))), ran: string[][] = []
    Object.assign($, { process: { run: async (args: string[]) => { ran.push(args); return args.includes('--dismiss') && ok ? { exitCode: 0, stdout: '{}', stderr: '' } : { exitCode: 1, stdout: '{"error":"The server said no."}', stderr: '' } } }, ui: { invalidate: () => undefined, toast: () => undefined }, clock: { sleep: async () => undefined }, store: { get: async () => undefined, set: async () => undefined } })
    const see = async () => await draw($, {} as any, 72, 'ada', 0, 48)
    await spans(await see()).find(x => x.k === `dis-${task.id}`)!.on()
    const asked = spans(await see()), b = asked.find(x => x.k === `sure-dis-${task.id}`)!
    expect([b.t, ran.some(x => x.includes('--dismiss')), asked.some(x => x.k === `dis-${task.id}`)]).toEqual([' DISMISS TASK ✕ ', false, false])
    await Promise.resolve(b.on()).catch(() => undefined)
    expect(ran.some(x => x.includes('--dismiss') && x.includes(task.id))).toBe(true)
    const after = await see()
    expect([w.a.changes.fs_h.length, spans(after).some(x => x.k === `dis-${task.id}`), flat(after).includes('The server said no.')]).toEqual(ok ? [0, false, false] : [1, true, true])
  }
})

test('a step found done: COMPLETE STEP and why, in one sentence; CHAT gives the agent the rest', async () => {
  const says = [{ key: 'the knee is looked at', because: 'the doctor saw it and sent the report', changes: [{ what: 'done', text: 'mark it done' }, { what: 'unblock', text: 'it no longer waits on anyone' }, { what: 'detail', text: 'new detail: "seen on 3 May: the doctor saw it and sent the report"' }] }]
  const a = at(onlyChange({ kind: 'changed_step', what: 'the knee is looked at', says })), rs = await rowsOf(a), p = flat(rs)
  expect(['COMPLETE STEP ', 'goal: I am strong and rested', 'the knee is looked at', 'because the doctor saw it and sent the report'].every(t => p.includes(t))).toBe(true)
  expect(['UPDATE GOAL', '~me', '· done', 'mark it done', 'no longer waits', 'new detail', '→'].some(t => p.slice(p.indexOf('COMPLETE STEP')).includes(t))).toBe(false)
  let sent = ''; const { $ } = world(a); Object.assign($, { ui: { invalidate: () => undefined, toast: () => undefined }, prompt: new Proxy({}, { get: () => async (x: any) => { sent = JSON.stringify(x); return { isFilled: true } } }) })
  await Promise.resolve(spans(await draw($, {} as any, 108, 'ada', 0, 48)).find(x => x.k === 'chat-prp_1')!.on()).catch(() => undefined)
  if (sent) expect(['mark it done', 'it no longer waits on anyone', 'seen on 3 May'].every(t => sent.includes(t))).toBe(true)
  else throw new Error('CHAT wrote nothing')
})

test("a proposal is shown with the goals it changes: a team's on TEAMS and never among ~me's, wherever it was found", async () => {
  const team = { id: 'g1', name: 'Bakers', description: '', manager: true, states: [{ id: 'fs_t' }], goals: goalsOf('fs_t', tree(1, 'The stall is open on Sundays', [['a pitch is rented']]) as any), faces: [], members: [] }
  const mine = change({ id: 'prp_1', what: 'a walk every evening' }), theirs = change({ id: 'prp_2', target: 'fs_t', goal: 'The stall is open on Sundays', what: 'a till is bought', author: 'feed:gmail' })
  const see = (o: any, t: any = [team]) => page(at({ next: { fs_h: { picks: [], order: [{ proposal: 'prp_2' }, { proposal: 'prp_1' }] } }, changes: { fs_h: [mine, theirs] }, teams: t, ...o }), 108, 60)
  const has = (p: string) => [p.includes('a walk every evening'), p.includes('a till is bought')]
  const home = await see({})
  expect(has(home)).toEqual([true, false])                                           // Home, though the agent ranked the team's first
  expect(home.split('\n')[0]!.includes(' 2 ')).toBe(true)                            // ~me's proposed goal and its one change
  expect(has(await see({ filter: 'faces', propsOpen: ['me'] }))).toEqual([true, false])
  const shut = await see({ filter: 'teams' }), open = await see({ filter: 'teams', propsOpen: ['team-g1'] })
  expect([shut.includes(' 1 NEW + '), ...has(shut)]).toEqual([true, false, false])
  expect([open.includes(' 1 NEW − '), ...has(open)]).toEqual([true, false, true])
  expect(open.split('\n').find(l => l.includes('UPDATE GOAL'))!.includes('Bakers')).toBe(false)      // inside the team its name goes without saying
  // the feed it was read from still lists it, and there it says whose it is
  const fed = await see({ openFace: 'me', faceTab: 'feeds' })
  expect([fed.includes('a till is bought'), fed.split('\n').some(l => l.includes('UPDATE GOAL') && l.includes('Bakers'))]).toEqual([true, true])
  // for a team you are no longer in, it stays where it was found; until the teams are read, it waits
  expect([has(await see({ changes: { fs_h: [theirs] } }, []))[1], has(await see({ changes: { fs_h: [theirs] }, teams: undefined }))[1]]).toEqual([true, false])
})

test('UNBLOCK says what it costs and who it needs beside its name, on the same row at any width', async () => {
  const see = async (o: any, cols: number) => { const pick = { ...PICK, ...o }, p = await page(at({ changes: { fs_h: [] }, next: { fs_h: { picks: [pick], order: [pick] } } }), cols); return p.slice(p.lastIndexOf('\n', p.indexOf(' CLEAR '))).split('\n').slice(1) }
  const bare = await see({}, 108), full = await see({ needs: 'Ada', cost: '$40' }, 108)
  expect([full[0]!.includes('UNBLOCK  $40 · needs Ada '), full.length]).toEqual([true, bare.length])
  const long = await see({ needs: 'the insurer, the landlord and the whole of the bakery' }, 62)
  expect([long[0]!.includes('…') && long[0]!.includes(' CLEAR ') && long[0]!.includes(' ᗣ AGENT '), Math.max(...long.map(l => [...l].length)) <= 62]).toEqual([true, true])
})

test('Home fills the pane to its last row and no further, whatever stands under the map', async () => {
  const none = { changes: { fs_h: [] }, next: { fs_h: { picks: [], order: [] } } }, onMap = [face(goalsOf('fs_h', items.slice(0, -1)))]
  for (const [cols, h] of [[108, 48], [108, 40], [80, 44]] as const) for (const o of [{}, { ...none, faces: onMap }, { ...none, faces: onMap, feeds: [feed('Gmail', { status: 'error', note: 'Its sign-in has ended.' })] }, { ...none, faces: [face([])], mapping: true }]) {
    const ls = flat(await rowsOf(at(o), cols, h)).split('\n')
    // before the first goal nothing stands under the clouds
    expect([ls.length, 'mapping' in o || ls[h - 1]!.trim() !== '']).toEqual([h, true])
  }
})

test('a long message being written takes rows from the pane: the map keeps its place, and the box still ends on the last row', async () => {
  const a = at()
  const see = async (rows: number, lay = rows) => { clearWeather(); return flat(await draw(world(a).$, {} as any, 90, 'ada', 0, rows, 1_000_000, lay)).replace(/[\u2800-\u28ff ]/g, '.').split('\n') }   // the clouds twinkle
  const full = await see(52), small = await see(46, 52), own = await see(46)
  expect(small.length).toBe(46)
  const same = (x: string[]) => { let n = 0; while (n < x.length && x[n] === full[n]) n++; return n }
  // every row down to what stands under the map is as it was; laid out for the smaller pane, it would have moved
  expect(same(small)).toBeGreaterThan(same(own))
  expect(small.slice(same(small))).toEqual(full.slice(same(small) + 6))
  const h = heldRows(null, '90:60', 52, false)
  expect(heldRows(h, '90:60', 46, true).rows).toBe(52)
  expect(heldRows(h, '90:60', 46, false).rows).toBe(46)
  expect(heldRows(h, '90:50', 46, true).rows).toBe(46)
  expect(heldRows(h, '90:60', 55, true).rows).toBe(55)
})

test('a flower for each proposal: the one in the box is in bloom and joined to it; a press on another brings that one in', async () => {
  clearWeather(); clearGarden()
  const cs = [change({ id: 'a', what: 'a walk every evening' }), change({ id: 'b', kind: 'task', what: 'x', task: { key: 'somebody opens every morning', prompt: 'ask' }, goal: 'The bakery on Elm Street is thriving' }), change({ id: 'c', kind: 'create_face', offer: 'A pastry chef' })]
  const { w, $ } = world(at({ changes: { fs_h: cs }, next: { fs_h: { picks: [], order: [{ proposal: 'a' }] } }, bottom: 'prp:a' })), see = async () => draw($, {} as any, 108, 'ada', 0, 48)
  const rs = await see(), ls = flat(rs).split('\n'), box = ls.findIndex(l => l.includes('╔')), x = [...ls[box]!].indexOf('╧')
  expect([box > 0, x > 0, [...ls[box - 4]!][x], [...ls[box - 1]!][x]]).toEqual([true, true, 'ᗣ', '│'])
  const ids = () => new Set(spans(rs).filter(q => q.scope?.startsWith('fl-')).map(q => q.scope))
  expect(ids()).toEqual(new Set(['fl-goal:The garden feeds us', 'fl-prp:a', 'fl-prp:b', 'fl-prp:c']))
  // the text under the map gives way to what the flower under the pointer is
  expect(rs.flat().flatMap((q: any) => q.reveals ?? []).find((q: any) => q.scope === 'fl-prp:c')!.rows.flat().map((q: any) => q.t).join('').trim()).toBe('CREATE FACE: A pastry chef')
  await spans(rs).find(q => q.scope === 'fl-prp:c').on()
  const next = flat(await see()).split('\n'), b2 = next.findIndex(l => l.includes('╔')), x2 = [...next[b2]!].indexOf('╧')
  expect([next.some(l => l.includes('CREATE FACE')), x2 === x, [...next[b2 - 4]!][x2], next.length]).toEqual([true, false, '♥', ls.length])
  expect(w.a.faces.length).toBe(1)
})
test('what a flower says takes two rows when it is long, each over the stem in its own row; under the pointer it keeps its ground', async () => {
  clearWeather(); clearGarden()
  const long = 'a pastry chef who knows how much flour, butter and patience the first morning on Elm Street will take, and who has the keys'
  const { $ } = world(at({ changes: { fs_h: [change({ id: 'a', what: 'a walk every evening' }), change({ id: 'c', kind: 'create_face', offer: long })] }, next: { fs_h: { picks: [], order: [{ proposal: 'a' }] } }, bottom: 'prp:a' }))
  const rs = await draw($, {} as any, 90, 'ada', 0, 48)
  const said = rs.map((r: any, y: number) => ({ y, rows: r.flatMap((q: any) => q.reveals ?? []).filter((q: any) => q.scope === 'fl-prp:c').flatMap((q: any) => q.rows) })).filter(q => q.rows.length)
  expect([said.length, said.every(q => q.rows.length === 1), said[1]!.y - said[0]!.y]).toEqual([2, true, 1])
  expect(said.map(q => flat(q.rows).trim()).join(' ')).toBe(`CREATE FACE: ${long}`)
  expect(flat([rs[said[1]!.y]!]).trim()).toBe('│')
  // the terminal inverts what is under the pointer: given flipped, it shows white dots on the pane's own ground
  expect(spans(rs).filter(q => q.scope === 'fl-prp:c').every(q => q.here.bg === q.lit.fg && q.here.fg !== q.lit.fg)).toBe(true)
})
test('a step blocked on the person has no flower, and no stem', async () => {
  clearWeather(); clearGarden()
  const p = await page(at({ changes: { fs_h: [] }, bottom: 'step:the oven is chosen' }))
  expect([p.includes(' UNBLOCK'), p.includes('╧')]).toEqual([true, false])
})

test('the text under the map has two rows, right under it: one line leaves the second empty, two are about as long; the map does not move', async () => {
  const long = 'a small toy or a game from the list is picked, as she told her cousin'
  expect(evenly(long, 66)).toEqual(['a small toy or a game from the list', 'is picked, as she told her cousin'])
  for (const n of [20, 34, 50, 66, 104]) { const k = wrap(long, n), ls = evenly(long, n); expect([ls.length, ls.join(' '), Math.max(...ls.map(l => l.length)) <= n]).toEqual([k.length, long, true]) }
  expect([evenly('', 40), evenly('short', 40)]).toEqual([[], ['short']])
  const its = items.map((x: any) => x.key === 'the oven is chosen' ? { ...x, key: long } : { ...x, children: x.children.map((k: string) => k === 'the oven is chosen' ? long : k) })
  for (const o of [{}, { changes: { fs_h: [] }, next: { fs_h: { picks: [], order: [] } } }]) {
    clearWeather(); clearGarden()
    const rs = await draw(world(at({ ...o, faces: [face(goalsOf('fs_h', its.filter((x: any) => !('order' in ((o as any).next?.fs_h ?? {})) || x.status !== 'proposed') as any))] })).$, {} as any, 76, 'ada', 0, 48)
    const box = flat(rs).split('\n').findIndex(l => l.includes('╔')), foot = box < 0 ? 48 : box
    const said = rs.flatMap((r: any, y: number) => r.flatMap((q: any) => q.reveals ?? []).filter((q: any) => q.scope === 'p-fs_h-1.2' && flat(q.rows).trim()).map((q: any) => [y, flat(q.rows).trim()]))
    expect(said).toEqual([[foot - 2, '◆ 1.2 a small toy or a game from the'], [foot - 1, 'list is picked, as she told her cousin']])
    // a short one: next to the map, or with nothing under it on the last row
    const short = rs.flatMap((r: any, y: number) => r.flatMap((q: any) => q.reveals ?? []).filter((q: any) => q.scope === 'p-fs_h-2.1' && flat(q.rows).trim()).map(() => y))
    expect([short, rs.length]).toEqual([[box < 0 ? foot - 1 : foot - 2], 48])
  }
})

test('while the proposals are first read something yellow stirs where their flowers will stand, and it is said under the legend', async () => {
  clearWeather(); clearGarden()
  const a = at({ changes: {}, next: { fs_h: { picks: [], order: [] } }, faces: [face(goalsOf('fs_h', (items as any[]).filter((x: any) => x.status !== 'proposed') as any))] }), t = Date.now() + 9e7
  const see = async (now: number) => { const rs = await draw(world(a).$, {} as any, 90, 'ada', 0, 48, now), ls = flat(rs).split('\n'); return { ls, y: ls.findIndex(l => l.includes('Loading proposals…')), rs } }
  NEWEST.set('fs_h', 1 as any); const none = await see(t); READING.add('fs_h')
  try {
    const one = await see(t), two = await see(t + 900), ground = (x: { ls: string[]; y: number }) => x.ls.slice(x.y - 4, x.y - 1).join('\n')
    expect([one.ls[one.y]!.trim(), one.y, one.ls[46]!.trim() !== '', one.ls.length, lively(t + 900)]).toEqual(['Loading proposals…', 47, true, 48, true])
    expect([ground(one) === ground(two), Math.max(...two.ls.map(l => [...l].length)) <= 90]).toEqual([false, true])
    expect(none.y).toBe(-1)
  } finally { READING.clear(); NEWEST.delete('fs_h') }
})

test('what stands above the map starts and ends where the boxes do; FILTER stands over the titles of the boxes', async () => {
  clearWeather()
  const edge = (l: string) => [l.search(/\S/), [...l.trimEnd()].length]
  for (const cols of [80, 108]) {
    const box = edge((await page(at(), cols)).split('\n').find(l => l.includes('╔'))!)
    const rows = spansAt(await rowsOf(at(), cols)), got = ['home-zoom-in', 'home-add-feed'].map(k => rows.find(r => r.some(x => x.k === k))!)
    // a button's own ground is its edge
    const n = (xs: any[]) => xs.reduce((k: number, x: any) => k + [...x.t].length, 0)
    for (const r of got) expect([n(r.slice(0, r.findIndex(x => x.bg))), n(r) - n(r.slice(-1).filter(x => !x.t.trim()))]).toEqual(box)
    expect(edge((await page(at({ addFeed: true }), cols)).split('\n').find(l => l.includes('╔═ ADD FEED'))!)).toEqual(box)
    const faces = (await page(at({ filter: 'faces' }), cols)).split('\n')
    expect(faces.find(l => l.includes('FILTER'))!.indexOf('FILTER')).toBe(faces.find(l => l.includes('╔'))!.indexOf('~me'))
  }
})
const spansAt = (rs: any[]): any[][] => rs.map(r => r.filter((x: any) => !x.block && !x.reveals && !x.input))

test('a face opened from the map on Home is in FACES, and closing it stays there; one opened from TEAMS stays in TEAMS', async () => {
  const run = { process: { run: async () => ({ exitCode: 1, stdout: '', stderr: '' }) }, tool: { list: async () => [] }, store: { get: async () => undefined, set: async () => ({}) }, clock: { sleep: async () => undefined }, ui: { invalidate: () => undefined, scroll: async () => ({}) } }
  const { w, $ } = world(at({ filter: 'home' })); Object.assign($, run)
  const see = async () => spans(await draw($, {} as any, 108, 'ada', 0, 48)), menu = async () => (await see()).find(x => x.k === 'top-filter')!.t.trim()
  expect(await menu()).toBe('HOME ▽')
  await (await see()).find(x => x.k?.startsWith('hm-') && x.on)!.on()
  expect([w.a.openFace, w.a.filter, await menu()]).toEqual(['me', 'faces', 'FACES ▽'])
  await openFaceAt($ as any, {} as any, null)
  expect([w.a.openFace, w.a.filter]).toEqual([null, 'faces'])
  const t = world(at({ filter: 'teams' })); Object.assign(t.$, run)
  await openFaceAt(t.$ as any, {} as any, 'me'); expect(t.w.a.filter).toBe('teams')
})

test('a message an agent drafted for a step is read and sent from the box at the bottom of Home', async () => {
  const p = await page(at({ changes: { fs_h: [] }, next: { fs_h: { picks: [PICK], order: [PICK] } } }))
  expect([p.includes(' SEND '), p.includes('DRAFT  ')]).toEqual([false, false])
  const goals = at({}).faces[0].goals.map((y: any) => ({ ...y, nodes: y.nodes.map((n: any) => y.waits.some((q: any) => q.on === n.number && q.what === PICK.key) ? { ...n, draft: 'outbox://mac/1' } : n) }))
  const withDraft = await page(at({ faces: [{ ...at({}).faces[0], goals }], changes: { fs_h: [] }, next: { fs_h: { picks: [PICK], order: [PICK] } } }))
  expect([withDraft.includes(' SEND '), withDraft.includes('DRAFT'), withDraft.includes(' CLEAR ')]).toEqual([true, true, true])
})

test('a drafted message that serves no goal is shown until it is sent', () => {
  const loose = (truth: string) => ({ type: 'premise', key: 'the note to Ada is sent', role: 'condition', number: '9', truth, await: 'authority', value: { draft: 'outbox://mac/1' }, children: [] })
  const plain = { type: 'premise', key: 'a loose thought', role: 'condition', number: '8', truth: 'open', value: 'x', children: [] }
  expect(goalsOf('fs_z', [loose('open'), plain] as any).map(y => [y.key, y.waiting, y.nodes[0]!.draft])).toEqual([['the note to Ada is sent', 1, 'outbox://mac/1']])
  expect(goalsOf('fs_z', [loose('proved')] as any)).toEqual([])
})
test('✕ asks in its place: DISMISS and what it is; any other press takes the question back', async () => {
  const seed = P(null, 'The garden feeds us', { role: 'goal', status: 'proposed', description: 'You wrote about seeds three times.' })
  const goal = at({ next: { fs_h: { picks: [], order: [] } }, changes: { fs_h: [] }, faces: [face(goalsOf('fs_h', [seed] as any))] })
  const step = at(onlyChange({ id: 'prp_1', kind: 'new_step', what: 'a walk every evening' }))
  for (const [a, word] of [[goal, ' DISMISS GOAL ✕ '], [step, ' DISMISS PROPOSAL ✕ ']] as const) for (const cols of [108, 58]) {
    AT_BOTTOM.id = a === step ? 'prp:prp_1' : null
    const { w, $ } = world({ ...a }), see = async () => draw($, {} as any, cols, 'ada', 0, 48), x = spans(await see()).find(y => y.t === ' ✕ ' && y.name === 'Dismiss')!
    expect(x.bg).toBe(undefined)
    await x.on()
    const rows = await see(), b = spans(rows).find(y => y.t === word)!
    const no = spans(rows).find(y => y.k === `keep-${x.k}`)!
    expect([no.t, no.bg]).toEqual([' CANCEL ', undefined])
    await no.on(); expect(spans(await see()).some(y => y.k === x.k)).toBe(true); await x.on(); await see()
    expect([!!b, b?.k, Math.max(...flat(rows).split('\n').map(l => [...l].length)) <= cols]).toEqual([true, `sure-${x.k}`, true])
    ;(globalThis as any).h ??= (type: any, props: any, ...children: any[]) => ({ type, props: { ...(props ?? {}), children } })
    const find = (n: any, k: string): any => { if (!n || typeof n !== 'object') return null; if (!Array.isArray(n) && (n.key ?? n.props?.key) === k && (n.props?.onPress ?? n.onPress)) return n.props?.onPress ?? n.onPress; for (const q of Array.isArray(n) ? n : Object.values(n)) { const f = find(q, k); if (f) return f } return null }
    const drawnNow = paint({ Box: 'Box', Text: 'Text', Button: 'Button', Input: 'Input' }, rows as any, cols), other = spans(rows).find(y => /^(chat|awaken-chat)/.test(y.k ?? ''))!
    Object.assign($, { prompt: { fill: async () => ({ isFilled: true }), text: async () => '' }, ui: { invalidate: () => undefined, toast: () => undefined }, store: { get: async () => undefined, set: async () => ({}) } })
    find(drawnNow, other.k)(); for (let i = 0; i < 20; i++) await Promise.resolve()
    expect(w.a.asking ?? null).toBe(null)
  }
})
test('a proposed goal: under its name, one grey for all of it', async () => {
  const g1 = P(null, 'The garden feeds us', { role: 'goal', op: 'and', status: 'proposed', description: 'You wrote about seeds three times.', children: ['the beds are dug'] }), part = P(null, 'the beds are dug', { status: 'proposed', parent: 'The garden feeds us' })
  const { $ } = world(at({ next: { fs_h: { picks: [], order: [] } }, changes: { fs_h: [] }, faces: [face(goalsOf('fs_h', [g1, part] as any))] }))
  const all = spans(await draw($, {} as any, 108, 'ada', 0, 48)), ink = (t: string) => all.find(x => x.t.includes(t))?.fg
  expect([ink('the beds are dug') !== undefined, ink('the beds are dug') === ink('You wrote about seeds'), ink('The garden feeds us') === ink('the beds are dug')]).toEqual([true, true, false])
})
test('while the first goals are being chosen the map can only be looked at; once each is answered it can be pressed and pointed at', async () => {
  const seed = P(null, 'The garden feeds us', { role: 'goal', status: 'proposed', description: 'You wrote about seeds three times.' })
  const its = goalsOf('fs_h', items as any).filter((g: any) => !g.proposed).slice(0, 1), more = goalsOf('fs_h', [seed] as any)
  const on = async (goals: any[]) => { const rows = await draw(world(at({ next: { fs_h: { picks: [], order: [] } }, changes: { fs_h: [] }, faces: [face(goals)] })).$, {} as any, 108, 'ada', 0, 48); return { text: flat(rows), map: spans(rows).filter(x => /^hm-/.test(x.k ?? '')).length } }
  const first = await on([...its, ...more]), then = await on(its)
  expect([first.text.includes('The bakery'), first.text.includes('CREATE GOAL'), first.map, then.map > 0]).toEqual([true, true, 0, true])
})
