import { test, expect } from 'claude-code/testing'
import { draw, WALK_TICKS, type BlockNode } from '../hooks/blocks'
import { APP0, startTask, endTask, loadGoals, WORKER } from '../hooks/app'

test('the ghost of a task eats every piece in its color, one near step at a time, and starts again', () => {
  const C = '#8fc1a9', n = (number: string, o: Partial<BlockNode> = {}): BlockNode => ({ number, key: number, truth: 'open', fill: 0, ...o })
  const nodes = [n('1', { goal: true, op: 'and' }), n('1.1', { op: 'and', truth: 'working', color: C, sprite: { glyph: 'ᗧ', color: C } }),
    n('1.1.1', { truth: 'working', color: C }), n('1.1.2', { truth: 'proved' }), n('1.1.3', { truth: 'working', color: C }), n('1.2'), n('1.3')]
  const at = (t: number) => {
    const ls = draw(nodes, 60, 24, { tick: t }).lines
    for (let y = 0; y < ls.length; y++) { let x = 0; for (const z of ls[y]!) { if (/[ᗣᗧ]/.test(z.text)) return { y, x, node: z.node!, green: ls.flat().filter(q => q.color === C && !q.sprite).reduce((s, q) => s + q.text.length, 0) }; x += z.text.length } }
    throw new Error('no ghost')
  }
  expect(at(0).x === at(WALK_TICKS - 1).x && at(0).y === at(WALK_TICKS - 1).y).toBe(true)
  const seen: ReturnType<typeof at>[] = []
  for (let i = 0; i < 400; i++) { const p = at(i * WALK_TICKS); if (i && p.x === seen[0]!.x && p.y === seen[0]!.y) break; seen.push(p) }
  expect(seen.length > 8 && seen.length < 400).toBe(true)
  expect(new Set(seen.map(p => `${p.x},${p.y}`)).size).toBe(seen.length)
  expect([...new Set(seen.map(p => p.node))].sort()).toEqual(['1.1', '1.1.1', '1.1.3'])
  // most steps are to the piece beside it, and what it ate is back once it has moved on
  const near = seen.slice(1).filter((p, i) => Math.abs(p.x - seen[i]!.x) <= 3 && Math.abs(p.y - seen[i]!.y) <= 1).length
  expect(near / seen.length > 0.6).toBe(true)
  expect(Math.max(...seen.map(p => p.green)) - Math.min(...seen.map(p => p.green)) <= 2).toBe(true)
})

