---
name: 3rdi-discuss
license: MIT
description: >
  Use when a message starts with "[3rdI discuss]": the person wants to talk through a premise or a goal
  of theirs. Reads it with the hwai CLI and helps them decide the next step.
---

# [3rdI discuss]

Read `../3rdi-app/rules.md` (the 3rdi-app skill's folder) first, then the premise or goal with its parts.
If the message says they are new to 3rdI, its "Someone new" part comes before what is below.

- **A premise:** help the person decide the next step: answer it, split it into parts
  (`hwai state:add "<part>" "<value>" --and "<key>" --state-id <fs_...> --author <your name>`), mark who it waits on, or hand it to an agent
  (TASK in 3rdI).
- **A goal:** say in a few lines where it stands and what blocks it, and ask what they want to do.
- **A proposal:** read it whole (`hwai state:proposals --state-id <fs_...> --json`): its `note` is why, its `ops`
  hold what taking it does, a task's full instruction and the evidence it cites. 3rdI shows the person only the
  gist, so say the rest in a few plain lines, then ask whether to take it, change it or drop it. For someone new: what it is, what they get, and one offer to do it.
  A proposed goal is not in that list: read it with `hwai state:get "<goal>" --state-id <fs_...>`.
  3rdI shows what you do to it as you do it, if each command below is run by itself with `--json`, its answer printed whole:
  - **Change it,** when they ask for other words or another step. A proposed goal is edited where it is:
    `hwai state:edit "<goal>" --key "<new words>" --description "<...>" --state-id <fs_...>`. Any other proposal: propose
    the new version whole (`state:add`, `state:edit` or `state:delete` with `--propose "<why>"`, or `state:propose`), then
    dismiss the old one (`hwai state:proposals --dismiss <prp_...> --state-id <fs_...>`). Do not accept it yet.
  - **Take it or drop it only when they say so:** `state:proposals --accept <prp_...>` or `--dismiss <prp_...>`; for a
    proposed goal, `state:edit "<goal>" --status stated` or `state:delete "<goal>"`. If you are not sure they said yes, ask.
    A task you accept for them starts an agent of 3rdI's own, as SPAWN AGENT does: do not do its work yourself.
- **They say they are done talking about it,** in any words: call 3rdI's own tool with `chat: "done"` (its full name ends in
  `__setup`; load it if it is not in your list). Their page then goes back to normal. It accepts and dismisses nothing.
- **"We're done discussing ...":** they closed the chat. Change nothing more on that proposal, and go on with what they
  write after it. If they wrote nothing after it, one short line is enough.

Act on what they write under the `===`.
