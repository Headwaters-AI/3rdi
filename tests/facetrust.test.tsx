import { test, expect } from 'claude-code/testing'
import { APP0, draw } from '../hooks/app'

// an opened face: its trust button, its fidelity and its name beside the card, one box at a time under it
const face = (over: object, box: 'trust' | 'fidelity' | null = null, alias = 'me') => ({ ...APP0, page: 'home', stage: 3, openFace: alias, filter: 'faces', faceBox: box,
  about: { name: 'Ada Lovelace', age: '', gender: '' },
  faces: [{ alias, name: 'Ada Lovelace', specialty: 'counting', stateId: null, shared: [], goals: [] }],
  face: { specialty: 'counting', description: '', attributes: {}, ...over } })
const flat = (rows: any[]): string[] => rows.flatMap(r => {
  const bs = r.filter((x: any) => x.block)
  if (!bs.length) return [r.map((x: any) => x.t).join('')]
  const h = Math.max(...bs.map((x: any) => x.block.rows.length))
  const cols = r.map((x: any) => x.block ? flat(x.block.rows).map(l => l.padEnd(x.block.w)) : [x.t])
  return Array.from({ length: h }, (_, i) => cols.map((c: string[], j: number) => c[i] ?? ' '.repeat(r[j].block ? r[j].block.w : [...r[j].t].length)).join(''))
})
const page = async (a: object, cols = 90) =>
  flat(await draw({ state: { get: async () => ({ value: a, version: 1 }), set: async () => ({}) } } as any, {} as any, cols, 'ada', 0)).join('\n')
