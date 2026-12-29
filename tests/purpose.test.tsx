import { test, expect } from 'claude-code/testing'
import { APP0, NEXT, chosenOf, draw, goalsOf, helpsMost } from '../hooks/app'

const P = (number: string | null, key: string, o: any = {}) => ({ type: 'premise', number, key, parent: null, role: null, truth: 'open', status: 'stated', op: null, await: null, tasked_to: null, children: [], ...o })
const FEEDS = 'all feeds up to date', TOP = 'Ada is a baker of good bread'
const state = (o: { feeds?: string; oven?: string } = {}) => [
  P('1', TOP, { role: 'goal', purpose: true, op: 'and', children: [FEEDS, 'the oven is hot', 'the shop is open'] }),
  P('1.1', FEEDS, { role: 'goal', parent: TOP, truth: o.feeds ?? 'open', children: ['the mail feed is read'] }),
  P('1.1.1', 'the mail feed is read', { parent: FEEDS, truth: o.feeds ?? 'open' }),
  P('1.2', 'the oven is hot', { role: 'goal', parent: TOP, truth: o.oven ?? 'open', await: o.oven ? null : 'authority' }),
  P('1.3', 'the shop is open', { role: 'goal', parent: TOP, truth: 'proved' }),
  P(null, 'the choir sings', { role: 'goal', status: 'proposed' }),
] as any
// one string for each row; cards side by side share theirs
const flat = (rows: any[]): string => rows.map(r => r.map((x: any) => x.block ? flat(x.block.rows) : x.t).join('')).join('\n')
const page = async (a: any, cols = 96) => flat(await draw({ state: { get: async () => ({ value: a, version: 1 }), set: async () => ({}) } } as any, {} as any, cols, 'ada', 0))
const face = (alias: string, goals: any[] = []) => ({ alias, name: alias, specialty: 'bread', stateId: goals.length ? 'fs_x' : null, shared: [], goals })
const home = (o: any = {}) => ({ ...APP0, page: 'home', stage: 4, filter: 'faces', faces: [face('soprano'), face('me', goalsOf('fs_x', state()))], ...o })

