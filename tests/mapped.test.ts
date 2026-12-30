import { test, expect } from 'claude-code/testing'
import { APP0, AT_BOTTOM, draw, goalsOf, launch, rowH, withTaken } from '../hooks/app'
import { CLOCK } from '../hooks/film'
import { clearGarden } from '../hooks/flowers'
import { AT, END } from '../hooks/goals/scene'
import { grow, NONE, rest, SCENES } from '../hooks/grows'
import { isMapped, sheet, unmap } from '../hooks/mapped'

const KEY = 'the garden feeds us', TWO = 'the shop opens in spring', SID = 'fs_h'
const P = (key: string, o: object = {}) => ({ type: 'premise', key, value: null, status: 'proposed', role: 'goal', ...o })
const ITEMS: any[] = [P(KEY), P('the beds are dug', { role: undefined, parent: KEY }), P('the seeds are bought', { role: undefined, parent: KEY }), P(TWO)]
let t = 0
const goals = (...taken: string[]) => goalsOf(SID, withTaken(new Set(taken), ITEMS))
const page = (gs: any[]) => ({ ...APP0, page: 'home', stage: 4, feedsLoaded: true, free: true, stateId: SID, feeds: [{ feed: 'mail', title: 'Mail', status: 'done', mode: 'some' }], faces: [{ alias: 'me', name: 'Ada', specialty: '', stateId: SID, shared: [], goals: gs }] })
const see = async (gs: any[], cols = 94, rows = 50): Promise<any[]> => {
  const a = page(gs), $: any = { state: { get: async () => ({ value: a, version: 1 }), set: async () => ({ isSet: true }) }, store: { get: async () => undefined }, ui: { invalidate: () => undefined } }
  return await draw($, {} as any, cols, 'ada', 0, rows, T0 + t) as any[]
}
const T0 = Date.now() + 7e9
const pic = (rs: any[]) => rs.flat().find(x => x.raster?.key === 'goals')?.raster
const cellsOf = (r: any) => new Uint32Array((Uint8Array as any).fromBase64(r.cells).buffer)
const read = (r: any) => { const c = cellsOf(r); return Array.from({ length: r.h }, (_, y) => Array.from({ length: r.w }, (_, x) => String.fromCodePoint(c[(y * r.w + x) * 3]!)).join('')) }
const tall = (rs: any[]) => rs.reduce((n, r) => n + rowH(r), 0)
/** the first goals wait, and the first is accepted */
const press = async (cols = 94, rows = 50) => { t = 0; unmap(); clearGarden(); AT_BOTTOM.id = null; const was = await see(goals(), cols, rows); launch(`spawn-${SID}-${KEY}`, SID, KEY, true, T0); return was }
const withClock = async (f: () => Promise<void>) => { const real = CLOCK.now; CLOCK.now = () => t; try { await f() } finally { CLOCK.now = real; unmap(); clearGarden(); rest() } }
const alike = (a: ArrayLike<number>, b: ArrayLike<number>) => { let n = 0; for (let i = 0; i < a.length; i += 3) if (a[i] === b[i] || a[i]! <= 32 && b[i]! <= 32) n++; return n / (a.length / 3) }

