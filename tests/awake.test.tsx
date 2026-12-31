// Bringing ~me to life: five steps after the first payment, pressed through the way a person does.
// hwai is a stand-in here: nothing is read from or written to a real account
import { test, expect } from 'claude-code/testing'
import { APP0, AT_BOTTOM, draw, goalsOf, loadGoals, loadHome, openAwake, poll, resetApp, setMeName, wakingNow, freshMeans } from '../hooks/app'
import { endAlive, flower, petalsOf, standing } from '../hooks/alive'
import { before, costOf, firstTexts, flowerOf, iAm, monthOf, numberOf, shortOf, spread, stepLeft, untilOf } from '../hooks/awake'

const flat = (rows: any[]): string => rows.map(r => r.map((x: any) => x.raster ? '\n'.repeat(x.raster.h - 1) : x.block ? flat(x.block.rows) : x.input ? (x.input.value || x.input.hint).padEnd(x.input.w) : x.t).join('')).join('\n')
const spans = (rows: any[]): any[] => rows.flatMap(r => r.flatMap((x: any) => x.block ? spans(x.block.rows) : [x]))
const P = (number: string, key: string, o: any = {}) => ({ type: 'premise', number, key, parent: null, role: null, truth: 'open', status: 'stated', op: null, await: null, tasked_to: null, children: [], ...o })
const items = [P('1', 'The bakery is thriving', { role: 'goal', op: 'and', children: ['the lease is renewed'] }), P('1.1', 'the lease is renewed', { parent: 'The bakery is thriving', status: 'verified', truth: 'proved' })] as any
const F = (feed: string, title: string, o: any = {}) => ({ feed, title, blurb: 'what you sent', problem: null, status: 'new', phase: 0, pct: 0, note: '', modes: ['read'], mode: 'read', goals: 'ask', ...o })
const agents = [{ id: 'claude', name: 'Claude Code' }, { id: 'codex', name: 'Codex' }]
const FEEDS = [F('gmail', 'Gmail', { status: 'done' }), F('imessage', 'Messages'), F('notes', 'Notes'), F('sessions', 'Agent sessions', { accounts: agents }), F('files', 'Files')]
const docs = (n: number, status = 'not_compiled') => ({ documents: Array.from({ length: n }, (_, i) => ({ id: `d${i}`, type: 'letter', label: `Letter ${i}`, token_count: 3000, compile_status: status })), threads: [] })
const at = (o: any = {}) => ({ ...APP0, page: 'home', filter: 'home', stage: 4, stateId: 'fs_s', free: false, feedsLoaded: true, feeds: FEEDS, github: { problem: null }, connectors: [{ server: 'linear', name: 'Linear', source: 'claude.ai', signedIn: true }],
  next: { fs_s: { picks: [], order: [] } }, changes: { fs_s: [] }, begun: ['fs_s'], woke: null, faces: [{ alias: 'me', name: 'Ada', specialty: '', stateId: 'fs_s', shared: [], trust: 'none', goals: goalsOf('fs_s', items) }], ...o })
