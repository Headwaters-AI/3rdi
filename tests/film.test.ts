import { test, expect } from 'claude-code/testing'
import { APP0, draw, paint, rowH } from '../hooks/app'
import { CLOCK, drawnAt, filmOpen, play, sizeFor, stop } from '../hooks/film'

const wait = (ms: number) => new Promise<void>(r => { (globalThis as any).setTimeout(r, ms) })
const b64 = (b: Uint8Array) => (b as any).toBase64() as string
// a film as the real one is packed (gzip, stored): `secs` seconds of 4 frames, every dot lit, frame n in pen n, one caption
const gz = (d: Uint8Array) => { const out = [31, 139, 8, 0, 0, 0, 0, 0, 0, 255]; for (let i = 0; i < d.length || !i; i += 60000) { const p = d.subarray(i, i + 60000); out.push(i + 60000 >= d.length ? 1 : 0, p.length & 255, p.length >> 8, ~p.length & 255, (~p.length >> 8) & 255, ...p) } return Uint8Array.from([...out, 0, 0, 0, 0, 0, 0, 0, 0]) }
const FPS = 4, PENS = Array.from({ length: 16 }, (_, i) => 15 + i * 16)
const film = (cols: number, rows: number, secs: number) => {
  const n = cols * rows, parts: Uint8Array[] = []
  for (let s = 0; s < secs; s++) { const f = new Uint8Array(n * 2 * FPS); for (let k = 0; k < FPS; k++) { const v = s * FPS + k; if (!k) f.fill(255, 0, n); f.fill(k ? v ^ (v - 1) : v, k * n * 2 + n, k * n * 2 + n * 2) } parts.push(gz(f)) }
  const head = gz(new TextEncoder().encode(JSON.stringify({ cols, rows, fps: FPS, frames: secs * FPS, palette: PENS.map(p => `0000${p.toString(16).padStart(2, '0')}`), captions: [[0, secs * FPS, ['Hello', 'there']]], labels: [], parts: parts.map(p => p.length) })))
  return b64(Uint8Array.from([...head, ...parts.flatMap(p => [...p])]))
}
const SIZES: Record<string, string> = { 104: film(104, 30, 2), 76: film(76, 22, 2), 56: film(56, 16, 2) }
const goal = { key: 'the garden feeds us', number: '1', state: 'fs_h', description: '', nodes: [{ number: '1', key: 'the garden feeds us', color: '#fff', children: [] }], waits: [], proposed: false }
const world = (page = 'home') => {
  const w: any = { a: { ...APP0, page, stage: 4, feedsLoaded: true, free: true, film: true, stateId: 'fs_h', faces: [{ alias: 'me', name: 'Ada', specialty: '', stateId: 'fs_h', shared: [], goals: [goal] }] }, version: 1, read: [], blits: [], ticks: new Set<() => unknown>(), drawn: 0 }
  const $: any = {
    plugin: { root: '/p' },
    state: { get: async () => ({ value: w.a, version: w.version }), set: async (_: any, v: any) => { w.a = v; w.version++; return { isSet: true } } },
    store: { get: async () => undefined, set: async () => ({ isSet: true }) },
    fs: { read: async (p: string) => { w.read.push(p); return { base64: SIZES[/film-(\d+)/.exec(p)![1]!] } } },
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
// a frame by its pen: blue, over the pane's ground
const frameOf = (cells: string) => { const c = cell0(cells)[1]!; return PENS.findIndex(p => { const a = p / 255, g = [0x1c, 0x26, 0x2a]; return [0, 0, 255].every((v, i) => Math.abs((c >> (16 - i * 8) & 255) - (v * a + g[i]! * (1 - a))) <= 1) }) }
const press = (rs: any[], k: string) => all(rs).find(x => x.k === k)!.on()

test('it is as wide as its box, and its height follows; only a low window makes it narrower; from Home and from JOIN', async () => {
  for (const [cols, rows, want, from104] of [[62, 48, 58, 76], [80, 48, 76, 76], [90, 48, 86, 104], [110, 48, 106, 104], [200, 60, 106, 104], [110, 30, 76, 76]] as const) for (const from of ['home', 'join']) {
    stop(); const { w, see } = world(from), rs = await see(cols, rows), p = picture(rs)
    const [fw, fh] = [p.w, p.h - 2]
    if (rows === 30) { expect(fw).toBeLessThan(106); expect(sizeFor(fw + 1, rows - 4)![0]).toBe(fw) }
    else { expect([cols, from, fw]).toEqual([cols, from, want]); for (const f of w.read) expect(f).toBe(`/p/assets/film-${from104}.brl`)
      // snug: the picture is its row, from one side of the box to the other
      const r = rs.find((r: any[]) => r.some(x => x.raster))!, i = r.findIndex((x: any) => x.raster), wide = (xs: any[]) => xs.reduce((n, x) => n + (x.block ? x.block.w : x.t.length), 0)
      expect([wide(r.slice(i + 1)), wide(r.slice(0, i)) <= 2]).toEqual([1, true]) }
    expect(Math.abs(fw * 30 / 104 - fh)).toBeLessThanOrEqual(0.5)
    // no black behind it: its caption's cells leave the pane's ground as it is
    expect(cell0(p.cells).at(-1)).toBe(0x01000000)
    expect(rs.reduce((n, r) => n + rowH(r), 0)).toBeLessThanOrEqual(rows)
    expect(text(rs)).toMatch(/ PAUSE   RESTART .*0:00 \/ 0:02/)
    // an empty row between the picture and its controls, and nothing to scrub with
    const at = rs.findIndex((r: any[]) => r.some(x => x.raster))
    expect([rs[at + 1]!.map((x: any) => x.t).join('').replace(/[║ ]/g, ''), rs[at + 2]!.some((x: any) => x.k === 'film-play')]).toEqual(['', true])
    expect(all(rs).filter(x => x.k?.startsWith('film-')).map(x => x.k)).toEqual(['film-play', 'film-restart'])
  }
  stop()
})
test('drawn at another size, what is lit stays lit, what is dark stays dark, and words stay words', () => {
  const chars = new Uint16Array(76 * 22).fill(0x2800), inks = new Uint8Array(76 * 22)
  for (let y = 0; y < 22; y++) for (let x = 38; x < 76; x++) { chars[y * 76 + x] = 0x28ff; inks[y * 76 + x] = 3 }
  ;[...' SIGNAL '].forEach((c, i) => { chars[76 * 2 + 4 + i] = c.charCodeAt(0) })
  const f: any = { cols: 76, rows: 22, cells: () => ({ chars, inks }) }, d = drawnAt(f, 0, 60, 17), row = (y: number) => String.fromCharCode(...d.chars.slice(y * 60, y * 60 + 60))
  expect([d.chars.length, d.chars[8 * 60 + 5], d.chars[8 * 60 + 50], d.inks[8 * 60 + 50]]).toEqual([60 * 17, 0x2800, 0x28ff, 3])
  expect(Array.from({ length: 17 }, (_, y) => row(y)).filter(l => l.includes(' SIGNAL ')).length).toBe(1)
  expect(drawnAt(f, 0, 76, 22).chars).toBe(chars)
  // a frame drawn after others is the frame drawn alone
  let seed = 7
  const rnd = () => (seed = seed * 1103515245 + 12345 & 0x7fffffff) / 0x7fffffff, some = Array.from({ length: 6 }, () => ({ chars: Uint16Array.from({ length: 76 * 22 }, () => 0x2800 + Math.floor(rnd() * 256)), inks }))
  const g = (): any => ({ cols: 76, rows: 22, cells: (n: number) => some[n] }), one = g(), alone = some.map((_, n) => [...drawnAt(g(), n, 60, 17).chars])
  expect(alone[0]).not.toEqual(alone[1])
  for (const n of [0, 1, 2, 5, 3, 0, 4]) expect([...drawnAt(one, n, 60, 17).chars]).toEqual(alone[n])
})
test('it is painted as a picture of its size, and in words where there are none', async () => {
  stop()
  const { see } = world(), rs = await see(110, 48), p = picture(rs)
  const found = (n: any, type: unknown): any => !n || typeof n !== 'object' ? undefined : Array.isArray(n) ? n.map(x => found(x, type)).find(Boolean) : n.type === type ? n : found(n.props?.children ?? n.children, type)
  const ui = { Box: 'Box', Text: 'Text', Button: 'Button', Input: 'Input', Raster: 'Raster' }, r = found(paint(ui, rs, 110), 'Raster')
  expect([r?.props.columns, r?.props.rows, r?.props.cells === p.cells]).toEqual([106, 33, true])
  expect(JSON.stringify(paint({ ...ui, Raster: undefined }, rs, 110))).toContain('The film plays in a terminal.')
  stop()
})
test('a window too small says so, and reads no film', async () => {
  for (const [cols, rows] of [[50, 48], [110, 20]] as const) { stop(); const { w, see } = world(), rs = await see(cols, rows); expect([picture(rs), w.read.length, text(rs).includes('too small for the film') || text(rs).includes('too small')]).toEqual([undefined, 0, true]) }
})
test('it goes by the clock, over its end into its beginning; PAUSE holds it, RESTART plays from 0:00; another size keeps the second; closed, nothing ticks', async () => {
  stop()
  const { w, $, see, tick } = world(), real = CLOCK.now
  let t = 5000; CLOCK.now = () => t
  try {
    const rs = await see(110, 48); play($, 'pane'); play($, 'pane'); await tick()
    expect([w.ticks.size, filmOpen(), frameOf(w.blits.at(-1).cells), w.blits.at(-1).key, w.blits.at(-1).requestId]).toEqual([1, true, 0, 'film-106', 'pane'])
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
