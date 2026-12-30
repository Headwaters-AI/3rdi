// The scenes that are drawn live, over all of Home under its top line: The third I grows, while the first feed is read,
// We map your goals, as the first goal is accepted (mapped.ts), and Together, before joining (together.ts). The scene.ts
// of each draws it for any window from the time alone; here are the clock both go by, the first of them, and their cells as the pane takes them.
// A slow terminal drops frames and never falls behind.
import type { EngineInterface } from 'claude-code'
import { FPS, HOLD, draw, type Frame } from './grows/scene'
import { cloud, hash, SHADES } from './sky'
import { CLOCK } from './film'
import { fourBars } from './bar'

export const TOP = 3, NONE = 0x01000000                 // a scene leaves its first rows empty; NONE: the pane's own ground
const GROUND = 0x1c262a
const INKS = SHADES.map(x => parseInt(x.slice(1), 16))
export type Part = { key: string; w: number; h: number; cells: string }
/** a scene the page can show: its seconds, the parts of the page it paints then, whether it is over, and when it is drawn less often */
export type Scene = { fps?: (t: number) => number | undefined; seconds: () => number; parts: (t: number) => Part[]; over: () => boolean }
export const SCENES = new Map<string, Scene>()
const toBase64 = (cells: Uint32Array) => (new Uint8Array(cells.buffer) as unknown as { toBase64(): string }).toBase64()
/** a frame as the pane takes it. `other` puts something else in a cell: a character, its ink and its ground */
export function pack(key: string, f: Frame, other?: (col: number, row: number, i: number) => ArrayLike<number> | null): Part {
  const w = f.cols, h = f.rows - TOP, cells = new Uint32Array(w * h * 3)
  for (let r = 0, o = 0; r < h; r++) for (let c = 0; c < w; c++, o += 3) {
    const i = (TOP + r) * w + c, z = other?.(c, r, o)
    if (z) { cells[o] = z[0]!; cells[o + 1] = z[1]!; cells[o + 2] = z[2]!; continue }
    cells[o] = f.chars[i]!; cells[o + 1] = f.inks[i]!; cells[o + 2] = f.grounds[i] === GROUND ? NONE : f.grounds[i]!
  }
  return { key, w, h, cells: toBase64(cells) }
}

let since: number | null = null, done = Infinity, most = 0
let size: { w: number; h: number } | null = null, told = -1
let clock: { cancel: () => void } | null = null, playing = '', busy = false, drawn = -1

const seconds = () => since === null ? 0 : (CLOCK.now() - since) / 1000
// the sync is over: cell by cell the picture turns into the clouds that stand behind Home's map, and gives the page back
const MELT = 1.2
const melt = (t: number) => Math.max(0, (t - done) / MELT)
export const melted = () => melt(seconds()) >= 1
/** how much of the first sync is done, 0 to 1: it never goes back, and is whole only once all of it is done */
export const upTo = (x: number) => (most = Math.max(most, x >= 1 ? 1 : Math.min(0.97, x)))
const frameAt = (t: number, { w, h }: { w: number; h: number }): Frame => draw(t, w, h + TOP, { feed: '', progress: () => 0, done: Infinity })

const part = (f: Frame, gone: number): Part => pack('grows', f, gone <= 0 ? undefined : (c, r) => {
  if (hash(c, r, 9) >= gone) return null
  const z = cloud(c, r + 1)
  return [z.ch.charCodeAt(0), INKS[z.shade]!, NONE]
})
// ---- the sync's bar, on the line above: it is repainted with the picture, so it moves as smoothly
const WETS = 5.6 + HOLD      // the first drops fall
type Bars = { each: number; x: number; works: boolean }
let bars: Bars | null = null
const barPart = ({ each, x, works }: Bars): Part => {
  const dots = fourBars(each, x, CLOCK.now(), seconds() >= WETS && done === Infinity, works), cells = new Uint32Array(dots.length * 3)
  dots.forEach((d, i) => cells.set([d.t.charCodeAt(0), parseInt(d.fg.slice(1), 16), NONE], i * 3))
  return { key: 'grows-bar', w: dots.length, h: 1, cells: toBase64(cells) }
}
/** four parts of `each` cells, `x` of them done; `works`: there is more to do */
export const syncBar = (each: number, x: number, works: boolean): Part => barPart(bars = { each, x, works })

/** the picture now, `w` columns by `h` rows. It starts the first time; `isDone`: the sync is over, and it goes */
export function garden(w: number, h: number, isDone: boolean): Part {
  since ??= CLOCK.now()
  if (!isDone) done = Infinity; else if (done === Infinity) done = seconds()
  size = { w, h }
  return part(frameAt(seconds(), size), melt(seconds()))
}
SCENES.set('grows', { seconds, over: melted, parts: t => size ? [...(bars ? [barPart(bars)] : []), part(frameAt(t, size), melt(t))] : [] })
/** a scene is on the page: it is repainted in place. The page is drawn again once a second, for what is over it and behind it, and when it is gone */
export function grow($: EngineInterface, requestId: string, key = 'grows') {
  if (key !== playing) { rest(); playing = key; told = -1 }
  clock ??= $.clock.every(Math.round(1000 / FPS / 2), async () => {
    const scene = SCENES.get(playing)!, t = scene.seconds(), fps = scene.fps?.(t) ?? FPS, n = Math.floor(t * fps) * (FPS / fps)
    if (busy || n === drawn) return
    if (scene.over()) { $.ui.invalidate('ui.render'); return }
    drawn = n
    if (Math.floor(t) !== told) { told = Math.floor(t); $.ui.invalidate('ui.render') }
    busy = true
    try { for (const p of scene.parts(n / FPS)) await $.ui.blit({ requestId, key: p.key, cells: p.cells, columns: p.w, rows: p.h }) }
    catch { /* not on the page yet, or no more */ } finally { busy = false }
  })
}
export const isGrowing = () => clock !== null
/** it is off the page: nothing ticks, and it goes on by the clock if it comes back */
export function rest() { clock?.cancel(); clock = null; drawn = -1 }
/** the next one starts from the dot */
export function regrow() { rest(); since = null; bars = null; done = Infinity; most = 0; size = null; told = -1 }
