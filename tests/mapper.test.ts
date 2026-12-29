import { test, expect } from 'claude-code/testing'
import { APP0, CONNECTOR_READS, FIRST_SYNC, poll } from '../hooks/app'

const wait = (ms: number) => new Promise<void>(r => { (globalThis as any).setTimeout(r, ms) })
// a session with one feed whose connector agent has just ended; the reads of the state take `slow` ms, in turn
let STATE = 0
const session = (slow: number[]) => {
  let reads = 0; const sid = `fs_m${++STATE}`
  const w: any = { version: 1, spawned: [], store: new Map(), agents: [], a: { ...APP0, page: 'account', stage: 4, stateId: sid, user: 'ada', feedsLoaded: true,
    feeds: [{ feed: 'connector:mail', title: 'Mail', blurb: '', problem: null, status: 'running', phase: 1, pct: 0, note: '', found: 2, at: null }] } }
  const out = (o: any) => ({ exitCode: 0, stdout: typeof o === 'string' ? o : JSON.stringify(o), stderr: '' })
  const $: any = {
    state: { get: async () => ({ value: w.a, version: w.version }), set: async (_: any, v: any, o: any) => { if (o?.ifVersion !== undefined && o.ifVersion !== w.version) return { isSet: false }; w.a = v; w.version++; return { isSet: true } } },
    store: { get: async (k: string, o: any) => o?.isVersioned ? { value: w.store.get(k), version: 0 } : w.store.get(k), set: async (k: string, v: any) => { w.store.set(k, v); return { isSet: true } }, delete: async (k: string) => { w.store.delete(k) } },
    clock: { sleep: wait }, ui: { invalidate: () => undefined, status: () => undefined, toast: () => undefined },
    agent: { list: async () => w.agents, spawn: async (x: any) => { const id = `ag_${w.spawned.length + 1}`; w.spawned.push(x.description); w.agents.push({ id, status: 'running', description: x.description }); return { agentId: id } } },
    process: { run: async (argv: string[]) => {
      const c = argv.join(' ')
      if (c.includes('state:get')) { await wait(slow[reads++ % slow.length]!); return out({ object: 'list', data: [{ type: 'premise', number: '1', key: 'all feeds up to date', role: 'goal', parent: null, children: [], status: 'unresolved', truth: 'open', op: 'and', await: null, tasked_to: null }] }) }
      if (c.includes('feed:status')) return out({ feeds: [{ feed: 'connector:mail', status: 'idle', counts: { evidence: 2 } }] })
      if (c.includes('installed_plugins')) return out(JSON.stringify({ plugins: { 'headwaters-ai@x': [{ installPath: '/s', version: '9.9.9' }] } }) + '\n---\n')
      return out(c.includes('command -v') ? '/bin/hwai' : {})
    } },
  }
  return { w, $ }
}
test('a connector that ends starts one goal agent, however long the state takes to read', async () => {
  for (const slow of [[0], [40], [0, 120], [120, 0], [0, 0, 120], [0, 120, 120, 0]]) {
    const { w, $ } = session(slow)
    CONNECTOR_READS.set('connector:mail', 'ag_reader')
    for (let i = 0; i < 4; i++) { await poll($, {} as any); await wait(20) }
    await wait(200)
    expect([slow, w.spawned.length]).toEqual([slow, 1])
    expect(w.a.mapping && w.a.mappingId).toBe('ag_1')
    w.agents[0].status = 'completed'
    for (let i = 0; i < 2; i++) { await poll($, {} as any); await wait(150) }
    expect([w.spawned.length, w.a.mapping]).toEqual([1, false])
  }
})
test('the first sync has no moment that looks idle between its reader and its goals, and ends with them', async () => {
  const { w, $ } = session([0, 60]), idle: string[] = [], set = $.state.set
  $.state.set = async (k: any, v: any, o: any) => { const r = await set(k, v, o); if (!FIRST_SYNC.on && !v.mapping && !v.feeds.some((f: any) => f.status === 'running')) idle.push(v.feeds[0].status); return r }
  FIRST_SYNC.on = true
  CONNECTOR_READS.set('connector:mail', 'ag_reader')
  for (let i = 0; i < 3; i++) { await poll($, {} as any); await wait(20) }
  await wait(200)
  expect([w.spawned.length, idle, FIRST_SYNC.on]).toEqual([1, [], true])
  w.agents[0].status = 'completed'
  for (let i = 0; i < 2; i++) { await poll($, {} as any); await wait(100) }
  expect([w.a.mapping, FIRST_SYNC.on]).toEqual([false, false])
})
test('two checks at once start one goal agent', async () => {
  const { w, $ } = session([0, 60])
  CONNECTOR_READS.set('connector:mail', 'ag_reader')
  await Promise.all([poll($, {} as any), poll($, {} as any)]); await wait(400)
  expect(w.spawned.length).toBe(1)
})
