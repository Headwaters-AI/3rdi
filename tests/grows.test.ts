import { test, expect } from 'claude-code/testing'
import { APP0, FIRST_SYNC, NEWEST, PREMIERE, draw, rowH } from '../hooks/app'
import { CLOCK } from '../hooks/film'
import { grow, isGrowing, regrow, rest } from '../hooks/grows'
import { cloud } from '../hooks/sky'

const goal = { key: 'the garden feeds us', number: '1', state: 'fs_h', description: '', nodes: [{ number: '1', key: 'the garden feeds us', color: '#fff', children: [] }], waits: [], proposed: true }
const gm = { feed: 'mail', title: 'Mail', status: 'running', mode: 'some', phase: 1, pct: 0.4, bears: 'Found 2 plans.' }
const all = (rs: any[]): any[] => rs.flat()
const pics = (rs: any[]) => all(rs).filter(x => x.raster && x.raster.key !== 'grows-bar').map(x => x.raster)
const cellsOf = (r: any) => new Uint32Array((Uint8Array as any).fromBase64(r.cells).buffer)
const read = (r: any): string[] => { const c = cellsOf(r); return Array.from({ length: r.h }, (_, y) => Array.from({ length: r.w }, (_, x) => String.fromCodePoint(c[(y * r.w + x) * 3]!)).join('')) }
const text = (rs: any[]) => rs.map(r => r.map((x: any) => x.raster ? read(x.raster).join('\n') : x.t).join('')).join('\n')
const tall = (rs: any[]) => rs.reduce((n, r) => n + rowH(r), 0)
let t = 0
/** a first sync that has just begun, and what can be done with it */
const begin = () => {
  t = 0; regrow(); NEWEST.set('fs_h', 'x' as never); FIRST_SYNC.on = true; PREMIERE.on = PREMIERE.over = false
  const w: any = { a: { ...APP0, page: 'home', stage: 4, feedsLoaded: true, free: true, stateId: 'fs_h', feeds: [gm], faces: [{ alias: 'me', name: 'Ada', specialty: '', stateId: 'fs_h', shared: [], goals: [] }] }, version: 1, blits: [], drawn: 0, ticks: new Set<() => unknown>() }
  const $: any = {
    plugin: { root: '/p' }, store: { get: async () => undefined, set: async () => ({ isSet: true }) },
    state: { get: async () => ({ value: w.a, version: w.version }), set: async (_: any, v: any) => { w.a = v; w.version++; return { isSet: true } } },
    clock: { sleep: async () => undefined, every: (_: number, f: () => unknown) => { w.ticks.add(f); return { cancel: () => w.ticks.delete(f) } } },
    process: { run: async () => ({ exitCode: 0, stdout: '{}', stderr: '' }) }, agent: { list: async () => [] },
    ui: { invalidate: () => { w.drawn++ }, blit: async (x: any) => { w.blits.push(x); return {} }, scroll: async () => ({}), toast: () => undefined },
  }
  return { w, $, at: (s: number) => { t = s * 1000 }, see: (cols = 94, rows = 50) => draw($, {} as any, cols, 'ada', 0, rows) as Promise<any[]>, tick: async () => { for (const f of w.ticks) await f() },
    end: (goals: any[], feed: object = { status: 'done' }) => { FIRST_SYNC.on = false; w.a = { ...w.a, feeds: [{ ...gm, ...feed }], faces: [{ ...w.a.faces[0], goals }] } } }
}
const withClock = async (f: () => Promise<void>) => { const real = CLOCK.now; CLOCK.now = () => t; try { await f() } finally { CLOCK.now = real; FIRST_SYNC.on = false; PREMIERE.on = PREMIERE.over = false; regrow() } }

