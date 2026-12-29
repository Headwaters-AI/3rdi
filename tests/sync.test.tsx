import { test, expect } from 'claude-code/testing'
import { APP0, AT_BOTTOM, CONNECTOR_READS, FIRST_SYNC, afterPulls, background, draw, feedDone, isDue, openFaceAt, poll, syncNow } from '../hooks/app'

const flat = (rows: any[]): string => rows.map(r => r.map((x: any) => x.block ? flat(x.block.rows) : x.input ? x.input.value : x.t).join('')).join('\n')
const spans = (rows: any[]): any[] => rows.flatMap(r => r.flatMap((x: any) => x.block ? spans(x.block.rows) : [x]))
const ada = { alias: 'me', name: 'Ada', state: 'fs_s', attributes: { age: '34', gender: 'woman' } }
const row = (feed: string, o: any = {}) => ({ feed, title: feed.replace(/^\w/, c => c.toUpperCase()), blurb: '', problem: null, status: 'connected', phase: 0, pct: 0, note: '', modes: ['read'], due: true, ...o })
const faces = (sid: string) => [{ alias: 'me', name: 'Ada', specialty: '', stateId: sid, shared: [], goals: [] }, { alias: 'ben', name: 'Ben', specialty: '', stateId: `${sid}_ben`, shared: [], goals: [] }]
const DROP = 'the pull stopped: HTTP 0: Could not reach https://api.headwaters.ai (UND_ERR_SOCKET) for /v1/x.'
function world(sid: string, a: any, o: any = {}) {
  const w: any = { held: { app: { ...APP0, stage: 3, page: 'home', stateId: sid, faces: faces(sid), feedsLoaded: true, about: { name: 'Ada', age: '34', gender: 'woman' }, free: false, ...a }, me: 'ada' }, n: 1,
    kept: o.kept ?? {}, calls: [] as string[], stdin: [] as string[], limits: [] as number[], asked: [] as any[], spawned: [] as any[], agents: o.agents ?? [], stopped: [] as string[] }
  const $: any = {
    state: { get: async (r: any) => ({ value: w.held[r.key], version: w.n }), set: async (r: any, v: any, x: any) => { if (x?.ifVersion !== undefined && x.ifVersion !== w.n) return { isSet: false }; w.held[r.key] = v; w.n++; return { isSet: true } } },
    ui: { invalidate: () => undefined, toast: () => undefined, scroll: async () => undefined, open: async () => ({ isPlaced: true }), focus: async () => ({}), status: () => undefined, panes: async () => [], copy: async () => ({ isCopied: true }) },
    store: { get: async (k: string, x?: any) => x?.isVersioned ? { value: w.kept[k], version: 1 } : w.kept[k], set: async (k: string, v: any) => { w.kept[k] = JSON.parse(JSON.stringify(v)); return { isSet: true } }, delete: async (k: string) => { delete w.kept[k] } },
    clock: { sleep: async () => undefined }, session: { id: async () => o.session ?? 'S1' },
    tool: { list: async () => [], call: async (x: any) => { w.stopped.push(x.task_id); return { result: {} } } },
    agent: { list: async () => w.agents, spawn: async (x: any) => { w.spawned.push(x); const id = `ag_${sid}_${w.spawned.length}`; w.agents.push({ id, status: 'running', description: x.description }); return { agentId: id } } },
    model: { complete: async (x: any) => { w.asked.push(x); return o.model ? o.model(x, w) : sorts(x) } },
    process: { run: async (x: any, init: any) => {
      const v: string[] = Array.isArray(x) ? x : x.argv
      const out = (stdout: string, exitCode = 0) => ({ exitCode, stdout, stderr: '' })
      if (v[0] === 'sh') return out(/installed_plugins/.test(v[2] ?? '') ? JSON.stringify({ plugins: { 'headwaters-ai@x': [{ installPath: '/s', version: '9.9.9' }] } }) + '\n---\n' : '/bin/hwai')
      if (v[0] === 'test') return out('')
      if (!v[0]!.endsWith('hwai')) return out('')
      const args = v.slice(1, -1); w.calls.push(args.join(' '))
      if (init?.stdin !== undefined && args[0] === 'feed:pull') w.stdin.push(init.stdin)
      if (args.includes('--plan')) w.limits.push(init.timeoutMs)
      const r = await o.hw?.(args, w)
      if (r === 'TIMEOUT') throw new Error('timed out')
      if (typeof r === 'string') return { exitCode: 2, stdout: '', stderr: `Error: ${r}` }
      const d: Record<string, unknown> = { 'account:balance': { is_active: true }, 'face:get': ada, 'feed:list': { feeds: (w.held.app.feeds ?? []).map((f: any) => ({ feed: f.feed, title: f.title, problem: null })) }, 'feed:status': { feeds: [] }, 'state:get': { data: [] } }
      return out(JSON.stringify(r ?? d[args[0]!] ?? {}))
    } },
  }
  return { w, $, a: () => w.held.app, feed: (f: string) => w.held.app.feeds.find((x: any) => x.feed === f) }
}
const c = { focus: () => undefined, logout: async () => undefined } as any
const see = async ($: any) => (AT_BOTTOM.id = null, await draw($, c, 108, 'ada', 0, 48))
const settle = async (n = 300) => { for (let i = 0; i < n; i++) await Promise.resolve() }
// a plan of B batches of one conversation each, and a model that sorts them
const plan = (B: number) => ({ plan: 'p1', conversations: B, system: { route: 'R', separate: 'S', extract: 'E' }, batches: Array.from({ length: B }, (_, i) => ({ route: `### k${i} | x`, separate: [{ key: `k${i}`, text: 't' }], extract: [{ key: `k${i}`, text: 't' }] })) })
const sorts = (x: any) => ({ isAnswered: true, text: JSON.stringify(x.system === 'R' ? { routes: [{ key: 'C1', state: true, style: true }] } : x.system === 'E' ? { evidence: [{ kind: 'promise' }] } : {}) })
const done = (n: number) => ({ feeds: [{ ok: true, summary: `Read ${n} items`, counts: { evidence: n } }] })
const connected = (feed: string) => (a: string[]) => a[0] === 'feed:status' ? { feeds: [{ feed, last_pull: '2026-01-01T00:00:00Z', every_seconds: 3600 }] } : undefined
const uploads = (w: any) => w.calls.filter((x: string) => x.includes('--apply'))
const pulls = (B: number, apply: (w: any) => unknown = () => done(B)) => (a: string[], w: any) => a[0] === 'feed:pull' ? a.includes('--plan') ? plan(B) : apply(w) : undefined

