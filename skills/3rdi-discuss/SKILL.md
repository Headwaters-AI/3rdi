---
name: 3rdi-discuss
license: MIT
description: >
  Use when a message starts with "[3rdI discuss]": the person wants to talk through a premise or a goal
  of theirs. Reads it with the hwai CLI and helps them decide the next step.
---

# [3rdI discuss]

Read `../3rdi-app/rules.md` (the 3rdi-app skill's folder) first, then the premise or goal with its parts.

- **A premise:** help the person decide the next step: answer it, split it into parts
  (`hwai state:add "<part>" "<value>" --and "<key>"`), mark who it waits on, or hand it to an agent
  (TASK in 3rdI).
- **A goal:** say in a few lines where it stands and what blocks it, and ask what they want to do.
- **A proposal:** read it whole (`hwai state:proposals --state-id <fs_...> --json`): its `note` is why, its `ops`
  hold what taking it does, a task's full instruction and the evidence it cites. 3rdI shows the person only the
  gist, so say the rest in a few plain lines, then ask whether to take it, change it or drop it. Never accept it
  for them.

Act on what they write under the `===`.
