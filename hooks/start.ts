// The way in (#2840): a goal as it grows on a person's map, drawn behind the welcome and the boxes that open an
// account, with our name and some example feeds on the line above it. The goal is made up; the drawing is the
// app's own (blocks.ts). Pure rows, as the app draws them.
import { MARK, voice } from './voice'
import { draw, type BlockNode, type Seg } from './blocks'
import { cellsOf, tallCells, cleared, freeSlot, GONE_MS, GROUND, GROWN_MS, roomFor, xOf, type Bed } from './flowers'
import type { Entry } from './hopper'
import { air, isAir, thin, underside } from './sky'
import { BITE_MS, breath, flightMs, mix, rainFrom, raining, stepsOf, shower, typed, wayTo, WET, wetAir, wetCells, type Bite, type Spot } from './weather'
import { AGENT, atWork, btn, evenly, g, K, muted, pad, TASKS, taskColor, width, wrap, type Row, type Sg } from './app'

const sp = (n: number): Row => (n > 0 ? [{ t: ' '.repeat(n) }] : [])
export const mid = (r: Row, n: number): Row => { const l = Math.max(0, Math.floor((n - width(r)) / 2)); return pad([...sp(l), ...r], n) }

// one goal, and how it goes, round after round: a ghost puts premises in, agents come and make some of them true, and
// the next round begins. Each premise is written as the round it comes in and what becomes of it: a digit is the round
// an agent makes it true, with its parts; d is true already, o open, b blocked, w waiting. Its parts are in brackets
/** what 3rdI does while the goal grows, said in its middle: each as that begins, once a round. The last stays at the end */
export const STAGES = [['Ingesting', 'your feeds'], ['Mapping', 'your', 'information'], ['Understanding', 'you'], ['Learning', 'your goals'], ['I see you'], ['I AM 3rdI']]
export const SAID_MS = 1500
// the hole in the goal's middle has room for the longest, so its shape stays as the words change
const ROOM = { w: Math.max(...STAGES.flat().map(l => l.length)), h: Math.max(...STAGES.map(l => l.length)) }
const HOLE = Array<string>(ROOM.h).fill(' '.repeat(ROOM.w))
const STEPS = '00(0o(0o0o)0o)1o(11(1o1o)23(2o2o)2b3o(34(3o3o3o)4b4d)5o(55(5o5o)5d))01(0o0o1d)3o(3d3d4o(45(4o4o)4w)5b)0o(00(0o0o)12(1o1o)1b2o(23(2o)3d)4o(45(4o4o)5d))'
  + '0o(00(0o0o)01(0o0o)22(2o2o2o)3o(34(3o3o)3b)5o(55(5o5o)5b))4o(44(4o4o)4d5o(55(5o5o5o)5w))2o(22(2o2o)33(3o3o)4o(45(4o4o)4d))'
