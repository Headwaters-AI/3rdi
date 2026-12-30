// The flowers at the foot of Home's map: one for each proposal that waits for the person, in the colour of its box.
// One sprouts when a proposal comes in, the one in the box is in bloom, and one that is answered wilts and goes. Each
// keeps its place and its kind for as long as it waits. Drawn in braille dots, 2 x 4 to a cell. Pure but for the bed
// it remembers: no `$`.
import { mix } from './weather'

export const GROUND = 3                                // the rows they stand on, always kept for them
const MOST = 19, STEP_MS = 380
export const GROWN_MS = 2 * STEP_MS, GONE_MS = 1900   // from a sprout to a bud, and from its answer until it is gone
const FADED = '#60676a'
/** a colour as bright as it can stand out from the ground, still itself */
export const vivid = (c: string): string => { const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), k = 250 / Math.max(...v, 1); return k <= 1 ? c : mix(c, `#${v.map(x => Math.round(x * k).toString(16).padStart(2, '0')).join('')}`, 0.75) }
/** a proposal that waits: its lasting id, its box's colour, and what accepting it sets off, shown in the bloom */
/** `mid`: it stands in the very middle, where the map's own way in is */
export type Plant = { id: string; color: string; mark: string; mid?: true }
export type Bed = Plant & { look?: string; slot: number; born: number; open: boolean; left?: number }
type Garden = { state: string; n: number; w: number; seen: number; beds: Bed[] }
export type Petal = { row: number; x: number; ch: string; color: string; bold?: true; id: string; there: boolean }

type Art = Map<string, string>
const BIT: Record<string, number> = { '0,0': 1, '0,1': 2, '0,2': 4, '1,0': 8, '1,1': 16, '1,2': 32, '0,3': 64, '1,3': 128 }
/** a picture in dots (12 rows of them) as cells, `row,column` to a braille character */
const art = (dots: readonly string[], flip = false): Art => {
  const n = new Map<string, number>()
  dots.forEach((r, y) => [...(flip ? [...r].reverse().join('') : r)].forEach((c, x) => {
    if (c === '#') { const at = `${y >> 2},${x >> 1}`; n.set(at, (n.get(at) ?? 0) | BIT[`${x % 2},${y % 4}`]!) }
  }))
  return new Map([...n].map(([k, b]) => [k, String.fromCodePoint(0x2800 + b)]))
}
const STEMS = [
  ['...#..', '.#.#..', '.###..', '...#..', '...#..', '...#..'],
  ['..#...', '..#...', '..#.#.', '..###.', '..#...', '..#...'],
  ['...#..', '...#..', '##.#..', '.###..', '...##.', '...#..'],
  ['..#...', '..#.#.', '..##..', '#.#...', '.##...', '..#...'],
]
// each kind: its head as a bud (6 x 6 dots, on a stem), and in bloom (10 x 12, round one empty cell for its mark)
export const KINDS = [
  { name: 'daisy', bud: ['..##..', '.####.', '######', '##..##', '.####.', '..##..'],
    bloom: ['...####...', '..######..', '.##.##.##.', '###....###', '####..####', '###....###', '###....###', '####..####', '###....###', '.##.##.##.', '..######..', '...####...'] },
  { name: 'tulip', bud: ['#.##.#', '######', '######', '######', '.####.', '..##..'],
    bloom: ['#...##...#', '##.####.##', '##########', '####..####', '###....###', '###....###', '###....###', '###....###', '####..####', '.########.', '..######..', '....##....'] },
  { name: 'aster', bud: ['#.##.#', '.#..#.', '#.##.#', '#.##.#', '.#..#.', '#.##.#'],
    bloom: ['#...##...#', '.#..##..#.', '..#.##.#..', '...#..#...', '.##....##.', '###....###', '###....###', '.##....##.', '...#..#...', '..#.##.#..', '.#..##..#.', '#...##...#'] },
  { name: 'clover', bud: ['.#..#.', '###.##', '.#..#.', '.#..#.', '##.###', '.#..#.'],
    bloom: ['.###..###.', '####..####', '####..####', '.###..###.', '..#....#..', '..........', '..........', '..#....#..', '.###..###.', '####..####', '####..####', '.###..###.'] },
] as const
const none = (n: number) => Array.from({ length: n }, () => '......')
const both = (dots: readonly string[]) => [art(dots), art(dots, true)] as const
const BUDS = KINDS.map((k, i) => both([...k.bud, ...STEMS[i]!])), BLOOMS = KINDS.map(k => both(k.bloom))
const STALKS = STEMS.map(s => [both(s.slice(0, 4)), both(s.slice(2, 6))] as const)
const SPROUT = both([...none(8), '.#..#.', '.##.#.', '..##..', '...#..'])
const STALK = both([...none(4), '..##..', '..##..', '...#..', '...#..', '.#.#..', '.###..', '...#..', '...#..'])
const DROOP = both([...none(2), '...#..', '..#.#.', '..#..#', '..#.##', '..#.##', '.##...', '..#...', '..#...', '..#...', '..#...'])
const FALLEN = both([...none(9), '..##..', '.#..##', '.#..##'])

