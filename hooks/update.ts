// Updates: the hwai CLI from npm, and 3rdI itself from its marketplace (Headwaters-AI/3rdi). A newer one
// of either puts a banner on Home and a line on the account page; one press updates both.
import type { Hook } from 'claude-code'
import { hwPath, resetHwPath } from './cli'
type Api = Parameters<Hook<'ui.focus'>>[0]

export type Pair = { have: string; latest: string }
export type Versions = { cli: Pair | null; mod: Pair | null }

const num = (v: string) => v.split(/[.-]/).slice(0, 3).map(n => parseInt(n, 10) || 0)
/** whether `a` is a later version than `b` */
export function later(a: string, b: string): boolean {
  const x = num(a), y = num(b)
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i]! > y[i]!
  return false
}
export const behind = (p: Pair | null) => !!p && later(p.latest, p.have)

/** a shell script, with the folder hwai (and so npm) came from first on its PATH */
async function sh($: Api, script: string, timeoutMs: number) {
  const hw = await hwPath($)
  const bin = hw.startsWith('/') ? hw.replace(/\/[^/]+$/, '') : ''
  return $.process.run(['sh', '-c', (bin ? `export PATH="${bin}:$PATH"; ` : '') + script], { timeoutMs })
}

const MARKET = '"$HOME/.claude/plugins/marketplaces/3rdi"'

/** The installed and the newest versions. 3rdI's is null where it was not installed from its marketplace
 * (a copy being worked on), and the CLI's where npm or hwai could not answer. */
export async function checkVersions($: Api): Promise<Versions> {
  let mine = ''
  try { mine = String(JSON.parse(await $.fs.read(`${$.plugin.root}/.claude-plugin/plugin.json`)).version ?? '') } catch { /* none */ }
  const r = await sh($, [
    'printf "cli-have %s\\n" "$(hwai --version 2>/dev/null | head -1 | sed -E \'s#^[^/]*/[^/]*/([^ ]+).*#\\1#\')"',
    'printf "cli-latest %s\\n" "$(npm view @headwaters-ai/cli version 2>/dev/null)"',
    `if [ -d ${MARKET} ]; then claude plugin marketplace update 3rdi >/dev/null 2>&1; printf "mod-latest %s\\n" "$(sed -nE 's/.*"version" *: *"([^"]+)".*/\\1/p' ${MARKET}/.claude-plugin/plugin.json | head -1)"; fi`,
  ].join('; '), 120_000).catch(() => null)
  const got = new Map((r?.stdout ?? '').split('\n').map(l => l.split(' ')).filter(p => p[1]).map(p => [p[0]!, p[1]!.trim()]))
  const cliHave = got.get('cli-have'), cliLatest = got.get('cli-latest'), modLatest = got.get('mod-latest')
  return {
    cli: cliHave && cliLatest ? { have: cliHave, latest: cliLatest } : null,
    mod: mine && modLatest ? { have: mine, latest: modLatest } : null,
  }
}

/** Update what is behind: the CLI first, then 3rdI. 3rdI's new version loads when Claude Code restarts. */
export async function runUpdate($: Api, v: Versions): Promise<{ ok: boolean; error: string }> {
  const steps: string[] = []
  if (behind(v.cli)) steps.push('npm i -g @headwaters-ai/cli@latest >/dev/null 2>&1 || { echo "Could not update the hwai CLI: run npm i -g @headwaters-ai/cli"; exit 1; }')
  if (behind(v.mod)) steps.push('claude plugin update 3rdi@3rdi >/dev/null 2>&1 || { echo "Could not update 3rdI: run claude plugin update 3rdi@3rdi"; exit 1; }')
  if (!steps.length) return { ok: true, error: '' }
  const r = await sh($, steps.join('; '), 300_000).catch(() => null)
  resetHwPath()
  if (!r) return { ok: false, error: 'The update could not be run.' }
  return r.exitCode === 0 ? { ok: true, error: '' } : { ok: false, error: r.stdout.trim() || r.stderr.trim() || 'The update failed.' }
}
