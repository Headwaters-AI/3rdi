// ABOUT's film: drawn as wide as its box, where it is, and its clock (3rdi#196). It goes by the clock, not by the frame, so a
// slow terminal drops frames and never falls behind. The page is redrawn once a second, for the time; the picture is
// repainted in place in between.
import type { EngineInterface } from 'claude-code'
import { openFilm, pigment, type Film } from './brl'

const SIZES = [[104, 30], [76, 22], [56, 16]] as const
const CAPTION = 2, NONE = 0x01000000, WHITE = 0xf5f5f5             // NONE: the pane's own ground shows
/** the rows under the picture: its caption, an empty one, then the controls */
export const UNDER_FILM = CAPTION + 2
const high = (w: number) => Math.round(w * SIZES[0][1] / SIZES[0][0])
type Loaded = { film: Film; pens: number[]; lit: number[] }

// newer than the types this is checked with; the engine has both
const toBase64 = (b: Uint8Array): string => (b as unknown as { toBase64(): string }).toBase64()
const fromBase64 = (t: string): Uint8Array => (Uint8Array as unknown as { fromBase64(t: string): Uint8Array }).fromBase64(t)

const films = new Map<number, Loaded>(), loading = new Set<number>()
/** the clock it goes by */
export const CLOCK = { now: () => performance.now() }
let failed = false
let size: [number, number] | null = null              // the picture on the page now, in cells
let at = 0, since: number | null = null               // seconds in when it last stopped, and when it went on from there
let paused = false
let clock: { cancel: () => void } | null = null
let busy = false, drawn = '', told = -1

/** how wide and high the picture is in `w` columns and `h` rows, its caption and controls included: as wide as they
 *  are, unless they are too low for that; null when it would be smaller than the smallest film */
export function sizeFor(w: number, h: number): [number, number] | null {
  while (w >= SIZES[2][0] && high(w) + UNDER_FILM > h) w--
  return w >= SIZES[2][0] ? [w, high(w)] : null
}
/** the film a picture is drawn from: the smallest that is no narrower, else the widest there is */
const sourceFor = (w: number) => ([...SIZES].reverse().find(([c]) => c >= w) ?? SIZES[0])[0]

// One dot of the picture is the mean of the film's dots around it, dotted again on a fixed screen, so that it stands
// still. The mean is taken twice as wide as a dot: the film is dots already, and two patterns of dots would beat.
// Little changes from one frame to the next, so each dot's sum is kept, and a film dot that turns on or off is added to
// or taken from the few sums it is part of. Whole numbers, so nothing drifts.
const DOT = [1, 8, 2, 16, 4, 32, 64, 128], BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], PART = 64
/** for each of the film's `m` dots along a side, the picture's `n` dots it is part of, and how much of 64 of each */
function partsOf(n: number, m: number): [number, number][][] {
  const to: [number, number][][] = Array.from({ length: m }, () => [])
  for (let i = 0; i < n; i++) {
    const c = (i + 0.5) * m / n, r = Math.max(m / n, 1), a = Math.max(0, c - r), b = Math.min(m, c + r)
    // each part is the difference of two whole numbers, so that they always come to 64
    for (let k = Math.floor(a); k < b; k++) {
      const v = Math.round((Math.min(b, k + 1) - a) / (b - a) * PART) - Math.round((Math.max(a, k) - a) / (b - a) * PART)
      if (v) to[k]!.push([i, v])
    }
  }
  return to
}
type Kept = { f: Film; w: number; h: number; across: [number, number][][]; down: [number, number][][]; from: Uint16Array; was: Uint8Array; sums: Int32Array; dots: Uint8Array }
let kept: Kept | null = null
/** a frame at `w` by `h` cells. Its words are set again as words, each line where it stood */
export function drawnAt(f: Film, frame: number, w: number, h: number): { chars: Uint16Array; inks: Uint8Array } {
  const src = f.cells(frame)
  if (w === f.cols && h === f.rows) return src
  if (kept?.f !== f || kept.w !== w || kept.h !== h) kept = {
    f, w, h, across: partsOf(w * 2, f.cols * 2), down: partsOf(h * 4, f.rows * 4), was: new Uint8Array(f.cols * f.rows), sums: new Int32Array(w * h * 8), dots: new Uint8Array(w * h),
    from: Uint16Array.from({ length: w * h }, (_, i) => Math.floor((Math.floor(i / w) + 0.5) * f.rows / h) * f.cols + Math.floor((i % w + 0.5) * f.cols / w)),
  }
  const { across, down, from, was, sums, dots } = kept, texts: number[] = []
  for (let i = 0; i < was.length; i++) {
    const ch = src.chars[i]!, now = ch < 0x2800 ? 0 : ch - 0x2800, flips = now ^ was[i]!
    if (ch < 0x2800) texts.push(i)
    if (!flips) continue
    was[i] = now
    const x = i % f.cols * 2, y = (i - i % f.cols) / f.cols * 4
    for (let b = 0; b < 8; b++) {
      if (!(flips & DOT[b]!)) continue
      const sign = now & DOT[b]! ? 1 : -1, xs = across[x + (b & 1)]!
      for (const [ty, v] of down[y + (b >> 1)]!) for (const [tx, u] of xs) {
        const cell = (ty >> 2) * w + (tx >> 1), dot = (ty & 3) * 2 + (tx & 1), sum = sums[cell * 8 + dot]! + sign * u * v
        sums[cell * 8 + dot] = sum
        if (sum > BAYER[(ty & 3) * 4 + (tx & 3)]! * 256 + 128) dots[cell]! |= DOT[dot]!; else dots[cell]! &= ~DOT[dot]!
      }
    }
  }
  const chars = new Uint16Array(w * h), inks = new Uint8Array(w * h)
  for (let i = 0; i < chars.length; i++) { const k = from[i]!; chars[i] = texts.length && src.chars[k]! < 0x2800 ? 32 : 0x2800 + dots[i]!; inks[i] = src.inks[k]! }
  // a line of words: its cells follow each other from where the first one falls
  let x0 = 0, first = -2
  texts.forEach((i, n) => {
    if (n === 0 || i !== texts[n - 1]! + 1 || i % f.cols === 0) { first = i; x0 = Math.round(i % f.cols * w / f.cols) }
    const x = x0 + i - first, y = Math.floor((Math.floor(i / f.cols) + 0.5) * h / f.rows)
    if (x < w) { chars[y * w + x] = src.chars[i]!; inks[y * w + x] = src.inks[i]! }
  })
  return { chars, inks }
}

