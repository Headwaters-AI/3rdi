// The films: ABOUT's, what 3rdI does; and The third I, on Home while the first feed is read. The widest that fits its box
// (ABOUT's has a vertical version for a narrow one, 3rdi#216), where it is, and its clock (3rdi#196). It goes by the clock,
// not by the frame, so a slow terminal drops frames and never falls behind. The page is redrawn once a second, for the
// time; the picture is repainted in place in between.
import type { EngineInterface } from 'claude-code'
import { openFilm, pigment, type Film } from './brl'

// each width is drawn for itself, and never resized: a grid line is one dot wide, and scaling breaks it into loose dots
export type Reel = 'about' | 'third-i'
const SIZES: Record<Reel, readonly (readonly [number, number])[]> = {
  about: [[106, 30], [98, 28], [90, 26], [82, 24], [74, 20], [66, 18], [58, 16],
    [54, 30], [50, 28], [46, 26], [42, 24], [38, 22]],                  // from here on the vertical one, for a narrow box
  'third-i': [[94, 54], [86, 50], [78, 44], [70, 40], [62, 36], [54, 30], [50, 28], [46, 26], [42, 24], [38, 22]],
}
const LYING = 58, NONE = 0x01000000, WHITE = 0xf5f5f5             // NONE: the pane's own ground shows
const fileOf = (reel: Reel, cols: number) => reel === 'about' ? `film-${cols < LYING ? 'tall-' : ''}${cols}` : `third-i-${cols}`
/** a caption's rows, as many whichever caption is up: ABOUT's narrowest films fold a line that is wider than they are */
const captionRows = (reel: Reel, cols: number) => reel === 'about' && cols < 46 ? 3 : 2
/** the rows under the picture: its caption, an empty one, then the controls */
export const underFilm = (reel: Reel, cols: number) => captionRows(reel, cols) + 2
type Loaded = { film: Film; pens: number[]; lit: number[] }

// newer than the types this is checked with; the engine has both
const toBase64 = (b: Uint8Array): string => (b as unknown as { toBase64(): string }).toBase64()
const fromBase64 = (t: string): Uint8Array => (Uint8Array as unknown as { fromBase64(t: string): Uint8Array }).fromBase64(t)

// by which it is, its width, and whose face it names
const films = new Map<string, Loaded>(), loading = new Set<string>()
const idOf = (reel: Reel, cols: number, me: string) => `${reel} ${cols} ${me}`
/** the clock it goes by */
export const CLOCK = { now: () => performance.now() }
let failed = false
let on: { reel: Reel; fit: readonly [number, number]; id: string } | null = null              // the picture on the page now
let at = 0, since: number | null = null               // seconds in when it last stopped, and when it went on from there
let paused = false
const kept = new Map<Reel, number>()               // where one was when the other took its place
let clock: { cancel: () => void } | null = null
let busy = false, drawn = '', told = -1

/** the widest film that fits in `w` columns and `h` rows, its caption and controls included; null when none does */
export const sizeFor = (reel: Reel, w: number, h: number): readonly [number, number] | null => SIZES[reel].find(([c, r]) => c <= w && r + underFilm(reel, c) <= h) ?? null

export const isPaused = () => paused
export const filmOpen = () => clock !== null
export const filmFailed = () => failed
const lengthOf = (f: Film) => f.frames / f.fps
/** it has been played to its end once, since it began */
export const filmPlayed = (reel: Reel) => { const l = on?.reel === reel ? films.get(on.id) : undefined; return !!l && secondsIn() >= lengthOf(l.film) }
const secondsIn = (now = CLOCK.now()) => at + (since === null ? 0 : (now - since) / 1000)
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const now1 = (l: Loaded) => { const s = secondsIn() % lengthOf(l.film); return { s, frame: Math.floor(s * l.film.fps) % l.film.frames } }

const mixed = (rgb: readonly number[], ground: number, part: number) => rgb.reduce((sum, v, i) => { const b = 16 - i * 8; return sum | Math.round(v * part + (ground >> b & 255) * (1 - part)) << b }, 0)
/** a film's colour on the pane: The third I is drawn for this ground, so its colours are exact; ABOUT's is light on
 *  black, and covers the ground as much as it is light. `part` of it, behind a solid cell */
const inked = (reel: Reel, colour: string, ground: number, part = 1): number => {
  const { rgb, alpha } = reel === 'third-i' ? { rgb: [16, 8, 0].map(b => parseInt(colour, 16) >> b & 255), alpha: 1 } : pigment(colour, false)
  return mixed(rgb, ground, alpha * part)
}
/** a caption's lines as typed so far, one wider than the film folded at a space. The whole line says where, so that no word
 *  moves as it is typed */
