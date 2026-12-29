// What a sync brings always becomes goals, and what stops one is always told, and only once
import { test, expect } from 'claude-code/testing'
import { APP0, AT_BOTTOM, background, draw, feedDone, loadFeeds, poll, sendDraft, syncFailed, syncNow, wrap } from '../hooks/app'
import { connectorGuard } from '../hooks/register'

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

const told = (x: any) => { const sent: string[] = [], bells: string[] = []; x.$.prompt = { submit: async (q: any) => { sent.push(q.text) }, fill: async (q: any) => { sent.push(q.text); return { isFilled: true } }, read: async () => null }
  const run = x.$.process.run
  x.$.process.run = async (v: any, i: any) => { if (v[0] !== 'osascript') return run(v, i); bells.push(/notification "(.*?)" with/.exec(v[2])![1]!); return { exitCode: 0, stdout: '', stderr: '' } }
  return { sent, bells } }
const at = (sid: string) => ({ face: 'me', sid })

const gate = () => { let open!: () => void; const p = new Promise<void>(r => { open = r }); return { p, open } }
const pullsOf = (w: any, feed: string, what = '') => w.calls.filter((x: string) => x.startsWith(`feed:pull ${feed}`) && x.includes(what))

test('telling the agent waits for the chat to be idle; the feed does not', async () => {
  const x = world('fs_r1', { feeds: [row('r1mail')] }, { hw: (a: string[]) => a[0] === 'feed:pull' ? 'Mail could not be opened.' : undefined })
  const idle = gate(); let asked = 0
  x.$.prompt = { submit: async () => { asked++; await idle.p }, fill: async () => ({ isFilled: true }), read: async () => null }
  void syncNow(x.$, c, 'r1mail'); await settle(2000)
  expect([asked, x.feed('r1mail').status]).toEqual([1, 'error'])
  const before = pullsOf(x.w, 'r1mail').length
  // SYNC pressed again while their agent is still busy with something else
  await syncNow(x.$, c, 'r1mail'); await settle(2000)
  expect(pullsOf(x.w, 'r1mail').length).toBeGreaterThan(before)
  // and no lease is left behind, so another session can read it too
  expect(Object.keys(x.w.kept).some(k => k.startsWith('pull:fs_r1:r1mail'))).toBe(false)
  idle.open()
})

test('a telling that could not be delivered is told at the next failure, once', async () => {
  const x = world('fs_r2', { feeds: [row('r2mail')] }), sent: string[] = []
  let fail = true
  x.$.prompt = { submit: async (q: any) => { if (fail) throw new Error('no chat'); sent.push(q.text) }, fill: async () => ({ isFilled: true }), read: async () => null }
  const f = { at: at('fs_r2'), feed: 'r2mail', step: 'upload' as const, error: 'It was refused.', tries: 1 }
  await syncFailed(x.$, f); await settle()
  fail = false
  for (let i = 0; i < 5; i++) { await syncFailed(x.$, f); await settle() }
  expect(sent.length).toBe(1)
})

test('a dropped connection is tried again by itself on any face', async () => {
  for (const face of ['me', 'ben']) {
    const sid = `fs_r3${face}`, fsid = face === 'me' ? sid : `${sid}_ben`
    const x = world(sid, { feeds: [row('r3mail')], ...(face === 'me' ? {} : { openFace: 'ben', stateId: fsid }) },
      { hw: (a: string[]) => a[0] === 'feed:pull' ? DROP : connected('r3mail')(a) }), { sent } = told(x)
    await syncNow(x.$, c, 'r3mail'); await settle(2000)
    expect(x.feed('r3mail').note).toContain('Trying again in a moment')
    const n = pullsOf(x.w, 'r3mail', `--face ${face}`).length
    await background(x.$, c, true); await settle(3000)
    await poll(x.$, c); await settle(3000)
    const again = pullsOf(x.w, 'r3mail', `--face ${face}`).length - n
    expect(n).toBeGreaterThan(0)
    expect([face, again > 0, sent.length]).toEqual([face, true, 0])
  }
})

test('a SYNC by hand that fails says so until the feed is read again', async () => {
  const x = world('fs_r4', { feeds: [row('r4mail')] }, { hw: (a: string[]) => a[0] === 'feed:pull' ? 'Mail could not be opened.' : connected('r4mail')(a) }); told(x)
  await syncNow(x.$, c, 'r4mail'); await settle(2000)
  expect([x.feed('r4mail').status, x.feed('r4mail').note]).toEqual(['error', 'Mail could not be opened.'])
  await loadFeeds(x.$, c, 'me'); await settle(2000)
  expect([x.feed('r4mail').note, x.feed('r4mail').failed]).toEqual(['Mail could not be opened.', true])
})