test("a purpose is one goal with every goal under it; 3rdI's own goal is neither shown nor counted", () => {
  const [p, q, ...more] = goalsOf('fs_x', state()).sort((x, y) => Number(x.proposed) - Number(y.proposed))
  expect(more.length).toBe(0)
  expect([p!.key, p!.purpose, p!.premises, p!.achieved, p!.waits.length]).toEqual([TOP, 2, 2, false, 1])
  expect(p!.nodes.some(n => n.key.includes('feed'))).toBe(false)
  expect([q!.key, q!.proposed, q!.purpose]).toEqual(['the choir sings', true, undefined])
})
test('a purpose is done when all its goals are, however old the feeds', () => {
  const p = goalsOf('fs_x', state({ oven: 'proved' })).find(x => x.purpose)!
  expect([p.achieved, p.nodes[0]!.truth]).toEqual([true, 'proved'])
})
test('FACES draws a face with goals in its box, then the other faces as cards', async () => {
  const p = await page(home())
  expect(p.includes('∴ FACES ▽') && !p.includes('GOALS')).toBe(true)
  expect(p.indexOf(TOP) > 0 && p.indexOf(TOP) < p.indexOf('~soprano')).toBe(true)
  expect(p.split('~me').length).toBe(2)                 // in its box, not a card as well
  const open = await page(home({ topFilterOpen: true }))
  expect(/∴ HOME +FACES +TEAMS /.test(open) && !open.includes('GOALS')).toBe(true)
})
test('a goal under a purpose opens on a map of its own', async () => {
  const p = await page(home({ openFace: 'me', open: { state: 'fs_x', number: '1.2', key: 'the oven is hot' }, selected: '1.2' }))
  expect(p.includes('› the oven is hot') && p.includes('PREMISE BLOCKED') && !p.includes(TOP)).toBe(true)
})
const spansOf = (rs: any[]): any[] => rs.flatMap(r => r.flatMap((x: any) => x.block ? spansOf(x.block.rows) : [x]))
const drawn = async (a: any) => draw({ state: { get: async () => ({ value: a, version: 1 }), set: async () => ({}) } } as any, {} as any, 96, 'ada', 0)
const PICK = { key: 'the oven is hot', do: 'Choose the oven', frees: 'Your agent can order it.', minutes: 5 }
test('the STATE tab: the map (the card says the purpose), next steps, then the goals', async () => {
  const p = await page(home({ openFace: 'me', next: { fs_x: { picks: [PICK] } } })), at = (t: string) => p.indexOf(t)
  expect(/\d min\b/.test(p)).toBe(false)                              // the agent's estimate stays its own
  const order = [' STATE ', ' ◔ VIEW ', 'NEXT STEPS', 'Choose the oven', 'Your agent can order it.', ' ADD GOAL ', '2 goals', 'the shop is open'].map(at)
  expect(order.every((x, i) => x > (order[i - 1] ?? -1))).toBe(true)
  expect(p.includes(TOP)).toBe(false)
  expect([p.split('\n').find(l => l.includes('Choose the oven'))!.includes(' ᗣ CHAT '), p.includes('UNBLOCK ')]).toEqual([true, false])   // on what is asked, none on the goals' cards
})
test('in NEXT STEPS only CHAT is pressed', async () => {
  const all = spansOf(await drawn(home({ openFace: 'me', next: { fs_x: { picks: [PICK] } } })))
  expect(all.filter(x => x.k?.startsWith('help-')).map(x => x.t)).toEqual([' ᗣ CHAT '])
  expect(all.find(x => x.t === 'Choose the oven').on).toBe(undefined)
})
test('on the purpose map only whole goals answer the pointer, and a name takes the legend\'s place', async () => {
  const all = spansOf(await drawn(home({ openFace: 'me' })))
  const cells = all.filter(x => x.k?.startsWith('sg-'))
  expect([...new Set(cells.map(x => x.scope))].sort()).toEqual(['g-fs_x-1.2', 'g-fs_x-1.3'])
  expect(all.some(x => x.k?.startsWith('n-'))).toBe(false)
  expect(all.find(x => x.reveals)!.reveals.map((x: any) => [x.scope, flat(x.rows).trim()]).sort()).toEqual([['g-fs_x-1.2', '■ the oven is hot'], ['g-fs_x-1.3', '■ the shop is open']])
})
test('what helps most: the choice while it stands, the calculated order otherwise, three at most, nothing when nothing', () => {
  const key = (k: string) => ({ key: k, score: 1, closes: [], frees: [], hands_over: null, goals: [{ key: 'g' }] })
  const goals = goalsOf('fs_x', [P('1', 'g', { role: 'goal', children: ['a', 'b', 'c', 'd'] }), ...['a', 'b', 'c', 'd'].map((k, i) => P(`1.${i + 1}`, k, { parent: 'g', await: 'authority' }))] as any)
  expect(helpsMost({ asks: ['z', 'a', 'b', 'c', 'd'].map(key) }, goals)!.map(x => x.key)).toEqual(['a', 'b', 'c'])
  expect(helpsMost({ picks: [{ key: 'z', do: 'x', frees: 'y' }, { key: 'd', do: 'x', frees: 'y' }] }, goals)!.map(x => x.key)).toEqual(['d'])
  expect(helpsMost({ picks: [] }, goals)).toEqual([])
  expect([helpsMost({}, goals), helpsMost(undefined, goals)]).toEqual([null, null])
  expect(helpsMost({ asks: [{ ...key('a'), hands_over: { key: 'g', steps: 4 } }] }, goals)![0]!.frees).toBe('Your agents can then do the 4 steps left of “g”.')
  expect(chosenOf([P('9', NEXT, { value: JSON.stringify({ base: 't', picks: [PICK, { key: 'no words' }] }) })] as any)).toEqual({ base: 't', picks: [PICK], order: [PICK, { key: 'no words' }] })
  expect([chosenOf([P('9', NEXT, { value: 'not json' })] as any), chosenOf([])]).toEqual([null, null])
})
test("a live face's box has a heart by its name; opened, its card has the heart and its button says how much", async () => {
  const faces = [{ ...face('me', goalsOf('fs_x', state())), trust: 'some' }]
  expect((await page(home({ faces }))).includes('═ ~me ♥ ═')).toBe(true)
  const open = await page(home({ faces, openFace: 'me' }))
  expect(open.includes('═ ~me ═') && open.split('♥').length === 2 && open.split('◐ LIVE').length === 2).toBe(true)
})
test("a box says shared or public in blue after its plain name, its line blue when public; a card has its colours", async () => {
  const BLUE = '#7f9cf5', BROWN = '#534c4c', me = face('me', goalsOf('fs_x', state()))
  const rows = async (o: any) => draw({ state: { get: async () => ({ value: home({ faces: [{ ...me, ...o }, { ...face('soprano'), ...o }] }), version: 1 }), set: async () => ({}) } } as any, {} as any, 96, 'ada', 0)
  const spans = (rs: any[]): any[] => rs.flatMap(r => r.flatMap((x: any) => x.block ? spans(x.block.rows) : [x]))
  for (const [o, line, cardBg, word] of [[{}, BROWN, BROWN, ''], [{ shared: ['@bo'] }, BROWN, BROWN, ' shared '], [{ shared: ['@bo'], published: true }, BLUE, BLUE, ' public ']] as const) {
    const rs = await rows(o), all = spans(rs), text = flat(rs)
    expect(all.find(x => x.t.includes('╚')).fg).toBe(line)
    expect(all.find(x => x.t.includes('~soprano')).bg).toBe(cardBg)
    expect(/ (shared|public) /.test(text)).toBe(word !== '')
    const name = all.find(x => x.t === ' ~me ')
    expect([name.fg, name.bg]).toEqual(['#cbc8c7', undefined])
    if (word) expect(all.find(x => x.t === word.trimStart()).fg).toBe(BLUE)
    expect(text.includes(word) && !text.includes('@bo')).toBe(true)
  }
})
test('in the list of faces a live face has a white heart, on its box and its card; any other has none', async () => {
  for (const [trust, n] of [['none', 0], ['some', 2], ['full', 2]] as const) {
    const faces = [{ ...face('me', goalsOf('fs_x', state())), trust }, { ...face('soprano'), trust }]
    const rs = await draw({ state: { get: async () => ({ value: home({ faces }), version: 1 }), set: async () => ({}) } } as any, {} as any, 96, 'ada', 0)
    const spans = (x: any[]): any[] => x.flatMap(r => r.flatMap((y: any) => y.block ? spans(y.block.rows) : [y]))
    expect(spans(rs).filter(x => x.t.includes('♥')).map(x => x.fg)).toEqual(Array(n).fill('#eef1f2'))
  }
})
test("on FACES a purpose stands under the face's name, its goals answer the pointer in its place, and NEW comes after the map", async () => {
  const rs = await drawn(home()), all = spansOf(rs), text = flat(rs).split('\n')
  const at = (t: string) => text.findIndex(l => l.includes(t))
  expect(text[at(TOP)]!.includes('│')).toBe(false)                                      // no card of its own
  const map = text.findIndex(l => /[█▀▄]{3}/.test(l))
  expect(at('~me') < at(TOP) && at(TOP) < map && map < at('1 NEW +')).toBe(true)
  const rv = all.find(x => x.reveals)!.reveals
  expect(rv.map((x: any) => [x.scope, flat(x.rows).trim(), x.rows.length]).sort()).toEqual([['g-fs_x-1.2', 'the oven is hot', 2], ['g-fs_x-1.3', 'the shop is open', 2]])
  expect([...new Set(all.filter(x => x.k?.startsWith('sg-')).map(x => x.scope))].length).toBe(2)
})
test('a goal pressed on FACES opens inside its face, opened', async () => {
  let v: any = home()
  const $ = { state: { get: async () => ({ value: v, version: 1 }), set: async (_: any, x: any) => { v = x; return { isSet: true } } }, process: { run: async () => ({ exitCode: 1, stdout: '', stderr: '' }) }, clock: { sleep: async () => undefined }, env: { get: async () => undefined }, store: { get: async () => undefined, set: async () => ({}) } } as any
  await spansOf(await draw($, {} as any, 96, 'ada', 0)).find(x => x.k?.startsWith('sg-fs_x-1.2-')).on()
  expect([v.openFace, v.open?.key, v.selected]).toEqual(['me', 'the oven is hot', null])
})
test("the pen on a face's speciality opens how its purpose is changed, and CHAT hands it to the agent", async () => {
  let v: any = home({ openFace: 'me', face: { specialty: 'A baker of good bread', description: '', attributes: {} } }), said = ''
  const $ = { state: { get: async () => ({ value: v, version: 1 }), set: async (_: any, x: any) => { v = x; return { isSet: true } } }, prompt: { fill: async (o: any) => { said = o.text; return { isFilled: true } } }, ui: { invalidate: () => undefined, toast: () => {} } } as any
  const press = async (k: string) => { await spansOf(await draw($, {} as any, 96, 'ada', 0)).find(x => x.k === k).on() }
  await press('ed-pen-speciality')
  expect([v.faceBox, v.editing ?? null]).toEqual(['purpose', null])
  const p = flat(await draw($, {} as any, 96, 'ada', 0))
  expect(p.includes(' PURPOSE ') && p.includes(TOP) && p.includes('Nothing changes until')).toBe(true)
  await press('change-purpose')
  expect(said).toBe(`[3rdI purpose] I want to change the purpose "${TOP}" (~me, state fs_x).\n===\n`)
  expect(v.faceBox).toBe(null)
})
test('a face without a purpose keeps its own speciality to edit', async () => {
  const all = spansOf(await drawn(home({ openFace: 'soprano', face: { specialty: 'bread', description: '', attributes: {} } })))
  expect(all.find(x => x.k === 'ed-pen-speciality').name).toBe('Edit speciality')
})
