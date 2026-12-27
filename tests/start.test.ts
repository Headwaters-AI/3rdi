import { test, expect } from 'claude-code/testing'
import { WALK_TICKS } from '../hooks/blocks'
import { TASKS } from '../hooks/app'
import { askPage, exampleLine, formAt, grownMap, LAST, opening, playing, replay, welcomePage } from '../hooks/start'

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
const L: any = [{ t: ' LOGIN ' }], HUES = new Set(TASKS)
const blocks = (ls: string[]) => ls.join('').match(/[█▀▄◆■]/g)?.length ?? 0
// one moment of it: its blocks, those in an agent's colour, those that are true, and the ghosts by colour
const shot = (t0: number, ms: number) => {
  const rs: any[] = welcomePage(80, 40, 0, L, L, null, opening(t0 + ms), t0 + ms), ls = text(rs), map = rs.slice(1, -7).flat()
  const sum = (f: (s: any) => boolean) => map.filter((s: any) => f(s) && /[█▀▄■]/.test(s.t)).reduce((m: number, s: any) => m + s.t.length, 0)
  const ghosts = map.filter((s: any) => /[ᗣᗧ]/.test(s.t)).map((s: any) => s.fg as string)
  return { ms, ls, n: blocks(ls), lit: sum(s => HUES.has(s.fg)), white: sum(s => s.fg === '#f2f2f2'), makers: ghosts.filter(c => !HUES.has(c)).length, agents: ghosts.filter(c => HUES.has(c)) }
}
test('a step keeps its cells whether it is open, worked on or true: only their colour changes', () => {
  for (const [w, h] of [[110, 42], [80, 32], [60, 16]] as const) for (let r = 0; r <= LAST; r++) {
    const [a, b, c] = (['open', 'work', 'done'] as const).map(p => [...formAt(w, h, r, p)].map(([k, z]) => `${k}${/[█▀▄]/.test(z.text) ? '' : z.text}`).sort().join())
    expect([w, r, a === b, a === c]).toEqual([w, r, true, true])
  }
})
test('the first screen: a goal is eaten out of the clouds, agents turn grey into their colour and then white, and go; then it is given new premises', () => {
  replay()
  const t0 = Date.now() + 9e7, log: ReturnType<typeof shot>[] = []
  // until the second round has begun to change it
  let whole = 0
  for (let ms = 0; ms < 90_000; ms += 400) {
    const x = shot(t0, ms); log.push(x)
    if (!whole && x.white && !x.lit && !x.agents.length) whole = log.length - 1
    if (whole && log.length > whole + 20) break
  }
  const early = log[4]!, lit = log.findIndex(x => x.lit > 0), white = log.findIndex(x => x.white > 0), built = log[lit]!.n
  expect([early.n, early.makers, /[⡇⠇]/.test(early.ls.join('')), early.ls[0]!.includes('syncing 3')]).toEqual([0, 0, true, true])
  expect([lit > 8, white > lit, whole > white, built > 40]).toEqual([true, true, true, true])
  // until it is built only its maker is there, and nothing jumps
  for (let i = 1; i < lit - 1; i++) expect([i, log[i]!.n - log[i - 1]!.n < 45, log[i]!.makers <= 1]).toEqual([i, true, true])
  // white only grows, and no agent is there twice
  for (let i = white + 1; i <= whole; i++) expect([i, log[i]!.white >= log[i - 1]!.white - 3, new Set(log[i]!.agents).size]).toEqual([i, true, log[i]!.agents.length])
  // then a maker comes back, and the shape is another
  const next = log[log.length - 1]!, shape = (x: typeof next) => x.ls.slice(1, -7).map(l => l.replace(/[^█▀▄◆]/g, ' ')).join()
  expect([log.slice(whole).some(x => x.makers === 1), shape(next) !== shape(log[whole]!)]).toEqual([true, true])
  replay()
})
test('round after round it has more in it and more of it is true, and it ends on the map it always was', () => {
  replay()
  const t0 = Date.now() + 2e8, log: ReturnType<typeof shot>[] = []
  let ms = 0
  shot(t0, 0)
  for (ms = 900; ms < 300_000 && (ms < 3000 || playing(t0 + ms)); ms += 900) { if (ms % 7200) opening(t0 + ms); else log.push(shot(t0, ms)) }
  expect([ms < 200_000, log[log.length - 1]!.white > log[Math.floor(log.length / 3)]!.white]).toEqual([true, true])
  for (let r = 1; r <= LAST; r++) expect(formAt(110, 42, r, 'done').size > formAt(110, 42, r - 1, 'done').size).toBe(true)
  const bare = (ls: string[]) => ls.map(l => l.replace(/[\u2800-\u28ff]/g, ' ')), full = bare(text(welcomePage(80, 40, 0, L, L, null)))
  expect([bare(shot(t0, ms).ls), playing(t0 + ms + 9000)]).toEqual([full, false])
  replay()
})
test('a box over the opening keeps what stands, half built or not', () => {
  replay()
  const t0 = Date.now() + 3e8
  let was: string[] = []
  for (let t = 0; t < 14000; t += 500) was = shot(t0, t).ls
  const then = text(askPage('Who', [[]], 80, 40)), keep = (ls: string[]) => ls.slice(1, 12).map(l => l.replace(/[^█▀▄◆]/g, ' '))
  expect([blocks(then) > 0, keep(then)]).toEqual([true, keep(was)])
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
