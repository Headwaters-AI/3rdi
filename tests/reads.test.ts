import { test, expect } from 'claude-code/testing'
import { loadGoals, checkGoals, noGoals } from '../hooks/app'
import { hwai } from '../hooks/cli'

type Run = { exitCode: number; stdout: string; stderr: string; isStdoutTruncated?: boolean }
const goal = (key: string) => JSON.stringify({ data: [{ type: 'premise', key, number: '1', parent: null, role: 'goal', truth: 'open', status: 'open', op: null, await: null, tasked_to: null, children: [] }] })
const whole = (stdout: string): Run => ({ exitCode: 0, stdout, stderr: '' })
// a stand-in for $: the first process.run finds the CLI, every state:get is answered by `answer`
const api = (answer: () => Run | Promise<Run>) => {
  const seen = { reads: 0 }
  return { seen, $: { clock: { sleep: async () => {} }, process: { run: async (argv: string[]) => {
    if (!argv.includes('state:get')) return whole('/bin/hwai')
    seen.reads++
    return answer()
  } } } as never }
}
const c = {} as never

test('an answer cut at the 4 MB cap is a failed read, not an empty state', async () => {
  const { $, seen } = api(() => ({ ...whole(goal('g').slice(0, 40)), isStdoutTruncated: true }))
  const r = await hwai($, ['state:get'])
  expect(r.ok).toBe(false)
  expect(r.error).toContain('too large')
  expect(await loadGoals($, c, 'cut')).toBe(null)
  expect(seen.reads).toBe(2)
})

test('an answer that is not a list of items is a failed read', async () => {
  expect(await loadGoals(api(() => whole('')).$, c, 'blank')).toBe(null)
  expect(await loadGoals(api(() => whole('{"data":null}')).$, c, 'blank')).toBe(null)
})

test('an empty list says it is loading until the state has been read', async () => {
  expect(noGoals(['fresh'], 'No goals yet.')).toBe('Loading goals…')
  await loadGoals(api(() => whole('{"data":[]}')).$, c, 'fresh')
  expect(noGoals(['fresh'], 'No goals yet.')).toBe('No goals yet.')
  expect(noGoals([null], 'No goals yet.')).toBe('No goals yet.')
})

test('the 5-second check never starts a second read of a state while one runs', async () => {
  let done = (_: Run) => {}
  const { $, seen } = api(() => new Promise<Run>(r => { done = r }))
  const first = checkGoals($, c, 'slow')
  for (let i = 0; i < 20 && !seen.reads; i++) await Promise.resolve()
  expect(await checkGoals($, c, 'slow')).toBe(null)
  expect(seen.reads).toBe(1)
  done(whole(goal('g')))
  expect((await first)?.goals[0]?.key).toBe('g')
})

test('a slow old read does not put back goals a later read replaced', async () => {
  const ends: ((r: Run) => void)[] = []
  const { $ } = api(() => new Promise<Run>(r => { ends.push(r) }))
  const a = loadGoals($, c, 'race'), b = loadGoals($, c, 'race')
  for (let i = 0; i < 50 && ends.length < 2; i++) await Promise.resolve()
  ends[1]!(whole(goal('new'))); expect((await b)?.goals[0]?.key).toBe('new')
  ends[0]!(whole(goal('old'))); expect((await a)?.goals[0]?.key).toBe('new')
})