export const isPaused = () => paused
export const filmOpen = () => clock !== null
export const filmFailed = () => failed
const lengthOf = (f: Film) => f.frames / f.fps
const secondsIn = (now = CLOCK.now()) => at + (since === null ? 0 : (now - since) / 1000)
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const now1 = (l: Loaded) => { const s = secondsIn() % lengthOf(l.film); return { s, frame: Math.floor(s * l.film.fps) % l.film.frames } }

/** a film's colours are light on black: here each covers the pane's ground as much as it is light, `part` of it */
const over = (ground: string, colour: string, part = 1): number => {
  const { rgb, alpha } = pigment(colour, false), under = parseInt(ground.replace('#', ''), 16), a = alpha * part
  return rgb.reduce((sum, v, i) => { const b = 16 - i * 8; return sum | Math.round(v * a + (under >> b & 255) * (1 - a)) << b }, 0)
}
function cellsAt({ film: f, pens, lit }: Loaded, frame: number, [w, h]: [number, number]): string {
  const { chars, inks } = drawnAt(f, frame, w, h), n = w * h, cells = new Uint32Array((n + w * CAPTION) * 3)
  for (let i = 0; i * 3 < cells.length; i++) {
    const pen = inks[i] ?? 0
    // behind a full character, some of its own colour: solid shapes look solid
    cells.set(i < n ? [chars[i]!, pens[pen] ?? WHITE, chars[i] === 0x28ff ? lit[pen] ?? NONE : NONE] : [32, WHITE, NONE], i * 3)
  }
  f.caption(frame)?.typed.slice(0, CAPTION).forEach((line, y) => {
    const x0 = Math.max(0, Math.floor((w - line.length) / 2))
    for (let c = 0; c < line.length && x0 + c < w; c++) cells[(n + y * w + x0 + c) * 3] = line.charCodeAt(c)
  })
  return toBase64(new Uint8Array(cells.buffer))
}

/** the picture to draw now at a size, and its time; null while it is being read from the plugin's own files */
export function filmNow($: EngineInterface, fit: [number, number], ground: string): { key: string; w: number; h: number; cells: string; time: string } | null {
  size = fit
  const cols = sourceFor(fit[0]), l = films.get(cols)
  if (!l) { void load($, cols, ground); return null }
  const { s, frame } = now1(l)
  told = Math.floor(s)
  return { key: `film-${fit[0]}`, w: fit[0], h: fit[1] + CAPTION, cells: cellsAt(l, frame, fit), time: `${mmss(s)} / ${mmss(lengthOf(l.film))}` }
}
async function load($: EngineInterface, cols: number, ground: string) {
  if (loading.has(cols) || failed) return
  loading.add(cols)
  try {
    const { base64 } = await $.fs.read(`${$.plugin.root}/assets/film-${cols}.brl`, { as: 'bytes' })
    const film = openFilm(fromBase64(base64))
    films.set(cols, { film, pens: film.palette.map(c => over(ground, c)), lit: film.palette.map(c => over(ground, c, 0.2)) })
  } catch { failed = true } finally { loading.delete(cols) }
  $.ui.invalidate('ui.render')
}

/** its box is on the page: the clock runs, from the beginning if it was not running. It starts once there is a picture */
export function play($: EngineInterface, requestId: string) {
  if (clock) return
  clock = $.clock.every(20, async () => {
    const fit = size, l = fit ? films.get(sourceFor(fit[0])) : undefined
    if (!fit || !l) return
    if (since === null && !paused) since = CLOCK.now()
    const { s, frame } = now1(l), key = `film-${fit[0]}`
    if (Math.floor(s) !== told) { told = Math.floor(s); $.ui.invalidate('ui.render') }
    if (busy || drawn === `${key}:${frame}`) return          // late: the next one drawn is the one due then
    busy = true
    try { if (!('deny' in await $.ui.blit({ requestId, key, cells: cellsAt(l, frame, fit) }))) drawn = `${key}:${frame}` }
    catch { /* not on the page yet, or no more */ } finally { busy = false }
  })
}
/** its box is gone: nothing ticks, and the next time it starts from the beginning */
export function stop() {
  clock?.cancel()
  clock = null; size = null; kept = null; at = 0; since = null; paused = false; drawn = ''; told = -1; failed = false
}
export function toggle($: EngineInterface) {
  if (paused) { paused = false; since = CLOCK.now() } else { at = secondsIn(); since = null; paused = true }
  $.ui.invalidate('ui.render')
}
export function restart($: EngineInterface) {
  at = 0; paused = false; since = CLOCK.now(); drawn = ''
  $.ui.invalidate('ui.render')
}
