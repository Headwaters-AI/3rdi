// The way in (#2840): the map a person has a month or two on, drawn behind the welcome and the boxes that open an
// account, with our name and some example feeds on the line above it. The goals are made up; the drawing is the
// app's own (blocks.ts). Pure rows, as the app draws them.
import { draw, TRUTH_COLOR, type BlockNode, type Seg } from './blocks'
import type { Entry } from './hopper'
import { air, isAir } from './sky'
import { BITE_MS, breath, flightMs, mix, rainFrom, raining, stepsOf, typed, wayTo, WET, wetAir, wetCells, type Bite, type Spot } from './weather'
import { AGENT, atWork, btn, g, K, muted, pad, TASKS, taskColor, width, wrap, type Row, type Sg } from './app'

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
// how a goal grew: its forms from the first to the one above, each with more premises, put in between or at the end.
// What an agent works on, and what that hangs from, is there from the start
type Twig = { ch: string; kids: Twig[]; from: number; busy: boolean }
const formsOf = (steps: string, n: number): string[] => {
  const root: Twig[] = [], lists = [root]
  for (const ch of steps) {
    const top = lists[lists.length - 1]!
    if (ch === '(') lists.push(top[top.length - 1]!.kids); else if (ch === ')') lists.pop(); else top.push({ ch, kids: [], from: 0, busy: ch === 't' })
  }
  let i = 0
  const age = (t: Twig, up: number): boolean => {
    const k = i++, own = k % 5 < 2 ? 0 : 1 + (k * 7) % 11 % (n - 1), at = Math.max(up, own)
    let busy = t.busy
    for (const c of t.kids) if (age(c, at)) busy = true
    t.busy = busy; t.from = busy ? 0 : at
    return busy
  }
  for (const t of root) age(t, 0)
  const write = (ts: Twig[], v: number): string => ts.filter(t => t.from <= v).map(t => { const k = write(t.kids, v); return t.ch + (k ? `(${k})` : '') }).join('')
  return Array.from({ length: n }, (_, v) => v === n - 1 ? steps : write(root, v))
}
const FORMS = GOALS.map((x, of) => formsOf(x[6], of ? of < 5 ? 3 : 2 : 4))
const LAST = (of: number) => FORMS[of]!.length - 1
/** `who`: the colour of the agent whose ghost this is */
type Cell = Seg & { of: number; who?: string } | null
type Form = Map<number, NonNullable<Cell>>
// one form of a goal on the canvas, by cell; `bare`: with no ghost on it. Each is drawn anew every other tick, half of
// the goals at a time: their ghosts do not all step at once
const DRAWN = new Map<string, { tick: number; cells: Form }>()
const drawnGoal = (of: number, v: number, now: number, bare = false): Form => {
  const tick = bare ? 0 : now + 2 - (now + of) % 2, key = `${of}|${v}|${bare}`, had = DRAWN.get(key)
  if (had?.tick === tick) return had.cells
  const [name, cx, cy, w, h, color] = GOALS[of]!, cells: Form = new Map(), nodes = nodesOf(FORMS[of]![v]!, color)
  draw(bare ? nodes.map(n => ({ ...n, sprite: undefined })) : nodes, w, h, { label: name, arms: true, tick }).lines.forEach((l, j) => {
    let x = cx - Math.floor(w / 2), who: string | undefined
    const y = cy - Math.floor(h / 2) + j
    for (const z of l) for (const ch of z.text) {
      who = z.sprite ? z.color ?? who : undefined
      if (!isAir({ ...z, text: ch }) && y >= 0 && y < H && x >= 0 && x < W) cells.set(y * W + x, { ...z, text: ch, of, ...(who ? { who } : {}) })
      x++
    }
  })
  DRAWN.set(key, { tick, cells })
  return cells
}
// whose each cell of the canvas is, in any of its forms; the first goals win where two would touch
let OWNER: Int8Array | null = null
const owner = (): Int8Array => {
  if (OWNER) return OWNER
  const own = new Int8Array(W * H).fill(-1)
  for (const of of GOALS.keys()) {
    const all = new Set(FORMS[of]!.flatMap((_, v) => [...drawnGoal(of, v, 0, true).keys()]))
    for (const k of [...all].filter(k => ![-1, 0, 1].some(d => own[k + d] !== undefined && own[k + d]! >= 0))) own[k] = of
  }
  return OWNER = own
}
let KEPT: { tick: number; map: Cell[] } | null = null
/** the whole made-up map as it stays */
const mapAt = (t: number): Cell[] => {
  if (KEPT?.tick !== t) KEPT = { tick: t, map: Array.from(owner(), (of, k) => of < 0 ? null : drawnGoal(of, LAST(of), t).get(k) ?? null) }
  return KEPT.map
}
/** `n` cells of the clouds behind a map, from (x, y) on it */
export const airRow = (x: number, y: number, n: number, quiet = false): Row => air(x, y, n, quiet).map(z => ({ t: z.text, fg: z.color }))
/** the clouds with no map in them yet, and what is said in the middle of them */
export const emptySky = (w: number, h: number, text = '', sky = (y: number): Row => airRow(0, y, w)): Row[] => {
  const rows = Array.from({ length: h }, (_, y) => sky(y)), ls = text ? wrap(text, Math.min(72, w - 10)) : []
  if (!ls.length) return rows
  const bw = Math.max(...ls.map(l => [...l].length)) + 6, box = [sp(bw), ...ls.map(l => mid(g(l, K.bright), bw)), sp(bw)]
  return over(rows, box, Math.floor((w - bw) / 2), Math.max(0, Math.floor((h - box.length) / 2)), w)
}
const offset = (w: number, seen: number) => ({ dx: Math.floor((W - w) / 2), dy: seen >= H ? Math.floor((H - seen) / 2) : Math.max(0, Math.min(H - seen, 21 - Math.floor(seen / 2))) })

