// The chat about a proposal: which one is being discussed, whether the agent is at work on it now, and what its hwai
// commands did to it. A chat is another way of pressing the proposal's button. Pure but for the chat it holds: no `$`.
export type Chat = {
  id: string          // the entry's lasting id (see hopper)
  state: string
  name: string        // what it says, for END CHAT's line
  text: string        // what CHAT put in the message box
  mark: string        // what tells a message about it: its proposal id, or the goal's key
  btn: string         // its CHAT button
  sent?: boolean      // the message was sent
  busy?: boolean      // the agent is at work on its answer
  next?: string       // the last proposal the agent made meanwhile: the one that replaces this one, if it is dismissed
}
let CHAT: Chat | null = null
export const chatOf = (): Chat | null => CHAT
export const chatting = (id: string): boolean => CHAT?.id === id
export const openChat = (c: Chat) => { CHAT = c }
/** the chat is over: whatever chat it is, or only the one about `id` */
export const closeChat = (id?: string) => { if (!id || CHAT?.id === id) CHAT = null }
/** a message went to the agent */
export const heard = (text: string): boolean => {
  if (!CHAT) return false
  if (text.includes(CHAT.mark)) CHAT.sent = true
  if (CHAT.sent) CHAT.busy = true
  return !!CHAT.sent
}
export const rested = (): boolean => { const was = !!CHAT?.busy; if (CHAT) CHAT.busy = false; return was }

const WORD = [...'ᗣ CHATTING']
/** the button's words: at work, the ghost goes left and right through them, over a letter or two at a time */
export const chatWord = (busy: boolean, tick: number): string => {
  if (!busy) return WORD.join('')
  const last = WORD.length - 1, i = tick % (2 * last), at = i <= last ? i : 2 * last - i, out = [' ', ...WORD.slice(1)]
  out[at] = tick % 2 ? 'ᗣ' : 'ᗧ'
  if (tick % 2 === 0 && at < last) out[at + 1] = ' '
  return out.join('')
}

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