export const LAST = Math.max(...[...STEPS].filter(c => c >= '0' && c <= '9').map(Number))
const TRUTH: Record<string, BlockNode['truth']> = { d: 'proved', o: 'open', b: 'waits', w: 'waiting' }
// what the agents of a round have done: nothing yet, at work on it, or made it true
type Phase = 'open' | 'work' | 'done'
const jobsBefore = (round: number) => (STEPS.match(/\d./g) ?? []).filter(x => !TRUTH[x[1]!] && Number(x[1]) < round).length
const nodesOf = (round: number, phase: Phase): BlockNode[] => {
  const out: BlockNode[] = [{ number: '1', key: 'goal', truth: 'open', fill: 0, goal: true, op: 'and' }]
  // `there`: is what it hangs from there yet; `state`: what the agent above made of it
  type Up = { number: string; n: number; there: boolean; state?: { truth: BlockNode['truth']; color?: string } }
  const ups: Up[] = [{ number: '1', n: 0, there: true }]
  // two rounds overlap: their agents have other colours
  let last: Up = ups[0]!, hues = jobsBefore(round)
  for (let i = 0; i < STEPS.length; i++) {
    if (STEPS[i] === '(') { ups.push(last); continue }
    if (STEPS[i] === ')') { ups.pop(); continue }
    const from = Number(STEPS[i]), fate = STEPS[++i]!, up = ups[ups.length - 1]!, job = TRUTH[fate] ? -1 : Number(fate), there = up.there && from <= round
    if (!there) { last = { number: '', n: 0, there: false }; continue }
    const number = `${up.number}.${++up.n}`, parent = out.find(x => x.number === up.number)!
    parent.op = 'and'
    const color = job === round ? taskColor(hues++ % TASKS.length) : undefined
    const mine = job < 0 ? undefined : job < round || job === round && phase === 'done' ? { truth: 'proved' as const } : color && phase === 'work' ? { truth: 'working' as const, color } : { truth: 'open' as const }
    const is = fate === 'd' || fate === 'b' || fate === 'w' ? { truth: TRUTH[fate]! } : mine ?? up.state ?? { truth: 'open' as const }
    out.push({ number, key: number, fill: 0, op: null, ...is, ...(color && phase === 'work' ? { sprite: { glyph: AGENT, color } } : {}) })
    last = { number, n: 0, there: true, ...(mine ? { state: mine } : up.state ? { state: up.state } : {}) }
  }
  return out
}
/** `who`: the colour of the agent whose ghost this is */
type Cell = Seg & { who?: string }
type Form = Map<number, Cell>
// the goal in the middle of a pane of w by h, by cell; with a tick its agents' ghosts are on it
const DRAWN = new Map<string, { tick?: number; cells: Form }>()
export const formAt = (w: number, h: number, round: number, phase: Phase, tick?: number): Form => {
  const key = `${w}|${h}|${round}|${phase}|${tick !== undefined}`, had = DRAWN.get(key)
  if (had && had.tick === tick) return had.cells
  // it takes more room each round, always about the same middle
  const k = 0.55 + 0.45 * round / LAST, even = (n: number, of: number) => n - (of - n) % 2, gw = even(Math.min(w - 2, Math.round(92 * k)), w), gh = even(Math.max(4, Math.min(h, Math.round(42 * k))), h), cells: Form = new Map(), nodes = nodesOf(round, phase)
  if (gw > 8 && h > 2) draw(tick === undefined ? nodes.map(n => ({ ...n, sprite: undefined })) : nodes, gw, gh, { label: HOLE, arms: true, ...(tick === undefined ? {} : { tick }) }).lines.forEach((l, j) => {
    let x = Math.floor((w - gw) / 2), who: string | undefined
    const y = Math.floor((h - gh) / 2) + j
    for (const z of l) for (const ch of z.text) {
      who = z.sprite ? z.color ?? who : undefined
      if (!isAir({ ...z, text: ch }) && y >= 0 && y < h && x >= 0 && x < w) cells.set(y * w + x, { ...z, text: ch, ...(who ? { who } : {}) })
      x++
    }
  })
  if (DRAWN.size > 120) DRAWN.clear()
  DRAWN.set(key, { ...(tick === undefined ? {} : { tick }), cells })
  return cells
}
/** `n` cells of the clouds behind a map, from (x, y) on it */
export const airRow = (x: number, y: number, n: number, quiet = false): Row => air(x, y, n, quiet).map(z => ({ t: z.text, fg: z.color }))
/** a row of clouds from (x, y) on it, `down` rows into the ground: the lower, the fewer its dots */
export const thinRow = (r: Row, x: number, y: number, down: number): Row => down < 0 ? r : r.map(s => { const t = thin(s.t, x, y, down); x += [...s.t].length; return { ...s, t } })
/** the clouds with no map in them yet, and what is said in the middle of them */
export const emptySky = (w: number, h: number, text = '', sky = (y: number): Row => airRow(0, y, w), fg = K.bright): Row[] => {
  const rows = Array.from({ length: h }, (_, y) => sky(y)), ls = text ? evenly(text, Math.min(64, w - 18)) : []
  if (!ls.length) return rows
  const bw = Math.max(...ls.map(l => [...l].length)) + 6, box = [sp(bw), ...ls.map(l => mid(g(l, fg), bw)), sp(bw)]
  return over(rows, box, Math.floor((w - bw) / 2), Math.max(0, Math.floor((h - box.length) / 2)), w)
}
// ---- the opening: rain from the feeds, and a ghost that leaves its flower at once and eats its way over the goal's place row by
// row, as a typewriter goes: each bite of cloud becomes what the goal has there, a letter, a block, a diamond. Agents
// come when it is half done (sooner in later rounds), each to its own step. Every ghost leaves from a flower of its own
// at the foot of the map: those of the first round stand there from the start, the later ones grow before their ghosts go. They turn it into their colour bite by bite, then make it true the
// same way, and go. When they are half done two ghosts put new premises in: they eat what changes, the goal takes another
// shape, and more agents come. None gets to a cell before the one ahead is done with it.
// The agents of the last round stay at work. It runs once, while the first screen is looked at; then the map is as it stays
const HUE = 75, CLEAR = 150
type Trip = { color: string; at: number[]; way: Spot[] }
type Job = { color: string; to: number }
/** where a ghost leaves from: it sprouts at `born`, opens just before its ghost goes, at `goes`, and then wilts */
export type Flower = { id: string; slot: number; x: number; color: string; born: number; goes: number }
const AHEAD = 7000, OPENS = 1100
const bedOf = (f: Flower, at: number): Bed => ({ id: f.id, color: f.color, mark: AGENT, slot: f.slot, born: f.born, open: at >= f.goes - OPENS, ...(at >= f.goes ? { left: f.goes } : {}) })
/** the buds that are left when all is done, for what comes next: the same whether the opening was watched or not */
const resting = (w: number): Flower[] => {
  const n = roomFor(w)
  return [...new Set([0.12, 0.36, 0.64, 0.9].map(k => Math.round(k * (n - 1))))].map((slot, i) => ({ id: `stay${i}`, slot, x: xOf(slot, n, w), color: [TASKS[1]!, K.wait, TASKS[0]!, TASKS[2]!][i]!, born: -Infinity, goes: Infinity }))
}
/** the rows the goal has of the map's: all but the flowers' ground, which a very low map does without */
export const landOf = (h: number) => h > 12 + GROUND ? h - GROUND : h
/** one round: when each cell takes its form, its colour, and is made true; `half`: when it is far enough for its agents to set out */
type Round = { from: number; half: number; born: Float64Array; hued: Float64Array; made: Float64Array; jobs: Job[] }
type Plan = { rounds: Round[]; trips: Trip[]; flowers: Flower[]; stay: Flower[]; says: { at: number; text: string[] }[]; end: number; next: () => void }
/** when a trip of these bites must start: `soon`, or later if a cell on its way is not free by then */
const startOf = (soon: number, fly: number, bites: readonly Bite[], step: number, free: (c: Spot) => number) => bites.reduce((t, b, i) => b.eats.reduce((t, c) => Math.max(t, free(c) + CLEAR - fly - i * step), t), soon)
let PLAN: { key: string; plan: Plan } | null = null, END = Infinity
const far = (a: Spot, b: Spot) => Math.hypot((a.x - b.x) / 2, a.y - b.y)
/** what happens until `at` and a little after; a round is worked out as the one before begins, so no page waits for all */
export const planOf = (w: number, h: number, at: number): Plan => {
  const key = `${w}|${h}`
  if (PLAN?.key !== key) PLAN = { key, plan: newPlan(w, h) }
  const { plan } = PLAN
  while (plan.rounds.length <= LAST && (!plan.rounds.length || at > plan.rounds[plan.rounds.length - 1]!.from + 900)) plan.next()
  END = plan.end
  return plan
}
const newPlan = (w: number, all: number): Plan => {
  const h = landOf(all), n = roomFor(w)
  const plan: Plan = { rounds: [], trips: [], flowers: [], stay: [], says: [], end: Infinity, next: () => make(plan.rounds.length) }, spot = (k: number): Spot => ({ x: k % w, y: Math.floor(k / w) }), cell = (c: Spot) => c.y * w + c.x
  // the earliest the next round may start, when the agents of this one have made all true, and when all ghosts are done
  let soon = 0, busy = 0, over = 0
  const make = (r: number) => {
    // each round goes a little faster than the one before
    const quick = 1 + r * 0.25, bite = BITE_MS / quick, step = HUE / quick, open = formAt(w, h, r, 'open'), was = r ? formAt(w, h, r - 1, 'done') : new Map<number, Cell>(), before = plan.rounds[r - 1]
    const round: Round = { from: soon, half: soon, born: new Float64Array(w * h).fill(-1), hued: new Float64Array(w * h), made: new Float64Array(w * h).fill(Infinity), jobs: [] }
    plan.rounds.push(round)
    // the ways are around the goal while they can be
    const cost = (q: number, y: number) => open.has(y * w + q) ? 8 : 1, inside = (x: number) => Math.max(0, Math.min(w - 2, x))
    const away = (from: Spot): Spot[] => { const x = inside(from.x); return [...wayTo(w, h, { x, y: 0 }, { x, y: from.y }, cost)].reverse().concat({ x, y: -1 }) }
    // a flower for a ghost that goes at `t` or later: in the free place with most room around it, or the first to be free.
    // This round is known since the one before began, so nothing of it grows sooner
    const known = before ? before.from + 900 : -Infinity
    const plant = (color: string, t: number) => {
      const born = before ? Math.max(known, t - AHEAD) : -Infinity, gone = (k: number) => Math.max(-Infinity, ...plan.flowers.filter(f => f.slot === k).map(f => f.goes + GONE_MS))
      const free = freeSlot(Array.from({ length: n }, (_, slot) => ({ slot })).filter(q => before ? gone(q.slot) > born : plan.flowers.some(f => f.slot === q.slot)), n)
      const slot = free >= 0 ? free : Array.from({ length: n }, (_, k) => k).reduce((b, k) => gone(k) < gone(b) ? k : b, 0), after = free >= 0 ? -Infinity : gone(slot)
      const one: Flower = { id: `f${plan.flowers.length}`, slot, x: xOf(slot, n, w), color, born, goes: t }, x = inside(one.x)
      plan.flowers.push(one)
      return {
        // straight up out of its flower, past the others, and on from there
        way: (to: Spot): Spot[] => [...(h < all ? [{ x, y: h + 1 }, { x, y: h }] : []), ...wayTo(w, h, { x, y: h - 1 }, { x: inside(to.x), y: to.y }, cost)],
        goes: (at: number) => { one.goes = at; if (before) one.born = Math.min(at, Math.max(known, at - AHEAD, after)) },
      }
    }
    // a trip, leg after leg: flown over, or bite by bite
    const trip = (color: string, t: number) => {
      const one: Trip = { color, at: [], way: [] }
      plan.trips.push(one)
      return {
        fly: (way: Spot[]) => { const ms = flightMs(way) / quick; way.forEach((q, i) => { one.way.push(q); one.at.push(t + ms * i / way.length) }); t += ms },
        // where the next bite is not free yet it goes on over what it has eaten, to and fro
        eat: (bites: readonly Bite[], ms: number, eaten: (c: Spot, at: number) => void, free: (c: Spot) => number = () => 0) => {
          const stay = (q: Spot) => { one.way.push({ x: q.x, y: q.y }); one.at.push(t); t += ms }
          bites.forEach((b, i) => {
            const need = b.eats.reduce((m, c) => Math.max(m, free(c) + CLEAR), 0)
            for (let k = 1, d = 1; t < need; k += d) { stay(bites[Math.max(0, i - 1 - k)]!); if (i - 1 - k <= 0 || k > 14) d = -1; else if (k <= 0) d = 1 }
            for (const c of b.eats) eaten(c, t)
            stay(b)
          })
        },
        done: () => { one.at.push(t); return t },
      }
    }
    // the ghost that makes the goal, or puts premises in: it eats only what changes
    const cells = [...new Set([...was.keys(), ...open.keys()])].filter(k => { const p = was.get(k), q = open.get(k); return p?.text !== q?.text || p?.color !== q?.color || p?.bg !== q?.bg }).map(spot)
    // (once the goal stands two go at it, one from its top and one from its middle)
    const ys = cells.map(c => c.y).sort((a, b) => a - b), cut = r ? ys[ys.length >> 1]! : Infinity, free = (c: Spot) => { const m = before?.made[cell(c)] ?? 0; return m < Infinity ? m : 0 }
    let made = r ? Math.max(soon, busy + CLEAR) : soon
    round.from = round.half = Infinity
    for (const part of [cells.filter(c => c.y < cut), cells.filter(c => c.y >= cut)]) {
      if (!part.length) continue
      const bites = typed(part, w), from0 = plant(K.wait, soon), way = from0.way(bites[0]!), fly = flightMs(way) / quick
      const from = startOf(soon, fly, bites, bite, free), go = trip(K.wait, from)
      from0.goes(from)
      go.fly(way); go.eat(bites, bite, (c, t) => { round.born[cell(c)] = t }); made = Math.max(made, go.done())
      round.from = Math.min(round.from, from); round.half = Math.min(round.half, from + fly + bites.length * bite / (r ? 4 : 2))
    }
    if (round.from === Infinity) round.from = round.half = soon
    for (let k = 0; k < round.born.length; k++) if (round.born[k]! < 0) round.born[k] = made
    // its agents, each over the cells that take its colour: from the top of its step, always to the nearest bite left
    const work = formAt(w, h, r, 'work'), hues = nodesOf(r, 'work').filter(n => n.sprite).map(n => n.sprite!.color), taken = new Set<number>()
    let first = Infinity, met = Infinity
    busy = made
    for (const [i, hue] of hues.entries()) {
      const by = new Map<string, Spot[]>()
      for (const [k, z] of work) if (!taken.has(k) && (z.color === hue || z.bg === hue)) { taken.add(k); const c = spot(k), q = `${c.x >> 1}|${c.y}`; by.set(q, [...(by.get(q) ?? []), c]) }
      const left = [...by.values()]
      if (!left.length) { round.jobs.push({ color: hue, to: made }); continue }
      const bites = [left.splice(left.reduce((b, x, i) => x[0]!.y < left[b]![0]!.y ? i : b, 0), 1)[0]!]
      while (left.length) { const p = bites[bites.length - 1]![0]!; bites.push(left.splice(left.reduce((b, x, i) => far(x[0]!, p) < far(left[b]![0]!, p) ? i : b, 0), 1)[0]!) }
      const there = stepsOf(bites, w), from0 = plant(hue, round.half + i * 500 / quick), way = from0.way(there[0]!)
      const from = startOf(round.half + i * 500 / quick, flightMs(way) / quick, there.slice(0, 1), step, c => round.born[cell(c)]!), go = trip(hue, from)
      from0.goes(from)
      first = Math.min(first, from)
      met = Math.min(met, from + flightMs(way) / quick)
      go.fly(way); go.eat(there, step, (c, at) => { round.hued[cell(c)] = at }, c => round.born[cell(c)]!)
      if (r < LAST) {
        // back over it: now it is true, and the ghost goes up and away
        const last = there[there.length - 1]!
        go.eat(stepsOf([[{ x: last.x, y: last.y }], ...bites], w).slice(1), step, (c, at) => { round.made[cell(c)] = at; busy = Math.max(busy, at) })
        go.fly(away(last))
      }
      const to = go.done()
      round.jobs.push({ color: hue, to }); over = Math.max(over, to)
    }
    // the next one comes when they are half done, this one is all made, and what is said of it could be read
    soon = Math.max(round.from + STAGES.length * 1000, made + CLEAR, first < Infinity ? (first + busy) / 2 : made)
    if (r === LAST) {
      // those that stay come up once the last ghosts have gone, one after another
      const last = Math.max(...plan.flowers.map(f => f.goes)) + GONE_MS
      plan.stay = resting(w).map((f, i) => ({ ...f, born: last + 700 * i }))
      plan.end = Math.max(over, soon, ...plan.stay.map(f => f.born + GROWN_MS + 200))
    }
    // all of it is said before the next round begins, so the words never fall behind the ghosts. The agents of the last
    // round stay at work, and so does what is said of them
    const maps = round.from + (r ? 1 : 2) * SAID_MS, when = [round.from, maps, (maps + round.half) / 2, round.half, met, met + SAID_MS]
    const said = when.map((at, i) => ({ at, text: STAGES[i]! })).filter(x => x.at < Infinity)
    const until = r === LAST ? plan.end : soon, gap = Math.min(SAID_MS, (until - round.from) / said.length)
    let next = round.from
    said.forEach((x, i) => { const at = Math.max(next, Math.min(x.at, until - (said.length - i) * gap)); plan.says.push({ at, text: x.text }); next = at + gap })
  }
  return plan
}
let OPENING = { at: 0, seen: 0 }
/** how far into it we are, moved on by each drawing of the first screen; the boxes after it show what was built so far */
export const opening = (now: number): number => {
  if (OPENING.at < END) OPENING.at += now - OPENING.seen < 1000 ? Math.max(0, now - OPENING.seen) : 1
  OPENING.seen = now
  return OPENING.at
}
export const replay = () => { OPENING = { at: 0, seen: 0 } }
export const playing = (now = Date.now()): boolean => now - OPENING.seen < 1000 && (OPENING.at < END || raining(now))
const soFar = () => OPENING.seen ? OPENING.at : Infinity
/** the map in a pane of w by h, the goal in the middle of the first `seen` lines; `at`: how far the opening is, `now`
 *  while it rains */
