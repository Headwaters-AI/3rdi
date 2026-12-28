import { expect, test } from 'claude-code/testing'

const pane = (placement: 'inline' | 'dock') => ({ plugin: '3rdi', component: 'Pane', requestId: '3rdi', surface: 'terminal',
  props: { title: '3rdi', isFocused: true, bodyColumns: 100, placement, scroll: { offset: 0, bodyRows: 26 }, view: {} } }) as const
const page = async (ui: any): Promise<string> => { let p = ''; for (let i = 0; i < 6 && !/LOGIN|NOT NOW/.test(p); i++) p = (await ui.findAll({ type: 'Text' })).map((x: any) => JSON.stringify(x)).join(' '); return p }

// a session signed out; `ran`: the commands 3rdI ran, `kept`: its store, `said`: what it asked the agent
function world(on: any, kept: Record<string, unknown> = {}) {
  const ran: string[] = [], said: string[] = []
  on('command.register', () => ({ value: { command: '3rdi' } })); on('tool.register', () => ({ value: { tool: 'mcp__3rdi__setup' } }))
  on('clock.sleep', () => ({ value: undefined }))
  on('ui.toast', () => ({ value: undefined })); on('ui.focus', () => ({})); on('env.get', () => ({ value: undefined }))
  on('store.get', (_: unknown, e: any) => ({ value: kept[e.key] })); on('store.set', (_: unknown, e: any) => { kept[e.key] = e.value; return { value: undefined } })
  on('store.delete', (_: unknown, e: any) => { delete kept[e.key]; return { value: undefined } })
  on('session.start', (_: unknown, e: any) => ({ cwd: e.cwd }))
  on('process.run', () => ({ value: { exitCode: 2, stdout: '', stderr: 'Error: Not logged in', isStdoutTruncated: false, isStderrTruncated: false } }))
  on('command.run', (_: unknown, e: any) => { ran.push(`${e.command} ${e.args}`.trim()); return { text: 'Could not switch renderer: tmux' } })
  on('ui.open', (_: unknown, e: any) => { ran.push(`open ${e.id}`); return { value: { isPlaced: true } } })
  on('prompt.submit', (_: unknown, e: any) => { said.push(e.text); return { text: e.text } })
  return { ran, said, kept }
}
const settle = async () => { for (let i = 0; i < 200; i++) await Promise.resolve() }
const start = { cwd: '/work', surface: 'terminal', isInteractive: true, source: 'startup' } as any

test('beside the chat: the first screen, nothing about the side', async ($: any, on) => {
  world(on); await $.session.start(start)
  const ui = await $.ui.mount(pane('dock') as any)
  expect(await page(ui)).toMatch(/LOGIN/)
  expect(await page(ui)).not.toMatch(/MOVE IT/)
})
test('above the prompt: MOVE IT runs /tui fullscreen, and when that does not work the agent is asked once', async ($: any, on) => {
  const w = world(on); await $.session.start(start)
  const ui = await $.ui.mount(pane('inline') as any)
  const p = await page(ui); expect(p).toMatch(/MOVE IT/); expect(p).not.toMatch(/LOGIN/)
  await ui.press({ key: 'side-move' })
  expect(w.ran).toEqual(['tui fullscreen'])
  expect(w.said.length).toBe(1)
  expect(w.said[0]).toMatch(/Could not switch renderer: tmux/)
  expect(w.kept['dock.reopen']).toBe(undefined)
})
test('above the prompt: NOT NOW goes on to the first screen, and it is remembered', async ($: any, on) => {
  const w = world(on); await $.session.start(start)
  const ui = await $.ui.mount(pane('inline') as any)
  await ui.press({ key: 'side-no' })
  expect(await page(ui)).toMatch(/LOGIN/)
  expect(w.kept['dock.dismissed']).toBe(true)
})
test('after the restart 3rdI opens itself, once, in the session that was moved', async ($: any, on) => {
  const w = world(on, { 'dock.reopen': { at: Date.now(), cwd: '/other' } }); await $.session.start(start)
  await settle()
  expect(w.ran).toEqual([])
  w.kept['dock.reopen'] = { at: Date.now(), cwd: '/work' }
  await $.session.start(start); await settle()
  expect(w.ran).toEqual(['open 3rdi'])
  expect(w.kept['dock.reopen']).toBe(undefined)
})
