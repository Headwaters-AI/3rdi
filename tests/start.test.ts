import { test, expect } from 'claude-code/testing'
import { SHADES } from '../hooks/sky'
import { WALK_TICKS } from '../hooks/blocks'
import { TASKS } from '../hooks/app'
import { GONE_MS, GROUND, GROWN_MS, vivid } from '../hooks/flowers'
import { SAID_MS, STAGES, askPage, exampleLine, formAt, grownMap, landOf, LAST, opening, planOf, playing, replay, welcomePage } from '../hooks/start'
const AB = [{ t: ' ⏵ ABOUT ', k: 'about-film' }] as any

const text = (rows: any[]) => rows.map(r => r.map((x: any) => x.t).join(''))
test('the goals stay where they are as the first screen gives way to a box', async () => {
  for (const [w, h] of [[110, 50], [80, 40], [71, 52], [62, 30], [140, 70]] as const) {
    const first = text(welcomePage(AB, w, h, 0, [{ t: ' LOGIN ' }, { t: ' SIGN UP ' }], null)), then = text(askPage(AB, 'Who', [[]], w, h))
    expect([first.length, then.length]).toEqual([h, h])
    const box = then.map(l => /[╔║╚]/.test(l))
    // the clouds, one empty row, the tagline, one for a message, the buttons, one empty row
    expect([/[\u2801-\u28ff]/.test(first[h - 7]!), first[h - 6]!.trim(), first[h - 2]!.includes('SIGN UP'), first[h - 1]!.trim()]).toEqual([true, '', true, ''])
    first.slice(0, h - 6).forEach((l, i) => { if (!box[i]) expect(then[i]).toBe(l) })
    expect(box.filter(b => !b).length > 10).toBe(true)
  }
})
test('on the first screen the ghosts move on, each at a moment of its own', () => {
  const ghosts = (tick: number) => grownMap(110, 48, tick).flatMap((r, y) => { let x = 0; return r.flatMap((s: any) => [...s.t].flatMap((ch: string) => { const q = x++; return /[ᗣᗧ]/.test(ch) ? [`${y}:${q}`] : [] })) })
  const at0 = ghosts(0), mid = ghosts(1), next = ghosts(WALK_TICKS + 1)
  // as many as the top line says
  expect(String(at0.length)).toBe(exampleLine(AB, 110)[0]!.map((z: any) => z.t).join('').match(/[ᗣᗧ] (\d+)/)![1])
  expect(next.filter(k => at0.includes(k)).length).toBeLessThan(6)
  const early = mid.filter(k => !at0.includes(k)).length
  expect(early > 0 && early < at0.length).toBe(true)
})
// ---- the opening
const L: any = [{ t: ' LOGIN ' }], HUES = new Set(TASKS)
const blocks = (ls: string[]) => ls.join('').match(/[█▀▄◆■]/g)?.length ?? 0
// one moment of it: its blocks, those in an agent's colour, those that are true, and the ghosts by colour
const shot = (t0: number, ms: number) => {
  const rs: any[] = welcomePage(AB, 80, 40, 0, L, null, opening(t0 + ms), t0 + ms), ls = text(rs), map = rs.slice(1, -6).flat()
  const sum = (f: (s: any) => boolean) => map.filter((s: any) => f(s) && /[█▀▄■]/.test(s.t)).reduce((m: number, s: any) => m + s.t.length, 0)
  // (the white ones are still in their flowers)
  const ghosts = map.filter((s: any) => /[ᗣᗧ]/.test(s.t) && s.fg !== '#eef1f2').map((s: any) => s.fg as string)
  return { ms, ls, n: blocks(ls), lit: sum(s => HUES.has(s.fg)), white: sum(s => s.fg === '#f2f2f2'), makers: ghosts.filter(c => !HUES.has(c)).length, agents: ghosts.filter(c => HUES.has(c)) }
}
test('a step keeps its cells whether it is open, worked on or true: only their colour changes', () => {
  for (const [w, h] of [[110, 42], [80, 32], [60, 16]] as const) for (let r = 0; r <= LAST; r++) {
    const [a, b, c] = (['open', 'work', 'done'] as const).map(p => [...formAt(w, h, r, p)].map(([k, z]) => `${k}${/[█▀▄]/.test(z.text) ? '' : z.text}`).sort().join())
    expect([w, r, a === b, a === c]).toEqual([w, r, true, true])
  }
})
for (const [w, h] of [[110, 42], [80, 32], [60, 16], [40, 4]] as const) test(`the ghosts of the first screen work at once, and none gets to a cell before the one ahead is done with it, at ${w} by ${h}`, () => {
  const { rounds, trips } = planOf(w, h, Infinity)
  expect([w, rounds.length, trips[0]!.at[0]]).toEqual([w, LAST + 1, 0])
  rounds.forEach((q, r) => {
    let bad = 0
    for (let k = 0; k < w * h; k++) {
      if (q.hued[k] && q.hued[k]! < q.born[k]!) bad++
      if (q.made[k]! < Infinity && (q.made[k]! <= q.hued[k]! || rounds[r + 1] && rounds[r + 1]!.born[k]! < q.made[k]!)) bad++
      if (rounds[r + 1] && rounds[r + 1]!.from < q.born[k]!) bad++
    }
    expect([w, r, bad]).toEqual([w, r, 0])
  })
  if (h < 16) return
  // agents set out before the goal is made; and most of the time several ghosts are there
  const makers = trips.filter(t => !HUES.has(t.color)), end = (t: { at: number[] }) => t.at[t.at.length - 1]!
  expect(trips.some(a => HUES.has(a.color) && a.at[0]! < end(makers[0]!))).toBe(true)
  const all = Math.max(...trips.map(end)), some = Array.from({ length: Math.floor(all / 500) }, (_, i) => trips.filter(t => t.at[0]! <= i * 500 && end(t) > i * 500).length)
  // (in the smallest pane they are soon done, and wait until what is said could be read)
  const busy = some.filter(n => n > 1).length / some.length
  expect([w, busy > (h > 16 ? 0.7 : 0.4) ? true : busy]).toEqual([w, true])
})
test('the first screen: a ghost sets out at once, agents turn grey into their colour and then white, and it is given new premises meanwhile', () => {
  replay()
  const t0 = Date.now() + 9e7, log: ReturnType<typeof shot>[] = []
  for (let ms = 0; ms < 45_000; ms += 500) log.push(shot(t0, ms))
  expect([log[0]!.n, log[1]!.makers, log.slice(0, 4).some(x => /[⡇⠇]/.test(x.ls.join(''))), log[0]!.ls[0]!.includes('syncing 3')]).toEqual([0, 1, true, true])
  const lit = log.findIndex(x => x.lit > 0), white = log.findIndex(x => x.white > 0)
  expect([lit > 4, white > lit]).toEqual([true, true])
  // the first agent is there while the maker still is; several work together
  expect([log[log.findIndex(x => x.agents.length)]!.makers, Math.max(...log.map(x => x.agents.length)) > 1]).toEqual([1, true])
  // no agent is there twice, and the goal never jumps
  for (let i = 1; i < log.length; i++) expect([i, new Set(log[i]!.agents).size, log[i]!.makers <= 2, Math.abs(log[i]!.n - log[i - 1]!.n) < 60]).toEqual([i, log[i]!.agents.length, true, true])
  replay()
})
test('round after round it has more in it and more of it is true, and it ends on the map it always was', () => {
  replay()
  const t0 = Date.now() + 2e8, log: ReturnType<typeof shot>[] = []
  let ms = 0
  shot(t0, 0)
  for (ms = 900; ms < 300_000 && (ms < 3000 || playing(t0 + ms)); ms += 900) { if (ms % 7200) opening(t0 + ms); else log.push(shot(t0, ms)) }
  expect([ms > 30_000 && ms < 200_000, log.every(x => x.n > 0 || x.ms < 8000)]).toEqual([true, true])
  const has = (r: number) => { const f = [...formAt(110, 42, r, 'done').values()]; return [f.length, f.filter(z => z.color === '#f2f2f2' && /[█▀▄]/.test(z.text)).length] }
  expect(has(LAST).map((n, i) => n > has(0)[i]!)).toEqual([true, true])
  const bare = (ls: string[]) => ls.map(l => l.replace(/[\u2800-\u28ff]/g, ' ')), full = bare(text(welcomePage(AB, 80, 40, 0, L, null)))
  expect([bare(shot(t0, ms).ls), playing(t0 + ms + 9000)]).toEqual([full, false])
  replay()
})
test('a box over the opening keeps what stands, half built or not', () => {
  replay()
  const t0 = Date.now() + 3e8
  let was: string[] = []
  for (let t = 0; t < 14000; t += 500) was = shot(t0, t).ls
  const then = text(askPage(AB, 'Who', [[]], 80, 40)), keep = (ls: string[]) => [...ls.slice(1, 12).join('')].map(c => /[█▀▄◆]/.test(c) ? c : ' ')
  // the same, but for the ghosts, two cells each: they are not behind a box
  const a = keep(then), b = keep(was)
  expect([blocks(then) > 0, a.filter((c, i) => c !== b[i]).length <= 8]).toEqual([true, true])
  replay()
})
for (const [w, h] of [[60, 24], [80, 40], [140, 60], [40, 12]] as const) test(`the opening fits a pane of ${w} by ${h}`, () => {
  replay()
  const t0 = Date.now() + 4e8 + w * 1e6
  for (let t = 0; t < 40000; t += 900) { const p = text(welcomePage(AB, w, h, 0, L, null, opening(t0 + t), t0 + t)); expect([p.length, Math.max(...p.map(l => [...l].length)) <= w]).toEqual([Math.max(h, 9), true]) }
  replay()
})
test('↺ on the first screen plays the opening again from empty clouds', async () => {
  replay()
  const t0 = Date.now() + 7e8, page = (ms: number, again = () => replay()) => welcomePage(AB, 110, 50, 0, L, null, opening(t0 + ms), t0 + ms, again) as any[]
  for (let t = 0; t < 20000; t += 500) page(t)
  const rs = page(20000)
  expect(blocks(text(rs)) > 100).toBe(true)
  await rs.flat().find((x: any) => x.k === 'login-again').on()
  expect(blocks(text(page(20100)))).toBe(0)
  replay()
})
test('the first screen and its boxes start on the top row, and fill the pane', () => {
  for (const [w, h] of [[110, 50], [80, 40], [62, 30]] as const) for (const p of [text(welcomePage(AB, w, h, 0, L, null)), text(askPage(AB, 'Who', [[]], w, h))]) expect([p.length, p[0]!.includes('⢿⡷ 3rdI'), /[\u2801-\u28ff█▀▄]/.test(p[1]!)]).toEqual([h, true, true])
})

