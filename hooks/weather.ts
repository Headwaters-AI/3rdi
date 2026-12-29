// What moves on Home's map: rain from each feed that syncs, falling through the clouds and rippling them, and the
// ghost that leaves SPAWN AGENT for its step. Pure but for what it remembers of rain already falling: no `$`.
import { cloud, reseed, SHADES, type Air } from './sky'

export const mix = (a: string, b: string, k: number): string => {
  const p = (s: string) => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b)
  return `#${A.map((v, i) => Math.round(v + (B[i]! - v) * Math.max(0, Math.min(1, k))).toString(16).padStart(2, '0')).join('')}`
}
const rnd = (s: string, k: number): number => {
  let h = 2166136261 ^ k
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16
  return (h >>> 0) / 4294967296
}

// ---- rain
export const WET = '#e4eef1'
const EVERY = 110, ROW_MS = 62, RIPPLE = 1100, REACH = 5
/** a feed that rains: the columns of its button, since when, and until when once it has stopped */
type Cloud = { x: number; w: number; from: number; to: number | null }
/** one drop: where it leaves, where it lands, and when it left */
export type Drop = { id: number; x0: number; x1: number; y: number; at: number }
const RAIN = new Map<string, Cloud>()
let AIMED: Drop[] = [], NEXT_ID = 1, WIDE = 0
const GLOW = new Map<string, number>()
export const GLOW_MS = 2400
const fallOf = (d: Drop) => Math.max(1, d.y) * ROW_MS

export const clearWeather = () => { RAIN.clear(); AIMED = []; GLOW.clear() }
/** the feeds syncing now, by where their buttons are: one that is no longer named stops, its last drops still land */
export function rainFrom(feeds: readonly { id: string; x: number; w: number }[], now: number) {
  for (const f of feeds) { const c = RAIN.get(f.id); RAIN.set(f.id, { x: f.x, w: f.w, from: c && c.to === null ? c.from : now, to: null }) }
  for (const [id, c] of RAIN) if (!feeds.some(f => f.id === id)) {
    if (c.to === null) c.to = now
    else if (now - c.to > 8000) RAIN.delete(id)
  }
}
/** something was found for a goal, whose middle is at x, y: the last drops fall on it and it glows */
export function landOn(goal: string, x: number, y: number, now: number) {
  const from = [...RAIN.values()], n = 9
  for (let i = 0; i < n; i++) {
    const c = from[i % Math.max(1, from.length)]
    AIMED.push({ id: NEXT_ID++ + 5000, x0: c ? c.x + rnd(goal, i) * c.w : x + (rnd(goal, i) - 0.5) * 20, x1: x + (rnd(goal, i + 40) - 0.5) * 12, y: Math.max(1, Math.round(y + (rnd(goal, i + 80) - 0.5) * 4)), at: now + i * 70 })
  }
  GLOW.set(goal, now + Math.max(1, y) * ROW_MS)
}
/** how much a goal glows now, 0 to 1 */
export const glowOf = (goal: string, now: number): number => {
  const t = GLOW.get(goal)
  return t === undefined || now < t || now > t + GLOW_MS ? 0 : Math.sin(Math.PI * Math.min(1, (now - t) / GLOW_MS))
}
/** how lit the button of a feed that syncs is now, 0 to 1: it breathes */
export const breath = (now: number): number => (1 - Math.cos((now % 1800) / 1800 * 2 * Math.PI)) / 2
/** the drops in the air or rippling now, over a map w by h */
export function dropsAt(now: number, w: number, h: number): Drop[] {
  const out: Drop[] = [], life = h * ROW_MS + RIPPLE
  for (const [id, c] of RAIN) {
    const last = c.to ?? now
    for (let n = Math.max(0, Math.ceil((now - life - c.from) / EVERY)); c.from + n * EVERY <= Math.min(now, last); n++) {
      const seed = `${id}:${c.from}`, x0 = c.x + rnd(seed, n * 4) * c.w
      // it fans out as it falls, so one feed's rain reaches the map on both sides of its button
      const x1 = x0 + (rnd(seed, n * 4 + 1) + rnd(seed, n * 4 + 2) - 1) * w * 0.85
      out.push({ id: 7 + Math.floor(rnd(seed, n * 4 + 3) * 4000), x0, x1: Math.max(0, Math.min(w - 1, x1)), y: Math.round(2 + rnd(seed, n * 4 + 9) * (h - 3)), at: c.from + n * EVERY })
    }
  }
  AIMED = AIMED.filter(d => now - d.at < fallOf(d) + RIPPLE)
  return [...out, ...AIMED.filter(d => d.at <= now)].filter(d => now - d.at < fallOf(d) + RIPPLE)
}
/** is anything falling, rippling or glowing: the map is then drawn more often */
export const raining = (now: number): boolean =>
  [...RAIN.values()].some(c => c.to === null || now - c.to < 60 * ROW_MS + RIPPLE) || AIMED.length > 0 || [...GLOW.values()].some(t => now < t + GLOW_MS)

