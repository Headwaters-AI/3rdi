import { expect, test } from 'claude-code/testing'
import { APP0, draw } from '../hooks/app'
// the feed list and GitHub's repositories come in pages that fit the window, and any page can be gone to
const NAMES = ['Messages', 'Notes', 'Apple Mail', 'Signal', 'Agent sessions', 'Calendar', 'Telegram', 'WhatsApp']
const feeds = NAMES.map((t, i) => ({ feed: `f${i}`, title: t, blurb: 'on this Mac', status: 'new', mode: 'read', modes: ['read'] }))
const stand = (o: any) => {
  let a: any = { ...APP0, page: 'feeds', stage: 1, feedsLoaded: true, feeds, ...o }
  const $: any = { state: { get: async () => ({ value: a, version: 1 }), set: async (_: any, v: any) => { a = v; return { isSet: true } } }, ui: { invalidate: () => undefined, scroll: async () => ({}) }, store: { get: async () => undefined, set: async () => ({}) } }
  const rows = async (cols: number, tall: number) => (await draw($, {} as any, cols, 'ada', 0, tall)) as any[][]
  const text = (r: any[]) => r.map(x => x.t ?? '').join('')
  return { rows, text, at: () => a, press: async (key: string, cols: number, tall: number) => { const x = (await rows(cols, tall)).flat().find(y => y.k === key); expect([key, !!x]).toEqual([key, true]); await x.on() } }
}
const connectors = (n: number) => Array.from({ length: n }, (_, i) => ({ server: `s${i}`, name: `Tool ${i}`, source: 'claude.ai', signedIn: true }))
const repos = Array.from({ length: 52 }, (_, i) => ({ repo: `acme/r${i}`, private: i % 2 === 0 }))

test('the feed list fits the window at any height, and every feed is on exactly one page', async () => {
  for (const [cols, tall] of [[80, 32], [80, 42], [52, 44], [110, 60]] as const) {
    const s = stand({ connectors: connectors(60) }), seen: string[] = [], heights = new Set<number>()
    for (let n = 0; n < 30; n++) {
      const rows = await s.rows(cols, tall)
      expect([cols, tall, rows.length <= tall]).toEqual([cols, tall, true])
      expect(Math.max(...rows.map(r => [...s.text(r)].length))).toBeLessThanOrEqual(cols)
      heights.add(rows.findIndex(r => r.some(x => x.k === 'browse-connectors')))
      seen.push(...rows.flat().map(x => x.k).filter(k => /^use-/.test(k ?? '')).filter((k, i, l) => l.indexOf(k) === i))
      if (!rows.flat().some(x => x.k === 'feeds-next-end')) break
      await s.press('feeds-next-end', cols, tall)
    }
    expect([cols, tall, seen.length, new Set(seen).size]).toEqual([cols, tall, 68, 68])
    expect([cols, tall, heights.size]).toEqual([cols, tall, 1])       // the buttons under the list stay where they are
  }
})
test('a page can be gone to by its number, typing goes back to the first, and a list that fits has no pages', async () => {
  const s = stand({ connectors: connectors(60) })
  const last = (await s.rows(80, 42)).flat().map(x => /^feeds-p(\d+)-end$/.exec(x.k ?? '')?.[1]).filter(Boolean).map(Number).at(-1)!
  expect(last).toBeGreaterThan(2)
  await s.press(`feeds-p${last}-end`, 80, 42); expect(s.at().pages.feeds).toBe(last - 1)
  const field = (await s.rows(80, 42)).flat().find(x => x.input?.key === 'add-filter')!
  await field.input.change('tool 7'); expect(s.at().pages.feeds).toBe(0)
  expect((await s.rows(80, 42)).flat().some(x => x.k === 'use-connector:s7')).toBe(true)
  expect((await stand({ connectors: connectors(3) }).rows(80, 42)).flat().some(x => /^feeds-(p|next)/.test(x.k ?? ''))).toBe(false)
})
test('each group says where it runs or is managed', async () => {
  const s = stand({ connectors: connectors(3) }), t = (await s.rows(110, 48)).map(s.text).join('\n')
  for (const x of ['Custom feed connectors that run locally.', 'You manage these at claude.ai, and with /plugin or /mcp.']) expect(t).toContain(x)
})
test('GitHub repositories come in pages too', async () => {
  const s = stand({ github: { problem: null, open: true, repos } }), seen: string[] = []
  for (let n = 0; n < 20; n++) {
    const rows = await s.rows(74, 36)
    expect(rows.length).toBeLessThanOrEqual(36)
    seen.push(...rows.flat().map(x => x.k).filter((k): k is string => /^repo-acme/.test(k ?? '')))
    if (!rows.flat().some(x => x.k === 'repos-next-end')) break
    await s.press('repos-next-end', 74, 36)
  }
  expect([seen.length, new Set(seen).size]).toEqual([52, 52])
})
