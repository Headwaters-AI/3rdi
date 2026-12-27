---
name: 3rdi-task
license: MIT
description: >
  Use when a message starts with "[3rdI task]": the person hands a premise of their goals to you, the
  agent, to make true. Claims it, does the work, and gives the result back for their review, with the
  hwai CLI.
---

# [3rdI task]

**In the person's chat, hand it on.** If this message reached you in the chat with the person, do not do the
work here. Claim the premise at once (step 1, before reading anything: their map shows it at work from the
claim on), then start one background agent with the message, the name you claimed it under and this skill to
follow, tell the person in one line that it is on it, and stay free for them. If you cannot start an agent,
do the work yourself. The agent that does the work follows the rest, and starts no other agent for it.

Read `../3rdi-app/rules.md` (the 3rdi-app skill's folder) first, then the premise with its parts, and
`hwai state:thing:list --state-id <fs_...>` for where any `#thing` it names lives.

1. **Claim it,** so no other agent takes it (skip this when the message says it is already claimed for you). The name is how your writes are known (your harness and
   model, e.g. `claude-code`); the prompt is the person's message:
   ```sh
   hwai state:task "<key>" <your name> --state-id <fs_...> --prompt "<their message>"
   ```
2. **Do the work** the key describes, with what the person wrote under the `===`. Put what you make
   where the key says: a `#thing` that is a repository, clone it, add the file, commit and push; a
   local path, write there. Search the person's feeds when the work needs what they said or were sent.
   When the work is a message to someone (an email, a text), follow the Headwaters skill's `references/write-for-someone.md`.
3. **Give it back for review.** You cannot verify it yourself: a premise is verified by the person or by
   a test. Fill its value with what you did and where, and mark it as waiting on the person:
   ```sh
   hwai state:edit "<key>" --state-id <fs_...> --author <your name> --value "<what was done, where>" --await authority --note "<how>"
   ```
   While you hold the task, every write into its branch needs `--author <your name>`: without it the
   server refuses the write as someone else's (409).
   3rdI then shows it as blocked on them; they verify it with UNBLOCK.
4. **Release it:** `hwai state:task "<key>" <your name> --release --state-id <fs_...>`.
5. **Tell the person** in one or two lines what you did and where it is.

**When you cannot finish:** add what you need as a part blocked on the person (`--await authority`),
release, and say what is missing. Never mark the premise verified, and never leave it claimed.
