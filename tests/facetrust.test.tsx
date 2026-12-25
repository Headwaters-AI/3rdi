import { test, expect } from 'claude-code/testing'
import { APP0, draw } from '../hooks/app'

// an opened face: its trust button, its fidelity and its name beside the card, one box at a time under it
const face = (over: object, box: 'trust' | 'fidelity' | null = null, alias = 'me') => ({ ...APP0, page: 'home', openFace: alias, filter: 'faces', faceBox: box,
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
test('trust, fidelity and the name stand beside the card, in that order', async () => {
  const p = await page(face({ trust: 'some', fidelity: 72.6, tests: 100 }))
  expect(at(p, 'ᗣ SOME TRUST')).toBe(at(p, '▙▖'))                       // level with the card's top
  expect(at(p, 'Fidelity i') > at(p, 'SOME TRUST')).toBe(true)
  expect(p.includes('73%')).toBe(false)                                 // the score is in the box the i opens
  expect(at(p, '█████████████████░░░░░░░')).toBe(at(p, 'Fidelity') + 1)
  expect(at(p, 'Ada Lovelace')).toBe(at(p, 'SHARE') + 1)                 // the name ends on the card's last line
  expect(at(p, 'TRUST LEVEL')).toBe(-1)
})
test('before a hundred tests the bar counts them; before the first it says NOT SCORED', async () => {
  const p = await page(face({ trust: 'none', fidelity: null, tests: 43 }))
  expect(/ᗣ NO TRUST[\s\S]*Fidelity i[\s\S]*██████████░░░░░░░░░░░░░░/.test(p)).toBe(true)
  expect(p.includes('43') || p.includes('NOT SCORED')).toBe(false)
  const none = await page(face({ trust: 'none', fidelity: null, tests: 0 }))
  expect(at(none, 'NOT SCORED')).toBe(at(none, 'Fidelity i') + 1)
  expect(none.includes('░')).toBe(false)
  const zero = await page(face({ trust: 'none', fidelity: 0, tests: 100 }))
  expect(zero.includes('NOT SCORED')).toBe(false)                       // a real score of 0 is a score
})
test('each box opens under the card, above the tabs, and says whose face it is', async () => {
  const t = await page(face({ trust: 'full', fidelity: null, tests: 0 }, 'trust'))
  expect(at(t, 'ᗣ TRUST LEVEL') > at(t, 'Ada Lovelace') && at(t, 'ᗣ TRUST LEVEL') < at(t, ' GOALS ')).toBe(true)
  expect(/○ NONE:[\s\S]*○ SOME:[\s\S]*● FULL:/.test(t)).toBe(true)
  const mine = await page(face({ trust: 'some', fidelity: 72.6, tests: 100 }, 'fidelity'))
  const other = await page(face({ trust: 'some', fidelity: 72.6, tests: 100 }, 'fidelity', 'ada'))
  expect(mine.includes('chooses what you would')).toBe(true)
  expect(other.includes('chooses what this person would')).toBe(true)
  expect(mine.includes('TRUST LEVEL')).toBe(false)
  expect(at(mine, '73%') > at(mine, 'FIDELITY')).toBe(true)
  const some = await page(face({ trust: 'some', fidelity: null, tests: 43 }, 'fidelity'))
  expect(some.includes('Not scored yet  43 of the 100 answers it needs')).toBe(true)
})
test('in a narrow pane all three stay beside the card, down to 52 columns', async () => {
  for (const cols of [61, 58, 56, 55, 52]) for (const f of [{ fidelity: 72.6, tests: 100 }, { fidelity: null, tests: 0 }]) {
    const p = await page(face({ trust: 'some', ...f }), cols)
    expect(at(p, cols >= 56 ? 'ᗣ SOME TRUST' : 'ᗣ SOME')).toBe(at(p, '▙▖'))
    expect(at(p, f.tests ? '█' : 'NOT SCORED')).toBe(at(p, 'Fidelity i') + 1)
    expect(at(p, 'Name') > at(p, 'Fidelity') && at(p, 'Name') <= at(p, 'SHARE')).toBe(true)
    expect(Math.max(...p.split('\n').map(l => [...l].length)) <= cols).toBe(true)
  }
})
test('in the narrowest pane all three go below the card, in the same order', async () => {
  const p = await page(face({ trust: 'some', fidelity: 72.6, tests: 100 }), 51)
  const rows = ['SHARE', 'SOME TRUST', 'Fidelity i', 'Name', 'Ada Lovelace'].map(t => at(p, t))
  expect(rows.every((r, i) => r >= 0 && (!i || r > rows[i - 1]!))).toBe(true)
})
test('nothing is claimed of a face not read yet', async () => {
  const p = await page(face({}))
  expect(p.includes('TRUST') || p.includes('Fidelity')).toBe(false)
  expect(at(p, 'Ada Lovelace')).toBe(at(p, 'SHARE') + 1)
})
