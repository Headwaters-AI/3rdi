---
name: 3rdi-correspond
license: MIT
description: >
  Use when a "[3rdI task]" (or any work on the person's goals) needs a message sent to someone: an
  email, a text, a reply in a thread. Drafts or sends it through the person's own feeds (Gmail, Mail,
  Messages) with the hwai CLI, as each feed's mode allows, and leaves the draft on its premise for them.
---

# Writing to someone for the person

A feed's mode says what you may do with it, and only the person sets it:

```sh
hwai feed:list --json        # each feed's "mode" (read, drafts or full) and the modes it can take
```

- **read:** you may not write through it. Tell the person what you would send and on which feed.
- **drafts:** you write a draft; the person sends it. This is the usual case.
- **full:** you send. It is meant for an account of the agent's own, so write as that assistant, not
  as the person.

Never change a mode, and never send a draft yourself (`hwai feed:mode`, `hwai feed:release`): 3rdI
refuses both from an agent, and a way around that is a breach of the person's trust.

## 1. Find the thread

Answer on the channel the conversation already lives on. Find it in the person's own messages:

```sh
hwai feed:search gmail "<words>" --from "<them>" --json    # or imessage, mail, outlook
```

Each hit names its conversation (`conversation.id`). Reply into it with `--thread <id>`. A reply
needs no `--to` or `--subject`: they come from the thread. Write to someone new with `--to` (an
address; for Messages a number, or a name in their Contacts).

Not sure who someone is, or which address or number to use? Ask the person's Contacts:

```sh
hwai feed:contacts "<name, number or address>" --json
```

Two people with the same first name are told apart there; never guess between them.

## 2. Write it as the person

Read how they write to this person (the thread you found, and their face, `~me`), and match it:
their greeting, length, language and sign-off. Say only what the premise needs and what you know is
true. Never promise anything for them they have not agreed to.

## 3. Draft or send

```sh
hwai feed:send <feed> --thread <id> --body-file reply.txt --json
hwai feed:send gmail --to sam@example.com --subject "Friday" --body "..." --json
```

In drafts mode the reply holds `draft`, a pointer (`gmail-draft:<id>`, or `outbox://<machine>/<id>`
for a draft kept on this machine). The text never goes to Headwaters: never copy it into a state.

## 4. Put the pointer on the premise

The premise waits on the person, with the pointer as its value:

```sh
hwai state:edit "<key>" --state-id <fs_...> --author <your name> --value '{"draft":"<pointer>"}' --await authority --note "Drafted a reply to <who> on <feed>."
```

3rdI shows the draft on that premise with SEND. When they send it, the premise is verified. In full
mode, once it is sent, give the premise back for review as `3rdi-task` says, with what you sent, to
whom and when as its value.