function world(a: any, hw: (v: string[]) => unknown = () => undefined) {
  endAlive()
  const w: any = { held: { app: a, me: 'ada' }, n: 1, kept: {}, calls: [] as string[], stdin: [] as string[], filled: '' }
  const $: any = {
    state: { get: async (r: any) => ({ value: w.held[r.key], version: w.n }), set: async (r: any, v: any, x: any) => { if (x?.ifVersion !== undefined && x.ifVersion !== w.n) return { isSet: false }; w.held[r.key] = v; w.n++; return { isSet: true } } },
    ui: { invalidate: () => undefined, toast: () => undefined, scroll: async () => undefined, open: async () => ({ isPlaced: true }), focus: async () => ({}), status: () => undefined, panes: async () => [] },
    store: { get: async (k: string, x?: any) => x?.isVersioned ? { value: w.kept[k], version: 1 } : w.kept[k], set: async (k: string, v: any) => { w.kept[k] = v; return { isSet: true } }, delete: async (k: string) => { delete w.kept[k] } },
    clock: { sleep: async () => undefined }, session: { id: async () => 'S1' }, tool: { list: async () => [] }, agent: { list: async () => [] },
    prompt: { fill: async (x: any) => { w.filled = x.text; return { isFilled: true } } },
    process: { run: async (x: any, init: any) => {
      const v: string[] = Array.isArray(x) ? x : x.argv, out = (stdout: string, exitCode = 0) => ({ exitCode, stdout, stderr: '' })
      if (v[0] === 'osascript') return out('/Users/ada/writing\n')
      if (v[0] === 'sh') return out(/installed_plugins/.test(v[2] ?? '') ? '{}\n---\n' : '/bin/hwai')
      if (!v[0]!.endsWith('hwai')) return out('')
      const args = v.slice(1, -1); w.calls.push(args.join(' ')); if (init?.stdin !== undefined) w.stdin.push(init.stdin)
      const r = hw(args), d: Record<string, unknown> = { 'state:get': { data: items }, 'face:sources': docs(4), 'face:list': { data: [{ alias: 'me', name: 'Ada', specialty: '', state: { id: 'fs_s' }, trust: 'none' }] },
        'feed:list': { feeds: FEEDS.map(f => ({ feed: f.feed, title: f.title, problem: null, modes: ['read'], ...(f.accounts ? { accounts: f.accounts } : {}) })) }, 'feed:status': { feeds: [{ feed: 'gmail', last_pull: '2026-01-01T00:00:00Z', every_seconds: 3600 }] },
        'account:subscription': { allowances: { compile_month: { limit: 500000, used: 0 } }, rates: { compile_usd_per_million_source_tokens: 16 } }, 'account:balance': { balance_usd: 5, is_active: true } }
      if (typeof r === 'string') return { exitCode: 2, stdout: '', stderr: `Error: ${r}` }
      return out(JSON.stringify(r ?? d[args[0]!] ?? {}))
    } },
  }
  return { w, $, a: () => w.held.app }
}
const c = { focus: async () => undefined, logout: async () => undefined } as any
const settle = async (n = 600) => { for (let i = 0; i < n; i++) await Promise.resolve() }
const page = async (x: any, w = 110, h = 50) => { AT_BOTTOM.id = null; return await draw(x.$, c, w, 'ada', 0, h) }
const press = async (x: any, k: string) => { const b = spans(await page(x)).find(s => s.k === k); if (!b?.on) throw new Error(`nothing to press: ${k}`); await b.on(); await settle() }
const type = async (x: any, k: string, v: string) => { const f = spans(await page(x)).find(s => s.input && JSON.stringify([s.k, s.input.key]).includes(k)); f.input.change(v); await settle() }