test('the first goal accepted: it takes all of the page under the top line, starts as that page and ends as the next one', () => withClock(async () => {
  for (const [cols, rows] of [[94, 50], [54, 44], [130, 40]] as const) {
    const was = await press(cols, rows), first = await see(goals(KEY), cols, rows), p = pic(first), top = first.findIndex(r => r.some((x: any) => x.raster))
    expect([cols, p.w, tall(first), first.length - 1, first.flat().some((x: any) => x.k?.startsWith('hm-') || x.k?.startsWith('spawn-'))]).toEqual([cols, cols, rows, top, false])
    expect(alike(cellsOf(p), sheet(was.slice(top), p.w, p.h, '#ffffff'))).toBeGreaterThan(0.999)
    t = (END - 0.02) * 1000; const last = cellsOf(pic(await see(goals(KEY), cols, rows)))
    t = END * 1000; const after = await see(goals(KEY), cols, rows)
    expect([cols, pic(after), JSON.stringify(after).includes(`"spawn-${SID}-${TWO}"`)]).toEqual([cols, undefined, true])
    expect(alike(last, sheet(after.slice(top), p.w, p.h, '#ffffff'))).toBeGreaterThan(0.93)
  }
}))
test('it says its four lines in their time, with the goal by its own name', () => withClock(async () => {
  await press()
  for (const [s, words] of [[5, 'We map your vision into goals, sub-goals, and actionable tasks.'], [9, 'the garden'], [11.5, 'We go as granular as you want.'], [15.5, 'Yellow means I need your input.'], [15.5, 'Is this right?'], [24, "When you're ready, I deploy specialized"], [38.5, 'the garden']] as const) {
    t = s * 1000; expect([s, read(pic(await see(goals(KEY)))).join('\n').includes(words)]).toEqual([s, true])
  }
}))
test('the map it ends on stands where the page has it', () => withClock(async () => {
  await press(); t = AT.home * 1000; const p = pic(await see(goals(KEY))), ls = read(p); t = END * 1000; const rs = await see(goals(KEY)), top = rs.length - p.h
  const at = (xs: string[]) => { const y = xs.findIndex(l => l.includes('the garden')); return [y, xs[y]!.indexOf('the garden')] }
  expect(at(ls)).toEqual(at(rs.slice(top).map(r => r.filter((x: any) => !x.reveals).map((x: any) => x.t).join(''))))
}))
test('only the first: with a goal on the map the ghost goes as ever, and one refused gives the page back', () => withClock(async () => {
  t = 0; unmap(); clearGarden(); await see(goals(KEY)); launch(`spawn-${SID}-${TWO}`, SID, TWO, true, T0); expect([isMapped(SID), pic(await see(goals(KEY, TWO)))]).toEqual([null, undefined])
  await press(); expect([isMapped(SID), isMapped('fs_other')]).toEqual([KEY, null]); unmap(); expect(pic(await see(goals()))).toBe(undefined)
}))
test('it goes on while they look at another page, and is repainted in place', () => withClock(async () => {
  await press(); const p = pic(await see(goals(KEY))), ticks = new Set<any>(), blits: any[] = []; let drawn = 0
  const $: any = { clock: { every: (_: number, f: any) => { ticks.add(f); return { cancel: () => ticks.delete(f) } } }, ui: { invalidate: () => { drawn++ }, blit: async (x: any) => { blits.push(x) } } }
  const tick = async () => { for (const f of ticks) await f() }
  grow($, 'pane', 'goals'); t = 5000; await tick(); await tick()
  expect([blits.length, blits[0].key, blits[0].columns, blits[0].rows, drawn]).toEqual([1, 'goals', p.w, p.h, 1])
  rest(); expect(ticks.size).toBe(0); t = 21_800; expect(read(pic(await see(goals(KEY)))).join('')).toContain('CFO')
  grow($, 'pane', 'goals'); t = END * 1000; const n = blits.length; await tick(); expect([blits.length, drawn > 1]).toEqual([n, true])
}))
test('a frame is made well within its time, in a large window too', () => withClock(async () => {
  await press(130, 50); await see(goals(KEY), 130, 50)
  const scene = SCENES.get('goals')!
  for (const s of [9, 14, 21, 28.2, 33]) { scene.parts(s); const from = performance.now(); for (let i = 1; i < 6; i++) scene.parts(s + i / 12); expect((performance.now() - from) / 5).toBeLessThan(80) }
}))
test('the page as cells: what is beside it keeps the ground of the pane', () => {
  const c = sheet([[{ t: 'ab', fg: '#fff', bg: '#010203' }, { t: '', reveals: [] }, { t: 'c' }]], 4, 1, '#0a0b0c')
  expect([...c]).toEqual([97, 0xffffff, 0x010203, 98, 0xffffff, 0x010203, 99, 0x0a0b0c, NONE, 32, 0, NONE])
})