export const grownMap = (w: number, h: number, tick = 0, seen = h, at = Infinity, now?: number): Row[] => {
  const wet = now === undefined ? undefined : wetCells(now, w, h, 0, 0), land = landOf(seen)
  const sky = (x: number, y: number, n: number): Row => thinRow(wet ? wetAir(wet, x, y, n, 0, 0).map(z => ({ t: z.text, fg: z.color })) : airRow(x, y, n), x, y, land < seen ? y - land : -1)
  const whole = at < Infinity && seen > 1 ? planOf(w, seen, at) : null, plan = whole && at < whole.end ? whole : null
  // the ghosts on their way or at their bites, and the clouds each has just eaten, which close again behind it
  const ghosts = new Map<number, Sg>(), flowers = new Map<number, Cell>()
  if (land < seen) for (const f of plan ? [...plan.flowers, ...plan.stay] : resting(w)) {
    const ps = cellsOf(bedOf(f, plan ? at : 0), f.x, plan ? at : 0)
    for (const q of cleared(ps)) if (q.x >= 0 && q.x < w) flowers.set((land + q.row) * w + q.x, { text: ' ', color: K.white } as Cell)
    for (const p of ps) if (p.x >= 0 && p.x < w) flowers.set((land + p.row) * w + p.x, { text: p.ch, color: p.color, ...(p.bold ? { bold: true } : {}) } as Cell)
  }
  if (plan && now !== undefined) for (const { color, at: ts, way } of plan.trips) {
    if (at < ts[0]! || at >= ts[ts.length - 1]!) continue
    let n = 0; while (n + 1 < way.length && ts[n + 1]! <= at) n++
    for (const q of way.slice(Math.max(0, n - 7), n)) if (q.y >= 0) for (const x of [q.x, q.x + 1]) ghosts.set(q.y * w + x, { t: ' ' })
    const p = way[n]!
    if (p.y >= 0) { ghosts.set(p.y * w + p.x, { t: Math.floor(at / 180) % 2 ? AGENT : 'ᗧ', fg: color, b: true }); ghosts.set(p.y * w + p.x + 1, { t: ' ', b: true }) }
  }
  // the agents that stay walk their steps once those have their colour
  const end = !plan || plan.rounds.length > LAST ? formAt(w, land, LAST, 'work', tick) : new Map<number, Cell>(), stays = plan?.rounds[LAST]?.jobs.filter(j => at >= j.to).map(j => j.color)
  // the rounds a cell can be in now, the newest first, each with its three drawings
  const now3 = plan ? plan.rounds.map((q, r) => ({ q, r })).filter(({ q }) => at >= q.from).slice(-2).reverse().map(({ q, r }) => ({ q, r, open: formAt(w, land, r, 'open'), work: formAt(w, land, r, 'work'), done: formAt(w, land, r, 'done') })) : []
  // the words in the middle, there before the goal is
  const say = whole ? whole.says.filter(x => at >= x.at).pop()?.text ?? STAGES[0]! : STAGES.at(-1)!, words = new Map<number, Cell>()
  if (land > ROOM.h && w > ROOM.w + 2) {
    const x0 = Math.round((w - ROOM.w) / 2) - 1, y0 = Math.round((land - ROOM.h) / 2), top = Math.floor((ROOM.h - say.length) / 2)
    for (let j = 0; j < ROOM.h; j++) { const l = say[j - top] ?? '', left = 1 + Math.floor((ROOM.w - l.length) / 2); [...l.padStart(l.length + left).padEnd(ROOM.w + 2)].forEach((text, i) => words.set((y0 + j) * w + x0 + i, { text, color: K.wait, bold: true } as Cell)) }
  }
  const cellAt = (x: number, y: number): Cell | null => {
    const k = y * w + x
    if (y >= land) return y < seen ? flowers.get(k) ?? null : null
    const word = words.get(k)
    if (word) return word
    if (!plan) return end.get(k) ?? null
    const on = now3.find(x => at >= x.q.born[k]!)
    if (!on) return null
    const { q } = on, z = on.r === LAST ? end.get(k) : undefined
    if (z?.who && stays!.includes(z.who)) return z
    return (!q.hued[k] || at < q.hued[k]! ? on.open : at < q.made[k]! ? on.work : on.done).get(k) ?? null
  }
  return Array.from({ length: h }, (_, y) => {
    const row: Row = [], cells = Array.from({ length: w }, (_, x) => cellAt(x, y))
    const add = (s: Sg) => { const last = row[row.length - 1]; if (last && last.fg === s.fg && last.bg === s.bg && !!last.b === !!s.b) last.t += s.t; else row.push(s) }
    for (let x = 0; x < w; x++) {
      const z = cells[x], on = ghosts.get(y * w + x)
      // a ghost is over everything; its wake only over clouds
      if (on && (on.b || !z)) { add({ ...on }); continue }
      if (!z) { let q = x + 1; while (q < w && !cells[q] && !ghosts.has(y * w + q)) q++; row.push(...sky(x, y, q - x)); x = q - 1; continue }
      add({ t: z.text, fg: z.color, b: !!z.bold, ...(z.bg ? { bg: z.bg } : {}) })
    }
    return row
  })
}
// ---- choosing the first feed: the list is a cloud, it rains, and flowers come up where the rain lands
let SHOWER = { from: 0, seen: 0 }
/** how many rows more than three each flower has: always one of two more, about 15% of one more, the rest none */
const HEIGHTS = new Map<string, number>()
export const heightsOf = (live: readonly { id: string; born: number }[], n: number): Map<string, number> => {
  for (const id of HEIGHTS.keys()) if (!live.some(f => f.id === id)) HEIGHTS.delete(id)
  for (const f of [...live].sort((p, q) => p.born - q.born)) if (!HEIGHTS.has(f.id)) {
    const have = (k: number) => [...HEIGHTS.values()].filter(v => v === k).length
    HEIGHTS.set(f.id, !have(2) ? 2 : have(1) < Math.round(n * 0.15) ? 1 : 0)
  }
  return HEIGHTS
}
export const showering = (now = Date.now()): boolean => now - SHOWER.seen < 1000
/** the cloud's underside, the rain and the flowers, in `h` rows of w; with little room, less of it */
export const showerRows = (w: number, h: number, now: number): Row[] => {
  // the first ones come up in turn; after that each place has a life of its own. They start over only after a while away
  SHOWER = { from: now - SHOWER.seen > 60_000 ? now : SHOWER.from, seen: now }
  if (h < 3) return Array.from({ length: Math.max(0, h) }, (): Row => [])
  const n = Math.max(1, Math.round(roomFor(w) * 0.75)), land = h >= 2 + GROUND ? h - GROUND : h, wet = shower(now, w, h - 1), cells = new Map<number, Sg>(), hues = [...TASKS, K.wait]
  for (const [k, z] of wet) cells.set(w + k, { t: z.ch, fg: mix('#2a373c', WET, 0.15 + 0.6 * z.k) })
  if (land < h) {
    // each place: a sprout, a bud, some of them open, it wilts and is gone, and another kind comes up there
    const beds = Array.from({ length: n }, (_, at): Bed => {
      const first = SHOWER.from + 700 + ((at * 7 + 3) % n) * 330, life = 7000 + (at * 2741) % 5000, round = life + GONE_MS + 500
      const k = Math.max(0, Math.floor((now - first) / round)), born = first + k * round
      return { id: `first-${at}-${k}`, color: hues[(at * 3 + k * 2) % hues.length]!, mark: ' ', slot: at, born, open: (at + k) % 2 === 1 && now > born + 2400, ...(now >= born + life ? { left: born + life } : {}) }
    }).filter(b => now >= b.born && (b.left === undefined || now < b.left + GONE_MS))
    const tall = heightsOf(beds, n), ps = beds.map(b => tallCells(b, xOf(b.slot, n, w), now, Math.max(0, Math.min(tall.get(b.id)!, land - 3))))
    for (const f of ps) for (const q of cleared(f)) cells.delete((land + q.row) * w + q.x)
    for (const p of ps.flat()) if (p.x >= 0 && p.x < w) cells.set((land + p.row) * w + p.x, { t: p.ch, fg: p.color })
  }
  const under = underside(w)
  return Array.from({ length: h }, (_, y) => {
    const row: Row = [], puffs = under[y] ? [...under[y]!.map(z => z.text).join('')] : [], shade = under[y]?.[0]?.color
    for (let x = 0; x < w; x++) {
      const puff = puffs[x], s: Sg = puff && puff !== ' ' ? { t: puff, fg: shade } : cells.get(y * w + x) ?? { t: ' ' }, last = row[row.length - 1]
      if (last && last.fg === s.fg) last.t += s.t; else row.push({ ...s })
    }
    return row
  })
}
// what a feed can be: mail, code, work chat, notes, design, files, messages, money. Short names, so many fit
const SHOWN = ['GMAIL', 'GITHUB', 'SLACK', 'NOTES', 'FIGMA', 'DRIVE', 'SIGNAL', 'NOTION', 'STRIPE', 'LINEAR']
/** our name and example feeds, as Home's own top line shows them: of these only ↺ and ABOUT can be pressed */
export const exampleLine = (about: Row, w: number, tick = 0, at = Infinity, now?: number, h = 0, again?: () => unknown): Row[] => {
  // the agents of the goals that stand, and the ghosts on their way to build one
  const plan = at < Infinity && h > 1 ? planOf(w, h, at) : null, going = !!plan && at < plan.end
  const work = !plan || !going ? nodesOf(LAST, 'work').filter(n => n.sprite).length
    : plan.trips.filter(t => at >= t.at[0]! && at < t.at[t.at.length - 1]!).length + (plan.rounds[LAST]?.jobs.filter(j => at >= j.to).length ?? 0)
  const wets = going ? [0, 3, 5].map(k => k + 2 * Math.floor(at / 2100)) : []
  const end = [...about, ...sp(2), ...g(going ? 'syncing 3' : 'in 4m', K.dim), ...sp(2), ...(work ? atWork(work, tick) : sp(3))]
  const row: Row = [...sp(1), ...g(`${MARK} 3rdI`, K.dark, true), ...sp(2)]
  // room for the longest it says at the right, so the feeds stay as they are when the sync ends
  const room = w - 2 - (width(about) + 2 + 'syncing 3'.length + 2 + 3) - 2 - 3, places: { id: string; x: number; w: number }[] = []
  for (const f of SHOWN) { if (width(row) + f.length + 3 > room) break; places.push({ id: `open:${f}`, x: width(row), w: f.length + 2 }); row.push(...g(` ${f} `, K.dim, true, K.field), ...sp(1)) }
  // three at a time rain, each lit as a feed that syncs is
  const from = places.length ? places.filter((_, i) => wets.some(k => k % places.length === i)) : []
  if (now !== undefined) {
    rainFrom(from, now)
    const k = breath(now)
    for (const p of from) for (const s of row) if (s.t === ` ${p.id.slice(5)} `) { s.fg = mix(K.text, '#ffffff', k); s.bg = mix(K.field, WET, 0.12 + 0.3 * k) }
  }
  // ↺ plays it all again
  row.push(...(again ? muted('login-again', '↺', again).map(x => ({ ...x, name: 'Play it again' })) : g(' ↺ ', K.dim, true, K.field)))
  return [pad([...pad(row, w - 2 - width(end)), ...end], w)]
}
/** `box` laid over `rows`, its top left corner at (x, y). What is under it is a picture: nothing there is pressed */
export const over = (rows: Row[], box: Row[], x: number, y: number, w: number): Row[] => rows.map((r, i) => {
  const b = box[i - y]
  if (!b) return r
  const chars = r.flatMap(s => [...s.t].map((t): Sg => ({ t, fg: s.fg, bg: s.bg, b: s.b })))
  return [...chars.slice(0, x), ...sp(x - chars.length), ...b, ...chars.slice(x + width(b), w)]
})
/** the yellow double-lined box set-up happens in: a title, if it needs one, what it asks, its one button, and at the top right
 * `close`, where it can be left */
