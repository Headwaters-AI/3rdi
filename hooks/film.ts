// The film of what 3rdI does: in ABOUT, and on Home while the first feed is read. The widest that fits its box, where it is, and its clock (3rdi#196). It goes by the clock, not by the
// frame, so a slow terminal drops frames and never falls behind. The page is redrawn once a second, for the time; the
// picture is repainted in place in between.
import type { EngineInterface } from 'claude-code'
import { openFilm, type Film } from './brl'

// each width is drawn for itself, and never resized: a grid line is one dot wide, and scaling breaks it into loose dots
const SIZES = [[94, 54], [86, 50], [78, 44], [70, 40], [62, 36], [54, 30], [50, 28], [46, 26], [42, 24], [38, 22]] as const
const NONE = 0x01000000, WHITE = 0xf5f5f5             // NONE: the pane's own ground shows
/** a caption's rows, as many whichever caption is up */
const SAID = 2
/** the rows under the picture: its caption, an empty one, then the controls */
export const UNDER = SAID + 2
type Loaded = { film: Film; pens: number[]; lit: number[] }

// newer than the types this is checked with; the engine has both
const toBase64 = (b: Uint8Array): string => (b as unknown as { toBase64(): string }).toBase64()
const fromBase64 = (t: string): Uint8Array => (Uint8Array as unknown as { fromBase64(t: string): Uint8Array }).fromBase64(t)

// by its width and whose face it names
const films = new Map<string, Loaded>(), loading = new Set<string>()
const idOf = (cols: number, me: string) => `${cols} ${me}`
/** the clock it goes by */
export const CLOCK = { now: () => performance.now() }
let failed = false
let on: { fit: readonly [number, number]; id: string } | null = null              // the picture on the page now
let at = 0, since: number | null = null               // seconds in when it last stopped, and when it went on from there
let paused = false
let clock: { cancel: () => void } | null = null
let busy = false, drawn = '', told = -1

/** the widest film that fits in `w` columns and `h` rows, its caption and controls included; null when none does */
export const sizeFor = (w: number, h: number): readonly [number, number] | null => SIZES.find(([c, r]) => c <= w && r + UNDER <= h) ?? null

export const isPaused = () => paused
export const filmOpen = () => clock !== null
export const filmFailed = () => failed
const lengthOf = (f: Film) => f.frames / f.fps
/** it has been played to its end once, since it began */
export const filmPlayed = () => { const l = on ? films.get(on.id) : undefined; return !!l && secondsIn() >= lengthOf(l.film) }
const secondsIn = (now = CLOCK.now()) => at + (since === null ? 0 : (now - since) / 1000)
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const now1 = (l: Loaded) => { const s = secondsIn() % lengthOf(l.film); return { s, frame: Math.floor(s * l.film.fps) % l.film.frames } }

/** its colours are exact, drawn for the pane's ground. Behind a solid cell, a fifth of its own over that ground */
const behind = (colour: number, ground: number) => [16, 8, 0].reduce((sum, b) => sum | Math.round((colour >> b & 255) * 0.2 + (ground >> b & 255) * 0.8) << b, 0)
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
function cellsAt({ film: f, pens, lit }: Loaded, frame: number, [w, h]: readonly [number, number]): string {
  const { chars, inks } = f.cells(frame), n = w * h, cells = new Uint32Array((n + w * SAID) * 3)
  for (let i = 0; i * 3 < cells.length; i++) {
    const pen = inks[i] ?? 0
    // behind a full character, some of its own colour: solid shapes look solid
    cells.set(i < n ? [chars[i]!, pens[pen] ?? WHITE, chars[i] === 0x28ff ? lit[pen] ?? NONE : NONE] : [32, WHITE, NONE], i * 3)
  }
  const said = f.caption(frame)
  if (said) folded(said.lines, said.typed, w).slice(0, SAID).forEach((line, y) => {
    const x0 = Math.max(0, Math.floor((w - line.length) / 2))
    for (let c = 0; c < line.length && x0 + c < w; c++) cells[(n + y * w + x0 + c) * 3] = line.charCodeAt(c)
  })
  return toBase64(new Uint8Array(cells.buffer))
}

/** the picture to draw now at a size, and its time; null while it is being read from the plugin's own files */
export function filmNow($: EngineInterface, fit: readonly [number, number], ground: string, me = '~me'): { key: string; w: number; h: number; cells: string; time: string } | null {
  const cols = fit[0], id = idOf(cols, me), l = films.get(id)
  on = { fit, id }
  if (!l) { void load($, cols, ground, me); return null }
  const { s, frame } = now1(l)
  told = Math.floor(s)
  return { key: `film-${cols}`, w: cols, h: fit[1] + SAID, cells: cellsAt(l, frame, fit), time: `${mmss(s)} / ${mmss(lengthOf(l.film))}` }
}
async function load($: EngineInterface, cols: number, ground: string, me: string) {
  const id = idOf(cols, me)
  if (loading.has(id) || failed) return
  loading.add(id)
  try {
    const { base64 } = await $.fs.read(`${$.plugin.root}/assets/film-tall-${cols}.brl`, { as: 'bytes' })
    const film = openFilm(fromBase64(base64), me), pens = film.palette.map(c => parseInt(c, 16)), under = parseInt(ground.replace('#', ''), 16)
    films.set(id, { film, pens, lit: pens.map(c => behind(c, under)) })
  } catch { failed = true } finally { loading.delete(id) }
  $.ui.invalidate('ui.render')
}

/** its box is on the page: the clock runs, from the beginning if it was not running. It starts once there is a picture */
export function play($: EngineInterface, requestId: string) {
  if (clock) return
  clock = $.clock.every(20, async () => {
    const l = on ? films.get(on.id) : undefined
    if (!on || !l) return
    const { fit } = on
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
  clock = null; on = null; at = 0; since = null; paused = false; drawn = ''; told = -1; failed = false
}
export function toggle($: EngineInterface) {
  if (paused) { paused = false; since = CLOCK.now() } else { at = secondsIn(); since = null; paused = true }
  $.ui.invalidate('ui.render')
}
export function restart($: EngineInterface) {
  at = 0; paused = false; since = CLOCK.now(); drawn = ''
  $.ui.invalidate('ui.render')
}
