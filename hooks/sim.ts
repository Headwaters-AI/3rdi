// YOUR STATE, simulated: an example goal that virtual models work on. Pure data: no `$`.
// Each virtual model works through its queue of premises; people and conditions hold others.
// Four to seven are always at work and two or three things are always waited on.
import type { BlockNode } from './blocks'

export const LOOP = 200
export const WAIT = '#ffb852'

type Vm = { id: string; color: string }
export const VMS: Vm[] = [
  { id: '@you~me:maestro-1/gpt-6.3-astra', color: '#c9a7ff' },
  { id: '@you~eng:maestro-1/claude-opus-5-5', color: '#54a0ff' },
  { id: '@acme~cfo:maestro-1/clef-flash', color: '#feca57' },
  { id: '@studio~designer:maestro-1/jev-latest', color: '#ff7ab6' },
  { id: '@firm~counsel:maestro-1/gpt-6-luna', color: '#a3e048' },
  { id: '@acme~sales:maestro-1/grok-4.7', color: '#ff9f43' },
  { id: '@team~recruiter:maestro-1/glm-5-2', color: '#2ed8a7' },
]

// a queue per virtual model: when it starts, then [premise, how long] one after another
const QUEUES: Array<[number, Array<[string, number]>]> = [
  [0, [['1.1.1.1', 30], ['1.1.1.3', 25], ['1.2.1', 45], ['1.11.2', 35], ['1.8.1', 65]]],
  [0, [['1.10.1.1', 35], ['1.10.1.2', 25], ['1.10.1.3', 25], ['1.10.3', 30], ['1.10.4', 40], ['1.10.5', 45]]],
  [0, [['1.1.2', 55], ['1.3.2', 45], ['1.7.1', 35], ['1.7.3', 65]]],
  [0, [['1.1.1.2', 55], ['1.10.2', 60], ['1.10.6', 85]]],
  [0, [['1.3.1', 60], ['1.3.3', 50], ['1.13.2.1', 40], ['1.13.2.2', 50]]],   // the counsel's face predicts the SAFE; counsel signs later
  [0, [['1.6.1', 50], ['1.6.2', 60], ['1.2.3', 70]]],
  [20, [['1.11.3.1', 50], ['1.12.2.1', 50], ['1.12.2.2', 40], ['1.12.1.1', 40]]],
]
// premises a person must sign once their face has predicted yes (999: not within the loop)
const SIGNED: Record<string, number> = { '1.3.3': 999, '1.1.3': 150 }
// true from the start
const GIVEN = ['1.11.1.1', '1.5.1', '1.13.1', '1.12.2.3', '1.9']

type N = { number: string; key: string; op?: 'and' | 'or'; goal?: boolean; also?: string }
const NODES: N[] = [
  { number: '1', key: 'acme launches and closes its seed', op: 'and', goal: true },
  { number: '1.1', key: 'the deck is final', op: 'and' },
  { number: '1.1.1', key: '#deck drafted', op: 'and' },
  { number: '1.1.1.1', key: 'the story outlined' },
  { number: '1.1.1.2', key: 'the slides designed' },
  { number: '1.1.1.3', key: 'the market sized' },
  { number: '1.1.2', key: 'the numbers hold up' },
  { number: '1.1.3', key: 'your advisor approves #deck' },
  { number: '1.2', key: 'the lead investor is in the room', op: 'or' },
  { number: '1.2.1', key: 'a warm intro to the lead' },
  { number: '1.2.2', key: 'cold outreach to twenty funds' },
  { number: '1.2.3', key: 'a demo day slot' },
  { number: '1.2.4', key: 'an angel syndicate' },
  { number: '1.3', key: 'the company is ready to raise', op: 'and' },
  { number: '1.3.1', key: 'incorporation filed' },
  { number: '1.3.2', key: 'the cap table is clean' },
  { number: '1.3.3', key: 'counsel approves the SAFE' },
  { number: '1.3.4', key: '#dataroom is ready' },
  { number: '1.4', key: 'the lead signs the term sheet' },
  { number: '1.5', key: 'a target list', op: 'and' },
  { number: '1.5.1', key: 'fifty funds researched' },
  { number: '1.5.2', key: 'their partners mapped' },
  { number: '1.6', key: 'the first customers sign', op: 'and' },
  { number: '1.6.1', key: 'three design partners' },
  { number: '1.6.2', key: 'a paid pilot' },
  { number: '1.6.3', key: 'a case study published' },
  { number: '1.7', key: 'a financial model', op: 'and' },
  { number: '1.7.1', key: 'a revenue plan' },
  { number: '1.7.2', key: 'a hiring plan' },
  { number: '1.7.3', key: 'burn under budget' },
  { number: '1.8', key: 'references lined up', op: 'or' },
  { number: '1.8.1', key: 'two customer references' },
  { number: '1.8.2', key: 'an advisor reference' },
  { number: '1.9', key: 'the round is sized' },
  { number: '1.10', key: 'the product is live', op: 'and' },
  { number: '1.10.1', key: '#app passes its tests', op: 'and' },
  { number: '1.10.1.1', key: 'unit tests pass' },
  { number: '1.10.1.2', key: 'end-to-end tests pass' },
  { number: '1.10.1.3', key: 'a load test holds' },
  { number: '1.10.2', key: '#site is published' },
  { number: '1.10.3', key: 'onboarding tested with ten users' },
  { number: '1.10.4', key: 'billing works end to end' },
  { number: '1.10.5', key: '#app is in the store' },
  { number: '1.10.6', key: '#docs are written' },
  { number: '1.10.7', key: 'a security review passes' },
  { number: '1.11', key: 'the team is in place', op: 'and' },
  { number: '1.11.1', key: 'a designer on board', op: 'or' },
  { number: '1.11.1.1', key: '@studio~designer contracted' },
  { number: '1.11.1.2', key: 'a full-time designer hired' },
  { number: '1.11.2', key: 'roles written up' },
  { number: '1.11.3', key: 'an engineer hired', op: 'or' },
  { number: '1.11.3.1', key: 'a referral hire' },
  { number: '1.11.3.2', key: 'a job post hire' },
  { number: '1.12', key: 'the go-to-market is ready', op: 'and' },
  { number: '1.12.1', key: 'support is ready', op: 'and' },
  { number: '1.12.1.1', key: 'a help center' },
  { number: '1.12.1.2', key: 'an on-call rota' },
  { number: '1.12.2', key: 'the launch is planned', op: 'and' },
  { number: '1.12.2.1', key: 'the launch post written' },
  { number: '1.12.2.2', key: 'a press list' },
  { number: '1.12.2.3', key: 'a launch date set' },
  { number: '1.12.3', key: 'pricing is set', op: 'and' },
  { number: '1.12.3.1', key: 'the plans priced' },
  { number: '1.12.3.2', key: 'checkout tested' },
  { number: '1.12.4', key: 'a beta list of two hundred' },
  { number: '1.13', key: 'the basics are in place', op: 'and' },
  { number: '1.13.1', key: 'analytics wired' },
  { number: '1.13.2', key: 'the legal pages are up', op: 'and' },
  { number: '1.13.2.1', key: 'terms of service' },
  { number: '1.13.2.2', key: 'a privacy policy' },
]