export const askBox = (title: string, body: Row[], w: number, close: Row = []): Row[] => {
  const inner = w - 2
  const line = (r: Row): Row => [...g('║', K.wait, false, K.bg), ...pad(r, inner).map(s => s.input ? s : { ...s, bg: s.bg ?? K.bg }), ...g('║', K.wait, false, K.bg)]
  const edge = (a: string, z: string): Row => g(`${a}${'═'.repeat(inner)}${z}`, K.wait, false, K.bg)
  const top: Row = close.length ? [...g(`╔${'═'.repeat(inner - 1 - width(close))}`, K.wait, false, K.bg), ...close, ...g('═╗', K.wait, false, K.bg)] : edge('╔', '╗')
  return [top, line([]), ...(title ? [...evenly(title, inner - 8, 12).map(l => line(mid(g(l, K.white, true), inner))), line([])] : [line([]), line([])]), ...body.map(line), line([]), edge('╚', '╝')]
}
/** above the prompt instead of beside the chat: what moves it there. `narrow`: only a wider window will */
export const sidePage = (cols: number, rows: number, at: { narrow: boolean; dock?: string | null }, move: () => unknown, stay: () => unknown): Row[] => {
  const w = Math.min(cols - 2, 62), lines = (t: string) => evenly(t, w - 8).map(l => mid(g(l, K.text), w - 2))
  const no = muted('side-no', 'Not now', stay)
  const [says, buttons] = at.dock === 'failed' ? ['I could not move this time. Agent is looking into it, in the chat.', no] as const
    : at.narrow ? ['Make this window wider and I move to the right by myself.', no] as const
    : ['One press moves me to the right. Claude Code restarts itself and keeps your conversation.',
      at.dock === 'moving' ? g(' MOVING… ', K.dim) : [...no, ...sp(3), ...btn('side-move', '  Move it  ', true, move, 'Move it')]] as const
  const box = askBox(voice('I work best beside your chat.'), [...lines(says), [], mid(buttons, w - 2)], w), x = Math.floor((cols - w) / 2)
  return [...Array.from({ length: Math.max(0, Math.floor((rows - box.length) / 2)) }, (): Row => []), ...box.map((b): Row => [...sp(x), ...b])]
}
export const TAGLINE = ['3rdI aligns your agent to your own', 'reason, taste, and judgment.']
/** the lines under the first screen's map: the tagline, a message, the buttons, and the space around them */
const FOOT = TAGLINE.length + 4
/** a set-up box in the middle of the grown map, whose goals stay where the first screen has them */
export const askPage = (about: Row, title: string, body: Row[], cols: number, rows: number, close: Row = []): Row[] => {
  const w = Math.min(cols - 2, 58), box = askBox(title, body.map(r => mid(r, w - 2)), w, close)
  const seen = Math.max(0, rows - 1 - FOOT), at = soFar()
  return over([...exampleLine(about, cols, 0, at, undefined, seen), ...grownMap(cols, Math.max(0, rows - 1), 0, seen, at)], box, Math.floor((cols - w) / 2), Math.max(1, Math.floor((rows - box.length) / 2)), cols)
}
const cut = (t: string, w: number) => t.length > w ? `${t.slice(0, Math.max(0, w - 1))}…` : t
/** a login's link and what to do with it, in as many lines as the tagline has */
const loginLines = (link: string, cols: number): Row[] => [
  g(cols < 58 ? 'Open this link in your browser.' : 'Open this link in the browser you use for Headwaters.', K.white, true),
  g(cut(link, Math.min(54, cols - 4)), K.dim)]
