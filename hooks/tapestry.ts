// Home's map: every goal of a state on one canvas, each with its name written at its centre (#2840). The first
// is in the middle and the others settle around it in turn, as close as they fit: one that grows, or a new one last,
// leaves the others their places. Pure: the same goals give the same map.
import { draw, type BlockNode, type Seg } from './blocks'
import { isAir } from './sky'

export type Patch = { key: string; nodes: BlockNode[] }
/** one letter of the map; `of`: the piece it was drawn as, so a row is put back together as the goal's own page has it */
export type Cell = Seg & { goal?: number; of?: Seg }
export type Placed = { x: number; y: number; w: number; h: number }
export type Tapestry = { w: number; h: number; places: Placed[]; lines: Cell[][] }

const GAP_X = 3, GAP_Y = 1

/** the goal's name in at most three short lines, for the middle of its map */
export const nameLines = (key: string, w = 16): string[] => {
  const out: string[] = []
  for (const word of key.trim().split(/\s+/)) {
    const last = out[out.length - 1]
    if (last !== undefined && last.length + 1 + word.length <= w) out[out.length - 1] = `${last} ${word}`
    else out.push(word.length > w ? `${word.slice(0, w - 1)}…` : word)
  }
  if (out.length <= 3) return out
  const third = out[2]!
  return [out[0]!, out[1]!, third.length < w ? `${third}…` : `${third.slice(0, w - 1)}…`]
}

/** how much room a goal takes: more steps, more room, within what still reads as one shape */
export const sizeOf = (p: Patch): { w: number; h: number } => {
  const steps = Math.max(0, p.nodes.length - 1), h = Math.min(27, Math.round(13 + 2.2 * Math.sqrt(steps)))
  return { w: Math.round(h * 2.15), h }
}

// a row's letters, kept with the row: one that did not change is not taken apart again
const CELLS = new WeakMap<Seg[], (Cell | null)[]>()
const cellsOf = (l: Seg[]): (Cell | null)[] => {
  const had = CELLS.get(l); if (had) return had
  const cs = l.flatMap(z => [...z.text].map((ch): Cell | null => ch !== ' ' || !isAir({ ...z, text: ch }) ? { ...z, text: ch, of: z } : null))
  CELLS.set(l, cs); return cs
}

const hits = (a: Placed, b: Placed) => a.x < b.x + b.w + GAP_X && b.x < a.x + a.w + GAP_X && a.y < b.y + b.h + GAP_Y && b.y < a.y + a.h + GAP_Y

/** where each goal goes, in the order given, moved so the whole starts at 0,0 */
export const layout = (sizes: { w: number; h: number }[]): Placed[] => {
  const done: Placed[] = []
  sizes.forEach((s, n) => {
    const centred = (cx: number, cy: number): Placed => ({ x: Math.round(cx - s.w / 2), y: Math.round(cy - s.h / 2), w: s.w, h: s.h })
    let best = centred(0, 0)
    // out in rings from the middle, each goal starting on another side, to the first place it is clear of the rest
    if (n) search: for (let r = 1; ; r++) for (let k = 0; k < 24; k++) {
      const t = 2 * Math.PI * (k / 24 + n * 0.381966)
      best = centred(Math.cos(t) * r * 2.15, Math.sin(t) * r)
      if (!done.some(d => hits(d, best))) break search
    }
    done.push(best)
  })
  const x0 = Math.min(...done.map(d => d.x)), y0 = Math.min(...done.map(d => d.y))
  return done.map(p => ({ ...p, x: p.x - x0, y: p.y - y0 }))
}

/** `room`: the window it is seen through; a goal alone (a purpose, with all the others inside it) fills it.
 *  `zoom`: how much bigger or smaller than that; never so small that a name has no room */
