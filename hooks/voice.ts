// who speaks in 3rdI, and to whom: 3rdI is "I" and leaves its mark, the person is "you", the agent in the chat is "Agent"

/** 3rdI's mark: its logo, and what stands before anything it says */
export const MARK = '⢿⡷'
/** something 3rdI says: its mark once, at the start (never before a label, a button or a goal's own name) */
export const voice = (text: string): string => `${MARK} ${text}`

/** a bold text in runs, so that the mark in it stays regular: in bold its dots close up and it loses its shape */
export const runs = (text: string): { t: string; mark: boolean }[] => text.split(MARK).flatMap((t, i) => [...(i ? [{ t: MARK, mark: true }] : []), ...(t ? [{ t, mark: false }] : [])])

/** for every agent that writes goals, steps or why it proposes them */
export const WORDED = 'How to word what you write: goals and steps speak to whoever the map belongs to. In the state of the person\'s ~me face that is the person, as "you": "You are strong and well", "your lease is signed", never "I", "my", "the user" or their name, whatever an example elsewhere shows. In a team\'s state use names, never "you". So a "you" you read in a ~me state is always the person it belongs to, never you, the agent. Words already there stay as they are. A description, and why something is proposed, is 3rdI speaking to them: 3rdI is "I", they are "you" ("I found the lease and two quotes in your mail"), in one or two plain sentences.'