const step = { type: 'premise', key: 'the oven is chosen', number: '1.1', parent: 'the bakery is on solid ground', role: null, truth: 'open', status: 'unresolved', op: null, await: null, tasked_to: null, children: [] }
const items = (o: object = {}) => [{ ...step, key: 'the bakery is on solid ground', number: '1', parent: null, role: 'goal', op: 'and', children: [step.key] }, { ...step, ...o }]
const ch: any = { id: 'prp_t', kind: 'task', state: 'fs_t', goal: 'the bakery is on solid ground', what: step.key, says: [], task: { key: step.key, prompt: 'Read the quotes' } }
const world = (refuse: string | null, deny = false) => {
  const ran: string[] = [], tasksAt: [string, number][] = [], spawned: string[] = []
  let held: string | null = null
  const w: any = { a: { ...APP0, stateId: 'fs_t', faces: [{ alias: 'me', stateId: 'fs_t', goals: [] }], changes: { fs_t: [ch] } } }
  const tasks = () => w.a.goals.reduce((s: number, g: any) => s + g.tasks, 0)
  const $: any = {
    state: { get: async () => ({ value: w.a, version: 1 }), set: async (_: any, v: any) => { w.a = v; return { isSet: true, version: 1 } } },
    store: { get: async () => undefined, set: async () => ({ isSet: true }) }, env: { get: async () => undefined },
    clock: { sleep: async () => undefined, after: () => undefined }, ui: { invalidate: () => undefined, toast: () => undefined },
    prompt: { fill: async () => ({ isFilled: true }), read: async () => ({ text: '' }) },
    agent: { spawn: async (x: any) => { spawned.push(x.prompt); tasksAt.push(['spawn', tasks()]); return deny ? { deny: 'no' } : { agentId: 'a1' } }, list: async () => [] },
    process: { run: async (argv: string[]) => {
      const line = argv.join(' '), out = (d: object) => ({ exitCode: 0, stdout: JSON.stringify(d), stderr: '' })
      const cmd = ['state:proposals --accept', 'state:task', 'state:get'].find(x => line.includes(x)) ?? ''
      if (cmd && cmd !== 'state:get') { const name = line.includes('--release') ? 'release' : cmd; ran.push(name); tasksAt.push([name, tasks()]) }
      if (cmd && cmd === refuse) return { exitCode: 1, stdout: '', stderr: 'refused' }
      if (cmd === 'state:task') held = line.includes('--release') ? null : WORKER
      return out(cmd === 'state:get' ? { data: items({ tasked_to: held }) } : { data: [], proposals: [] })
    } },
  }
  return { w, $, ran, tasksAt, spawned, tasks }
}
test('SPAWN AGENT: the step is at work on the map before anything is sent; claimed, then its own agent starts', async () => {
  const x = world(null)
  await loadGoals(x.$, {} as any, 'fs_t')
  await startTask(x.$, {} as any, ch)
  expect(x.ran).toEqual(['state:proposals --accept', 'state:task'])
  expect(x.tasksAt.map(y => y[1])).toEqual([1, 1, 1])
  expect(x.tasks()).toBe(1)
  expect(x.spawned.length === 1 && x.spawned[0]!.includes('already claimed') && x.spawned[0]!.includes('Read the quotes')).toBe(true)
  await endTask(x.$, {} as any, 'another agent')
  expect(x.ran.length).toBe(2)
  await endTask(x.$, {} as any, 'a1')
  expect([x.ran.at(-1), x.tasks()]).toEqual(['release', 0])
})
test('a refused claim, or an agent that cannot start, leaves the step as it was', async () => {
  const x = world('state:task')
  await loadGoals(x.$, {} as any, 'fs_t')
  await startTask(x.$, {} as any, ch)
  expect([x.tasks(), x.spawned.length, !!x.w.a.error]).toEqual([0, 0, true])
  const y = world(null, true)
  await loadGoals(y.$, {} as any, 'fs_t')
  await startTask(y.$, {} as any, ch)
  expect([y.tasks(), y.ran.at(-1)]).toEqual([0, 'release'])
})
test('a ghost eats every cell that shows its colour, thin edges and islands too, and nothing else', () => {
  const G = '#8fc1a9', kid = (n: string, o: any = {}) => ({ number: n, key: n, truth: 'open', fill: 0, op: null, ...o })
  const nodes = [kid('1', { goal: true, op: 'and' }), kid('1.1', { op: 'and', truth: 'working', color: G, sprite: { glyph: 'ᗣ', color: G } }), kid('1.1.1', { truth: 'working', color: G }), kid('1.1.2', { truth: 'proved' }), kid('1.1.3', { truth: 'working', color: G }),
    ...[2, 3, 4, 5].flatMap(i => [kid(`1.${i}`, { op: 'and' }), kid(`1.${i}.1`), kid(`1.${i}.2`, { truth: 'proved' })])] as BlockNode[]
  const cells = (t?: number) => draw(t === undefined ? nodes.map(n => ({ ...n, sprite: undefined })) : nodes, 38, 17, { arms: true, tick: t }).lines.map(l => l.flatMap(z => [...z.text].map(ch => ({ ch, c: z.color }))))
  const plain = cells(), green = new Set(plain.flatMap((r, y) => r.flatMap((z, x) => z.c === G ? [`${y}:${x}`] : [])))
  const been = new Set<string>()
  for (let i = 0; i < 200; i++) cells(i * WALK_TICKS).forEach((r, y) => r.forEach((z, x) => { if (/[ᗣᗧ]/.test(z.ch)) been.add(`${y}:${x}`) }))
  expect(green.size).toBeGreaterThan(10)
  expect([...green].filter(k => { const [y, x] = k.split(':').map(Number) as [number, number]; return !been.has(k) && !been.has(`${y}:${x - 1}`) })).toEqual([])
  expect([...been].filter(k => !green.has(k))).toEqual([])
})