const at = (p: string, t: string) => p.split('\n').findIndex(l => l.includes(t))
test('the name and fidelity stand beside the card; trust and SHARE under them', async () => {
  const p = await page(face({ trust: 'some', fidelity: 72.6, tests: 100 }))
  expect(at(p, 'Name')).toBe(at(p, '▙▖'))                               // level with the card's top
  expect(at(p, 'Ada Lovelace')).toBe(at(p, 'Name') + 1)
  expect(at(p, 'Fidelity i') > at(p, 'Ada Lovelace')).toBe(true)
  expect(p.includes('73%')).toBe(false)                                 // the score is in the box the i opens
  expect(at(p, '█████████████████░░░░░░░')).toBe(at(p, 'Fidelity') + 1)
  expect(at(p, ' ◐ LIVE   SHARE ') > at(p, 'Fidelity i')).toBe(true)
  expect(p.includes('SOME TRUST')).toBe(false)
  expect(at(p, 'LIVE FACE')).toBe(-1)
})
test('before a hundred tests the bar counts them; before the first it says NOT SCORED', async () => {
  const p = await page(face({ trust: 'none', fidelity: null, tests: 43 }))
  expect(/Fidelity i[\s\S]*██████████░░░░░░░░░░░░░░/.test(p) && p.includes(' ○ LIVE ') && !p.includes('♥')).toBe(true)
  expect(p.includes('43') || p.includes('NOT SCORED')).toBe(false)
  const none = await page(face({ trust: 'none', fidelity: null, tests: 0 }))
  expect(at(none, 'NOT SCORED')).toBe(at(none, 'Fidelity i') + 1)
  expect(none.includes('░')).toBe(false)
  const zero = await page(face({ trust: 'none', fidelity: 0, tests: 100 }))
  expect(zero.includes('NOT SCORED')).toBe(false)                       // a real score of 0 is a score
})
test('each box opens under the card, above the tabs, and says whose face it is', async () => {
  const t = await page(face({ trust: 'full', fidelity: null, tests: 0 }, 'trust'))
  expect(at(t, '♥ LIVE FACE') > at(t, 'Ada Lovelace') && at(t, '♥ LIVE FACE') < at(t, ' STATE ')).toBe(true)
  expect(/  ○ MANUAL:[\s\S]*  ◐ EDIT:[\s\S]*✓ ● AUTO:/.test(t)).toBe(true)
  const mine = await page(face({ trust: 'some', fidelity: 72.6, tests: 100 }, 'fidelity'))
  const other = await page(face({ trust: 'some', fidelity: 72.6, tests: 100 }, 'fidelity', 'ada'))
  expect(mine.includes('chooses what you would')).toBe(true)
  expect(other.includes('chooses what this person would')).toBe(true)
  expect(mine.includes('LIVE FACE')).toBe(false)
  expect(at(mine, '73%') > at(mine, 'FIDELITY')).toBe(true)
  const some = await page(face({ trust: 'some', fidelity: null, tests: 43 }, 'fidelity'))
  expect(some.includes('Not scored yet  43 of the 100 answers it needs')).toBe(true)
})
test('in a narrow pane the name and fidelity stay beside the card, down to 52 columns', async () => {
  for (const cols of [61, 58, 56, 55, 52]) for (const f of [{ fidelity: 72.6, tests: 100 }, { fidelity: null, tests: 0 }]) {
    const p = await page(face({ trust: 'some', ...f }), cols)
    expect(at(p, 'Name')).toBe(at(p, '▙▖'))
    expect(at(p, f.tests ? '█' : 'NOT SCORED')).toBe(at(p, 'Fidelity i') + 1)
    expect(at(p, '◐ LIVE') > at(p, 'Fidelity i') && at(p, ' SHARE ') >= at(p, '◐ LIVE') && p.split('\n')[at(p, '◐ LIVE')]!.indexOf('◐ LIVE') > 30).toBe(true)
    expect(Math.max(...p.split('\n').map(l => [...l].length)) <= cols).toBe(true)
  }
})
test('in the narrowest pane both go below the card, in the same order', async () => {
  const p = await page(face({ trust: 'some', fidelity: 72.6, tests: 100 }), 51)
  const rows = ['Name', 'Ada Lovelace', 'Fidelity i', '◐ LIVE'].map(t => at(p, t))
  expect(rows.every((r, i) => r >= 0 && (!i || r > rows[i - 1]!))).toBe(true)
})
test('nothing is claimed of a face not read yet', async () => {
  const p = await page(face({}))
  expect(p.includes('♥') || p.includes('LIVE') || p.includes('Fidelity')).toBe(false)
  expect(at(p, 'Name')).toBe(at(p, '▙▖'))                               // where it stays once the rest is read
})
test('a long name shows two lines, the second ending in …; the whole name is there to edit', async () => {
  const name = 'Augusta Ada King Countess of Lovelace the First of Her Line'
  const a = { ...face({ trust: 'some', fidelity: null, tests: 0 }), about: { name, age: '', gender: '' } }
  const p = await page(a, 70), n = at(p, 'Name'), ls = p.split('\n')
  expect(ls[n + 2]!.includes('…')).toBe(true)
  expect(ls[n + 3]!.includes('Line') || p.includes('of Her Line')).toBe(false)
  expect(at(p, 'Fidelity i')).toBe(n + 4)
  const rows = await draw({ state: { get: async () => ({ value: { ...a, editing: 'name' }, version: 1 }), set: async () => ({}) } } as any, {} as any, 70, 'ada', 0)
  expect(JSON.stringify(rows).includes(name)).toBe(true)
})
test('in the list of faces a live face has a heart, one that is not has none, and no card has share; a long name goes on below it and the card keeps its height', async () => {
  const f = (alias: string, trust?: string) => ({ alias, name: alias, specialty: 'counting', stateId: null, shared: [], goals: [], trust })
  const a = { ...APP0, page: 'home', filter: 'faces', stage: 4, faces: [f('me', 'full'), f('ada', 'none'), f('a-very-long-name-for-a-face', 'some'), f('unread')] }
  const p = await page(a, 120), ls = p.split('\n')
  const drawn = JSON.stringify(await draw({ state: { get: async () => ({ value: a, version: 1 }), set: async () => ({}) } } as any, {} as any, 120, 'ada', 0))
  expect(drawn.includes('"name":"Live face"')).toBe(false)                   // not a button
  const row = ls[at(p, '~me')]!
  expect(/[○◐●]/.test(row)).toBe(false)
  expect(p.includes('SHARE')).toBe(false)
  expect(row.split('♥').length - 1).toBe(2)                             // some and full; not none, nor the one not read yet
  expect(row.includes('~a-very-long-na') && !row.includes('face ') && ls[at(p, '~me') + 1]!.includes('-face')).toBe(true)
})
test("a feed's trust is a cog and how much, never the face's heart; its box ticks the level chosen", async () => {
  const feed = { feed: 'connector:claude_ai_Gmail', title: 'Gmail', blurb: '', problem: null, status: 'done', phase: 3, pct: 0, note: '', goals: 'settle', mode: 'read', modes: ['read'] }
  const a = { ...face({ trust: 'full', fidelity: null, tests: 0 }), faceTab: 'feeds', feedsLoaded: true, feeds: [feed] }
  const p = await page(a, 100), row = p.split('\n').find(l => l.includes('GMAIL'))!
  expect(/GMAIL\s+⚙︎ [○◐●] /.test(row) && !row.includes('♥') && !p.includes('CONNECTOR')).toBe(true)
  const open = await page({ ...a, modePick: feed.feed }, 100)
  expect(/GMAIL\s+⚙︎ ✕ /.test(open) && !open.includes('⚙︎ PERMISSIONS') && open.split(/✓ [○◐●] (?:MANUAL|EDIT|AUTO):/).length === 2).toBe(true)
  // what a level lets agents do lines up under itself as it wraps
  const ls = open.split('\n'), i = ls.findIndex(l => l.includes('EDIT:'))
  expect(ls[i]!.indexOf('Agents')).toBe(ls[i + 1]!.search(/[a-z]/))
})
