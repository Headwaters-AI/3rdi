// Updates: the hwai CLI from npm, and 3rdI itself from its marketplace (Headwaters-AI/3rdi). A newer one
// of either puts a banner on Home and a line on the account page; one press updates both. The banner
// says what is new: the CLI's notes from its GitHub releases, 3rdI's from the CHANGELOG.md in its repo.
import type { Hook } from 'claude-code'
import { hwPath, resetHwPath } from './cli'
type Api = Parameters<Hook<'ui.focus'>>[0]

/** one release's notes: its headline, the first sentence of each change, and each change in full */
export type Notes = { version: string; headline: string; items: string[]; full: string[] }
export type Pair = { have: string; latest: string; notes?: Notes[] }
export type Versions = { cli: Pair | null; mod: Pair | null }

const num = (v: string) => v.replace(/^v/, '').split(/[.-]/).slice(0, 3).map(n => parseInt(n, 10) || 0)
/** whether `a` is a later version than `b` */
export function later(a: string, b: string): boolean {
  const x = num(a), y = num(b)
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i]! > y[i]!
  return false
}
export const behind = (p: Pair | null | undefined) => !!p && later(p.latest, p.have)
/** The oldest hwai CLI this 3rdI works with: raise it in the release that first uses a newer CLI's feature
 * (and say so in the changelog). Each keeps its own version; this is the one link between them, as npm's
 * `engines` */
export const NEEDS_HWAI = '0.3.15'
/** the installed CLI is older than 3rdI needs */
// only once that CLI is released: asking for one npm does not have yet would offer an update that changes nothing
export const short = (p: Pair | null | undefined) => !!p && later(NEEDS_HWAI, p.have) && !later(NEEDS_HWAI, p.latest)

/** markdown to plain words: no bold, code ticks or link targets */
const plain = (t: string) => t.replace(/\*\*|__|`/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ').trim()
const firstSentence = (t: string) => { const m = t.match(/^(.+?[.!?])(\s|$)/); return m ? m[1]! : t }

/** a release's text (a headline, then `- ` changes) as Notes */
export function notesOf(version: string, body: string): Notes {
  const lines = body.split('\n')
  const items: string[] = [], full: string[] = []
  let headline = ''
  let cur = ''
  const flush = () => { if (cur) { full.push(plain(cur)); items.push(firstSentence(plain(cur))); cur = '' } }
  for (const l of lines) {
    if (/^\s*[-*]\s+/.test(l)) { flush(); cur = l.replace(/^\s*[-*]\s+/, '') }
    else if (cur && l.trim()) cur += ' ' + l.trim()
    else if (!cur && !headline && l.trim()) headline = plain(l)
  }
  flush()
  return { version: version.replace(/^v/, ''), headline, items, full }
}

/** the releases after `have` up to `latest`, newest first */
const between = (all: Notes[], p: Pair) => all.filter(n => later(n.version, p.have) && !later(n.version, p.latest)).sort((a, b) => (later(a.version, b.version) ? -1 : 1))

/** a shell script, with the folder hwai (and so npm) came from first on its PATH */
async function sh($: Api, script: string, timeoutMs: number) {
  const hw = await hwPath($)
  const bin = hw.startsWith('/') ? hw.replace(/\/[^/]+$/, '') : ''
  return $.process.run(['sh', '-c', (bin ? `export PATH="${bin}:$PATH"; ` : '') + script], { timeoutMs })
}

const MARKET = '"$HOME/.claude/plugins/marketplaces/3rdi"'
const CUT = '--- 3rdi changelog ---'

/** The installed and the newest versions, with what is new between them. 3rdI's is null where it was not
 * installed from its marketplace (a copy being worked on), and the CLI's where npm or hwai could not answer. */
export async function checkVersions($: Api): Promise<Versions> {
  let mine = ''
  try { mine = String(JSON.parse(await $.fs.read(`${$.plugin.root}/.claude-plugin/plugin.json`)).version ?? '') } catch { /* none */ }
  const r = await sh($, [
    'printf "cli-have %s\\n" "$(hwai --version 2>/dev/null | head -1 | sed -E \'s#^[^/]*/[^/]*/([^ ]+).*#\\1#\')"',
    'printf "cli-latest %s\\n" "$(npm view @headwaters-ai/cli version 2>/dev/null)"',
    `if [ -d ${MARKET} ]; then claude plugin marketplace update 3rdi >/dev/null 2>&1; printf "mod-latest %s\\n" "$(sed -nE 's/.*"version" *: *"([^"]+)".*/\\1/p' ${MARKET}/.claude-plugin/plugin.json | head -1)"; echo "${CUT}"; cat ${MARKET}/CHANGELOG.md 2>/dev/null; fi`,
  ].join('; '), 120_000).catch(() => null)
  const [head = '', log = ''] = (r?.stdout ?? '').split(CUT + '\n')
  const got = new Map(head.split('\n').map(l => l.split(' ')).filter(p => p[1]).map(p => [p[0]!, p[1]!.trim()]))
  const cliHave = got.get('cli-have'), cliLatest = got.get('cli-latest'), modLatest = got.get('mod-latest')
  const cli: Pair | null = cliHave && cliLatest ? { have: cliHave, latest: cliLatest } : null
  const mod: Pair | null = mine && modLatest ? { have: mine, latest: modLatest } : null
  // the CLI's notes: its GitHub releases (a public repo, so no sign-in)
  if (cli && behind(cli)) {
    const rel = await $.process.run(['curl', '-sf', '--max-time', '20', 'https://api.github.com/repos/Headwaters-AI/cli/releases?per_page=30'], { timeoutMs: 25_000 }).catch(() => null)
    try {
      const list = JSON.parse(rel?.stdout ?? '[]') as { tag_name?: string; body?: string }[]
      cli.notes = between(list.filter(x => x.tag_name).map(x => notesOf(x.tag_name!, x.body ?? '')), cli)
    } catch { /* no notes */ }
  }
  // 3rdI's: each `## <version>` section of its CHANGELOG.md
  if (mod && behind(mod) && log.trim()) {
    const secs = log.split(/^## /m).slice(1).map(s => { const nl = s.indexOf('\n'); return notesOf(s.slice(0, nl).trim(), s.slice(nl + 1)) })
    mod.notes = between(secs, mod)
  }
  return { cli, mod }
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
