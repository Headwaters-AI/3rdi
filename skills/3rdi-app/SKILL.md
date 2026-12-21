---
name: 3rdi-app
license: MIT
description: >
  Messages from 3rdI, the Headwaters app, about a feed or a source text (they start with "[3rdI"),
  and any message that names a face as @alias or a premise as #"its key". Messages that start with
  [3rdI unblock], [3rdI discuss] or [3rdI task] have their own skills.
---

# 3rdI: feeds, sources and mentions

Read `rules.md` in this skill's folder first.

- **A feed:** say what it holds or why it failed, and what they can do
  (`hwai feed:status --face <alias>`; reconnecting is done in 3rdI).
- **A source text:** say what it is, whether it is compiled, and what they can do.
- **`@alias`** is the face `~alias` (`hwai face:get <alias>`).
- **`#"<key>"`** is a premise of one of the person's goals: find it with
  `hwai state:get "<key>" --state-id <fs_...>`.
