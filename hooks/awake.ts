// Bringing ~me to life, after the first payment: five steps. What is done is read from the account and never kept, so
// they open at the first one left, wherever it was done. Before them, once, 'hello' says what is about to happen. Pure: nothing here reads or writes anything.
import type { Flower } from './alive'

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

/** what the account can spend on compiling: a plan with no limit, source tokens left of a plan's month, or credits at a
 *  price per million. A plan's month says when it starts again, and what credits there are beside it: the server only goes on
 *  to those once the person let it (`on`) */
type Credits = { usd: number; per: number }
export type Means = { unlimited: true } | { limit: number; left: number; resets?: string | null; credits?: Credits & { on: boolean } } | Credits
/** the plan's month as the server gives it: a limit below zero is no limit */
export const monthOf = (m: { limit: number; used: number; resets_at?: string | null }, credits?: Credits & { on: boolean }): Means =>
  m.limit < 0 ? { unlimited: true } : { limit: m.limit, left: Math.max(0, m.limit - m.used), resets: m.resets_at ?? null, ...(credits ? { credits } : {}) }
const smallest = <T extends { tokens: number }>(xs: readonly T[]): T | undefined => [...xs].sort((x, y) => x.tokens - y.tokens)[0]
/** The first texts: as many of those that wait as fit in half of what there is, in the order they came, so there is some
 *  left for the nights after. At least one that can be paid for at all. `from`: what pays for them */
export function firstTexts<T extends { tokens: number }>(wait: readonly T[], m: Means | null): { take: T[]; tokens: number; from: Means | null } {
  const all = !m || 'unlimited' in m ? Infinity : 'per' in m ? m.per > 0 ? m.usd / m.per * 1e6 : Infinity : m.left
  const take: T[] = []
  let tokens = 0
  for (const x of wait) if (tokens + x.tokens <= all / 2) { take.push(x); tokens += x.tokens }
  if (!take.length) { const one = smallest(wait); if (one && one.tokens <= all) { take.push(one); tokens = one.tokens } }
  if (!take.length && m && 'left' in m && m.credits?.on) return firstTexts(wait, { usd: m.credits.usd, per: m.credits.per })
  return { take, tokens, from: m }
}
/** how long until then, in its two largest parts: "12d 4h", "3h 20m". The server's times are UTC, said or not */
export const untilOf = (iso: string, now = Date.now()): string => {
  const m = Math.max(1, Math.ceil((Date.parse(/(?:Z|[+-]\d\d:?\d\d)$/.test(iso) ? iso : `${iso}Z`) - now) / 60_000)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60)
  return d ? `${d}d ${h}h` : h ? `${h}h ${m % 60}m` : `${m}m`
}
const exact = (n: number): string => n.toLocaleString('en-US')
const dollars = (usd: number): string => usd < 0.01 ? 'under $0.01' : `$${usd.toFixed(2)}`
/** Nothing that waits can be paid for: what the smallest needs, what there is, and the one thing that helps now. `use`: there
 *  are credits enough, and the plan only has to be let at them; `buy`: there are not. Null when nothing is short */
export function shortOf(wait: readonly { tokens: number }[], m: Means | null, now = Date.now()): { says: string; act: 'use' | 'buy' } | null {
  const one = smallest(wait)
  if (!one || !m || 'unlimited' in m || firstTexts(wait, m).take.length) return null
  const need = `~me needs at least ${exact(one.tokens)} tokens to wake`
  if ('per' in m) return { act: 'buy', says: `${need}. That costs ${dollars(one.tokens * m.per / 1e6)}, and you have $${m.usd.toFixed(2)} in credits. Buy some, and you come right back here.` }
  const c = m.credits, usd = c ? one.tokens * c.per / 1e6 : 0, use = !!c && !c.on && c.usd >= usd
  const has = `${need}, and your plan has ${exact(m.left)} left this month.${m.resets ? ` It starts again in ${untilOf(m.resets, now)}.` : ''} You can wait, or `
  return use ? { act: 'use', says: `${has}pay ${dollars(usd)} of your $${c!.usd.toFixed(2)} in credits now. Your plan then goes on with credits whenever its month is used up.` }
    : { act: 'buy', says: `${has}buy API credits and wake it now.` }
}
export const short = (n: number): string => n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n)
/** what they cost, said before it is pressed */
export const costOf = (tokens: number, m: Means | null): string => {
  if (!m) return ''
  if ('unlimited' in m) return 'included in your plan'
  if (!('per' in m)) return `of the ${short(m.limit)} your plan includes each month`
  return `costs ${dollars(tokens * m.per / 1e6)} of your $${m.usd.toFixed(2)} in credits`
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
