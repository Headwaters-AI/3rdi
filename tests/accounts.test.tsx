import { test, expect } from 'claude-code/testing'
import { APP0, AT_BOTTOM, FIRST_SYNC, draw, resetApp, setUpNow } from '../hooks/app'

const flat = (rows: any[]): string => rows.map(r => r.map((x: any) => x.block ? flat(x.block.rows) : x.input ? x.input.value : x.t).join('')).join('\n')
const spans = (rs: any[]): any[] => rs.flatMap(r => r.flatMap((x: any) => x.block ? spans(x.block.rows) : [x]))
const ada = { alias: 'me', name: 'Ada', state: 'fs_s', attributes: { age: '34', gender: 'woman' } }
const gmail = { feed: 'gmail', title: 'Gmail', blurb: '', problem: null, status: 'new', phase: 0, pct: 0, note: '', modes: ['read', 'drafts'] }
const me = (goals: any[]) => [{ alias: 'me', name: 'Ada', specialty: '', stateId: 'fs_s', shared: [], goals }]
// an account whose hwai answers from `said`, and fails for the commands in `fails`
const world = (a: any, said: Record<string, any> = {}, fails: Record<string, string> = {}) => {
  const w = { held: { app: { ...APP0, ...a }, me: 'ada' } as any, n: 1, kept: {} as any, calls: [] as string[], said: { 'account:balance': { is_active: true }, 'face:get': ada, 'feed:list': { feeds: [{ feed: 'gmail', title: 'Gmail', problem: null }] }, 'feed:status': { feeds: [] }, 'state:get': { data: [] }, ...said } as any, fails }
  const $: any = {
    state: { get: async (r: any) => ({ value: w.held[r.key], version: w.n }), set: async (r: any, v: any, o: any) => { if (o?.ifVersion !== undefined && o.ifVersion !== w.n) return { isSet: false }; w.held[r.key] = v; w.n++; return { isSet: true } } },
    ui: { invalidate: () => undefined, toast: () => undefined, scroll: async () => undefined, open: async () => ({ isPlaced: true }), focus: async () => ({}), status: () => undefined },
    store: { get: async (k: string, o?: any) => o?.isVersioned ? { value: w.kept[k], version: 0 } : w.kept[k], set: async (k: string, v: any) => { w.kept[k] = v; return { isSet: true } }, delete: async () => undefined },
    clock: { sleep: async () => undefined }, tool: { list: async () => [] }, agent: { list: async () => [] },
    process: { run: async (x: any) => { const v = Array.isArray(x) ? x : x.argv
      if (v[0] !== 'hwai') return { exitCode: 0, stdout: '', stderr: '' }
      w.calls.push(v.slice(1).join(' '))
      return w.fails[v[1]] ? { exitCode: 2, stdout: '', stderr: `Error: ${w.fails[v[1]]}` } : { exitCode: 0, stdout: JSON.stringify(w.said[v[1]] ?? {}), stderr: '' } } } }
  return { w, $, a: () => w.held.app }
}
const c = { focus: () => undefined, logout: async () => undefined } as any
const see = async ($: any) => (AT_BOTTOM.id = null, draw($, c, 108, 'ada', 0, 48))
const fresh = async ($: any) => { await resetApp($); FIRST_SYNC.on = false }

const mail = { ...gmail, feed: 'mail', title: 'Apple Mail', accounts: [{ id: 'ada@work.example', name: 'Work ada@work.example', read: true }, { id: 'ada@home.example', name: 'Home ada@home.example', read: true }] }
const press = async ($: any, k: string) => spans(await see($)).find(x => x.k === k)!.on()

