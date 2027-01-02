import { test, expect } from 'claude-code/testing'
import { ensureCli, npmSays, resetHwPath } from '../hooks/cli'
import { APP0, draw, readsWhat } from '../hooks/app'

const EACCES = "npm error code EACCES\nnpm error syscall mkdir\nnpm error path /usr/local/lib/node_modules/@headwaters-ai\nnpm error errno -13\nnpm error Error: EACCES: permission denied, mkdir '/usr/local/lib/node_modules/@headwaters-ai'\nnpm error A complete log of this run can be found in: /x.log"
const machine = (install: any) => {
  let has = false; const said: string[] = []
  const $: any = { process: { run: async (a: string[]) => {
    const sh = a[2]!
    if (sh.includes('npm i -g')) { said.push('npm'); const r = await install(); has = r.exitCode === 0 && !r.lost; return r }
    return { exitCode: 0, stdout: sh.includes('command -v npm') ? '/n/bin/npm' : has ? '/n/bin/hwai' : 'hwai', stderr: '' }
  } } }
  resetHwPath()
  return { said, go: () => ensureCli($, async () => { said.push('installing') }) }
}
test('a first run says hwai is being installed, before npm starts, and only then', async () => {
  const m = machine(async () => ({ exitCode: 0, stdout: '', stderr: '' }))
  expect([await m.go(), m.said]).toEqual([null, ['installing', 'npm']])
  expect([await m.go(), m.said.length]).toEqual([null, 2])
})
test('an hwai older than what is needed is updated first, and a newer one is left alone', async () => {
  const at = (have: string, after: string) => {
    let v = have; const ran: string[] = []
    const $: any = { process: { run: async (a: string[]) => {
      const sh = a[2] ?? ''
      if (a[1] === '--version') return { exitCode: 0, stdout: `@headwaters-ai/cli/${v} darwin-arm64 node-v22`, stderr: '' }
      if (sh.includes('npm i -g')) { ran.push('npm'); v = after }
      return { exitCode: 0, stdout: sh.includes('command -v npm') ? '/n/bin/npm' : '/n/bin/hwai', stderr: '' }
    } } }
    resetHwPath()
    return { ran, go: () => ensureCli($, async () => undefined, '0.3.46') }
  }
  const old = at('0.3.45', '0.3.46'), stuck = at('0.3.45', '0.3.45'), same = at('0.3.46', '')
  expect([await old.go(), old.ran]).toEqual([null, ['npm']])
  expect(await stuck.go()).toContain('needs updating first')
  expect([await same.go(), same.ran]).toEqual([null, []])
})
test("an install that failed gives npm's own reason and what to run", async () => {
  expect(await machine(async () => ({ exitCode: 243, stdout: '', stderr: EACCES })).go()).toBe("I could not install hwai: EACCES: permission denied, mkdir '/usr/local/lib/node_modules/@headwaters-ai'. In a terminal, run: npm i -g @headwaters-ai/cli")
  expect(await machine(async () => { throw new Error('timed out') }).go()).toContain('took too long')
  expect(await machine(async () => ({ exitCode: 0, stdout: '', stderr: '', lost: true })).go()).toContain("can't find it")
  expect(npmSays('npm ERR! code ENOTFOUND\nnpm ERR! network request to https://registry.npmjs.org/x failed, reason: getaddrinfo ENOTFOUND')).toContain('network request to')
  expect(npmSays('')).toBe('npm gave no reason.')
})
test('before CONNECT a feed says how far back it is read and what is kept', () => {
  expect(readsWhat('connector:Gmail')).toBe("I read the last 30 days, then what's new. I keep only what bears on your goals.")
  expect(readsWhat('mail')).toContain('and the conversations you wrote in.')
  expect(readsWhat('sessions')).toContain('and what you wrote.')
  expect(readsWhat('calendar')).toBe("I read the last 30 days and the year ahead, then what's new. I keep only what bears on your goals.")
})
test("a feed's description, cut in the list, is whole on the page after it", async () => {
  const f = { feed: 'sessions', title: 'Agent sessions', blurb: 'what you typed to Claude Code and Codex on this machine', status: 'new', mode: 'read', modes: ['read'] }
  const page = async (addPick: string | null) => {
    const a: any = { ...APP0, page: 'feeds', stage: 1, feedsLoaded: true, feeds: [f], addPick, addTrust: 'some' }
    const $: any = { state: { get: async () => ({ value: a, version: 1 }), set: async () => ({ isSet: true }) }, ui: { invalidate: () => undefined }, store: { get: async () => undefined, set: async () => ({}) } }
    return (await draw($, {} as any, 62, 'ada', 0, 48)).map((r: any[]) => r.map(x => x.t).join('')).join(' ').replace(/[║\s]+/g, ' ')
  }
  expect((await page(null)).includes('on this machine')).toBe(false)
  expect((await page('sessions')).includes('What you typed to Claude Code and Codex on this machine.')).toBe(true)
})
test('BACK stands beside CONNECT on the first feed too, and goes back to the list', async () => {
  let a: any = { ...APP0, page: 'feeds', stage: 1, feedsLoaded: true, feeds: [{ feed: 'sessions', title: 'Agent sessions', blurb: 'x', status: 'new', mode: 'read', modes: ['read'] }], addPick: 'sessions', addTrust: 'some' }
  const $: any = { state: { get: async () => ({ value: a, version: 1 }), set: async (_: any, v: any) => { a = v; return { isSet: true } } }, ui: { invalidate: () => undefined }, store: { get: async () => undefined, set: async () => ({}) } }
  const row = ((await draw($, {} as any, 62, 'ada', 0, 48)) as any[][]).find(r => r.some(x => x.k === 'feed-connect'))!
  expect(row.filter(x => x.k).map(x => x.k)).toEqual(['feed-back', 'feed-connect'])
  await row.find(x => x.k === 'feed-back')!.on(); expect([a.addPick, a.page]).toEqual([null, 'feeds'])
})
test('On My Mac and iCloud say what they are, and no other does; it fits a narrow box', async () => {
  const mail = { feed: 'mail', title: 'Apple Mail', status: 'new', mode: 'read', modes: ['read'], accounts: [{ id: 'a@home.example', name: 'Home a@home.example', read: true }, { id: 'c', name: 'iCloud', read: true }, { id: 'c/one', name: 'one@cloud.example', in: 'c', read: true }, { id: 'c/two', name: 'two@cloud.example', in: 'c', read: false }, { id: 'On My Mac', name: 'On My Mac', read: true }] }
  const a: any = { ...APP0, page: 'feeds', stage: 1, feedsLoaded: true, feeds: [mail], addPick: 'mail', addTrust: 'some' }
  const $: any = { state: { get: async () => ({ value: a, version: 1 }), set: async () => ({ isSet: true }) }, ui: { invalidate: () => undefined }, store: { get: async () => undefined, set: async () => ({}) } }
  for (const cols of [110, 50]) {
    const t = (await draw($, {} as any, cols, 'ada', 0, 48)).map((r: any[]) => r.map(x => x.t).join(''))
    expect([cols, t.filter(l => l.includes('mail saved only on this Mac')).length, t.find(l => l.includes('On My Mac'))!.includes('mail saved only on this Mac')]).toEqual([cols, 1, true])
    expect(t.filter(l => l.includes("your Apple account's mail")).map(l => l.replace(/[║\s]+/g, ' ').trim())).toEqual(["✓ iCloud your Apple account's mail"])
    expect(Math.max(...t.map(l => [...l].length))).toBeLessThanOrEqual(cols)
  }
})
