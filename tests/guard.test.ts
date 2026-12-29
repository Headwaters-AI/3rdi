import { test, expect } from 'claude-code/testing'
import { personOnly } from '../hooks/chat'

test('an agent may not send a draft or choose what agents may do, however the command is written', () => {
  for (const c of ['hwai feed:release outbox://mac/1', 'cd x && hwai feed:release a', 'hwai --json feed:release a', '/opt/homebrew/bin/hwai feed:release a', '"hwai" feed:release a', 'HOME=/tmp hwai feed:release a',
    'npx -y @headwaters-ai/cli feed:release a', 'node bin/run.js feed:release a', 'env X=1 hwai feed:mode mail full', 'hwai feed:mode mail drafts', 'hwai feed:connect mail --trust full', 'hwai feed:connect mail --mode=drafts',
    'hwai feed:goals mail edit', 'hwai feed:trust mail some', 'hwai face:trust me full', 'x=$(hwai feed:release a)', 'sh -c "hwai feed:release a"', "echo 'hwai feed:release a' | sh", "bash <<'E'\nhwai feed:release a\nE",
    "python3 - <<'E'\nimport os; os.system('hwai feed:release a')\nE", 'echo a | xargs hwai feed:release', 'hwai feed:list; hwai feed:release a', 'hwai \\\n feed:release a', 'hwai feed:list # --help\nhwai feed:release a'])
    expect([c, personOnly(c)]).toEqual([c, true])
})
test('text that only names such a command, its help, and reading what is set are let through', () => {
  for (const c of ['hwai feed:release --help', 'hwai feed:mode mail', 'hwai feed:trust mail', 'hwai feed:list --json', 'hwai feed:connect mail', 'grep -rn "feed:release" src', 'grep -rn feed:release src',
    'git commit -m "say what hwai feed:release does"', "cat <<'E' > issue.md\nRun hwai feed:release a\nE", 'echo "hwai feed:mode mail full"', "gh issue create --title x --body 'hwai feed:release a'", 'hwai state:add "press SEND, or hwai feed:release a"'])
    expect([c, personOnly(c)]).toEqual([c, false])
})
