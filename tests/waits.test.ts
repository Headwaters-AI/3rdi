import { test, expect } from 'claude-code/testing'
import { goalsOf, setMeName } from '../hooks/app'

// a step waiting on a named account (@username): yours when it names you, someone else's otherwise
const item = (key: string, number: string, parent: string | null, extra: Record<string, unknown> = {}) =>
  ({ type: 'premise', key, number, parent, role: parent ? null : 'goal', truth: 'open', status: 'active', ...extra })

test('a wait on @username is yours only when it names you, and carries who it is on', () => {
  const items = [item('the hall is booked', '1', null), item('pay the deposit', '1.1', 'the hall is booked', { await: '@alice' }),
    item('sign the lease', '1.2', 'the hall is booked', { await: '@bob' }), item('decide the date', '1.3', 'the hall is booked', { await: 'authority' })]
  setMeName('alice')
  const w = goalsOf('cs_x', items as never)[0]!.waits
  expect(w.map(x => [x.what, x.kind, x.who ?? null])).toEqual([
    ['pay the deposit', 'you', 'alice'], ['sign the lease', 'env', 'bob'], ['decide the date', 'you', null]])
  setMeName('Alice')   // usernames match without regard to case
  expect(goalsOf('cs_x', items as never)[0]!.waits[0]!.kind).toBe('you')
  setMeName(null)
  expect(goalsOf('cs_x', items as never)[0]!.waits.map(x => x.kind)).toEqual(['env', 'env', 'you'])
})