test('a feed with several accounts asks which to read before it is connected, and names those ticked', async () => {
  const { w, $, a } = world({ stage: 1, page: 'feeds', stateId: 'fs_s', addFeed: true, addPick: 'mail', addTrust: 'some', feeds: [mail], feedsLoaded: true, faces: me([]) }); await fresh($)
  await $.state.set({ key: 'app' }, { ...APP0, stage: 1, page: 'feeds', stateId: 'fs_s', addFeed: true, addPick: 'mail', addTrust: 'some', feeds: [mail], feedsLoaded: true, faces: me([]) })
  const t = flat(await see($))
  expect(t.includes('ACCOUNTS') && t.includes('✓ Work ada@work.example') && t.includes('✓ Home ada@home.example')).toBe(true)
  expect(w.calls.some(x => x.startsWith('feed:connect') || x.startsWith('feed:pull'))).toBe(false)
  await press($, 'acct-new-mail-ada@work.example')
  expect(flat(await see($)).includes('✓ Work')).toBe(false)
  // with the last one unticked too there is nothing to connect, until one is ticked again
  await press($, 'acct-new-mail-ada@home.example')
  expect([flat(await see($)).includes('✓ Home'), spans(await see($)).some((x: any) => x.k === 'feed-connect')]).toEqual([false, false])
  await press($, 'acct-new-mail-ada@home.example')
  await press($, 'feed-connect')
  for (let i = 0; i < 40 && !w.calls.some(x => x.startsWith('feed:connect')); i++) await Promise.resolve()
  expect(w.calls.find(x => x.startsWith('feed:connect'))!.includes('--account ada@home.example')).toBe(true)
  expect(w.calls.find(x => x.startsWith('feed:connect'))!.includes('work.example')).toBe(false)
  expect(a().addLeft ?? null).toBe(null)
})
test('a feed with one account, or an hwai that does not say, asks nothing', async () => {
  for (const accounts of [undefined, [mail.accounts[0]]]) {
    const { $ } = world({ stage: 1, page: 'feeds', stateId: 'fs_s', addFeed: true, addPick: 'mail', addTrust: 'some', feeds: [{ ...mail, accounts }], feedsLoaded: true, faces: me([]) })
    expect(flat(await see($)).includes('ACCOUNTS')).toBe(false)
  }
})
test("a feed's settings tick and untick its accounts, between PERMISSIONS and SYNC EVERY", async () => {
  const on = { ...mail, status: 'done', phase: 3, goals: 'settle', mode: 'read', every: 14400 }
  const { w, $, a } = world({ page: 'home', stage: 4, openFace: 'me', filter: 'faces', faceTab: 'feeds', stateId: 'fs_s', feeds: [on], feedsLoaded: true, faces: me([]), modePick: 'mail', face: { specialty: '', description: '', attributes: {} } })
  const t = flat(await see($))
  expect(spans(await see($)).filter((x: any) => /^(PERMISSIONS|ACCOUNTS|SYNC EVERY)$/.test((x.t ?? '').trim())).map((x: any) => [x.t.trim(), x.fg, !!x.b])).toEqual(['PERMISSIONS', 'ACCOUNTS', 'SYNC EVERY'].map(x => [x, '#60676a', false]))
  expect(t.indexOf('PERMISSIONS') < t.indexOf('ACCOUNTS') && t.indexOf('ACCOUNTS') < t.indexOf('SYNC EVERY') && t.includes('ACCOUNTS')).toBe(true)
  await press($, 'acct-mail-ada@work.example')
  expect(w.calls).toEqual(['feed:accounts mail --remove ada@work.example --face me --json', 'feed:accounts mail --texts --face me --json'])
  expect(a().feeds[0].accounts.map((x: any) => x.read)).toEqual([false, true])
  // one that could not be saved is shown as it was
  w.fails = { 'feed:accounts': 'The server did not answer.' }
  await press($, 'acct-mail-ada@work.example')
  expect([a().feeds[0].accounts[0].read, a().error]).toEqual([false, 'The server did not answer.'])
})
test('an account left out says what it had brought in; DELETE asks once more, then deletes only that', async () => {
  const on = { ...mail, status: 'done', phase: 3, goals: 'settle', mode: 'read', every: 14400 }
  const out = [{ ...mail.accounts[0], read: false, texts: 2 }, mail.accounts[1]]
  const { w, $, a } = world({ page: 'home', stage: 4, openFace: 'me', filter: 'faces', faceTab: 'feeds', stateId: 'fs_s', feeds: [on], feedsLoaded: true, faces: me([]), modePick: 'mail', face: { specialty: '', description: '', attributes: {} } }, { 'feed:accounts': { accounts: out } })
  await press($, 'acct-mail-ada@work.example')
  expect(flat(await see($)).includes('2 texts from it are still on your face.')).toBe(true)
  const asked = () => w.calls.filter(x => x.includes('--forget'))
  await press($, 'forget-mail-ada@work.example')
  expect([asked().length, flat(await see($)).includes('for good? This cannot be undone.')]).toEqual([0, true])
  await press($, 'forget-no-mail')
  expect([asked().length, a().forget]).toEqual([0, null])
  await press($, 'forget-mail-ada@work.example')
  w.said['feed:accounts'] = { accounts: [{ ...out[0], texts: 0 }, out[1]], forgot: 2 }
  await press($, 'forget-yes-mail')
  expect(asked()).toEqual(['feed:accounts mail --texts --forget ada@work.example --face me --json'])
  expect(flat(await see($)).includes('still on your face')).toBe(false)
})