/** plain rain from a cloud over a clear sky, w by h: where a drop is now, and how bright */
export function shower(now: number, w: number, h: number): Map<number, Required<Wet>> {
  const out = new Map<number, Required<Wet>>(), step = Math.max(40, 5400 / w), fall = 80
  for (let n = Math.floor((now - (h + 4) * fall) / step); n * step <= now; n++) {
    const x = Math.floor(rnd('shower', n) * w), y = Math.floor((now - n * step) / fall), end = h - Math.floor(rnd('lands', n) * 3)
    for (let i = 0; i < 4; i++) if (y - i >= 0 && y - i < end) out.set((y - i) * w + x, { ch: '⡇⠇⠃⠁'[i]!, k: 1 - i * 0.24 })
  }
  return out
}
export type Wet = { ch?: string; k: number }
/** what the rain does to each cell of a window w by h whose corner on the map is at ox, oy */
export function wetCells(now: number, w: number, h: number, ox: number, oy: number): Map<number, Wet> {
  const out = new Map<number, Wet>()
  WIDE = w
  const put = (x: number, y: number, v: Wet) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return
    const at = y * w + x, had = out.get(at)
    if (!had || v.ch && !had.ch || v.k > had.k && !had.ch) out.set(at, v)
  }
  for (const d of dropsAt(now, w, h)) {
    const age = now - d.at, fall = fallOf(d)
    if (age < fall) {
      const y = age / ROW_MS
      for (let i = 0; i < 4; i++) { const r = Math.floor(y) - i; if (r >= 0) put(Math.round(d.x0 + (d.x1 - d.x0) * (r / d.y)), r, { ch: '⡇⠇⠃⠁'[i]!, k: 1 - i * 0.24 }) }
      continue
    }
    const t = (age - fall) / RIPPLE, R = t * REACH, X = Math.round(d.x1)
    for (let dy = -Math.ceil(R); dy <= Math.ceil(R); dy++) for (let dx = -Math.ceil(R * 2.1); dx <= Math.ceil(R * 2.1); dx++) {
      const far = Math.hypot(dx / 2.1, dy), x = X + dx, y = d.y + dy
      if (far > R + 0.6 || x < 0 || y < 0 || x >= w || y >= h) continue
      reseed(ox + x, oy + y, d.id)                                       // what it has passed over is another cloud
      const k = (1 - Math.abs(far - R)) * (1 - t)
      if (k > 0.06) put(x, y, { k })
    }
  }
  return out
}
/** sky as `air` gives it, wet where the rain is */
export const wetAir = (wet: Map<number, Wet>, x: number, y: number, n: number, ox: number, oy: number): Air[] => {
  const out: Air[] = []
  for (let i = 0; i < n; i++) {
    const c = cloud(ox + x + i, oy + y), v = wet.get(y * WIDE + x + i)
    const ch = v?.ch ?? (v && c.ch === ' ' ? '⠂' : c.ch), color = v ? mix(SHADES[c.shade]!, WET, Math.round(v.k * 8) / 8) : SHADES[c.shade]!, last = out[out.length - 1]
    if (last && (last.color === color || ch === ' ')) last.text += ch; else out.push({ text: ch, color })
  }
  return out
}

