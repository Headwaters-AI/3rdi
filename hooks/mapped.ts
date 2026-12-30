// We map your goals: what the first ACCEPT sets off, over all of Home under its top line, 40 seconds (videos/goals).
// Home goes on being laid out behind it, so it starts from the page as it was pressed, into that goal's own flower, and
// ends on the page as it is by then: their map, the flowers that still wait, and the next box.
import { AT, END, draw, type Home } from './goals/scene'
import { CLOCK } from './film'
import { NONE, pack, SCENES, TOP, type Part } from './grows'
import { hash } from './sky'
import { nameLines } from './tapestry'

/** Home under its top line: its letters as cells (character, ink, ground), and what of it the scene needs */
export type Sheet = { w: number; h: number; cells: Uint32Array; foot: number; beds: { id: string; x: number; ink: number; kind: number; flip: boolean }[] }
/** the goal as the map shows it: its name, its cells from its middle (column, row, character, ink, ground or -1), and its middle */
export type Shown = { name: string[]; cells: number[][]; at: [number, number] }
type Play = { state: string; key: string; since: number; was: Sheet; page: Sheet; home: Home }
let play: Play | null = null

const IN = 0.4, OUT = AT.home + 0.1                    // it takes the page's place, and gives it back, cell by cell
const seconds = () => play ? (CLOCK.now() - play.since) / 1000 : 0
const over = () => !play || seconds() >= END
/** is it on, for this state? */
export const isMapped = (state: string | null | undefined): string | null => play && play.state === state && !over() ? play.key : null

const rgb = (c: string | undefined, none: number): number => !c ? none : parseInt(c.length === 4 ? [...c.slice(1)].map(x => x + x).join('') : c.slice(1), 16)
type Piece = { t: string; fg?: string; bg?: string; reveals?: unknown; input?: { w: number }; raster?: { w: number }; block?: { w: number } }
/** rows as they stand on the page, as cells */
export function sheet(rows: readonly (readonly Piece[])[], w: number, h: number, ink: string): Uint32Array {
  const cells = new Uint32Array(w * h * 3)
  for (let i = 0; i < w * h; i++) { cells[i * 3] = 32; cells[i * 3 + 2] = NONE }
  rows.slice(0, h).forEach((r, y) => {
    let x = 0
    for (const s of r) {
      if (s.reveals) continue
      const held = s.input ?? s.raster ?? s.block
      if (held) { x += held.w; continue }
      for (const ch of s.t) { if (x < w) cells.set([ch.codePointAt(0)!, rgb(s.fg, rgb(ink, 0)), rgb(s.bg, NONE)], (y * w + x) * 3); x++ }
    }
  })
  return cells
}

/** the first goal was accepted on this page: `flower` is the one it stood in */
export function mapFirst(state: string, key: string, was: Sheet, flower: string): boolean {
  const own = was.beds.find(b => b.id === flower)
  if (!own) return false
  play = { state, key, since: CLOCK.now(), was, page: was, home: { flower: own, others: was.beds.filter(b => b !== own), name: nameLines(key), cells: [], at: [was.w >> 1, was.h * 0.4 + TOP], foot: was.foot + TOP, after: was.foot + TOP } }
  return true
}
/** it was refused, or another account is here */
export const unmap = () => { play = null }

const partAt = (t: number): Part => {
  const { was, page, home } = play!, { w, h } = page
  // a window made larger or smaller since: there is no page to come from
  const from = t < IN && was.w === w && was.h === h ? was : null, k = from ? 1 - t / IN : t > OUT ? (t - OUT) / (END - OUT) : 0, sheet = from ?? page
  return pack('goals', draw(t, w, h + TOP, home), k <= 0 ? undefined : (c, r, i) => hash(c, r, 9) < k ? sheet.cells.subarray(i, i + 3) : null)
}
SCENES.set('goals', { seconds, over, parts: t => play ? [partAt(Math.min(t, END))] : [] })
/** the picture now, over this page; `shown`: null until the goal is on its map */
export function mapped(page: Sheet, shown: Shown | null): Part {
  const p = play!, early = seconds() < AT.back
  p.page = page
  // the flowers it starts among are those of the page it was pressed on
  p.home = { ...p.home, ...(shown ? { ...shown, at: [shown.at[0], shown.at[1] + TOP] as [number, number] } : {}), ...(early ? {} : { others: page.beds, after: page.foot + TOP }) }
  return partAt(seconds())
}
