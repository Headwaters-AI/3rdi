import { test, expect } from 'claude-code/testing'
import { draw, type BlockNode } from '../hooks/blocks'
import { CLOUD, SHADES, air } from '../hooks/sky'
import { wrap } from '../hooks/app'
import { emptySky, grownMap } from '../hooks/start'

const text = (rows: any[]) => rows.map(r => r.map((x: any) => x.t).join(''))
test('the clouds are braille, as wide as asked, the same in the same place, and quiet while a step is looked at', () => {
  const row = air(3, 7, 60)
  expect(row.map(z => z.text).join('')).toMatch(/^[\u2800-\u28ff ]{60}$/)
  expect(air(13, 7, 50).map(z => z.text).join('')).toBe(row.map(z => z.text).join('').slice(10))
  expect(new Set(air(0, 0, 200, true).map(z => z.color)).size).toBe(1)
})
test('a map area is clouds before anything is in it, and what is said in it stands clear of them', () => {
  const t = text(emptySky(80, 20, "I\'m looking for your plans…"))
  expect([t.length, t.every(l => [...l].length === 80)]).toEqual([20, true])
  expect(t.some(l => l.includes("   I'm looking for your plans…   "))).toBe(true)
  expect(t.filter(l => /[\u2801-\u28ff]/.test(l)).length).toBeGreaterThan(17)
  expect(text(grownMap(108, 40)).every(l => /[\u2801-\u28ff]/.test(l) && [...l].length === 108)).toBe(true)
})
test('what is said in the middle of an empty map breaks into lines about as long, and no more of them', () => {
  const say = "So far I found 1 plan, 1 booking, 2 things you're waiting on and 1 fact", word = Math.max(...say.split(' ').map(s => s.length))
  for (const w of [80, 108]) {
    const ls = text(emptySky(w, 20, say)).map(l => l.replace(/[\u2800-\u28ff]/g, ' ').trim()).filter(Boolean), n = ls.map(l => l.length)
    expect([ls.join(' '), ls.length <= wrap(say, Math.min(64, w - 18)).length]).toEqual([say, true])
    expect(Math.max(...n) - Math.min(...n) <= word).toBe(true)
  }
})
test('the goal in the middle of its map is empty: no pattern, and no clouds either', () => {
  const nodes = [{ number: '1', key: 'g', truth: 'open', fill: 0, goal: true, op: 'and' }, ...[1, 2, 3, 4].map(i => ({ number: `1.${i}`, key: `s${i}`, truth: 'open', fill: 0, op: null }))] as BlockNode[]
  const cells = draw(nodes, 40, 16, { arms: true }).lines.map(l => l.flatMap(z => [...z.text].map(ch => ({ ch, inside: !!z.void }))))
  expect(cells.flat().some(z => /[\u2800-\u28ff]/.test(z.ch))).toBe(false)
  expect(cells[8]![20]).toEqual({ ch: ' ', inside: true })
  expect(cells[0]![0]).toEqual({ ch: ' ', inside: false })
})

test('words in the clouds can be as quiet as the clouds', () => {
  const said = (...a: any[]) => (emptySky as any)(80, 20, 'Loading your goals…', undefined, ...a).flat().find((x: any) => x.t.includes('Loading')).fg
  expect([said(CLOUD), SHADES.includes(CLOUD), said() === CLOUD]).toEqual([CLOUD, true, false])
})
