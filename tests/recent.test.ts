import { test, expect } from 'claude-code/testing'
import { goalsOf, latest } from '../hooks/app'

const p = (key: string, number: string, parent: string | null, updated_at: string, role: string | null = null) =>
  ({ type: 'premise', key, number, parent, role, truth: 'open', status: 'open', op: null, await: null, tasked_to: null, children: [], updated_at })

test('most recent first: a goal is as recent as its newest step, and goals come newest first', () => {
    const gs = goalsOf('s', [
      p('old goal', '1', null, '2026-12-01T00:00:00Z', 'goal'),
      p('a step', '1.1', 'old goal', '2026-12-20T00:00:00Z'),
      p('new goal', '2', null, '2026-12-10T00:00:00Z', 'goal'),
    ] as never)
    expect(gs.map(g => g.key)).toEqual(['old goal', 'new goal'])
    expect(latest(gs)).toBe('2026-12-20T00:00:00Z')
})
