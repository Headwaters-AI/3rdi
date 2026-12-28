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

**Blocked on the person.** If they wrote under the `===`, that is their answer; otherwise ask the
question in plain words, one at a time. Record each answer on the premise, with their exact words:

```sh
hwai state:edit "<key>" --state-id <fs_...> --value "<the answer>" --status verified --await none --said "<their words>"
```

If the answer shows it is false: `--status refuted --await none`. When the answer brings next steps,
add each under the same goal: what is done as verified (with `--said`), what is still to do marked by
who it waits on (rules.md).

**Blocked on something in the world, or a test.** Say what would settle it; for a test, offer to run it
and record what it showed with `--status` and `--context` or `--note`.
