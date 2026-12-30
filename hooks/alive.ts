// ~me's flower while it is brought to life (awake.ts): one brown flower out of the ground the words stand in. Each thing
// ~me may learn from is one petal and one colour on its mask, and LIVE multiplies the petals. What opens, opens on the
// page; on EDIT and AUTO the mask's colours drift, as it goes on learning. Drawn from the time alone, for any window.
import { blend, clamp, hash, mix, type Frame } from './grows/scene'
import { FACE } from './grows/shapes'
import { fill, GREEN, LILAC, patch, ROSE, VIOLET } from './goals/stage'
import { pack, SCENES, TOP, type Part } from './grows'
import { CLOCK } from './film'

/** how much ~me has to learn from, the petals LIVE gives each (1 to 3), how far grown and how clear its mask is, 0 to 1 */
export type Flower = { things: number; levels: number; grown: number; mask: number }
/** the page's rows it has, and the row of them its ground begins on: the same on every step, unless the words need the room */
export type Bed = { w: number; h: number; edge: number }

const BG = 0x1c262a, BROWN = 0xb08d7a, CREAM = 0xf0dfd2, DARK = 0x6f5a50, RINGS = [0xb08d7a, 0x8c6652, 0xcfa68e], WHITE = 0xf2f2f2
/** the colours it earns, one for each thing it learns from. Never yellow, which means a person is needed */
export const EARNED: readonly number[] = [GREEN, ROSE, 0x86b9c9, 0xe2917c, VIOLET, 0xa9c48a, LILAC]
const MOST = 24, SOIL = 3
export const petalsOf = (f: Flower): number => f.things ? Math.min(f.things, Math.floor(MOST / f.levels)) * f.levels : 0
/** where it stands: how much ground is under its edge, and how many of its rows are off the top of the page */
export const standing = ({ h, edge }: Bed) => { const soil = Math.max(SOIL, h - edge); return { soil, off: Math.max(0, edge + soil - h) } }

// the mask is large patches: each has its place among the colours, and is brown until that one is earned
const SEEDS = Array.from({ length: 21 }, (_, i): [number, number] => [((i * 0.618) % 1) - 0.5, (Math.floor(i / 3) + 0.2 + 0.6 * hash(i, 3, 45)) / 7 * 1.3 - 0.65])

