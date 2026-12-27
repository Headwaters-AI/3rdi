// The way in (#2840): the map a person has a month or two on, drawn behind the welcome and the boxes that open an
// account, with our name and some example feeds on the line above it. The goals are made up; the drawing is the
// app's own (blocks.ts). Pure rows, as the app draws them.
import { draw, type BlockNode, type Seg } from './blocks'
import type { Entry } from './hopper'
import { air, isAir } from './sky'
import { AGENT, btn, g, K, pad, TASKS, taskColor, width, wrap, type Row, type Sg } from './app'

const sp = (n: number): Row => (n > 0 ? [{ t: ' '.repeat(n) }] : [])
export const mid = (r: Row, n: number): Row => { const l = Math.max(0, Math.floor((n - width(r)) / 2)); return pad([...sp(l), ...r], n) }

// each goal: its name, its middle and size on a canvas of 110 by 41, the first colour its agents take, and its
// steps: d done, o open, b blocked, w waiting, t an agent on it, each with its own parts in brackets. The open
// parts of an agent's step are its work too: they have its colour, and its ghost eats its way through them all
const GOALS: [string[], number, number, number, number, number, string][] = [
  [['Elm Street has', 'a place to', 'eat and sing'], 55, 21, 56, 26, 0, 'wo(ot(odd)o(boo))o(o(od)b)o(t(obo)d(dddd)o(do))o(o(ddo)t(bod))o(o(dwdo)o(do)o(dbd))t(d(dd)o(bddb)o(bo))o(t(dobb)o(owo)o(bb)d(dd))o(o(ddb)d(ddd)o(ddbw)o(wo))'],
  [['I am strong', 'and rested'], 18, 8, 38, 17, 1, 'doo(d(dd)t(obbd))o(d(dd)t(dob)o(dodd))oo(t(wobo)o(bdbd)o(od)o(dw))'],
  [['I play the', 'accordion well'], 91, 8, 38, 17, 2, 'o(o(bdb)t(wobd)o(bddd))o(o(dbd)o(bdd)o(wbd))t(o(odo)o(obd)d)o(o(bwd)o(doo)o(dbd)d)o(t(dbo)b)o(o(bod)o(wd)o(dw))'],
  [['The book is', 'in the shops'], 17, 35, 38, 17, 3, 'o(d(dddd)t(do))o(o(bod)t(ddo)d(dddd)o(oodb))o(o(bdb)o(dw)ob)t(o(ddw)o(ddb))o(o(wd)o(od))o'],
  [['My house is', 'calm and open'], 92, 34, 38, 17, 4, 'o(o(do)t(odoo)o(dow))o(t(bo)o(wowo))o(o(dobd)o)t(o(wdd)o(dwo)d(dd)d)o(d(ddd)o(bbd)d(dd))o(o(boo)d(dd))'],
  [['The garden', 'feeds us'], 55, 40, 34, 14, 5, 't(doo)o(wdo)o(ddbb)d(dd)d(dd)'],
  [['I owe nobody', 'anything'], 9, 21, 26, 12, 6, 'o(bdo)to(do)o(ob)'],
  [['The river', 'is clean'], 101, 21, 26, 12, 7, 'o(do)t(ood)o(doo)b'],
]
const WORKING = GOALS.reduce((n, x) => n + x[6].split('t').length - 1, 0)
const W = 110, H = 48
const TRUTH: Record<string, BlockNode['truth']> = { d: 'proved', o: 'open', b: 'waits', w: 'waiting', t: 'working' }
const nodesOf = (steps: string, color: number): BlockNode[] => {
  const out: BlockNode[] = [{ number: '1', key: 'goal', truth: 'open', fill: 0, goal: true, op: 'and' }]
  const at = [0], path = ['1'], mine: (string | undefined)[] = [undefined]
  for (const ch of steps) {
    if (ch === '(') { path.push(out[out.length - 1]!.number); mine.push(out[out.length - 1]!.color); out[out.length - 1]!.op = 'and'; at.push(0); continue }
    if (ch === ')') { path.pop(); at.pop(); mine.pop(); continue }
    const number = `${path[path.length - 1]}.${++at[at.length - 1]!}`, c = taskColor(color % TASKS.length), under = ch === 'o' ? mine[mine.length - 1] : undefined
    out.push({ number, key: number, truth: under ? 'working' : TRUTH[ch]!, fill: 0, op: null, ...(ch === 't' ? { color: c, sprite: { glyph: AGENT, color: c } } : under ? { color: under } : {}) })
    if (ch === 't') color++
  }
  return out
}
type Cell = Seg | null
/** the whole made-up map, on its own canvas; the first goals win where two would touch */
const canvas = (tick: number): Cell[][] => {
  const all: Cell[][] = Array.from({ length: H }, () => Array.from({ length: W }, () => null))
  for (const [name, cx, cy, w, h, color, steps] of GOALS) {
    const mine: [number, number, Seg][] = []
    draw(nodesOf(steps, color), w, h, { label: name, arms: true, tick }).lines.forEach((l, j) => {
      let x = cx - Math.floor(w / 2)
      const y = cy - Math.floor(h / 2) + j
      for (const z of l) for (const ch of z.text) {
        if (!isAir({ ...z, text: ch }) && y >= 0 && y < H && x >= 0 && x < W && ![-1, 0, 1].some(d => all[y]![x + d])) mine.push([x, y, { ...z, text: ch }])
        x++
      }
    })
    for (const [x, y, z] of mine) all[y]![x] = z
  }
  return all
}
let KEPT: { tick: number; map: Cell[][] } | null = null
/** `n` cells of the clouds behind a map, from (x, y) on it */
export const airRow = (x: number, y: number, n: number, quiet = false): Row => air(x, y, n, quiet).map(z => ({ t: z.text, fg: z.color }))
/** the clouds with no map in them yet, and what is said in the middle of them */
export const emptySky = (w: number, h: number, text = ''): Row[] => {
  const rows = Array.from({ length: h }, (_, y) => airRow(0, y, w)), ls = text ? wrap(text, Math.min(72, w - 10)) : []
  if (!ls.length) return rows
  const bw = Math.max(...ls.map(l => [...l].length)) + 6, box = [sp(bw), ...ls.map(l => mid(g(l, K.bright), bw)), sp(bw)]
  return over(rows, box, Math.floor((w - bw) / 2), Math.max(0, Math.floor((h - box.length) / 2)), w)
}
/** the part of it a pane of w by h shows, its middle in the middle of the first `seen` lines */
export const grownMap = (w: number, h: number, tick = 0, seen = h): Row[] => {
  const t = Math.floor(tick / 2)
  if (KEPT?.tick !== t) KEPT = { tick: t, map: canvas(t * 2) }
  const dx = Math.floor((W - w) / 2), dy = seen >= H ? Math.floor((H - seen) / 2) : Math.max(0, Math.min(H - seen, 21 - Math.floor(seen / 2)))
  return Array.from({ length: h }, (_, y) => {
    const row: Row = []
    for (let x = 0; x < w; x++) {
      const here = (q: number) => KEPT!.map[y + dy]?.[q + dx], z = here(x)
      if (!z) { let q = x + 1; while (q < w && !here(q)) q++; row.push(...airRow(x + dx, y + dy, q - x)); x = q - 1; continue }
      const s: Sg = { t: z.text, fg: z.color, b: !!z.bold, ...(z.bg ? { bg: z.bg } : {}) }
      const last = row[row.length - 1]
      if (last && last.fg === s.fg && last.bg === s.bg && !!last.b === !!s.b) last.t += s.t
      else row.push(s)
    }
    return row
  })
}
// what a feed can be: mail, messages, time, code, notes, money, design, work chat, files
const SHOWN = ['GMAIL', 'SIGNAL', 'CALENDAR', 'GITHUB ISSUES', 'NOTION', 'STRIPE', 'FIGMA', 'SLACK', 'GOOGLE DRIVE']
/** our name and example feeds, as Home's own top line shows them: nothing here can be pressed yet */
export const exampleLine = (w: number): Row[] => {
  const end = g(`${AGENT} ${WORKING} at work`, TASKS[0]), tail = g(' sync in 4m', K.dim)
  const row: Row = [...sp(2), ...g('∴ 3rdI', K.bright, true), ...sp(2)]
  const room = w - 3 - width(end) - width(tail) - 6
  for (const f of SHOWN) { if (width(row) + f.length + 3 > room) break; row.push(...g(` ${f} `, K.bright, true, K.btn), ...sp(1)) }
  row.push(...g(' ALL ', K.dim, true, K.field), ...tail)
  return [pad([...pad(row, w - 2 - width(end)), ...end], w), [...sp(2), ...g('─'.repeat(Math.max(0, w - 4)), K.line)]]
}
/** `box` laid over `rows`, its top left corner at (x, y). What is under it is a picture: nothing there is pressed */
export const over = (rows: Row[], box: Row[], x: number, y: number, w: number): Row[] => rows.map((r, i) => {
  const b = box[i - y]
  if (!b) return r
  const chars = r.flatMap(s => [...s.t].map((t): Sg => ({ t, fg: s.fg, bg: s.bg, b: s.b })))
  return [...chars.slice(0, x), ...sp(x - chars.length), ...b, ...chars.slice(x + width(b), w)]
})
/** the yellow double-lined box set-up happens in: a title, what it asks, its one button, and at the top right
 * `close`, where it can be left */