test("Google Calendar's calendars are asked for when its settings open, and each can be left out", async () => {
  const id = 'connector:claude_ai_Google_Calendar', cal = { ...gmail, feed: id, title: 'Google Calendar', accounts: [], status: 'done', phase: 3, goals: 'settle', mode: 'read', every: 14400 }
  const { w, $, a } = world({ page: 'home', stage: 4, openFace: 'me', filter: 'faces', faceTab: 'feeds', stateId: 'fs_s', feeds: [cal], feedsLoaded: true, faces: me([]), face: { specialty: '', description: '', attributes: {} } })
  // hwai asks for the listing, then answers from it; the connector is asked once each time
  const run = $.process.run, made: string[] = []; let left: string[] = []
  $.process.run = async (x: any, o: any) => { const v = Array.isArray(x) ? x : x.argv
    if (v[1] !== 'feed:accounts') return run(x, o)
    w.calls.push(v.slice(1).join(' '))
    if (!JSON.parse(o.stdin).length) return { exitCode: 0, stdout: JSON.stringify({ calls: [{ tool: 'list_calendars', args: {} }] }), stderr: '' }
    const i = v.indexOf('--remove'); if (i > 0) left = [...left, v[i + 1]]
    return { exitCode: 0, stdout: JSON.stringify({ accounts: ['Ada', 'Bakery'].map(n => ({ id: n, name: n, read: !left.includes(n) })) }), stderr: '' } }
  $.mcp = { call: async (_s: string, t: string) => { made.push(t); return { isError: false, content: [{ type: 'text', text: '{"calendars":[]}' }] } } }
  await press($, `feed-set-${id}`)
  const t = flat(await see($))
  expect([t.includes('CALENDARS'), t.includes('✓ Ada'), t.includes('✓ Bakery'), made]).toEqual([true, true, true, ['list_calendars']])
  await press($, `acct-${id}-Bakery`)
  expect([a().feeds[0].accounts.map((x: any) => x.read), flat(await see($)).includes('✓ Bakery')]).toEqual([[true, false], false])
  expect(w.calls.some(x => x.includes('--texts'))).toBe(false)
})

