import { test, expect } from 'claude-code/testing'
import { TASKS, taskColor, taskSlots, nextTaskColor } from '../hooks/app'

test('the first task colours are the design board\'s, then more, none alike and none orange', () => {
  expect(TASKS.map((_, i) => taskColor(i))).toEqual(TASKS)
  const many = Array.from({ length: 24 }, (_, i) => taskColor(i))
  expect(new Set(many).size).toBe(24)
  for (const c of many) {
    expect(/^#[0-9a-f]{6}$/.test(c)).toBe(true)
    // orange is the agent's (CHAT, trust): red above green above blue, the hues from red to yellow
    const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) as [number, number, number]
    expect(r > g && g > b).toBe(false)
  }
})

test('a tasked premise keeps its colour; a new one takes the lowest free; the next is shown before', () => {
  expect(nextTaskColor('s1')).toBe(TASKS[0])
  let m = taskSlots('s1', ['a', 'b', 'c'])
  expect([m.get('a'), m.get('b'), m.get('c')]).toEqual([0, 1, 2])
  expect(nextTaskColor('s1')).toBe(TASKS[3])
  m = taskSlots('s1', ['a', 'c'])            // b's task ended: a and c keep theirs
  expect([m.get('a'), m.get('c')]).toEqual([0, 2])
  expect(nextTaskColor('s1')).toBe(TASKS[1])  // b's colour is free again
  m = taskSlots('s1', ['a', 'c', 'd'])
  expect(m.get('d')).toBe(1)
})