test('two feeds synced together: when the slower one fails, what the first found still becomes goals', async () => {
  const slow = gate()
  const x = world('fs_r5', { feeds: [row('r5mail'), row('r5notes')] }, { hw: async (a: string[], w: any) => {
    if (a[0] !== 'feed:pull') return undefined
    if (a[1] === 'r5notes') { await slow.p; return 'Notes could not be opened.' }
    return a.includes('--plan') ? plan(1) : done(3)
  } }); told(x)
  const both = Promise.all([syncNow(x.$, c, 'r5mail'), syncNow(x.$, c, 'r5notes')])
  await settle(3000)
  expect([x.feed('r5mail').status, x.feed('r5mail').found, x.feed('r5notes').status]).toEqual(['done', 3, 'running'])
  slow.open(); await both; await settle(3000)
  expect(x.feed('r5notes').status).toBe('error')
  expect(x.w.spawned.length).toBe(1)
})

test('a feed mended outside 3rdI (by the agent, or another computer) is told of again when it fails again', async () => {
  const later = (a: string[]) => a[0] === 'feed:status' ? { feeds: [{ feed: 'r7mail', last_pull: '2099-01-01T00:00:00Z', every_seconds: 3600 }] } : undefined
  const x = world('fs_r7', { feeds: [row('r7mail')] }, { hw: later }), { sent } = told(x)
  const f = { at: at('fs_r7'), feed: 'r7mail', step: 'plan' as const, error: 'Mail could not be opened.', tries: 1 }
  await syncFailed(x.$, f)
  expect(sent.length).toBe(1)
  await loadFeeds(x.$, c, 'me'); await settle(2000)     // read since, by someone else: its error is over
  expect([x.feed('r7mail').status, x.feed('r7mail').note, Object.keys(x.w.kept['feed-failed:fs_r7'] ?? {}).includes('r7mail')]).toEqual(['done', '', false])
  await syncFailed(x.$, f)                               // later it fails at the same step
  expect(sent.length).toBe(2)
})

test('PAUSE pressed while the findings are being sent: they are there, and become goals', async () => {
  const sending = gate(); let applied = 0
  const x = world('fs_r9', { feeds: [row('r9mail')] }, { hw: async (a: string[]) => {
    if (a[0] !== 'feed:pull') return undefined
    if (a.includes('--plan')) return applied ? { plan: 'p2', conversations: 0, system: {}, batches: [] } : plan(1)
    if (!applied) await sending.p
    applied++
    return done(applied === 1 ? 4 : 0)
  } }); told(x)
  const first = syncNow(x.$, c, 'r9mail'); await settle(3000)
  expect(x.feed('r9mail').note).toContain('Sending what was found')
  x.w.held.app.page = 'home'; x.w.held.app.openFace = 'me'; x.w.held.app.faceTab = 'feeds'
  const pause = spans(await see(x.$)).find((s: any) => /^pause-/.test(s.k ?? ''))
  expect(!!pause).toBe(true)
  await pause.on()
  sending.open(); await first; await settle(3000)
  expect([x.feed('r9mail').status, x.feed('r9mail').found, x.w.spawned.length]).toEqual(['done', 4, 1])
})

test('a settings box left open does not stop a feed: SYNC closes it, and with the pane closed it is synced by itself', async () => {
  const x = world('fs_r15', { feeds: [row('r15mail')], modePick: 'r15mail' }, { hw: (v: string[], w: any) => connected('r15mail')(v) ?? pulls(1)(v, w) })
  await background(x.$, c, false); await settle(3000)
  expect(pullsOf(x.w, 'r15mail').length).toBeGreaterThan(0)
  x.w.held.app.modePick = 'r15mail'; x.$.ui.panes = async () => [{ id: '3rdi', isShown: true }]
  const n = pullsOf(x.w, 'r15mail').length
  await syncNow(x.$, c, 'r15mail'); await settle(3000)
  expect([pullsOf(x.w, 'r15mail').length > n, x.a().modePick]).toEqual([true, null])
})

