import { test, expect } from 'claude-code/testing'
import { WALK_TICKS } from '../hooks/blocks'
import { askPage, exampleLine, grownMap, welcomePage } from '../hooks/start'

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
  expect(`${at0.length} at work`).toBe(exampleLine(110)[0]!.map((z: any) => z.t).join('').match(/\d+ at work/)![0])
  expect(next.filter(k => at0.includes(k)).length).toBeLessThan(6)
  const early = mid.filter(k => !at0.includes(k)).length
  expect(early > 0 && early < at0.length).toBe(true)
})
