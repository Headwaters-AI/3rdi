import { test, expect } from 'claude-code/testing'
import { takesIn } from '../hooks/app'

const X = 'the bakery is sound'
const add = (key: string, and?: string, description?: string) => ({ op: 'add', item: { key, ...(and ? { and } : {}), ...(description ? { description } : {}) } })
const move = (key: string, and: string) => ({ op: 'edit', key, fields: { and } })

test('a broader goal names the smaller ones it takes in, and what is new under them', () => {
  expect(takesIn([add(X, undefined, 'the shop'), move('the oven is in', X), add('the oven is paid for', 'the oven is in'), move('the stall opens', X)]))
    .toEqual({ into: X, isNew: true, about: 'the shop', parts: [
      { key: 'the oven is in', depth: 0, isNew: false }, { key: 'the oven is paid for', depth: 1, isNew: true }, { key: 'the stall opens', depth: 0, isNew: false }] })
})
test('a goal already there can take in others', () => {
  expect(takesIn([move('a', X), move('b', X)])).toEqual({ into: X, isNew: false, about: null, parts: [{ key: 'a', depth: 0, isNew: false }, { key: 'b', depth: 0, isNew: false }] })
})
test('a proposal that does anything else keeps the plain list, so nothing it does is hidden', () => {
  expect(takesIn([add(X), move('a', X), { op: 'delete', key: 'b' }])).toBe(null)
  expect(takesIn([move('a', X), move('b', 'other')])).toBe(null)
  expect(takesIn([add(X), { op: 'edit', key: 'a', fields: { and: X, status: 'verified' } }])).toBe(null)
  expect(takesIn([move('a', X), add('c', 'elsewhere')])).toBe(null)
  expect(takesIn([add(X), add('c', X)])).toBe(null)
})
