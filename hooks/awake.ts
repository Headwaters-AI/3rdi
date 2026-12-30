// Bringing ~me to life, after the first payment: five steps. What is done is read from the account and never kept, so
// they open at the first one left, wherever it was done. Before them, once, 'hello' says what is about to happen. Pure: nothing here reads or writes anything.
import type { Flower } from './alive'

/** the plan's month as the server gives it: a limit below zero is no limit */
export const monthOf = (m: { limit: number; used: number }): Means => m.limit < 0 ? { unlimited: true } : { limit: m.limit, left: Math.max(0, m.limit - m.used) }
export type Step = 'hello' | 'purpose' | 'slogan' | 'feeds' | 'learn' | 'live' | 'wake'
export const STEPS: readonly Step[] = ['purpose', 'feeds', 'learn', 'live', 'wake']
/** which of the five it is, 0 for the hello before them: the slogan is what the first asks for when the purpose is left open */
export const numberOf = (s: Step): number => STEPS.indexOf(s === 'slogan' ? 'purpose' : s) + 1
export const before = (s: Step): Step | null => s === 'slogan' ? 'purpose' : STEPS[numberOf(s) - 2] ?? null

/** what ~me has: a line on its card, how many feeds, whether its agent sessions or a folder are read, how live it is, and whether anything was ever compiled */
export type Has = { line: boolean; feeds: number; learns: boolean; trust: string; woken: boolean }
/** the first step left; null once ~me is awake, whatever was passed over on the way */
export const stepLeft = (h: Has): Step | null => h.woken ? null : !h.line ? 'purpose' : h.feeds < 2 ? 'feeds' : !h.learns ? 'learn' : h.trust !== 'some' && h.trust !== 'full' ? 'live' : 'wake'

/** "a baker", "I'm a baker." and "I am a baker" are one purpose: I am a baker */
export const iAm = (t: string): string => { const x = t.trim().replace(/\s+/g, ' ').replace(/^i(?:\s+am|['’]m)\s+/i, '').replace(/[.\s]+$/, ''); return x ? `I am ${x}` : '' }

const LEVELS: Record<string, number> = { none: 1, some: 2, full: 3 }
/** the flower of a step: `things` to learn from so far */
export function flowerOf(s: Step, things: number, trust: string): Flower {
  const levels = s === 'live' || s === 'wake' ? LEVELS[trust] ?? 1 : 1, more = Math.min(1, things / 6)
  const [grown, mask] = ({ hello: [0.12, 0], purpose: [0.12, 0], slogan: [0.38, 0], feeds: [0.52 + 0.24 * more, 0.25 + 0.4 * more], learn: [0.76 + 0.1 * more, 0.55 + 0.17 * more], live: [0.85 + 0.05 * levels, 0.8 + 0.05 * levels], wake: [1, 1] } as Record<Step, [number, number]>)[s]
  return { things, levels, grown, mask }
}

/** what the account can spend on compiling: a plan with no limit, source tokens left of a plan's month, or credits at a price per million */
export type Means = { unlimited: true } | { limit: number; left: number } | { usd: number; per: number }
/** The first texts: as many of those that wait as fit in half of what there is, in the order they came, so there is some
 *  left for the nights after. At least one that can be paid for at all. */
export function firstTexts<T extends { tokens: number }>(wait: readonly T[], m: Means | null): { take: T[]; tokens: number } {
  const all = !m || 'unlimited' in m ? Infinity : 'per' in m ? m.per > 0 ? m.usd / m.per * 1e6 : Infinity : m.left
  const take: T[] = []
  let tokens = 0
  for (const x of wait) if (tokens + x.tokens <= all / 2) { take.push(x); tokens += x.tokens }
  if (!take.length) { const one = [...wait].sort((x, y) => x.tokens - y.tokens)[0]; if (one && one.tokens <= all) { take.push(one); tokens = one.tokens } }
  return { take, tokens }
}
export const short = (n: number): string => n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n)
/** what they cost, said before it is pressed */
export const costOf = (tokens: number, m: Means | null): string => {
  if (!m) return ''
  if ('unlimited' in m) return 'included in your plan'
  if (!('per' in m)) return `of the ${short(m.limit)} your plan includes each month`
  const usd = tokens * m.per / 1e6
  return `costs ${usd < 0.01 ? 'under $0.01' : `$${usd.toFixed(2)}`} of your $${m.usd.toFixed(2)} in credits`
}

/** Things side by side over the whole width: local feeds at the left edge, plugins in columns out to the right edge, and
 *  between the two always more room than between columns. The plugins stand as high as the local feeds, higher only when
 *  the columns are used up, and in pages only past `most`. */
export function spread(wide: number, local: { n: number; w: number }, theirs: { n: number; w: number }, most: number): { a: number; b: number; gap: number; cols: number; high: number } {
  const b = Math.min(theirs.w, Math.max(8, wide - local.w - 3)), fits = Math.max(1, Math.floor((wide - local.w - 16 + 6) / (b + 6)))
  const high = Math.max(1, Math.min(most, Math.max(local.n, Math.ceil(theirs.n / fits)))), cols = Math.max(1, Math.ceil(Math.min(theirs.n, high * fits) / high))
  const free = Math.max(2, wide - local.w - cols * b), gap = Math.floor(free / (cols - 1 + 2.5))
  return { a: local.w + free - gap * (cols - 1), b, gap, cols, high }
}
