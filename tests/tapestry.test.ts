import { expect, test } from 'claude-code/testing'
import type { BlockNode } from '../hooks/blocks'
import { clampView, layout, nameLines, sizeOf, tapestry, viewOn, windowOf } from '../hooks/tapestry'

const goal = (key: string, steps: number) => ({ key, nodes: [{ number: '1', key, truth: 'open', fill: 0, goal: true, op: 'and' },
  ...Array.from({ length: steps }, (_, i) => ({ number: `1.${i + 1}`, key: `s${i}`, truth: i % 3 ? 'open' : 'waits', fill: 0, op: null }))] as unknown as BlockNode[] })
const some = [goal('The bakery on Elm Street is thriving', 14), goal('I am strong and rested', 5), goal('The choir sings somewhere new every season', 8), goal('The river is clean', 1)]

test('a name is at most three short lines', () => {
  expect(nameLines('The bakery on Elm Street is thriving')).toEqual(['The bakery on', 'Elm Street is', 'thriving'])
  const long = nameLines('Everyone who works on the farm has a warm room of their own before the winter')
  expect(long.length).toBe(3)
  expect(long[2]!.endsWith('…')).toBe(true)
  expect(long.every(l => l.length <= 16)).toBe(true)
})

test('goals never overlap, however many there are', () => {
  for (const n of [1, 2, 3, 8, 14]) {
    const p = layout(Array.from({ length: n }, (_, i) => sizeOf(goal('g', (i * 7) % 20))))
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = p[i]!, b = p[j]!
      expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true)
    }
    expect(Math.min(...p.map(q => q.x))).toBe(0)
  }
})

test('every goal is on the map with its name, and the same goals give the same map', () => {
  const t = tapestry(some), text = t.lines.map(l => l.map(c => c.text).join(''))
  for (const g of some) for (const l of nameLines(g.key)) expect(text.some(r => r.includes(l))).toBe(true)
  expect(t.lines.every(l => l.length === t.w)).toBe(true)
  expect(new Set(t.lines.flat().map(c => c.goal).filter(x => x !== undefined)).size).toBe(4)
  expect(tapestry(some).lines).toEqual(t.lines)
})

test('the window: a small map is centred, a big one pans within its edges', () => {
  const one = tapestry([some[3]!]), big = tapestry(some)
  const w = windowOf(one, 100, 40, { x: 9, y: 9 })
  expect([w.length, w[0]!.length]).toEqual([40, 100])
  expect(w.flat().filter(c => c.goal === 0).length).toBe(one.lines.flat().filter(c => c.goal === 0).length)
  expect(clampView(big, 60, 20, { x: 9999, y: -5 })).toEqual({ x: Math.max(0, big.w - 60), y: 0 })
  expect(windowOf(big, 60, 20, viewOn(big, 60, 20, 0)).flat().some(c => c.goal === 0)).toBe(true)
})
