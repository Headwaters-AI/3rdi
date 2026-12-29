import { test, expect } from 'claude-code/testing'
import { APP0, draw } from '../hooks/app'

const spans = (rs: any[]): any[] => rs.flatMap(r => r.flatMap((x: any) => x.block ? spans(x.block.rows) : [x]))
const row = (o: any) => ({ feed: 'signal', title: 'Signal', blurb: '', status: 'done', phase: 3, pct: 0, note: 'I read 3 conversations.', mode: 'read', modes: ['read'], goals: 'ask', ...o })
const page = async (o: any) => {
  let v: any = { ...APP0, page: 'home', stage: 4, openFace: 'me', faceTab: 'feeds', faces: [{ alias: 'me', name: 'Ada', specialty: '', stateId: null, shared: [], goals: [] }], feeds: [row(o)] }
  const $ = { state: { get: async () => ({ value: v, version: 1 }), set: async (_: any, x: any) => { v = x; return { isSet: true } } }, ui: { invalidate: () => undefined, status: () => {}, toast: () => {} } } as any
  return { all: spans(await draw($, {} as any, 96, 'ada', 0)), now: () => v.feeds[0] }
}
test('what did not work on a feed is an error in orange, and its cross clears it', async () => {
  const { all, now } = await page({ note: 'I could not change the mode: no code to scan.', failed: true })
  const label = all.find(x => x.t === '⢿⡷'), cross = all.find(x => x.k === 'clear-signal')
  expect([label.fg, cross.t]).toEqual(['#60676a', '✕'])       // 3rdI's mark is dark grey even here
  expect(all.find(x => x.t.includes('I could not change')).fg).toBe(cross.fg)
  await cross.on()
  expect([now().note, now().failed]).toEqual(['', false])
})
test('an ordinary note is no error', async () => {
  const { all } = await page({})
  expect(all.some(x => x.k === 'clear-signal')).toBe(false)
  expect(all.some(x => x.t.includes('I read 3 conversations'))).toBe(true)
})
