import { test, expect } from 'claude-code/testing'
import { clearGarden, growing, KINDS, kindOf, leftFrom, petals, roomFor, standsAt, tend, type Plant } from '../hooks/flowers'

const ps = (n: number, o: Partial<Plant> = {}): Plant[] => Array.from({ length: n }, (_, i) => ({ id: `prp:${i}`, color: '#c8ff37', mark: 'ᗣ', ...o }))
const none = new Set<string>(), T = 1_000_000
const here = (t: number) => new Set(petals(t).map(p => p.id))
test('every kind is a picture of its own, and proposals differ in kind and in which way they face', () => {
  for (const k of KINDS) { expect([k.bud.length, k.bloom.length]).toEqual([6, 12]); expect(k.bud.every(r => r.length === 6) && k.bloom.every(r => r.length === 10)).toBe(true)
    expect(k.bloom.slice(4, 8).every(r => r.slice(4, 6) === '..')).toBe(true) }     // room for the mark
  const looks = new Set(ps(60).map(p => JSON.stringify(kindOf(p.id))))
  expect(looks.size).toBe(8)
  expect(kindOf('prp:7')).toEqual(kindOf('prp:7'))
})
test('nineteen at most, none over another, all of them inside the pane', () => {
  for (const w of [108, 80, 50]) {
    clearGarden(); tend('s', ps(40), new Set(['prp:35']), w, T)
    const at = petals(T), ids = [...here(T)]
    expect([ids.length, ids.includes('prp:35'), roomFor(108)]).toEqual([roomFor(w), true, 19])
    expect(at.every(p => p.x >= 0 && p.x < w && p.row >= 0 && p.row < 3)).toBe(true)
    expect(new Set(at.map(p => `${p.row}:${p.x}`)).size).toBe(at.length)
  }
})
test('the one that belongs in the middle stands there, on any width, whatever else waits', () => {
  for (const w of [108, 90, 61, 50]) {
    clearGarden(); tend('s', [...ps(30), { id: 'own', color: '#b08d7a', mark: '♥', mid: true }], new Set(['prp:0']), w, T)
    expect([Math.abs(standsAt('own')! - (w - 1) / 2) <= 1, roomFor(w) % 2]).toEqual([true, 1])
  }
  // and stays when the others go
  tend('s', [{ id: 'own', color: '#b08d7a', mark: '♥', mid: true }], none, 50, T + 9000); expect(here(T + 12000)).toEqual(new Set(['own']))
})
test('one that comes in sprouts, one that is answered wilts and goes; the others stay where they are', () => {
  clearGarden(); tend('s', ps(5), new Set(['prp:0']), 108, T)
  const was = ps(5).map(p => standsAt(p.id))
  expect(growing(T)).toBe(false)
  tend('s', ps(6), new Set(['prp:0']), 108, T + 100)
  expect([growing(T + 150), petals(T + 150).filter(p => p.id === 'prp:5').every(p => p.row === 2), growing(T + 3000)]).toEqual([true, true, false])
  tend('s', ps(6).slice(1), new Set(['prp:1']), 108, T + 4000)
  expect([leftFrom(), growing(T + 4500), petals(T + 4500).some(p => p.id === 'prp:0' && p.there)]).toEqual([was[0], true, false])
  expect(petals(T + 4500).find(p => p.id === 'prp:1' && p.bold)?.ch).toBe('ᗣ')
  tend('s', ps(6).slice(1), new Set(['prp:1']), 108, T + 7000)
  expect([here(T + 7000).has('prp:0'), growing(T + 7000)]).toEqual([false, false])
  expect(ps(5).slice(1).map(p => standsAt(p.id))).toEqual(was.slice(1))
})
test('with more waiting than fit, the next one sprouts where one went; one that could not be saved is back at once', () => {
  clearGarden(); tend('s', ps(25), none, 108, T)
  const slot = standsAt('prp:3'), rest = ps(25).filter(p => p.id !== 'prp:3')
  tend('s', rest, none, 108, T + 100); expect(here(T + 200).has('prp:19')).toBe(false)
  tend('s', rest, none, 108, T + 2500); expect([standsAt('prp:19'), growing(T + 2600)]).toEqual([slot, true])
  tend('s', rest.slice(1), none, 108, T + 5000); tend('s', rest, none, 108, T + 5300)
  expect(petals(T + 5300).filter(p => p.id === 'prp:0').every(p => p.there)).toBe(true)
})
