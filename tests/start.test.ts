import { test, expect } from 'claude-code/testing'
import { WALK_TICKS } from '../hooks/blocks'
import { TASKS } from '../hooks/app'
import { askPage, exampleLine, grownMap, opening, playing, replay, welcomePage } from '../hooks/start'

const text = (rows: any[]) => rows.map(r => r.map((x: any) => x.t).join(''))
test('the goals stay where they are as the first screen gives way to a box', async () => {
  for (const [w, h] of [[110, 50], [80, 40], [71, 52], [62, 30], [140, 70]] as const) {
    const first = text(welcomePage(w, h, 0, [{ t: ' LOGIN ' }], [{ t: ' SIGN UP ' }], null)), then = text(askPage('Who', [[]], w, h))
    expect([first.length, then.length]).toEqual([h, h])
    const box = then.map(l => /[╔║╚]/.test(l))
    // the clouds, one empty row, the tagline, one for a message, the buttons, one empty row
    expect([/[\u2801-\u28ff]/.test(first[h - 8]!), first[h - 7]!.trim(), first[h - 2]!.includes('SIGN UP'), first[h - 1]!.trim()]).toEqual([true, '', true, ''])
    first.slice(0, h - 7).forEach((l, i) => { if (!box[i]) expect(then[i]).toBe(l) })
    expect(box.filter(b => !b).length > 10).toBe(true)
  }
})
test('on the first screen the ghosts move on, each at a moment of its own', () => {
  const ghosts = (tick: number) => grownMap(110, 48, tick).flatMap((r, y) => { let x = 0; return r.flatMap((s: any) => [...s.t].flatMap((ch: string) => { const q = x++; return /[ᗣᗧ]/.test(ch) ? [`${y}:${q}`] : [] })) })
  const at0 = ghosts(0), mid = ghosts(1), next = ghosts(WALK_TICKS + 1)
  // as many as the top line says
  expect(String(at0.length)).toBe(exampleLine(110)[0]!.map((z: any) => z.t).join('').match(/[ᗣᗧ] (\d+)/)![1])
  expect(next.filter(k => at0.includes(k)).length).toBeLessThan(6)
  const early = mid.filter(k => !at0.includes(k)).length
  expect(early > 0 && early < at0.length).toBe(true)
})
// ---- the opening
const L: any = [{ t: ' LOGIN ' }], NAMES = ['Elm Street', 'I am strong', 'accordion', 'The book', 'My house', 'The garden', 'I owe nobody', 'The river'], HUES = new Set(TASKS.slice(0, 8))
const blocks = (ls: string[]) => ls.join('').match(/[█▀▄◆■]/g)?.length ?? 0
const shot = (t0: number, ms: number) => {
  const rs: any[] = welcomePage(110, 50, 0, L, L, null, opening(t0 + ms), t0 + ms), ls = text(rs), map = rs.slice(1, -7).flat()
  return { ls, n: blocks(ls), up: NAMES.filter(x => ls.some(l => l.includes(x))), lit: map.filter((s: any) => HUES.has(s.fg) && /[█▀▄■]/.test(s.t)).reduce((m: number, s: any) => m + s.t.length, 0), ghosts: map.filter((s: any) => /[ᗣᗧ]/.test(s.t)).length }
}
test('the first screen opens on empty clouds and rain; the first goal is eaten out of them bite by bite, then its agents come and colour it, and only then comes the next', () => {
  replay()
  const t0 = Date.now() + 9e7, log: ReturnType<typeof shot>[] = []
  for (let ms = 0; ms < 100_000 && (log[log.length - 1]?.up.length ?? 0) < 2; ms += log[log.length - 1]?.lit ? 174 : 522) log.push(shot(t0, ms))   // closer together while the colour comes
  const early = log[3]!
  expect([early.n, early.up.length, early.ghosts, /[⡇⠇]/.test(early.ls.join('')), early.ls[0]!.includes('syncing 3')]).toEqual([0, 0, 0, true, true])
  // `built`: the first frame with all of it there; `lit`: the first with a colour; `next`: the first with more than it has
  const most = Math.max(...log.slice(0, -4).filter(x => x.up.length === 1 && x.lit === 0).map(x => x.n)), built = log.findIndex(x => x.n === most), lit = log.findIndex(x => x.lit > 0)
  expect([built > 30, lit > built]).toEqual([true, true])
  // it never jumps, and until it is built only its maker is there
  for (let i = 1; i <= built; i++) expect([i, log[i]!.n - log[i - 1]!.n < 45, log[i]!.ghosts <= 1]).toEqual([i, true, true])
  // the colour grows, and is all there before the next goal has its name
  const full = Math.max(...log.map(x => x.lit)), done = log.findIndex(x => x.lit >= full - 8)
  expect([full > 40, done > lit + 3, done < log.length - 3]).toEqual([true, true, true])
  replay()
})
test('the goals of the first screen come in their order, one at a time, and it ends on the map it always was', () => {
  replay()
  const t0 = Date.now() + 2e8, seen: string[][] = []
  let ms = 0
  for (; ms < 300_000 && (ms < 3000 || playing(t0 + ms)); ms += 870) seen.push(shot(t0, ms).up)
  // (a ghost on its way over a name hides it for a moment: what counts is when each is first there)
  const first = NAMES.map(n => seen.findIndex(up => up.includes(n)))
  expect(first.every((k, i) => k > (first[i - 1] ?? 0))).toBe(true)
  expect([seen[seen.length - 1], ms < 240_000]).toEqual([NAMES, true])
  const bare = (ls: string[]) => ls.map(l => l.replace(/[\u2800-\u28ff]/g, ' ')), full = bare(text(welcomePage(110, 50, 0, L, L, null)))
  expect([bare(shot(t0, ms).ls), playing(t0 + ms + 9000)]).toEqual([full, false])
  replay()
})
test('a box over the opening keeps what stands, half built or not', () => {
  replay()
  const t0 = Date.now() + 3e8
  let was: string[] = []
  for (let t = 0; t < 9000; t += 300) was = shot(t0, t).ls
  const then = text(askPage('Who', [[]], 110, 50))
  expect([then.some(l => l.includes('The river')), blocks(then) > 0]).toEqual([false, true])
  // the cells above and below the box are the ones that stood
  expect(then.slice(2, 14).map(l => l.replace(/[^█▀▄◆]/g, ' '))).toEqual(was.slice(2, 14).map(l => l.replace(/[^█▀▄◆]/g, ' ')))
  replay()
})
for (const [w, h] of [[60, 24], [80, 40], [140, 60], [40, 12]] as const) test(`the opening fits a pane of ${w} by ${h}`, () => {
  replay()
  const t0 = Date.now() + 4e8 + w * 1e6
  for (let t = 0; t < 40000; t += 900) { const p = text(welcomePage(w, h, 0, L, L, null, opening(t0 + t), t0 + t)); expect([p.length, Math.max(...p.map(l => [...l].length)) <= w]).toEqual([Math.max(h, 9), true]) }
  replay()
})
test('↺ on the first screen plays the opening again from empty clouds', async () => {
  replay()
  const t0 = Date.now() + 7e8, page = (ms: number, again = () => replay()) => welcomePage(110, 50, 0, L, L, null, opening(t0 + ms), t0 + ms, again) as any[]
  for (let t = 0; t < 20000; t += 500) page(t)
  const rs = page(20000)
  expect(blocks(text(rs)) > 100).toBe(true)
  await rs.flat().find((x: any) => x.k === 'login-again').on()
  expect(blocks(text(page(20100)))).toBe(0)
  replay()
})
test('the first screen and its boxes start on the top row, and fill the pane', () => {
  for (const [w, h] of [[110, 50], [80, 40], [62, 30]] as const) for (const p of [text(welcomePage(w, h, 0, L, L, null)), text(askPage('Who', [[]], w, h))]) expect([p.length, p[0]!.includes('∴ 3rdI'), /[\u2801-\u28ff█▀▄]/.test(p[1]!)]).toEqual([h, true, true])
})
// the middle goal by its columns, at one moment: its blocks, and the most ghosts of one colour in it
const middle = (t0: number, t: number) => {
  const rs: any[] = welcomePage(110, 50, Math.floor(t / 260), L, L, null, opening(t0 + t), t0 + t).slice(1, 32), hue: Record<string, number> = {}
  const shape = rs.map(r => { let x = 0; return r.flatMap((s: any) => [...s.t].map((ch: string) => { const q = x++; if (q < 40 || q > 72) return ''; if (/[ᗣᗧ]/.test(ch) && s.fg !== '#c8ff37') hue[s.fg] = (hue[s.fg] ?? 0) + 1; return /[█▀▄◆]/.test(ch) ? ch : ' ' })).join('') }).join('\n')
  return { shape, size: shape.replace(/\s/g, '').length, twice: Math.max(0, ...Object.values(hue)) > 1 }
}
test('the goals that stand grow while others are made: ghosts put premises in, and their shape changes', () => {
  replay()
  const t0 = Date.now() + 9e8, log: ReturnType<typeof middle>[] = []
  middle(t0, 0)
  for (let t = 900; t < 120_000; t += 900) { if (t > 30_000 && t % 8100 === 0) log.push(middle(t0, t)); else opening(t0 + t) }
  expect([new Set(log.map(x => x.shape)).size > 4, log[log.length - 1]!.size > log[0]!.size]).toEqual([true, true])
  replay()
})
// (one of another goal may come by on its way: gone at the next look)
for (const [a, b] of [[30, 58], [58, 86], [86, 114]] as const) test(`no agent is there twice while its goal changes, ${a} to ${b} s in`, () => {
  replay()
  const t0 = Date.now() + 1.1e9 + a * 1e6
  middle(t0, 0)
  let was = false
  for (let t = 900; t < b * 1000; t += 900) {
    if (t < a * 1000) { opening(t0 + t); continue }
    const now = middle(t0, t).twice
    expect(was && now).toBe(false)
    was = now
  }
  replay()
})
