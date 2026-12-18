import { test, expect } from 'claude-code/testing'
import { draw } from '../hooks/blocks'
import { stateAt, LOOP } from '../hooks/sim'

// The state slide's map: at least two tasks are always under way, each with its figure on the map
// (the list beside it names only those), at the sizes a pane gives it.
test('at least two tasks show on the map in every frame', () => {
  for (const [w, h] of [[60, 24], [90, 36]] as const) for (let t = 0; t < LOOP; t += 4) {
    const s = stateAt(t)
    const on = new Set(draw(s.nodes, w, h).lines.flat().filter(g => g.sprite && g.text.trim()).map(g => g.node))
    expect(s.active.filter(a => on.has(a.on)).length).toBeGreaterThanOrEqual(2)
    expect(s.waiting.length).toBeGreaterThanOrEqual(2)
  }
})
