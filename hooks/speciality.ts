// a face's speciality, in 3rdI, is its purpose without its subject. The server knows nothing of it: whoever uses
// Headwaters without 3rdI sets their own

const MAX = 80      // the server's limit for a speciality
/** "I am a baker", "You are a baker" and "Ada is a baker" are all "A baker"; one with another subject stays whole. Cut at a word */
export const specialityOf = (purpose: string, names: string[]): string => {
  const text = purpose.trim().replace(/\s+/g, ' ')
  const who = names.filter(Boolean).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
  const bare = text.replace(/^(you are|you're|you|i am|i'm|i) (?=\S)/i, '')
  const t = bare !== text || !who ? bare : text.replace(new RegExp(`^(?:${who}) is (?=\\S)`, 'i'), '')
  const s = t === text ? text : t.charAt(0).toUpperCase() + t.slice(1)
  if ([...s].length <= MAX) return s
  const cut = [...s].slice(0, MAX - 1).join('')
  return `${(cut.includes(' ') ? cut.slice(0, cut.lastIndexOf(' ')) : cut).replace(/[ ,;:.]+$/, '')}…`
}
