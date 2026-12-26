import { test, expect } from 'claude-code/testing'
import { goalsOf } from '../hooks/app'
import { viewOf, sayText, withNext } from '../hooks/view'

const p = (number: string, key: string, parent: string | null, o: Record<string, unknown> = {}) => ({ type: 'premise', key, number, parent, role: parent ? null : 'goal', truth: 'open', status: 'open',
  op: null, await: null, tasked_to: null, children: [] as string[], updated_at: '2026-12-01T00:00:00Z', ...o })
const view = (items: ReturnType<typeof p>[]) => viewOf('fs_1', items, goalsOf('fs_1', items as never))

test('"(x and y) or z" keeps its nameless group on the page', () => {
  const [g] = view([
    p('1', 'music', null, { op: 'or', needs: { or: [{ and: ['a band', 'a stage'] }, 'a DJ'] }, children: ['a band', 'a stage', 'a DJ'] }),
    p('1.1', 'a band', 'music', { await: 'authority' }), p('1.2', 'a stage', 'music', { truth: 'proved', status: 'verified' }), p('1.3', 'a DJ', 'music')])
  expect(g!.nodes.map(n => [n.at, n.key, n.truth, !!n.group])).toEqual([['g', 'music', 'open', false], ['g.1', '', 'open', true],
    ['g.1.1', 'a band', 'waits', false], ['g.1.2', 'a stage', 'proved', false], ['g.2', 'a DJ', 'open', false]])
})
test('"any one of" inside an "and" is a step of its own, done when one of its ways is', () => {
  const [g] = view([
    p('1', 'warm', null, { op: 'and', needs: { and: ['sealed', { or: ['tariff', 'grant'] }] } }),
    p('1.1', 'sealed', 'warm'), p('1.2', 'tariff', 'warm', { truth: 'proved', status: 'verified' }), p('1.3', 'grant', 'warm')])
  expect(g!.nodes.map(n => [n.at, n.key, n.truth])).toEqual([['g', 'warm', 'open'], ['g.1', 'sealed', 'open'], ['g.2', 'any one of these', 'proved'], ['g.2.1', 'tariff', 'proved'], ['g.2.2', 'grant', 'open']])
})
test('without needs the steps are its children, each once; proposed goals are not shown', () => {
  const gs = view([p('1', 'a', null, { op: 'and' }), p('1.1', 'b', 'a'), p('1.1.1', 'c', 'b', { truth: 'refuted' }), { ...p('', 'later', null, { status: 'proposed' }), number: null as never }])
  expect(gs.length).toBe(1)
  expect(gs[0]!.nodes.map(n => [n.at, n.number, n.truth])).toEqual([['g', '1', 'open'], ['g.1', '1.1', 'open'], ['g.1.1', '1.1.1', 'refuted']])
})
test('words written on the page name the step they are about, or the step a nameless group is under', () => {
  const [g] = view([p('1', 'music', null, { op: 'or', needs: { or: [{ and: ['a band', 'a stage'] }, 'a DJ'] } }), p('1.1', 'a band', 'music'), p('1.2', 'a stage', 'music'), p('1.3', 'a DJ', 'music')])
  expect(sayText(g!, 'g.1.2', 'hi')).toContain('premise 1.2 "a stage" of the goal "music" (state fs_1)')
  expect(sayText(g!, 'g.1', 'hi')).toContain('discuss the goal "music" (state fs_1)')
  expect(sayText(g!, null, 'hi').startsWith('[3rdI discuss] ')).toBe(true)
  expect(sayText(g!, null, 'hi').endsWith('\n===\nhi')).toBe(true)
  expect(sayText(['fs_1', 'fs_2'], null, 'hi')).toContain('discuss my goals (states fs_1, fs_2)')
})
test('a purpose is one tree, its goals round it by "and", with the next steps that are in it', () => {
  const items = [p('1', 'Ada is a baker', null, { purpose: true, op: 'and', children: ['the oven is hot', 'the shop is open'] }),
    p('1.1', 'the oven is hot', 'Ada is a baker', { role: 'goal', await: 'authority' }), p('1.2', 'the shop is open', 'Ada is a baker', { role: 'goal', truth: 'proved' })]
  const top = goalsOf('fs_1', items as never), [g, oven, shop] = viewOf('fs_1', items, [...top, ...top[0]!.goals!])
  expect([g!.purpose, g!.nodes.map(n => [n.at, n.key, n.op])]).toEqual([true, [['g', 'Ada is a baker', 'and'], ['g.1', 'the oven is hot', null], ['g.2', 'the shop is open', null]]])
  expect(oven!.purpose).toBe(undefined)
  const next = [{ key: 'the oven is hot', do: 'Light it', frees: 'Bread' }]
  expect([g, oven, shop].map(x => withNext(x!, next).next?.length)).toEqual([1, 1, 0])
  expect('next' in withNext(g!, null)).toBe(false)
  expect(sayText(g!, null, 'hm').includes('my purpose "Ada is a baker" (state fs_1)')).toBe(true)
})
