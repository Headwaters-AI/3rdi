import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: '3rdi',
  component: 'Pane',
  requestId: '3rdi',
  props: { title: '3rdi', isFocused: true, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

test('the login screen draws the logo, the title, the words and two buttons', async ($, on) => {
  on('command.register', () => ({ value: { command: '3rdi' } }))
  on('ui.toast', () => ({ value: undefined }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect(await ui.find({ type: 'Text', text: /[\u2801-\u28ff]{8}/ })).toBeTruthy()
    expect(await ui.find({ type: 'Text', text: /Because you are not general\./ })).toBeTruthy()
    expect(await ui.find({ type: 'Text', text: /^ +LOGIN +$/ })).toBeTruthy()
    expect(await ui.find({ type: 'Text', text: /^ +SIGN UP +$/ })).toBeTruthy()
  }
})

import { layout } from '../hooks/register'

test('a bigger pane gets a bigger logo and more room', () => {
  const small = layout(60, 40), big = layout(120, 70), huge = layout(200, 90)
  expect(small.art.logo[0]!.length <= 56).toBe(true)
  expect(big.art.logo[0]!.length > small.art.logo[0]!.length).toBe(true)
  expect(huge.art.logo[0]!.length >= big.art.logo[0]!.length).toBe(true)
  for (const [c, r] of [[60, 40], [120, 70], [200, 90], [40, 24]] as const) {
    const L = layout(c, r)
    const h = L.top + L.art.logo.length + L.art.title.length + 4 + 1 + 3 * L.gap + (L.line - 1)
    expect(h <= r || L.art === layout(c, 1).art).toBe(true)
    expect(L.art.logo[0]!.length <= Math.max(c - 4, 32)).toBe(true)
  }
})

import { weather } from '../hooks/register'

test('the sky is dense up top, thins into rain, and is thinning all the way down', () => {
  for (const [c, r] of [[60, 40], [120, 70], [44, 30]] as const) {
    const L = layout(c, r), sky = weather(L, c, r)
    const dots = (row: number) => [...sky.row(row, 0, c)].filter(x => x !== ' ').length
    expect(dots(1) > c / 3).toBe(true)
    // rain thins as it falls, and still reaches the foot of the pane
    const rain = (a: number, b: number) => { let n = 0; for (let row = a; row < b; row++) n += dots(row); return n / (b - a) }
    const mid = Math.floor((sky.dry + r) / 2)
    expect(rain(sky.dry, mid) >= rain(mid, r)).toBe(true)
    expect(rain(sky.dry, r) > 0).toBe(true)
    expect(sky.end).toBe(r)
    expect(dots(sky.dry - 1) < c / 2).toBe(true)
  }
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
  const calls: string[][] = []
  let browsed = false
  const ran = (exitCode: number, stdout: string, stderr = '') => ({ value: { exitCode, stdout, stderr, isStdoutTruncated: false, isStderrTruncated: false } })
  const out = (o: unknown) => ran(0, JSON.stringify(o))
  on('process.run', (_, e) => {
    const argv = [...(e as unknown as { argv: readonly string[] }).argv]
    calls.push(argv)
    if (argv[0] === 'open') { browsed = true; return ran(0, '') }
    // the CLI is installed (3rdI installs it only when it is missing)
    if (argv[0] === 'sh' && String(argv[2] ?? '').includes('command -v hwai')) return ran(0, '/usr/local/bin/hwai\n')
    if (argv[1] === 'account:register') return argv.includes('taken')
      ? ran(2, '', 'Error: Registration failed (409): That username is taken.')
      : out({ status: 'registered', user_id: 'u1', checkout_url: 'https://pay.example/act', plan: 'free' })
    if (argv[1] === 'account:activate') return out({ status: 'checkout_created', plan: 'pro', checkout_url: 'https://pay.example/pro' })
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
    // ~me's state holds the set-up goal, none of its steps done yet: a new account, so set-up starts at the top
    if (argv[1] === 'state:get') return out({ data: [{ type: 'premise', key: '3rdI set-up is finished', number: '1', parent: null, role: 'goal', truth: 'open', status: 'unresolved' },
      ...['set-up: about you is filled in', 'set-up: a feed is connected', 'set-up: the goals are looked over', 'set-up: every source text is compiled or deleted']
        .map((key, i) => ({ type: 'premise', key, number: `1.${i + 1}`, parent: '3rdI set-up is finished', role: null, truth: 'open', status: 'unresolved' }))] })
    if (argv[1] === 'feed:connect') return out({ feed: argv[2] })
    if (argv[1] === 'feed:pull' && argv.includes('--stock')) return out({ feeds: [{ feed: 'imessage', ok: true,
      counts: { read: 1204, mine: 512, conversations: 88 }, first: '2026-11-16T00:00:00Z', last: '2026-12-16T00:00:00Z', top: [{ title: 'group chat: Los Amigos', mine: 21 }] }] })
    return out({})
  })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  await ui.press({ key: 'signup' })
  expect(await ui.find({ type: 'Text', text: /then choose your plan/ })).toBeTruthy()
  // pressing the dim button does nothing; a wrong field, once entered, says why
  await ui.press({ key: 'create' })
  expect(await ui.find({ type: 'Text', text: /then choose your plan/ })).toBeTruthy()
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
  await ui.press({ key: 'create' })
  expect(calls.some(c => c[1] === 'account:register' && c.includes('ada') && c.includes('ada@example.com'))).toBe(true)
  expect(await ui.find({ type: 'Text', text: /Welcome, @ada/ })).toBeTruthy()
  // what the tools are, a page at a time, each replacing the last, then the plans
  expect(await ui.find({ type: 'Text', text: /then choose your plan/ })).toBeFalsy()
  expect(await ui.find({ type: 'Button', key: 'go-back' } as never)).toBeFalsy()
  await ui.press({ key: 'got-0' })
  expect(await ui.find({ type: 'Text', text: /SEMANTIC SPACE/ })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /Welcome, @ada/ })).toBeFalsy()
  await ui.press({ key: 'go-back' })
  expect(await ui.find({ type: 'Text', text: /Welcome, @ada/ })).toBeTruthy()
  for (let i = 0; i < 4; i++) await ui.press({ key: `got-${i}` })
  expect(await ui.find({ type: 'Text', text: /ACTIVE TASKS/ })).toBeTruthy()
  await ui.press({ key: 'got-4' })
  // the prices, then the plans: Continue waits for one; choosing one lights it
  expect(await ui.find({ type: 'Text', text: /PRICING/ })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /ACTIVE TASKS/ })).toBeFalsy()
  expect(await ui.find({ type: 'Text', text: /MONTHLY/ })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /500k source tokens/ })).toBeTruthy()
  await ui.press({ key: 'go-back' })
  expect(await ui.find({ type: 'Text', text: /ACTIVE TASKS/ })).toBeTruthy()
  await ui.press({ key: 'got-4' })
  await ui.press({ key: 'plan-pro' })
  // Select goes straight to checkout: the chosen card, the link, Copy and Open browser; Change plan goes back
  expect(await ui.find({ type: 'Text', text: /CHECKOUT WITH STRIPE/ })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /OPEN BROWSER/ })).toBeTruthy()
  expect(calls.some(c => c[1] === 'account:activate' && c.includes('pro'))).toBe(true)
  await ui.press({ key: 'open-checkout' })
  expect(calls.some(c => c[0] === 'open' && c[1] === 'https://pay.example/pro')).toBe(true)
  // once the account shows the plan, Start replaces the buttons
  expect(await ui.find({ type: 'Text', text: /PRO is active/ })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /START/ })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /ready to begin onboarding/ })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /CHECKOUT WITH STRIPE/ })).toBeFalsy()
  await ui.press({ key: 'change-plan' })
  expect(await ui.find({ type: 'Text', text: /API PRICING/ })).toBeTruthy()
  await ui.press({ key: 'plan-pro' })
  await ui.press({ key: 'open-checkout' })
  // Start: ChatGPT is linked, so set-up opens on About you, in the brown SET UP note
  await ui.press({ key: 'start' })
  expect(await ui.find({ type: 'Text', text: /ABOUT YOU/ })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /SET UP/ })).toBeTruthy()
  // Continue needs a name; with one, it is saved to ~me with the age and gender
  // Continue is dim and cannot be pressed until every answer is in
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
  const lit = async () => (await ui.findAll({ type: 'Text', text: / CONTINUE / } as never)).some(x => (x.props as { color?: string }).color === '#c8ff37')
  for (let i = 0; i < 20 && !await lit(); i++) await ui.find({ type: 'Text', text: /ABOUT YOU/ })
  expect(await lit()).toBe(true)
  await ui.press({ key: 'about-continue' })
  expect(calls.some(c => c[1] === 'face:edit' && c[2] === 'me' && c.includes('Ada Ruiz') && c.includes('age=34'))).toBe(true)
  // the feeds: one box each, Skip and Connect; one this machine cannot read says why
  expect(await ui.find({ type: 'Text', text: /MY FEEDS/ })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /MESSAGES/ })).toBeTruthy()
  expect(await ui.find({ type: 'Button', key: 'connect-imessage' } as never)).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /Nothing found/ })).toBeTruthy()
  await ui.press({ key: 'skip-notes' })
  expect(await ui.find({ type: 'Button', key: 'skip-notes' } as never)).toBeFalsy()
  expect(await ui.find({ type: 'Text', text: /Connect or skip all remaining feeds/ })).toBeTruthy()
  // the steps passed are checked off in the set-up goal on the server, so another computer opens here too
  expect(calls.some(c => c[1] === 'state:edit' && c[2] === 'set-up: about you is filled in' && c.includes('verified'))).toBe(true)
  // @ada, top right, opens the account page, with Log out
  await ui.press({ key: 'account' })
  expect(await ui.find({ type: 'Text', text: /^@ada$/ })).toBeTruthy()
  // the corner now closes the account page, back to the feeds
  await ui.press({ key: 'close-account' })
  expect(await ui.find({ type: 'Text', text: /MY FEEDS/ })).toBeTruthy()
  await ui.press({ key: 'account' })
  // Log out asks first, saying it signs hwai out on the whole computer; Cancel keeps you in
  await ui.press({ key: 'logout' })
  expect(await ui.find({ type: 'Text', text: /signs you out of Headwaters/ })).toBeTruthy()
  await ui.press({ key: 'lo-cancel' })
  expect(await ui.find({ type: 'Text', text: /signs you out of Headwaters/ })).toBeFalsy()
  await ui.press({ key: 'logout' })
  await ui.press({ key: 'lo-go' })
  expect(await ui.find({ type: 'Text', text: /Because you are not general/ })).toBeTruthy()
  await ui.press({ key: 'signup' })
  expect(await ui.find({ type: 'Text', text: /then choose your plan/ })).toBeTruthy()
})

test('the field checks', () => {
  const ok = 'Abcdefg1!'
  const f = (username: string, email: string, password: string) => ({ username, email, password })
  expect(checkField('username', f('ab', '', ''))).toMatch(/3-32/)
  expect(checkField('username', f('Ada', '', ''))).toMatch(/a-z/)
  expect(checkField('username', f('1ada', '', ''))).toMatch(/a letter first/)
  expect(checkField('username', f('admin', '', ''))).toMatch(/taken/)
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
