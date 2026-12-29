// The chat about a proposal: which one is being discussed, and what the agent's hwai commands did to it. A chat is another way of pressing the proposal's button. Pure but for the chat it holds: no `$`.
export type Chat = {
  id: string          // the entry's lasting id (see hopper)
  state: string
  name: string        // what it says, for END CHAT's line
  mark: string        // what tells a message about it: its proposal id, or the goal's key
  btn: string         // its CHAT button
  draft?: string      // the message CHAT wrote, as it stands in the message box until it is sent
  next?: string       // the last proposal the agent made meanwhile: the one that replaces this one, if it is dismissed
}
// CHAT only writes a message: until it is sent (it may be deleted instead) nothing is being discussed
let CHAT: Chat | null = null, ASKED: Chat | null = null
export const chatOf = (): Chat | null => CHAT
export const askedOf = (): Chat | null => ASKED
export const chatting = (id: string): boolean => CHAT?.id === id
/** CHAT was pressed: its message is in the message box, not sent */
export const askChat = (c: Chat) => { ASKED = c }
/** CHAT's message is sent already: the chat is on */
export const openChat = (c: Chat) => { CHAT = c; ASKED = null }
/** the chat is over: whatever chat it is, or only the one about `id` */
export const closeChat = (id?: string) => { if (!id || CHAT?.id === id) CHAT = null; if (!id || ASKED?.id === id) ASKED = null }
/** a message went to the agent: when it is the one CHAT wrote, the chat is on; another one the person wrote (`typed`) means
 * that CHAT's was given up. True when either changed what is shown */
export const heard = (text: string, typed = false): boolean => {
  if (!ASKED) return false
  if (!text.includes(ASKED.mark)) { if (typed) ASKED = null; return typed }
  CHAT = ASKED; ASKED = null
  return true
}

/** the button's words: the ghost stands at the left and eats there, as every ghost does */
export const chatWord = (tick: number): string => `${Math.floor(tick / 2) % 2 === 0 ? 'ᗧ' : 'ᗣ'} CHATTING`

/** what one hwai command does to a state */
export type Act =
  | { act: 'accept' | 'dismiss'; id: string }                              // a proposed change, by its id
  | { act: 'propose' }
  | { act: 'write'; verb: 'add' | 'edit' | 'delete' | 'task'; key: string; parent?: string; status?: string; waits?: string; state?: string }
