// The hwai CLI: everything 3rdI does on the account goes through it, so the two share one login.
import type { Hook } from 'claude-code'
import { later } from './update'
type Api = Parameters<Hook<'ui.focus'>>[0]
export type Hw = { ok: boolean; data: Record<string, unknown> | null; error: string
  /** the connection or the server gave way: worth sending again soon */
  dropped?: boolean }
const DROPPED = /Could not reach https?:|HTTP 50[234]\b|\(50[234]\)|Bad Gateway|Service Unavailable|Gateway Time-?out|ETIMEDOUT|ECONNRESET/i
// The CLI: the build with feeds (#2517) when it is installed at ~/.local/share/hwai-dev, else the
// released one. Found once per load.
let HW: string | null = null
/** forget the path found, so the next call looks again (after an update) */
export function resetHwPath() { HW = null }
export async function hwPath($: Api) {
  if (HW) return HW
  try {
    // the released CLI (0.3.2 has the feeds): on this session's PATH, else the newest one nvm installed
    const r = await $.process.run(['sh', '-c', 'command -v hwai || ls -t "$HOME"/.nvm/versions/node/*/bin/hwai 2>/dev/null | head -1 || echo hwai'], { timeoutMs: 8000 })
    const p = r.stdout.trim()
    HW = p.startsWith('/') ? p : 'hwai'
  } catch { HW = 'hwai' }
  return HW
}
/** The hwai CLI, installed with npm when it is missing. Null when it is there (or now is), else what to tell the person.
 *  `installing` is called when it has to be: that can take a minute, and the page says so. One older than `needs`
 *  (where the caller uses something newer) is updated the same way */
