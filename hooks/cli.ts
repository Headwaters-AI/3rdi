// The hwai CLI: everything 3rdI does on the account goes through it, so the two share one login.
import type { Hook } from 'claude-code'
type Api = Parameters<Hook<'ui.focus'>>[0]
export type Hw = { ok: boolean; data: Record<string, unknown> | null; error: string }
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
export async function hwai($: Api, args: readonly string[], timeoutMs = 60_000, stdin?: string): Promise<Hw> {
  let res: { exitCode: number | null; stdout: string; stderr: string }
  try { res = await $.process.run([await hwPath($), ...args, '--json'], stdin === undefined ? { timeoutMs } : { timeoutMs, stdin }) }
  catch { return { ok: false, data: null, error: 'The hwai CLI could not be run. Install it with: npm i -g @headwaters-ai/cli' } }
  let data: Record<string, unknown> | null = null
  try { data = JSON.parse(res.stdout) as Record<string, unknown> } catch { /* not JSON */ }
  // the CLI's own message, without its "Error:" and any "(409):" status before it
  const e = data?.error
  const raw = ((typeof e === 'string' ? e : (e as { message?: string } | undefined)?.message) ?? (res.stderr || res.stdout)).replace(/\u001b\[[0-9;]*m/g, '')
  const line = raw.split('\n').map(x => x.trim()).filter(x => x && !x.startsWith('›') && !/^at /.test(x))[0] ?? 'Something went wrong.'
  const error = line.replace(/^(Error|›)\s*:?\s*/, '').replace(/^[^:]*\(\d{3}\):\s*/, '').replace(/^HTTP \d{3}:\s*/, '')
  return { ok: res.exitCode === 0 && !data?.error, data, error }
}
