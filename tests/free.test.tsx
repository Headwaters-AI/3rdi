import { test, expect } from 'claude-code/testing'
import { APP0, draw, firstMove, goalsOf, toAwaken } from '../hooks/app'

const P = (number: string | null, key: string, o: any = {}) => ({ type: 'premise', number, key, parent: null, role: null, truth: 'open', status: 'stated', op: null, await: null, tasked_to: null, children: [], ...o })
const goal = (n: number, key: string, part: string, o: any = {}) => [P(`${n}`, key, { role: 'goal', op: 'and', children: [part] }), P(`${n}.1`, part, { parent: key, ...o })]
const items = [...goal(1, 'The bakery is thriving', 'the oven is chosen', { await: 'authority' }), ...goal(2, 'I am strong and rested', 'I sleep eight hours')] as any
const face = () => ({ alias: 'me', name: 'Ada', specialty: '', stateId: 'fs_h', shared: [], goals: goalsOf('fs_h', items) })
const task = (goal: string) => ({ state: 'fs_h', id: 'prp_t', kind: 'task', note: null, author: null, goal, what: 'x', task: { key: 'the step', do: 'Do it' }, refs: [], applies: true, whyNot: null, says: [] })
const at = (o: any = {}) => ({ ...APP0, page: 'home', stage: 2, filter: 'home', free: true, working: { fs_h: 'The bakery is thriving' }, feedsLoaded: true,
  feeds: [{ feed: 'gmail', title: 'Gmail', blurb: '', problem: null, status: 'done', phase: 3, pct: 1, note: '' }], faces: [face()], next: { fs_h: { picks: [], order: [] } }, changes: { fs_h: [] }, ...o })
const spans = (rs: any[]): any[] => rs.flatMap(r => r.flatMap((x: any) => x.block ? spans(x.block.rows) : [x]))
const world = (a: any) => { const w = { a, n: 1, kept: {} as any, v: {} as any, spawned: [] as any[] }
  return { w, $: { state: { get: async () => ({ value: w.a, version: w.n }), set: async (_: any, v: any, o: any) => { if (o?.ifVersion !== undefined && o.ifVersion !== w.n) return { isSet: false }; w.a = v; w.n++; return { isSet: true } } },
    store: { get: async (k: string, o?: any) => o?.isVersioned ? { value: w.kept[k], version: w.v[k] ?? 0 } : w.kept[k], set: async (k: string, v: any, o?: any) => { if (o?.ifVersion !== undefined && o.ifVersion !== (w.v[k] ?? 0)) return { isSet: false }; w.kept[k] = v; w.v[k] = (w.v[k] ?? 0) + 1; return { isSet: true } } } } as any } }
const see = async (a: any) => { const x = world(a); return { ...x, s: spans(await draw(x.$, {} as any, 108, 'ada', 0, 48)) } }

test('before joining: HOME has no menu, JOIN is there, and a task on the working goal is free', async () => {
  const { s } = await see(at({ changes: { fs_h: [task('The bakery is thriving')] } })), t = s.map(x => x.t ?? '').join('')
  expect(t.includes('∴ 3rdI') && !t.includes('HOME')).toBe(true)
  expect(s.some(x => x.k === 'join')).toBe(true)
  expect(s.some(x => x.k === 'home-take')).toBe(true)
  expect(s.some(x => x.k === 'home-add-feed')).toBe(true)
  // no JOIN, and no + beside the feeds, while every goal is still only proposed
  const early = await see(at({ faces: [{ ...face(), goals: face().goals.map((y: any) => ({ ...y, proposed: true })) }] }))
  expect(early.s.some(x => ['join', 'home-add-feed'].includes(x.k))).toBe(false)
  const paid = await see(at({ free: false, working: {} }))
  expect(paid.s.some(x => x.k === 'join')).toBe(false)
  expect(paid.s.map(x => x.t ?? '').join('').includes('HOME ▽')).toBe(true)
})
test('work on a second goal opens JOIN and changes nothing; closing JOIN finds the proposal where it was', async () => {
  const { w, s, $ } = await see(at({ changes: { fs_h: [task('I am strong and rested')] } }))
  await s.find(x => x.k === 'home-take')!.on()
  expect([w.a.page, w.a.join.step, w.a.changes.fs_h.length]).toEqual(['join', 'plans', 1])
  const j = spans(await draw($, {} as any, 108, 'ada', 0, 48))
  expect(['plan-connect', 'plan-pro', 'plan-direct'].every(k => j.some(x => x.k === k))).toBe(true)
  await j.find(x => x.k === 'close-join')!.on()
  expect([w.a.page, w.a.join]).toEqual(['home', null])
})
test('~me is offered to be compiled once an agent has finished something, and from what it kept', async () => {
  const src = [{ id: 'd1', type: 'document', title: 'mail', tokens: 90, status: 'not_compiled', answered: null, style: false }]
  const has = async (o: any) => (await see(at({ sources: src, ...o }))).s.some(x => x.t?.includes('AWAKEN ~ME'))
  expect(await has({})).toBe(false)
  expect(await has({ begun: ['fs_h'] })).toBe(true)
  expect(await has({ begun: ['fs_h'], awakenNo: true })).toBe(false)
  expect(toAwaken(at({ sources: [...src, { ...src[0], id: 'd2', status: 'compiled' }] }) as any)).toBe(null)
  const { w, s } = await see(at({ sources: src, begun: ['fs_h'] }))
  await s.find(x => x.k === 'awaken-go')!.on()
  expect(w.a.page).toBe('join')
})
test('the first move is looked for once, only when the new map has goals and nothing waits', async () => {
  const go = async (o: any) => { const x = world(at({ working: { fs_h: null }, ...o })); x.$.agent = { spawn: async (p: any) => { x.w.spawned.push(p); return { agentId: 'a' } } }; x.$.process = { run: async () => ({ exitCode: 0, stdout: '', stderr: '' }) }; await firstMove(x.$).catch(() => undefined); return x.w }
  for (const o of [{ begun: ['fs_h'] }, { changes: { fs_h: [task('The bakery is thriving')] } }, { faces: [{ ...face(), goals: [] }] }, { mapping: true }])
    expect(Object.keys((await go(o)).kept).length).toBe(0)
})
