import { test, expect } from 'claude-code/testing'
import { APP0, FIRST_SYNC, NEWEST, PREMIERE, draw, paint, rowH } from '../hooks/app'
import { CLOCK, filmOpen, folded, play, sizeFor, stop } from '../hooks/film'

const wait = (ms: number) => new Promise<void>(r => { (globalThis as any).setTimeout(r, ms) })
const b64 = (b: Uint8Array) => (b as any).toBase64() as string
// a film as the real one is packed (gzip, stored): `secs` seconds of 4 frames, every dot lit, frame n in pen n, one caption
const gz = (d: Uint8Array) => { const out = [31, 139, 8, 0, 0, 0, 0, 0, 0, 255]; for (let i = 0; i < d.length || !i; i += 60000) { const p = d.subarray(i, i + 60000); out.push(i + 60000 >= d.length ? 1 : 0, p.length & 255, p.length >> 8, ~p.length & 255, (~p.length >> 8) & 255, ...p) } return Uint8Array.from([...out, 0, 0, 0, 0, 0, 0, 0, 0]) }
const FPS = 4, PENS = Array.from({ length: 16 }, (_, i) => 15 + i * 16)
const film = (cols: number, rows: number, secs: number) => {
  const n = cols * rows, parts: Uint8Array[] = []
  for (let s = 0; s < secs; s++) { const f = new Uint8Array(n * 2 * FPS); for (let k = 0; k < FPS; k++) { const v = s * FPS + k; if (!k) f.fill(255, 0, n); f.fill(k ? v ^ (v - 1) : v, k * n * 2 + n, k * n * 2 + n * 2) } parts.push(gz(f)) }
  const head = gz(new TextEncoder().encode(JSON.stringify({ cols, rows, fps: FPS, frames: secs * FPS, palette: PENS.map(p => `0000${p.toString(16).padStart(2, '0')}`), captions: [[0, secs * FPS, ['Hello', '{me}']]], labels: [[0, secs * FPS, 1, 10, '{me}', 3]], parts: parts.map(p => p.length) })))
  return b64(Uint8Array.from([...head, ...parts.flatMap(p => [...p])]))
}
const ROWS: Record<string, number> = { 94: 54, 86: 50, 78: 44, 70: 40, 62: 36, 54: 30, 50: 28, 46: 26, 42: 24, 38: 22 }, SIZES = Object.fromEntries(Object.entries(ROWS).map(([c, r]) => [c, film(+c, r, 2)]))
const goal = { key: 'the garden feeds us', number: '1', state: 'fs_h', description: '', nodes: [{ number: '1', key: 'the garden feeds us', color: '#fff', children: [] }], waits: [], proposed: false }
const world = (page = 'home') => {
  const w: any = { a: { ...APP0, page, stage: 4, feedsLoaded: true, free: true, film: true, stateId: 'fs_h', faces: [{ alias: 'me', name: 'Ada', specialty: '', stateId: 'fs_h', shared: [], goals: [goal] }] }, version: 1, read: [], blits: [], ticks: new Set<() => unknown>(), drawn: 0 }
  const $: any = {
    plugin: { root: '/p' },
    state: { get: async () => ({ value: w.a, version: w.version }), set: async (_: any, v: any) => { w.a = v; w.version++; return { isSet: true } } },
    store: { get: async () => undefined, set: async () => ({ isSet: true }) },
    fs: { read: async (p: string) => { w.read.push(p); return { base64: SIZES[/film-tall-(\d+)/.exec(p)![1]!] } } },
    clock: { sleep: wait, every: (_: number, f: () => unknown) => { w.ticks.add(f); return { cancel: () => w.ticks.delete(f) } } },
    process: { run: async () => ({ exitCode: 0, stdout: '{}', stderr: '' }) }, agent: { list: async () => [] },
    ui: { invalidate: () => { w.drawn++ }, blit: async (x: any) => { w.blits.push(x); return {} }, scroll: async () => ({}), toast: () => undefined },
  }
  const page1 = (cols: number, rows: number) => draw($, {} as any, cols, 'ada', 0, rows) as Promise<any[]>
  const see = async (cols: number, rows: number) => { await page1(cols, rows); await wait(5); return page1(cols, rows) }
  const tick = async () => { for (const f of w.ticks) await f() }
  return { w, $, see, tick }
}
const all = (rs: any[]): any[] => rs.flat()
const picture = (rs: any[]) => all(rs).find(x => x.raster)?.raster
const text = (rs: any[]) => rs.map(r => r.map((x: any) => x.t).join('')).join('\n')
const cell0 = (cells: string) => new Uint32Array((Uint8Array as any).fromBase64(cells).buffer)
// a frame by its pen, in the film's own exact colour
const frameOf = (cells: string) => PENS.indexOf(cell0(cells)[1]!)
const press = (rs: any[], k: string) => all(rs).find(x => x.k === k)!.on()

