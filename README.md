# 3rdI

3rdI is a Claude Code mod: a pane beside the chat that shows your Headwaters faces and their goals as
maps that grow. It is the app for using the Headwaters tools: it signs in, reads and writes through the
`hwai` CLI, so 3rdI and `hwai` share one sign-in.

## What you need

- Claude Code with mods (2.1.353 or newer: `claude --version`).
- The Headwaters skill, which 3rdI's agents follow: `/plugin marketplace add Headwaters-AI/skill`, then
  `/plugin install headwaters-ai@headwaters-skill` (3rdI offers to install it when it is missing).
- Node.js 18 or newer, and the CLI: `npm i -g @headwaters-ai/cli` (0.3.46 or newer: `hwai --version`).
- For Messages, Notes, Apple Mail and Calendar: Full Disk Access for the terminal app that runs Claude Code
  (System Settings, Privacy & Security, Full Disk Access). Inside tmux or screen, that is the outer terminal app.
  Quit the app and open it again for the access to take effect.

## Install

Inside Claude Code:

```
/plugin marketplace add Headwaters-AI/3rdi
/plugin install 3rdi@3rdi
```

Then open it with `/3rdI`. In a terminal at least 110 columns wide it opens beside the chat, in a narrower one
above the prompt.

To run it from a clone instead (for working on it):

```sh
git clone https://github.com/Headwaters-AI/3rdi.git
claude --plugin-dir ./3rdi
```

## Layout

| Path | What it is |
| --- | --- |
| `hooks/register.tsx` | the mod's entry: sign-in, sign-up, the pane, the `/3rdI` command |
| `hooks/app.tsx` | the app once signed in: set-up, home, faces, goals, sources, feeds, account |
| `hooks/blocks.ts` | the goal map drawing |
| `hooks/cli.ts` | runs `hwai` (every call adds `--json`) |
| `hooks/start.ts` | the first screens: the welcome map, sign-up, the line above a proposal |
| `types/index.d.ts` | the mod's state contract |
| `tests/` | `claude plugin test .` |
| `skills/` | the skills 3rdI's buttons start (`[3rdI task]`, `[3rdI unblock]`, `[3rdI discuss]`, `[3rdI purpose]`); the steps they follow are in the Headwaters skill's references |

## Checks

```sh
claude plugin validate .
claude plugin test .
npx -y -p typescript@5 tsc -p . --noEmit   # after Claude Code has loaded the mod once (it writes .claude-plugin/types)
```
