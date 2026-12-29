import { test, expect } from 'claude-code/testing'
import { clearWeather } from '../hooks/weather'
import { clearGarden, standsAt } from '../hooks/flowers'
import { draw as drawMap } from '../hooks/blocks'
import { actsOf, chatOf, chatWord, closeChat, commandsIn, failedIn, heard, proposedIn } from '../hooks/chat'
import { loadHome, READING, APP0, AT_BOTTOM, doneInChat, draw, drew, goalsOf, launch, lively, redone, rests } from '../hooks/app'

const P = (number: string | null, key: string, o: any = {}) => ({ type: 'premise', number, key, parent: null, role: null, truth: 'open', status: 'stated', op: null, await: null, tasked_to: null, children: [], ...o })
const tree = (n: number, key: string, parts: [string, any?][]) => [P(`${n}`, key, { role: 'goal', op: 'and', children: parts.map(p => p[0]) }), ...parts.map(([k, o], i) => P(`${n}.${i + 1}`, k, { parent: key, ...o }))]
const DONE = { truth: 'proved' }, YOU = { await: 'authority' }
const items = [
  ...tree(1, 'The bakery on Elm Street is thriving', [['the lease is renewed', DONE], ['the oven is chosen', YOU], ['somebody opens every morning'], ['the quotes are compared', { tasked_to: { author: 'an agent' } }], ['the shop is painted', DONE]]),
  ...tree(2, 'I am strong and rested', [['I sleep eight hours'], ['I swim on Tuesdays', DONE], ['the knee is looked at', YOU]]),
  ...tree(3, 'The choir sings somewhere new every season', [['two venues are asked'], ['the spring date is set', YOU], ['the music is printed', DONE]]),
  P(null, 'The garden feeds us', { role: 'goal', status: 'proposed', description: 'You wrote about seeds three times.' }),
] as any
const feed = (title: string, o: any = {}) => ({ feed: title.toLowerCase(), title, blurb: '', problem: null, status: 'done', phase: 3, pct: 0, note: '', at: Date.now() + 272 * 60_000 + 5000, ...o })
const face = (goals: any[]) => ({ alias: 'me', name: 'Ada', specialty: '', stateId: 'fs_h', shared: [], goals })
const change = (o: any = {}) => ({ state: 'fs_h', id: 'prp_1', kind: 'new_step', note: null, author: null, goal: 'I am strong and rested', what: 'a walk every evening', refs: [], applies: true, whyNot: null, says: [], ...o })
const PICK = { key: 'the oven is chosen', do: 'Choose the oven', frees: 'Your agent can order it.', minutes: 5 }
const at = (o: any = {}) => ({ ...APP0, page: 'home', stage: 4, free: false, feedsLoaded: true, feeds: [feed('Gmail'), feed('Signal')], faces: [face(goalsOf('fs_h', items))],
  next: { fs_h: { picks: [PICK], order: [PICK, { goal: 'The garden feeds us' }] } }, changes: { fs_h: [change()] }, ...(AT_BOTTOM.id = o.bottom ?? null, o) })
// where the map starts: its first row of clouds
const mapAt = (t: string) => t.search(/\n[^\n]*[\u2801-\u28ff]{5}/)
const flat = (rows: any[]): string => rows.map(r => r.map((x: any) => x.block ? flat(x.block.rows) : x.input ? x.input.value : x.t).join('')).join('\n')
const spans = (rs: any[]): any[] => rs.flatMap(r => r.flatMap((x: any) => x.block ? spans(x.block.rows) : [x]))
const world = (a: any) => { const w = { a, version: 1 }; return { w, $: { state: { get: async () => ({ value: w.a, version: w.version }), set: async (_: any, v: any, o: any) => { if (o?.ifVersion !== undefined && o.ifVersion !== w.version) return { isSet: false }; w.a = v; w.version++; return { isSet: true } } } } as any } }
// `bottom`: what the person was looking at when this is drawn
const rowsOf = async (a: any, cols = 108, h = 48) => (AT_BOTTOM.id = a.bottom ?? null, draw)(world(a).$, {} as any, cols, 'ada', 0, h)
const page = async (a: any, cols?: number, h?: number) => flat(await rowsOf(a, cols, h))


