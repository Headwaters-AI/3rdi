// who speaks in 3rdI, and to whom: 3rdI is "I" and leaves its mark, the person is "you", the agent in the chat is "Agent"

/** 3rdI's mark: its logo, and what stands before anything it says */
export const MARK = '⢿⡷'
/** something 3rdI says among other things (under the map, in a box): its mark once, at the start. Never before a label, a
 *  button or a goal's own name, nor a page's own heading: the logo over it already says who speaks */
export const voice = (text: string): string => `${MARK} ${text}`

/** a text cut at each mark, which is drawn its own way */
export const runs = (text: string): { t: string; mark: boolean }[] => text.split(MARK).flatMap((t, i) => [...(i ? [{ t: MARK, mark: true }] : []), ...(t ? [{ t, mark: false }] : [])])

/** for every agent that writes goals, steps or why it proposes them */
export const WORDED = 'How to word what you write: a map is in the voice of whoever it belongs to, so goals, steps and purposes are said by them. A face says "I": "I am strong and well", "my lease is signed". A team says "we", never its own name: "We have raised our seed round". Anyone or anything else is named: "The bakery is thriving"; in a team, a step that one member makes true names that member. So an "I" you read on a map is always its owner, never you, the agent, and never 3rdI. Never write "you", "the user" or the owner\'s name in one, whatever an example elsewhere shows. Words already there stay as they are. A description, and why something is proposed, is 3rdI speaking to the person: 3rdI is "I", they are "you" ("I found the lease and two quotes in your mail"), in one or two plain sentences.'
/** a goal as its owner would say it, to show how one is written */
export const goalLike = (owner: string): string => owner.startsWith('team:') ? 'We have a home of our own' : 'My home is a calm place'
