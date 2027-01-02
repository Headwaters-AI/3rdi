import { expect, test } from 'claude-code/testing'

const PANE = { plugin: '3rdi', component: 'Pane', requestId: '3rdi', props: { title: '3rdi', isFocused: true, bodyColumns: 70, placement: 'dock', scroll: { offset: 0, bodyRows: 26 }, view: {} } } as const
const LINK = 'http://127.0.0.1:5555/Zm9vYmFyYmF6/?key=abc-DEF_123'

// the first screen signed out, with a CLI whose login says its link and then waits for `answer`
async function first($: any, on: any) {
  const ran: string[][] = [], copied: string[] = [], live = { n: 0 }
  let answer: (code: number) => void = () => {}, approved = false
  on('command.register', () => ({ value: { command: '3rdi' } }))
  on('ui.toast', () => ({ value: undefined })); on('ui.focus', () => ({})); on('store.get', () => ({ value: undefined }))
  on('env.get', () => ({ value: undefined })); on('tool.register', () => ({ value: { tool: 'mcp__3rdi__setup' } }))
  on('ui.copy', (_: unknown, e: any) => { copied.push(e.text); return { value: { isCopied: true } } })
  on('session.start', (_: unknown, e: any) => ({ cwd: e.cwd }))
  on('process.run', (_: unknown, e: any) => {
    const v = [...e.argv]; ran.push(v)
    const out = (exitCode: number, stdout: string, stderr = '') => ({ value: { exitCode, stdout, stderr, isStdoutTruncated: false, isStderrTruncated: false } })
    if (v[0] === 'sh') return out(0, '/usr/local/bin/hwai\n')
    if (v[0] === 'open') return out(0, '')
    return out(2, '', approved ? 'Error: The server is busy' : 'Error: Not logged in')
  })
  on('process.spawn', async function* (_: unknown, e: any) {
    ran.push([...e.argv]); live.n++
    try {
      yield { stream: 'stderr', text: `\nTo sign in, use the page in your browser. If it does not open, open this link on this computer. It works once:\n\n    ${LINK}\n\nWaiting for you to sign in...\n` }
      const code = await new Promise<number>(r => { answer = r })
      if (code) yield { stream: 'stderr', text: ' ›   Error: The sign-in was not approved in time. Run it again.\n' }
      return { value: { code, signal: null } }
    } finally { live.n-- }
  })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  // the whole page's words at once: each look waits for the drawing to settle, about half a second while a login waits
  const page = async (): Promise<string> => (await ui.findAll({ type: 'Text' } as never)).map((x: any) => JSON.stringify(x)).join(' ')
  const sees = async (t: RegExp) => { let p = ''; for (let i = 0; i < 6 && !t.test(p); i++) p = await page(); expect(p).toMatch(t); return p }
  return { ui, ran, copied, live, sees, answer: (code: number) => { approved = !code; answer(code) } }
}

test('login: shows the link and opens no browser until it is asked to', async ($, on) => {
  const { ui, ran, copied, sees } = await first($, on)
  await ui.press({ key: 'login' })
  const p = await sees(/OPEN BROWSER/)
  for (const t of [/Open this link in your browser to log in/, /http:\/\/127\.0\.0\.1:5555/, /COPY LINK/, /BACK/]) expect(p).toMatch(t)
  for (const t of [/3rdI aligns your agent to your own/, /SIGN UP/]) expect(p).not.toMatch(t)
  expect(ran.find(v => v[1] === 'account:login')).toContain('--no-browser')
  expect(ran.some(v => v[0] === 'open')).toBe(false)
  await ui.press({ key: 'login-copy' }); expect(copied).toEqual([LINK])
  await ui.press({ key: 'login-open' }); expect(ran.find(v => v[0] === 'open')).toEqual(['open', LINK])
  await ui.press({ key: 'login-back' })
})

test('login: BACK goes back to the first screen, and LOGIN works again after it', async ($, on) => {
  const { ui, ran, sees } = await first($, on)
  await ui.press({ key: 'login' }); await sees(/BACK/)
  await ui.press({ key: 'login-back' })
  const p = await sees(/3rdI aligns your agent to your own/)
  expect(p).toMatch(/LOGIN/); expect(p).not.toMatch(/OPEN BROWSER/)
  await ui.press({ key: 'login' }); await sees(/OPEN BROWSER/)
  expect(ran.filter(v => v[1] === 'account:login').length).toBe(2)
  await ui.press({ key: 'login-back' })
})

test('login: a link nobody used in time is said, with LOGIN there to try again', async ($, on) => {
  const { ui, sees, answer } = await first($, on)
  await ui.press({ key: 'login' }); await sees(/OPEN BROWSER/)
  answer(1)
  expect(await sees(/That link ran out/)).toMatch(/LOGIN/)
})

// entering the app after it is the sign-up test's own (login.test.tsx)
test('login: approved, the account is read, and a read that fails is said', async ($, on) => {
  const { ui, sees, answer, ran } = await first($, on)
  await ui.press({ key: 'login' }); await sees(/OPEN BROWSER/)
  answer(0)
  expect(await sees(/I could not log in: .*The server is busy/)).not.toMatch(/OPEN BROWSER/)
  expect(ran.filter(v => v[1] === 'account:show').length).toBe(2)
})