// an account that writes from several addresses is followed by them
const W = 'ada@work.example', HELP = `${W}/help@work.example`
const nested = { ...mail, accounts: [{ id: W, name: 'Work', read: true }, { id: `${W}/${W}`, name: W, in: W, read: true }, { id: HELP, name: 'help@work.example', in: W, read: true }, mail.accounts[1]] }
test('an account with several addresses lists them under it; one with a single address says it beside its name', async () => {
  const a0 = { stage: 1, page: 'feeds', stateId: 'fs_s', addFeed: true, addPick: 'mail', addTrust: 'some', feeds: [nested], feedsLoaded: true, faces: me([]) }
  const { w, $ } = world(a0); await fresh($); await $.state.set({ key: 'app' }, { ...APP0, ...a0 })
  const line = async (t: string) => flat(await see($)).split('\n').find(x => x.includes(t))!
  const at = (x: string) => x.search(/[^ ║│]/)
  expect((await line('✓ Work')).includes('@')).toBe(false)
  expect(at(await line('✓ help@work.example')) - at(await line('✓ Work'))).toBe(4)
  await press($, `acct-new-mail-${HELP}`)
  expect([(await line('help@work.example')).includes('✓'), (await line('Work')).includes('✓')]).toEqual([false, true])
  // the account goes with its last address, and comes back with all of them
  await press($, `acct-new-mail-${W}/${W}`)
  expect((await line('Work')).includes('✓')).toBe(false)
  await press($, `acct-new-mail-${W}`)
  expect([(await line('help@work.example')).includes('✓'), (await line('Work')).includes('✓')]).toEqual([true, true])
  await press($, `acct-new-mail-${HELP}`)
  await press($, 'feed-connect')
  for (let i = 0; i < 40 && !w.calls.some(x => x.startsWith('feed:connect')); i++) await Promise.resolve()
  expect(w.calls.find(x => x.startsWith('feed:connect'))!.includes(`--account ${W} --account ${W}/${W} --account ada@home.example`)).toBe(true)
})
test("in a feed's settings, leaving out the last address leaves out its account", async () => {
  const on = { ...nested, accounts: nested.accounts.map(x => ({ ...x!, read: x!.id !== HELP })), status: 'done', phase: 3, goals: 'settle', mode: 'read', every: 14400 }
  const { w, $, a } = world({ page: 'home', stage: 4, openFace: 'me', filter: 'faces', faceTab: 'feeds', stateId: 'fs_s', feeds: [on], feedsLoaded: true, faces: me([]), modePick: 'mail', face: { specialty: '', description: '', attributes: {} } })
  await press($, `acct-mail-${W}/${W}`)
  expect([a().feeds[0].accounts.map((x: any) => x.read), w.calls[0]]).toEqual([[false, false, false, true], `feed:accounts mail --remove ${W}/${W} --face me --json`])
})
test('a feed that needs something first says what, with CHAT; once it is there, the page goes on to the permissions', async () => {
  const tg = { ...gmail, feed: 'telegram', title: 'Telegram', problem: 'No Telegram export yet.' }
  const a0 = { page: 'home', stage: 4, stateId: 'fs_s', homeFeed: null, addFeed: true, addPick: 'telegram', addTrust: 'some', feeds: [tg], feedsLoaded: true, faces: me([]) }
  const { $ } = world(a0, { 'feed:list': { feeds: [{ feed: 'telegram', title: 'Telegram', problem: null }] } })
  const filled: string[] = []; $.prompt = { fill: async (x: any) => { filled.push(x.text); return { isFilled: true } } }
  const t = flat(await see($))
  expect([t.includes('Telegram needs setting up first.'), t.includes('Telegram Desktop'), t.includes('ᗣ AGENT'), t.includes('PERMISSIONS'), t.includes('CONNECT')]).toEqual([true, true, true, false, false])
  await press($, 'feed-setup')
  expect(filled[0]!.includes('Help me set up the Telegram feed')).toBe(true)
  await setUpNow($, c)
  const u = flat(await see($))
  expect([u.includes('needs setting up'), u.includes('PERMISSIONS'), u.includes('CONNECT')]).toEqual([false, true, true])
})

