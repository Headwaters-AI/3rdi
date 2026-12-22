import { test, expect } from 'claude-code/testing'
import { spawnPlan, type SpawnOp } from '../hooks/app'

// a goal of three parts: the goal, a part under it, a part under that
const ops: SpawnOp[] = [
  { op: 'add', item: { key: 'launch', value: 'not yet', kind: 'goal' } },
  { op: 'add', item: { key: 'budget', value: 'not yet', and: 'launch' } },
  { op: 'add', item: { key: 'quote', value: 'not yet', and: 'budget' } }]

test('a fresh spawn sends everything', () => {
  expect(spawnPlan(ops, [{ key: 'other', parent: null }], 'T')).toEqual({ todo: ops })
})

test('a part whose key someone else already wrote in the team refuses the spawn, sending nothing', () => {
  const r = spawnPlan(ops, [{ key: 'budget', parent: null, value: 'set' }], 'T')
  expect('error' in r && r.error.includes('"budget" is already in T')).toBe(true)
})

test('a resume skips what this spawn sent and sends the rest', () => {
  const r = spawnPlan(ops, [{ key: 'launch', parent: null, value: 'not yet' }, { key: 'budget', parent: 'launch' }], 'T')
  expect(r).toEqual({ todo: [ops[2]] })
})

test('a team goal of the same name but another value is not a resume', () => {
  expect('error' in spawnPlan(ops, [{ key: 'launch', parent: null, value: 'done' }], 'T')).toBe(true)
})

test('on a resume, a part under another parent in the team refuses', () => {
  const r = spawnPlan(ops, [{ key: 'launch', parent: null, value: 'not yet' }, { key: 'quote', parent: 'elsewhere' }], 'T')
  expect('error' in r && r.error.includes('"quote"')).toBe(true)
})