// ---- the opening: empty clouds, rain from the feeds, then the goals are made one after another, the middle one first.
// A ghost comes down and eats its way over the goal's place row by row, as a typewriter goes: each bite of cloud becomes
// what the goal has there, a letter, a block, a diamond, all of it still open. Then its agents come down, each to its own
// step, and turn that into their colour bite by bite, and stay at work on it. Only then does the next goal begin.
// Meanwhile ghosts go back to the goals that stand and put new premises in: they eat what changes, and the goal takes
// another shape. It runs once, while the first screen is looked at; then the map is as it stays
const FIRST = 2800, HUE = 75
type Trip = { color: string; at: number[]; way: Spot[] }
type Task = { of: number; color: string; from: number; to: number }
// a form of a goal, and when each cell takes it
type Stage = { v: number; born: Float64Array; from: number; to: number }
type Plan = { stages: Stage[][]; hued: Float64Array; task: (Task | undefined)[]; trips: Trip[]; tasks: Task[]; end: number }
let PLAN: { key: string; plan: Plan } | null = null, END = Infinity
const far = (a: Spot, b: Spot) => Math.hypot((a.x - b.x) / 2, a.y - b.y)
const planOf = (w: number, h: number): Plan => {
  const key = `${w}|${h}`
  if (PLAN?.key === key) return PLAN.plan
  const { dx, dy } = offset(w, h), own = owner()
  const plan: Plan = { stages: GOALS.map(() => []), hued: new Float64Array(W * H), task: new Array(W * H), trips: [], tasks: [], end: 0 }
  const cell = (c: Spot) => (c.y + dy) * W + c.x + dx
  // the cells of a goal that a pane of this size shows, of those given
  const inView = (ks: Iterable<number>): Spot[] => [...ks].map(k => ({ x: k % W - dx, y: Math.floor(k / W) - dy })).filter(c => c.x >= 0 && c.x < w && c.y >= 0 && c.y < h)
  const mine = (of: number, v: number) => [...drawnGoal(of, v, 0, true).keys()].filter(k => own[k] === of)
  // one trip: down from the top around the other goals that stand, then every bite in turn
  const trip = (of: number, upTo: number, hue: string, start: number, x0: number, bites: Bite[], step: number, quick: number, eaten: (c: Spot, at: number) => void): number => {
    const x = Math.max(0, Math.min(w - 2, x0)), to = bites[0]!
    const way = [{ x, y: -1 }, ...wayTo(w, h, { x, y: 0 }, { x: Math.min(w - 2, to.x), y: to.y }, (q, r) => { const z = own[(r + dy) * W + q + dx] ?? -1; return z >= 0 && z !== of && z <= upTo ? 30 : 1 })]
    const fly = flightMs(way) / quick, at = way.map((_, i) => start + fly * i / way.length)
    let t = start + fly
    for (const b of bites) { way.push({ x: b.x, y: b.y }); at.push(t); for (const c of b.eats) eaten(c, t); t += step / quick }
    plan.trips.push({ color: hue, at: [...at, t], way })
    return t
  }
  // the next form of a goal that stands: only what changes is eaten
  const grow = (of: number, upTo: number, start: number) => {
    const had = plan.stages[of]!, was = had[had.length - 1]!
    if (was.v >= LAST(of)) return
    const from = Math.max(start, was.to + 1500), v = was.v + 1, a = drawnGoal(of, was.v, 0, true), b = drawnGoal(of, v, 0, true), born = new Float64Array(W * H)
    const cells = inView([...new Set([...mine(of, was.v), ...mine(of, v)])].filter(k => { const p = a.get(k), q = b.get(k); return p?.text !== q?.text || p?.color !== q?.color || p?.bg !== q?.bg }))
    const to = cells.length ? trip(of, upTo, K.wait, from, w - 6, typed(cells, w), BITE_MS, 1.3, (c, t) => { born[cell(c)] = t }) : from
    for (let k = 0; k < born.length; k++) if (!born[k]) born[k] = to
    had.push({ v, born, from, to })
  }
  let T = FIRST
  for (const [of, [, cx, , , , color]] of GOALS.entries()) {
    // each goal goes a little faster than the one before
    const quick = Math.min(1.7, 1 + of * 0.12), all = mine(of, 0), cells = inView(all), form = drawnGoal(of, 0, 0, true), born = new Float64Array(W * H).fill(Infinity), from = T
    // while this one is made, one that stands grows, and an older one again
    if (cells.length) for (const back of [1, 3, 5]) if (of >= back) grow(of - back, of, T + 1200 * back)
    if (cells.length) T = trip(of, of, K.wait, T, w - 6, typed(cells, w), BITE_MS, quick, (c, t) => { born[cell(c)] = t }) + 250
    for (const k of all) if (born[k] === Infinity) born[k] = T
    const works = nodesOf(FORMS[of]![0]!, color).filter(n => n.sprite)
    let done = T
    for (const [k, n] of works.entries()) {
      const hue = n.sprite!.color, left0 = cells.filter(c => form.get(cell(c))!.color === hue), task: Task = { of, color: hue, from: T + k * 260 / quick, to: T }
      if (left0.length) {
        // two cells a bite, from the top of its step, always to the nearest one left
        const by = new Map<string, Spot[]>()
        for (const c of left0) { const q = `${Math.floor((c.x + dx - cx) / 2)}|${c.y}`; by.set(q, [...(by.get(q) ?? []), c]) }
        const left = [...by.values()], bites = [left.splice(left.reduce((b, x, i) => x[0]!.y < left[b]![0]!.y ? i : b, 0), 1)[0]!]
        while (left.length) { const p = bites[bites.length - 1]![0]!; bites.push(left.splice(left.reduce((b, x, i) => far(x[0]!, p) < far(left[b]![0]!, p) ? i : b, 0), 1)[0]!) }
        task.to = trip(of, of, hue, task.from, Math.round(w * (k + 1) / (works.length + 1)), stepsOf(bites, w), HUE, quick, (c, t) => { plan.hued[cell(c)] = t; plan.task[cell(c)] = task })
      }
      plan.tasks.push(task); done = Math.max(done, task.to)
    }
    plan.stages[of]!.push({ v: 0, born, from, to: done }); T = done + (cells.length ? 500 : 0)
  }
  // and those that have not taken their last form yet
  for (let more = true, k = 0; more;) { more = false; for (const of of GOALS.keys()) if (plan.stages[of]!.length <= LAST(of)) { grow(of, GOALS.length, T + 900 * k++); more = true } }
  plan.end = Math.max(T, ...plan.stages.flat().map(x => x.to + 300))
  PLAN = { key, plan }; END = plan.end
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
/** the part of it a pane of w by h shows, its middle in the middle of the first `seen` lines; `at`: how far the
 *  opening is, `now` while it rains */
export const grownMap = (w: number, h: number, tick = 0, seen = h, at = Infinity, now?: number): Row[] => {
  const { dx, dy } = offset(w, seen), wet = now === undefined ? undefined : wetCells(now, w, h, dx, dy)
  const sky = (x: number, y: number, n: number): Row => wet ? wetAir(wet, x, y, n, dx, dy).map(z => ({ t: z.text, fg: z.color })) : airRow(x + dx, y + dy, n)
  const whole = at < Infinity && seen > 1 ? planOf(w, seen) : null, plan = whole && at < whole.end ? whole : null, own = owner(), map = plan ? [] : mapAt(tick)
  // the ghosts on their way or at their first bites, and the clouds each has just eaten, which close again behind it
  const ghosts = new Map<number, Sg>()
  if (plan && now !== undefined) for (const { color, at: ts, way } of plan.trips) {
    if (at < ts[0]! || at >= ts[ts.length - 1]!) continue
    let n = 0; while (n + 1 < way.length && ts[n + 1]! <= at) n++
    for (const q of way.slice(Math.max(0, n - 7), n)) if (q.y >= 0) for (const x of [q.x, q.x + 1]) ghosts.set(q.y * w + x, { t: ' ' })
    const p = way[n]!
    if (p.y >= 0) { ghosts.set(p.y * w + p.x, { t: Math.floor(at / 180) % 2 ? AGENT : 'ᗧ', fg: color, b: true }); ghosts.set(p.y * w + p.x + 1, { t: ' ', b: true }) }
  }
  // each goal's form now and the one it is changing into, and which agents' ghosts are seen on each: the one on the old
  // form until that spot is eaten, then the one on the new
  const live = plan?.stages.map((ss, of) => {
    const on = ss.filter(q => at >= q.from).slice(-2), forms = on.map(q => drawnGoal(of, q.v, tick)), shown = on.map(() => new Set<string>()), seenOf = new Set<string>()
    on.forEach((q, i) => { for (const [k, z] of forms[i]!) if (z.who && z.text !== ' ' && !seenOf.has(z.who)) {
      const task = q.v ? undefined : plan.tasks.find(t => t.of === of && t.color === z.who), next = on[i + 1]
      if (at >= q.born[k]! && (!task || at >= task.to) && !(next && at >= Math.min(next.born[k]!, next.born[k + 1] ?? Infinity))) { shown[i]!.add(z.who); seenOf.add(z.who) }
    } })
    return { on, forms, shown }
  })
  const cellAt = (x: number, y: number): Cell => {
    if (x + dx < 0 || x + dx >= W || y + dy < 0 || y + dy >= H) return null
    const k = (y + dy) * W + x + dx, of = own[k]!
    if (of < 0) return null
    if (!live || !plan) return map[k] ?? null
    const { on, forms, shown } = live[of]!
    let i = on.length - 1; while (i >= 0 && at < on[i]!.born[k]!) i--
    if (i < 0) return null
    const z = forms[i]!.get(k) ?? null, b = z?.who && !shown[i]!.has(z.who) ? drawnGoal(of, on[i]!.v, 0, true).get(k) ?? null : z
    // until its agent has been there, a step is open
    return b && !on[i]!.v && !b.who && plan.task[k] && at < plan.hued[k]! ? { ...b, color: TRUTH_COLOR.open } : b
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
// what a feed can be: mail, messages, time, code, notes, money, design, work chat, files
const SHOWN = ['GMAIL', 'SIGNAL', 'CALENDAR', 'GITHUB ISSUES', 'NOTION', 'STRIPE', 'FIGMA', 'SLACK', 'GOOGLE DRIVE']
/** our name and example feeds, as Home's own top line shows them: nothing here can be pressed yet */
export const exampleLine = (w: number, tick = 0, at = Infinity, now?: number, h = 0, again?: () => unknown): Row[] => {
  // the agents of the goals that stand, and the ghosts on their way to build one
  const plan = at < Infinity && h > 1 ? planOf(w, h) : null, going = !!plan && at < plan.end
  const work = !plan || !going ? GOALS.reduce((n, x) => n + x[6].split('t').length - 1, 0)
    : plan.tasks.filter(t => at >= t.from).length + plan.trips.filter(t => t.color === K.wait && at >= t.at[0]! && at < t.at[t.at.length - 1]!).length
  const wets = going ? [0, 3, 5].map(k => k + 2 * Math.floor(at / 2100)) : []
  const end = [...g(going ? 'syncing 3' : 'in 4m', K.dim), ...sp(3), ...(work ? atWork(work, tick) : sp(3))]
  const row: Row = [...sp(2), ...g('∴ 3rdI', K.bright, true), ...sp(2)]
  // room for the longest it says at the right, so the feeds stay as they are when the sync ends
  const room = w - 3 - 16 - 4, places: { id: string; x: number; w: number }[] = []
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
  const seen = Math.max(0, rows - 1 - FOOT), at = soFar()
  return over([...exampleLine(cols, 0, at, undefined, seen), ...grownMap(cols, Math.max(0, rows - 1), 0, seen, at)], box, Math.floor((cols - w) / 2), Math.max(1, Math.floor((rows - box.length) / 2)), cols)
}
/** the first screen: the map, the tagline, LOGIN and SIGN UP */
export const welcomePage = (cols: number, rows: number, tick: number, login: Row, signup: Row, said: string | null, at = Infinity, now?: number, again?: () => unknown): Row[] => {
  const foot: Row[] = [[], ...TAGLINE.map(t => mid(g(t, K.wait, true), cols)), said ? mid(g(said, K.alert), cols) : [], mid([...login, ...sp(7), ...signup], cols), []]
  const h = Math.max(0, rows - 1 - FOOT)
  return [...exampleLine(cols, tick, at, now, h, again), ...grownMap(cols, h, tick, h, at, now), ...foot]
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
  const free = n.working === null ? ' This becomes the goal you work on for free.' : ''
  if (e === 'TASK' && n.paid && n.working) return `Your agent can move a second goal at the same time: ${n.e!.change?.goal ?? ''}.`
  if (n.work && (early || n.working !== undefined)) return `${AGENT} Your agent is on it. Watch it work on your map.`
  if (e === 'TASK' && (early || n.working !== undefined)) return `Your agent sees a move it can make for you.${free}`
  if (!n.e && early && n.looking) return 'This is your map, and it is all real. Your agent is looking for its first move.'
  return null
}