test('pressed through: a purpose, a feed, one agent left out, EDIT, and ~me wakes on what was said', async () => {
  const x = world(at({ awake: { step: 'purpose' } }))
  expect(flat(await page(x))).toMatch(/What is your purpose\? +1 of 5/)
  await type(x, 'wake-purpose', "I'm a baker whose town eats well."); await press(x, 'wake-next')
  expect(JSON.parse(x.w.stdin[0])).toEqual({ key: 'I am a baker whose town eats well', value: 'not yet', kind: 'purpose' })
  expect(x.a().awake.step).toBe('feeds')                                      // a purpose is its line: no slogan is asked
  // a feed: its own page, then back to the list
  await press(x, 'use-imessage')
  const comfort = flat(await page(x)); expect(/Your comfort level matters to me\. +2 of 5/.test(comfort) && comfort.includes('MESSAGES')).toBe(true)
  await press(x, 'feed-connect')
  expect(x.w.calls.some((v: string) => v.startsWith('feed:connect imessage'))).toBe(true)
  expect(flat(await page(x)).includes('Let me keep you in sync.')).toBe(true)
  await press(x, 'wake-next'); expect(flat(await page(x))).toMatch(/✓ CLAUDE CODE\s[\s\S]*✓ CODEX/)
  await press(x, 'agent-codex'); expect(flat(await page(x))).toMatch(/ {2}CODEX/)
  await press(x, 'wake-next')
  const sess = x.w.calls.find((v: string) => v.startsWith('feed:connect sessions'))!
  expect([sess.includes('--account claude'), sess.includes('codex')]).toEqual([true, false])
  expect(x.w.calls.includes('feed:goals sessions ask')).toBe(true)                // nobody chose more, so it is MANUAL
  // LIVE is suggested, and written only by pressing NEXT
  expect(x.w.calls.some((v: string) => v.startsWith('face:trust'))).toBe(false)
  expect(flat(await page(x))).toMatch(/✓ ◐ EDIT:/)
  await press(x, 'wake-next'); expect(x.w.calls.includes('face:trust me some')).toBe(true)
  expect(flat(await page(x))).toMatch(/4 texts, 12k tokens +of the 500k your plan includes each month/)
  expect(x.w.calls.some((v: string) => /:make/.test(v))).toBe(false)              // nothing is spent before the button
  await press(x, 'wake-go')
  expect(x.w.calls.filter((v: string) => v.startsWith('face:doc:make')).length).toBe(4)
  expect([x.a().awake, x.a().welcome, x.a().woke]).toEqual([null, null, 'waking'])
})
test('no purpose: a slogan is asked for, saved on the card; left empty too, it goes on', async () => {
  const x = world(at({ awake: { step: 'purpose' } }))
  await press(x, 'wake-next'); expect(flat(await page(x))).toMatch(/Give ~me a slogan\. +1 of 5/)
  await type(x, 'wake-slogan', 'Baker and teacher'); await press(x, 'wake-next')
  expect(x.w.calls.includes('face:edit me --specialty Baker and teacher')).toBe(true)
  expect(x.a().awake.step).toBe('feeds')
  const y = world(at({ awake: { step: 'slogan' } })); await press(y, 'wake-next')
  expect([y.a().awake.step, y.w.calls.some((v: string) => v.startsWith('face:edit'))]).toEqual(['feeds', false])
})
test('a purpose that could not be saved stays on the page and says why', async () => {
  const x = world(at({ awake: { step: 'purpose' } }), v => v[0] === 'state:add' ? 'the server said no' : undefined)
  await type(x, 'wake-purpose', 'a baker'); await press(x, 'wake-next')
  expect(x.a().awake.step).toBe('purpose')
  expect(flat(await page(x)).includes('the server said no')).toBe(true)
})
test('the welcome comes first, and whoever leaves comes back to where they were', async () => {
  // each signs out and starts 3rdI anew, on the same account and computer: only the store is kept
  const kept: any = { 'welcome.ada': 'free' }, start = async (o: any = {}) => { const x = world(at()); x.w.kept = kept; setMeName('ada'); await resetApp(x.$); x.w.held.app = at({ about: { name: 'Ada Bell', age: '34', gender: 'woman' }, ...o }); await poll(x.$, c); await settle(); await loadHome(x.$, c); await settle(); return x }
  const top = (p: string) => p.split('\n')[0]!, plain = (p: string) => ['3rdI', 'HOME', ' NEW ', '⌕', '@ada'].map(t => top(p).includes(t))
  for (let i = 0; i < 2; i++) {
    const p = flat(await page(await start()))
    expect([p.includes('Welcome, Ada.'), p.includes('BEGIN'), p.includes(' of 5'), p.includes('What is your purpose?'), kept['welcome.ada']]).toEqual([true, true, false, false, 'due'])
    expect(plain(p)).toEqual([true, false, false, false, true])
  }
  let x = await start(); await press(x, 'wake-begin'); expect(flat(await page(x))).toMatch(/What is your purpose\? +1 of 5/)
  x = await start(); let p = flat(await page(x)); expect([p.includes('What is your purpose?'), kept['welcome.ada'], ...plain(p)]).toEqual([true, 'begun', true, false, false, false, true])
  // My Account keeps the plain top line too, and 3rdI leads back to the step
  x.w.held.app.page = 'account'; expect(plain(flat(await page(x)))).toEqual([true, false, false, false, false])
  await press(x, 'back-home'); expect(flat(await page(x)).includes('What is your purpose?')).toBe(true)
  // over, what the plan opened is in the top line, and it stays so
  await press(x, 'wake-later'); for (const y of [x, await start()]) expect([kept['welcome.ada'], ...plain(flat(await page(y)))]).toEqual(['seen', false, true, true, true, true])
  setMeName(null)
})
test('once ~me wakes, the line under the map says where the new features are', async () => {
  for (const w of [60, 110]) { const x = world(at({ woke: 'waking' })); await loadGoals(x.$, c, 'fs_s'); const p = flat(await page(x, w)).replace(/\s+/g, ' '); expect([w, p.includes("I'm waking ~me. Your new features are in the header now: press HOME to look around."), p.includes('HOME ▽')]).toEqual([w, true, true]) }
})
test('they open by themselves once an account has paid, and stay on the step they opened at', async () => {
  const x = world(at({ welcome: 'begun' }))
  await loadHome(x.$, c); await settle()
  expect(x.a().awake?.step).toBe('purpose')
  x.w.held.app = { ...x.a(), faces: x.a().faces.map((f: any) => ({ ...f, specialty: 'A baker' })) }
  expect(wakingNow(x.a())?.step).toBe('purpose')
  // nowhere but on Home, and never before the first steps are done
  for (const o of [{ filter: 'faces' }, { page: 'account' }, { openFace: 'me' }, { stage: 1 }, { newPick: { kind: 'pick' } }]) expect(wakingNow(at({ awake: { step: 'feeds' }, ...o }) as any)).toBe(null)
  expect(wakingNow(at() as any)).toBe(null)
})
test('WAKE LATER puts them away, and FINISH SET-UP opens the first one left', async () => {
  const x = world(at({ welcome: 'begun', awake: { step: 'purpose' } }))
  await press(x, 'wake-later'); expect([x.a().awake, x.a().welcome]).toEqual([null, null])
  expect(flat(await page(x)).includes(' of 5')).toBe(false)
  await openAwake(x.$, c); await settle(); expect(x.a().awake.step).toBe('purpose')
})
test('AGENT tells the agent which step they are on', async () => {
  const x = world(at({ awake: { step: 'live' } })); await press(x, 'wake-agent')
  expect(x.w.filled.startsWith('[3rdI setup]') && x.w.filled.includes('step 4 of 5')).toBe(true)
})
// what an account has: tokens left of a plan's month (null: no plan), dollars, whether the plan may go on with credits, a card
const purse = (left: number | null, usd: number, on = false, card = true) => {
  const p = { usd, on }
  const hw = (v: string[]) => {
    if (v[0] === 'account:subscription') return { allowances: left === null ? null : { compile_month: { limit: 500000, used: 500000 - left, resets_at: new Date(Date.now() + (12 * 24 + 4) * 3600_000 - 1000).toISOString().slice(0, -1) } }, rates: { compile_usd_per_million_source_tokens: 16 } }
    if (v[0] === 'account:balance') return { balance_usd: p.usd, is_active: true }
    if (v[0] === 'account:cards') return { data: card ? [{ brand: 'visa', last4: '4242' }] : [] }
    if (v[0] === 'account:preferences') { if (v[1] === 'api_fallback') p.on = v[2] === 'true'; return { api_fallback: p.on } }
    if (v[0] === 'account:topup') { p.usd += Number(v[2]); return {} }
  }
  return { p, hw }
}
const said = async (x: any) => flat(await page(x)).replace(/\s+/g, ' ')
const can = async (x: any) => spans(await page(x)).filter(s => s.on && /^wake-(go|buy|credits)$/.test(s.k ?? '')).map(s => s.k)