export async function ensureCli($: Api, installing: () => Promise<unknown> = async () => undefined, needs?: string): Promise<string | null> {
  const old = async () => {
    const v = needs && /cli\/(\d+\.\d+\.\d+)/.exec((await $.process.run([await hwPath($), '--version'], { timeoutMs: 8000 }).catch(() => null))?.stdout ?? '')?.[1]
    return !!v && later(needs, v)
  }
  if ((await hwPath($)).startsWith('/') && !(await old())) return null
  const npm = await $.process.run(['sh', '-c', 'command -v npm || ls -t "$HOME"/.nvm/versions/node/*/bin/npm 2>/dev/null | head -1'], { timeoutMs: 8000 }).catch(() => null)
  const at = npm?.stdout.trim() ?? ''
  if (!at.startsWith('/')) return 'I need Node.js 18 or newer for the hwai CLI. Install it from nodejs.org, then press this again.'
  const dir = at.replace(/\/[^/]+$/, '')
  await installing()
  const r = await $.process.run(['sh', '-c', 'export PATH="$1:$PATH"; npm i -g @headwaters-ai/cli@latest', 'sh', dir], { timeoutMs: 300_000 }).catch(() => null)
  resetHwPath()
  const by = 'In a terminal, run: npm i -g @headwaters-ai/cli'
  if (!r) return `Installing hwai took too long and was stopped. ${by}`
  if (r.exitCode !== 0) return `I could not install hwai: ${npmSays(r.stderr)} ${by}`
  if (await old()) return `hwai needs updating first. ${by}`
  return (await hwPath($)).startsWith('/') ? null : `hwai was installed, but I can't find it. ${by}`
}
/** npm's own reason, without its codes, paths and log file: the first line of its errors that is a sentence */
export function npmSays(stderr: string): string {
  const lines = stderr.replace(/\u001b\[[0-9;]*m/g, '').split('\n').map(l => /^npm (?:error|ERR!)\s*(.*)$/.exec(l.trim())?.[1]?.trim() ?? '').filter(Boolean)
  const why = lines.find(l => !/^(code|syscall|path|dest|errno|A complete log)\b/.test(l))?.replace(/^Error:\s*/, '') ?? 'npm gave no reason'
  return `${(why.length > 160 ? `${why.slice(0, 159)}…` : why).replace(/\.$/, '')}.`
}
// The server refuses a request at sign-in, before doing anything, while its database is
// briefly out; that is safe to send again once, so a blip never reaches the person.
export async function hwai($: Api, args: readonly string[], timeoutMs = 60_000, stdin?: string, as?: string): Promise<Hw> {
  const first = await hwaiOnce($, args, timeoutMs, stdin, as)
  if (first.ok || !/temporarily unavailable/i.test(first.error)) return first
  await $.clock.sleep(2000)
  return hwaiOnce($, args, timeoutMs, stdin, as)
}
/** A choice the person pressed: the state's log names them as its writer, so it is told from an agent's. */
export async function hwaiPressed($: Api, args: readonly string[]): Promise<Hw> { return hwai($, args, 60_000, undefined, 'person') }

async function hwaiOnce($: Api, args: readonly string[], timeoutMs: number, stdin?: string, as?: string): Promise<Hw> {
  let res: { exitCode: number | null; stdout: string; stderr: string; isStdoutTruncated?: boolean }
  const t0 = Date.now()
  try { res = await $.process.run([await hwPath($), ...args, '--json'], { timeoutMs, ...(stdin === undefined ? {} : { stdin }), ...(as ? { env: { HEADWATERS_AGENT: as } } : {}) }) }
  catch (e) {
    // it rejects when the command cannot start, and when it is still running at the limit
    const late = Date.now() - t0 >= timeoutMs - 500 || /time[d ]*out/i.test(String((e as Error).message)), m = Math.max(1, Math.round(timeoutMs / 60_000))
    return late ? { ok: false, data: null, dropped: stdin !== undefined, error: `That took longer than ${m} minute${m === 1 ? '' : 's'} and was stopped. Try again.` }
      : { ok: false, data: null, error: 'I could not run the hwai CLI. Install it with: npm i -g @headwaters-ai/cli' }
  }
  // only the first 4 MB of an answer reach 3rdI: a cut one is a failed read, never an empty one
  if (res.isStdoutTruncated) return { ok: false, data: null, error: 'The answer was too large to read (over 4 MB).' }
  let data: Record<string, unknown> | null = null
  try { data = JSON.parse(res.stdout) as Record<string, unknown> } catch {
    // JSON with a line of something else around it (a warning, a progress line): the object from its first { to its last }
    const i = res.stdout.indexOf('{'), j = res.stdout.lastIndexOf('}')
    if (i >= 0 && j > i) try { data = JSON.parse(res.stdout.slice(i, j + 1)) as Record<string, unknown> } catch { /* not JSON */ }
  }
  // the CLI's own message, without its "Error:" and any "(409):" status before it. A pull reports each feed in
  // feeds[]: one that stopped says why in its summary, and the command's own JSON has no error of its own
  const stopped = (data?.feeds as { ok?: boolean; summary?: string; error?: string }[] | undefined)?.find(f => f.ok === false)
  const e = data?.error ?? stopped?.summary ?? stopped?.error
  const raw = ((typeof e === 'string' ? e : (e as { message?: string } | undefined)?.message) ?? (res.stderr || res.stdout)).replace(/\u001b\[[0-9;]*m/g, '')
  // oclif puts its own errors on a line that starts with › ("› Error: Command x not found."): keep that one,
  // drop the › hint lines after it ("› See more help with --help") and stack frames
  // never a bare piece of JSON ("{", "}", "\"ok\": false,") as the reason
  const lines = raw.split('\n').map(x => x.trim()).filter(x => x && !/^at /.test(x) && !/^[{}\[\],]+$|^"[a-z_]+":/.test(x))
  const line = lines.find(x => !x.startsWith('›')) ?? lines.find(x => /^›\s*Error:/.test(x))?.replace(/^›\s*/, '') ?? 'Something went wrong.'
  const error = line.replace(/^(Error|›)\s*:?\s*/, '').replace(/^[^:]*\(\d{3}\):\s*/, '').replace(/^HTTP \d{3}:\s*/, '')
    // what 3rdI handed over was not understood ("--given: could not read …"): ours to fix, not the person's
    .replace(/^--[a-z-]+: (.*)$/, 'Something went wrong on our side. Try again. ($1)')
  return { ok: res.exitCode === 0 && !data?.error && !stopped, data, error, ...(DROPPED.test(raw) ? { dropped: true } : {}) }
}
