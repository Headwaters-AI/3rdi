import { test, expect } from 'claude-code/testing'
import { clearWeather } from '../hooks/weather'
import { clearGarden } from '../hooks/flowers'
import { fitted, rowH, evenly, NEWEST, READING, wrap, heldRows, launch, redone, lively, withTaken, holdTime, nextAt, onTheClock, APP0, AT_BOTTOM, FIRST_SYNC, NEXT, chosenOf, draw, goalsOf, nextTaskColor, openFaceAt } from '../hooks/app'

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
const PICK = { key: 'the oven is chosen', do: 'Choose the oven', frees: 'Your agent can order it.', minutes: 5 }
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

const UI = { Box: 'Box', Text: 'Text', Button: 'Button', Input: 'Input', Raster: 'Raster' }
const pieces = (n: any): number => n == null || typeof n === 'boolean' ? 0 : typeof n !== 'object' ? 1 : Array.isArray(n) ? n.reduce((s: number, x: any) => s + pieces(x), 0) : 1 + pieces(n.children ?? n.props?.children)
const faces = (n: number) => [face(goalsOf('fs_h', items)), ...Array.from({ length: n - 1 }, (_, i) => ({ alias: `face-${i}`, name: `Face ${i}`, specialty: 'A careful reader of small print', stateId: null, shared: [], goals: [] }))]
const tall = (rs: any[]) => rs.reduce((n, r) => n + rowH(r), 0)

// Claude Code refuses a pane of more than 20,000 pieces: the whole pane is gone
test('an account with hundreds of faces: FACES never draws more than a pane may hold, and what shows is all there', async () => {
  const rows = await rowsOf(at({ filter: 'faces', faces: faces(400) }), 110, 60), h = tall(rows)
  for (const offset of [0, 300, h - 60]) {
    const { all, rs } = fitted(UI, rows, 110, null, true, offset, 60)
    expect(pieces(all) < 18_000).toBe(true)
    expect(tall(rs)).toBe(h)                                    // the page keeps its height, so the scroll bar and what shows stay put
    expect(rs.slice(offset, offset + 60)).toEqual(rows.slice(offset, offset + 60))
  }
})
test('a page that fits is drawn whole', async () => {
  const rows = await rowsOf(at({ filter: 'faces', faces: faces(20) }), 110, 60)
  expect(fitted(UI, rows, 110, null, true, 0, 60).rs).toBe(rows)
})
