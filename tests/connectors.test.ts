import { test, expect } from 'claude-code/testing'
import { APP0, connectorCall, draftText, draw, loadFeeds, planOfFeed } from '../hooks/app'
const text = (t: string, o: any = {}) => ({ isError: false, content: [{ type: 'text', text: t }], ...o })
// a stand-in engine: hwai's answers in order, the connector's by call, and every command run
const world = (plans: any[], call: (tool: string, args: any) => any, file = '') => {
  const ran: { a: string[]; stdin?: string }[] = []
  const $ = {
    clock: { sleep: async () => undefined }, env: { get: async () => undefined }, session: { cwd: async () => '/w' },
    state: { get: async () => ({ value: { ...APP0 }, version: 0 }), set: async () => ({ isSet: true }) }, store: { get: async () => undefined, set: async () => ({ isSet: true }) },
    mcp: { call: async (_s: string, tool: string, args: any) => call(tool, args) },
    process: { run: async (a: string[], o: any = {}) => { ran.push({ a: [...a], stdin: o.stdin })
      if (a[0] === 'cat') return { exitCode: 0, stdout: file, stderr: '' }
      if (a.includes('feed:pull')) { const p = plans.shift(); return { exitCode: p.error ? 1 : 0, stdout: JSON.stringify(p.error ? { error: { message: p.error, code: 2 } } : p), stderr: '' } }
      return { exitCode: 0, stdout: '', stderr: '' } } },
  }
  return { $: $ as any, ran }
}
test("a connector's plan: every call hwai asks for is made and handed back, until it has a plan", async () => {
  const w = world([{ ok: true, calls: [{ tool: 'search', args: { q: 1 } }] }, { ok: true, calls: [{ tool: 'get', args: { id: 'a' } }, { tool: 'get', args: { id: 'b' } }] }, { ok: true, plan: 'P', batches: [] }], (t, a) => text(JSON.stringify({ t, a })))
  const { p, given } = await planOfFeed(w.$, 'connector:claude_ai_Gmail', { stop: false })
  expect(p.ok && p.data!.plan).toBe('P')
  expect(given!.length).toBe(3)
  expect(given![0]!.result).toEqual({ t: 'search', a: { q: 1 } })
  const pulls = w.ran.filter(x => x.a.includes('feed:pull'))
  expect(pulls.map(x => JSON.parse(x.stdin!).length)).toEqual([0, 1, 3])
})
test('a connector that fails stops the sync with its reason; our own feeds hand nothing in', async () => {
  const w = world([{ ok: true, calls: [{ tool: 'search', args: {} }] }], () => text('Not signed in.', { isError: true }))
  const { p } = await planOfFeed(w.$, 'connector:claude_ai_Gmail', { stop: false })
  expect(p.ok).toBe(false)
  expect(p.error.includes('Not signed in. Check it with /mcp')).toBe(true)
  const own = world([{ ok: true, plan: 'P', batches: [] }], () => { throw new Error('called') })
  expect((await planOfFeed(own.$, 'imessage', { stop: false })).given).toBe(undefined)
  expect(own.ran.some(x => x.a.includes('--given'))).toBe(false)
})
test('an answer Claude Code saved to a file is read from it, and the file deleted; no other file is touched', async () => {
  const f = '/Users/ada lee/.claude/projects/-w/1a-2b/tool-results/mcp-claude_ai_Gmail-get-x1.txt'
  const w = world([], () => text(`Error: result (129,082 characters) exceeds maximum allowed tokens. Output has been saved to ${f}.\nFormat: JSON`), '{"events":[1]}')
  expect(await connectorCall(w.$, 's', 't', {})).toEqual({ events: [1] })
  expect(w.ran.map(x => x.a)).toEqual([['cat', f], ['rm', '-f', f]])
  const bad = world([], () => text('Saved to /etc/passwd.'))
  let said = ''; try { await connectorCall(bad.$, 's', 't', {}) } catch (e) { said = (e as Error).message }
  expect(said).toBe('Saved to /etc/passwd.')
  expect(bad.ran.length).toBe(0)
})
test("a connector's draft is read from the connector, not from hwai", async () => {
  const seen: any[] = [], w = world([], (t, a) => { seen.push([t, a]); return text(JSON.stringify({ toRecipients: ['sam@x.com'], subject: 'Oven', plaintextBody: 'Yes.' })) })
  const ref = 'connector:claude_ai_Gmail-draft:a:123'
  expect(draftText(w.$, ref)).toBe('loading')
  for (let i = 0; i < 20 && draftText(w.$, ref) === 'loading'; i++) await Promise.resolve()
  expect(draftText(w.$, ref)).toEqual({ to: 'sam@x.com', subject: 'Oven', body: 'Yes.' })
  expect(seen).toEqual([['get_draft', { draftId: 'a:123' }]])
  expect(w.ran.length).toBe(0)
})
const page = async (o: any, cols = 72) => {
  const a = { ...APP0, stage: 4, page: 'home', openFace: 'me', faceTab: 'feeds', stateId: 'fs_m', faces: [{ alias: 'me', name: 'Ada', stateId: 'fs_m', goals: [], tags: [], shared: [], groups: [], mine: true, visibility: 'private', specialty: '', description: '' }], teams: [], feedsLoaded: true, about: { name: 'Ada', age: '', gender: '' }, connectors: [{ server: 'claude_ai_Gmail', name: 'Gmail', source: 'claude.ai', signedIn: true }, { server: 'claude_ai_Notion', name: 'Notion', source: 'claude.ai', signedIn: false }], ...o }
  const rows = await draw({ state: { get: async () => ({ value: a, version: 1 }), set: async () => ({}) }, store: { get: async () => undefined } } as any, {} as any, cols, 'ada', 0) as any[]
  return { t: rows.map(r => r.map((s: any) => s.t ?? '').join('')).join('\n'), j: JSON.stringify(rows) }
}
const gmail = { feed: 'gmail', title: 'Gmail', blurb: '', problem: null, status: 'done', phase: 3, pct: 1, note: '' }
test('ADD FEED says what its two lists are; a connector picked says whose place it takes, and that agents may draft', async () => {
  const l = await page({ addFeed: true })
  expect(l.t.includes('BUILT BY HEADWATERS') && l.j.includes('"use-connector:claude_ai_Gmail"') && l.j.includes('"use-connector:claude_ai_Notion"') && l.t.includes('not signed in')).toBe(true)
  // the name is the button: nothing to press at the right
  expect([/ (USE|SET UP|SIGN IN) /.test(l.t)]).toEqual([false])
  // one not signed in says so on its own page, before any trust level
  const s = await page({ addFeed: true, addPick: 'connector:claude_ai_Notion' })
  expect([s.t.includes('needs you to sign in first'), s.j.includes('"feed-signin"'), s.t.includes('TRUST LEVEL'), s.t.includes('═ ADD FEED ═')]).toEqual([true, true, false, true])
  const p = await page({ addFeed: true, addPick: 'connector:claude_ai_Gmail', feeds: [gmail] })
  expect(p.t.includes('Takes the place of your Gmail feed') && p.t.includes('Agents write drafts') && p.j.includes('"feed-connect"')).toBe(true)
  expect(p.t.includes('NOTION') || p.t.includes('BUILT BY HEADWATERS')).toBe(false)
  // the box is the same one: only what is in it changed
  expect([p.t.includes('═ ADD FEED ═'), p.t.includes('═ TRUST LEVEL ═'), p.t.includes(' TRUST LEVEL ')]).toEqual([true, false, true])
})
test('set-up offers the connectors too', async () => {
  const s = await page({ page: 'feeds', stage: 1, openFace: null, addFeed: true })
  expect(s.t.includes('YOUR CLAUDE CODE CONNECTORS') && s.j.includes('"use-connector:claude_ai_Gmail"')).toBe(true)
})
test('the feed connected last is listed first, and feeds not connected keep their order after them', async () => {
  let a: any = { ...APP0, stateId: 'fs_m' }
  const $ = { state: { get: async () => ({ value: a, version: 1 }), set: async (_r: any, v: any) => { a = v; return { isSet: true } } }, store: { get: async () => undefined, set: async () => ({ isSet: true }) },
    env: { get: async () => undefined }, session: { cwd: async () => '/w' }, clock: { sleep: async () => undefined, now: async () => 0 }, tool: { list: async () => [] },
    process: { run: async (x: string[]) => ({ exitCode: 0, stderr: '', stdout: JSON.stringify(x.includes('feed:list') ? { feeds: ['imessage', 'signal', 'notes', 'whatsapp'].map(feed => ({ feed, title: feed, problem: null })) }
      : x.includes('feed:status') ? { feeds: ['signal', 'imessage', 'connector:claude_ai_Gmail'].map(feed => ({ feed, title: feed, status: 'verified' })) } : {}) }) } }
  await loadFeeds($ as any, {} as any)
  expect(a.feeds.map((f: any) => f.feed)).toEqual(['connector:claude_ai_Gmail', 'imessage', 'signal', 'notes', 'whatsapp'])
})
test('while goals are written, only the feeds that found something show it', async () => {
  const f = (feed: string, o: any) => ({ ...gmail, feed, title: feed, ...o })
  const p = await page({ mapping: true, feeds: [f('alpha', { found: 2 }), f('bravo', { found: 0 }), f('carol', { hits: 0 }), f('delta', { hits: 3 }), f('echo', {})] })
  const row = (n: string) => p.t.split('\n').find(l => l.includes(` ${n} `))!
  expect(['ALPHA', 'BRAVO', 'CAROL', 'DELTA', 'ECHO'].map(n => row(n).includes('GOALS'))).toEqual([true, false, false, true, true])
  expect(row('BRAVO').includes('↺ SYNC')).toBe(true)
})
test("a feed's error is over once any session has read it since, and only then", async () => {
  const FAIL = Date.parse('2026-12-28T09:30:28Z'), note = 'Signal: the pull stopped.'
  const see = async (sid: string, last_pull: string) => {
    let a: any = { ...APP0, stateId: sid, feeds: [{ ...gmail, feed: 'signal', title: 'Signal', status: 'error', failed: true, note }] }
    const kept: any = { [`feed-failed:${sid}`]: { signal: { at: FAIL, note } } }
    const $ = { state: { get: async () => ({ value: a, version: 1 }), set: async (_r: any, v: any) => { a = v; return { isSet: true } } }, store: { get: async (k: string) => kept[k], set: async (k: string, v: any) => { kept[k] = v; return { isSet: true } } },
      env: { get: async () => undefined }, session: { cwd: async () => '/w' }, clock: { sleep: async () => undefined, now: async () => 0 }, tool: { list: async () => [] },
      process: { run: async (x: string[]) => ({ exitCode: 0, stderr: '', stdout: JSON.stringify(x.includes('feed:list') ? { feeds: [{ feed: 'signal', title: 'Signal', problem: null }] }
        : x.includes('feed:status') ? { feeds: [{ feed: 'signal', title: 'Signal', status: 'verified', last_pull }] } : {}) }) } }
    await loadFeeds($ as any, {} as any)
    return [!!a.feeds[0].failed, a.feeds[0].note, 'signal' in kept[`feed-failed:${sid}`]]
  }
  expect(await see('fs_before', '2026-12-28T03:00:00Z')).toEqual([true, note, true])
  expect(await see('fs_after', '2026-12-28T09:30:30Z')).toEqual([false, '', false])
})