export function folded(lines: readonly string[], typed: readonly string[], w: number): string[] {
  return lines.flatMap((line, i) => {
    const out: string[] = []
    let from = 0
    while (line.length - from > w) {
      const cut = line.lastIndexOf(' ', from + w), to = cut > from ? cut : from + w
      out.push(typed[i]!.slice(from, to)); from = cut > from ? cut + 1 : to
    }
    return [...out, typed[i]!.slice(from)]
  })
}
function cellsAt({ film: f, pens, lit }: Loaded, frame: number, { reel, fit: [w, h] }: { reel: Reel; fit: readonly [number, number] }): string {
  const { chars, inks } = f.cells(frame), n = w * h, under = captionRows(reel, w), cells = new Uint32Array((n + w * under) * 3)
  for (let i = 0; i * 3 < cells.length; i++) {
    const pen = inks[i] ?? 0
    // behind a full character, some of its own colour: solid shapes look solid
    cells.set(i < n ? [chars[i]!, pens[pen] ?? WHITE, chars[i] === 0x28ff ? lit[pen] ?? NONE : NONE] : [32, WHITE, NONE], i * 3)
  }
  const said = f.caption(frame)
  if (said) folded(said.lines, said.typed, w).slice(0, under).forEach((line, y) => {
    const x0 = Math.max(0, Math.floor((w - line.length) / 2))
    for (let c = 0; c < line.length && x0 + c < w; c++) cells[(n + y * w + x0 + c) * 3] = line.charCodeAt(c)
  })
  return toBase64(new Uint8Array(cells.buffer))
}

/** the picture to draw now at a size, and its time; null while it is being read from the plugin's own files */
export function filmNow($: EngineInterface, reel: Reel, fit: readonly [number, number], ground: string, me = '~me'): { key: string; w: number; h: number; cells: string; time: string } | null {
  const cols = fit[0], id = idOf(reel, cols, me), l = films.get(id)
  if (on && on.reel !== reel) { kept.set(on.reel, secondsIn()); at = kept.get(reel) ?? 0; since = null; paused = false }
  on = { reel, fit, id }
  if (!l) { void load($, reel, cols, ground, me); return null }
  const { s, frame } = now1(l)
  told = Math.floor(s)
  return { key: fileOf(reel, cols), w: cols, h: fit[1] + captionRows(reel, cols), cells: cellsAt(l, frame, on), time: `${mmss(s)} / ${mmss(lengthOf(l.film))}` }
}
async function load($: EngineInterface, reel: Reel, cols: number, ground: string, me: string) {
  const id = idOf(reel, cols, me)
  if (loading.has(id) || failed) return
  loading.add(id)
  try {
    const { base64 } = await $.fs.read(`${$.plugin.root}/assets/${fileOf(reel, cols)}.brl`, { as: 'bytes' })
    const film = openFilm(fromBase64(base64), me), under = parseInt(ground.replace('#', ''), 16)
    films.set(id, { film, pens: film.palette.map(c => inked(reel, c, under)), lit: film.palette.map(c => inked(reel, c, under, 0.2)) })
  } catch { failed = true } finally { loading.delete(id) }
  $.ui.invalidate('ui.render')
}

/** its box is on the page: the clock runs, from the beginning if it was not running. It starts once there is a picture */
export function play($: EngineInterface, requestId: string) {
  if (clock) return
  clock = $.clock.every(20, async () => {
    const l = on ? films.get(on.id) : undefined
    if (!on || !l) return
    const now = on
    if (since === null && !paused) since = CLOCK.now()
    const { s, frame } = now1(l), key = fileOf(now.reel, now.fit[0])
    if (Math.floor(s) !== told) { told = Math.floor(s); $.ui.invalidate('ui.render') }
    if (busy || drawn === `${key}:${frame}`) return          // late: the next one drawn is the one due then
    busy = true
    try { if (!('deny' in await $.ui.blit({ requestId, key, cells: cellsAt(l, frame, now) }))) drawn = `${key}:${frame}` }
    catch { /* not on the page yet, or no more */ } finally { busy = false }
  })
}
/** its box is gone: nothing ticks, and the next time it starts from the beginning */
export function stop() {
  clock?.cancel()
  clock = null; on = null; kept.clear(); at = 0; since = null; paused = false; drawn = ''; told = -1; failed = false
}
export function toggle($: EngineInterface) {
  if (paused) { paused = false; since = CLOCK.now() } else { at = secondsIn(); since = null; paused = true }
  $.ui.invalidate('ui.render')
}
export function restart($: EngineInterface) {
  at = 0; paused = false; since = CLOCK.now(); drawn = ''
  $.ui.invalidate('ui.render')
}
