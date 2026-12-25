import { test, expect } from 'claude-code/testing'
import { APP0, draw, isTool, offerRepo, repoSlug, TENDED, tendNightly } from '../hooks/app'

const GOAL = { type: 'premise', key: 'the shed is dry', value: 'kept', role: 'goal', kind: 'goal', status: 'stated', number: '1' }
// a stand-in engine: the CLI's and git's answers, the store, and what was started or shown
const world = (o: { trust?: string; items?: any[]; page?: boolean; github?: any; feeds?: any[]; remote?: string; things?: any[]; asked?: string[]; app?: any } = {}) => {
  const store = new Map<string, any>(o.asked ? [['repos.asked', { v: o.asked, n: 1 }]] : []), spawned: any[] = []
  let st: any = { ...APP0, stage: 4, stateId: 'fs_x', goals: [{ key: 'the shed is dry' }], ...(o.app ?? {}) }
  const out = (x: unknown) => ({ exitCode: 0, stdout: typeof x === 'string' ? x : JSON.stringify(x), stderr: '' })
  const $ = {
    clock: { sleep: async () => undefined }, env: { get: async () => undefined }, session: { cwd: async () => '/w' },
    state: { get: async () => ({ value: st, version: 0 }), set: async (_r: any, v: any) => { st = v; return { isSet: true } } },
    store: { get: async (k: string, p?: any) => p?.isVersioned ? { value: store.get(k)?.v, version: store.get(k)?.n ?? 0 } : store.get(k)?.v,
      set: async (k: string, v: any, p?: any) => { const n = store.get(k)?.n ?? 0; if (p && p.ifVersion !== n) return { isSet: false }; store.set(k, { v, n: n + 1 }); return { isSet: true } } },
    process: { run: async (a: string[]) => {
      if (a[0] === 'git') return a.includes('remote') ? (o.remote ? out(o.remote + '\n') : { exitCode: 2, stdout: '', stderr: '' }) : out('/w\n')
      if (a[0] === 'test') return { ...out(''), exitCode: o.page === false && !a[2]!.includes('goals-from-feeds') ? 1 : 0 }
      if (a.includes('face:get')) return out({ trust: o.trust ?? 'some', state: { id: 'fs_x' } })
      if (a.includes('feed:list')) return out({ feeds: o.github === null ? [] : [{ feed: 'github', title: 'GitHub', each: 'repository', problem: null, ...o.github }] })
      if (a.includes('feed:status')) return out({ feeds: o.feeds ?? [] })
      if (a.includes('state:thing:list')) return out({ data: o.things ?? [] })
      if (a.includes('state:get')) return out({ data: o.items ?? [GOAL] })
      return out('{}\n---\n/skills/headwaters-ai')
    } },
    agent: { spawn: async (x: any) => { spawned.push(x); return { agentId: 'a1' } } },
  }
  return { $: $ as any, spawned, store, app: () => st }
}
let day = 10
const next = () => new Date(2026, 5, day++, 9).getTime()
test('the goals are looked after once a night, only at SOME or FULL and with a goal taken', async () => {
  const w = world(), now = next()
  expect(await tendNightly(w.$, now)).toBe(true)
  expect(w.spawned[0].prompt.includes('/skills/headwaters-ai/references/tend-goals.md')).toBe(true)
  expect(await tendNightly(w.$, now + 2 * 3600_000)).toBe(false)
  const done = next()
  for (const [o, at] of [[{ trust: 'none' }, next()], [{ page: false }, next()], [{ items: [] }, next()],
    [{ items: [{ ...GOAL, status: 'proposed' }] }, next()],
    [{ items: [GOAL, { type: 'premise', key: TENDED, value: JSON.stringify({ through: new Date(done + 9e8).toISOString() }) }] }, done]] as const) {
    const v = world(o as any)
    expect(await tendNightly(v.$, at)).toBe(false)
    expect(v.spawned.length + v.store.size).toBe(0)
  }
})
test('a proposed "#handle shows ..." step is a tool; a step that only names a thing is not', () => {
  const ch = (kind: string, key: string) => ({ kind, what: key, says: [{ key, changes: [] }] }) as any
  expect(isTool(ch('new_step', '#stall-watch shows the stall has bread to sell'))).toBe(true)
  expect(isTool(ch('new_step', 'the #deck shows the plan'))).toBe(false)
  expect(isTool(ch('changed_step', '#stall-watch shows x'))).toBe(false)
})
test('a git address gives host and owner/name, without what signs in to it', () => {
  expect(repoSlug('https://user:tok_secret@github.com/Acme/shed.git')).toBe('github.com/Acme/shed')
  expect(repoSlug('git@github.com:Acme/shed.git')).toBe('github.com/Acme/shed')
  expect(repoSlug('ssh://git@host.io:2222/acme/shed')).toBe('host.io/acme/shed')
  expect(repoSlug('/local/path')).toBe(null)
})
test('the repository is offered once: not after an answer, nor when it is a feed or on a goal already, nor when GitHub cannot be read', async () => {
  const remote = 'git@github.com:Acme/shed.git'
  const shown = async (o: any) => { const w = world({ remote, ...o }); await offerRepo(w.$, true); return w.app().repo ?? null }
  expect(await shown({})).toEqual({ slug: 'github.com/Acme/shed', dir: '/w' })
  expect(await shown({ asked: ['github.com/Acme/shed'] })).toBe(null)
  expect(await shown({ things: [{ handle: 'shed', locations: [{ uri: 'https://github.com/acme/shed' }] }] })).toBe(null)
  expect(await shown({ remote: '' })).toBe(null)
  expect(await shown({ github: null })).toBe(null)
  expect(await shown({ github: { problem: 'Sign in' } })).toBe(null)
  expect(await shown({ feeds: [{ feed: 'github:acme/Shed' }] })).toBe(null)
  expect(await shown({ remote: 'git@gitlab.com:acme/shed.git' })).toBe(null)
  expect(await shown({ app: { goals: [] } })).toBe(null)
  const rows = JSON.stringify(await draw(world({ app: { page: 'home', repo: { slug: 'github.com/Acme/shed', dir: '/w' } } }).$, {} as any, 80, 'ada', 0))
  expect(rows.includes('repo-yes') && rows.includes('repo-no') && rows.includes('Acme/shed')).toBe(true)
})
