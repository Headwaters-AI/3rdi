// The block map: a state drawn in half-block pixels, two per terminal cell.
//
// The GOAL is one solid shape whose form follows what hangs on it: a hub with one ARM per top-level
// branch (3 branches make a Y, 7 a star), longer arms for branches carrying more routes. When there
// are more branches than arms fit, neighbours share an arm and split its surface (55 make a spiky gear).
// Every top-level branch owns a stretch of the goal's surface; its premise grows straight out of it
// (rays along the four pixel directions, so blocks are rectangular and Tetris-like), its children
// split that stretch by how many routes run through each, and each level out is one ring further.
// A premise with no children stops, so the outline is the shape of the tree.
// Pure layout: no `$`.

export type BlockNode = {
  number: string
  key: string
  truth: 'proved' | 'working' | 'open' | 'predicted' | 'waits' | 'waiting' | 'refuted'
  fill: number // kept for callers; every block is drawn solid, its colour says how it stands
  sprite?: { glyph: string; color: string }
  op?: 'and' | 'or' | null // how its parts combine: needs all, or any one
  value?: string
  color?: string // a premise under way: its task's color
  goal?: boolean // the goal itself: the empty middle its steps grow out of
}

// full: a solid cell, both pixels; the only kind a hover may also paint the background of. void: an empty cell inside
// the goal's shape (its middle, its name's box, the seams), which stays empty whatever is behind the map
export type Seg = { text: string; color?: string; bg?: string; bold?: boolean; node?: string; full?: boolean; sprite?: boolean; void?: boolean }

export const TRUTH_COLOR: Record<BlockNode['truth'], string> = {
  // white proved · grey open · lime diamonds waiting (the app's waiting colour); a premise under way takes its task's color
  proved: '#f2f2f2', working: '#00e5ff', open: '#6b7780', predicted: '#e0b25c', waits: '#c8ff37', waiting: '#6b7780', refuted: '#ff3b3b',
}
export const CORE_ID = '#goal'
export const DIMMED = '#2f353b' // the map outside a picked branch: darker than not proved

type Laid = BlockNode & { depth: number; leaves: number; kids: string[] }

const parentOf = (n: string) => (n.includes('.') ? n.slice(0, n.lastIndexOf('.')) : null)

// the ghost of a task walks its task's cells like pac-man: one step to the nearest cell not yet eaten (so over to the
// next island once this one is done), and round again. A figure is two cells wide, and so is its step
export const WALK_TICKS = 2 // about half a second: it must be seen to move
// each ghost steps at a moment of its own, not all of them at once
const late = (name: string) => [...name].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % WALK_TICKS, 0)
const WALKS = new Map<string, [number, number][]>()
function walk(name: string, spots: [number, number][], from: [number, number]): [number, number][] {
  const key = `${name}|${from}|${spots.join(';')}`, had = WALKS.get(key)
  if (had) return had
  const left = [...spots], out: [number, number][] = []
  let [r, x] = from
  while (left.length) {
    let b = 0, far = Infinity
    left.forEach(([r1, x1], i) => { const d = Math.hypot((x1 - x) / 2.15, r1 - r); if (d < far) { far = d; b = i } })
    const at = left.splice(b, 1)[0]!
    out.push(at); r = at[0]; x = at[1]
  }
  if (WALKS.size > 60) WALKS.clear()
  WALKS.set(key, out)
  return out
}

function tree(nodes: BlockNode[]) {
  const byNum = new Map<string, Laid>()
  for (const n of nodes) byNum.set(n.number, { ...n, depth: n.number.split('.').length - 1, leaves: 0, kids: [] })
  const tops = [...byNum.values()].filter(n => { const p = parentOf(n.number); return !p || !byNum.has(p) })
  let root: Laid
  if (tops.length === 1) root = tops[0]!
  else {
    root = { number: '', key: 'goals', truth: 'open', fill: 0, depth: -1, leaves: 0, kids: tops.map(t => t.number) }
    byNum.set('', root)
  }
  for (const n of byNum.values()) {
    if (n === root || (tops.length > 1 && tops.includes(n))) continue
    byNum.get(parentOf(n.number)!)?.kids.push(n.number)
  }
  const count = (n: Laid): number => (n.leaves = n.kids.length ? n.kids.reduce((s, k) => s + count(byNum.get(k)!), 0) : 1)
  count(root)
  const deepest = (n: Laid): number => (n.kids.length ? 1 + Math.max(...n.kids.map(k => deepest(byNum.get(k)!))) : 0)
  return { root, byNum, depth: deepest(root) }
}

