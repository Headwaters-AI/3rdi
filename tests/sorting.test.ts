import { test, expect } from 'claude-code/testing'
import { shortKeys } from '../hooks/app'

test('the model sorts by C1, C2, …, never by the long keys it may rewrite', () => {
  const r = shortKeys(['mail:Sam:2026-12', 'mail:Sam:2026-1'], '### mail:Sam:2026-12 | Sam | email\nhi $& there\n\n### mail:Sam:2026-1 | Sam | email\nhello')
  expect(r.text).toBe('### C1 | Sam | email\nhi $& there\n\n### C2 | Sam | email\nhello')
  expect([...r.names]).toEqual([['C1', 'mail:Sam:2026-12'], ['C2', 'mail:Sam:2026-1']])
})