/** its shape, dot by dot, all but the mask: drawn again only when something of it changes */
type Shape = { key: string; ink: Int32Array; cy: number; r0: number }
let shape: Shape | null = null
/** `opened`: how far each petal is out, 0 to 1 */
function shapeOf(f: Flower, bed: Bed, petals: number, opened: (p: number) => number): Shape {
  const key = JSON.stringify([f, bed, petals, Array.from({ length: petals }, (_, p) => Math.round(opened(p) * 40))])
  if (shape?.key === key) return shape
  const { soil } = standing(bed), rows = bed.edge, w = bed.w * 2, tall = rows * 4, h = tall + soil * 4, mid = w / 2, ink = new Int32Array(w * h).fill(-1)
  const put = (x: number, y: number, c: number) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) ink[y * w + x] = c }
  const level = (x: number) => tall + 1 + 7 * ((x - mid) / mid) ** 2 + 1.6 * Math.sin(x * 0.11) + 1.2 * Math.sin(x * 0.037 + 2)
  const R = Math.min(tall * 0.43, 48, mid * 0.8) * mix(0.3, 1, f.grown), r0 = R * 0.46
  const cy = Math.min(tall - R * 0.95, Math.max(mix(tall - R - 6, R + 5, f.grown), tall + soil * 4 - bed.h * 4 + R * 1.06 + 1))
  const bend = (y: number) => 3.5 * Math.sin((y - cy) / Math.max(1, tall - cy) * Math.PI) * f.grown
  // the stem and its two leaves
  const thick = mix(1.2, 2.6, f.grown)
  for (let y = cy + (petals ? r0 * 1.1 : 0); y < level(mid) + 3; y++) for (let u = -thick; u <= thick; u++) put(mid + bend(y) + u, y, blend(BROWN, DARK, 0.35 + 0.4 * (u / thick)))
  const leaf = (at: number, side: number, long: number) => {
    for (let i = 0; i < long; i++) { const k = i / long, t = long * 0.17 * Math.sin(Math.PI * k ** 0.8); for (let v = -t; v <= t; v++) if (Math.abs(v) > 0.55 || k > 0.86) put(mid + bend(at) + side * (thick + i), at - long * 0.42 * k ** 1.3 + v, patch(BROWN, i / long, v / long + side, 4, 0.25)) }
  }
  leaf(mix(tall - 5, tall - 9, f.grown), 1, mix(11, 26, f.grown)); leaf(mix(tall - 9, tall - 16, f.grown), -1, mix(8, 21, f.grown))
  if (!petals) {          // still shut: two halves of a bud, a seam between them
    for (let y = -R * 1.05; y <= R * 0.8; y++) { const v = (y + R * 1.05) / (R * 1.85), half = R * 0.62 * Math.sin(Math.PI * v ** 0.72) ** 0.85; for (let x = -half; x <= half; x++) if (Math.abs(x - R * 0.16 * Math.sin(v * 5)) > 0.8) put(mid + x, cy + y, patch(BROWN, x / R / 2, y / R / 2, 4, 0.18)) }
  } else {
    // round one middle, evenly, none over another, so they can be counted; the rings differ in length and shade
    const base = r0 * 1.2
    for (let p = 0; p < petals; p++) {
      const ring = p % f.levels, full = R * (f.levels > 1 && ring ? 0.98 - 0.08 * (ring - 1) : 1.06), long = base + (full - base) * opened(p)
      if (long < base + 1) continue
      const a = -Math.PI / 2 + p * 2 * Math.PI / petals, cos = Math.cos(a), sin = Math.sin(a), wide = Math.min(full * 0.34, full * 0.7 * Math.sin(Math.PI / Math.max(3, petals)) - 0.6)
      for (let y = -Math.ceil(long); y <= long; y++) for (let x = -Math.ceil(long); x <= long; x++) {
        const along = x * cos + y * sin, k = (along - base) / (long - base)
        if (k < 0 || k > 1) continue
        const across = Math.abs(y * cos - x * sin)
        if (across > wide * Math.min(1, 0.55 + k) * Math.sqrt(1 - clamp((k - 0.55) / 0.45) ** 2) || across < 0.6 && k < 0.72) continue      // its one vein is dark
        put(mid + x, cy + y, blend(patch(RINGS[ring]!, along / full + p, (y * cos - x * sin) / full, 3, 0.16), CREAM, 0.28 * k ** 2))
      }
    }
    for (let i = 0; i < 40; i++) put(mid + r0 * 1.08 * Math.cos(i * Math.PI / 20), cy + r0 * 1.08 * Math.sin(i * Math.PI / 20), RINGS[1]!)
  }
  // the ground: white and whole at its edge, its dots fewer and fewer on the way down to the words, however far that is
  for (let x = 0; x < w; x++) for (let y = Math.ceil(level(x)); y < h; y++) { const k = clamp((y - tall - 2) / (h - tall - 2)); if (hash(x, y, 31) < 0.99 * (1 - k) ** 1.7 + 0.01) put(x, y, blend(WHITE, BG, 0.45 * k)) }
  return shape = { key, ink, cy, r0 }
}

