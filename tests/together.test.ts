import { test, expect } from 'claude-code/testing'
import { APP0, AT_BOTTOM, draw, goalsOf, meansKey, newGoalFor, NEWEST, rowH, withTaken } from '../hooks/app'
import { CLOCK } from '../hooks/film'
import { clearGarden } from '../hooks/flowers'
import { AT, END } from '../hooks/together/scene'
import { rest, SCENES } from '../hooks/grows'
import { isMapped, mapOwn, unmap } from '../hooks/mapped'
import { endTogether, isTogether } from '../hooks/together'
import { hopper } from '../hooks/hopper'

const SID = 'fs_h', T0 = Date.now() + 8e9
let t = 0
const G = 'the garden feeds us', items = withTaken(new Set([G]), [{ type: 'premise', key: G, value: null, status: 'proposed', role: 'goal' }, { type: 'premise', key: 'the beds are dug', value: null, status: 'proposed', parent: G }] as any)
const task = { state: SID, id: 'prp_t', kind: 'task', note: null, author: null, goal: 'the garden feeds us', what: 'x', task: { key: 'the step', do: 'Do it' }, refs: [], applies: true, whyNot: null, says: [] }
const world = (o: any = {}, cols = 94, rows = 50) => {
  const w = { a: { ...APP0, page: 'home', stage: 4, feedsLoaded: true, free: true, stateId: SID, begun: [SID], working: { [SID]: 'the garden feeds us' }, changes: { [SID]: [task] }, next: { [SID]: { picks: [], order: [] } }, sources: [],
    feeds: [{ feed: 'mail', title: 'Mail', status: 'done', mode: 'some' }], faces: [{ alias: 'me', name: 'Ada', specialty: '', stateId: SID, shared: [], goals: goalsOf(SID, items) }], ...o } as any, n: 1, kept: {} as any }
  const $: any = { state: { get: async () => ({ value: w.a, version: w.n }), set: async (_: any, v: any) => { w.a = v; w.n++; return { isSet: true } } }, store: { get: async (k: string) => w.kept[k], set: async (k: string, v: any) => { w.kept[k] = v; return { isSet: true } } }, ui: { invalidate: () => undefined } }
  const see = async (): Promise<any[]> => await draw($, {} as any, cols, 'ada', 0, rows, T0 + t) as any[]
  const all = (rs: any[]): any[] => rs.flatMap(r => r.flatMap((x: any) => x.block ? all(x.block.rows) : [x]))
  return { w, $, see, press: async (k: string) => { const b = all(await see()).find(x => x.k === k && x.on); expect([k, !!b]).toEqual([k, true]); await b.on() }, box: async () => all(await see()).map(x => x.t ?? '').join('') }
}
const pics = (rs: any[]) => rs.flat().filter(x => x.raster).map(x => x.raster)
const read = (r: any) => { const c = new Uint32Array((Uint8Array as any).fromBase64(r.cells).buffer); return Array.from({ length: r.h }, (_, y) => Array.from({ length: r.w }, (_, x) => String.fromCodePoint(c[(y * r.w + x) * 3]!)).join('')).join('\n') }
const withClock = async (f: () => Promise<void>) => { const real = CLOCK.now, clean = () => { unmap(); endTogether(); clearGarden(); rest(); AT_BOTTOM.id = null; AT_BOTTOM.paid = undefined }; CLOCK.now = () => t; t = 0; clean(); try { await f() } finally { CLOCK.now = real; clean() } }