test('of an account with several addresses only its main one starts ticked, and CONNECT names what is ticked', async () => {
  const at = (n: string, more = {}) => ({ id: `ada@work.example/${n}`, name: n, read: true, in: 'ada@work.example', ...more })
  const accounts = [{ id: 'ada@work.example', name: 'Work', read: true }, at('ada@work.example', { main: true }), at('team@work.example'), { id: 'ada@home.example', name: 'Home ada@home.example', read: true }]
  const open = { stage: 1, page: 'feeds', stateId: 'fs_s', addFeed: true, addPick: 'mail', addTrust: 'some', feedsLoaded: true, faces: me([]) }
  const { w, $, a } = world({ ...open, feeds: [{ ...mail, accounts }] }); await fresh($)
  await $.state.set({ key: 'app' }, { ...APP0, ...open, feeds: [{ ...mail, accounts }] })
  const t = flat(await see($))
  expect(['✓ Work', '✓ ada@work.example', '✓ Home'].every(x => t.includes(x)) && t.includes('  team@work.example') && !t.includes('✓ team@')).toBe(true)
  expect(t.replace(/\s+/g, ' ').includes('Tick only the ones that are just you.')).toBe(true)
  // ticked by the person, it stays ticked beside the rest
  await press($, 'acct-new-mail-ada@work.example/team@work.example')
  expect(flat(await see($)).includes('✓ team@') && flat(await see($)).includes('✓ ada@work.example')).toBe(true)
  await $.state.set({ key: 'app' }, { ...a(), addLeft: null })
  await press($, 'feed-connect')
  for (let i = 0; i < 40 && !w.calls.some(x => x.startsWith('feed:connect')); i++) await Promise.resolve()
  const call = w.calls.find(x => x.startsWith('feed:connect'))!
  expect([call.includes('--account ada@work.example/ada@work.example'), call.includes('--account ada@home.example'), call.includes('team@')]).toEqual([true, true, false])
})
test('NONE unticks every account and ALL brings back what was ticked at the start; CONNECT waits until one is ticked', async () => {
  const at = (n: string, more = {}) => ({ id: `w/${n}`, name: `${n}@work.example`, read: true, in: 'w', ...more })
  const accounts = [{ id: 'w', name: 'Work', read: true }, at('ada', { main: true }), at('team'), { id: 'h', name: 'Home', read: true }, { id: 'x', name: 'Choir', read: true }]
  const open = { stage: 1, page: 'feeds', stateId: 'fs_s', addFeed: true, addPick: 'mail', addTrust: 'some', feedsLoaded: true, faces: me([]) }
  const { w, $, a } = world({ ...open, feeds: [{ ...mail, accounts }] }); await fresh($)
  await $.state.set({ key: 'app' }, { ...APP0, ...open, feeds: [{ ...mail, accounts }] })
  const has = async (k: string) => spans(await see($)).some((x: any) => x.k === k), ticked = async () => spans(await see($)).filter((x: any) => /^acct-/.test(x.k ?? '') && x.t.startsWith('✓')).map((x: any) => x.k.slice(14))
  expect([await ticked(), await has('accts-all'), await has('accts-none')]).toEqual([['w', 'w/ada', 'h', 'x'], false, true])
  await press($, 'accts-none'); expect([await ticked(), await has('feed-connect'), await has('feed-back'), await has('accts-none'), flat(await see($)).includes('CONNECT')]).toEqual([[], false, true, false, true])
  // one account ticked: its own address with it, never the team's
  await press($, 'acct-new-mail-w'); expect([await ticked(), await has('feed-connect')]).toEqual([['w', 'w/ada'], true])
  await press($, 'acct-new-mail-w/team'); expect(await ticked()).toEqual(['w', 'w/ada', 'w/team'])
  await press($, 'accts-all'); expect(await ticked()).toEqual(['w', 'w/ada', 'h', 'x'])
  await press($, 'accts-none'); await press($, 'acct-new-mail-h'); await press($, 'feed-connect')
  for (let i = 0; i < 40 && !w.calls.some(x => x.startsWith('feed:connect')); i++) await Promise.resolve()
  expect(w.calls.find(x => x.startsWith('feed:connect'))!.match(/--account \S+/g)).toEqual(['--account h'])
})
test('an hwai that does not say which address is the main one leaves all ticked', async () => {
  const accounts = [{ id: 'w', name: 'Work', read: true }, { id: 'w/a', name: 'ada@work.example', read: true, in: 'w' }, { id: 'w/t', name: 'team@work.example', read: true, in: 'w' }]
  const { $ } = world({ stage: 1, page: 'feeds', stateId: 'fs_s', addFeed: true, addPick: 'mail', addTrust: 'some', feeds: [{ ...mail, accounts }], feedsLoaded: true, faces: me([]) })
  expect(flat(await see($)).includes('✓ team@work.example')).toBe(true)
})
