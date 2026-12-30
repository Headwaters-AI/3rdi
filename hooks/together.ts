// Together: what LEARN MORE on AWAKEN ~ME sets off, over all of Home under its top line (videos/together). It starts from
// the page as it was pressed, into ~me's own flower, and stays on its last picture until JOIN FORCES or LATER is pressed:
// those are the page's own buttons, in the place the scene gives them.
import { AT, draw, END, type Buttons, type Home } from './together/scene'
import type { Frame } from './grows/scene'
import { CLOCK } from './film'
import { pack, SCENES, TOP, type Part } from './grows'
import { overPage, type Sheet } from './mapped'

type Play = { state: string; since: number; was: Sheet; w: number; h: number; home: Home }
let play: Play | null = null
const seconds = () => play ? (CLOCK.now() - play.since) / 1000 : 0
export const isTogether = (state: string | null | undefined): boolean => !!play && play.state === state

/** LEARN MORE was pressed on this page: `flower` is ~me's */
export function playTogether(state: string, was: Sheet, flower: string): boolean {
  const own = was.beds.find(b => b.id === flower)
  if (!own) return false
  play = { state, since: CLOCK.now(), was, w: was.w, h: was.h, home: { flower: own, others: was.beds.filter(b => b !== own), foot: was.foot + TOP } }
  return true
}
/** a button was pressed, or another account is here */
export const endTogether = () => { play = null }

/** some rows of a frame, as a picture of their own */
const rowsOf = (f: Frame, from: number, to: number): Frame => {
  const a = (from - TOP) * f.cols, b = to * f.cols
  return { cols: f.cols, rows: to - from + TOP, chars: f.chars.subarray(a, b), inks: f.inks.subarray(a, b), grounds: f.grounds.subarray(a, b), bold: f.bold.subarray(a, b) }
}
// the page itself is drawn once a second: its buttons take the place of the scene's as one begins
const PRESSED = Math.ceil(AT.buttons + 0.6)
/** one picture; once its buttons are there, one over them and one under */
function pictures(t: number): { parts: Part[]; buttons?: Buttons } {
  const { w, h, was, home } = play!, f = draw(t, w, h + TOP, home) as Frame & { buttons?: Buttons }, b = t >= PRESSED ? f.buttons : undefined
  if (!b) return { parts: [pack('together', f, overPage(t, was, w, h))] }
  const [, y, , tall] = b.join
  return { parts: [pack('together', rowsOf(f, TOP, y)), pack('together-low', rowsOf(f, y + tall, h + TOP))], buttons: b }
}
// it only breathes at its end, for as long as it is up: that is drawn less often
SCENES.set('together', { seconds, over: () => !play, fps: t => t >= END ? 4 : undefined, parts: t => play ? pictures(t).parts : [] })
/** the page now, w by h */
export function together(w: number, h: number): { parts: Part[]; buttons?: Buttons } {
  Object.assign(play!, { w, h })
  return pictures(seconds())
}