// a page and a stand-in for hwai: `says` answers each command by its words
const stage = async (o: any, says: (args: string[]) => any = () => ({})) => {
  clearWeather(); clearGarden(); closeChat()
  const { w, $ } = world(at(o)), ran: string[] = [], box = { text: '' }, sent: string[] = []
  Object.assign($, { store: { set: async () => {}, get: async () => null }, ui: { invalidate: () => undefined, toast: () => {} }, clock: { sleep: async () => {} },
    prompt: { submit: async (p: any) => { sent.push(p.text); return o.refuse ? { drop: 'no' } : { text: p.text } }, fill: async (p: any) => { box.text = p.text; return { isFilled: true } }, read: async () => ({ text: box.text }) },
    process: { run: async (a: string[]) => { if (a[0] === 'sh') return { exitCode: 0, stdout: '/bin/hwai', stderr: '' }; ran.push(a.slice(1).join(' ')); return { exitCode: 0, stdout: JSON.stringify(says(a.slice(1))), stderr: '' } } } })
  const see = (now = Date.now(), tick = 0) => draw($, {} as any, 108, 'ada', tick, 48, now)
  // whatever still flew in the test before this one lands
  for (const m of [60_000, 120_000]) await see(Date.now() + m)
  clearGarden(); AT_BOTTOM.id = o.bottom ?? null
  const press = async (k: string) => spans(await see()).find(x => x.k === k)!.on()
  return { w, $, ran, box, sent, see, press, text: async (now?: number, tick?: number) => flat(await see(now, tick)), did: (cmd: string, text: string, isError = false) => doneInChat($, {} as any, cmd, { text, isError }) }
}
const lists = (props: any[] = [], its: any = items) => (a: string[]) => a[0] === 'state:proposals' ? { proposals: props } : a[0] === 'state:get' ? { data: its } : {}
const ONE = { changes: { fs_h: [change()] }, bottom: 'prp:prp_1', next: { fs_h: { picks: [], order: [] } } }
const at_ = async (s: any, k: string) => spans(await s.see()).find((x: any) => x.k === k)

