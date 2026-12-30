import { expect, test } from 'claude-code/testing'
import { heightsOf, showerRows } from '../hooks/start'
import { tallCells } from '../hooks/flowers'
import { APP0, draw, paint } from '../hooks/app'
// the feed list and GitHub's repositories come in pages that fit the window, and any page can be gone to
const NAMES = ['Messages', 'Notes', 'Apple Mail', 'Signal', 'Agent sessions', 'Calendar', 'Telegram', 'WhatsApp']
const feeds = NAMES.map((t, i) => ({ feed: `f${i}`, title: t, blurb: 'on this Mac', status: 'new', mode: 'read', modes: ['read'] }))
const stand = (o: any) => {
  let a: any = { ...APP0, page: 'feeds', stage: 1, feedsLoaded: true, feeds, ...o }
  const $: any = { state: { get: async () => ({ value: a, version: 1 }), set: async (_: any, v: any) => { a = v; return { isSet: true } } }, ui: { invalidate: () => undefined, scroll: async () => ({}) }, store: { get: async () => undefined, set: async () => ({}) } }
  const rows = async (cols: number, tall: number, now?: number) => (await draw($, {} as any, cols, 'ada', 0, tall, now)) as any[][]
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
  expect((await stand({ connectors: connectors(3) }).rows(80, 50)).flat().some(x => /^feeds-(p|next)/.test(x.k ?? ''))).toBe(false)
})
test('each group says where it runs or is managed', async () => {
  const s = stand({ connectors: connectors(3) }), t = (await s.rows(62, 48)).map(s.text).join(' ').replace(/\s+/g, ' ')
  for (const x of ['Custom local feeds', 'Claude managed plugins']) expect(t).toContain(x)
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
test('choosing the first feed: no box, a cloud at the top, rain from it, and flowers that grow and wilt at the very bottom', async () => {
  const T0 = Date.now() + 9e8, at = (w: number, h: number, ms: number) => showerRows(w, h, T0 + ms), str = (rs: any[]) => rs.map(r => r.map((x: any) => x.t).join(''))
  for (const [w, h] of [[110, 48], [80, 42], [60, 34]] as const) {
    const s = stand({ connectors: connectors(6) }), rows = await s.rows(w, h), t = rows.map(s.text)
    expect([t.length, t[2]!.trim(), t.join('').includes('╔'), t.slice(3, 5).map(l => l.trim()).join(' ').trim()]).toEqual([h, 'Help me get to know you', false, "Please choose one connection and we'll get started together."])
    expect([t[2], t[3]].map(l => l!.search(/\S/))).toEqual([t[2]!.search(/\S/), t[2]!.search(/\S/)])
  }
  const first = at(80, 20, 0), later = at(80, 20, 9000)
  expect([first.length, later.every(r => r.reduce((n, x) => n + [...x.t].length, 0) === 80)]).toEqual([20, true])
  // the underside is the same at every moment and uneven; the rain under it moves
  const solid = str(later).slice(0, 3).map(l => [...l].filter(c => c !== ' ').length)
  expect(solid[0]! > solid[1]! && solid[1]! > solid[2]! && solid[2]! > 0).toBe(true)
  expect(str(later).slice(3, 17)).not.toEqual(str(at(80, 20, 9200)).slice(3, 17))
  // nothing has come up yet at first; then flowers of several colours stand on the lowest rows
  const coloured = (c: string) => { const v = [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)); return Math.max(...v) - Math.min(...v) > 40 }
  const hues = (rs: any[]) => new Set(rs.slice(-3).flat().filter((x: any) => x.t.trim() && x.fg && coloured(x.fg)).map((x: any) => x.fg)).size
  expect([hues(first), hues(later) >= 4]).toEqual([0, true])
  // and they live: over a while the lowest rows are never the same picture twice
  const low = [9000, 12000, 15000, 18000, 21000].map(ms => str(at(80, 20, ms)).slice(-3).join('|'))
  expect(new Set(low).size).toBe(5)
})
test('the two lists of feeds stand side by side, names only, in a narrow pane too', async () => {
  const at = async (w: number) => { const s = stand({ connectors: connectors(6) }), t = (await s.rows(w, 48)).map(s.text); return { t, a: t.findIndex(l => l.includes('Custom local')), b: t.findIndex(l => l.includes('Claude managed')) } }
  const wide = await at(100), thin = await at(56), least = await at(44)
  for (const x of [wide, thin, least]) expect([x.a > 0, x.a === x.b, x.t.some(l => /MESSAGES +TOOL 0/.test(l))]).toEqual([true, true, true])
  expect(wide.t.some(l => /MESSAGES +TOOL 0/.test(l))).toBe(true)
  for (const x of ['Custom local feeds', 'Claude managed plugins']) expect(wide.t.join('\n')).toContain(x)
  expect([wide, thin].some(x => x.t.join('').includes('on this Mac') || x.t.join('').includes('TOOL 0 claude.ai'))).toBe(false)
})
test('of the flowers under the cloud exactly one is five rows tall, about 15% are four, the others three', () => {
  let t = Date.now() + 2e9
  for (let k = 0; k < 400; k++, t += 150) {
    const live = Array.from({ length: 14 }, (_, at) => ({ id: `${at}-${Math.floor((k + at * 7) / 60)}`, born: t - ((k + at * 7) % 60) * 150 }))
    const h = heightsOf(live, 14), n = (v: number) => live.filter(f => h.get(f.id) === v).length
    expect([k, n(2), n(1), n(0)]).toEqual([k, 1, 2, 11])
  }
  const bed = { id: 'a', color: '#a48fcf', mark: ' ', slot: 0, born: 0, open: false }
  const rows = (up: number, now = 5000) => new Set(tallCells(bed, 10, now, up).map(p => p.row))
  expect([0, 1, 2].map(up => rows(up).size)).toEqual([3, 4, 5])
  expect([0, 1, 2].map(up => Math.max(...rows(up)))).toEqual([2, 2, 2])
})
test('search is under FIND MORE, and stays where it is while something is typed in it', async () => {
  for (const [w, h, n] of [[100, 50, 6], [100, 40, 60], [58, 50, 6], [58, 36, 60]] as const) {
    const s = stand({ connectors: connectors(n) }), at = async () => { const rows = await s.rows(w, h); return { y: rows.findIndex(r => r.some(x => x.input?.key === 'add-filter')), more: rows.findIndex(r => s.text(r).includes('FIND MORE')), go: rows.findIndex(r => r.some(x => x.k === 'browse-connectors')), f: rows.flat().find(x => x.input)! } }
    const a = await at(); expect([w, h, a.more < a.y && a.y < a.go]).toEqual([w, h, true])
    for (const q of ['tool 5', 'zzz', 'notes']) { await a.f.input.change(q); expect([w, h, n, q, (await at()).y]).toEqual([w, h, n, q, a.y]) }
  }
})
test('however many connectors there are, the list goes to pages before it takes the flowers\' room', async () => {
  const flowers = (rows: any[][]) => rows.slice(-3).flat().filter(x => { const v = [1, 3, 5].map(k => parseInt((x.fg ?? '#000000').slice(k, k + 2), 16)); return x.t?.trim() && Math.max(...v) - Math.min(...v) > 40 }).length
  let t = Date.now() + 4e9
  for (const [w, h] of [[90, 32], [90, 40], [90, 50], [110, 70], [58, 34], [58, 44]] as const) {
    const s = stand({ connectors: connectors(200) })
    await s.rows(w, h, t); expect([w, h, flowers(await s.rows(w, h, t + 900 + 6000)) > 3]).toEqual([w, h, true])
    t += 1e6
  }
})
test("a feed's page asks for what there is to choose on it, and says MANUAL, EDIT and AUTO, never the old names", async () => {
  const acc = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `a${i}`, name: `box${i}@example.com`, read: true }))
  const at = async (o: any) => { const s = stand(o); return (await s.rows(100, 50)).map(s.text).join(' ').replace(/\s+/g, ' ') }
  const mail = { feed: 'mail', title: 'Apple Mail', blurb: 'on this Mac', status: 'new', mode: 'read', modes: ['read', 'drafts', 'full'] }
  const one = await at({ feeds: [mail], addPick: 'mail', addTrust: 'some' }), many = await at({ feeds: [{ ...mail, accounts: acc(3) }], addPick: 'mail', addTrust: 'some' })
  const git = await at({ github: { problem: null, open: true, pick: 'acme/web', goal: null, repos: [] } })
  expect(one).toContain('Your comfort level matters to me. Please choose what Agent may do. Then connect.')
  expect(many).toContain('Please choose what Agent may do, and which accounts I read. Then connect.')
  expect(git).toContain('Please choose the goal it is for, and what Agent may do. Then connect.')
  for (const t of [one, many, git]) {
    expect(/PERMISSIONS .*MANUAL: .*✓ ◐ EDIT: .*AUTO: /.test(t)).toBe(true)
    expect(/TRUST|NONE:|SOME:|FULL:|Help me get to know you/.test(t)).toBe(false)
  }
})
test('the search field comes before every button on the page, placed on its own row: a list it filters never takes its focus', async () => {
  (globalThis as any).h ??= (type: any, props: any, ...children: any[]) => ({ type, props: { ...(props ?? {}), children } })
  const ui = { Box: 'Box', Text: 'Text', Button: 'Button', Input: 'Input', Raster: 'Raster' }
  for (const [w, h] of [[100, 50], [58, 36]] as const) {
    const s = stand({ connectors: connectors(30) }), rows = await s.rows(w, h), out = JSON.stringify(paint(ui, rows as any, w))
    const field = out.indexOf('"add-filter"'), first = out.search(/first-back|use-f0/)
    expect([w, field >= 0 && field < first]).toEqual([w, true])
    const y = rows.findIndex(r => r.some(x => x.input?.key === 'add-filter'))
    expect(out.slice(0, field + 400)).toContain(`"top":${y}`)
  }
})