test('it is the widest film its box and window can hold, never resized, in the middle; from Home and from JOIN', async () => {
  for (const [cols, rows, want] of [[62, 48, 54], [80, 50, 70], [90, 60, 86], [110, 70, 94], [200, 70, 94], [110, 48, 70], [110, 36, 50]] as const) for (const from of ['home', 'join']) {
    stop(); const { w, see } = world(from), rs = await see(cols, rows), p = picture(rs)
    expect([cols, from, p.w, p.h - 2]).toEqual([cols, from, want, ROWS[want]!]); for (const f of w.read) expect(f).toBe(`/p/assets/film-tall-${want}.brl`)
    // as much room on its left as on its right, and with height enough less than a step between two widths
    const r = rs.find((r: any[]) => r.some(x => x.raster))!, i = r.findIndex((x: any) => x.raster), wide = (xs: any[]) => xs.reduce((n, x) => n + (x.block ? x.block.w : x.t.length), 0), left = wide(r.slice(0, i)), after = wide(r.slice(i + 1))
    expect(Math.abs(left - after)).toBeLessThanOrEqual(1); 
    // no black behind it: its caption's cells leave the pane's ground as it is
    expect(cell0(p.cells).at(-1)).toBe(0x01000000)
    expect(rs.reduce((n, r) => n + rowH(r), 0)).toBeLessThanOrEqual(rows)
    expect(text(rs)).toMatch(/ PAUSE .*0:00 \/ 0:02/)
    // an empty row between the picture and its controls, and nothing to scrub with
    const at = rs.findIndex((r: any[]) => r.some(x => x.raster))
    expect([rs[at + 1]!.map((x: any) => x.t).join('').replace(/[║ ]/g, ''), rs[at + 2]!.some((x: any) => x.k === 'film-play')]).toEqual(['', true])
    expect(all(rs).filter(x => x.k?.startsWith('film-')).map(x => x.k)).toEqual(['film-play'])
  }
  stop()
})
test('it is painted as a picture of its size, and in words where there are none', async () => {
  stop()
  const { see } = world(), rs = await see(110, 48), p = picture(rs)
  const found = (n: any, type: unknown): any => !n || typeof n !== 'object' ? undefined : Array.isArray(n) ? n.map(x => found(x, type)).find(Boolean) : n.type === type ? n : found(n.props?.children ?? n.children, type)
  const ui = { Box: 'Box', Text: 'Text', Button: 'Button', Input: 'Input', Raster: 'Raster' }, r = found(paint(ui, rs, 110), 'Raster')
  expect([r?.props.columns, r?.props.rows, r?.props.cells === p.cells]).toEqual([70, 42, true])
  expect(JSON.stringify(paint({ ...ui, Raster: undefined }, rs, 110))).toContain('The film plays in a terminal.')
  stop()
})
test('a window too small says so, and reads no film', async () => {
  for (const [cols, rows] of [[41, 48], [58, 28], [62, 22], [110, 20]] as const) { stop(); const { w, see } = world(), rs = await see(cols, rows); expect([picture(rs), w.read.length, text(rs).includes('too small for the film') || text(rs).includes('too small')]).toEqual([undefined, 0, true]) }
})
test('it goes by the clock, over its end into its beginning; PAUSE holds it, RESTART plays from 0:00; another size keeps the second; closed, nothing ticks', async () => {
  stop()
  const { w, $, see, tick } = world(), real = CLOCK.now
  let t = 5000; CLOCK.now = () => t
  try {
    const rs = await see(110, 48); play($, 'pane'); play($, 'pane'); await tick()
    expect([w.ticks.size, filmOpen(), frameOf(w.blits.at(-1).cells), w.blits.at(-1).key, w.blits.at(-1).requestId]).toEqual([1, true, 0, 'film-70', 'pane'])
    t += 1300; await tick(); expect(frameOf(w.blits.at(-1).cells)).toBe(5)
    // the page's own picture is the same one, so what else redraws it shows no old frame
    expect(frameOf(picture(await see(110, 48)).cells)).toBe(5)
    // between two seconds the page is not redrawn; the same frame is not sent twice
    const d = w.drawn, n = w.blits.length; t += 10; await tick(); expect([w.drawn, w.blits.length]).toEqual([d, n])
    await press(rs, 'film-play'); t += 9000; await tick()
    const held = await see(110, 48); expect([frameOf(picture(held).cells), text(held).includes(' PLAY '), text(held).includes('0:01 / 0:02')]).toEqual([5, true, true])
    expect(frameOf(picture(await see(62, 48)).cells)).toBe(5)
    await press(held, 'film-play'); t += 1000; await see(110, 48); await tick(); expect(frameOf(w.blits.at(-1).cells)).toBe(1)          // 2.31 s: past the end
    await press(await see(110, 48), 'film-play'); await press(held, 'film-restart'); const again = await see(110, 48)
    expect([frameOf(picture(again).cells), text(again).includes(' PAUSE '), text(again).includes('0:00 / 0:02')]).toEqual([0, true, true])
    stop(); expect([w.ticks.size, filmOpen()]).toEqual([0, false])
    // opened again, from the beginning
    await see(110, 48); play($, 'pane'); await tick(); expect(frameOf(w.blits.at(-1).cells)).toBe(0)
  } finally { CLOCK.now = real; stop() }
})
test('it is always the vertical film: the widest that fits both ways, unresized, in the middle, keeping its second', async () => {
  for (const [w, want] of [[200, 94], [94, 94], [93, 86], [61, 54], [53, 50], [48, 46], [42, 42], [38, 38]] as const) expect(sizeFor(w, 60)).toEqual([want, ROWS[want]!] as any)
  // few rows: a narrower one, else none
  expect([sizeFor(94, 57), sizeFor(57, 32), sizeFor(57, 26), sizeFor(57, 25), sizeFor(37, 60)]).toEqual([[86, 50], [50, 28], [38, 22], null, null] as any)
  const real = CLOCK.now; let t = 0; CLOCK.now = () => t
  try {
    for (const free of [true, false]) {
      stop(); const { w, $, see, tick } = world(); w.a.free = free
      await see(110, 48); play($, 'pane'); await tick(); t += 1300
      for (const [cols, want] of [[58, 54], [46, 42], [42, 38], [62, 54], [110, 70]] as const) {
        const rs = await see(cols, 48), p = picture(rs)
        expect([free, cols, p?.w, p?.h, p && frameOf(p.cells)]).toEqual([free, cols, want, ROWS[want]! + 2, 5])
        expect(rs.reduce((n, r) => n + rowH(r), 0)).toBeLessThanOrEqual(48)
        expect(text(rs)).toMatch(/ PAUSE .*0:01 \/ 0:02/)
      }
      t = 0
    }
  } finally { CLOCK.now = real; stop() }
})
test('a caption wider than the film folds at a space, and no word moves while it is typed', () => {
  const line = 'and it goes through all of it as you would.', half = line.slice(0, 20).padEnd(line.length)
  expect(folded(['short', line], ['short', line], 38)).toEqual(['short', 'and it goes through all of it as you', 'would.'])
  expect(folded([line], [half], 38).map(x => x.trimEnd())).toEqual(['and it goes through', ''])
  expect(folded([line], [line], 54)).toEqual([line])
})