// every task its own color: the premise, the virtual models on it and their ghosts all wear it
const TASK_COLORS = ['#ff6b6b', '#ff9f43', '#feca57', '#a3e048', '#2ed8a7', '#4cc9d6', '#54a0ff', '#7d7bff', '#c9a7ff', '#ff7ab6',
  '#f368e0', '#ffb8b8', '#9be7ff', '#c7ecee', '#badc58', '#e056fd']
export type Active = { vm: Vm; on: string; color: string }
export type Waiting = { what: string; kind: string; on: string }

export function stateAt(tick: number) {
  const t = tick % LOOP
  const truth = new Map<string, BlockNode['truth']>()
  const sprite = new Map<string, { glyph: string; color: string }>()
  const color = new Map<string, string>()
  const active: Active[] = []
  let task = 0
  for (const n of GIVEN) truth.set(n, 'proved')
  QUEUES.forEach(([from, q], i) => {
    const vm = VMS[i]!
    let at = from
    q.forEach(([n, takes], j) => {
      const hue = TASK_COLORS[task++ % TASK_COLORS.length]!
      const end = at + takes
      const start = at
      at = end
      if (t >= end) {
        const signed = SIGNED[n]
        if (signed !== undefined && t < signed) truth.set(n, 'waits')
        else truth.set(n, 'proved')
      } else if (t >= start) {
        truth.set(n, 'working'); color.set(n, hue); sprite.set(n, { glyph: tick % 2 ? 'ᗣ' : 'ᗧ', color: hue }); active.push({ vm, on: n, color: hue })
      } else if (j === 0) sprite.set(n, { glyph: 'ᗣ', color: hue })   // summoned, not started
    })
  })
  // the advisor is asked once the deck and its numbers are done
  const deckDone = ['1.1.1.1', '1.1.1.2', '1.1.1.3', '1.1.2'].every(n => truth.get(n) === 'proved')
  if (deckDone) truth.set('1.1.3', t >= SIGNED['1.1.3']! ? 'proved' : 'waits')
  const testing = truth.get('1.10.3') === 'working' || truth.get('1.10.3') === 'proved'
  // held by a condition (ten testers) until its task starts: waiting too
  if (!testing) truth.set('1.10.3', 'waits')
  truth.set('1.4', 'waits')

  // parents: AND needs every child, OR any one
  for (let i = NODES.length - 1; i >= 0; i--) {
    const n = NODES[i]!
    if (!n.op) continue
    const kids = NODES.filter(k => (k.number.startsWith(`${n.number}.`) && k.number.split('.').length === n.number.split('.').length + 1) || k.also === n.number)
    const ts = kids.map(k => truth.get(k.number) ?? 'open')
    const done = n.op === 'or' ? ts.includes('proved') : ts.every(x => x === 'proved')
    truth.set(n.number, done ? 'proved' : 'open')
  }

  const waiting: Waiting[] = []
  if (!testing) waiting.push({ what: 'ten testers sign up', kind: 'condition', on: '1.10.3' })
  if (truth.get('1.1.3') === 'waits') waiting.push({ what: 'your advisor reads #deck', kind: 'person', on: '1.1.3' })
  if (truth.get('1.3.3') === 'waits') waiting.push({ what: 'counsel signs off on the SAFE', kind: 'person', on: '1.3.3' })
  waiting.push({ what: 'the lead signs the term sheet', kind: 'person', on: '1.4' })

  const nodes: (BlockNode & { also?: string })[] = NODES.map(n => ({
    number: n.number, key: n.key, truth: truth.get(n.number) ?? 'open', fill: 0, op: n.op ?? null,
    goal: n.goal, also: n.also, sprite: sprite.get(n.number), color: color.get(n.number),
  }))
  return { nodes, active, waiting, proved: NODES.filter(n => truth.get(n.number) === 'proved').length, total: NODES.length }
}
