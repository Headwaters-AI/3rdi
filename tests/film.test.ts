import { test, expect } from 'claude-code/testing'
import { APP0, draw, paint, rowH } from '../hooks/app'
import { CLOCK, filmOpen, play, sizeFor, stop } from '../hooks/film'

const wait = (ms: number) => new Promise<void>(r => { (globalThis as any).setTimeout(r, ms) })
const b64 = (b: Uint8Array) => (b as any).toBase64() as string
// a film as the real one is packed (gzip, stored): `secs` seconds of 4 frames, frame n all dots n+1, one caption
const gz = (d: Uint8Array) => { const out = [31, 139, 8, 0, 0, 0, 0, 0, 0, 255]; for (let i = 0; i < d.length || !i; i += 60000) { const p = d.subarray(i, i + 60000); out.push(i + 60000 >= d.length ? 1 : 0, p.length & 255, p.length >> 8, ~p.length & 255, (~p.length >> 8) & 255, ...p) } return Uint8Array.from([...out, 0, 0, 0, 0, 0, 0, 0, 0]) }
const FPS = 4
const film = (cols: number, rows: number, secs: number) => {
  const n = cols * rows, parts: Uint8Array[] = []
  for (let s = 0; s < secs; s++) { const f = new Uint8Array(n * 2 * FPS); for (let k = 0; k < FPS; k++) { const v = s * FPS + k + 1; f.fill(k ? v ^ (v - 1) : v, k * n * 2, k * n * 2 + n) } parts.push(gz(f)) }
  const head = gz(new TextEncoder().encode(JSON.stringify({ cols, rows, fps: FPS, frames: secs * FPS, palette: ['ffffff'], captions: [[0, secs * FPS, ['Hello', 'there']]], labels: [], parts: parts.map(p => p.length) })))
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
const frameOf = (cells: string) => new Uint32Array((Uint8Array as any).fromBase64(cells).buffer)[0]! - 0x2801
const press = (rs: any[], k: string) => all(rs).find(x => x.k === k)!.on()

test('the largest size that fits is played, its caption and controls included, from Home and from JOIN', async () => {
  for (const [cols, rows, want] of [[60, 48, 56], [80, 48, 76], [110, 48, 104], [110, 30, 76], [110, 24, 56]] as const) for (const from of ['home', 'join']) {
    stop(); const { w, see } = world(from), rs = await see(cols, rows), p = picture(rs)
    expect([cols, rows, from, p?.w, p?.h, p?.key]).toEqual([cols, rows, from, want, p?.h, `film-${want}`])
    expect(p.h).toBe(sizeFor(want, 99)![1] + 2)
    for (const f of w.read) expect(f).toBe(`/p/assets/film-${want}.brl`)
    expect(rs.reduce((n, r) => n + rowH(r), 0)).toBeLessThanOrEqual(rows)
    expect(text(rs)).toMatch(/ PAUSE   RESTART .*0:00 \/ 0:02/)
    // the picture and what is under it, nothing to scrub with
    expect(all(rs).filter(x => x.k?.startsWith('film-')).map(x => x.k)).toEqual(['film-play', 'film-restart'])
  }
  stop()
})
test('it is painted as a picture of its size, and in words where there are none', async () => {
  stop()
  const { see } = world(), rs = await see(110, 48), p = picture(rs)
  const found = (n: any, type: unknown): any => !n || typeof n !== 'object' ? undefined : Array.isArray(n) ? n.map(x => found(x, type)).find(Boolean) : n.type === type ? n : found(n.props?.children ?? n.children, type)
  const ui = { Box: 'Box', Text: 'Text', Button: 'Button', Input: 'Input', Raster: 'Raster' }, r = found(paint(ui, rs, 110), 'Raster')
  expect([r?.props.columns, r?.props.rows, r?.props.cells === p.cells]).toEqual([104, 32, true])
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
    expect([w.ticks.size, filmOpen(), frameOf(w.blits.at(-1).cells), w.blits.at(-1).key, w.blits.at(-1).requestId]).toEqual([1, true, 0, 'film-104', 'pane'])
    t += 1300; await tick(); expect(frameOf(w.blits.at(-1).cells)).toBe(5)
    // the page's own picture is the same one, so what else redraws it shows no old frame
    expect(frameOf(picture(await see(110, 48)).cells)).toBe(5)
    // between two seconds the page is not redrawn; the same frame is not sent twice
    const d = w.drawn, n = w.blits.length; t += 10; await tick(); expect([w.drawn, w.blits.length]).toEqual([d, n])
    await press(rs, 'film-play'); t += 9000; await tick()
    const held = await see(110, 48); expect([frameOf(picture(held).cells), text(held).includes(' PLAY '), text(held).includes('0:01 / 0:02')]).toEqual([5, true, true])
    expect(frameOf(picture(await see(60, 48)).cells)).toBe(5)
    await press(held, 'film-play'); t += 1000; await see(110, 48); await tick(); expect(frameOf(w.blits.at(-1).cells)).toBe(1)          // 2.31 s: past the end
    await press(await see(110, 48), 'film-play'); await press(held, 'film-restart'); const again = await see(110, 48)
    expect([frameOf(picture(again).cells), text(again).includes(' PAUSE '), text(again).includes('0:00 / 0:02')]).toEqual([0, true, true])
    stop(); expect([w.ticks.size, filmOpen()]).toEqual([0, false])
    // opened again, from the beginning
    await see(110, 48); play($, 'pane'); await tick(); expect(frameOf(w.blits.at(-1).cells)).toBe(0)
  } finally { CLOCK.now = real; stop() }
})
