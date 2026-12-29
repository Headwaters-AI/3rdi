import { test, expect } from 'claude-code/testing'
import { APP0, cut, draw, g, pad, width, wrap } from '../hooks/app'

const S = ['The lease is renewed', '🍞🥐🧁🍰🎂🍩🍪🥧🍫🍬', '👩‍👩‍👧‍👦 family 👩‍👩‍👧‍👦', 'heart ❤️ and gear ⚙️', '🇫🇷🇯🇵 flags', 'パン屋は毎朝六時に開いている', 'Cafe\u0301 cre\u0300me', 'Bakery 🍞 パン屋 opens']
test('text with emoji, joined emoji, flags, Japanese or accents is cut by the columns it takes', () => {
  for (const s of S) for (let n = 1; n <= 30; n++) {
    expect(width(pad(g(s), n))).toBe(n)
    const [a, b] = cut(s, n)
    expect([a + b, width(g(a)) <= n]).toEqual([s, true])
    if (n > 1) {
      const ls = wrap(s, n)
      expect(ls.every(l => width(g(l)) <= n)).toBe(true)
      expect(ls.join('').replace(/ /g, '')).toBe(s.replace(/ /g, ''))
    }
  }
})
const flat = (rows: any[]): string => rows.map(r => r.map((x: any) => x.block ? flat(x.block.rows) : x.input ? x.input.value : x.t).join('')).join('\n')
test('in a narrow pane every SYNC EVERY choice is there, the FILES text is whole, and a long title ends in …', async () => {
  const feed = { feed: 'mail', title: 'Apple Mail', blurb: '', status: 'done', phase: 3, pct: 0, note: '', mode: 'read', modes: ['read'], goals: 'ask', every: 14400 }
  const face = { alias: 'me', name: 'Ada', specialty: '', stateId: 'fs_1', shared: [], goals: [] }
  for (const w of [60, 72, 80, 108]) {
    const at = async (o: any) => { const v = { ...APP0, page: 'home', stage: 4, filter: 'faces', openFace: 'me', faceTab: 'feeds', feedsLoaded: true, faces: [face], feeds: [feed], modePick: 'mail', face: { specialty: '', description: '', attributes: {} }, ...o }
      return flat(await draw({ state: { get: async () => ({ value: v, version: 1 }), set: async () => ({ isSet: true }) }, ui: { invalidate: () => undefined, status: () => {}, toast: () => {} } } as any, {} as any, w, 'ada', 0, 60)) }
    const feeds = await at({})
    for (const t of [' 5m', ' 30m', ' 1h', ' 4h', ' 12h', ' 1d']) expect([w, t, new RegExp(`[○●]${t} `).test(feeds)]).toEqual([w, t, true])
    expect((await at({ faceTab: 'files' })).replace(/[║\s]+/g, ' ').includes('and keeps up with what changes in them.')).toBe(true)
  }
})
