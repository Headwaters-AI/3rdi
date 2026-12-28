import { test, expect } from 'claude-code/testing'
import { cut, g, pad, width, wrap } from '../hooks/app'

const S = ['The lease is renewed', '🍞🥐🧁🍰🎂🍩🍪🥧🍫🍬', '👩‍👩‍👧‍👦 family 👩‍👩‍👧‍👦', 'heart ❤️ and gear ⚙️', '🇫🇷🇯🇵 flags', 'パン屋は毎朝六時に開いている', 'Cafe\u0301 cre\u0300me', 'Bakery 🍞 パン屋 opens']
test('text with emoji, joined emoji, flags, Japanese or accents is cut by the columns it takes', () => {
  for (const s of S) for (let n = 1; n <= 30; n++) {
    expect(width(pad(g(s), n))).toBe(n)
    const [a, b] = cut(s, n)
    expect([a + b, width(g(a)) <= n]).toEqual([s, true])
    if (n > 1) {
      const ls = wrap(s, n)
      expect(ls.every(l => width(g(l)) <= n)).toBe(true)
      expect(ls.join('').replace(/ /g, '')).toBe(s.replace(/ /g, ''))
    }
  }
})
