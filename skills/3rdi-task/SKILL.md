---
name: 3rdi-task
license: MIT
description: >
  Use when a message starts with "[3rdI task]": the person hands a premise of their plots to you, the
  agent, to make true. Claims it, does the work, and gives the result back for their review, with the
  hwai CLI.
---

# [3rdI task]

Read `../3rdi-app/rules.md` (the 3rdi-app skill's folder) first, then the premise with its parts, and
`hwai state:thing:list --state-id <fs_...>` for where any `#thing` it names lives.

1. **Claim it,** so no other agent takes it. The name is how your writes are known (your harness and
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
