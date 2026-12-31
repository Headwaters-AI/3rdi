// a premise as the map draws it (hooks/blocks.ts BlockNode)
export type BlockNode = { number: string; key: string; truth: 'proved' | 'working' | 'open' | 'predicted' | 'waits' | 'waiting' | 'refuted'; fill: number
  sprite?: { glyph: string; color: string }; op?: 'and' | 'or' | null; value?: string; color?: string; goal?: boolean
  /** a message an agent drafted for it (hwai feed:send): its pointer, never its text */
  draft?: string }
export type FeedRow = {
  /** the face has this feed: only its sign-in or its reading can be missing */
  linked?: boolean; feed: string; title: string; blurb: string; problem: string | null
  status: 'new' | 'skipped' | 'connected' | 'running' | 'paused' | 'done' | 'disabled' | 'error'; phase: number; pct: number; note: string
  /** the note says something the person pressed did not work: shown as an error, until dismissed or the next note */
  failed?: boolean
  /** the read worked, and what it brought could not be turned into goals */
  unwritten?: boolean
  /** findings the last sync wrote to the state, for the goal step's note */
  found?: number
  /** what this sync has found so far, in words: shown until the goals made from it are there */
  bears?: string
  /** the same, kept when the feeds are read again: which boxes show the goal step */
  hits?: number
  /** when the sync now running began */
  since?: number
  /** connected, and its sync is due: the background check pulls it */
  due?: boolean
  /** what agents may do with it on this machine (read, drafts, full), and what it can be */
  mode?: string; modes?: string[]
  /** the accounts it holds on this computer, for a feed with several, and whether it reads each (hwai feed:accounts) */
  accounts?: { id: string; name: string; read: boolean; texts?: number; in?: string; main?: boolean }[]   // texts: what one left out had brought in, still on the face; in: an address of that account; main: the one of its addresses that is surely the person's
  /** what agents may do to the goals with what it shows: ask, settle or edit (hwai feed:goals) */
  goals?: string
  /** how often it is synced, in seconds (its premise's TTL; hwai feed:every) */
  every?: number
  /** the goal what it brings is about, when the person chose one */
  goal?: { key: string; state: string } | null
  /** the last sync's summary, kept while the next sync's time shows beside the buttons */
  summary?: string
  /** when it syncs next ("Next sync in 5h 59m."), or that it is due */
  next?: string
  /** that time, in ms */
  at?: number | null }
/** a folder the Files feed reads, with its own settings: what agents may do in it and to the goals from it */
export type Folder = { path: string; mode: string; goals: string }
/** a change proposed to a goal that exists (hwai state:proposals): accepted, it is written; dismissed, it is not */
export type Change = { state: string; id: string; kind: string; note: string | null; author: string | null
  /** the first premise it changes, or adds a part to: where it is on the map */
  at?: string
  goal: string | null; what: string; refs: string[]; applies: boolean; whyNot: string | null
  /** a proposal held in your own state for another state (a team's): that state's id */
  target?: string | null
  /** set when it is a consolidation: the goal, and the tree it takes in (moved there, or new) */
  broad?: { into: string; isNew: boolean; about: string | null; parts: { key: string; depth: number; isNew: boolean }[] } | null
  /** for each op, the premise and what each change does in words (#2578) */
  says: { key: string | null; changes: { what: string; text: string }[]
    /** when it marks the step done: why, to be read after "because" */
    because?: string }[]
  /** a task proposal: the step to work on and what to do */
  task?: { key: string; prompt: string | null }
  /** it would give the state its purpose */
  purpose?: boolean
  /** an offer (a feed, face or team for a goal): what is offered, in a line, then more about it */
  offer?: string; about?: string }
/** a #thing a state's premises name: where it lives (a URL or a path on this machine) */
export type Thing = { handle: string; uri: string | null; label: string | null; keys: string[] }
export type Wait = { what: string; on: string; kind: 'you' | 'env' | 'test'; test?: string; who?: string; from?: string
  /** when the step last changed (ISO) */
  at?: string }