export const askBox = (title: string, body: Row[], w: number, close: Row = []): Row[] => {
  // as few lines as the title fits on, evenly long
  const inner = w - 2, n = wrap(title, inner - 8).length
  let k = 12; while (wrap(title, k).length > n) k++
  const line = (r: Row): Row => [...g('║', K.wait, false, K.bg), ...pad(r, inner).map(s => s.input ? s : { ...s, bg: s.bg ?? K.bg }), ...g('║', K.wait, false, K.bg)]
  const edge = (a: string, z: string): Row => g(`${a}${'═'.repeat(inner)}${z}`, K.wait, false, K.bg)
  const top: Row = close.length ? [...g(`╔${'═'.repeat(inner - 1 - width(close))}`, K.wait, false, K.bg), ...close, ...g('═╗', K.wait, false, K.bg)] : edge('╔', '╗')
  return [top, line([]), ...wrap(title, k).map(l => line(mid(g(l, K.white, true), inner))), line([]), ...body.map(line), line([]), edge('╚', '╝')]
}
export const TAGLINE = ['AI has a left brain.', '3rdI gives it the right.', 'You set the goals.']
/** the lines under the first screen's map: the tagline, a message, the buttons, and the space around them */
const FOOT = TAGLINE.length + 4
/** a set-up box in the middle of the grown map, whose goals stay where the first screen has them */
export const askPage = (title: string, body: Row[], cols: number, rows: number, close: Row = []): Row[] => {
  const w = Math.min(cols - 2, 58), box = askBox(title, body.map(r => mid(r, w - 2)), w, close)
  return over([...exampleLine(cols), ...grownMap(cols, Math.max(0, rows - 2), 0, Math.max(0, rows - 2 - FOOT))], box, Math.floor((cols - w) / 2), Math.max(2, Math.floor((rows - box.length) / 2)), cols)
}
/** the first screen: the map, the tagline, LOGIN and SIGN UP */
export const welcomePage = (cols: number, rows: number, tick: number, login: Row, signup: Row, said: string | null): Row[] => {
  const foot: Row[] = [[], ...TAGLINE.map(t => mid(g(t, K.wait, true), cols)), said ? mid(g(said, K.alert), cols) : [], mid([...login, ...sp(7), ...signup], cols), []]
  return [...exampleLine(cols), ...grownMap(cols, Math.max(0, rows - 2 - FOOT), tick), ...foot]
}
/** the one line 3rdI speaks on, at the foot of a page */
export const noteLines = (text: string, w: number): Row[] => wrap(text, Math.min(104, w - 4)).map(l => mid(g(l, K.accent), w))
export const wide = (key: string, label: string, primary: boolean, on: () => unknown): Row =>
  btn(key, `  ${label}  `, false, on, label, false, primary ? K.ink : K.bright, primary ? K.wait : K.btn)
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
const count = (n: number) => COUNT[n] ?? String(n)
const Count = (n: number) => count(n).replace(/^./, c => c.toUpperCase())
const goalsWord = (n: number) => `${count(n)} goal${n === 1 ? '' : 's'}`
/** what Home knows when it chooses its one line */
export type Now = {
  /** the proposal at the bottom, and whether taking it opens JOIN */
  e?: Entry; paid?: boolean
  /** goals on the map; those the agent found (while the first ones are chosen, the answered ones too); those rejected here */
  live: number; found: number; rejected: number
  /** the feed being read or turned into goals now, and the one whose goals these are */
  reading: string | null; from: string | null
  /** agents at work, whether one has finished here, whether ~me is being compiled */
  failed: string | null   // a feed that could not be read
  work: number; looking: boolean; begun: boolean; compiling: boolean
  /** the goal a never-paid account works on; undefined once it has paid */
  working?: string | null
}
/** Home's line: what just happened and what can happen next, while the map is new or when something big is proposed.
 *  Null the rest of the time */
