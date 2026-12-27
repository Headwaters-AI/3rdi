import { test, expect } from 'claude-code/testing'
import { WALK_TICKS } from '../hooks/blocks'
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
  const at0 = ghosts(0), mid = ghosts(4), next = ghosts(WALK_TICKS + 1)
  // as many as the top line says
  expect(String(at0.length)).toBe(exampleLine(110)[1]!.map((z: any) => z.t).join('').match(/[ᗣᗧ] (\d+)/)![1])
  expect(next.filter(k => at0.includes(k)).length).toBeLessThan(6)
  const early = mid.filter(k => !at0.includes(k)).length
  expect(early > 0 && early < at0.length).toBe(true)
})
test('the first screen opens on empty clouds and rain; ghosts then build the goals, the middle one first; the box after it keeps what stands', () => {
  replay()
  const t0 = Date.now() + 9e7, L: any = [{ t: ' LOGIN ' }], blocks = (ls: string[]) => ls.join('').match(/[█▀▄◆]/g)?.length ?? 0
  const see = (from: number, to: number) => { let p: string[] = []; for (let t = from; t <= to; t += 87) p = text(welcomePage(110, 50, 0, L, L, null, opening(t0 + t), t0 + t)); return p }
  const empty = see(0, 1500)
  expect([blocks(empty), empty.some(l => l.includes('Elm Street')), /[⡇⠇]/.test(empty.join('')), empty[1]!.includes('syncing 3'), /[ᗣᗧ]/.test(empty.join('')), playing(t0 + 1500)]).toEqual([0, false, true, true, false, true])
  const out = see(1500, 3400)
  expect([blocks(out), out.slice(2).filter(l => /[ᗣᗧ]/.test(l)).length > 0, /[ᗣᗧ] 1/.test(out[1]!)]).toEqual([0, true, true])
  const one = see(3400, 7000)
  expect([one.some(l => l.includes('Elm Street')), one.some(l => l.includes('The river'))]).toEqual([true, false])
  const box = text(askPage('Who', [[]], 110, 50))
  expect(box.some(l => l.includes('The river'))).toBe(false)
  const all = see(7000, 32000)
  expect([all.some(l => l.includes('The river')), all[1]!.includes('sync in 4m'), playing(t0 + 32000)]).toEqual([true, true, false])
  // from here on it is the map it always was
  const bare = (ls: string[]) => ls.map(l => l.replace(/[\u2800-\u28ff]/g, ' ')), full = bare(text(welcomePage(110, 50, 0, L, L, null)))
  expect(bare(all)).toEqual(full)
  for (const [w, h] of [[60, 24], [80, 40], [140, 60]] as const) { replay(); for (let t = 0; t < 20000; t += 700) { const p = text(welcomePage(w, h, 0, L, L, null, opening(t0 + 1e6 + t), t0 + 1e6 + t)); expect([p.length, Math.max(...p.map(l => [...l].length)) <= w]).toEqual([h, true]) } }
  replay()
})