test('the middle of the goal says what is happening: six things in turn, round after round, each long enough to be read', () => {
  for (const [w, h] of [[110, 42], [81, 33], [60, 16]] as const) {
    const plan = planOf(w, h, Infinity), at = plan.says, words = at.map(x => x.text.join(' '))
    const all = STAGES.map(x => x.join(' '))
    expect(words.slice(0, 12)).toEqual([...all, ...all])
    expect([at[0]!.at, words[words.length - 1], at.length]).toEqual([0, 'I AM 3rdI', 6 * (LAST + 1)])
    const least = Math.min(...at.slice(1).map((x, i) => x.at - at[i]!.at))
    expect([w, least >= 999 ? true : least]).toEqual([w, true])
    // it keeps up with the ghosts
    expect(at.filter(x => x.text === STAGES[0]).slice(1).map(x => x.at)).toEqual(plan.rounds.slice(1).map(q => q.from))
    // whole, in the same rows whatever is said, and over nothing of the goal
    const y0 = Math.round((landOf(h) - 3) / 2), x0 = Math.round((w - 13) / 2) - 1
    for (const x of at.slice(0, 12)) {
      const rows = text(grownMap(w, h, 0, h, x.at + 1))
      expect([rows.length, x.text.every(l => rows.slice(y0, y0 + 3).some(r => r.includes(l)))]).toEqual([h, true])
    }
    for (let r = 0; r <= LAST; r++) for (const p of ['open', 'work', 'done'] as const) expect([w, r, [...formAt(w, landOf(h), r, p)].filter(([k, z]) => { const x = k % w, y = Math.floor(k / w); return y >= y0 && y < y0 + 3 && x >= x0 && x < x0 + 15 && z.text.trim() }).length]).toEqual([w, r, 0])
  }
})