test('while the first feed is read it fills the pane under the feed line, down to the last row, at any size', () => withClock(async () => {
  for (const [cols, rows] of [[94, 50], [54, 44], [130, 40], [42, 60], [80, 24]] as const) {
    const o = begin(); await o.see(cols, rows); o.at(18.5)
    const rs = await o.see(cols, rows), [p, more] = pics(rs), top = rs.findIndex((r: any[]) => r.some(x => x.raster?.key === 'grows'))
    expect([cols, rows, p.w, more, tall(rs), rs.length - 1]).toEqual([cols, rows, cols, undefined, rows, top])
    // the one feed being read is named over it, once; nothing to pause, no time, and nothing else said
    const over = text(rs.slice(0, top)); expect([over.split('MAIL').length - 1, over.includes('syncing feed'), read(p).join('').includes('I am mapping your information')]).toEqual([1, true, true])
    // it is said from the ground: under the sky, with ground over it, under it and beside it
    const ls = read(p), y = ls.findIndex(l => l.includes('I am mapping')); expect([y > ls.length / 2, y < ls.length - 1, ls.slice(y - 3).every((l, i) => i === 3 || l.replace(/[^⠁-⣿]/g, '').length > cols / 4)]).toEqual([true, true, true])
    for (const no of ['PAUSE', 'SKIP', '0:18', 'So far I found', 'explainer', 'GMAIL']) expect(text(rs)).not.toContain(no)
  }
}))
test('it says each thing in its time, and goes round until the sync is done', () => withClock(async () => {
  const o = begin(); await o.see()
  for (const [s, words] of [[4.5, 'I AM 3rdI'], [9.5, 'I help you see inside the black box of AI.'], [24.5, 'I am learning your goals, taste, and judgment'], [30.5, 'I am understanding you'], [36.5, 'Setting up specialized intelligence for you'], [44.5, 'I am continuing to map your information'], [68.5, 'I am continuing to map your information']] as const) { o.at(s); expect([s, text(await o.see()).includes(words)]).toEqual([s, true]) }
}))
test('the moment the sync is done it turns into the clouds, cell by cell, and the goals are there: no button, no wait', () => withClock(async () => {
  for (const done of [3, 20, 50]) {
    const o = begin(); await o.see(); o.at(done); const before = read(pics(await o.see())[0]); o.end([goal]); await o.see()
    // how many of its cells are the sky's: none at first, then more and more, in a picture as large as before
    const sky = (ls: string[]) => ls.reduce((n, l, y) => n + [...l].filter((ch, x) => ch === cloud(x, y + 1).ch).length, 0) / (ls.length * 94)
    const seen = [sky(before)]
    for (const s of [0.4, 0.8, 1.1]) { o.at(done + s); const rs = await o.see(); expect([done, s, pics(rs).length, tall(rs), text(rs).includes('CREATE GOAL')]).toEqual([done, s, 1, 50, false]); seen.push(sky(read(pics(rs)[0]))) }
    expect([seen, seen.at(-1)! > 0.85]).toEqual([[...seen].sort((x, y) => x - y), true])
    o.at(done + 1.25); const rs = await o.see()
    expect([done, pics(rs).length, text(rs).includes('CREATE GOAL'), all(rs).some(x => x.k === 'grows-ready')]).toEqual([done, 0, true, false])
  }
  // the page is asked for again by itself once it is gone
  const o = begin(); await o.see(); grow(o.$, 'pane'); o.at(20); o.end([goal]); await o.see(); o.at(21.25); const n = o.w.drawn; await o.tick(); expect(o.w.drawn).toBe(n + 1); rest()
}))
test('more to read as it turns, and it goes on as it was', () => withClock(async () => {
  const o = begin(); await o.see(); o.at(20); const was = o.w.a; o.end([goal]); await o.see(); o.at(20.5); FIRST_SYNC.on = true; o.w.a = was; o.at(31)
  await o.see(); const rs = await o.see(); expect([pics(rs).length, text(rs).includes('I am understanding you'), PREMIERE.over]).toEqual([1, true, false])
}))
test('a feed that fails gives the page back at once; one that finds nothing, as soon as it is done', () => withClock(async () => {
  const o = begin(); await o.see(); o.at(12); o.end([], { status: 'error', note: 'no permission' }); expect(pics(await o.see()).length).toBe(0)
  const q = begin(); await q.see(); q.at(20); q.end([]); expect(pics(await q.see()).length).toBe(1)
  q.at(21.25); const rs = await q.see(); expect([pics(rs).length, text(rs).includes('one thing you want to be true')]).toEqual([0, true])
}))
test('it is repainted in place, once a frame, and the page only once a second; off the page nothing ticks, and it goes on by the clock', () => withClock(async () => {
  const o = begin(), [p] = pics(await o.see()); grow(o.$, 'pane'); await o.tick(); await o.tick()
  expect([o.w.blits.length, o.w.blits[1].key, o.w.blits[1].columns, o.w.blits[1].rows, o.w.drawn]).toEqual([2, 'grows', p.w, p.h, 1])
  o.at(0.1); await o.tick(); expect([o.w.blits.length, o.w.drawn]).toEqual([4, 1])
  o.at(1.1); await o.tick(); expect([o.w.blits.length, o.w.drawn]).toEqual([6, 2])
  rest(); expect([isGrowing(), o.w.ticks.size]).toEqual([false, 0])
  o.at(18.5); expect(text(await o.see())).toContain('I am mapping your information')
}))
test('a frame is made well within its time, in a large window too', () => withClock(async () => {
  for (const s of [12.5, 14, 37]) {
    const o = begin(); await o.see(130, 50); o.at(s); const from = performance.now(); for (let i = 0; i < 8; i++) { o.at(s + i / 12); await o.see(130, 50) }
    expect((performance.now() - from) / 8).toBeLessThan(80)
  }
}))
test('the black box pokes up from the last row, black, and is the white ground once the light has filled it', () => withClock(async () => {
  for (const [cols, rows] of [[94, 50], [54, 44], [150, 36]] as const) {
    const o = begin(); await o.see(cols, rows)
    const at = async (s: number) => { o.at(s); const p = pics(await o.see(cols, rows))[0], c = cellsOf(p), last = (p.h - 1) * p.w; return { black: Array.from({ length: p.w }, (_, x) => c[(last + x) * 3 + 2]!).filter(g => g < 0x151d21).length / p.w, full: read(p).at(-1)!.replace(/[^\u2801-\u28ff]/g, '').length / p.w, sky: Array.from({ length: p.w }, (_, x) => c[(5 * p.w + x) * 3 + 2]!).every(g => g === 0x01000000) } }
    const box = await at(9.5), ground = await at(17)
    expect([cols, box.black > 0.5, box.sky, ground.black, ground.full > 0.95]).toEqual([cols, true, true, 0, true])
  }
}))

