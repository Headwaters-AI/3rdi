import { test, expect } from 'claude-code/testing'
import { ensureCli, npmSays, resetHwPath } from '../hooks/cli'
import { readsWhat } from '../hooks/app'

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
test("an install that failed gives npm's own reason and what to run", async () => {
  expect(await machine(async () => ({ exitCode: 243, stdout: '', stderr: EACCES })).go()).toBe("hwai could not be installed: EACCES: permission denied, mkdir '/usr/local/lib/node_modules/@headwaters-ai'. In a terminal, run: npm i -g @headwaters-ai/cli")
  expect(await machine(async () => { throw new Error('timed out') }).go()).toContain('took too long')
  expect(await machine(async () => ({ exitCode: 0, stdout: '', stderr: '', lost: true })).go()).toContain("can't find it")
  expect(npmSays('npm ERR! code ENOTFOUND\nnpm ERR! network request to https://registry.npmjs.org/x failed, reason: getaddrinfo ENOTFOUND')).toContain('network request to')
  expect(npmSays('')).toBe('npm gave no reason.')
})
test('before CONNECT a feed says how far back it is read and what is kept', () => {
  expect(readsWhat('connector:Gmail')).toBe("Reads the last 30 days, then what's new. Keeps only what bears on your goals.")
  expect(readsWhat('mail')).toContain('and the conversations you wrote in.')
  expect(readsWhat('calendar')).toContain('and what you wrote.')
})
