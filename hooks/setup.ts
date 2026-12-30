// Setting 3rdI up after the first payment: what is left to do, read from the account and never kept, and the places
// the agent can bring the person to. The words around it are the skill's (skills/3rdi-setup)
export type Place = 'home' | 'awaken' | 'speciality' | 'sources' | 'live' | 'files' | 'chatgpt' | 'feeds' | 'new'
export type SetupStep = { id: string; done: boolean; now: string; place: Place }
/** what ~me holds, as the CLI says it: the line on its card, its feeds, what else it reads, how live it is, and its texts */
export type SetupRead = { line: string; feeds: string[]; learns: string[]; trust: string; sources: { waiting: number; tokens: number; started: number } }

// the five steps that bring ~me to life (awake.ts); the page they are on is `awaken`
export const setupSteps = (r: SetupRead): SetupStep[] => [
  { id: 'purpose', place: 'awaken', done: !!r.line, now: r.line ? `the line on its card: "${r.line}"` : 'no purpose and no slogan' },
  { id: 'feeds', place: 'awaken', done: r.feeds.length > 1, now: r.feeds.length ? `connected: ${r.feeds.join(', ')}` : 'no feed is connected' },
  { id: 'learn', place: 'awaken', done: r.learns.length > 0, now: r.learns.length ? `read: ${r.learns.join(', ')}` : 'no agent sessions and no folder are read' },
  { id: 'live', place: 'awaken', done: r.trust === 'some' || r.trust === 'full', now: `live: ${r.trust || 'none'}` },
  { id: 'wake', place: 'awaken', done: r.sources.started > 0, now: `${r.sources.started} source texts compiled or on their way; ${r.sources.waiting} wait (${r.sources.tokens} tokens)` },
]
/** those left. None once ~me is awake: what was passed over then has its own place in 3rdI */
export const setupLeft = (xs: readonly SetupStep[] | undefined): string[] => !xs || xs.find(x => x.id === 'wake')?.done ? [] : xs.filter(x => !x.done).map(x => x.id)

/** the button lit at each place (several: the first that is on the page), and what the agent is told once it is shown */
export const PLACES: Record<Place, { keys: string[]; says: string; theirs?: true }> = {
  home: { keys: [], says: 'Home, their map of goals' },
  awaken: { keys: [], says: "the steps that bring ~me to life, at the first one left: the person fills them in", theirs: true },
  speciality: { keys: ['ed-pen-speciality'], says: "~me's card; the pen beside its speciality is lit" },
  sources: { keys: ['compile-all', 'add-source'], says: "~me's SOURCES; COMPILE ALL is lit, or ADD SOURCE when nothing waits" },
  live: { keys: ['face-trust'], says: "~me's page; the LIVE button is lit", theirs: true },
  files: { keys: ['add-folder'], says: "~me's FILES; ADD FOLDER is lit", theirs: true },
  chatgpt: { keys: ['chat-link'], says: 'My Account, LINKS; LINK CHATGPT is lit', theirs: true },
  feeds: { keys: ['home-add-feed'], says: 'Home; ADD FEED is lit', theirs: true },
  new: { keys: ['new'], says: 'Home; NEW is lit: it makes a face, a goal or a team' },
}
export const isPlace = (x: unknown): x is Place => typeof x === 'string' && Object.keys(PLACES).includes(x)

// where this account is, kept across restarts and sign-ins: 'free' until it pays, 'due' until BEGIN is pressed on the
// welcome, 'begun' while ~me's steps are open, then 'seen'
export type Welcome = 'free' | 'due' | 'begun' | 'seen'
export const welcomeNext = (was: Welcome | undefined, paid: boolean): Welcome | undefined => !paid ? was ?? 'free' : was === 'free' ? 'due' : was

export const SETUP_TOOL = {
  name: 'setup', title: '3rdI set-up',
  description: 'Set-up of the 3rdI app beside this chat. Without `show`: which set-up steps of the person\'s ~me face are done and which are left. With `show`: opens that place in 3rdI for the person and lights the button that matters there, so you can say "press it, or ask me to". It presses nothing. With `chat: "done"`: closes the chat about a proposal, once the person says they are done discussing it. Use it with the 3rdi-setup skill, or whenever the person asks where something is in 3rdI.',
  inputSchema: { type: 'object', properties: { chat: { type: 'string', enum: ['done'], description: 'the person is done discussing the proposal they pressed AGENT on' }, show: { type: 'string', enum: Object.keys(PLACES), description: 'the place to open: ' + Object.entries(PLACES).map(([k, p]) => `${k} (${p.says})`).join('; ') } }, additionalProperties: false },
  searchHint: '3rdI set-up steps, show the person a button or page in 3rdI',
  isConcurrencySafe: true as const,
}
