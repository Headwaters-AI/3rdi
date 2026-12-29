import { test, expect } from 'claude-code/testing'
import { afterPulls, APP0, feedDone, loadFeeds, onTheClock } from '../hooks/app'

const HOUR = 3600, OLD = new Date(Date.now() - 9 * HOUR * 1000).toISOString()
const world = (kept: Record<string, unknown> = {}) => {
  const w: any = { a: { ...APP0, stage: 4, stateId: `fs_${Math.random()}` }, version: 1 }, ran: string[] = [], spawned: unknown[] = [], store: Record<string, any> = {}
  for (const [k, v] of Object.entries(kept)) store[`${k}:${w.a.stateId}`] = v
  const says = (a: string[]) => a[0] === 'feed:list' ? { feeds: ['notes', 'files'].map(f => ({ feed: f, title: f, problem: null })) }
    : a[0] === 'feed:status' ? { feeds: ['notes', 'files'].map(f => ({ feed: f, status: 'verified', last_pull: OLD, every_seconds: HOUR })) } : {}
  const $: any = { state: { get: async () => ({ value: w.a, version: w.version }), set: async (_: any, v: any) => { w.a = v; w.version++; return { isSet: true } } },
    store: { get: async (k: string, o?: any) => o?.isVersioned ? { value: store[k], version: 1 } : store[k], set: async (k: string, v: any) => { store[k] = JSON.parse(JSON.stringify(v)); return { isSet: true } }, delete: async (k: string) => { delete store[k] } }, ui: { invalidate: () => undefined, toast: () => {}, status: () => {}, panes: async () => [] }, clock: { sleep: async () => {} },
    agent: { list: async () => [], spawn: async (x: unknown) => { spawned.push(x); return { agentId: 'a1' } } }, fs: { read: async () => { throw new Error('no') } },
    process: { run: async (a: string[]) => { if (a[0] === 'sh') return { exitCode: 0, stdout: '/bin/hwai', stderr: '' }; ran.push(a.slice(1).join(' ')); return { exitCode: 0, stdout: JSON.stringify(says(a.slice(1))), stderr: '' } } } }
  return { w, $, ran, spawned, store, row: (f: string) => w.a.feeds.find((x: any) => x.feed === f) }
}
test('a feed read a moment ago says when it is next read, at once and after a reload, though the state has no word of that read', async () => {
  const x = world(); await loadFeeds(x.$, {} as any)
  expect([x.row('notes').due, x.row('files').due]).toEqual([true, true])
  const t = Date.now(); await feedDone(x.$, 'notes')
  const mark = onTheClock(t, HOUR)
  expect([x.row('notes').due, x.row('notes').at, x.row('files').due]).toEqual([false, mark, true])
  const kept = x.store[`feed-checked:${x.w.a.stateId}`]
  expect(kept.notes >= t).toBe(true)
  const y = world({ 'feed-checked': kept }); await loadFeeds(y.$, {} as any)      // another session, or this one after a reload
  expect([y.row('notes').due, y.row('notes').at, y.row('files').due]).toEqual([false, mark, true])
  const z = world(); await loadFeeds(z.$, {} as any)                              // another account knows nothing of it
  expect(z.row('notes').due).toBe(true)
})
test('no goal writer starts when the feeds just read brought nothing, whatever others brought before', async () => {
  const x = world(); await loadFeeds(x.$, {} as any)
  x.w.a = { ...x.w.a, feeds: x.w.a.feeds.map((f: any) => f.feed === 'notes' ? { ...f, found: 0 } : { ...f, found: undefined, hits: 7 }) }
  await feedDone(x.$, 'notes'); x.ran.length = 0; await afterPulls(x.$, {} as any)
  expect([x.w.a.mapping, x.ran, x.spawned]).toEqual([false, [], []])
  x.w.a = { ...x.w.a, feeds: x.w.a.feeds.map((f: any) => ({ ...f, found: 2 })) }
  await feedDone(x.$, 'notes'); await afterPulls(x.$, {} as any).catch(() => undefined)
  expect(x.ran.length > 0).toBe(true)
})
