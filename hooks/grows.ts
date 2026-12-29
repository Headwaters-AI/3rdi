// The third I grows: what Home shows while the first feed is read, from its feed line down to the pane's last row
// (videos#2). grows/scene.ts draws it for any window from the time alone; here are its clock, and its cells as the pane
// takes them. It goes by the clock: a slow terminal drops frames and never falls behind.
import type { EngineInterface } from 'claude-code'
import { BUTTON, FPS, ONCE, READY, draw, type Frame } from './grows/scene'
import { CLOCK } from './film'
import { fourBars } from './bar'

const TOP = 3, GROUND = 0x1c262a, NONE = 0x01000000      // its first rows are Home's own feed line; NONE: the pane's own ground
export type Part = { key: string; w: number; h: number; cells: string }
/** the picture, whole, or parted round READY: what is over it, left and right of it, and under it */
export type Growing = { over: Part; ready: { label: string; left: Part; right: Part; under: Part } | null }

let since: number | null = null, done = Infinity, most = 0
let size: { w: number; h: number } | null = null, parted = false, told = -1
let clock: { cancel: () => void } | null = null, busy = false, drawn = -1

const seconds = () => since === null ? 0 : (CLOCK.now() - since) / 1000
/** it has been seen through once */
export const grown = () => seconds() >= ONCE
/** READY is there to be pressed */
const deployed = () => seconds() >= Math.max(ONCE, done) + BUTTON
/** how much of the first sync is done, 0 to 1: it never goes back, and is whole only once all of it is done */
export const upTo = (x: number) => (most = Math.max(most, x >= 1 ? 1 : Math.min(0.97, x)))
const frameAt = (t: number, { w, h }: { w: number; h: number }): Frame => draw(t, w, h + TOP, { feed: '', progress: () => 0, done })

function part(f: Frame, key: string, x: number, y: number, w: number, h: number): Part {
  const cells = new Uint32Array(w * h * 3)
  for (let r = 0, o = 0; r < h; r++) for (let c = 0; c < w; c++, o += 3) {
    const i = (y + r) * f.cols + x + c, under = f.grounds[i]!
    cells[o] = f.chars[i]!; cells[o + 1] = f.inks[i]!; cells[o + 2] = under === GROUND ? NONE : under
  }
  return { key, w, h, cells: (new Uint8Array(cells.buffer) as unknown as { toBase64(): string }).toBase64() }
}
// ---- the sync's bar, on the line above: it is repainted with the picture, so it moves as smoothly
const WETS = 7.1      // the first drops fall
type Bars = { each: number; x: number; works: boolean }
let bars: Bars | null = null
const barPart = ({ each, x, works }: Bars): Part => {
  const dots = fourBars(each, x, CLOCK.now(), seconds() >= WETS && !deployed(), works), cells = new Uint32Array(dots.length * 3)
  dots.forEach((d, i) => cells.set([d.t.charCodeAt(0), parseInt(d.fg.slice(1), 16), NONE], i * 3))
  return { key: 'grows-bar', w: dots.length, h: 1, cells: (new Uint8Array(cells.buffer) as unknown as { toBase64(): string }).toBase64() }
}
/** four parts of `each` cells, `x` of them done; `works`: there is more to do */
export const syncBar = (each: number, x: number, works: boolean): Part => barPart(bars = { each, x, works })

function parts(f: Frame): Growing {
  const b = f.button
  if (!b) return { over: part(f, 'grows', 0, TOP, f.cols, f.rows - TOP), ready: null }
  const end = b.col + b.cols
  return { over: part(f, 'grows', 0, TOP, f.cols, b.row - TOP), ready: { label: READY,
    left: part(f, 'grows-left', 0, b.row, b.col, 1), right: part(f, 'grows-right', end, b.row, f.cols - end, 1),
    under: part(f, 'grows-under', 0, b.row + 1, f.cols, f.rows - b.row - 1) } }
}
/** the picture now, `w` columns by `h` rows. It starts the first time; `isDone`: there is something to deploy */
export function garden(w: number, h: number, isDone: boolean): Growing {
  since ??= CLOCK.now()
  if (isDone && done === Infinity) done = seconds()
  size = { w, h }
  const g = parts(frameAt(seconds(), size))
  parted = !!g.ready
  return g
}
/** it is on the page: repainted in place. The page is drawn again once a second, for the feed line over it, and when READY comes */
export function grow($: EngineInterface, requestId: string) {
  clock ??= $.clock.every(Math.round(1000 / FPS / 2), async () => {
    const n = Math.floor(seconds() * FPS)
    if (!size || busy || n === drawn) return
    drawn = n
    if (Math.floor(seconds()) !== told) { told = Math.floor(seconds()); $.ui.invalidate('ui.render') }
    const g = parts(frameAt(n / FPS, size))
    if (!!g.ready !== parted) { if (g.ready) $.ui.invalidate('ui.render'); return }
    busy = true
    try { for (const p of [...(bars ? [barPart(bars)] : []), ...(g.ready ? [g.over, g.ready.left, g.ready.right, g.ready.under] : [g.over])]) await $.ui.blit({ requestId, key: p.key, cells: p.cells, columns: p.w, rows: p.h }) }
    catch { /* not on the page yet, or no more */ } finally { busy = false }
  })
}
export const isGrowing = () => clock !== null
/** it is off the page: nothing ticks, and it goes on by the clock if it comes back */
export function rest() { clock?.cancel(); clock = null; drawn = -1 }
/** the next one starts from the dot */
export function regrow() { rest(); since = null; bars = null; done = Infinity; most = 0; size = null; parted = false; told = -1 }