test('LEARN MORE plays Together over the page, and it stays, with two buttons, until one is pressed', () => withClock(async () => {
  for (const [cols, rows] of [[94, 50], [54, 44], [130, 40], [150, 36]] as const) {
    t = 0; endTogether(); clearGarden(); AT_BOTTOM.id = null; AT_BOTTOM.paid = undefined
    const x = world({}, cols, rows); await x.press('awaken-learn')
    expect([isTogether(SID), pics(await x.see()).map(p => p.key)]).toEqual([true, ['together']])
    for (const s of [4, 20, AT.buttons + 2, END + 60]) {
      t = s * 1000; const rs = await x.see(), end = s > AT.buttons
      expect([cols, s, rs.reduce((n, r) => n + rowH(r), 0), pics(rs).length, rs.flat().filter((y: any) => /^together-(join|later)$/.test(y.k ?? '')).length > 0]).toEqual([cols, s, rows, end ? 2 : 1, end])
      for (const r of rs) expect(r.reduce((n: number, y: any) => n + (y.raster ? y.raster.w : y.t.length), 0)).toBeLessThanOrEqual(cols)
      if (end) expect(rs.map(r => r.map((y: any) => y.t).join('')).filter(l => l.trim() === 'JOIN    LATER').length).toBe(1)
      if (end) expect(pics(rs).map(read).join('\n').replace(/\s+/g, ' ').includes('Subscribe to Headwaters to unlock many more features.')).toBe(true)
    }
  }
}))
test('it says its lines in their time', () => withClock(async () => {
  const x = world(); await x.press('awaken-learn')
  for (const [s, words] of [[4.5, '~me is my surrogate for you.'], [12, 'I create and maintain it from your feeds'], [19, 'causal reasoning'], [25, 'We craft specialized intelligences'], [43, 'Together, we go further.']] as const) {
    t = s * 1000; expect([s, pics(await x.see()).map(read).join('\n').replace(/\s+/g, ' ').includes(words.split(' ').slice(0, 3).join(' '))]).toEqual([s, true])
  }
}))
test('LATER gives the page back, JOIN opens JOIN; either way AWAKEN ~ME then waits behind the rest', () => withClock(async () => {
  for (const [k, page] of [['together-later', 'home'], ['together-join', 'join']] as const) {
    t = 0; endTogether(); clearGarden(); AT_BOTTOM.id = null; AT_BOTTOM.paid = undefined
    const x = world(); expect((await x.box()).includes('AWAKEN ~ME')).toBe(true)
    await x.press('awaken-learn'); t = (AT.buttons + 2) * 1000; await x.press(k)
    expect([k, x.w.a.page, isTogether(SID), x.w.a.metMe, x.w.kept['home.met'], x.w.a.joined?.length ?? 0]).toEqual([k, page, false, [SID], [SID], page === 'join' ? 1 : 0])
    x.w.a = { ...x.w.a, page: 'home', join: null }; const b = await x.box()
    expect([b.includes('AWAKEN ~ME'), b.includes('TASK')]).toEqual([false, true])
  }
  const own = [{ id: 'own:awaken', eyebrow: 'AWAKEN ~ME', line: '', paid: true }] as any, h = { goals: [], changes: [task] as any, steps: [], picks: [], working: 'the garden feeds us', begun: true, own }
  expect([hopper(h).map(e => e.eyebrow), hopper({ ...h, later: true }).map(e => e.eyebrow), hopper({ ...h, later: true, open: 'own:awaken' })[0]!.eyebrow]).toEqual([['AWAKEN ~ME', 'TASK'], ['TASK', 'AWAKEN ~ME'], 'AWAKEN ~ME'])
}))
test('a frame is made well within its time, in a large window too', () => withClock(async () => {
  const x = world({}, 130, 50); await x.press('awaken-learn'); await x.see()
  const scene = SCENES.get('together')!
  for (const s of [4, 12, 20, 25, 31, 37, 45]) { scene.parts(s); const from = performance.now(); for (let i = 1; i < 6; i++) scene.parts(s + i / 12); expect([s, (performance.now() - from) / 5 < 80]).toEqual([s, true]) }
}))
test('a goal they write first is mapped too, with one step that waits on them', () => withClock(async () => {
  const x = world({ begun: [] }), sheet = { w: 94, h: 40, cells: new Uint32Array(94 * 40 * 3), foot: 6, beds: [] }
  expect([mapOwn(SID, 'I sing in a choir', sheet as any), isMapped(SID)]).toEqual([true, 'I sing in a choir'])
  const ran: string[][] = []; x.$.process = { run: async (v: any) => { ran.push(Array.isArray(v) ? v : v.argv); return { exitCode: 0, stdout: '{"data":[]}', stderr: '' } } }; x.$.clock = { sleep: async () => undefined }
  NEWEST.delete(SID)
  expect(await newGoalFor(x.$, {} as any, 'me', 'I sing in a choir', true)).toBe(null)
  const adds = ran.filter(v => v.includes('state:add'))
  expect(adds.length).toBe(2)
  expect([adds[1]!.includes(meansKey('I sing in a choir')), adds[1]!.join(' ').includes('--and I sing in a choir --await authority')]).toEqual([true, true])
}))
