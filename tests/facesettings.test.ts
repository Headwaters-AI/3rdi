import { test, expect } from 'claude-code/testing'
import { APP0, draw } from '../hooks/app'
const f = { alias: 'ada', name: 'Ada', stateId: 'fs_x', goals: [], tags: ['work'], shared: [], groups: [], mine: true, visibility: 'private', specialty: '', description: '' }
const page = async (o: any = {}, cols = 72, face: any = {}) => {
  const a = { ...APP0, stage: 4, page: 'home', openFace: 'ada', stateId: 'fs_m', faces: [f], teams: [],
    about: { name: 'Ada', age: '', gender: '' }, face: { specialty: 'counting', description: 'She counts.', attributes: { location: 'London' }, ...face }, ...o }
  const rows = await draw({ state: { get: async () => ({ value: a, version: 1 }), set: async () => ({}) }, store: { get: async () => undefined } } as any, {} as any, cols, 'ada', 0) as any[]
  const text = (r: any[]): string[] => { const b = r.find(s => s.block); return b ? r.filter(s => s.block).flatMap(s => s.block.rows.flatMap(text)) : [r.map(s => s.t ?? '').join('')] }
  return { t: rows.flatMap(text).join('\n'), j: JSON.stringify(rows), rows }
}
test('the face page has no DETAILS tab; FACE SETTINGS opens on it', async () => {
  const shut = await page()
  expect(shut.t.includes('DETAILS') || shut.t.includes('She counts.')).toBe(false)
  const open = await page({ faceSettings: { alias: 'ada' } })
  expect(/DETAILS\s+TAGS\s+TEAMS\s+ADMIN/.test(open.t)).toBe(true)
  expect(open.t.includes('She counts.') && open.t.includes('London')).toBe(true)
  expect(open.t.includes('Lock') || open.t.includes('Delete')).toBe(false)
})
test('each tab shows only its own; a locked face opens on ADMIN, where Unlock is', async () => {
  const at = async (tab: string, o: any = {}) => (await page({ faceSettings: { alias: 'ada', tab, ...o } })).t
  expect((await at('tags')).includes('work')).toBe(true)
  expect((await at('tags', { edit: true })).includes('New tag')).toBe(true)
  expect((await at('teams')).includes('is on no team')).toBe(true)
  const admin = await at('admin')
  expect(admin.includes('LOCK') && admin.includes('DELETE') && !admin.includes('She counts.')).toBe(true)
  expect((await page({ faceSettings: { alias: 'ada' } }, 72, { locked: true })).t.includes('UNLOCK')).toBe(true)
})
test('nothing in the box is wider than the pane', async () => {
  for (const cols of [52, 72, 110]) for (const tab of ['details', 'tags', 'teams', 'admin']) {
    const { t } = await page({ faceSettings: { alias: 'ada', tab } }, cols)
    expect(Math.max(...t.split('\n').map(l => [...l].length)) <= cols).toBe(true)
  }
})