export type GoalInfo = { state: string; key: string; number: string; premises: number; tasks: number; waiting: number; achieved: boolean
  realized: number; description: string; nodes: BlockNode[]
  /** its lasting id, the same after a rename */
  id?: string
  /** when it or any of its steps last changed (ISO): lists put the most recent first */
  updated?: string
  /** proposed by an agent from the feeds: nobody works on it until the person spawns it */
  proposed: boolean
  /** who wrote it (a feed signs its proposals feed:<id>), and the sources it was read from (file:// URIs) */
  by?: string | null; refs?: string[]
  /** a proposed goal's parts, waiting with it: sub-goals, conditions and questions (ask), by depth */
  parts?: { key: string; ask: boolean; depth: number }[]; active: { who: string; on: string; color: string }[]
  /** blocked: what needs the person now */
  waits: Wait[]
  /** the state's purpose: how many goals it has */
  purpose?: number
  /** those goals, each as if it stood alone */
  goals?: GoalInfo[]
  /** waiting: what needs someone else, or the person but not before `from` */
  later: Wait[] }
/** one of the few things worth asking the person for: the step, what to do, and what it sets free */
// `minutes` is the agent's own estimate, for ranking: never shown to the person
export type Help = { key: string; do: string; frees: string; minutes?: number; cost?: string; needs?: string }
/** a step blocked on the person, as `hwai state:leverage` gives it */
export type Ask = { key: string; score: number; closes: string[]; frees: string[]; hands_over: { key: string; steps: number } | null; goals: { key: string }[] }
export type Hit = { alias: string; owner: string; name: string; specialty: string; description: string; fit?: number }
export type FaceInfo = { alias: string; name: string; specialty: string; stateId: string | null; shared: string[]; published?: boolean; goals: GoalInfo[]
  /** the face's tags (hwai face:edit --tag) */
  tags?: string[]
  /** what the list already says of it, so opening it draws at once: its description, attributes and lock */
  description?: string; attributes?: Record<string, string>; locked?: boolean
  /** how far agents may rely on it (none, some, full); absent until it is known */
  trust?: string }
// a team (a group of kind "team"): its faces, shared with its members, and the states it owns with their goals
export type TeamFace = { uid: string; alias: string; mine: boolean }
export type TeamInfo = { id: string; name: string; description?: string | null; faces: TeamFace[]
  members?: number   // the accounts that put a face on it
  users?: { username: string | null; manager: boolean; faces: string[] }[]   // each member and the face ids it brought
  states: { id: string; name: string | null }[]; goals: GoalInfo[]
  invite?: { id: string; by: string | null } | null   // you are invited and have not joined
  manager?: boolean                                    // you manage it: you may invite
  invites?: { id: string; to: string }[] }             // its open invites (manager only)
/** the FACES home's filter: any of these visibilities, and any of these tags (each group empty: no condition) */
export type FaceFilter = { vis: ('private' | 'shared' | 'public')[]; tags: string[]; without?: boolean }  // without: the tags chosen are left out
export type Source = { id: string; type: 'document' | 'thread'; title: string; from: string; kind: string; tokens: number; status: string; pct: number
  answered: 'compile' | 'delete' | null
  style?: boolean }  // style material a feed sync stored: it shapes how the face writes and is never compiled on its own