test('the ghost eats in its place at the left while the agent works, and the word stays whole', () => {
  expect([0, 1, 2, 3, 4].map(chatWord)).toEqual(['ᗧ CHATTING', 'ᗧ CHATTING', 'ᗣ CHATTING', 'ᗣ CHATTING', 'ᗧ CHATTING'])
})
test('what a command does is read from its words, whatever the quoting; reading does nothing', () => {
  expect(commandsIn(`A=1 hwai x "a \\"b\\" ; c" 'd|e' && echo hi | cat`)).toEqual([['A=1', 'hwai', 'x', 'a "b" ; c', 'd|e'], ['echo', 'hi'], ['cat']])
  expect(actsOf('S=fs_h; hwai state:proposals --state-id $S --accept prp_1 --json | head')).toEqual([{ act: 'accept', id: 'prp_1' }])
  expect(actsOf('/usr/bin/hwai state:proposals --dismiss=prp_2')).toEqual([{ act: 'dismiss', id: 'prp_2' }])
  expect(actsOf('hwai state:edit "it is" --json --value x --propose "why"\nhwai state:propose --ops - --why y')).toEqual([{ act: 'propose' }, { act: 'propose' }])
  expect(actsOf(`hwai state:edit "it's done" --state-id fs_h --status verified --await none`)[0]).toEqual({ act: 'write', verb: 'edit', key: "it's done", parent: undefined, status: 'verified', waits: 'none', state: 'fs_h' })
  for (const c of ['hwai state:get --state-id fs_h', 'hwai state:proposals --json', 'echo "hwai state:delete x"', 'hwai state:edit --help', "cat <<'E' > f\nhwai state:delete \"x\"\nE\nls"]) expect(actsOf(c)).toEqual([])
  expect(proposedIn('ok\n{"result":"Proposed","proposal":{"id":"prp_9"}}\nbye')?.id).toBe('prp_9')
  expect([proposedIn('{"a":1}'), failedIn({ text: ' ›   Error: HTTP 409: no' }), failedIn({ text: 'Accepted the proposal' })]).toEqual([null, true, false])
})
test('CHAT on a proposal: once its message is sent it reads CHATTING, until END CHAT, which leaves the proposal as it is and a line not yet sent', async () => {
  const s = await stage(ONE)
  const on = (await at_(s, 'acc-prp_1')).bg
  await s.press('chat-prp_1')
  expect([s.box.text.startsWith('[3rdI discuss] ') && s.box.text.includes('prp_1'), (await s.text()).includes('CHATTING')]).toEqual([true, false])
  heard(s.box.text); s.box.text = 'and then'
  expect([(await at_(s, 'acc-prp_1')).bg === on, typeof (await at_(s, 'acc-prp_1')).on]).toEqual([false, 'function'])   // quiet, and it works
  expect([(await s.text(undefined, 4)).includes(' ᗧ CHATTING '), (await s.text(undefined, 6)).includes(' ᗣ CHATTING ')]).toEqual([true, true])
  // under the pointer, in the same cells
  const b = await at_(s, 'chat-prp_1'), over = (await s.see()).flatMap(function f(r: any): any[] { return r.flatMap((x: any) => x.block ? x.block.rows.flatMap(f) : x.reveals ?? []) }).find((x: any) => x.scope === b.scope)
  expect([over.rows[0][0].t, over.rows[0][0].t.length === b.t.length]).toEqual(['   END CHAT   '.slice(0, b.t.length), true])
  await over.rows[0][0].on()
  expect([chatOf(), s.box.text]).toEqual([null, `We're done discussing "a walk every evening". Leave the proposal as it is.\n\nand then`])
  expect([(await at_(s, 'acc-prp_1')).bg === on, (await s.text()).includes('a walk every evening'), s.ran.length]).toEqual([true, true, 0])
})
test('a message deleted or changed for another starts no chat, and pressing CHAT again writes it once', async () => {
  const s = await stage(ONE), was = await s.text(undefined, 4); await s.press('chat-prp_1')
  const once = s.box.text; await s.press('chat-prp_1'); expect(s.box.text).toBe(once)
  heard('what is the weather'); expect([chatOf(), await s.text(undefined, 4) === was]).toEqual([null, true])
  heard(once); expect(chatOf()?.id).toBe('prp:prp_1')
})
test('accepted in the chat: the box goes at once and its ghost from the flower; nothing is written twice', async () => {
  const s = await stage(ONE, lists()); await s.press('chat-prp_1'); heard('prp_1')
  await s.did('hwai state:proposals --accept prp_1 --state-id fs_h --json', '{"result":"Accepted the proposal (a new step): its changes are written."}')
  expect([chatOf(), s.w.a.changes.fs_h.length, s.ran.some(x => x.includes('--accept'))]).toEqual([null, 0, false])
  const t = Date.now(); await s.see(t); expect(lively(t)).toBe(true)
  expect((await s.text(t + 60)).includes('a walk every evening')).toBe(false)
  for (let k = 1; k < 60; k++) await s.see(t + k * 300)
  expect((await s.text(t + 20_000)).includes('a walk every evening')).toBe(false)
})
test('rejected in the chat it goes at once; one that failed stays, and what is true is read again', async () => {
  const prop = { id: 'prp_7', kind: 'new_step', goal: { key: 'I am strong and rested' }, ops: [{ op: 'add', item: { key: 'a walk every evening' } }] }
  const s = await stage({ ...ONE, changes: { fs_h: [change({ id: 'prp_7' })] }, bottom: 'prp:prp_7' }, lists([prop])); await s.press('chat-prp_7'); heard('prp_7')
  await s.did('hwai state:proposals --accept prp_7', 'Error: HTTP 409: Not accepted', true)
  expect([s.w.a.changes.fs_h.map((x: any) => x.id), chatOf()?.id]).toEqual([['prp_7'], 'prp:prp_7'])
  await s.did('hwai state:proposals --dismiss prp_7', 'Dismissed the proposal (a new step); its history keeps it.')
  await s.see(); expect([s.w.a.changes.fs_h, chatOf(), lively()]).toEqual([[], null, true])
})
test('its wording changed in the chat: the same box, place and flower, still being discussed', async () => {
  const s = await stage({ ...ONE, bottom: 'prp:prp_4', changes: { fs_h: [change({ id: 'prp_4' }), change({ id: 'prp_2', what: 'swim more' })] } }, lists()); await s.press('chat-prp_4'); heard('prp_4')
  const x = standsAt('prp:prp_4'), n = (await s.see()).length
  await s.did('hwai state:add "a walk every morning" "not yet" --propose "you asked" --json', JSON.stringify({ result: 'Proposed', proposal: { id: 'prp_3', kind: 'new_step', goal: { key: 'I am strong and rested' }, ops: [{ op: 'add', item: { key: 'a walk every morning' } }] } }))
  await s.did('hwai state:proposals --dismiss prp_4', 'Dismissed the proposal (a new step)')
  const t = await s.text()
  expect([t.includes('a walk every morning'), t.includes('a walk every evening'), t.includes('CHATTIN') || t.includes('HATTING'), standsAt('prp:prp_3') === x, chatOf()?.id, (await s.see()).length === n]).toEqual([true, false, true, true, 'prp:prp_3', true])
  expect(s.w.a.changes.fs_h.map((q: any) => q.id)).toEqual(['prp_3', 'prp_2'])
})
test('a proposed goal reworded shows its new words; taken in the chat it goes on the map', async () => {
  const as = (key: string, status = 'proposed') => items.map((x: any) => x.key === 'The garden feeds us' ? { ...x, id: 'prem_g', key, status, ...(status === 'stated' ? { number: '4' } : {}) } : x)
  let now = as('The garden feeds us')
  const s = await stage({ changes: { fs_h: [] }, next: { fs_h: { picks: [], order: [] } }, faces: [face(goalsOf('fs_h', now as any))], bottom: 'goal:prem_g' }, a => lists([], now)(a))
  await s.press('chat-prop-fs_h-The garden feeds us'); heard('"The garden feeds us"')
  now = as('The garden feeds the street')
  await s.did('hwai state:edit "The garden feeds us" --key "The garden feeds the street" --state-id fs_h', '{"result":"ok"}')
  const t = await s.text(); expect([t.includes('The garden feeds the street'), chatOf()?.id]).toEqual([true, 'goal:prem_g'])
  now = as('The garden feeds the street', 'stated')
  await s.did('hwai state:edit "The garden feeds the street" --status stated --state-id fs_h', '{"result":"ok"}')
  expect([chatOf(), s.w.a.faces[0].goals.some((g: any) => g.proposed), s.ran.some(x => x.includes('--status stated'))]).toEqual([null, false, false])
})
test('what else it writes on the map meanwhile sends a ghost from CHAT; the box stays and the chat goes on', async () => {
  const s = await stage({ ...ONE, changes: { fs_h: [change({ id: 'prp_5' })] }, bottom: 'prp:prp_5' }, lists([{ id: 'prp_5', kind: 'new_step', goal: { key: 'I am strong and rested' }, ops: [{ op: 'add', item: { key: 'a walk every evening' } }] }])); await s.press('chat-prp_5'); heard('prp_5')
  const rows = await s.see(), row = rows.findIndex((r: any) => flat([r]).includes('CHAT') && flat([r]).includes(' ✕ '))
  await s.did('hwai state:edit "I sleep eight hours" --value "since May" --state-id fs_h', '{"result":"ok"}')
  const t = Date.now(), rs = await s.see(t), rs2 = await s.see(t + 40), ghost = rs2.findIndex((r: any) => r.some((x: any) => /^[ᗣᗧ] $/.test(x.t) && x.fg === '#c8ff37'))
  expect([rs.length === rows.length, ghost > row - 3 && ghost <= row, chatOf()?.id, flat(rs2).includes('a walk every evening')]).toEqual([true, true, 'prp:prp_5', true])
})
test('UNBLOCK: its CHAT is yellow; unblocked in the chat, the ghost goes from its button and the box is answered', async () => {
  const done = items.map((x: any) => x.key === 'the oven is chosen' ? { ...x, truth: 'proved', await: null } : x)
  const s = await stage({ changes: { fs_h: [] }, bottom: 'step:the oven is chosen' }, lists([], done)), b = await at_(s, 'home-unblock')
  expect([b.t, b.bg]).toEqual([' ᗣ CHAT ', '#c8ff37'])
  await s.press('home-unblock'); heard(s.box.text)
  expect([s.box.text.startsWith('[3rdI unblock] I want to discuss "the oven is chosen"'), (await at_(s, 'home-unblock')).t, (await at_(s, 'home-unblock')).bg]).toEqual([true, ' ᗧ CHATTING ', '#c8ff37'])
  // a note on it is no answer
  const rows = await s.see(), row = rows.findIndex((r: any) => flat([r]).includes(' CLEAR '))
  await s.did('hwai state:edit "the oven is chosen" --state-id fs_h --value "the blue one" --status verified --await none --said "yes"', '{"result":"ok"}')
  expect([chatOf(), Object.keys(s.w.a.homeCleared)]).toEqual([null, ['fs_h the oven is chosen']])
  const t = Date.now(); await s.see(t); const mid = await s.see(t + 40)
  expect([mid.findIndex((r: any) => r.some((x: any) => /^[ᗣᗧ] $/.test(x.t) && x.fg === '#c8ff37')) >= row - 3, flat(mid).includes('Choose the oven')]).toEqual([true, false])
  for (let k = 1; k < 60; k++) await s.see(t + k * 300)
  expect((await s.text(t + 20_000)).includes('Choose the oven')).toBe(false)
})

