import { test, expect } from 'claude-code/testing'
import { goalsOf, setMeName, waitWords } from '../hooks/app'
import { draw as drawBlocks, TRUTH_COLOR } from '../hooks/blocks'

// a step waiting on a named account (@username): yours when it names you, someone else's otherwise
const item = (key: string, number: string, parent: string | null, extra: Record<string, unknown> = {}) =>
  ({ type: 'premise', key, number, parent, role: parent ? null : 'goal', truth: 'open', status: 'active', ...extra })

test('a wait on @username is yours only when it names you, and carries who it is on', () => {
  const items = [item('the hall is booked', '1', null), item('pay the deposit', '1.1', 'the hall is booked', { await: '@alice' }),
    item('sign the lease', '1.2', 'the hall is booked', { await: '@bob' }), item('decide the date', '1.3', 'the hall is booked', { await: 'authority' })]
  setMeName('alice')
  const g = goalsOf('cs_x', items as never)[0]!
  // blocked is what needs you; what is on someone else is waiting
  expect(g.waits.map(x => [x.what, x.kind, x.who ?? null])).toEqual([['pay the deposit', 'you', 'alice'], ['decide the date', 'you', null]])
  expect(g.later.map(x => [x.what, x.kind, waitWords(x)])).toEqual([['sign the lease', 'env', 'on @bob']])
  expect(g.nodes.map(n => n.truth)).toEqual(['open', 'waits', 'waiting', 'waits'])
  setMeName('Alice')   // usernames match without regard to case
  expect(goalsOf('cs_x', items as never)[0]!.waits[0]!.what).toBe('pay the deposit')
  setMeName(null)
  expect(goalsOf('cs_x', items as never)[0]!.waits.map(x => x.what)).toEqual(['decide the date'])
})

test('a step is waiting until its day, then blocked, with nothing written when the day comes', () => {
  const at = (await_from: string) => goalsOf('cs_y', [item('the hall is booked', '1', null),
    item('choose the menu', '1.1', 'the hall is booked', { await: 'authority', await_from })] as never)[0]!
  const before = at('2099-03-10T00:00:00+00:00')
  expect(before.waits).toEqual([])
  expect(before.waiting).toBe(0)
  expect(before.nodes[1]!.truth).toBe('waiting')
  expect(waitWords(before.later[0]!)).toBe('until 10 March 2099')
  const after = at('2020-03-10T00:00:00+00:00')
  expect(after.later).toEqual([])
  expect(after.waits[0]!.what).toBe('choose the menu')
  expect(after.nodes[1]!.truth).toBe('waits')
})

test('the map draws blocked diamonds yellow and waiting ones grey', () => {
  const nodes = goalsOf('cs_z', [item('the hall is booked', '1', null), item('pay the deposit', '1.1', 'the hall is booked', { await: 'authority' }),
    item('the hall answers', '1.2', 'the hall is booked', { await: 'environment' })] as never)[0]!.nodes
  const cells = drawBlocks(nodes, 60, 18, {}).lines.flat().filter(s => s.text.includes('\u25c6'))
  const inks = (n: string) => new Set(cells.filter(s => s.node === n).map(s => s.color))
  expect([...inks('1.1')]).toEqual([TRUTH_COLOR.waits])
  expect([...inks('1.2')]).toEqual([TRUTH_COLOR.waiting])
})