// Walk down from a top-level branch, picking at each level the child whose share holds `q` (0..1).
function descend(byNum: Map<string, Laid>, from: Laid, q: number, levels: number): Laid | undefined {
  let n: Laid | undefined = from
  for (let l = 0; l < levels && n; l++) {
    if (!n.kids.length) return undefined
    let acc = 0
    let next: Laid | undefined
    for (const k of n.kids) {
      const c = byNum.get(k)!
      const share = c.leaves / n.leaves
      if (q < acc + share || k === n.kids[n.kids.length - 1]) { next = c; q = (q - acc) / share; break }
      acc += share
    }
    q = Math.min(0.9999, Math.max(0, q))
    n = next
  }
  return n
}

// `window` crops the picture (in cells) for zooming; `centers` says where each block sits, in cells.
export type Drawn = { lines: Seg[][]; arms: number; centers: Record<string, { x: number; y: number }> }
export type Window = { x0: number; y0: number; w: number; h: number }

type Opts = { selected?: string | null; window?: Window; tick?: number; label?: string[]; arms?: boolean }
// a map's shape is worked out once: at the next tick only the rows its ghosts are on, or were on, are made again
type Frame = { still: Seg[][]; from: number; row: (r: number, over: Map<string, Seg>) => Seg[]; ghosts: (t?: number) => Map<string, Seg>; arms: number; centers: Drawn['centers'] }
const FRAMES = new Map<string, Frame>()
export function draw(nodes: BlockNode[], cols: number, rows: number, opts: Opts = {}): Drawn {
  const { tick, ...rest } = opts, key = JSON.stringify([cols, rows, rest, TRUTH_COLOR, nodes])
  let f = FRAMES.get(key)
  if (!f) { f = frameOf(nodes, cols, rows, rest); if (FRAMES.size > 40) FRAMES.clear(); FRAMES.set(key, f) }
  const { still, from, row, arms, centers } = f, over = f.ghosts(tick), on = new Set([...over.keys()].map(k => parseInt(k, 10)))
  return { lines: still.map((l, i) => on.has(from + i) ? row(from + i, over) : l), arms, centers }
}
function frameOf(nodes: BlockNode[], cols: number, rows: number, opts: Omit<Opts, 'tick'>): Frame {
  const { root, byNum, depth } = tree(nodes)
  const W = cols, H = rows * 2
  const cx = (W - 1) / 2, cy = (H - 1) / 2
  const Rmax = Math.min(W, H) / 2 - 0.5
  const top = root.kids.map(k => byNum.get(k)!)
  const total = Math.max(1, top.reduce((s, c) => s + c.leaves, 0))

  // ----- the goal's shape: a hub and its arms -----
  const Lmax = Rmax * (top.length > 12 ? 0.5 : 0.42)
  const Lmin = Rmax * 0.2
  const maxArms = Math.max(3, Math.min(24, Math.floor((2 * Math.PI * Lmax) / 4.5)))
  const nArms = Math.max(1, Math.min(top.length, maxArms))
  // contiguous groups of branches, balanced by routes, one group per arm
  const groups: Laid[][] = []
  {
    let acc = 0, g: Laid[] = []
    top.forEach((c, i) => {
      g.push(c); acc += c.leaves
      const branchesLeft = top.length - i - 1, armsLeft = nArms - groups.length - 1
      if (armsLeft > 0 && (acc >= (total * (groups.length + 1)) / nArms || branchesLeft <= armsLeft)) { groups.push(g); g = [] }
    })
    if (g.length) groups.push(g)
  }
  const weight = (g: Laid[]) => g.reduce((s, c) => s + c.leaves, 0)
  const wmax = Math.max(...groups.map(weight), 1)
  const hw = groups.length <= 4 ? Math.max(1.5, Rmax * 0.1) : groups.length <= 9 ? 1.5 : 1
  const hub = hw + 1
  // the first arm points up; arms go clockwise, each centred on its share of the routes
  const first = groups.length ? weight(groups[0]!) / 2 : 0
  let cum = 0
  const arms = groups.map(g => {
    const w = weight(g)
    const phi = (2 * Math.PI * (cum + w / 2 - first)) / total
    cum += w
    return { g, w, ux: Math.sin(phi), uy: -Math.cos(phi), L: Lmin + (Lmax - Lmin) * Math.sqrt(w / wmax) }
  })
  const lab = opts.label ?? [], lw = Math.max(0, ...lab.map(l => l.length)), lr = Math.round((rows - lab.length) / 2), lx = Math.round((W - lw) / 2)
  const inBox = (x: number, y: number) => lab.length > 0 && x >= lx - 1 && x <= lx + lw && y >= 2 * lr - 1 && y <= 2 * (lr + lab.length)
  const inCore = (x: number, y: number) => {
    const dx = x - cx, dy = y - cy
    if (inBox(x, y)) return true
    if (lab.length && opts.arms === false) return false
    if (Math.max(Math.abs(dx), Math.abs(dy)) <= hub) return true
    return arms.some(a => { const t = dx * a.ux + dy * a.uy; return t >= 0 && t <= a.L && Math.abs(dx * a.uy - dy * a.ux) <= hw })
  }
  // which arm a goal pixel belongs to, and where it sits around that arm (0..1: out one side, round the tip, back the other)
  const armAt = (x: number, y: number) => {
    const dx = x - cx, dy = y - cy
    let best = 0, bestScore = -Infinity
    arms.forEach((a, i) => { const s = (dx * a.ux + dy * a.uy) / Math.max(1, Math.hypot(dx, dy)); if (s > bestScore) { bestScore = s; best = i } })
    const a = arms[best]!
    const t = Math.min(1, Math.max(0, (dx * a.ux + dy * a.uy) / a.L))
    const side = dx * a.uy - dy * a.ux
    return { arm: a, q: side <= 0 ? t * 0.5 : 1 - t * 0.5 }
  }

  // ----- grow every branch out of its stretch of the goal's surface -----
  const ring = Math.max(2, Math.min(6, Math.floor((Rmax - Lmax) / Math.max(1, depth))))
  const id: (string | null)[][] = Array.from({ length: H }, () => Array<string | null>(W).fill(null))
  const dist: number[][] = Array.from({ length: H }, () => Array<number>(W).fill(Infinity))
  const frac: number[][] = Array.from({ length: H }, () => Array<number>(W).fill(0))
  const core: boolean[][] = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => inCore(x, y)))
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (core[y]![x]) id[y]![x] = CORE_ID
  const DIRS: Array<[number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1]]
  // The surface of each arm, in order round it (out one side, round the tip, back the other), shared
  // out among its branches by rank, so every branch gets its stretch even where the hub crowds it.
  type Out = { x: number; y: number; ddx: number; ddy: number; q: number }
  const surface = new Map<(typeof arms)[number], Out[]>()
  if (arms.length) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!core[y]![x]) continue
    for (const [ddx, ddy] of DIRS) {
      if (core[y + ddy]?.[x + ddx] !== false) continue
      const { arm, q } = armAt(x, y)
      const list = surface.get(arm) ?? []
      list.push({ x, y, ddx, ddy, q })
      surface.set(arm, list)
    }
  }
  for (const [arm, list] of surface) {
    list.sort((a, b) => a.q - b.q)
    list.forEach((o, i) => {
      const q = (i + 0.5) / list.length
      const { x, y, ddx, ddy } = o
      let acc = 0, owner = arm.g[arm.g.length - 1]!, local = 0.5
      for (const c of arm.g) {
        const share = c.leaves / arm.w
        if (q < acc + share) { owner = c; local = (q - acc) / share; break }
        acc += share
      }
      for (let k = 1; ; k++) {
        const px = x + ddx * k, py = y + ddy * k
        if (px < 0 || py < 0 || px >= W || py >= H || core[py]![px]) break
        const level = Math.floor((k - 1) / ring)
        const n = level === 0 ? owner : descend(byNum, owner, local, level)
        if (!n) break
        if (k < dist[py]![px]!) { dist[py]![px] = k; id[py]![px] = n.number; frac[py]![px] = ((k - 1) % ring) / ring }
      }
    })
  }

  // ----- every leaf is seen: one the rays missed (crowded out by a neighbour) takes a share of the
  // biggest block among its kin, nearest first: a sibling, then a cousin
  {
    const pix = new Map<string, Array<[number, number]>>()
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = id[y]![x]; if (v && v !== CORE_ID) { const l = pix.get(v) ?? []; l.push([x, y]); pix.set(v, l) } }
    const given = new Set<string>()
    for (const n of byNum.values()) {
      if (n === root || n.kids.length || pix.has(n.number)) continue
      for (let up = parentOf(n.number); up; up = parentOf(up)) {
        const kin = [...pix.entries()].filter(([k]) => k.startsWith(`${up}.`) && pix.get(k)!.length >= 9 && !given.has(k))
        if (!kin.length) continue
        const [from, cells] = kin.sort((a, b) => b[1].length - a[1].length)[0]!
        // a third of the block, in one piece: its left columns, so it is wide and tall enough to show
        cells.sort((a, b) => a[0] - b[0] || a[1] - b[1])
        const take = cells.splice(0, Math.max(6, Math.floor(cells.length / 3)))
        for (const [x, y] of take) id[y]![x] = n.number
        pix.set(from, cells); pix.set(n.number, take); given.add(n.number)
        break
      }
    }
  }

  // ----- colour -----
  const sel = opts.selected ?? null
  const colorAt = (x: number, y: number): string | undefined => {
    const me = id[y]?.[x]
    if (me == null) return undefined
    // A pick keeps its whole branch (the premise and every premise below it; the goal's is everything) in its
    // own colours and darkens the rest of the map.
    const inBranch = (v: string) => sel != null && (sel === CORE_ID || v === sel || v.startsWith(`${sel}.`))
    if (me === CORE_ID) return undefined // the goal itself is empty, or its name: its steps give it its shape
    const right = id[y]?.[x + 1], down = id[y + 1]?.[x]
    const other = (v: string | null | undefined) => v != null && v !== me && v !== CORE_ID
    if ((other(right) && me > right!) || (other(down) && me > down!)) return undefined // one-pixel gutter
    if (frac[y]![x]! > 0.9 && ring > 3) return undefined // gutter between rings
    const n = byNum.get(me)!
    const c = sel != null && !inBranch(me) ? DIMMED : n.truth === 'working' && n.color ? n.color : TRUTH_COLOR[n.truth]
    const edge = DIRS.some(([ax, ay]) => id[y + ay]?.[x + ax] !== me)
    if (edge) return c
    return c
  }

  // ----- sprites: a working face sits in the middle of its block -----
  // where each may go is found once; the tick only says where on its way it is
  const ways = new Map<string, { best: { r: number; x: number; len: number } | null; from?: [number, number]; path?: [number, number][] }>()
  const ghosts = (t?: number) => {
  const overlay = new Map<string, Seg>()
  for (const n of byNum.values()) {
    if (!n.sprite) continue
    const known = ways.get(n.number)
    let best: { r: number; x: number; len: number } | null = known?.best ?? null
    if (!known) for (let r = 0; r < rows; r++) {
      let run = 0
      for (let x = 0; x <= W; x++) {
        if (x < W && id[2 * r]![x] === n.number && id[2 * r + 1]![x] === n.number) run++
        else { if (run && (!best || run > best.len)) best = { r, x: x - run + Math.floor(run / 2), len: run }; run = 0 }
      }
    }
    // a block too thin for a whole cell still shows its figure: on a cell it covers half of
    if (!best && !known) {
      let run = 0
      for (let r = 0; r < rows && !best; r++) for (let x = 0; x < W; x++) {
        if (id[2 * r]![x] === n.number || id[2 * r + 1]![x] === n.number) { run++; if (run >= 2) { best = { r, x: x - 1 + 1, len: run }; break } }
        else run = 0
      }
      for (let r = 0; r < rows && !best; r++) for (let x = 0; x < W; x++)
        if (id[2 * r]![x] === n.number || id[2 * r + 1]![x] === n.number) { best = { r, x: x + 1, len: 1 }; break }
    }
    // Ghost, pac-man and hourglass draw wider than one cell in most fonts: leave the cell to their right
    // empty (no colour, no background) so the glyph has room to spill instead of being cut off.
    const put = (r: number, x: number, glyph: string) => {
      x = Math.max(0, Math.min(W - 2, x))
      const node = id[2 * r]![x] ?? n.number
      overlay.set(`${r}:${x}`, { text: glyph, color: n.sprite!.color, bold: true, node, sprite: true })
      overlay.set(`${r}:${x + 1}`, { text: ' ', node, sprite: true })
    }
    // a premise at work: with a tick, its figure turns from ghost to pac-man and back, and walks the cells of its task
    if (t === undefined) { if (best) put(best.r, best.x - 1, n.sprite.glyph); continue }
    const ours = (v: string | null | undefined) => {
      const m = v == null ? undefined : byNum.get(v)
      return !!m && (v === n.number || v!.startsWith(`${n.number}.`)) && m.truth !== 'proved' && (v === n.number || m.color === n.sprite!.color)
    }
    // every bit of its colour that shows is on its way, thin edges too; a cell shows its top half's premise first
    const some = (r: number, x: number) => ours(colorAt(x, 2 * r) ? id[2 * r]![x] : colorAt(x, 2 * r + 1) ? id[2 * r + 1]![x] : null)
    const spots: [number, number][] = []
    if (!known?.path) for (let r = 0; r < rows; r++) for (let x = 0; x < W; x++) if (some(r, x)) { spots.push([r, Math.min(x, W - 2)]); x++ }
    // a step whose own block is too thin to show starts on a part that does
    const from = known?.from ?? (best ? [best.r, best.x - 1] as [number, number] : spots[0]), path = known?.path ?? (from ? walk(n.number, spots, from) : [])
    ways.set(n.number, { best, from, path })
    if (!from) continue
    const [r, x] = path.length ? path[Math.floor((t + late(n.number)) / WALK_TICKS) % path.length]! : from
    put(r, x, Math.floor(t / 2) % 2 ? 'ᗣ' : 'ᗧ')
  }
  return overlay
  }

  // ----- where each block sits, in cells -----
  const sums = new Map<string, { x: number; y: number; n: number }>()
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = id[y]![x]
    if (!v) continue
    const c = sums.get(v) ?? { x: 0, y: 0, n: 0 }
    c.x += x; c.y += y / 2; c.n++
    sums.set(v, c)
  }
  const centers: Record<string, { x: number; y: number }> = {}
  for (const [k, c] of sums) centers[k] = { x: c.x / c.n, y: c.y / c.n }

  // ----- cells: two pixels each; a cell belongs to the premise whose pixels it shows -----
  const win = opts.window ?? { x0: 0, y0: 0, w: W, h: rows }
  const row = (r: number, overlay: Map<string, Seg>): Seg[] => {
    const line: Seg[] = []
    for (let x = win.x0; x < Math.min(W, win.x0 + win.w); x++) {
      const o0 = overlay.get(`${r}:${x}`)
      const ch = lab.length && r >= lr && r < lr + lab.length ? (() => { const l = lab[r - lr]!, at = lx + Math.floor((lw - l.length) / 2); return x >= lx - 1 && x <= lx + lw ? l[x - at] ?? ' ' : undefined })() : undefined
      const o = ch !== undefined ? { text: ch, color: '#eef1f2', bold: true, void: true } as Seg : o0
      let seg: Seg
      if (o) seg = o
      else {
        const t = colorAt(x, 2 * r), b = colorAt(x, 2 * r + 1)
        const tId = t ? id[2 * r]![x] ?? null : null, bId = b ? id[2 * r + 1]![x] ?? null : null
        // Every visible pixel in a cell belongs to the cell's own premise, so hovering a block lights all of it:
        // a cell never shows two premises. Where two meet in one cell, the top one keeps it and the other half
        // stays empty (a half-pixel seam).
        let owner: string | null
        // a waiting premise is filled with diamonds wherever it shows, even in half a cell: a hold, never a play arrow
        const waiting = (v: string | null) => { const w = v ? byNum.get(v)?.truth : undefined; return w === 'waits' || w === 'waiting' || w === 'predicted' }
        if (waiting(tId) || waiting(bId)) {
          owner = waiting(tId) ? tId : bId
          // a blocked premise that is also tasked keeps its diamonds on its task's colour, so the map shows
          // where that task works
          const tc = owner ? byNum.get(owner)?.color : undefined
          // blocked (it needs the person now) is yellow; waiting (not yet, or on someone else) is the grey of open
          const dc = owner && byNum.get(owner)?.truth === 'waiting' ? TRUTH_COLOR.waiting : TRUTH_COLOR.waits
          seg = tc ? { text: '\u25c6', color: dc, bg: tc } : { text: '\u25c6', color: dc }
        } else if (!tId && !bId) { seg = id[2 * r]![x] || id[2 * r + 1]![x] ? { text: ' ', void: true } : { text: ' ' }; owner = null }
        else if (tId && tId === bId) {
          // waiting: yellow waves, not a solid block
          const w = byNum.get(tId)?.truth
          seg = w === 'waits' || w === 'predicted' ? { text: r % 2 ? '\u25b2' : '\u25bc', color: t } : { text: '█', color: t, full: true }
          owner = tId
        }
        else if (tId) { seg = { text: '▀', color: t }; owner = tId }
        else { seg = { text: '▄', color: b }; owner = bId }
        if (owner) seg.node = owner
      }
      const last = line[line.length - 1]
      // a cell with a ground of its own stays one cell: the terminal inverts the whole button under the pointer,
      // and a run of them would flip a whole row
      if (last && !o && !seg.bg && !overlay.has(`${r}:${x - 1}`) && last.color === seg.color && last.bg === seg.bg && last.node === seg.node && !!last.void === !!seg.void && !!last.full === !!seg.full) last.text += seg.text
      else line.push(seg)
    }
    return line
  }
  const none = new Map<string, Seg>(), still = Array.from({ length: Math.max(0, Math.min(rows, win.y0 + win.h) - win.y0) }, (_, i) => row(win.y0 + i, none))
  return { still, from: win.y0, row, ghosts, arms: arms.length, centers }
}