// ---- the ghost's way
export type Spot = { x: number; y: number }
/** the cheapest way over a map w by h; `cost` of entering a cell (a row counts as two columns: a cell is tall) */
export function wayTo(w: number, h: number, from: Spot, to: Spot, cost: (x: number, y: number) => number): Spot[] {
  const dist = new Float64Array(w * h).fill(Infinity), back = new Int32Array(w * h).fill(-1), heap: [number, number][] = []
  const push = (d: number, i: number) => { heap.push([d, i]); let c = heap.length - 1; while (c) { const p = (c - 1) >> 1; if (heap[p]![0] <= heap[c]![0]) break; [heap[p], heap[c]] = [heap[c]!, heap[p]!]; c = p } }
  const pop = () => {
    const top = heap[0]!, last = heap.pop()!
    if (heap.length) { heap[0] = last; let p = 0; for (;;) { let c = 2 * p + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1]![0] < heap[c]![0]) c++; if (heap[p]![0] <= heap[c]![0]) break; [heap[p], heap[c]] = [heap[c]!, heap[p]!]; p = c } }
    return top
  }
  const s = from.y * w + from.x, e = to.y * w + to.x
  dist[s] = 0; push(0, s)
  while (heap.length) {
    const [d, i] = pop()
    if (i === e) break
    if (d > dist[i]!) continue
    const x = i % w, y = (i - x) / w
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const X = x + dx, Y = y + dy
      if (X < 0 || Y < 0 || X >= w || Y >= h) continue
      const j = Y * w + X, n = d + (dy ? 2 : 1) * cost(X, Y)
      if (n < dist[j]!) { dist[j] = n; back[j] = i; push(n, j) }
    }
  }
  const out: Spot[] = []
  for (let i = e; i !== -1; i = back[i]!) out.push({ x: i % w, y: Math.floor(i / w) })
  return out.reverse()
}
/** how long the way takes: a row takes as long as two columns, all of it between a second and a half and three seconds */
export const flightMs = (way: readonly Spot[]): number => Math.max(1500, Math.min(3000, way.reduce((n, p, i) => n + (i && p.y !== way[i - 1]!.y ? 2 : 1), 0) * 34))
/** which place of the way it is at, `t` from 0 to 1 */
export const alongAt = (way: readonly Spot[], t: number): number => {
  const total = way.reduce((n, p, i) => n + (i && p.y !== way[i - 1]!.y ? 2 : 1), 0), want = Math.max(0, Math.min(1, t)) * total
  let n = 0
  for (let i = 0; i < way.length; i++) { n += i && way[i]!.y !== way[i - 1]!.y ? 2 : 1; if (n >= want) return i }
  return way.length - 1
}
export const SPREAD_MS = 700

// ---- a goal is made bite by bite: two cells at a time, each turned from cloud into what the goal has there
export const BITE_MS = 72
export type Bite = Spot & { eats: Spot[] }
/** bites in their order as places to be at, one after another; a gap between two is crossed, not jumped */
export const stepsOf = (bites: readonly Spot[][], w: number): Bite[] => {
  const out: Bite[] = []
  for (const eats of bites) {
    const p = { x: Math.min(w - 2, eats[0]!.x), y: eats[0]!.y }, was = out[out.length - 1]
    const n = was ? Math.min(6, Math.max(1, Math.round(Math.hypot((was.x - p.x) / 2, was.y - p.y)))) : 1
    for (let i = 1; i < n; i++) out.push({ x: Math.round(was!.x + (p.x - was!.x) * i / n), y: Math.round(was!.y + (p.y - was!.y) * i / n), eats: [] })
    out.push({ ...p, eats })
  }
  return out
}
/** the way over a goal's cells as a typewriter's: the first row left to right, the one below right to left, and so on */
export const typed = (cells: readonly Spot[], w: number): Bite[] => {
  const rows = new Map<number, number[]>()
  for (const c of cells) rows.set(c.y, [...(rows.get(c.y) ?? []), c.x])
  return stepsOf([...rows].sort((p, q) => p[0] - q[0]).flatMap(([y, xs], i) => {
    const x0 = Math.min(...xs), by = new Map<number, Spot[]>()
    for (const x of xs.sort((p, q) => p - q)) { const k = (x - x0) >> 1; by.set(k, [...(by.get(k) ?? []), { x, y }]) }
    const row = [...by].sort((p, q) => p[0] - q[0]).map(x => x[1])
    return i % 2 ? row.reverse() : row
  }), w)
}