const BITS = [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [0, 3], [1, 3]] as const
/** one picture. `t`: seconds, for the drift of its colours */
export function flower(f: Flower, bed: Bed, t = 0, petals = petalsOf(f), opened: (p: number) => number = () => 1): Frame {
  const { ink, cy, r0 } = shapeOf(f, bed, petals, opened), w = bed.w * 2, mid = w / 2, { off } = standing(bed), n = bed.w * (bed.h + TOP)
  const over = new Map<number, number>()
  if (petals && f.mask > 0) {
    const wide = Math.round(r0 * 1.62), lines = fill('me', FACE, wide), reach = (lines.length - 1) / 2, sway = f.levels > 1 ? 0.035 * f.levels : 0
    const seeds = SEEDS.map(([x, y], i): [number, number] => [x + sway * Math.sin(t * 0.5 + i * 1.7), y + sway * Math.cos(t * 0.4 + i * 2.3)])
    for (let v = -reach; v <= reach; v++) {
      const cuts = lines[v + reach]!
      for (let i = 0; i + 1 < cuts.length; i += 2) for (let x = Math.ceil(cuts[i]!); x <= cuts[i + 1]!; x++) {
        if (hash(x, v, 98) > mix(0.35, 1.01, f.mask)) continue
        let near = 9, one = 0
        for (let q = 0; q < seeds.length; q++) { const d = Math.hypot(x / wide - seeds[q]![0], v / wide - seeds[q]![1]); if (d < near) { near = d; one = q } }
        const c = one % EARNED.length < f.things ? EARNED[one % EARNED.length]! : BROWN, y = Math.round(cy + v), px = Math.round(mid + x)
        if (y >= 0 && px >= 0 && px < w) over.set(y * w + px, blend(BG, blend(c, hash(one, 5, 45) < 0.4 ? DARK : CREAM, 0.05 + 0.2 * hash(one, 6, 45)), mix(0.6, 1, f.mask)))
      }
    }
  }
  const out: Frame = { cols: bed.w, rows: bed.h + TOP, chars: new Uint16Array(n).fill(32), inks: new Uint32Array(n), grounds: new Uint32Array(n).fill(BG), bold: new Uint8Array(n) }
  for (let row = 0; row < bed.h; row++) for (let col = 0; col < bed.w; col++) {
    let ch = 0, r = 0, g = 0, b = 0, k = 0
    BITS.forEach(([x, y], i) => {
      const at = ((row + off) * 4 + y) * w + col * 2 + x, v = over.get(at) ?? ink[at] ?? -1
      if (v >= 0) { ch |= 1 << i; r += v >> 16; g += v >> 8 & 255; b += v & 255; k++ }
    })
    if (k) { const i = (row + TOP) * bed.w + col; out.chars[i] = 0x2800 + ch; out.inks[i] = Math.round(r / k) << 16 | Math.round(g / k) << 8 | Math.round(b / k) }
  }
  return out
}

// ---- on the page: it goes from what it was to what it is, and its new petals open
const OPENS = 1.1
let from: Flower | null = null, to: Flower | null = null, bed: Bed | null = null, since = 0
const now = () => (CLOCK.now() - since) / 1000
const at = (t: number): Flower => { const k = clamp(t / OPENS), e = k * k * (3 - 2 * k); return { ...to!, grown: mix(from!.grown, to!.grown, e), mask: mix(from!.mask, to!.mask, e) } }
const picture = (t: number): Part => {
  const had = petalsOf(from!), all = petalsOf(to!), e = clamp(t / OPENS)
  return pack('alive', flower(at(t), bed!, CLOCK.now() / 1000, all, p => p < had ? 1 : 1 - (1 - e) ** 3))
}
// still, it is drawn once and again; opening, at every beat; drifting, a few times a second
SCENES.set('alive', { seconds: now, over: () => !to, fps: t => t < OPENS + 0.1 ? undefined : to!.levels > 1 ? 4 : 1, parts: t => to && bed ? [picture(t)] : [] })
/** the picture now. What changed since the last one opens from here; the first time it only stands there */
export function alive(f: Flower, on: Bed): Part {
  if (!to) { from = to = f; since = CLOCK.now() - OPENS * 1000 }
  else if (JSON.stringify(f) !== JSON.stringify(to)) { from = { ...at(now()), things: to.things, levels: to.levels }; to = f; since = CLOCK.now() }
  bed = on
  return picture(now())
}
export const endAlive = () => { from = to = bed = null; shape = null }