const boxes = (n: number) => [...Array.from({ length: n }, (_, i) => ({ id: `a${i}`, name: `box${i}@bakery${i % 7}.example`, read: true })),
  { id: 'w', name: 'work@elm.example', read: true }, ...['work', 'ada', 'orders', 'help'].map((x, i) => ({ id: `w/${x}`, name: `${x}@elm.example`, in: 'w', read: true, main: !i })), { id: 'mac', name: 'On My Mac', read: true }]
test('however many accounts a feed has, they fit the window in columns, then pages, each on exactly one; BACK and CONNECT come after them', async () => {
  const mail = { feed: 'mail', title: 'Apple Mail', blurb: 'mail on this Mac', status: 'new', mode: 'read', modes: ['read', 'drafts', 'full'] }
  for (const n of [2, 14, 34, 90]) for (const [cols, tall] of [[60, 24], [74, 41], [100, 50], [140, 60]] as const) {
    const accounts = boxes(n), s = stand({ feeds: [{ ...mail, accounts }], addPick: 'mail', addTrust: 'some' }), seen: string[] = [], heights = new Set<number>()
    for (let k = 0; k < 60; k++) {
      const rows = await s.rows(cols, tall), go = rows.findIndex(r => r.some(x => x.k === 'feed-connect')), at = rows.map((r, y) => r.some(x => /^acct-/.test(x.k ?? '')) ? y : -1)
      expect([n, cols, tall, go > Math.max(...at), go < tall, rows[go]!.some(x => x.k === 'feed-back'), rows.length <= tall]).toEqual([n, cols, tall, true, true, true, true])
      expect(Math.max(...rows.map(r => [...s.text(r)].length))).toBeLessThanOrEqual(cols)
      heights.add(go); seen.push(...rows.flat().map(x => x.k ?? '').filter(x => x.startsWith('acct-')))
      if (!rows.flat().some(x => x.k === 'accts-new-mail-next-end')) break
      await s.press('accts-new-mail-next-end', cols, tall)
    }
    // each once, and CONNECT stays where it is from page to page
    expect([n, cols, tall, seen.length, new Set(seen).size, heights.size]).toEqual([n, cols, tall, accounts.length, accounts.length, 1])
  }
})
test('a few accounts stay in one column with all that is said; an account keeps its addresses under it', async () => {
  const mail = { feed: 'mail', title: 'Apple Mail', blurb: 'mail on this Mac', status: 'new', mode: 'read', modes: ['read', 'drafts', 'full'] }
  const few = stand({ feeds: [{ ...mail, accounts: boxes(1) }], addPick: 'mail', addTrust: 'some' }), rows = await few.rows(100, 50)
  expect([rows.every(r => r.filter(x => /^acct-/.test(x.k ?? '')).length < 2), rows.map(few.text).join('').includes('30 days')]).toEqual([true, true])
  const many = stand({ feeds: [{ ...mail, accounts: boxes(20) }], addPick: 'mail', addTrust: 'some' }), l = await many.rows(100, 44), x = (k: string) => { for (const [y, r] of l.entries()) { let at = 0; for (const z of r) { if (z.k === `acct-new-mail-${k}`) return { y, at }; at += [...(z.t ?? '')].length } } return null }
  const w = x('w')!, under = ['w/work', 'w/ada', 'w/orders', 'w/help'].map(k => x(k)!)
  expect(under.map(u => [u.y - w.y, u.at - w.at])).toEqual([[1, 4], [2, 4], [3, 4], [4, 4]])
})
test('what can be pressed on a feed\'s page stands out: its options are bold and lighter, its headings plain and darker', async () => {
  const s = stand({ feeds: [{ feed: 'mail', title: 'Apple Mail', blurb: 'mail on this Mac', status: 'new', mode: 'read', modes: ['read', 'drafts', 'full'], accounts: boxes(3) }], addPick: 'mail', addTrust: 'some' }), xs = (await s.rows(100, 50)).flat()
  const light = (x: any) => parseInt(x.fg.slice(1, 3), 16), heads = ['PERMISSIONS', 'ACCOUNTS'].map(w => xs.find(x => (x.t ?? '').trim() === w)!), options = xs.filter(x => /^(trust|acct)-/.test(x.k ?? ''))
  // the feed's own name is bold, and what is chosen is white
  expect(xs.find(x => (x.t ?? '').trim() === 'APPLE MAIL')!.b).toBe(true)
  const ticked = options.filter(x => x.t.startsWith('✓')); expect([ticked.length > 3, ticked.every(x => x.fg === '#eef1f2'), options.some(x => !x.t.startsWith('✓') && x.fg === '#eef1f2')]).toEqual([true, true, false])
  expect([heads.every(x => !x.b), options.length > 5, Math.min(...options.map(light)) > Math.max(...heads.map(light))]).toEqual([true, true, true])
})
test('in a short window each permission is one line', async () => {
  const s = stand({ feeds: [{ feed: 'mail', title: 'Apple Mail', blurb: 'mail on this Mac', status: 'new', mode: 'read', modes: ['read', 'drafts', 'full'], accounts: boxes(30) }], addPick: 'mail', addTrust: 'some' })
  for (const cols of [60, 74, 80, 100]) {
    const rows = await s.rows(cols, 24), y = ['none', 'some', 'full'].map(t => rows.findIndex(r => r.some(x => x.k === `trust-new-mail-${t}`)))
    expect([cols, y[1]! - y[0]!, y[2]! - y[1]!, s.text(rows[y[2]! + 1]!).trim().replace(/\s+/g, ' ')]).toEqual([cols, 1, 1, 'ACCOUNTS ALL NONE'])
  }
})
