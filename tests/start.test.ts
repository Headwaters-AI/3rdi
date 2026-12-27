import { test, expect } from 'claude-code/testing'
import { askPage, welcomePage } from '../hooks/start'

const text = (rows: any[]) => rows.map(r => r.map((x: any) => x.t).join(''))
test('the goals stay where they are as the first screen gives way to a box', async () => {
  for (const [w, h] of [[110, 50], [80, 40], [71, 52], [62, 30], [140, 70]] as const) {
    const first = text(welcomePage(w, h, 0, [{ t: ' LOGIN ' }], [{ t: ' SIGN UP ' }], null)), then = text(askPage('Who', [[]], w, h))
    expect([first.length, then.length]).toEqual([h, h])
    const box = then.map(l => /[╔║╚]/.test(l))
    first.slice(0, h - 8).forEach((l, i) => { if (!box[i]) expect(then[i]).toBe(l) })
    expect(box.filter(b => !b).length > 10).toBe(true)
  }
})
