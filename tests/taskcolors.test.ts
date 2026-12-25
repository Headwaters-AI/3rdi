import { test, expect } from 'claude-code/testing'
import { TASKS, taskColor, taskSlots, nextTaskColor } from '../hooks/app'

test('the first six task colours are the design board\'s, then more, none alike', () => {
  expect([0, 1, 2, 3, 4, 5].map(taskColor)).toEqual(TASKS)
  const many = Array.from({ length: 24 }, (_, i) => taskColor(i))
  expect(new Set(many).size).toBe(24)
  for (const c of many) expect(/^#[0-9a-f]{6}$/.test(c)).toBe(true)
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
