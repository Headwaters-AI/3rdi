import { test, expect } from 'claude-code/testing'
import { LEARNED, lastNight, learnDue, learnNightly } from '../hooks/app'

const at = (d: number, h: number, m = 0) => new Date(2026, 2, d, h, m).getTime()
test('a night is due after 3am on this clock, once, and only at SOME or FULL', () => {
  expect(lastNight(at(5, 2, 59))).toBe(at(4, 3))
  expect(lastNight(at(5, 3))).toBe(at(5, 3))
  const read = (t: number) => new Date(t).toISOString()
  expect(learnDue('some', read(at(4, 3, 10)), at(5, 2, 50))).toBe(false)   // before 3am: last night was read
  expect(learnDue('some', read(at(4, 3, 10)), at(5, 9))).toBe(true)        // a laptop opened at 9 catches up
  expect(learnDue('full', undefined, at(5, 9))).toBe(true)
  expect(learnDue('some', 'nonsense', at(5, 9))).toBe(true)
  expect(learnDue('none', undefined, at(5, 9))).toBe(false)
})

// a stand-in engine: the CLI's answers, the store, and what was started
const world = (o: { trust?: string; value?: unknown; page?: boolean; store?: Map<string, any>; items?: boolean }) => {
  const store = o.store ?? new Map<string, any>(), spawned: any[] = []
  const out = (x: unknown) => ({ exitCode: 0, stdout: typeof x === 'string' ? x : JSON.stringify(x), stderr: '' })
  const $ = {
    clock: { sleep: async () => undefined }, env: { get: async () => undefined }, state: { get: async () => ({ value: undefined, version: 0 }), set: async () => ({}) },
    store: { get: async (k: string, p?: any) => p?.isVersioned ? { value: store.get(k)?.v, version: store.get(k)?.n ?? 0 } : store.get(k)?.v,
      set: async (k: string, v: any, p?: any) => { const n = store.get(k)?.n ?? 0; if (p && p.ifVersion !== n) return { isSet: false }; store.set(k, { v, n: n + 1 }); return { isSet: true } } },
    process: { run: async (a: string[]) => {
      if (a[0] === 'test') return { ...out(''), exitCode: a[2]!.includes('learn-each-night') && !o.page ? 1 : 0 }
      if (a.includes('face:get')) return out({ trust: o.trust ?? 'some', state: { id: 'fs_x' } })
      if (a.includes('state:get')) return o.items === false ? { exitCode: 1, stdout: '', stderr: 'no' } : out({ id: 'fs_x', items: { data: o.value === undefined ? [] : [{ type: 'premise', key: LEARNED, value: o.value }] }, data: o.value === undefined ? [] : [{ type: 'premise', key: LEARNED, value: o.value }] })
      return out('{}\n---\n/skills/headwaters-ai')
    } },
    agent: { spawn: async (x: any) => { spawned.push(x); return { agentId: 'a1' } } },
  }
  return { $: $ as any, spawned, store }
}
let day = 10                                   // each case on a later day: the hourly look is per process
const next = () => at(day++, 9)
test('it starts one agent for the night, and not a second on the same computer', async () => {
  const w = world({ page: true }), now = next()
  expect(await learnNightly(w.$, now)).toBe(true)
  expect(w.spawned.length).toBe(1)
  expect(w.spawned[0].prompt.includes('/skills/headwaters-ai/references/learn-each-night.md') && w.spawned[0].prompt.includes('fs_x')).toBe(true)
  expect(await learnNightly(w.$, now + 2 * 3600_000)).toBe(false)
  expect(w.spawned.length).toBe(1)
})
test('it does not start at NONE, without the page, when the state cannot be read, or when the night was read', async () => {
  for (const o of [{ trust: 'none', page: true }, { page: false }, { page: true, items: false }]) {
    const w = world(o)
    expect(await learnNightly(w.$, next())).toBe(false)
    expect(w.spawned.length + w.store.size).toBe(0)          // nothing claimed: tried again once it can run
  }
  const now = next(), w = world({ page: true, value: JSON.stringify({ through: new Date(now - 3600_000).toISOString() }) })
  expect(await learnNightly(w.$, now)).toBe(false)
  const later = next(), v = world({ page: true, value: { through: new Date(later - 30 * 3600_000).toISOString() } })
  expect(await learnNightly(v.$, later)).toBe(true)
})