const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0)!, 16777619); h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0 }
/** which of the kinds a proposal is, and which way round: the same every time it is drawn */
export const kindOf = (id: string) => { const h = hash(id); return { kind: h % KINDS.length, flip: (h >>> 8) % 2 } }

/** how many fit a pane w wide: always odd, so there is a middle */
export const roomFor = (w: number) => { const n = Math.max(1, Math.min(MOST, Math.floor((w - 4) / 5))); return n - 1 + n % 2 }
let G: Garden | null = null
export const clearGarden = () => { G = null }
/** the column of a place, of the n on a pane w wide */
export const xOf = (slot: number, n: number, w: number) => n < 2 ? w >> 1 : 3 + Math.round(slot * (w - 7) / (n - 1))
/** the free place furthest from every other flower and from the edges */
export const freeSlot = (beds: readonly { slot: number }[], n: number): number => {
  const taken = beds.map(b => b.slot), far = (i: number) => Math.min(...[-1, n, ...taken].map(q => Math.abs(q - i)))
  return Array.from({ length: n }, (_, i) => i).filter(i => !taken.includes(i)).sort((p, q) => far(q) - far(p) || Math.abs(p - n / 2) - Math.abs(q - n / 2))[0] ?? -1
}
/** what waits now, in its order, on a pane w wide; `open`: the ones shown in a box */
export function tend(state: string, plants: readonly Plant[], open: ReadonlySet<string>, w: number, now: number) {
  const n = roomFor(w), fresh = !G || G.state !== state || G.n !== n || now < G.seen
  const g: Garden = fresh ? { state, n, w, seen: now, beds: [] } : { ...G!, w, seen: now }
  const waits = new Map(plants.map(p => [p.id, p]))
  g.beds = g.beds.flatMap((b): Bed[] => {
    const p = waits.get(b.id)
    if (p) return [{ ...b, ...p, open: open.has(b.id), ...(b.left === undefined ? {} : { born: -Infinity }), left: undefined }]
    return b.left !== undefined && now - b.left >= GONE_MS ? [] : [{ ...b, left: b.left ?? now }]
  })
  let k = 0
  const sow = (p: Plant, slot: number) => { g.beds.push({ ...p, slot, open: open.has(p.id), born: fresh || open.has(p.id) ? -Infinity : now + 220 * k++ }) }
  const absent = () => plants.filter(p => !g.beds.some(b => b.id === p.id))
  // the middle is kept for the one that belongs there, unless another already stands in it
  const heart = absent().find(p => p.mid), mid = (n - 1) / 2
  if (heart && !g.beds.some(b => b.slot === mid)) sow(heart, mid)
  // what is in a box always has its flower: with no place free it takes that of the last in line
  for (const p of absent().filter(x => open.has(x.id))) {
    let slot = freeSlot(g.beds, n)
    if (slot < 0) {
      const last = [...plants].reverse().find(q => !open.has(q.id) && g.beds.some(b => b.id === q.id)), out = g.beds.find(b => last ? b.id === last.id : !b.open)
      if (!out) break
      slot = out.slot; g.beds = g.beds.filter(b => b !== out)
    }
    sow(p, slot)
  }
  for (const p of absent()) { const slot = freeSlot(g.beds, n); if (slot < 0) break; sow(p, slot) }
  G = g
}
/** a proposal took the place of another: its flower is that one's, as it stands */
export const became = (was: string, id: string) => { if (G) G.beds = G.beds.filter(b => b.id !== id).map(b => b.id === was ? { ...b, id, look: b.look ?? was } : b) }
/** is one sprouting or wilting: the map is then drawn more often */
export const growing = (now: number): boolean => !!G && G.beds.some(b => b.left !== undefined ? now - b.left < GONE_MS : now - b.born < 3 * STEP_MS)
/** the column a proposal's flower stands in */
export const standsAt = (id: string): number | null => { const b = G?.beds.find(x => x.id === id); return b ? xOf(b.slot, G!.n, G!.w) : null }
/** where the one just answered stands: its ghost leaves from there */
export const leftFrom = (): number | null => {
  const b = G?.beds.filter(x => x.left !== undefined).sort((p, q) => q.left! - p.left!)[0]
  return b ? xOf(b.slot, G!.n, G!.w) : null
}
/** every cell of every flower now; `there`: it waits still, so it can be pressed */
export function petals(now: number): Petal[] {
  if (!G) return []
  const { n, w } = G
  return G.beds.flatMap(b => cellsOf(b, xOf(b.slot, n, w), now))
}
/** while the proposals are still being read: something stirs in the ground, back and forth, never twice the same shape */
export function stir(now: number, w: number, color: string): { row: number; x: number; ch: string; color: string }[] {
  const R = 8, mid = R + (w - 2 * R) * (0.5 - 0.5 * Math.cos(now / 2400)), high = 1 + 0.5 * Math.sin(now / 420), beat = Math.floor(now / 130)
  const out: { row: number; x: number; ch: string; color: string }[] = []
  for (let row = 0; row < GROUND; row++) for (let x = Math.max(0, Math.ceil(mid - R)); x <= Math.min(w - 1, mid + R); x++) {
    const k = 1 - Math.hypot((x - mid) / R, (row - high) / 2.2)
    if (k <= 0) continue
    let h = Math.imul(beat * 7919 + x * 31 + row * 1009, 2654435761) >>> 0, bits = 0
    for (let b = 0; b < 8; b++) { h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; if ((h >>> 8) % 100 < 85 * k) bits |= 1 << b }
    if (bits) out.push({ row, x, ch: String.fromCodePoint(0x2800 + bits), color: mix(FADED, color, Math.min(1, 0.25 + k * 2)) })
  }
  return out
}
/** the cells right beside a flower's own: no cloud is drawn there, so it stands out */
export const cleared = (ps: readonly Petal[]): { row: number; x: number }[] => {
  const own = new Set(ps.map(p => `${p.row}:${p.x}`))
  return ps.flatMap(p => [p.x - 1, p.x + 1].map(x => ({ row: p.row, x }))).filter(q => !own.has(`${q.row}:${q.x}`))
}
/** the cells of one flower that stands at x, as it is now */
export const cellsOf = (bed: Bed, x: number, now: number): Petal[] => {
  const b = { ...bed, color: vivid(bed.color) }
  const { kind, flip } = kindOf(b.look ?? b.id), there = b.left === undefined
  const draw = (a: readonly [Art, Art], wide: number, color: string): Petal[] => [...a[flip]!].map(([at, ch]) => { const [row, col] = at.split(',').map(Number); return { row: row!, x: x - (wide >> 1) + col!, ch, color, id: b.id, there } })
  if (!there) {
    const t = (now - b.left!) / GONE_MS
    return t < 0.16 ? draw(b.open ? BLOOMS[kind]! : BUDS[kind]!, b.open ? 5 : 3, b.color) : t < 0.42 ? draw(DROOP, 3, b.color) : t < 0.66 ? draw(DROOP, 3, mix(b.color, FADED, 0.8)) : t < 1 ? draw(FALLEN, 3, FADED) : []
  }
  if (b.open) return [...draw(BLOOMS[kind]!, 5, b.color), { row: 1, x, ch: b.mark, color: '#eef1f2', bold: true, id: b.id, there }]
  const age = now - b.born
  return age < 0 ? [] : draw(age < STEP_MS ? SPROUT : age < 2 * STEP_MS ? STALK : BUDS[kind]!, 3, b.color)
}
/** the same flower on a longer stem, `up` rows more of it: it is that tall once grown, and falls to the ground as any other */
export const tallCells = (bed: Bed, x: number, now: number, up: number): Petal[] => {
  const ps = cellsOf(bed, x, now), age = now - bed.born, t = bed.left === undefined ? 0 : (now - bed.left) / GONE_MS
  const by = !ps.length || age < STEP_MS || t >= 0.66 ? 0 : age < GROWN_MS ? Math.min(1, up) : up
  if (!by) return ps
  const { kind, flip } = kindOf(bed.look ?? bed.id), color = bed.left === undefined || t < 0.42 ? vivid(bed.color) : mix(vivid(bed.color), FADED, 0.8)
  const stem = Array.from({ length: by }, (_, i) => [...STALKS[kind]![i % 2]![flip]!].map(([at, ch]): Petal => ({ row: GROUND - by + i, x: x - 1 + Number(at.split(',')[1]), ch, color, id: bed.id, there: bed.left === undefined })))
  return [...ps.map(p => ({ ...p, row: p.row - by })), ...stem.flat()]
}