// a part's installed and newest versions, with the notes of each release between them, newest first
// the Headwaters skill on this machine: its folder, whether Claude Code installed it as a plugin, and whether it has what 3rdI's agents read
export type SkillAt = { dir: string; plugin: boolean; ready: boolean; have?: string; latest?: string }
export type UpdPair = { have: string; latest: string; notes?: { version: string; headline: string; items: string[]; full: string[] }[] }
// what 3rdI does when something becomes blocked on the person or a goal is proposed (kept across sessions)
export type Alerts = { notify: boolean; chime: boolean }
export type App = {
  page: 'about' | 'feeds' | 'home' | 'account' | 'join'
  /** the way in: 0 about you, 1 a first feed, 2 done */
  stage: number
  /** the account has never paid (absent until the account says) */
  free?: boolean | null
  /** JOIN: the plans, the payment page of the one chosen, then linking ChatGPT */
  join?: { step: 'plans' | 'pay' | 'link'; plan?: PlanId; url?: string | null; /** the plan the account is on once paid, whichever was chosen here */ got?: string; /** what they pressed that a plan opens, when that brought them here */ tried?: string } | null
  /** proposed goals rejected in this session; states where an agent has finished a task; ~me's own offer turned down */
  rejected?: number; begun?: string[]; awakenNo?: boolean; metMe?: string[]
  /** states whose person accepted a proposal that needs a plan and was taken to JOIN; whose first goal was accepted in 3rdI */
  joined?: string[]; fresh?: string[]
  /** paid for the first time: the welcome is due, or its steps have begun and are not over. `lit`: the button the agent points at (the first of these on the page) */
  welcome?: 'due' | 'begun' | null; lit?: string[] | null
  /** bringing ~me to life (hooks/awake.ts): the step they are on, LIVE as chosen there, the agents left out, and what the
   *  first texts are paid from */
  awake?: { step: 'hello' | 'purpose' | 'slogan' | 'feeds' | 'learn' | 'live' | 'wake'; trust?: string; off?: string[]; means?: { unlimited: true } | { limit: number; left: number; resets?: string | null; credits?: { usd: number; per: number; on: boolean } } | { usd: number; per: number } | null } | null
  /** its first texts are being compiled, or are in; 'met' once they have been told. Absent until it is read */
  woke?: 'waking' | 'awake' | 'met' | null
  /** when an agent was sent to look for the first move on ~me's map; 1 once that is over, found or not */
  moved?: number
  /** an agent finished the first task while 3rdI was open */
  finished?: boolean
  /** signing in: the account is asked which set-up step it is on, and no step is drawn until it answers */
  entering?: boolean
  /** the account could not be read as it opened: which step it is on is not known, and no step is drawn */
  unread?: boolean
  about: { name: string; age: string; gender: string }
  // trust, fidelity and tests: absent until the face is read (hwai face:get)
  face: { specialty: string; description: string; attributes: Record<string, string>; locked?: boolean; trust?: string; fidelity?: number | null; tests?: number } | null
  faceBox?: 'trust' | 'fidelity' | 'purpose' | null   // the box open under the opened face's card (SHARE has its own)
  /** the open face's settings box (the gear): lock, delete (asked twice) */
  faceSettings?: { alias: string; tab?: 'details' | 'tags' | 'teams' | 'admin'; confirmDelete?: boolean; edit?: boolean } | null
  feeds: FeedRow[]
  /** the feed list has been read at least once */
  feedsLoaded?: boolean
  stateId: string | null
  goals: GoalInfo[]
  /** the goal opened: found by its key in its state (a number moves when an earlier goal goes); the number is the fallback */
  open: { state: string; number: string; key?: string } | null
  /** each state's #things: where each lives, and the premises that name it */
  things?: Record<string, Thing[]>
  /** for each state, what helps most now: an agent's choice (picks), or the calculated order (asks) */
  next?: Record<string, { picks?: Help[]; asks?: Ask[]; order?: { key?: string; proposal?: string; goal?: string }[] }>
  /** states whose account has never paid: the one goal it works on, null before it is chosen (#2840) */
  working?: Record<string, string | null>
  /** Home: where its map has been moved to (none: its biggest goal in the middle), how close it is
   *  looked at, and what is open of its feeds */
  homeAt?: { x: number; y: number } | null; homeZoom?: number; homeFeed?: string | null; homeFeeds?: boolean
  /** steps taken off Home with CLEAR (state and key), each with when the step had last changed: a later change
   *  brings it back. Kept in the store, so a restart does not */
  homeCleared?: Record<string, string>
  selected: string | null
  sources: Source[]
  filter: 'goals' | 'home' | 'faces' | 'teams' // the map of ~me's goals (goals, an older saved value, reads as home), the faces, or the teams
  filterOpen?: boolean              // the goals tab's filter showing its three choices
  faceFilter?: Record<string, 'all' | 'blocked' | 'open' | 'achieved'>  // each face's own goals filter, on its GOALS tab
  topFilterOpen?: boolean           // the top row's filter showing its two choices
  addGoal?: boolean                 // the goals tab's ADD GOAL box is open
  /** MERGE on a proposal: find the goal, then where in it the proposal goes (the agent's suggestion, or
   *  browsed by hand from the goal down), then it is placed there */
  merge?: { ek: string; step: 'find' | 'suggest' | 'pick'; goal?: string; at?: string;
    suggestion?: { number: string; why: string; same?: boolean } | null; thinking?: boolean } | null
  /** a team being made from a proposal: who is invited, by proposal */
  teamTo?: Record<string, string[]>
  /** the team made for a goal, by the goal's lasting id: its ACCEPT starts there */
  teamFor?: Record<string, string>
  asking?: string | null            // the proposal whose ✕ was pressed: DISMISS is asked in its place
  spawnPick?: { ek: string; to: string | null } | null   // SPAWN's box: the proposal, and where it goes ('face' or team:<id>), none until chosen
  mergeQ?: string                   // what is typed in MERGE's search: the goals and their parts that match every word
  faces: FaceInfo[]
  /** what waits on the person across every face, from one `state:inbox` read: the band and the alerts read it */
  inbox?: { blocked: InboxItem[]; proposed: InboxItem[]; changes?: InboxItem[] } | null
  openFace: string | null
  /** ADD FEED open: the feeds not yet connected, each with Connect */
  addFeed?: boolean
  /** ABOUT's film, open under the top row (before joining) */
  film?: boolean
  /** the connectors this session has (MCP servers), as ADD FEED lists them: read when it opens */
  connectors?: { server: string; name: string; source: string; signedIn: boolean }[]
  addFilter?: string
  // updates (hooks/update.ts): the installed and newest CLI and 3rdI, when they were last checked, the update
  // running, and the versions whose banner was put away with Later
  /** 3rdI opened above the prompt: its move to the side is under way or did not work, or the person wants it where it is */
  dock?: 'moving' | 'failed' | 'no' | null
  /** the repository this session is in, offered to a goal until answered */
  repo?: { slug: string; dir: string } | null
  /** GitHub, one feed for each repository (github:<owner>/<repo>): what this machine lacks to read it, and the
   *  picker in ADD FEED: open, the person's repositories, the one picked, and the goal it is for */
  github?: { problem: string | null; open?: boolean; repos?: { repo: string; private: boolean }[] | null; error?: string | null
    pick?: string | null; goal?: { key: string; state: string } | null } | null
  upd?: { cli: UpdPair | null; mod: UpdPair | null; skill?: SkillAt | null; checked: number
    busy: string | null; error: string | null; restart: boolean; later: string | null; notesOpen?: boolean }
  goalTyped?: boolean                  // ADD GOAL's field holds something, so Add is live
  addMode?: string | null              // the mode picked for a feed being connected (before #2578)
  trustPick?: string | null            // the feed (or 'folder') whose trust is being chosen before CONNECT
  forget?: string | null               // the account whose texts DELETE was pressed for, asked once more: `<feed> <id>`
  addLeft?: { feed: string; ids: string[] } | null   // the accounts of it not to be read, unticked before it is connected
  addTrust?: string | null             // the trust chosen for it: none, some or full
  folderPick?: string | null           // a folder picked, waiting for its trust and CONNECT
  modePick?: string | null             // the feed whose mode choices are open
  addPick?: string | null              // the feed picked from + ADD FEED, shown first with Connect
  /** the face item being edited in place (name, age, gender, speciality, description, attr-<key>) */
  editing?: string | null
  /** how tall the field being edited has grown, in rows */
  editRows?: number | null
  /** bumped to draw an edit field again after its text was cut to its line */
  editGen?: number
  /** the opened source text's text differs from what was loaded */
  sourceDirty?: boolean
  /** a source text opened from the face page: its text (null while it loads), and for a thread the face's speaker */
  openSource?: { id: string; type: 'document' | 'thread'; title: string; text: string | null; speaker: string | null
    /** a thread's messages as they stand (text holds them as loaded, to tell a change) */
    msgs?: { name: string; me: boolean; text: string }[]
    /** one being written in 3rdI, not yet uploaded; a document's kind (medium) */
    new?: boolean; medium?: string | null } | null
  /** closing the opened source text with changes not saved: asking to save or discard them */
  confirmLeave?: boolean
  /** + Add source was pressed: the file's path, the medium picked, and what it is doing */
  addSource?: { step: 1 | 2 | 3 | 4 | 5 | 6; medium: string | null; type: 'document' | 'thread' | null
    perspective: 'first-person' | 'third-person' | null; title: string; path: string; from: 'file' | 'editor' | null
    content: string | null; msgs: { name: string; me: boolean; text: string }[]; compile: 'now' | 'later' | null; busy: string | null } | null
  /** the tab shown on an opened face: its goals, source texts, details or feeds */
  faceTab?: 'goals' | 'sources' | 'feeds' | 'files'
  /** the account page's tab; none until the account is read, which picks the one it opens on */
  accountTab?: AccountTab | null
  filePaths?: string[]                 // the folders and files the Files feed reads (feed:paths)
  folders?: Folder[]                   // the same, each with its own settings (feed:status)
  /** each state's changes proposed and not yet accepted, by state id */
  changes?: Record<string, Change[]>
  fileBusy?: string | null             // a folder being added or removed: what is happening
  tagsEdit?: string | null             // the face whose EDIT TAGS box is open
  pages?: Record<string, number>      // the page shown of each long list (faces, a face's source texts)
  facesFilter?: FaceFilter             // the FACES home's filter, kept across sessions
  filterPop?: boolean                  // its FILTER box open
  tagModePop?: boolean                 // its Any / None of these choice open
  /** Delete all was pressed: asking to delete every source text not yet compiled, or cancel */
  confirmDeleteAll?: boolean
  confirmLogout?: boolean
  /** SEARCH at the top of home: what was searched, your faces the server matched, and faces that fit it */
  search?: { q: string; busy: boolean; faces: Hit[] | null; fit: Hit[] | null; fitBusy?: boolean } | null
  newFace?: boolean                 // + NEW FACE: a face being made, at the top of home
  teams?: TeamInfo[]                // the account's teams, read with home
  // NEW: what to make, FACE, GOAL or TEAM; for a goal, whose (a face's alias or team:<id>); for a team, its name and faces
  newPick?: { kind: 'pick' | 'goal' | 'team'; owner?: string; faces?: string[]; busy?: string | null; error?: string | null } | null
  editTeams?: { alias: string; busy?: string | null; error?: string | null } | null  // a face's EDIT TEAMS box
  /** the team opened with its N MEMBERS + button, its tab, and its settings box (the gear) */
  openTeam?: string | null
  teamTab?: 'goals' | 'users'
  teamSettings?: { id: string; confirmDelete?: boolean; edit?: string; confirmRemove?: string } | null  // edit: the username whose row is open
  teamJoin?: { id: string; aliases: string[] } | null   // an invited team: the faces picked to join it with
  teamAdd?: string | null   // the team whose ADD USER box is open
  teamAct?: { id: string; open?: boolean; busy?: string | null; error?: string | null; note?: string | null } | null  // a team's INVITE row, or (id '') JOIN WITH CODE
  /** the list of speakers under + MESSAGE is open */
  addMsg?: boolean
  /** the + DETAIL list is open */
  addDetail?: boolean
  /** the open SHARE box: for one face, the face and its state, each published or not and shared with whom */
  share?: { alias: string; sid: string | null; open: boolean; adding: 'face' | 'state' | null; busy: string | null; confirm?: 'face' | 'state' | null
    face: { published: boolean; with: string[] }; state: { published: boolean; with: string[] } | null } | null
  /** the open goal's map view: zoom (1 fits) and the pan offset, in cells of the zoomed drawing */
  zoom?: { z: number; x: number; y: number } | null
  mapping: boolean
  /** the subagent mapping goals now, by its id; cleared when it is no longer running */
  mappingId?: string | null
  /** goals and questions before the goal agent started, to say what it added */
  mapBase?: { goals: number; asks: number } | null
  /** whose goals that agent writes, since when, from which feeds (and how much each brought); its status, and when
   *  to ask again whether to go on waiting */
  mapFor?: { face: string; sid: string; since: number; feeds: [string, number][]; status?: string; ask?: number } | null
  /** the faces (by alias) whose proposals are shown on Home */
  propsOpen?: string[]
  error: string | null
  account: Record<string, unknown> | null
  busy: string | null
  prev: App['page'] | null
  /** system notifications and a chime, off until the person turns them on */
  alerts?: Alerts
}
export type PlanId = 'connect' | 'pro'
export type AccountTab = 'usage' | 'links' | 'credits' | 'settings'
export type Screen = 'login' | 'signup' | 'app'
export type Field = 'username' | 'email' | 'password'
export type SignupForm = { username: string; email: string; password: string }

declare module 'claude-code' {
  interface PluginState {
    '3rdi': {
      screen: Screen
      checked: Partial<Record<Field, string>>
      inField: Field | null
      ringOn: string | null
      anim: number
      fast: number
      gen: Partial<Record<Field, number>>
      busy: string | null
      serverError: string | null
      signin: string | null   // the link that approves a login, while one waits
      me: string | null
      app: App
      /** where a goal's page was served in this session (hooks/view.ts) */
      view: { port: number; token: string } | null
    }
  }
}

/** one line of the inbox: a premise blocked on the person, or a proposed goal (number null) */
// face is null for a step of a team's own goals, which names its team instead
export interface InboxItem { face: string | null; team?: string; state: string; number: string | null; key: string; goal: { number: string | null; key: string }
  /** a proposed change: who proposed it (a feed signs feed:<id>) */
  author?: string | null }
