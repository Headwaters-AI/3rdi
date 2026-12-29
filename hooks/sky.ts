// The clouds a map lies in: braille dots, the sky the sign-in screen used to have. The same place always has the
// same dots, so they stay under the map as it is moved. Pure: no `$`.

/** a run of one shade */
export type Air = { text: string; color: string }
// from the faintest to the brightest, all darker than an open step, so the map stands out
export const SHADES = ['#2a373c', '#334248', '#3d4d54', '#485a61', '#54676e']
/** the clouds' own grey, their fullest: for words that should be no louder than they are */
export const CLOUD = SHADES[SHADES.length - 1]!
const BIT = [[0x01, 0x08], [0x02, 0x10], [0x04, 0x20], [0x40, 0x80]]

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
// a number in [0, 1) fixed by its inputs
export const hash = (a: number, b: number, k: number): number => {
  let h = (a * 374761393 + b * 668265263 + k * 2147483647) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}
// smooth noise in [0, 1]
const noise = (x: number, y: number, k: number): number => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf)
  const a = hash(xi, yi, k), b = hash(xi + 1, yi, k), c = hash(xi, yi + 1, k), d = hash(xi + 1, yi + 1, k)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
const KEPT = new Map<string, { ch: string; shade: number }>()
// where rain has passed the dots are others: the cloud keeps its shape, not its grain
const SEED = new Map<string, number>()
export const reseed = (c: number, r: number, id: number) => { if (SEED.size > 60_000) SEED.clear(); SEED.set(`${c}:${r}`, id) }
/** the dots and the shade of one cell of sky */
export const cloud = (c: number, r: number) => {
  const seed = SEED.get(`${c}:${r}`) ?? 0, key = `${c}:${r}:${seed}`, kept = KEPT.get(key)
  if (kept) return kept
  // how thick the cloud is here, and how lit: wide shapes with grain in them
  const x = c * 2 + 1, y = r * 4 + 2, thick = 0.55 * noise(x / 15, y / 11, 1) + 0.3 * noise(x / 6, y / 5, 2) + 0.15 * noise(x / 2.5, y / 2.5, 3)
  const p = 0.1 + 0.85 * clamp01((thick - 0.26) / 0.4) ** 1.2
  let bits = 0
  for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 2; dx++) if (hash(c * 2 + dx, r * 4 + dy, 5 + seed) < p) bits |= BIT[dy]![dx]!
  const lit = 0.6 * thick + 0.4 * noise(x / 9, y / 7, 4)
  const v = { ch: bits ? String.fromCodePoint(0x2800 + bits) : ' ', shade: Math.min(SHADES.length - 1, Math.floor(clamp01((lit - 0.22) / 0.5) * SHADES.length)) }
  if (KEPT.size > 60_000) KEPT.clear()
  KEPT.set(key, v)
  return v
}
/** `n` cells of sky from column x of row y; `quiet`: all in the faintest shade, while one step is looked at */
export const air = (x: number, y: number, n: number, quiet = false): Air[] => {
  const out: Air[] = []
  for (let i = 0; i < n; i++) {
    const { ch, shade } = cloud(x + i, y), color = SHADES[quiet ? 0 : shade]!, last = out[out.length - 1]
    if (last && (last.color === color || ch === ' ')) last.text += ch; else out.push({ text: ch, color })
  }
  return out
}
// how many of its dots the sky keeps in each of a map's lowest rows, where the flowers stand: it thins out to the ground
const KEEPS = [0.55, 0.28, 0.1]
/** sky at column x of row y, as it is `down` rows into the ground (0, the first of them); above the ground, all of it */
export const thin = (text: string, x: number, y: number, down: number): string => down < 0 ? text : [...text].map((ch, i) => {
  const was = ch.codePointAt(0)! - 0x2800, keep = KEEPS[Math.min(down, KEEPS.length - 1)]!
  if (was <= 0 || was > 255) return ch
  let bits = 0
  for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 2; dx++) if (was & BIT[dy]![dx]! && hash((x + i) * 2 + dx, y * 4 + dy, 9) < keep) bits |= BIT[dy]![dx]!
  return bits ? String.fromCodePoint(0x2800 + bits) : ' '
}).join('')
const UNDER = ['#8a9ba3', '#71828a', '#5a6a72']
/** the underside of a cloud `w` wide: three rows, thick at the top, hanging lower here than there */
export const underside = (w: number): Air[][] => Array.from({ length: 3 }, (_, r) => {
  const out: Air[] = []
  for (let c = 0; c < w; c++) {
    let bits = 0
    for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 2; dx++) {
      const x = c * 2 + dx, y = r * 4 + dy, low = 1 + 12 * Math.max(0, Math.min(1, (0.7 * noise(x / 15, 3, 7) + 0.3 * noise(x / 5, 5, 8) - 0.2) / 0.55))
      if (y < low && hash(x, y, 11) < 1 - 0.6 * (y / low) ** 2) bits |= BIT[dy]![dx]!
    }
    const color = UNDER[r]!, ch = bits ? String.fromCodePoint(0x2800 + bits) : ' ', last = out[out.length - 1]
    if (last) last.text += ch; else out.push({ text: ch, color })
  }
  return out
})
/** is a cell of a drawing open sky? Not when it is inside a goal, however empty it looks */
export const isAir = (z: { text: string; bg?: string; void?: boolean; sprite?: unknown }): boolean => !z.void && !z.bg && !z.sprite && z.text.trim() === ''