test('a redraw leaves room for a press: a pause after each, longer than it took', () => {
  drew(1000, 1060); expect([rests(1061), rests(1239), rests(1241)]).toEqual([true, true, false])
})
test('at the next tick only the rows a ghost is on are made again; a flower is a few pieces, not one for each dot', async () => {
  const y = goalsOf('fs_h', items)[0]!, lines = [0, 2, 4, 6].map(tick => drawMap(y.nodes, 60, 24, { tick }).lines), kept = lines[0]!.filter((l, i) => lines.every(q => q[i] === l)).length
  expect([kept >= 16, kept < 24]).toEqual([true, true])
  const s = await stage(ONE), fl = spans(await s.see()).filter(x => x.k?.startsWith('fl-prp:prp_1'))
  expect([fl.length > 0 && fl.length <= 10, fl.some(x => [...x.t].length > 1)]).toEqual([true, true])
})

test('two accepted one after the other: the first being saved, or refused, does not end the second', async () => {
  const s = await stage(ONE, lists()); await s.press('acc-prp_1')
  const t = Date.now(); await s.see(t); await s.see(t + 900)
  expect([s.ran.some(x => x.includes('--accept prp_1')), (await s.text(t + 900)).includes('a walk every evening'), lively(t + 900)]).toEqual([true, false, true])
  const t2 = t + 20_000; await s.see(t2); await s.see(t2 + 10_000); await s.see(t2 + 20_000); expect(lively(t2 + 20_000)).toBe(false)
  launch('x', 'fs_h', 'I am strong and rested', 'redo', t2 + 20_000, 'settled'); redone(false, {}); expect(lively(t2 + 20_000)).toBe(true)
  redone(false); expect(lively(t2 + 20_000)).toBe(false)
})