/** the first screen: the map, the tagline, LOGIN and SIGN UP, or a login's link and what to do with it */
export const welcomePage = (about: Row, cols: number, rows: number, tick: number, buttons: Row, said: string | null, at = Infinity, now?: number, again?: () => unknown, link?: string | null): Row[] => {
  // while a login waits, the tagline's place says what to do with its link; the map stays where it is
  const says = link ? loginLines(link, cols) : TAGLINE.map(t => g(t, K.white, true))
  // an error is said whole: the map gives up a row for each line past the first
  const under = said ? wrap(said, Math.max(20, cols - 8)).map(l => g(l, K.alert)) : [[]]
  const foot: Row[] = [[], ...says.map(l => mid(l, cols)), ...under.map(l => mid(l, cols)), mid(buttons, cols), []]
  const h = Math.max(0, rows - 1 - FOOT - (under.length - 1))
  return [...exampleLine(about, cols, tick, at, now, h, again), ...grownMap(cols, h, tick, h, at, now), ...foot]
}
/** the one line 3rdI speaks on, at the foot of a page */
export const noteLines = (text: string, w: number): Row[] => evenly(text, Math.min(104, w - 4)).map(l => mid(g(l, K.accent), w))
export const wide = (key: string, label: string, primary: boolean, on: () => unknown): Row =>
  btn(key, `  ${label}  `, false, on, label, false, primary ? K.ink : K.bright, primary ? K.wait : K.btn)
