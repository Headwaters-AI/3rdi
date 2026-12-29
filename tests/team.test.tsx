import { expect, test } from 'claude-code/testing'
import { APP0, draw, goalsOf, NEWEST } from '../hooks/app'
import { hopper, teamOffer, whoIn } from '../hooks/hopper'

const P = (number: string, key: string, o: any = {}) => ({ type: 'premise', number, key, parent: null, role: null, truth: 'open', status: 'stated', op: null, await: null, tasked_to: null, children: [], ...o })
const STALL = 'the market stall is thriving'
const items = [P('1', 'I am strong and rested', { role: 'goal' }), P('2', STALL, { id: 'g2', role: 'goal', status: 'proposed' })] as any
const offer = { state: 'fs_h', id: 'prp_t', kind: 'create_team', offer: 'Market Stall', about: 'Runs the stall.\nInvite: ada@example.com, ben@example.com', note: null, author: null, goal: STALL, what: '', refs: [], applies: true, whyNot: null, says: [] }
const at = (o: any = {}) => ({ ...APP0, page: 'home', stage: 2, filter: 'home', free: false, working: {}, feedsLoaded: true, teams: [], next: { fs_h: { picks: [], order: [] } },
  feeds: [{ feed: 'gmail', title: 'Gmail', blurb: '', problem: null, status: 'done', phase: 3, pct: 1, note: '' }],
  faces: [{ alias: 'me', name: 'Ada', specialty: '', stateId: 'fs_h', shared: [], goals: goalsOf('fs_h', items) }], changes: { fs_h: [offer] }, ...o })
const spans = (rs: any[]): any[] => rs.flatMap(r => r.flatMap((x: any) => x.block ? spans(x.block.rows) : [x]))
const world = (a: any, fails: string[] = []) => {
  const w = { a, n: 1, kept: {} as any, ran: [] as string[][], made: false }
  const run = async (x: any) => {
    const v: string[] = (Array.isArray(x) ? x : x.argv).slice(1); w.ran.push(v)
    const no = fails.some(f => v.join(' ').includes(f)), out = (d: unknown) => ({ exitCode: 0, stdout: JSON.stringify(d), stderr: '' })
    if (no) return { exitCode: 2, stdout: JSON.stringify({ error: { message: 'HTTP 400: not now', code: 2 } }), stderr: '' }
    if (v[0] === 'group:create') { w.made = true; return out({ id: 'tm1', name: 'Market Stall' }) }
    if (v[0] === 'group:list') return out(w.made ? [{ id: 'tm1', name: 'Market Stall', kind: 'team', members: [] }] : [])
    return out({ data: [], proposals: [] })
  }
  const $: any = { plugin: { root: '/p' }, fs: { read: () => new Promise(() => undefined) }, clock: { sleep: async () => undefined }, ui: { invalidate: () => undefined, toast: () => undefined }, process: { run },
    env: { get: async () => undefined }, state: { get: async () => ({ value: w.a, version: w.n }), set: async (_: any, v: any, o: any) => { if (o?.ifVersion !== undefined && o.ifVersion !== w.n) return { isSet: false }; w.a = v; w.n++; return { isSet: true } } },
    store: { get: async (k: string, o?: any) => o?.isVersioned ? { value: w.kept[k], version: 0 } : w.kept[k], set: async (k: string, v: any) => { w.kept[k] = v; return { isSet: true } } } }
  const see = async () => spans(await draw($, { focus: async () => undefined } as any, 108, 'ada', 0, 48))
  const press = async (k: string) => { const b = (await see()).find(x => x.k === k); if (!b?.on) throw new Error(`no ${k}`); await b.on() }
  return { w, see, press, text: async () => (await see()).map(x => x.t ?? '').join('|') }
}

test('who to invite is read from the last line of what the team is for, and from what is typed', () => {
  expect(teamOffer(offer.about)).toEqual({ about: 'Runs the stall.', invite: ['ada@example.com', 'ben@example.com'] })
  expect(teamOffer('We invite: everyone to lunch')).toEqual({ about: 'We invite: everyone to lunch', invite: [] })
  expect(teamOffer(undefined)).toEqual({ about: '', invite: [] })
  expect(whoIn('Ada@Example.com, @ben <cy@example.org>; what? ada@example.com')).toEqual(['ada@example.com', 'ben', 'cy@example.org'])
})
test('a team comes right before the goal it was proposed for; where it needs a plan the goal does not wait', () => {
  const a = at(), h = { goals: a.faces[0]!.goals, changes: a.changes.fs_h, steps: [], picks: [{ goal: STALL }] } as any
  expect(hopper(h).map(e => e.eyebrow)).toEqual(['CREATE TEAM', 'CREATE GOAL'])
  expect(hopper({ ...h, working: null }).map(e => e.eyebrow)).toEqual(['CREATE GOAL', 'CREATE TEAM'])
})
test('ACCEPT makes the team, invites only who was chosen, and the goal then starts at that team', async () => {
  NEWEST.set('fs_h', 1 as any)      // the goals were read
  const { w, see, press, text } = world(at())
  expect((await text()).includes('CREATE TEAM') && !(await text()).includes('CREATE GOAL')).toBe(true)
  expect((await see()).find(x => x.input?.key?.includes('tm-about-'))!.input.value).toBe('Runs the stall.')
  expect((await text()).replace(/[|\s]+/g, ' ')).toContain('A team gives it a map of its own.')
  await press('tm-in-ada@example.com')
  await (await see()).find(x => x.input?.key?.includes('tm-to-'))!.input.submit('cy')
  expect(w.a.teamTo.prp_t).toEqual(['ada@example.com', 'cy'])
  expect(w.ran.some(v => v[0]!.startsWith('group:'))).toBe(false)
  await press('acc-prp_t')
  expect(w.ran.find(v => v[0] === 'group:create')!.slice(0, 7)).toEqual(['group:create', '--name', 'Market Stall', '--kind', 'team', '--description', 'Runs the stall.'])
  expect(w.ran.filter(v => v[0] === 'group:invite' && !v.includes('--list')).map(v => v[2])).toEqual(['ada@example.com', 'cy'])
  expect([w.a.changes.fs_h.length, w.a.error, Object.values(w.a.teamFor)]).toEqual([0, null, ['tm1']])
  await press(`spawn-fs_h-${STALL}`)
  expect(w.a.spawnPick.to).toBe('team:tm1')
})
test('a team that could not be made keeps its proposal; an invite that failed is named, and nothing is made twice', async () => {
  const x = world(at(), ['group:create'])
  await x.press('acc-prp_t')
  expect([x.w.a.changes.fs_h.length, x.w.a.busy, x.w.a.error]).toEqual([1, null, 'not now'])
  const y = world(at({ teamTo: { prp_t: ['ada@example.com'] } }), ['group:invite'])
  await y.press('acc-prp_t')
  expect(y.w.a.error).toContain('ada@example.com could not be invited')
  const z = world(at()); z.w.kept['team-made:prp_t'] = 'tm1'
  await z.press('acc-prp_t')
  expect(z.w.ran.some(v => v[0] === 'group:create')).toBe(false)
})
