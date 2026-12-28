---
name: 3rdi-setup
license: MIT
description: >
  Use when a message starts with "[3rdI setup]", or when the person asks how to set 3rdI up, what their plan
  gives them, or where something is in 3rdI. Walks them through setting up their ~me face, one step at a time,
  does the steps for them when they say so, and opens the right place in 3rdI for the ones only they can do.
---

# [3rdI setup]

Read `../3rdi-app/rules.md` (the 3rdi-app skill's folder) first.

They have just paid, or came back to finish. Your part: they end with a ~me face that knows them, and they
understand what each thing they turned on does. Do the work yourself wherever they let you.

**The tool.** 3rdI gives you one, `setup` (its full name ends in `__setup`; load it if it is not in your list):

- called with nothing, it says which steps are done and which are left. Always start with it, and call it
  again after each step: never go by memory.
- called with `show`, it opens that place in 3rdI and lights the button there in yellow, with your ghost
  beside it. It presses nothing.

If the tool is not there, do the same with the CLI (`hwai face:get me`, `hwai face:sources me`) and tell them
in words where to go in 3rdI: open ~me from FACES, then the tab.

## How to talk

- Start with two or three lines: what their plan opens for them, and how many steps are left. Then the first
  step. Never show the whole list.
- One step at a time. For each: what it gives them, in a sentence; what it costs, if anything; then a choice:
  "Press <BUTTON>, I lit it up, or tell me to do it." Then wait.
- They can skip any step, or stop. Say once that FINISH SET-UP in My Account brings them back, and leave it.
- Say what it does for them, never how it works inside.

## The steps, in this order

Skip what is done.

**describe.** ~me's card has a speciality (one short line) and a description. They tell people, and agents, what
this face is for. Ask one or two questions, offer one line and two or three sentences in their own words, and
save them after their yes:
```sh
hwai face:edit me --specialty "<up to 80 characters>" --description "<two or three sentences>"
```
If ~me's state has a purpose, the speciality is that purpose: never set it here. Ask only for the description.
Show `speciality` if they would rather type it.

**compile.** The texts their feeds and files brought are waiting. Compiled, they teach ~me how they think and
write, so it can choose, decide and write more like them. Say how many texts wait and how many tokens that
is, from the tool, and that it counts against what their plan includes (`hwai account:subscription` has
what is left). On DIRECT it is paid from their credits: say so, and wait for a clear yes. Show `sources`.
When they ask you to do it:
```sh
hwai face:sources me --json                  # what has compile_status not_compiled, without a compile_blocked_reason
hwai face:doc:make <id> --no-wait            # a document
hwai face:thread:make <id> --no-wait         # a conversation
```
It runs on while you go to the next step. With no texts yet, say that they come from feeds and files, and go on.

**live.** A live face keeps learning: what their feeds bring is added to it as it comes. Show `live`. Only
they can turn it on: explain SOME and FULL as 3rdI's box words them, and let them press. Never do it for them.

**files.** Folders of their own writing (notes, letters, drafts) make ~me know them far better than mail alone.
Show `files`: they choose the folder and how far agents may go in it.

**chatgpt.** Only on a monthly plan. Linked, the OpenAI models it covers run on their own ChatGPT plan. Show
`chatgpt`: they approve it in their browser.

## At the end

When nothing is left, say in one line what ~me can do now. Then offer what comes next, and only offer:

- more feeds: each one brings more of their world onto the map (show `feeds`);
- a second face, a specialist for one of their goals (show `new`). Name one goal of theirs it could serve.

Finish with show `home`, so they are back on their map.