/** what stands under a login's link: BACK small and dim, COPY LINK as any button, OPEN BROWSER white, the one to press */
export const loginButtons = (back: () => unknown, copy: () => unknown, open: () => unknown): Row => [
  ...muted('login-back', 'Back', back), ...sp(3), ...wide('login-copy', 'Copy link', false, copy),
  ...sp(3), ...btn('login-open', '  Open browser  ', true, open, 'Open browser')]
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
  /** how many of the first ones still wait for an answer */
  left?: number
  /** the feed being read or turned into goals now, and the one whose goals these are */
  reading: string | null; from: string | null
  /** agents at work, whether one has finished here, whether ~me is being compiled */
  failed: string | null   // a feed that could not be read
  work: number; mapping: boolean; looking: boolean; begun: boolean; compiling: boolean
  /** ~me is being woken for the first time; how many texts it has read */
  waking?: boolean; texts?: number
  /** seen here to finish: said when ~me is offered next, never after a task that was rejected */
  finished?: boolean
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
  if (e === 'CREATE TEAM') return 'You share this work with others. A team gives it a map of its own.'
  if (e === '~ME IS AWAKE') return `~me read its first ${n.texts === 1 ? 'text' : `${n.texts ?? ''} texts`.replace('  ', ' ')}.`
  if (n.waking) return "I'm waking ~me. Your new features are in the header now: press HOME to look around."
  if (n.compiling) return '~me is learning how you make the call.'
  if (e === 'AWAKEN ~ME') return n.finished ? 'Agent made its move. The result is in the chat, and the next call is yours.' : 'Next: an AI that chooses, decides and writes the way you do.'
  if (n.reading && !n.live) return "I'm reading your feed and mapping your goals. Give me a few minutes."
  // a goal just accepted is being drawn on the map; then what is left of the first ones
  if (early && n.mapping) return "I'm mapping your goal as a set of tasks."
  if (e === 'CREATE GOAL' && early && n.live) return `Address the remaining goal${(n.left ?? 1) > 1 ? 's' : ''} to advance to the next step.`
  if (e === 'CREATE GOAL' && early) return `I found ${goalsWord(n.found)}${n.from ? ` in ${n.from}` : ''}. Edit to align ${n.found === 1 ? 'it' : 'them'} or ✕ to dismiss.`
  if (!n.live && n.failed) return `I could not read ${n.failed} this time. Press it above to see why and try again.`
  if (!n.live) return n.rejected ? `None of the ${count(n.rejected)} were right. Start with one of your own.`.replace('None of the one were', 'That one was not') : 'Your map starts with one thing you want to be true.'
  if (e === 'TASK' && n.paid && n.working) return `Agent can move a second goal at the same time: ${n.e!.change?.goal ?? ''}.`
  if (n.work && (early || n.working !== undefined)) return `Agent is on it. Watch it work on your map.`
  if (e === 'TASK' && (early || n.working !== undefined)) return 'I identified a task Agent can do for you.'
  if (!n.e && early && n.looking) return "I'm finding what Agent can do for you."
  return null
}