const line = (rs: any[]) => rs[rs.findIndex((r: any[]) => r.some(x => x.raster?.key === 'grows')) - 2]
const lum = (n: number) => (n >> 16) + (n >> 8 & 255) + (n & 255)
const barOf = (r: any[]) => { const c = cellsOf(r.find(x => x.raster).raster); return Array.from({ length: c.length / 3 }, (_, i) => ({ ch: c[i * 3]!, fg: c[i * 3 + 1]! })).filter(x => x.ch !== 32) }
// at rest, before the rain, what is done is one grey
const filled = (r: any[]) => barOf(r).filter(x => x.ch === 0x28ff && x.fg === 0x82888a).length
test('it is there from the press on CONNECT, before the face, its feeds or its goals are read', () => withClock(async () => {
  const o = begin(); FIRST_SYNC.title = 'Gmail'
  for (const early of [{ faces: [], feeds: [], feedsLoaded: false, stateId: null, busy: 'Connecting…' }, { feeds: [], feedsLoaded: false }, { feeds: [{ ...gm, title: 'Gmail', status: 'connected', phase: 0, pct: 0 }] }]) {
    o.w.a = { ...o.w.a, ...early }; const rs = await o.see(), t = text([line(rs)])
    expect([pics(rs).length, t.includes(' GMAIL '), t.includes('syncing feed'), text(rs).includes('Loading'), tall(rs)]).toEqual([1, true, true, false, 50])
  }
}))
test('its line says only syncing feed, its bar never goes back, and is whole and complete once the sync is; the feed is pressed only once it is gone', () => withClock(async () => {
  const o = begin(), seen: number[] = [], step = async (f: object, a: object = {}) => { o.w.a = { ...o.w.a, ...a, feeds: [{ ...gm, ...f }] }; const l = line(await o.see()); expect([text([l]).includes('syncing feed'), /goals|min|syncing 1/.test(text([l])), l.some((x: any) => x.k)]).toEqual([true, false, false]); seen.push(filled(l)) }
  await step({ phase: 0, pct: 0 }); await step({ phase: 1, pct: 0.5 }); await step({ phase: 2, pct: 1 }); await step({ phase: 0, pct: 0 })
  await step({ status: 'done', phase: 3, pct: 1 }, { mapping: true }); await step({ status: 'done', phase: 3, pct: 1 }, { mapping: true, mapFor: { face: 'me', sid: 'fs_h', since: Date.now() - 100_000, feeds: [] } })
  expect(seen).toEqual([...seen].sort((x, y) => x - y)); expect(seen.at(-1)!).toBeLessThan(48); expect(seen.at(-1)!).toBeGreaterThan(seen[1]!)
  o.w.a = { ...o.w.a, mapping: false, mapFor: null }; o.at(20); o.end([goal]); const over = line(await o.see()); expect([text([over]).includes('complete'), text([over]).includes('syncing'), barOf(over).every(x => x.ch === 0x28ff && x.fg === barOf(over)[0]!.fg)]).toEqual([true, false, true])
  o.at(21); const l = line(await o.see()); expect([text([l]).includes('complete'), filled(l), l.some((x: any) => x.k)]).toEqual([true, 48, false])
  o.at(21.25); expect(all(await o.see()).some(x => x.k === 'home-feed-mail')).toBe(true)
}))

test('its bar is dots: all of it breathes while it rains, and its edge is never still, whole on the left and never on the right', () => withClock(async () => {
  const o = begin(), done = new Set<number>(), left = new Set<number>(), edge = new Set<number>(), after = [new Set<number>(), new Set<number>()], inks = new Set<number>(); await o.see()
  for (let i = 0; i < 24; i++) {
    o.at(18.5 + i / 12); const b = barOf(line(await o.see())), at = b.findIndex(x => x.ch !== 0x28ff)
    expect([b.length, b.slice(at + 1).every(x => [1, 2, 4, 8, 16, 32, 64, 128].includes(x.ch - 0x2800)), (b[at]!.ch & 0x47) === 0x47, lum(b[0]!.fg) > lum(b.at(-1)!.fg)]).toEqual([48, true, true, true])
    expect(lum(b[at]!.fg) <= lum(b[0]!.fg) && lum(b[at]!.fg) >= lum(b.at(-1)!.fg)).toBe(true)
    done.add(b[0]!.fg); left.add(b.at(-1)!.fg); edge.add(b[at]!.ch); after[0]!.add(b[at + 1]!.ch); after[1]!.add(b.at(-1)!.ch); inks.add(b[at]!.fg)
  }
  expect(after.every(x => x.size > 3)).toBe(true)      // the dots still to come move, the last part's too
  expect([done.size > 8, left.size > 8, edge.size > 4, inks.size > 8]).toEqual([true, true, true, true])
}))
