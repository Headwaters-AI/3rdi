import { expect, test } from 'claude-code/testing'
import { APP0, draw, rowH } from '../hooks/app'

const PANE = {
  plugin: '3rdi',
  component: 'Pane',
  requestId: '3rdi',
  props: { title: '3rdi', isFocused: true, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

test('the first screen shows a grown map, the tagline and two buttons', async ($, on) => {
  on('command.register', () => ({ value: { command: '3rdi' } }))
  on('ui.toast', () => ({ value: undefined }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    for (const t of [/3rdI aligns your agent to your own/, /reason, taste, and judgment\./, /LOGIN/, /SIGN UP/])
      expect(await ui.find({ type: 'Text', text: t })).toBeTruthy()
  }
})

test('ABOUT plays on the login page and on sign-up, before there is an account', async ($, on) => {
  on('command.register', () => ({ value: { command: '3rdi' } }))
  on('ui.toast', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.focus', () => ({}))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', () => ({ value: undefined }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  await ui.press({ key: 'about-film' })
  expect(await ui.find({ type: 'Button', key: 'about-close' } as never)).toBeTruthy()
  expect(await ui.find({ type: 'Button', key: 'login' } as never)).toBeFalsy()
  await ui.press({ key: 'about-close' })
  await ui.press({ key: 'signup' })
  await ui.press({ key: 'about-film' })
  expect(await ui.find({ type: 'Button', key: 'about-close' } as never)).toBeTruthy()
  await ui.press({ key: 'about-close' })
  expect(await ui.find({ type: 'Button', key: 'close-signup' } as never)).toBeTruthy()
})

import { checkField, formReady } from '../hooks/register'

test('sign up: the form asks for a username, an email and a password, and back returns to login', async ($, on) => {
  on('command.register', () => ({ value: { command: '3rdi' } }))
  const focused: string[] = []
  on('ui.focus', (_, e) => { const k = (e as unknown as { element?: string; key?: string }); const x = k.element ?? k.key; if (x) focused.push(x); return {} })
  on('ui.toast', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', () => ({ value: undefined }))
  on('ui.copy', () => ({ value: { isCopied: true } }))
  // the hwai CLI, faked: register gives the $5 activation link, activate a plan's checkout link,
  // show the account (paid once the browser was opened), and the browser opens
  const calls: string[][] = [], given: unknown[] = []
  let browsed = false
  const ran = (exitCode: number, stdout: string, stderr = '') => ({ value: { exitCode, stdout, stderr, isStdoutTruncated: false, isStderrTruncated: false } })
  const out = (o: unknown) => ran(0, JSON.stringify(o))
  let slow: Promise<void> | null = null, answer = () => {}, asked = () => {}
  const made = new Promise<void>(r => { asked = r })
  on('process.run', async (_, e) => {
    const argv = [...(e as unknown as { argv: readonly string[] }).argv]
    calls.push(argv)
    if (argv[1] === 'face:get' && slow) { asked(); await slow }
    if (argv[0] === 'open') { browsed = true; return ran(0, '') }
    // the CLI is installed (3rdI installs it only when it is missing)
    if (argv[0] === 'sh' && String(argv[2] ?? '').includes('command -v hwai')) return ran(0, '/usr/local/bin/hwai\n')
    if (argv[1] === 'account:register') given.push((e as unknown as { init?: { stdin?: string }; stdin?: string }).stdin ?? (e as unknown as { init?: { stdin?: string } }).init?.stdin)
    if (argv[1] === 'account:register') return argv.includes('taken')
      ? ran(2, '', 'Error: Registration failed (409): That username is taken.')
      : out({ status: 'registered', user_id: 'u1', checkout_url: 'https://pay.example/act', plan: 'free' })
    if (argv[1] === 'account:activate') return out({ status: 'checkout_created', plan: 'pro', checkout_url: 'https://pay.example/pro' })
    if (argv[1] === 'account:balance') return out({ balance_usd: 0, is_active: browsed })
    if (argv[1] === 'account:show') return out({ plan: browsed ? 'pro' : 'free', subscription_status: 'active', has_payment_method: browsed })
    // onboarding: ChatGPT is linked, two feeds can be read and one cannot, ~me has a state
    if (argv[1] === 'account:whoami') return out({ username: 'ada' })
    if (argv[1] === 'account:connections') return out([{ provider: 'openai' }])
    if (argv[1] === 'feed:list') return out({ feeds: [
      { feed: 'imessage', title: 'Messages', from: 'Messages on this Mac', problem: null },
      { feed: 'notes', title: 'Notes', from: 'Apple Notes on this Mac', problem: null },
      { feed: 'sessions', title: 'Agent sessions', from: 'what you typed to agents', problem: 'Nothing found.' }],
      coming: [{ feed: 'gmail', title: 'Gmail', why: 'coming soon' }] })
    if (argv[1] === 'face:get') return out({ alias: 'me', state: 'fs_me' })
    if (argv[1] === 'state:get') return out({ data: [] })
    if (argv[1] === 'feed:connect') return out({ feed: argv[2] })
    if (argv[1] === 'feed:pull' && argv.includes('--stock')) return out({ feeds: [{ feed: 'imessage', ok: true,
      counts: { read: 1204, mine: 512, conversations: 88 }, first: '2026-11-16T00:00:00Z', last: '2026-12-16T00:00:00Z', top: [{ title: 'group chat: Los Amigos', mine: 21 }] }] })
    return out({})
  })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  await ui.press({ key: 'signup' })
  expect(await ui.find({ type: 'Text', text: /Have an account\?/ })).toBeTruthy()
  // pressing the dim button does nothing; a wrong field, once entered, says why
  await ui.press({ key: 'create' })
  expect(await ui.find({ type: 'Text', text: /Have an account\?/ })).toBeTruthy()
  await ui.input({ key: 'username', text: 'ab' })
  expect(await ui.find({ type: 'Text', text: /^3-32 of a-z/ })).toBeTruthy()
  await ui.input({ key: 'username.1', text: 'ada' })
  expect(await ui.find({ type: 'Text', text: /^3-32 of a-z/ })).toBeFalsy()
  await ui.input({ key: 'email', text: 'ada@example.com' })
  await ui.input({ key: 'password', text: 'Correct-horse9' })
  // a username the server refuses: its words show on the form, and the form stays
  await ui.input({ key: 'username.2', text: 'taken' })
  await ui.press({ key: 'create' })
  expect(await ui.find({ type: 'Text', text: /That username is taken/ })).toBeTruthy()
  await ui.input({ key: 'username.3', text: 'ada' })
  slow = new Promise<void>(r => { answer = r })
  await ui.press({ key: 'create' })
  expect(calls.some(c => c[1] === 'account:register' && c.includes('ada') && c.includes('ada@example.com'))).toBe(true)
  // the password goes in on stdin: what a command is given in its words, every program here can read
  expect(given).toEqual(['Correct-horse9', 'Correct-horse9'])
  expect(calls.flat().some(w => w.includes('Correct-horse9'))).toBe(false)
  // straight on to who you are, over the same map: no plan is asked for, and no other page shows on the way
  const until = async (t: RegExp) => { for (let i = 0; i < 40 && !await ui.find({ type: 'Text', text: t }); i++) await Promise.resolve(); return ui.find({ type: 'Text', text: t }) }
  // (the account is slow to say which page is next: the box waits, saying so)
  await made
  for (let i = 0; i < 20; i++) await Promise.resolve()
  expect(await ui.find({ type: 'Text', text: /Have an account\?/ })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /Loading|HOME/ })).toBeFalsy()
  answer()
  expect(await until(/Your name/)).toBeTruthy()
  expect(calls.some(c => c[1] === 'account:activate')).toBe(false)
  // NEXT is dim and cannot be pressed until every answer is in
  expect(await ui.find({ type: 'Button', key: 'about-continue' } as never)).toBeFalsy()
  // a field's key carries its generation: find each by its name
  const keyOf = async (k: string) => (await ui.findAll({ type: 'Input' } as never)).map(x => x.key ?? '').find(x => x === `about-${k}` || x.startsWith(`about-${k}.`))!
  await ui.input({ key: await keyOf('name'), text: 'Ada Ruiz' })
  // Enter keeps the name (the empty change after it is not kept), drawn again under a new key
  await ui.input({ key: await keyOf('name'), text: '', kind: 'change' } as never)
  expect(await ui.find({ type: 'Input', key: await keyOf('name'), text: 'Ada Ruiz' } as never)).toBeTruthy()
  expect(await ui.find({ type: 'Button', key: 'about-continue' } as never)).toBeFalsy()
  await ui.input({ key: await keyOf('age'), text: '34' })
  await ui.input({ key: await keyOf('gender'), text: 'Woman' })
  const lit = async () => (await ui.findAll({ type: 'Text', text: / NEXT / } as never)).some(x => (x.props as { color?: string }).color === '#c8ff37')
  for (let i = 0; i < 20 && !await lit(); i++) await ui.find({ type: 'Text', text: /Your name/ })
  expect(await lit()).toBe(true)
  await ui.press({ key: 'about-continue' })
  expect(calls.some(c => c[1] === 'face:edit' && c[2] === 'me' && c.includes('Ada Ruiz') && c.includes('age=34'))).toBe(true)
  // one feed to start with; one this machine cannot read offers to be set up
  expect(await until(/Custom local feeds/)).toBeTruthy()
  expect(await ui.find({ type: 'Button', key: 'use-imessage' } as never)).toBeTruthy()
  expect(await ui.find({ type: 'Button', key: 'use-sessions' } as never)).toBeTruthy()
  // no ✕: BACK, beside HOME, goes from a feed to the list, and from the list to who you are
  const has = async (key: string) => !!await ui.find({ type: 'Button', key } as never)
  expect([await has('add-close'), await has('first-back')]).toEqual([false, true])
  await ui.press({ key: 'use-imessage' })
  expect(await ui.find({ type: 'Text', text: /Your comfort level matters/ })).toBeTruthy()
  expect([await has('add-close'), await has('feed-back')]).toEqual([false, true])          // and beside CONNECT, where it is seen
  await ui.press({ key: 'first-back' })
  expect(await ui.find({ type: 'Text', text: /Custom local feeds/ })).toBeTruthy()
  await ui.press({ key: 'first-back' })
  expect(await ui.find({ type: 'Text', text: /Your name/ })).toBeTruthy()
  expect(await ui.find({ type: 'Input', key: await keyOf('name'), text: 'Ada Ruiz' } as never)).toBeTruthy()
  await ui.press({ key: 'about-continue' })
  expect(await until(/Custom local feeds/)).toBeTruthy()
  // no JOIN before the first goal is on the map
  expect(await has('join')).toBe(false)
  // My Account opens, to log out or see to a card; nothing on it leads past the first feed and the first goal
  await ui.press({ key: 'account' })
  expect([await has('logout'), await has('change-plan'), await has('setup-chat')]).toEqual([true, false, false])
  await ui.press({ key: 'close-account' })
  expect(await ui.find({ type: 'Text', text: /Custom local feeds/ })).toBeTruthy()
  // a feed chosen: its trust, then Home, where it is read
  await ui.press({ key: 'use-imessage' })
  expect(await ui.find({ type: 'Text', text: /Your comfort level matters/ })).toBeTruthy()
  await ui.press({ key: 'feed-connect' })
  expect(calls.some(c => c[1] === 'feed:connect' && c.includes('imessage'))).toBe(true)
  // @ada, top right, opens the account page, with Log out
  await ui.press({ key: 'account' })
  expect(await ui.find({ type: 'Text', text: /pay as you go from your API credits/ })).toBeTruthy()
  // Log out asks first, saying it signs hwai out on the whole computer; Cancel keeps you in
  await ui.press({ key: 'logout' })
  expect(await ui.find({ type: 'Text', text: /signs you out of Headwaters/ })).toBeTruthy()
  await ui.press({ key: 'lo-cancel' })
  expect(await ui.find({ type: 'Text', text: /signs you out of Headwaters/ })).toBeFalsy()
  await ui.press({ key: 'logout' })
  await ui.press({ key: 'lo-go' })
  expect(await ui.find({ type: 'Text', text: /3rdI aligns your agent to your own/ })).toBeTruthy()
  await ui.press({ key: 'signup' })
  expect(await ui.find({ type: 'Text', text: /Have an account\?/ })).toBeTruthy()
})

test('the field checks', () => {
  const ok = 'Abcdefg1!'
  const f = (username: string, email: string, password: string) => ({ username, email, password })
  expect(checkField('username', f('ab', '', ''))).toMatch(/3-32/)
  expect(checkField('username', f('Ada', '', ''))).toMatch(/a-z/)
  expect(checkField('username', f('1ada', '', ''))).toMatch(/a letter first/)
  // whether a name is taken only the server knows
  expect(checkField('username', f('admin', '', ''))).toBe(null)
  expect(checkField('username', f('@ada_1', '', ''))).toBe(null)
  expect(checkField('email', f('', 'nope', ''))).toMatch(/email/)
  expect(checkField('password', f('', '', 'abcdefgh'))).toMatch(/symbol/)
  expect(checkField('password', f('', '', ok))).toBe(null)
  expect(formReady(f('ada', 'a@b.co', 'abc'))).toBe(false)
  expect(formReady(f('ada', 'a@b.co', ok))).toBe(true)
})

test('a wrong field keeps its text, and Enter on an emptied submit never erases it', async ($, on) => {
  on('command.register', () => ({ value: { command: '3rdi' } }))
  on('ui.toast', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.focus', () => ({}))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', () => ({ value: undefined }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  await ui.press({ key: 'signup' })
  await ui.input({ key: 'email', text: 'nope' })
  expect(await ui.find({ type: 'Text', text: /email does not look right/ })).toBeTruthy()
  expect(await ui.find({ type: 'Input', key: 'email.1', text: 'nope' } as never)).toBeTruthy()
  await ui.input({ key: 'email.1', text: '' })
  expect(await ui.find({ type: 'Input', key: 'email.2', text: 'nope' } as never)).toBeTruthy()
  await ui.input({ key: 'email.2', text: 'ada@example.com' })
  expect(await ui.find({ type: 'Text', text: /email does not look right/ })).toBeFalsy()
  // the ✕ leaves for the first screen, and what was typed goes
  await ui.press({ key: 'close-signup' })
  expect(await ui.find({ type: 'Text', text: /Have an account\?/ })).toBeFalsy()
  await ui.press({ key: 'signup' })
  expect(await ui.find({ type: 'Text', text: /Have an account\?/ })).toBeTruthy()
  expect(await ui.find({ type: 'Input', text: 'ada@example.com' } as never)).toBeFalsy()
})

test('the empty change a field sends after Enter does not erase it', async ($, on) => {
  on('command.register', () => ({ value: { command: '3rdi' } }))
  on('ui.toast', () => ({ value: undefined }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.focus', () => ({}))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', () => ({ value: undefined }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  await ui.press({ key: 'signup' })
  await ui.input({ key: 'username', text: 'ada' })
  await ui.input({ key: 'username.1', text: '', kind: 'change' } as never)
  expect(await ui.find({ type: 'Input', key: 'username.1', text: 'ada' } as never)).toBeTruthy()
})
test('CONNECT is in the window, however short: under the page, or beside the feed\'s name when that would be cut', async () => {
  const keys = (rs: any[]): string[] => rs.flatMap((r: any) => r.flatMap((x: any) => x.block ? keys(x.block.rows) : [x.k ?? '']))
  const accounts = Array.from({ length: 9 }, (_, i) => ({ id: `a${i}`, name: `Account ${i}`, read: true }))
  for (const [o, key] of [[{ addPick: 'mail' }, 'feed-connect'], [{ github: { problem: null, open: true, pick: 'acme/web', goal: null, repos: [] } }, 'repo-connect']] as const) for (const cols of [60, 80]) for (const tall of [22, 28, 34, 40, 48]) {
    const a: any = { ...APP0, page: 'feeds', stage: 1, about: { name: 'Ada', age: '34', gender: 'woman' }, feedsLoaded: true, feeds: [{ feed: 'mail', title: 'Apple Mail', blurb: 'mail on this Mac', status: 'new', mode: 'read', modes: ['read', 'drafts', 'full'], accounts }], github: { problem: null }, ...o }
    const $: any = { state: { get: async () => ({ value: a, version: 1 }), set: async () => ({}) }, ui: { invalidate: () => undefined }, store: { get: async () => undefined, set: async () => ({}) } }
    let y = 0, at = -1; for (const r of await draw($, {} as any, cols, 'ada', 0, tall) as any[]) { const ks = keys([r]); if (ks.includes(key)) { at = y; expect(ks.some(k => /-back$/.test(k))).toBe(true) } y += rowH(r) }
    expect([key, cols, tall, at > 0 && at < tall]).toEqual([key, cols, tall, true])
  }
})
