import { test, expect } from 'claude-code/testing'
import { keysIn } from '../hooks/app'
import { grownMap, exampleLine, homeNote, type Now } from '../hooks/start'
import type { Entry } from '../hooks/hopper'

const words = (rows: readonly (readonly { t?: string }[])[]) => rows.map(r => r.map(x => x.t ?? '').join(''))
test('every button and field of a page is known by its key, in boxes too', () => {
  const f = { t: '', input: { key: 'a.1', w: 4, value: '' } } as any, b = { t: ' OK ', k: 'ok' } as any
  expect([...keysIn([[b], [{ t: '', block: { w: 9, rows: [[f]] } } as any], [{ t: 'x' }]])].sort()).toEqual(['a.1', 'ok'])
})
test('the first screen: a grown map fills its room, and its line keeps ... when the feeds do not fit', () => {
  for (const [w, h] of [[60, 24], [90, 36], [140, 50]] as const) {
    const m = words(grownMap(w, h, 0))
    expect(m.length).toBe(h)
    expect(m.every(l => [...l].length <= w)).toBe(true)
    expect(m.join('').trim().length > 40).toBe(true)
  }
  // ↺ plays the opening again, and stands after the feeds that fit
  // ABOUT stands left of the time, and as many feeds as fit: five in a pane of 83 columns
  const line83 = words(exampleLine([{ t: ' ⏵ ABOUT ' }] as any, 83))[0]!
  expect([line83.indexOf('ABOUT') < line83.indexOf('in 4m'), ['GMAIL', 'GITHUB', 'SLACK', 'NOTES', 'FIGMA'].every(f => line83.includes(` ${f} `)), line83.includes('ISSUES')]).toEqual([true, true, false])
  for (const w of [70, 110, 160]) { const l = words(exampleLine([{ t: ' ⏵ ABOUT ' }] as any, w))[0]!; expect([l.includes(' ... '), l.indexOf(' ↺ ') > l.indexOf(' GMAIL '), [...l].length <= w]).toEqual([false, true, true]) }
})
test("Home's one line follows what happened, and is quiet once the map has grown", () => {
  const n: Now = { live: 0, found: 0, rejected: 0, failed: null, reading: null, from: 'Gmail', work: 0, mapping: false, looking: true, begun: false, compiling: false, working: null }
  const e = (eyebrow: string, change?: object) => ({ id: 'x', eyebrow, line: '', ...(change ? { change } : {}) }) as unknown as Entry
  expect(homeNote({ ...n, reading: 'Gmail' })).toMatch(/mapping your goals/)
  expect(homeNote({ ...n, e: e('CREATE GOAL'), found: 1 })).toBe('I found one goal in Gmail. Edit to align it or ✕ to dismiss.')
  expect(homeNote({ ...n, e: e('CREATE GOAL'), found: 3 })).toBe('I found three goals in Gmail. Edit to align them or ✕ to dismiss.')
  expect(homeNote({ ...n, e: e('CREATE GOAL'), found: 3, live: 1, left: 2 })).toBe('Address the remaining goals to advance to the next step.')
  expect(homeNote({ ...n, e: e('CREATE GOAL'), found: 3, live: 2, left: 1 })).toBe('Address the remaining goal to advance to the next step.')
  for (const live of [0, 1]) expect(homeNote({ ...n, e: e('CREATE GOAL'), found: 3, live, left: 2, mapping: true })).toBe('Mapping your goal as a set of tasks.')
  expect(homeNote({ ...n, failed: 'Gmail' })).toBe('Gmail could not be read this time. Press it above to see why and try again.')
  expect(homeNote({ ...n, rejected: 3 })).toBe('None of the three were right. Start with one of your own.')
  expect(homeNote({ ...n, live: 3, e: e('TASK') })).toBe('Your agent identified a task it can do for you.')
  expect(homeNote({ ...n, live: 3, working: 'g', e: e('TASK') })).toBe('Your agent identified a task it can do for you.')
  expect(homeNote({ ...n, live: 3, mapping: true })).toBe('Mapping your goal as a set of tasks.')
  expect(homeNote({ ...n, live: 3 })).toBe('An agent is identifying what it can do for you.')
  expect(homeNote({ ...n, live: 3, looking: false })).toBe(null)
  expect(homeNote({ ...n, live: 9, working: undefined, e: e('TASK'), begun: true })).toBe(null)
  // before AWAKEN ~ME, a finished task is only said when one was finished
  expect(homeNote({ ...n, live: 1, begun: true, finished: true, e: e('AWAKEN ~ME') })).toContain('made its move')
  expect(homeNote({ ...n, live: 1, begun: true, e: e('AWAKEN ~ME') })).toBe('Next: an AI that chooses, decides and writes the way you do.')
})
