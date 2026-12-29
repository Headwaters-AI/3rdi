import { test, expect } from 'claude-code/testing'
import { APP0, loadHome } from '../hooks/app'
import { specialityOf } from '../hooks/speciality'

test('a purpose is a speciality without its subject', () => {
  const of = (p: string) => specialityOf(p, ['Ada Lovelace', 'Ada', 'me'])
  expect(['You are a baker', 'you are a baker', 'Ada is a baker', 'Ada Lovelace is a baker', 'I am a baker', "You're a baker"].map(of)).toEqual(Array(6).fill('A baker'))
  expect(of('You build places where people gather')).toBe('Build places where people gather')
  // another subject, a word that only starts alike, and a name that would be a pattern
  expect(['The town sings', 'Your home is calm', 'Adair is a baker'].map(of)).toEqual(['The town sings', 'Your home is calm', 'Adair is a baker'])
  expect(specialityOf('A.B is a baker', ['A.B'])).toBe('A baker')
  const long = of(`You are ${'good bread '.repeat(12)}`)
  expect([[...long].length <= 80, long.endsWith('bread…') || long.endsWith('good…')]).toEqual([true, true])
})

test('each read of the faces writes a purpose\'s speciality once: after a change, never for a locked face or one without a purpose, nor again when refused or kept a little differently', async () => {
  const goal = (key: string, o: any = {}) => ({ type: 'premise', number: '1', key, parent: null, role: 'goal', truth: 'open', status: 'stated', op: null, await: null, tasked_to: null, children: [], ...o })
  const states: Record<string, any[]> = {
    fs_a: [goal('You are a baker', { purpose: true })], fs_b: [goal('the oven is hot')], fs_c: [goal('Cy is a sailor', { purpose: true })],
    fs_d: [goal('Dot is a singer', { purpose: true })], fs_e: [goal('You are a poet', { purpose: true, status: 'proposed', number: null })] }
  const spec: Record<string, string> = { a: 'bread', b: 'bread', c: 'boats', d: 'songs', e: 'words' }, wrote: string[] = []
  let kept = ''       // what the server adds to the text it is sent
  const say = (a: string[]): any => {
    if (a[0] === 'face:list') return Object.keys(spec).map(k => ({ alias: k, name: { a: 'Ada', c: 'Cy', d: 'Dot' }[k] ?? k, specialty: spec[k], state: { id: `fs_${k}` }, trust: 'some', read_only: k === 'c' }))
    if (a[0] === 'state:get') return { data: states[a[a.indexOf('--state-id') + 1]!] ?? [] }
    if (a[0] === 'face:edit') { wrote.push(`${a[1]}: ${a[3]}`); if (a[1] === 'd') return null; spec[a[1]!] = a[3]! + kept; return {} }
    return a[0] === 'face:get' ? { trust: 'some' } : null
  }
  let v: any = { ...APP0, page: 'home', stage: 4, feedsLoaded: true }
  const $ = { state: { get: async () => ({ value: v, version: 1 }), set: async (_: any, x: any) => { v = x; return { isSet: true } } }, store: { get: async () => undefined, set: async () => undefined },
    clock: { sleep: async () => undefined, after: async () => undefined }, env: { get: async () => undefined }, ui: { invalidate: () => undefined, toast: () => undefined, status: () => undefined },
    process: { run: async (a: string[]) => { if (a[0] === 'sh') return { exitCode: 0, stdout: '/bin/hwai', stderr: '' }; const got = say(a.slice(1)); return got ? { exitCode: 0, stdout: JSON.stringify(got), stderr: '' } : { exitCode: 1, stdout: '', stderr: 'no' } } } } as any
  const read = () => loadHome($, {} as any).catch(() => undefined)
  await read(); expect(wrote.splice(0).sort()).toEqual(['a: A baker', 'd: A singer'])
  expect(v.faces.find((f: any) => f.alias === 'a').specialty).toBe('A baker')
  await read(); expect(wrote).toEqual([])
  states.fs_a = [goal('You are a miller', { purpose: true })]
  await read(); expect(wrote.splice(0)).toEqual(['a: A miller'])
  kept = '.'; states.fs_a = [goal('You are a potter', { purpose: true })]
  await read(); await read(); await read()
  expect([wrote, spec.a]).toEqual([['a: A potter'], 'A potter.'])
})