test('what no agent wrote yet is kept with the state, so a restart does not lose it, and is let go once written', async () => {
  let applied = 0
  const x = world('fs_r10', { feeds: [row('r10mail')] }, { hw: (a: string[]) => {
    if (a[0] !== 'feed:pull') return undefined
    if (a.includes('--plan')) return applied ? { plan: 'p2', conversations: 0, system: {}, batches: [] } : plan(1)
    applied++; return done(applied === 1 ? 5 : 0)
  } }); told(x)
  const spawn = x.$.agent.spawn
  x.$.agent.spawn = async () => { throw new Error('no agents now') }
  await syncNow(x.$, c, 'r10mail'); await settle(4000)
  expect([x.feed('r10mail').unwritten, x.feed('r10mail').note]).toEqual([true, 'The agent that maps your goals could not be started. Sync to try again.'])
  expect(x.w.kept['feed-owed:fs_r10'].r10mail.n).toBe(5)
  x.$.agent.spawn = spawn
  await syncNow(x.$, c, 'r10mail'); await settle(4000)
  expect(x.w.spawned.length).toBe(1)
  // an agent that ends without its goals being readable has not been seen to write them
  const run = x.$.process.run, end = async (goals: boolean) => {
    x.$.process.run = async (v: any, i: any) => !goals && v[1] === 'state:get' ? { exitCode: 1, stdout: '', stderr: 'Error: no answer' } : run(v, i)
    x.w.agents.at(-1).status = goals ? 'completed' : 'gone'; if (!goals) x.w.agents.length = 0
    for (let i = 0; i < 3; i++) { await poll(x.$, c); await settle(4000) }
  }
  await end(false)
  expect([x.feed('r10mail').unwritten, x.w.kept['feed-owed:fs_r10'].r10mail.n]).toEqual([true, 5])
  await syncNow(x.$, c, 'r10mail'); await settle(4000)
  await end(true)
  expect(x.w.kept['feed-owed:fs_r10']).toEqual({})
})

test('the connector guard: a read is a read however it is written, and a change named like a read is a change', async () => {
  const guard = async (tool: string, trust: string, mine = true) => {
    const $: any = { process: { run: async () => ({ exitCode: 0, stdout: JSON.stringify({ 'goals:connector:srvask': 'ask', 'goals:connector:srvsettle': 'settle' }), stderr: '' }) },
      agent: { list: async () => [{ id: 'a1', spawnedBy: mine ? '3rdi' : 'user' }] } }
    return (await connectorGuard($, { tool: `mcp__srv${trust}__${tool}`, agentId: 'a1' })) ? 'refused' : 'passes'
  }
  const got: Record<string, string> = {}
  for (const t of ['getJiraIssue', 'searchConfluenceUsingCql', 'listMessages', 'get_thread', 'conversations_history', 'slack_search_public',
    'search_replace', 'find_and_replace', 'query', 'run_query', 'fetch', 'get_or_set_status', 'list_and_mark_read', 'read_then_close_issue', 'download_and_execute',
    'create_draft', 'update_draft', 'send_draft', 'draft_and_schedule', 'draft_and_submit_reply_all']) got[t] = await guard(t, 'ask')
  for (const t of ['create_draft', 'draft_and_schedule', 'schedule_draft', 'draft_submit']) got[`SOME ${t}`] = await guard(t, 'settle')
  const all = (ks: string[]) => [...new Set(ks.map(k => got[k]))]
  expect(all(['getJiraIssue', 'searchConfluenceUsingCql', 'listMessages', 'get_thread', 'slack_search_public', 'query', 'fetch'])).toEqual(['passes'])
  expect(all(['search_replace', 'find_and_replace', 'get_or_set_status', 'list_and_mark_read', 'read_then_close_issue', 'download_and_execute', 'create_draft', 'send_draft'])).toEqual(['refused'])
  expect([got['SOME create_draft'], got['SOME draft_and_schedule'], got['SOME schedule_draft'], got['SOME draft_submit']]).toEqual(['passes', 'refused', 'refused', 'refused'])
})

test('Mail connected with its one account names it: one added to the Mac later is not read until it is ticked', async () => {
  const x = world('fs_r13', { stage: 3, feeds: [row('mail', { status: 'new', due: false, accounts: [{ id: 'a@x.com', name: 'a@x.com', read: true }] })], addFeed: true, addPick: 'mail', faceTab: 'feeds' },
    { hw: (a: string[]) => a[0] === 'feed:pull' ? (a.includes('--plan') ? { plan: 'p', conversations: 0, system: {}, batches: [] } : done(0)) : undefined }); told(x)
  const b = spans(await see(x.$)).find((s: any) => s.k === 'feed-connect')
  await b.on(); await settle(4000)
  const call = x.w.calls.find((q: string) => q.startsWith('feed:connect mail'))
  expect(call).toContain('--account a@x.com')
})

