// The third I grows: what Home shows while the first feed is read, from its feed line down to the pane's last row
// (videos#2). grows/scene.ts draws it for any window from the time alone; here are its clock, and its cells as the pane
// takes them. It goes by the clock: a slow terminal drops frames and never falls behind.
import type { EngineInterface } from 'claude-code'
import { FPS, HOLD, draw, type Frame } from './grows/scene'
import { cloud, hash, SHADES } from './sky'
import { CLOCK } from './film'
import { fourBars } from './bar'

const TOP = 3, GROUND = 0x1c262a, NONE = 0x01000000      // its first rows are Home's own feed line; NONE: the pane's own ground
const INKS = SHADES.map(x => parseInt(x.slice(1), 16))
export type Part = { key: string; w: number; h: number; cells: string }

let since: number | null = null, done = Infinity, most = 0
let size: { w: number; h: number } | null = null, told = -1
let clock: { cancel: () => void } | null = null, busy = false, drawn = -1

const seconds = () => since === null ? 0 : (CLOCK.now() - since) / 1000
// the sync is over: cell by cell the picture turns into the clouds that stand behind Home's map, and gives the page back
const MELT = 1.2
const melt = (t: number) => Math.max(0, (t - done) / MELT)
export const melted = () => melt(seconds()) >= 1
/** how much of the first sync is done, 0 to 1: it never goes back, and is whole only once all of it is done */
export const upTo = (x: number) => (most = Math.max(most, x >= 1 ? 1 : Math.min(0.97, x)))
const frameAt = (t: number, { w, h }: { w: number; h: number }): Frame => draw(t, w, h + TOP, { feed: '', progress: () => 0, done: Infinity })

function part(f: Frame, gone: number): Part {
  const w = f.cols, h = f.rows - TOP, cells = new Uint32Array(w * h * 3)
  for (let r = 0, o = 0; r < h; r++) for (let c = 0; c < w; c++, o += 3) {
    const i = (TOP + r) * w + c, under = f.grounds[i]!
    if (gone > 0 && hash(c, r, 9) < gone) { const z = cloud(c, r + 1); cells[o] = z.ch.charCodeAt(0); cells[o + 1] = INKS[z.shade]!; cells[o + 2] = NONE; continue }
    cells[o] = f.chars[i]!; cells[o + 1] = f.inks[i]!; cells[o + 2] = under === GROUND ? NONE : under
  }
  return { key: 'grows', w, h, cells: (new Uint8Array(cells.buffer) as unknown as { toBase64(): string }).toBase64() }
}
// ---- the sync's bar, on the line above: it is repainted with the picture, so it moves as smoothly
const WETS = 5.6 + HOLD      // the first drops fall
type Bars = { each: number; x: number; works: boolean }
let bars: Bars | null = null
const barPart = ({ each, x, works }: Bars): Part => {
  const dots = fourBars(each, x, CLOCK.now(), seconds() >= WETS && done === Infinity, works), cells = new Uint32Array(dots.length * 3)
  dots.forEach((d, i) => cells.set([d.t.charCodeAt(0), parseInt(d.fg.slice(1), 16), NONE], i * 3))
  return { key: 'grows-bar', w: dots.length, h: 1, cells: (new Uint8Array(cells.buffer) as unknown as { toBase64(): string }).toBase64() }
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
/** it is on the page: repainted in place. The page is drawn again once a second, for the feed line over it, and when it is gone */
export function grow($: EngineInterface, requestId: string) {
  clock ??= $.clock.every(Math.round(1000 / FPS / 2), async () => {
    const n = Math.floor(seconds() * FPS)
    if (!size || busy || n === drawn) return
    if (melted()) { $.ui.invalidate('ui.render'); return }
    drawn = n
    if (Math.floor(seconds()) !== told) { told = Math.floor(seconds()); $.ui.invalidate('ui.render') }
    busy = true
    try { for (const p of [...(bars ? [barPart(bars)] : []), part(frameAt(n / FPS, size), melt(n / FPS))]) await $.ui.blit({ requestId, key: p.key, cells: p.cells, columns: p.w, rows: p.h }) }
    catch { /* not on the page yet, or no more */ } finally { busy = false }
  })
}
export const isGrowing = () => clock !== null
/** it is off the page: nothing ticks, and it goes on by the clock if it comes back */
export function rest() { clock?.cancel(); clock = null; drawn = -1 }
/** the next one starts from the dot */
export function regrow() { rest(); since = null; bars = null; done = Infinity; most = 0; size = null; told = -1 }