for (const [w, h] of [[140, 60], [110, 42], [81, 33], [60, 24]] as const) test(`every ghost of the opening leaves from a flower of its own at ${w} by ${h}: a few stand there from the start, the rest grow before their ghosts go`, () => {
  const { flowers, trips, rounds } = planOf(w, h, Infinity), base = landOf(h)
  expect([base, flowers.length]).toEqual([h - GROUND, trips.length])
  flowers.forEach((f, i) => expect([trips[i]!.color, trips[i]!.at[0], trips[i]!.way.slice(0, 3)]).toEqual([f.color, f.goes, [1, 0, -1].map(y => ({ x: f.x, y: base + y }))]))
  const first = flowers.filter(f => f.born === -Infinity)
  expect([w, first.length >= 3 && first.length <= 7, first.every(f => f.goes < 16_000), flowers.filter(f => f.goes < rounds[1]!.from).length === first.length]).toEqual([w, true, true, true])
  // the later ones are buds before their ghosts go, and no two stand in one place at once
  expect([w, Math.min(...flowers.filter(f => f.born > -Infinity).map(f => f.goes - f.born)) > GROWN_MS]).toEqual([w, true])
  expect([w, flowers.flatMap((f, i) => flowers.slice(i + 1).filter(q => q.slot === f.slot && q.born < f.goes + GONE_MS && f.born < q.goes + GONE_MS)).length]).toEqual([w, 0])
})
const PETALS = new Set(TASKS.map(vivid))
test('the flowers are on the first screen: one opens and lets its ghost go at once, buds wait beside it, and a few stay at the end', () => {
  replay()
  const t0 = Date.now() + 9e8, page = (ms: number) => { const rs: any[] = welcomePage(AB, 110, 50, 0, L, null, opening(t0 + ms), t0 + ms), foot = rs.slice(-6 - GROUND, -6).flat(); return new Set(foot.filter((s: any) => s.fg === '#c8ff37' || PETALS.has(s.fg)).map((s: any) => s.fg)) }
  const at0 = page(0)
  expect([at0.has('#c8ff37'), at0.size >= 3]).toEqual([true, true])
  // the buds that stay are up before it ends, and are there too for whoever never saw it
  const feet = (at: number) => grownMap(110, 42, 0, 42, at, Date.now()).slice(-GROUND).map(r => r.map((s: any) => s.fg === '#c8ff37' || PETALS.has(s.fg) ? s.t : ' '.repeat([...s.t].length)).join('')), { end, stay } = planOf(110, 42, Infinity)
  expect([stay.length, stay.every(f => f.born + GROWN_MS < end), feet(end - 1), feet(end + 1)]).toEqual([4, true, feet(Infinity), feet(Infinity)])
  expect(feet(Infinity)[0]!.trim().split(/ +/).length).toBeGreaterThan(3)
  replay()
})
test('the clouds thin out where the flowers stand: each of the lowest rows has fewer dots than the one above it', () => {
  const dots = (r: any[]) => [...r.filter(z => SHADES.includes(z.fg)).map(z => z.t).join('')].reduce((n, c) => { let b = c.codePointAt(0)! - 0x2800, k = 0; for (; b > 0 && b < 256; b >>= 1) k += b & 1; return n + k }, 0)
  for (const [w, h] of [[110, 42], [80, 36], [60, 30]] as const) {
    const rs = grownMap(w, h).slice(-GROUND - 3).map(dots), above = rs.slice(0, 3).reduce((n, k) => n + k, 0) / 3
    expect([w, h, rs[3]! < above * 0.75, rs[4]! < rs[3]! * 0.8, rs[5]! < rs[4]! * 0.7, rs[5]! > 0]).toEqual([w, h, true, true, true, true])
  }
})
