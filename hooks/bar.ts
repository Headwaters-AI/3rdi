// A progress bar in braille dots: what is done whole and in medium grey, what is left a stray dot a cell in dark grey, hopping about while the bar works, and between them one cell
// that works: its left column always whole, its right one coming and going, so the bar ends in a gradient.
import { breath, mix } from './weather'

export const DONE = '#82888a', LEFT = '#60676a'
export type Dot = { t: string; fg: string }
const HOP_MS = 480
/** what is left: one dot in each cell, which hops to another place in it, each cell at its own moment */
export const strayAt = (i: number, now: number): string => {
  const step = Math.floor(now / HOP_MS + i * 0.382 % 1)
  // three to seven places on from the last one: never the same twice running
  return String.fromCharCode(0x2800 + (1 << (i * 5 + step * 3 + (i * 7 >> 2)) % 8))
}
const WHOLE = '⣿', RIGHT = [0x08, 0x10, 0x20, 0x80], MANY = [0, 1, 2, 3, 2, 1]      // how many of the right column's dots, step by step
const EDGE_MS = 140
/** the working cell at a moment: more and more shaded, then less and less, never the same dots twice running */
export const edgeAt = (now: number): string => {
  const step = Math.floor(now / EDGE_MS), n = MANY[step % MANY.length]!, from = step * 3 % 4
  let bits = 0x47
  for (let i = 0; i < n; i++) bits |= RIGHT[(from + i) % 4]!
  return String.fromCharCode(0x2800 + bits)
}
/** `w` cells, `pct` of them done; `works`: its edge moves; `moves`: so do the dots after it; `rains`: all of it breathes, as the feed being read does */
export function bar(w: number, pct: number, now: number, { works = true, moves = works, rains = false, fill = DONE }: { works?: boolean; moves?: boolean; rains?: boolean; fill?: string } = {}): Dot[] {
  const n = Math.max(0, Math.min(w, Math.round(w * pct))), k = rains ? breath(now) : 0.5
  const done = rains ? mix(mix(fill, '#1c262a', 0.3), mix(fill, '#ffffff', 0.35), k) : fill, left = rains ? mix('#4a5458', '#737b7e', k) : LEFT
  return Array.from({ length: w }, (_, i) => i < n ? { t: WHOLE, fg: done } : works && i === n ? { t: edgeAt(now), fg: mix(left, done, 0.35 + 0.65 * breath(now * 1.6)) } : { t: strayAt(i, moves ? now : 0), fg: left })
}
/** the first sync's: four of them, one for each part of it; `x`: how many are done */
export const fourBars = (each: number, x: number, now: number, rains: boolean, works: boolean): Dot[] =>
  [0, 1, 2, 3].flatMap(i => [...(i ? [{ t: ' ', fg: LEFT }] : []), ...bar(each, Math.max(0, Math.min(1, x - i)), now, { works: works && Math.floor(x) === i, moves: works, rains })])
