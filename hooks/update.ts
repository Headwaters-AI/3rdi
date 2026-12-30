// Updates: the hwai CLI from npm, and 3rdI itself from its marketplace (Headwaters-AI/3rdi). A newer one
// of either puts a banner on Home and a line on the account page; one press updates both. The banner
// says what is new: the CLI's notes from its GitHub releases, 3rdI's from the CHANGELOG.md in its repo.
import type { Hook } from 'claude-code'
import { hwPath, resetHwPath } from './cli'
type Api = Parameters<Hook<'ui.focus'>>[0]

/** one release's notes: its headline, the first sentence of each change, and each change in full */
export type Notes = { version: string; headline: string; items: string[]; full: string[] }
export type Pair = { have: string; latest: string; notes?: Notes[] }
// have: the installed plugin's version; latest: the newest published, when it could be read
export type SkillAt = { dir: string; plugin: boolean; ready: boolean; have?: string; latest?: string }
// skill: null when it is not on this machine; undefined when it was not looked for
export type Versions = { cli: Pair | null; mod: Pair | null; skill?: SkillAt | null }
/** the reference 3rdI's goal writer follows: a skill without it is too old */
export const SKILL_REF = 'references/goals-from-feeds.md'
/** the one the nightly learning follows (skill 0.0.12) */
export const LEARN_REF = 'references/learn-each-night.md'
/** the nightly look at the goals, the tools it builds, and a repository on a goal (skill 0.0.13) */
export const TEND_REF = 'references/tend-goals.md'
export const TOOL_REF = 'references/build-a-tool.md'
/** choosing what helps most now (skill 0.0.17) */
export const NEXT_REF = 'references/what-helps-most.md'
const SKILL_PLUGIN = 'headwaters-ai@headwaters-skill'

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
export const NEEDS_HWAI = '0.3.45'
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
  // the folder goes in as an argument ($1), never into the script's text
  return $.process.run(['sh', '-c', (bin ? 'export PATH="$1:$PATH"; ' : '') + script, 'sh', bin], { timeoutMs })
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
  const skill = await findSkill($)
  // the newest published skill's version, from its public repo
  if (skill?.plugin) {
    const pj = await $.process.run(['curl', '-sf', '--max-time', '15', 'https://raw.githubusercontent.com/Headwaters-AI/skill/main/.claude-plugin/plugin.json'], { timeoutMs: 20_000 }).catch(() => null)
    try { const v = String(JSON.parse(pj?.stdout ?? '{}').version ?? ''); if (v) skill.latest = v } catch { /* unread: no update offered */ }
  }
  return { cli, mod, skill }
}

/** Where the Headwaters skill is: installed by Claude Code as a plugin (preferred: it can be updated from here),
 * else by `npx skills add`. 3rdI's agents read its references from there. */
export async function findSkill($: Api): Promise<SkillAt | null> {
  const r = await sh($, 'cat "$HOME/.claude/plugins/installed_plugins.json" 2>/dev/null; echo; echo "---"; for d in "$HOME/.claude/skills/headwaters-ai" "$HOME/.agents/skills/headwaters-ai"; do [ -f "$d/SKILL.md" ] && echo "$d"; done', 20_000).catch(() => null)
  const [json = '', rest = ''] = (r?.stdout ?? '').split('\n---\n')
  let at: { dir: string; plugin: boolean } | null = null
  try {
    const all = (JSON.parse(json) as { plugins?: Record<string, { installPath?: string; version?: string }[]> }).plugins ?? {}
    // ours by its whole name; another's of the same first name only when ours is not there
    const k = all[SKILL_PLUGIN]?.length ? SKILL_PLUGIN : Object.keys(all).find(x => x.startsWith('headwaters-ai@'))
    const p = k ? all[k]?.[0]?.installPath : undefined
    if (p) at = { dir: `${p}/skills/headwaters-ai`, plugin: k === SKILL_PLUGIN, ...(all[k!]?.[0]?.version ? { have: all[k!]![0]!.version } : {}) }
  } catch { /* none installed as a plugin */ }
  if (!at) { const d = rest.split('\n').map(l => l.trim()).find(Boolean); if (d) at = { dir: d, plugin: false } }
  if (!at) return null
  const t = await $.process.run(['test', '-f', `${at.dir}/${SKILL_REF}`], { timeoutMs: 5_000 }).catch(() => null)
  return { ...at, ready: t?.exitCode === 0 }
}
/** the skill wants installing or updating */
export const skillShort = (s: SkillAt | null | undefined) => s === null || (!!s && (!s.ready || skillBehind(s)))
/** an installed plugin older than the newest published: its fixes reach 3rdI's agents only once updated */
export const skillBehind = (s: SkillAt) => !!s.have && !!s.latest && later(s.latest, s.have)

/** Update what is behind: the CLI first, then 3rdI. 3rdI's new version loads when Claude Code restarts. */
export async function runUpdate($: Api, v: Versions): Promise<{ ok: boolean; error: string }> {
  const steps: string[] = []
  // the version that was looked up and shown, not whatever is newest by then
  if (behind(v.cli)) steps.push(`npm i -g @headwaters-ai/cli@${/^\d+\.\d+\.\d+$/.test(v.cli!.latest ?? '') ? v.cli!.latest : 'latest'} >/dev/null 2>&1 || { echo "I could not update the hwai CLI: run npm i -g @headwaters-ai/cli"; exit 1; }`)
  if (behind(v.mod)) steps.push('claude plugin update 3rdi@3rdi >/dev/null 2>&1 || { echo "I could not update 3rdI: run claude plugin update 3rdi@3rdi"; exit 1; }')
  // the Headwaters skill: installed as a plugin when missing, updated when it lacks what 3rdI's agents read
  if (v.skill === null) steps.push(`{ claude plugin marketplace add Headwaters-AI/skill >/dev/null 2>&1; claude plugin install ${SKILL_PLUGIN} >/dev/null 2>&1; } || { echo "I could not install the Headwaters skill: run claude plugin install ${SKILL_PLUGIN}"; exit 1; }`)
  else if (v.skill && (!v.skill.ready || skillBehind(v.skill))) steps.push(v.skill.plugin
    ? `{ claude plugin marketplace update headwaters-skill >/dev/null 2>&1; claude plugin update ${SKILL_PLUGIN} >/dev/null 2>&1; } || { echo "I could not update the Headwaters skill: run claude plugin update ${SKILL_PLUGIN}"; exit 1; }`
    : 'npx -y skills add headwaters-ai/skill >/dev/null 2>&1 || { echo "I could not update the Headwaters skill: run npx skills add headwaters-ai/skill"; exit 1; }')
  if (!steps.length) return { ok: true, error: '' }
  const r = await sh($, steps.join('; '), 300_000).catch(() => null)
  resetHwPath()
  if (!r) return { ok: false, error: 'I could not run the update.' }
  return r.exitCode === 0 ? { ok: true, error: '' } : { ok: false, error: r.stdout.trim() || r.stderr.trim() || 'The update failed.' }
}
