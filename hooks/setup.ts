// Setting 3rdI up after the first payment: what is left to do, read from the account and never kept, and the places
// the agent can bring the person to. The words around it are the skill's (skills/3rdi-setup)
export type Place = 'home' | 'speciality' | 'sources' | 'live' | 'files' | 'chatgpt' | 'feeds' | 'new'
export type SetupStep = { id: string; done: boolean; now: string; place: Place }
/** what ~me and the account hold, as the CLI says it */
export type SetupRead = { monthly: boolean; specialty: string; description: string; trust: string
  sources: { waiting: number; tokens: number; compiled: number }; files: boolean; chatgpt: boolean }

export const setupSteps = (r: SetupRead): SetupStep[] => [
  { id: 'describe', place: 'speciality', done: !!r.specialty && !!r.description,
    now: `speciality: ${r.specialty ? `"${r.specialty}"` : 'none'}; description: ${r.description ? 'there' : 'none'}` },
  { id: 'compile', place: 'sources', done: !r.sources.waiting && r.sources.compiled > 0,
    now: r.sources.waiting ? `${r.sources.waiting} source texts wait (${r.sources.tokens} tokens); ${r.sources.compiled} compiled` : r.sources.compiled ? `${r.sources.compiled} compiled, none waits` : 'no source texts yet: they come from feeds and files' },
  { id: 'live', place: 'live', done: r.trust === 'some' || r.trust === 'full', now: `live: ${r.trust || 'none'}` },
  { id: 'files', place: 'files', done: r.files, now: r.files ? 'folders are connected' : 'no folder is connected' },
  // only a monthly plan can link it
  ...(r.monthly ? [{ id: 'chatgpt', place: 'chatgpt' as const, done: r.chatgpt, now: r.chatgpt ? 'linked' : 'not linked' }] : []),
]

/** the button lit at each place (several: the first that is on the page), and what the agent is told once it is shown */
export const PLACES: Record<Place, { keys: string[]; says: string; theirs?: true }> = {
  home: { keys: [], says: 'Home, their map of goals' },
  speciality: { keys: ['ed-pen-speciality'], says: "~me's card; the pen beside its speciality is lit" },
  sources: { keys: ['compile-all', 'add-source'], says: "~me's SOURCES; COMPILE ALL is lit, or ADD SOURCE when nothing waits" },
  live: { keys: ['face-trust'], says: "~me's page; the LIVE button is lit", theirs: true },
  files: { keys: ['add-folder'], says: "~me's FILES; ADD FOLDER is lit", theirs: true },
  chatgpt: { keys: ['chat-link'], says: 'My Account, LINKS; LINK CHATGPT is lit', theirs: true },
  feeds: { keys: ['home-add-feed'], says: 'Home; ADD FEED is lit', theirs: true },
  new: { keys: ['new'], says: 'Home; NEW is lit: it makes a face, a goal or a team' },
}
export const isPlace = (x: unknown): x is Place => typeof x === 'string' && Object.keys(PLACES).includes(x)

// what this account has been told: 'free' until it pays, 'due' from then until the box is answered, then 'seen'
export type Welcome = 'free' | 'due' | 'seen'
export const welcomeNext = (was: Welcome | undefined, paid: boolean): Welcome | undefined => !paid ? was ?? 'free' : was === 'free' ? 'due' : was

export const SETUP_TOOL = {
  name: 'setup', title: '3rdI set-up',
  description: 'Set-up of the 3rdI app beside this chat. Without `show`: which set-up steps of the person\'s ~me face are done and which are left. With `show`: opens that place in 3rdI for the person and lights the button that matters there, so you can say "press it, or ask me to". It presses nothing. With `chat: "done"`: closes the chat about a proposal, once the person says they are done discussing it. Use it with the 3rdi-setup skill, or whenever the person asks where something is in 3rdI.',
  inputSchema: { type: 'object', properties: { chat: { type: 'string', enum: ['done'], description: 'the person is done discussing the proposal they pressed AGENT on' }, show: { type: 'string', enum: Object.keys(PLACES), description: 'the place to open: ' + Object.entries(PLACES).map(([k, p]) => `${k} (${p.says})`).join('; ') } }, additionalProperties: false },
  searchHint: '3rdI set-up steps, show the person a button or page in 3rdI',
  isConcurrencySafe: true as const,
}