test('CONNECT on a feed whose sign-in ended keeps its trust and its accounts as they were chosen', async () => {
  const x = world('fs_r16', { feeds: [row('r16mail', { title: 'Apple Mail', linked: true, status: 'error', failed: true, due: false, mode: 'read', goals: 'ask', modes: ['read', 'drafts', 'full'],
    note: 'Apple Mail is not connected. Connect it again to keep reading.',
    accounts: [{ id: 'work@x.com', name: 'work@x.com', read: true }, { id: 'private@x.com', name: 'private@x.com', read: false }] })], openFace: 'me', faceTab: 'feeds' },
    { hw: (a: string[]) => a[0] === 'feed:pull' ? (a.includes('--plan') ? { plan: 'p', conversations: 0, system: {}, batches: [] } : done(0)) : undefined }); told(x)
  const b = spans(await see(x.$)).find((s: any) => /^signin-/.test(s.k ?? ''))
  expect(!!b).toBe(true)
  await b.on(); await settle(4000)
  const conn = x.w.calls.find((q: string) => q.startsWith('feed:connect r16mail')), goals = x.w.calls.find((q: string) => q.startsWith('feed:goals r16mail'))
  expect([conn, goals]).toEqual(['feed:connect r16mail --face me --window 30d', undefined])
})

test('a word far longer than the pane is wrapped at once, and no width stops it', () => {
  const t = Date.now(), ls = wrap(`see ${'A1b2'.repeat(4000)} now`, 40)
  expect([Date.now() - t < 300, ls.every(l => l.length <= 40), ls.join('').replace(/ /g, '')]).toEqual([true, true, `see${'A1b2'.repeat(4000)}now`])
  for (const n of [0, -3]) expect(wrap('two words', n).join('')).toBe('twowords')
})

test('a SEND that no answer came back for is not sent again', async () => {
  let n = 0
  const x = world('fs_send', { feeds: [] }, { hw: (a: string[]) => a[0] === 'feed:release' ? (n++, 'TIMEOUT') : undefined }); told(x)
  await sendDraft(x.$, c, 'fs_send', 'the reply is sent', 'outbox:x:1'); await settle(2000)
  expect(x.a().error).toContain('it may have been sent')
  await sendDraft(x.$, c, 'fs_send', 'the reply is sent', 'outbox:x:1'); await settle(2000)
  expect(n).toBe(1)
})

test('two sessions on one state: neither loses what the other has still to turn into goals', async () => {
  const x = world('fs_two', { feeds: [row('twomail', { status: 'running', found: 2 })] }); told(x)
  const key = 'feed-owed:fs_two', set = x.$.store.set; let v = 1, between = true
  const get = x.$.store.get
  x.$.store.get = async (k: string, o?: any) => k === key && o?.isVersioned ? { value: x.w.kept[k], version: v } : get(k, o)
  x.$.store.set = async (k: string, val: any, o?: any) => {
    // the other session writes between this one's read and its write
    if (k === key && between) { between = false; x.w.kept[k] = { theirs: { n: 1, at: 1 } }; v++ }
    if (k === key && o?.ifVersion !== v) return { isSet: false }
    if (k === key) v++
    return set(k, val, o)
  }
  await feedDone(x.$, 'twomail', at('fs_two')); await settle(1000)
  expect(Object.keys(x.w.kept[key]).sort()).toEqual(['theirs', 'twomail'])
})

test('a lost connection is told once, however many feeds it stops, and again only after one has worked', async () => {
  const x = world('fs_lost', { feeds: ['l1', 'l2', 'l3'].map(f => row(f)) }), { sent } = told(x), at = { face: 'me', sid: 'fs_lost' }
  const lost = (feed: string) => syncFailed(x.$, { at, feed, step: 'plan', error: 'the connection to Headwaters dropped.', tries: 3, drops: 3 })
  await Promise.all(['l1', 'l2', 'l3'].map(lost)); await lost('l2'); await settle()
  expect([sent.length, sent[0]!.includes('The connection to Headwaters dropped')]).toEqual([1, true])
  // a feed with a problem of its own still says so
  await syncFailed(x.$, { at, feed: 'l3', step: 'plan', error: 'Mail could not be opened.', tries: 1 }); expect(sent.length).toBe(2)
  await feedDone(x.$, 'l1', at); await lost('l2'); expect(sent.length).toBe(3)
})
test('Outlook is offered no more, and stays where it is connected', async () => {
  const listed = async (connected: boolean) => {
    const x = world(`fs_ol${connected}`, {}, { hw: (a: string[]) => a[0] === 'feed:list' ? { feeds: ['mail', 'outlook'].map(f => ({ feed: f, title: f, problem: null })) } : a[0] === 'feed:status' && connected ? { feeds: [{ feed: 'outlook', last_pull: '2026-01-01T00:00:00Z', every_seconds: 3600 }] } : undefined })
    await loadFeeds(x.$, c, 'me'); await settle(1000)
    return x.a().feeds.map((f: any) => f.feed).sort()
  }
  expect([await listed(false), await listed(true)]).toEqual([['mail'], ['mail', 'outlook']])
})