test('a face opened while a sync sorts changes nothing: the upload is for ~me, and ~me\'s feed is not shown on the face', async () => {
  let opened = false
  const x = world('fs_open', { feeds: [row('mail')] }, { hw: (a: string[], w: any) => connected('mail')(a) ?? pulls(2)(a, w), model: async (m: any) => { if (!opened) { opened = true; await openFaceAt(x.$, c, 'ben'); await settle() } return sorts(m) } })
  await syncNow(x.$, c, 'mail'); await settle()
  expect(x.w.calls.filter((y: string) => y.startsWith('feed:pull')).every((y: string) => y.includes('--face me'))).toBe(true)
  expect([uploads(x.w).length, x.a().openFace, x.a().feeds.some((f: any) => f.status === 'running' || /Read 2/.test(f.note))]).toEqual([1, 'ben', false])
  expect(Object.keys(x.w.kept).some(k => k.startsWith('feed-checked:fs_open_ben'))).toBe(false)
  expect(x.w.kept['feed-checked:fs_open']?.mail > 0).toBe(true)
  await openFaceAt(x.$, c, null); await settle()
  expect(x.feed('mail').status).toBe('done')
})
test('with another face left open, the background check still syncs ~me and writes ~me\'s goals', async () => {
  const hw = (a: string[], w: any) => a[0] === 'feed:status' ? { feeds: a.includes('me') ? [{ feed: 'post', last_pull: '2026-01-01T00:00:00Z', every_seconds: 300 }] : [] }
    : a[0] === 'feed:list' ? { feeds: [{ feed: 'post', title: 'Post', problem: null }] } : pulls(1)(a, w)
  const x = world('fs_away', { openFace: 'ben', stateId: 'fs_away_ben', feeds: [] }, { hw })
  await background(x.$, c, false); await settle(2000)
  expect(uploads(x.w).map((y: string) => y.includes('--face me'))).toEqual([true])
  expect(x.w.spawned.map((s: any) => s.description)).toEqual(['Map ~me goals from feeds'])
  expect(x.w.spawned[0].prompt.includes('The state is fs_away ')).toBe(true)
  expect(x.a().feeds).toEqual([])
})
test('a model call refused for the moment is asked again, and nothing sorted is thrown away', async () => {
  let n = 0
  const x = world('fs_429', { feeds: [row('busy')] }, { hw: pulls(10), model: (m: any) => ++n === 17 || n === 18 ? { isAnswered: false, reason: 'api-error', status: n === 17 ? 429 : null, error: 'rate_limit' } : sorts(m) })
  await syncNow(x.$, c, 'busy'); await settle()
  expect([x.feed('busy').status, uploads(x.w).length, x.w.asked.length]).toEqual(['done', 1, 32])
})
test('a model call that never gets an answer is bounded, and the feed says so', async () => {
  const x = world('fs_hang', { feeds: [row('slow')] }, { hw: pulls(1), model: () => ({ isAnswered: false, reason: 'aborted' }) })
  await syncNow(x.$, c, 'slow')
  expect(x.w.asked.every((q: any) => q.timeoutMs >= 120_000)).toBe(true)
  expect([x.feed('slow').status, /did not answer in time/.test(x.feed('slow').note), x.w.asked.length]).toEqual(['error', true, 4])
})
test('a connection dropped at the upload sends the same answers again, without sorting twice', async () => {
  let n = 0
  const x = world('fs_drop', { feeds: [row('notes')] }, { hw: pulls(3, () => ++n === 1 ? DROP : done(3)) })
  await syncNow(x.$, c, 'notes')
  expect([x.feed('notes').status, isDue(x.feed('notes'), Date.now() + 11_000)]).toEqual(['error', true])
  const asked = x.w.asked.length
  await syncNow(x.$, c, 'notes')
  expect([x.feed('notes').status, x.w.asked.length, x.w.calls.filter((y: string) => y.includes('--plan')).length]).toEqual(['done', asked, 1])
  expect(x.w.stdin[1]).toBe(x.w.stdin[0])
})
test('a server that gave way for a moment is tried again soon', async () => {
  const x = world('fs_502', { feeds: [row('gate')] }, { hw: (a: string[]) => a[0] === 'feed:pull' ? 'HTTP 502: Bad Gateway' : undefined })
  await syncNow(x.$, c, 'gate')
  expect([/Trying again in a moment/.test(x.feed('gate').note), isDue(x.feed('gate'), Date.now() + 11_000)]).toEqual([true, true])
})
test('a read that runs out of time is said as that, not as a missing hwai, and it gets the longest time there is', async () => {
  const x = world('fs_late', { feeds: [row('years')] }, { hw: (a: string[]) => a[0] === 'feed:pull' ? 'TIMEOUT' : undefined })
  await syncNow(x.$, c, 'years')
  expect([/took longer than 10 minutes/.test(x.feed('years').note), /Install/.test(x.feed('years').note), x.w.limits]).toEqual([true, false, [600_000]])
})
test('a feed that is not connected is told so in its own name, not Google\'s', async () => {
  const x = world('fs_sig', { feeds: [row('signal')] }, { hw: (a: string[]) => a[0] === 'feed:pull' ? 'Signal is not connected. Run hwai feed:connect signal first.' : undefined })
  await syncNow(x.$, c, 'signal')
  expect(x.feed('signal').note).toBe('Signal is not connected. Connect it again to keep reading.')
})
test('a first read that finds nothing says what was read', async () => {
  const x = world('fs_none', { feeds: [row('gmail')] }, { hw: pulls(0) })
  await syncNow(x.$, c, 'gmail'); await settle()
  expect([x.feed('gmail').note, x.feed('gmail').summary]).toEqual(Array(2).fill('Read your Gmail: nothing in the last 30 days bears on your plans.'))
  expect(x.w.spawned.length).toBe(0)
})
test('a feed another session is reading is not planned or sorted here', async () => {
  const x = world('fs_two', { feeds: [row('shared')] }, { hw: pulls(2), kept: { 'pull:fs_two:shared': { by: 'S0', until: Date.now() + 60_000 } } })
  await syncNow(x.$, c, 'shared')
  expect([x.w.calls.filter((y: string) => y.startsWith('feed:pull')), x.w.asked.length, x.feed('shared').status]).toEqual([[], 0, 'connected'])
  const own = world('fs_one', { feeds: [row('mine')] }, { hw: pulls(1) })
  await syncNow(own.$, c, 'mine'); await settle()
  expect([uploads(own.w).length, own.w.kept['pull:fs_one:mine']]).toEqual([1, undefined])
})