test('a flower pressed brings its proposal; pressed again, what was there before comes back', async () => {
  const three = { fs_h: [change(), change({ id: 'prp_2', what: 'swim more' }), change({ id: 'prp_3', what: 'stretch at noon' })] }, order = [{ proposal: 'prp_1' }, { proposal: 'prp_2' }, { proposal: 'prp_3' }]
  const s = await stage({ changes: three, bottom: 'prp:prp_1', next: { fs_h: { picks: [], order } } })
  const tap = async (id: string) => { await s.see(); await spans(await s.see(Date.now() + 5000)).find(x => x.k?.startsWith(`fl-prp:${id}-`))!.on() }
  const box = async () => { const t = await s.text(); return ['a walk every evening', 'swim more', 'stretch at noon'].filter(w => t.includes(w)) }
  await tap('prp_2'); expect(await box()).toEqual(['swim more'])
  await tap('prp_2'); expect(await box()).toEqual(['a walk every evening'])
  await tap('prp_1'); expect(await box()).toEqual(['a walk every evening'])                         // its own, never brought: it stays
  await tap('prp_2'); await tap('prp_3'); await tap('prp_3'); expect(await box()).toEqual(['a walk every evening'])   // by way of another
})

test('after login the proposals are read beside the goals, once, and the loader ends even when that read fails', async () => {
  for (const fails of [false, true]) {
    const s = await stage({ faces: [], changes: undefined }, a => a[0] === 'face:list' ? [{ alias: 'me', name: 'Ada', state: { id: 'fs_h' }, trust: 'some' }] : a[0] === 'state:proposals' ? (fails ? 'no' : { proposals: [] }) : a[0] === 'state:get' ? { data: items } : a[0] === 'me:inbox' ? { changes: [{ state_id: 'fs_h', goal: { key: 'I am strong and rested' } }] } : {})
    await loadHome(s.$ as any, {} as any).catch(() => undefined)
    for (let k = 0; k < 50 && READING.size; k++) await Promise.resolve()
    const at = (w: string) => s.ran.findIndex(x => x.startsWith(w))
    expect([at('state:proposals') > 0, at('state:proposals') < at('state:get') + 2, READING.size]).toEqual([true, true, 0])
  }
})
const chatName = (key: string) => key === 'chat-prp_1' ? 'a walk every evening' : 'The garden feeds us'
test('before joining, CHAT leaves only its box lit, with END CHAT and what to do; nothing else can be pressed until it ends', async () => {
  const free = { free: true, begun: ['fs_h'], awakenNo: true, working: { fs_h: 'I am strong and rested' } }
  for (const [o, key, name] of [[{ ...ONE, ...free }, 'chat-prp_1', 'UPDATE GOAL'],
    [{ ...free, begun: [], changes: { fs_h: [] }, next: { fs_h: { picks: [], order: [] } }, faces: [face(goalsOf('fs_h', items.slice(-1)))], bottom: null }, 'chat-prop-fs_h-The garden feeds us', 'CREATE GOAL']] as any[]) {
    const s = await stage(o), before = spans(await s.see()).filter(x => x.k || x.input).length
    expect(before > 3).toBe(true)
    s.box.text = 'half a thought'; await s.press(key)
    // sent at once, and what they were typing stays
    expect([s.sent.length, s.sent[0]!.startsWith('[3rdI discuss] '), s.box.text]).toEqual([1, true, 'half a thought'])
    const rows = await s.see(undefined, 0), t = flat(rows)
    expect(spans(rows).filter(x => x.k || x.input || x.scope || x.reveals).map(x => x.k)).toEqual(['chat-end'])
    expect([t.includes(`${name} ᗧ`), flat(await s.see(undefined, 2)).includes(`${name} ᗣ`), t.replace(/[║\s]+/g, ' ').includes('Your agent has your message and will answer in the chat. Ask it anything, or tell it what to change.'), /ACCEPT|EDIT|CHATTING| ✕ /.test(t.split('╔').pop()!)]).toEqual([true, true, true, false])
    const end = spans(rows).find(x => x.k === 'chat-end')!
    const line = spans([rows.find((r: any) => flat([r]).includes(`${name} ᗧ`))!]).find(x => x.t === 'ᗧ')!, body = rows.slice(rows.findIndex((r: any) => flat([r]).includes('END CHAT.')) + 1, rows.findIndex((r: any, i: number) => i > rows.findIndex((q: any) => flat([q]).includes('END CHAT.')) && flat([r]).includes('╚')))
    expect([end.t, end.bg === line.fg, new Set(spans(body).filter(x => x.t.trim() && !/[║═]/.test(x.t)).map(x => x.fg)).size]).toEqual([' END CHAT ', true, 1])
    // its flower and stem keep their colour, and only they do
    const at0 = rows.findIndex((r: any) => flat([r]).includes('╔')), lime = (r: any[]) => r.filter((x: any) => x.t.trim() && x.fg === end.bg || x.fg === '#cbc8c7').length
    expect([rows.slice(at0 - 6, at0).some((r: any) => r.some((x: any) => x.t === '│' && !/^#(3|4|5)/.test(x.fg))), rows.slice(at0 - 6, at0).reduce((n: number, r: any) => n + lime(r), 0) > 0, rows.slice(0, at0 - 6).reduce((n: number, r: any) => n + lime(r), 0)]).toEqual([true, true, 0])
    await end.on()
    // the agent is told at once too
    expect([s.sent.slice(1), s.box.text, chatOf(), s.ran.length, spans(await s.see()).filter(x => x.k || x.input).length]).toEqual([[`We're done discussing "${chatName(key)}". Leave the proposal as it is.`], 'half a thought', null, 0, before])
  }
  // refused: the box is as it was
  const no = await stage({ ...ONE, ...free, refuse: true }); await no.press('chat-prp_1')
  expect([chatOf(), spans(await no.see()).some(x => x.k === 'chat-end')]).toEqual([null, false])
})
test('before joining, CHAT on a step blocked on the person only writes the message: their words are the answer', async () => {
  const s = await stage({ free: true, begun: ['fs_h'], awakenNo: true, working: { fs_h: 'The bakery on Elm Street is thriving' }, changes: { fs_h: [] }, bottom: 'step:the oven is chosen' })
  await s.press('home-unblock'); const draft = s.box.text, says = async () => (await s.text()).replace(/[║\s]+/g, ' ')
  expect([s.sent.length, draft.startsWith('[3rdI unblock] '), (await says()).includes("I've drafted a message to your agent. Add notes to it, or just hit return.")]).toEqual([0, true, true])
  // ended before it is sent: the message is taken back, what they typed stays
  s.box.text = `${draft}my note`; await s.press('chat-end'); expect([s.box.text, chatOf(), s.sent.length]).toEqual(['my note', null, 0])
  await s.press('home-unblock'); expect(heard(s.box.text, true)).toBe(true)
  expect((await says()).includes('Your agent has your message')).toBe(true); await s.press('chat-end')
  // another message sent instead: CHAT's was given up
  await s.press('home-unblock'); expect([heard('[3rdI] something of its own'), heard('hello', true)]).toEqual([false, true])
  expect(spans(await s.see()).some(x => x.k === 'chat-end')).toBe(false)
})