export function tapestry(goals: readonly Patch[], tick = 0, room?: { w: number; h: number }, zoom = 1): Tapestry {
  if (!goals.length) return { w: 0, h: 0, places: [], lines: [] }
  const alone = room && goals.length === 1 ? { w: Math.min(room.w, Math.round(room.h * 2.4)), h: room.h } : null
  // each goal drawn, then cut to what it fills, so they sit by their shapes and not by empty corners
  const drawn = goals.map(g => {
    const full = alone && alone.h > sizeOf(g).h ? alone : sizeOf(g)
    const s = zoom === 1 ? full : { w: Math.max(20, Math.round(full.w * zoom)), h: Math.max(9, Math.round(full.h * zoom)) }
    const rows = draw(g.nodes, s.w, s.h, { label: nameLines(g.key), arms: true, tick }).lines.map(cellsOf)
    const ys = rows.flatMap((r, y) => r.some(Boolean) ? [y] : []), xs = rows.flatMap(r => r.flatMap((z, x) => z ? [x] : []))
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
    return rows.slice(y0, y1 + 1).map(r => Array.from({ length: x1 - x0 + 1 }, (_, x) => r[x0 + x] ?? null))
  })
  const places = layout(drawn.map(r => ({ w: r[0]!.length, h: r.length })))
  const w = Math.max(...places.map(p => p.x + p.w)), h = Math.max(...places.map(p => p.y + p.h))
  const lines = Array.from({ length: h }, () => Array.from({ length: w }, (): Cell => ({ text: ' ' })))
  drawn.forEach((rows, i) => rows.forEach((r, dy) => r.forEach((z, dx) => { if (z) lines[places[i]!.y + dy]![places[i]!.x + dx] = { ...z, goal: i } })))
  return { w, h, places, lines }
}

export type View = { x: number; y: number }
/** where on the map a window's top left corner is: a map smaller than the window sits in its middle */
export const cornerOf = (t: Tapestry, w: number, h: number, v: View): View =>
  ({ x: t.w <= w ? -Math.floor((w - t.w) / 2) : v.x, y: t.h <= h ? -Math.floor((h - t.h) / 2) : v.y })
/** the part of the map a window of w by h shows, from `v` */
export const windowOf = (t: Tapestry, w: number, h: number, v: View): Cell[][] => {
  const { x: ox, y: oy } = cornerOf(t, w, h, v)
  return Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => t.lines[y + oy]?.[x + ox] ?? { text: ' ' }))
}
export const clampView = (t: Tapestry, w: number, h: number, v: View): View =>
  ({ x: Math.max(0, Math.min(t.w - w, v.x)), y: Math.max(0, Math.min(t.h - h, v.y)) })
/** the view with goal `i` in its middle: where Home opens, and where it goes when a goal joins the map */
export const viewOn = (t: Tapestry, w: number, h: number, i: number): View => {
  const p = t.places[i]
  return p ? clampView(t, w, h, { x: Math.round(p.x + p.w / 2 - w / 2), y: Math.round(p.y + p.h / 2 - h / 2) }) : { x: 0, y: 0 }
}
/** how far out it can go, and in */
export const ZOOM_MIN = 0.4, ZOOM_MAX = 4
/** the closest look at which the whole map is in the window, never closer than its own size */
export const fitZoom = (goals: readonly Patch[], w: number, h: number): number =>
  [1, 0.85, 0.7, 0.6, 0.5].find(z => { const t = tapestry(goals, 0, { w, h }, z); return t.w <= w && t.h <= h }) ?? ZOOM_MIN
/** the goal nearest the middle of a view: zooming keeps it there */
export const middleOf = (t: Tapestry, w: number, h: number, v: View): number => {
  const cx = t.w <= w ? t.w / 2 : v.x + w / 2, cy = t.h <= h ? t.h / 2 : v.y + h / 2
  const far = (p: Placed) => Math.hypot((p.x + p.w / 2 - cx) / 2.15, p.y + p.h / 2 - cy)
  return t.places.reduce((b, p, i) => far(p) < far(t.places[b]!) ? i : b, 0)
}