const writing = (sid: string, o: any = {}, since = Date.now()) => ({ feeds: [row('mail', { status: 'done', found: 9, due: false, at: Date.now() + 3600_000 })], mapping: true, mappingId: `w_${sid}`, mapBase: { goals: 0, asks: 0 },
  mapFor: { face: 'me', sid, since, feeds: [['mail', 9]] }, ...o })
test('while the first goals are written the line only says syncing feed, and past a sensible time asks whether to go on', async () => {
  const x = world('fs_slow', writing('fs_slow', {}, Date.now() - 3 * 60_000), { agents: [{ id: 'w_fs_slow', status: 'running', description: 'Map' }] })
  FIRST_SYNC.on = true
  let t = flat(await see(x.$))
  expect([t.includes('syncing feed'), t.includes('3 min'), t.includes('KEEP WAITING')]).toEqual([true, false, false])
  await x.$.state.set({ key: 'app' }, { ...x.a(), mapFor: { ...x.a().mapFor, since: Date.now() - 25 * 60_000 } })
  const rows = await see(x.$); t = flat(rows)
  expect(['25 min', 'KEEP WAITING', 'WATCH', 'STOP'].every(s => t.includes(s))).toBe(true)
  await poll(x.$, c); await settle()
  expect([x.a().mapping, x.w.stopped]).toEqual([true, []])          // nothing is stopped by itself
  await spans(rows).find(s => s.k === 'goals-wait').on()
  expect(flat(await see(x.$)).includes('KEEP WAITING')).toBe(false)
  await x.$.state.set({ key: 'app' }, { ...x.a(), faces: faces('fs_slow'), mapFor: { ...x.a().mapFor, ask: 0 } })
  await spans(await see(x.$)).find(s => s.k === 'goals-stop').on()
  expect([x.w.stopped, x.a().mapping, /Sync to try again/.test(x.feed('mail').note)]).toEqual([['w_fs_slow'], false, true])
  FIRST_SYNC.on = false
})
test('the goal agent\'s hold is renewed while it works, so no other session starts a second one', async () => {
  const x = world('fs_hold', writing('fs_hold'), { agents: [{ id: 'w_fs_hold', status: 'running', description: 'Map' }], kept: { 'mapper:fs_hold': { by: 'S1', until: Date.now() + 1000 } } })
  await poll(x.$, c); await settle()
  expect(x.w.kept['mapper:fs_hold'].until > Date.now() + 20 * 60_000).toBe(true)
})
test('a goal agent that failed is said as failed, and the next sync writes the goals although it brings nothing new', async () => {
  for (const status of ['failed', 'killed']) {
    const sid = `fs_${status}`
    const x = world(sid, writing(sid), { hw: (a: string[], w: any) => connected('mail')(a) ?? pulls(0)(a, w), agents: [{ id: `w_${sid}`, status, description: 'Map' }] })
    await poll(x.$, c); await settle()
    const f = x.feed('mail')
    expect([x.a().mapping, f.failed, f.status, f.note]).toEqual([false, true, 'done', 'Your agent stopped before it wrote your goals. Sync to try again.'])
    expect(flat(await see(x.$)).includes('could not be read')).toBe(false)
    await syncNow(x.$, c, 'mail'); await settle(1000)
    expect(x.w.spawned.length).toBe(1)
  }
})
test('one feed reading far too long does not hold back the goals of the others', async () => {
  const x = world('fs_stuck', { feeds: [row('hung', { status: 'running', since: Date.now() - 31 * 60_000 }), row('fine', { status: 'running', since: Date.now(), found: 5 })] })
  await feedDone(x.$, 'fine'); await afterPulls(x.$, c); await settle()
  expect(x.w.spawned.length).toBe(1)
})
test('a first sync\'s goal agent is told not to search; a later one is not', async () => {
  const SAY = 'Write them from this evidence alone: search no feed, connector or web for more, the person is waiting.'
  const goal = { type: 'premise', number: '1', key: 'the garden feeds us', role: 'goal', parent: null, children: [], status: 'stated', truth: 'open', op: 'and', await: null, tasked_to: null }
  for (const [sid, items, told] of [['fs_first', [], true], ['fs_later', [goal], false]] as const) {
    const x = world(sid, { feeds: [row('mail', { status: 'running', found: 3 })] }, { hw: (a: string[]) => a[0] === 'state:get' ? { data: items } : undefined })
    await feedDone(x.$, 'mail'); await afterPulls(x.$, c); await settle()
    expect(x.w.spawned.map((s: any) => s.prompt.includes(SAY))).toEqual([told])
  }
})