const said = (r: any, row: number) => { const c = cell0(r.cells), at = (r.h - 2 + row) * r.w; return Array.from({ length: r.w }, (_, i) => String.fromCodePoint(c[(at + i) * 3]!)).join('') }
test("it names the person's own face, in its caption and its label, each in the middle; before an account, ~me", async () => {
  stop(); const real = CLOCK.now; let t = 0; CLOCK.now = () => t
  const o = world(); await o.see(110, 48); play(o.$, 'pane'); await o.tick(); t = 1700; const p = picture(await o.see(110, 48)); CLOCK.now = real
  const two = said(p, 1), label = Array.from({ length: p.w }, (_, i) => String.fromCodePoint(cell0(p.cells)[(p.w + i) * 3]!)).join('')
  expect([two.trim(), two.indexOf('@ada~me'), label.indexOf('@ada~me')]).toEqual(['@ada~me', (70 - 7) >> 1, 9])
  stop()
})
test('the first sync plays it on Home; the goals wait for its end or a press, a failed feed does not', async () => {
  const real = CLOCK.now; let t = 0; CLOCK.now = () => t; NEWEST.set('fs_h', 'x' as never)
  const gm = { feed: 'mail', title: 'Mail', status: 'running', mode: 'some', phase: 1, pct: 0.4, bears: 'Found 2 plans.' }
  const start = (over: any = {}) => { stop(); FIRST_SYNC.on = true; PREMIERE.on = PREMIERE.over = false; const o = world('home'); Object.assign(o.w.a, { film: false, faces: [{ ...o.w.a.faces[0], goals: [] }], feeds: [{ ...gm, ...over }] }); return o }
  const idle = (o: any) => { FIRST_SYNC.on = false; o.w.a = { ...o.w.a, feeds: [{ ...gm, status: 'done' }], faces: [{ ...o.w.a.faces[0], goals: [{ ...goal, proposed: true }] }] } }
  try {
    for (const [cols, rows] of [[110, 48], [62, 48], [42, 48]] as const) {
      const o = start(), rs = await o.see(cols, rows)
      expect([cols, !!picture(rs), text(rs).includes('Found so far: 2 plans'), text(rs).includes('SKIP'), rs.reduce((n, r) => n + rowH(r), 0) <= rows]).toEqual([cols, true, true, true, true])
    }
    // the goals are there: said under it, and it goes on
    const o = start(); await o.see(110, 48); play(o.$, 'pane'); await o.tick(); t += 1000; idle(o)
    const ready = await o.see(110, 48); expect([!!picture(ready), text(ready).includes('Your goals are ready.'), text(ready).includes('SKIP'), text(ready).includes('CREATE GOAL')]).toEqual([true, true, false, false])
    await press(ready, 'film-goals'); const now = await o.see(110, 48); expect([!!picture(now), text(now).includes('CREATE GOAL')]).toEqual([false, true])
    // untouched, they come when it has been seen to its end
    const p = start(); await p.see(110, 48); play(p.$, 'pane'); await p.tick(); idle(p); t += 1900; expect(!!picture(await p.see(110, 48))).toBe(true)
    t += 200; const end = await p.see(110, 48); expect([!!picture(end), text(end).includes('CREATE GOAL')]).toEqual([false, true])
    // skipped, the clouds; and it does not come back
    const q = start(), rs = await q.see(110, 48); await press(rs, 'film-skip'); expect(picture(await q.see(110, 48))).toBe(undefined)
    const f = start(); await f.see(110, 48); f.w.a = { ...f.w.a, feeds: [{ ...gm, status: 'error', note: 'no permission' }] }; expect(picture(await f.see(110, 48))).toBe(undefined)
    // no room for it: as before
    const n = start(), small = await n.see(110, 26); expect([picture(small), text(small).includes('Found so far: 2 plans')]).toEqual([undefined, true])
  } finally { CLOCK.now = real; FIRST_SYNC.on = false; PREMIERE.on = PREMIERE.over = false; stop() }
})