test('the month is used up and credits are there: it says when it starts again, and USE CREDITS lets the plan at them', async () => {
  const x = world(at({ awake: { step: 'live' } }), purse(1200, 5).hw)
  await press(x, 'wake-next')
  expect(await said(x)).toContain('~me needs at least 3,000 tokens to wake, and your plan has 1,200 left this month. It starts again in 12d 4h. You can wait, or pay $0.05 of your $5.00 in credits now.')
  expect(await can(x)).toEqual(['wake-credits'])
  expect(x.w.calls.some((v: string) => v.startsWith('account:preferences api_fallback'))).toBe(false)    // never without the press
  await press(x, 'wake-credits')
  expect(x.w.calls.includes('account:preferences api_fallback true')).toBe(true)
  expect(await said(x)).toContain('4 texts, 12k tokens costs $0.19 of your $5.00 in credits')
  await press(x, 'wake-go'); expect(x.a().woke).toBe('waking')
})
test('nothing left at all: BUY CREDITS opens the amounts, and once bought the last step is there again', async () => {
  const x = world(at({ awake: { step: 'live' } }), purse(0, 0, true).hw)
  await press(x, 'wake-next')
  expect(await said(x)).toContain('You can wait, or buy API credits and wake it now.')
  expect(await can(x)).toEqual(['wake-buy'])
  await press(x, 'wake-buy'); expect([x.a().page, x.a().accountTab]).toEqual(['account', 'credits'])
  await press(x, 'topup-10')
  expect([x.a().page, x.a().awake.step]).toEqual(['home', 'wake']); expect(await can(x)).toEqual(['wake-go'])
})
test('what pays for it is read again, not kept from before: a plan that changed, or a month that started again', async () => {
  const x = world(at({ awake: { step: 'wake', means: { limit: -1, left: 0 } } }), v => v[0] === 'account:subscription' ? { allowances: { compile_month: { limit: -1, used: 0 } } } : v[0] === 'face:sources' ? docs(4) : undefined)
  x.w.held.app.sources = [{ id: 'd0', type: 'document', title: 'Letter', from: 'Notes', kind: 'letter', tokens: 3000, status: 'not_compiled', pct: 0, answered: null }]
  expect(await can(x)).toEqual(['wake-buy']); expect(await said(x)).toContain('WAKE LATER')
  await freshMeans(x.$); expect(await can(x)).toEqual(['wake-go']); expect(await said(x)).toContain('WAKE LATER')      // there is always a way to leave it
  const y = world(at()); await freshMeans(y.$); expect(y.w.calls).toEqual([])      // nothing is asked when the step is not open
})
test('without a card, BUY CREDITS shows where to add one; closing the account comes back to the step', async () => {
  const x = world(at({ awake: { step: 'live' } }), purse(null, 0, false, false).hw)
  await press(x, 'wake-next')
  expect(await said(x)).toContain('That costs $0.05, and you have $0.00 in credits. Buy some, and you come right back here.')
  await press(x, 'wake-buy'); expect(spans(await page(x)).some(s => s.k === 'cards' && s.on)).toBe(true)
  await press(x, 'close-account'); expect(await can(x)).toEqual(['wake-buy'])
})
test('what it costs could not be read: that is said, not left dark', async () => {
  const x = world(at({ awake: { step: 'live' } }), v => v[0] === 'account:subscription' || v[0] === 'account:balance' ? 'the server is busy' : undefined)
  await press(x, 'wake-next'); expect(await said(x)).toContain('the server is busy')
})
test('how long until the month starts again, and what is short', () => {
  const now = Date.parse('2027-01-01T00:00:00Z')
  expect(['2027-01-13T04:00:00', '2027-01-01T03:20:00Z', '2027-01-01T02:09:00+02:00', '2026-12-31T00:00:00'].map(t => untilOf(t, now))).toEqual(['12d 4h', '3h 20m', '9m', '1m'])
  expect([shortOf([], { usd: 0, per: 16 }), shortOf([{ tokens: 9 }], null), shortOf([{ tokens: 9 }], { unlimited: true })]).toEqual([null, null, null])
})
test('a plan with no monthly limit wakes ~me on every text', async () => {
  const x = world(at({ awake: { step: 'live' } }), v => v[0] === 'account:subscription' ? { allowances: { compile_month: { limit: -1, used: 0, remaining: null } }, rates: { compile_usd_per_million_source_tokens: 16 } } : undefined)
  await press(x, 'wake-next'); expect(flat(await page(x))).toMatch(/4 texts, 12k tokens +included in your plan/)
  await press(x, 'wake-go'); expect([x.a().woke, x.w.calls.filter((v: string) => v.startsWith('face:doc:make')).length]).toEqual(['waking', 4])
})
test('once its texts are compiled ~me is awake: said once, on the map', async () => {
  const x = world(at({ woke: 'waking' }), v => v[0] === 'face:sources' ? docs(2, 'compiled') : undefined)
  await loadGoals(x.$, c, 'fs_s'); expect(flat(await page(x)).includes("I'm waking ~me. Your new features are in the header now")).toBe(true)
  await loadHome(x.$, c); await settle(); expect(x.a().woke).toBe('awake')
  expect(flat(await page(x))).toMatch(/~ME IS AWAKE[\s\S]*MEET ~ME/)
  await press(x, 'awake-meet'); expect([x.a().woke, x.a().openFace]).toEqual(['met', 'me'])
})
test('a compile the server refuses puts ~me back to sleep and says why', async () => {
  const x = world(at({ awake: { step: 'wake', means: { limit: 500000, left: 500000 } }, sources: [{ id: 'd0', type: 'document', title: 'L', from: 'Notes', kind: 'letter', tokens: 3000, status: 'not_compiled', pct: 0, answered: null }] }), v => /:make/.test(v[0]!) ? 'out of credits' : undefined)
  await press(x, 'wake-go'); expect(x.a().woke).toBe(null); expect(x.a().error).toBe('I could not wake ~me: out of credits')
})
test('every step fits its window, at any size, with its buttons on it', async () => {
  for (const step of ['hello', 'purpose', 'slogan', 'feeds', 'learn', 'live', 'wake']) for (const [w, h] of [[160, 45], [110, 50], [80, 40], [60, 34]] as const) {
    const x = world(at({ awake: { step } })), rows = flat(await page(x, w, h)).split('\n')
    expect([step, w, rows.length <= h, Math.max(...rows.map(l => [...l].length)) <= w, spans(await page(x, w, h)).some(s => s.k === (step === 'hello' ? 'wake-begin' : 'wake-agent'))]).toEqual([step, w, true, true, true])
  }
})
test('the pure parts', () => {
  expect(["a baker", "I'm a baker.", 'i am  a baker', '  '].map(iAm)).toEqual(['I am a baker', 'I am a baker', 'I am a baker', ''])
  expect([numberOf('hello'), numberOf('slogan'), numberOf('wake'), before('purpose'), before('slogan'), before('feeds')]).toEqual([0, 1, 5, null, 'purpose', 'purpose'])
  const has = { line: true, feeds: 2, learns: true, trust: 'some', woken: false }
  expect([has, { ...has, line: false }, { ...has, feeds: 1 }, { ...has, learns: false }, { ...has, trust: 'none' }, { ...has, line: false, woken: true }].map(stepLeft)).toEqual(['wake', 'purpose', 'feeds', 'learn', 'live', null])
  const t = (n: number) => ({ tokens: n })
  expect(firstTexts([t(30), t(30), t(10)], { limit: 100, left: 100 }).tokens).toBe(40)     // half of what is left, in order
  expect(firstTexts([t(90)], { limit: 100, left: 100 }).take.length).toBe(1)                // one that can be paid for is never kept back
  expect(firstTexts([t(90)], { limit: 100, left: 50 }).take.length).toBe(0)
  expect([monthOf({ limit: -1, used: 0 }), monthOf({ limit: 100, used: 130 })]).toEqual([{ unlimited: true }, { limit: 100, left: 0, resets: null }])       // -1 is no limit, not nothing left
  expect(firstTexts([t(30), t(90)], monthOf({ limit: -1, used: 0 })).tokens).toBe(120)
  expect(costOf(38000, { usd: 5, per: 16 })).toBe('costs $0.61 of your $5.00 in credits')
  // petals: one for each thing, times how live it is, 24 at most
  expect([['learn', 3, 'full'], ['live', 3, 'none'], ['live', 3, 'some'], ['wake', 3, 'full'], ['wake', 20, 'full']].map(([s, n, l]) => petalsOf(flowerOf(s as any, n as number, l as string)))).toEqual([3, 3, 6, 9, 24])
  // two petals lie side to side, not one over the other: more on the flower's own row at either side, nothing over it
  const reach = (n: number) => { const f = flower({ things: n, levels: 1, grown: 1, mask: 0 }, { w: 110, h: 38, edge: 25 }), at = [...f.chars].flatMap((c, i) => c > 0x2800 && Math.floor(i / 110) < 22 ? [[i % 110, Math.floor(i / 110)]] : []); return { wide: Math.max(...at.map(x => x[0]!)) - Math.min(...at.map(x => x[0]!)), top: Math.min(...at.map(x => x[1]!)) } }
  expect([reach(2).wide > reach(1).wide, reach(2).top > reach(1).top, reach(3).top === reach(1).top]).toEqual([true, true, true])
  // the ground begins on the same row until the words need the room
  expect(standing({ w: 110, h: 38, edge: 25 }).off).toBe(standing({ w: 110, h: 34, edge: 25 }).off)
  for (const wide of [50, 70, 102, 152]) { const s = spread(wide, { n: 6, w: 20 }, { n: 27, w: 13 }, 14); expect(s.a + s.cols * s.b + (s.cols - 1) * s.gap <= wide && s.a - 20 > (s.cols > 1 ? s.gap : 0)).toBe(true) }
})
