import { expect, test } from 'claude-code/testing'
import { becauseOf, hopper, needsPlan } from '../hooks/hopper'
import type { Change, GoalInfo } from '../types'

const goal = (key: string, f: Partial<GoalInfo> = {}) => ({ key, state: 's', proposed: false, waits: [], ...f }) as unknown as GoalInfo
const change = (id: string, f: Partial<Change> = {}) => ({ id, state: 's', kind: 'changed_step', what: id, goal: 'bakery', applies: true, says: [], refs: [], ...f }) as unknown as Change
const step = (key: string) => ({ key, do: `do ${key}`, frees: 'x' })
const ids = (h: Parameters<typeof hopper>[0]) => hopper(h).map(e => e.id)
const base = { goals: [goal('bakery', { waits: [{ what: 'oven', on: '1', kind: 'you' }] }), goal('choir'), goal('rest', { proposed: true })],
  changes: [change('a'), change('b', { goal: 'choir' }), change('t', { goal: 'choir', task: { key: 'hall', prompt: null } })], steps: [step('oven')], picks: [] }

test('the agent ranks, what it left out follows, and what is gone is skipped', () => {
  expect(ids({ ...base, picks: [{ proposal: 't' }, { key: 'oven' }, { proposal: 'gone' }, { goal: 'rest' }] })).toEqual(['prp:t', 'step:oven', 'goal:rest', 'prp:a', 'prp:b'])
  expect(ids({ ...base, changes: [change('a', { applies: false })] })).toEqual(['goal:rest', 'step:oven'])
})

test('what the person has open is never swapped', () => {
  expect(ids({ ...base, picks: [{ proposal: 't' }], open: 'prp:b' })[0]).toBe('prp:b')
  expect(ids({ ...base, picks: [{ proposal: 't' }], open: 'prp:gone' })[0]).toBe('prp:t')
})

test('what needs a plan: never for an account that paid, else by the working goal', () => {
  expect(hopper(base).some(e => e.paid)).toBe(false)
  expect(needsPlan('TASK', 'choir', null)).toBe(false)
  expect(needsPlan('TASK', 'choir', 'bakery')).toBe(true)
  expect(needsPlan('TASK', 'bakery', 'bakery')).toBe(false)
  expect(needsPlan('CREATE GOAL', null, 'bakery')).toBe(false)
  expect(needsPlan('CONNECT FEED', 'choir', 'bakery')).toBe(false)
  expect(needsPlan('CREATE FACE', 'bakery', null)).toBe(true)
  expect(needsPlan('DEFINE PURPOSE', null, null)).toBe(true)
})

test('free first until a task is done, then free and paid in turn', () => {
  const h = { ...base, working: 'bakery', picks: [{ proposal: 'b' }, { proposal: 't' }] }
  expect(ids(h)).toEqual(['goal:rest', 'prp:a', 'step:oven', 'prp:b', 'prp:t'])
  expect(ids({ ...h, begun: true })).toEqual(['goal:rest', 'prp:b', 'prp:a', 'prp:t', 'step:oven'])
})

test('each kind has its own name', () => {
  const of = (f: Partial<Change>) => hopper({ goals: [], steps: [], picks: [], changes: [change('x', f)] })[0]!
  expect(of({ kind: 'create_face', offer: 'A pastry chef' })).toMatchObject({ eyebrow: 'CREATE FACE', line: 'A pastry chef' })
  expect(of({ kind: 'new_goal', purpose: true }).eyebrow).toBe('DEFINE PURPOSE')
  expect(of({ kind: 'restructure', broad: { into: 'Elm Street', isNew: true, about: null, parts: [] } })).toMatchObject({ eyebrow: 'EXPAND GOAL', line: 'Elm Street' })
  expect(of({}).eyebrow).toBe('UPDATE GOAL')
  const says = (key: string, ...ws: string[]) => [{ key, changes: ws.map(what => ({ what, text: what })) }]
  expect(of({ goal: 'g', says: says('a step', 'done', 'unblock', 'detail') }).eyebrow).toBe('COMPLETE STEP')
  expect(of({ goal: 'g', says: says('g', 'done') }).eyebrow).toBe('COMPLETE GOAL')
  // done with something else is more than that
  expect([says('a step', 'done', 'reword'), says('a step', 'detail'), [...says('a', 'done'), ...says('b', 'add')]].map(x => of({ goal: 'g', says: x }).eyebrow)).toEqual(['UPDATE GOAL', 'UPDATE GOAL', 'UPDATE GOAL'])
})

test('why a step is done reads after "because"', () => {
  expect(becauseOf('accepted on 21 May: the school took the deposit and sent the final documents')).toBe('the school took the deposit and sent the final documents')
  expect(becauseOf('held: Ada had a call with the choir on 26 May.')).toBe('Ada had a call with the choir on 26 May')
  expect(becauseOf('Your bank shows the transfer. It was sent in May.')).toBe('your bank shows the transfer')
  expect(becauseOf('yes', 'Because Dr. Lin wrote that the knee is fine')).toBe('Dr. Lin wrote that the knee is fine')
  expect([becauseOf(undefined), becauseOf('yes', '')]).toEqual([null, null])
})