const cal = 'connector:cal', READ_BY_AGENT = 'This feed is read by your agent, through its connector.'
const connector = (sid: string, status: () => unknown) => world(sid, { page: 'feeds', feeds: [row(cal, { title: 'Cal' })] }, {
  hw: (a: string[]) => a[0] === 'feed:pull' ? READ_BY_AGENT : a[0] === 'feed:status' ? status() : a[0] === 'feed:list' ? { feeds: [] } : undefined })
test('a connector an agent is reading is left to it, also after a reload', async () => {
  const x = connector('fs_cal', () => ({ feeds: [{ feed: cal, title: 'Cal', last_pull: null }] }))
  await syncNow(x.$, c, cal); await settle()
  const planned = () => x.w.calls.filter((y: string) => y.includes('--plan')).length
  for (let i = 0; i < 4; i++) { await poll(x.$, c); await settle() }
  expect([planned(), x.w.spawned.length, /Your agent is reading Cal/.test(x.feed(cal).note)]).toEqual([1, 1, true])
  CONNECTOR_READS.clear()                                           // what a reload forgets
  await poll(x.$, c); await settle()
  expect([planned(), x.w.spawned.length, CONNECTOR_READS.has(cal)]).toEqual([1, 1, true])
  x.w.agents.length = 0; CONNECTOR_READS.clear()
})
test('a connector reader that failed, was killed or recorded nothing is a failed read; a read with nothing new starts no goal writer', async () => {
  for (const [end, recorded, found, ok] of [['failed', false, 12, false], ['killed', false, 12, false], ['completed', false, 12, false], ['completed', true, 0, true]] as const) {
    let last = '2026-01-01T00:00:00Z', evidence = 12
    const x = connector(`fs_${end}_${recorded}`, () => ({ feeds: [{ feed: cal, title: 'Cal', last_pull: last, counts: { evidence } }] }))
    await syncNow(x.$, c, cal); await settle()
    if (recorded) { last = '2026-01-02T00:00:00Z'; evidence = found }
    x.w.agents[0].status = end
    await poll(x.$, c); await settle(1000)
    expect([end, !!x.feed(cal).failed, x.w.spawned.length]).toEqual([end, !ok, 1])
    CONNECTOR_READS.clear()
  }
})
test('a feed with more than one answer can carry is read in parts, each sent before the next, until one comes back short', async () => {
  let sent = 0
  const x = world('fs_big', { feeds: [row('big')] }, { hw: (a: string[]) => {
    if (a[0] !== 'feed:pull') return undefined
    if (!a.includes('--plan')) { sent++; return done(1) }
    const n = Number(a[a.indexOf('--limit') + 1])
    if (!a.includes('--limit') || n > 1000) return 'The answer was too large to read (over 4 MB).'
    return { ...plan(1), plan: `p${sent}`, items: sent < 2 ? n : 7 }
  } })
  await syncNow(x.$, c, 'big'); await settle(1500)
  expect(x.w.calls.filter((y: string) => y.includes('--plan')).map((y: string) => /--limit (\d+)/.exec(y)?.[1] ?? 'all')).toEqual(['all', '4000', '1000', '1000', '1000'])
  expect([uploads(x.w).length, x.feed('big').status]).toEqual([3, 'done'])
})
test('a feed in parts that gets no further stops, and does not read the same part for ever', async () => {
  const x = world('fs_stuck', { feeds: [row('stuck')] }, { hw: (a: string[]) => a[0] !== 'feed:pull' ? undefined : !a.includes('--plan') ? done(1) : a.includes('--limit') ? { ...plan(1), items: 4000 } : 'The answer was too large to read (over 4 MB).' })
  await syncNow(x.$, c, 'stuck'); await settle(1500)
  expect(uploads(x.w).length).toBe(2)
})
test('a feed switched off elsewhere says so when SYNC is pressed, and nothing is sent', async () => {
  const x = world('fs_off', { feeds: [row('cal')] }, { hw: (a: string[]) => a[0] === 'feed:status' ? { feeds: [{ feed: 'cal', last_pull: '2026-01-01T00:00:00Z', disabled: true }] } : a[0] === 'feed:pull' ? { feed: 'cal', ok: true, skipped: 'disabled' } : undefined })
  await syncNow(x.$, c, 'cal'); await settle()
  expect([x.feed('cal').status, !!x.feed('cal').failed, uploads(x.w).length]).toEqual(['disabled', false, 0])
})