export const homeNote = (n: Now): string | null => {
  const e = n.e?.eyebrow, early = n.live <= 3 && !n.begun
  if (e === 'EXPAND GOAL') { const k = n.e!.change?.broad?.parts.filter(p => !p.isNew && !p.depth).length ?? 0; return k > 1 ? `${Count(k)} of your goals are part of something bigger.` : 'This goal is part of something bigger.' }
  if (e === 'DEFINE PURPOSE') return 'One thread runs through everything on your map. Is this your purpose?'
  if (e === 'CREATE FACE') return 'A face is specialized intelligence. This one would work on a goal you already have.'
  if (n.compiling) return '~me is learning how you make the call.'
  if (e === 'AWAKEN ~ME') return '✓ Your agent made its move. The result is in the chat, and the next call is yours.'
  if (n.reading && !n.live) return 'Your agent is reading your feed and building your causal state. Give it a few minutes.'
  if (e === 'CREATE GOAL' && early) return `Your agent found ${goalsWord(n.found)}${n.from ? ` in ${n.from}` : ''}. Select ${n.found === 1 ? 'it if you want it on' : 'those you want to add to'} your map.`
  if (!n.live && n.failed) return `${n.failed} could not be read this time. Press it above to see why and try again.`
  if (!n.live) return n.rejected ? `None of the ${count(n.rejected)} were right. Start with one of your own.`.replace('None of the one were', 'That one was not') : 'Your map starts with one thing you want to be true.'
  if (n.reading) return `Your agent is reading ${n.reading}. What it finds joins your map.`
  const free = n.working === null ? ' This becomes the goal you work on for free.' : ''
  if (e === 'TASK' && n.paid && n.working) return `Your agent can move a second goal at the same time: ${n.e!.change?.goal ?? ''}.`
  if (n.work && (early || n.working !== undefined)) return `${AGENT} Your agent is on it. Watch it work on your map.`
  if (e === 'TASK' && (early || n.working !== undefined)) return `Your agent sees a move it can make for you.${free}`
  if (!n.e && early && n.looking) return 'This is your map, and it is all real. Your agent is looking for its first move.'
  return null
}