/** the words of each command in a shell line, quotes undone; what a here-document holds is no command */
export function commandsIn(line: string): string[][] {
  const src = line.replace(/<<-?\s*(['"]?)(\w+)\1([^\n]*)\n[\s\S]*?\n\s*\2(?=\n|$)/g, '$3').replace(/\\\n/g, ' ')
  const out: string[][] = [[]]
  let word: string | null = null, q = ''
  const end = () => { if (word !== null) out[out.length - 1]!.push(word); word = null }
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!
    if (q) {
      if (c === q) q = ''
      else if (c === '\\' && q === '"' && /["\\$`]/.test(src[i + 1] ?? '')) word += src[++i]!
      else word += c
    } else if (c === '"' || c === "'") { q = c; word ??= '' }
    else if (c === '\\' && i + 1 < src.length) word = (word ?? '') + src[++i]!
    else if (/[;|&\n()]/.test(c)) { end(); out.push([]) }
    else if (/\s/.test(c)) end()
    else word = (word ?? '') + c
  }
  end()
  return out.filter(w => w.length)
}
// what only the person does, from the command's name on: send a draft, choose what agents may do
const PERSONS = /\bfeed:release\b|\bfeed:mode\b[^\n|;&]*\b(read|drafts|full)\b|\bfeed:connect\b[^\n|;&]*--(mode|trust)\b|\bfeed:goals\b[^\n|;&]*\b(ask|settle|edit)\b|\b(feed|face):trust\b[^\n|;&]*\b(none|some|full)\b/
// programs that run what they are given as text, and those that only show, search or store it
const RUNS = /^(sh|bash|zsh|dash|fish|eval|source|\.|python[\d.]*|node|bun|deno|perl|ruby|osascript|ssh|expect)$/, TEXT = /^(echo|printf|cat|tee|grep|rg|ugrep|git|gh|sed|awk|less|head|tail|ls|find|wc|diff)$/
/** does this shell line do what only the person may? A command that names one in its text (a search, a commit message, a file
 *  being written) does not, nor does asking for its help; text handed to a program that runs it is taken as run */
export function personOnly(line: string): boolean {
  const cmds = commandsIn(line).map(w => w.slice(Math.max(0, w.findIndex(x => !/^\w+=/.test(x))))), prog = (w: string[]) => (w[0] ?? '').replace(/^.*\//, '')
  if (PERSONS.test(line) && cmds.some(w => RUNS.test(prog(w)) && !w.some(x => /^feed:|^face:/.test(x)) || w.some(x => /^(xargs|-exec|-execdir)$/.test(x)))) return true
  return cmds.some(w => {
    const at = w.findIndex(x => /^(feed|face):\w+$/.test(x))
    return at > 0 && !TEXT.test(prog(w)) && !w.includes('--help') && PERSONS.test(w.slice(at).join(' '))
  })
}
const SWITCH = new Set(['--json', '--toon', '--complete', '--release'])   // these take no value
export function actsOf(line: string): Act[] {
  return commandsIn(line).flatMap((all): Act[] => {
    const at = all.findIndex(w => !/^\w+=/.test(w)), verb = all[at + 1] ?? ''
    if (at < 0 || !/(^|\/)hwai$/.test(all[at]!) || !verb.startsWith('state:')) return []
    const flags = new Map<string, string>(), plain: string[] = []
    for (let i = at + 2; i < all.length; i++) {
      const w = all[i]!
      if (!w.startsWith('--')) { plain.push(w); continue }
      const eq = w.indexOf('=')
      if (eq > 0) flags.set(w.slice(0, eq), w.slice(eq + 1)); else flags.set(w, SWITCH.has(w) ? '' : all[++i] ?? '')
    }
    const kind = verb.slice(6)
    if (flags.has('--help')) return []
    if (kind === 'proposals') return (['accept', 'dismiss'] as const).flatMap(act => flags.get(`--${act}`) ? [{ act, id: flags.get(`--${act}`)! }] : [])
    if (kind === 'propose' || flags.has('--propose')) return [{ act: 'propose' }]
    if ((kind !== 'add' && kind !== 'edit' && kind !== 'delete' && kind !== 'task') || !plain[0]) return []
    const s = flags.get('--state-id')
    return [{ act: 'write', verb: kind, key: plain[0], parent: flags.get('--and') ?? flags.get('--or'), status: flags.get('--status'), waits: flags.get('--await'), ...(s?.startsWith('fs_') ? { state: s } : {}) }]
  })
}
/** the proposal a command's answer carries (what state:propose and --propose reply), whatever is printed round it */
export function proposedIn(text: string): Record<string, unknown> | null {
  for (let i = text.indexOf('{'); i >= 0; i = text.indexOf('\n{', i + 1)) {
    const at = text[i] === '{' ? i : i + 1
    for (let j = text.lastIndexOf('}'), tries = 0; j > at && tries < 4; j = text.lastIndexOf('}', j - 1), tries++) {
      try { const p = (JSON.parse(text.slice(at, j + 1)) as { proposal?: Record<string, unknown> }).proposal; if (p?.id) return p; break } catch { /* not all of it yet */ }
    }
  }
  return null
}
/** did it fail: the shell says so, or hwai does in its answer */
export const failedIn = (r: { isError?: boolean; text?: string }): boolean => !!r.isError || /(^|\n)\s*(›\s*)?Error:|HTTP [45]\d\d|"error"\s*:/.test(r.text ?? '')
