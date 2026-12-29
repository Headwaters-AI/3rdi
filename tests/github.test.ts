import { test, expect } from 'claude-code/testing'
import { APP0, draw, placeOf } from '../hooks/app'
const goal = (key: string, o: any = {}) => ({ state: 'fs_m', key, number: '1', premises: 1, tasks: 0, waiting: 0, achieved: false, realized: 0, description: '', nodes: [], proposed: false, waits: [], asks: 0, ...o })
const me = { alias: 'me', name: 'Ada', stateId: 'fs_m', goals: [goal('the bakery is on solid ground'), goal('an idea', { proposed: true })], tags: [], shared: [], groups: [], mine: true, visibility: 'private', specialty: '', description: '' }
const page = async (o: any = {}, cols = 72) => {
  const a = { ...APP0, stage: 4, page: 'home', openFace: 'me', faceTab: 'feeds', stateId: 'fs_m', faces: [me], teams: [], feedsLoaded: true, about: { name: 'Ada', age: '', gender: '' }, ...o }
  const rows = await draw({ state: { get: async () => ({ value: a, version: 1 }), set: async () => ({}) }, store: { get: async () => undefined } } as any, {} as any, cols, 'ada', 0) as any[]
  const text = (r: any[]): string[] => { const b = r.find(s => s.block); return b ? r.filter(s => s.block).flatMap(s => s.block.rows.flatMap(text)) : [r.map(s => s.t ?? '').join('')] }
  return { t: rows.flatMap(text).join('\n'), j: JSON.stringify(rows) }
}
const repos = [{ repo: 'acme/oven', private: true }, { repo: 'acme/shop', private: false }]
test('ADD FEED lists GITHUB with the built-in feeds, and says what it needs when gh is missing', async () => {
  const ok = await page({ addFeed: true, github: { problem: null } })
  expect(ok.t.includes('BUILT BY HEADWATERS') && ok.j.includes('"pick-github"') && !ok.t.includes('ON THIS MAC')).toBe(true)
  const need = await page({ addFeed: true, addPick: 'github', github: { problem: 'Sign in' } })
  expect([need.t.includes('GitHub needs setting up first.'), need.j.includes('"feed-setup"')]).toEqual([true, true])
  expect((await page({ addFeed: true, github: null })).t.includes('GITHUB')).toBe(false)
})
test('the picker: a repository already connected is not offered, and any owner/repo can be typed', async () => {
  const on = { feed: 'github:Acme/shop', title: 'GitHub Acme/shop', blurb: '', problem: null, status: 'done', phase: 3, pct: 1, note: '' }
  const l = await page({ addFeed: true, github: { problem: null, open: true, repos }, feeds: [on] })
  expect(l.j.includes('"repo-acme/oven"') && !l.j.includes('"repo-acme/shop"') && l.t.includes('private')).toBe(true)
  expect((await page({ addFeed: true, addFilter: 'other/thing', github: { problem: null, open: true, repos } })).j.includes('"repo-typed"')).toBe(true)
})
test('one picked: only it, the accepted goals, its trust, BACK and CONNECT', async () => {
  const p = await page({ addFeed: true, github: { problem: null, open: true, repos, pick: 'acme/oven', goal: { key: 'the bakery is on solid ground', state: 'fs_m' } } })
  expect(p.t.includes('● the bakery is on solid ground') && p.t.includes('○ Any goal') && p.t.includes('TRUST LEVEL')).toBe(true)
  expect(p.t.includes('○ an idea') || p.j.includes('"repo-acme/shop"') || p.t.includes('BUILT BY HEADWATERS')).toBe(false)
  expect(p.j.includes('"repo-connect"') && p.j.includes('"repo-back"')).toBe(true)
})
test('BACK is on both GitHub pages while the first feed is chosen: to the repositories, then to every feed', async () => {
  let a: any = { ...APP0, page: 'feeds', stage: 1, feedsLoaded: true, feeds: [], github: { problem: null, open: true, repos, pick: 'acme/oven' }, addTrust: 'some' }
  const $: any = { state: { get: async () => ({ value: a, version: 1 }), set: async (_: any, v: any) => { a = v; return { isSet: true } } }, ui: { invalidate: () => undefined }, store: { get: async () => undefined, set: async () => ({}) }, process: { run: async () => ({ code: 0, stdout: '[]', stderr: '' }) } }
  const press = async (key: string) => { const x = ((await draw($, {} as any, 74, 'ada', 0, 48)) as any[][]).flat().find(s => s.k === key); expect([key, !!x]).toEqual([key, true]); await x.on() }
  await press('repo-back'); expect([a.github.open, a.github.pick]).toEqual([true, null])
  await press('repos-back'); expect([a.github.open, a.github.pick, a.page]).toEqual([false, null, 'feeds'])
})
test('a repository is a box named as GitHub writes it, and its proposals are listed under it', async () => {
  const on = { feed: 'github:Acme/shop', title: 'GitHub Acme/shop', blurb: '', problem: null, status: 'done', phase: 3, pct: 1, note: 'x', goals: 'settle', modes: ['read'], every: 14400 }
  const b = await page({ feeds: [on], modePick: 'github:Acme/shop' })
  expect(b.t.includes('Acme/shop') && b.t.includes('GOAL') && b.t.includes('● Any goal')).toBe(true)
  expect(placeOf('feed:github:Acme/shop@mac', [], [])).toEqual({ tab: 'feeds', at: 'github:acme/shop' })
  expect(placeOf('feed:gmail@mac', [], [])).toEqual({ tab: 'feeds', at: 'gmail' })
})
test('nothing in the picker is wider than the pane', async () => {
  for (const cols of [52, 72, 110]) for (const pick of [null, 'acme/oven']) {
    const { t } = await page({ addFeed: true, github: { problem: null, open: true, repos, pick } }, cols)
    expect(Math.max(...t.split('\n').map(l => [...l].length)) <= cols).toBe(true)
  }
})
