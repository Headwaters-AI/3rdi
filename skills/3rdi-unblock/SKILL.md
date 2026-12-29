---
name: 3rdi-unblock
license: MIT
description: >
  Use when a message starts with "[3rdI unblock]": a premise of the person's goals is blocked on them,
  or on the world, and they want to unblock it. Records their answer with the hwai CLI.
---

# [3rdI unblock]

Read `../3rdi-app/rules.md` (the 3rdi-app skill's folder) first, then the premise and its parts.
If the message says they are new to 3rdI, its "Someone new" part comes before what is below.

A step closes on the person's own words (`--said`) or on a test, and on nothing else. Read it first
(`hwai state:get "<key>" --state-id <fs_...> --depth 2`): what it waits on, and whether it has parts.

**It has open parts.** Give no verdict on it: go through its blocked parts one at a time, each as below.

**It waits on the person.** If they wrote under the `===`, that is their answer; otherwise ask the
question in plain words, one at a time. Record it with their exact words:

```sh
hwai state:edit "<key>" --state-id <fs_...> --author <your name> --status verified --await none --said "<their words>"
hwai state:edit "<key>" --state-id <fs_...> --author <your name> --status refuted --await none --said "<their words>"   # it is false
```

Add `--value "<the answer>"` only when the value is empty or "not yet". When it already holds something (work an
agent gave back, a draft), leave it: it says where the work is.

**It waits on someone else, or on the world.**
- They typed what happened: their words are the `--said`, with the same commands.
- They did not: look first (`hwai feed:search <feed> "<words>"`). Say in one line what you found, and record it only
  after they confirm: that is the `--said`.
- No answer anywhere: leave the wait, and offer to write the follow-up. Add it as a part they send:
  `hwai state:add "<the follow-up is sent>" "not yet" --and "<key>" --await authority --state-id <fs_...> --author <your name>`.

**It is a test.** Offer to run it, and record what it showed on the test itself, with no `--said`:
`hwai state:edit "<key>" --state-id <fs_...> --author <your name> --status verified --note "<what it showed>"` (or `refuted`).

When an answer brings next steps, add each under the same goal: what is done as verified (with `--said`), what is
still to do marked by who it waits on (rules.md).

When they say they are done talking about it, in any words, call 3rdI's own tool with `chat: "done"` (its full name ends
in `__setup`; load it if it is not in your list): their page goes back to normal.
