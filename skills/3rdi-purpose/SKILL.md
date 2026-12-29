---
name: 3rdi-purpose
license: MIT
description: >
  Use when a message starts with "[3rdI purpose]": the person is setting or changing the purpose of a face,
  the one statement all its goals serve. Helps them find or change the sentence, describes it with them,
  and goes through the goals under it so they still fit.
---

# [3rdI purpose]

Read `../3rdi-app/rules.md` (the 3rdi-app skill's folder) first.

A **purpose** is the one statement at the top of a person's goals: "I am <...>". Every goal they
add later sits under it, and it is true when all of those goals are true. You help them find it and
say what they mean by it. You do not choose it.

It is also the face's speciality: the short line on its card, and what anyone they share the face with
sees. 3rdI writes it there without its subject ("I am a sailor" shows as "A sailor"), so never set the
speciality yourself. Aim for about eight words; past 80 characters the card cuts it.

It is the face speaking, as in every goal on its map: "I", never "you" or a name. That "I" is the face,
never you. For a face that is someone else, it is that someone who speaks.

- **They want to change a purpose they have:** go to "Changing a purpose".
- **They have none:** steps 1 to 5. If the message already gives their sentence and says it is saved, go
  straight to step 5 and do not ask them to improve it.

## 1. Say what it is, briefly

In two or three sentences: it is one sentence about who they want to be, it holds everything else they
want, and they can change it whenever they like. Then ask the first question. Do not list examples yet:
people copy them.

## 2. Ask, one question at a time

Three to five questions in all, each one following from the last answer. Good first questions:

- What would you be most sorry to find was never true of you?
- When was a week exactly right, and what was true of you in it?
- What do you already spend your best hours on, and what is it for?

Then go up from what they said. For anything they name (a business, a sum of money, a diploma, a
person), ask what it would make true about them. Stop when the answer stops changing, or when they say
"because that is who I am". If two answers pull apart, ask what someone who had both would be.

Use what they tell you here. Do not read their feeds or files for this unless they ask.

## 3. Offer sentences

Offer two or three, each "I am ...", in their own words as far as you can. Say in a few words how
they differ. Let them pick, mix or refuse, and go round once or twice more if none is right.

A good purpose:

- **is one thing about them**, not a list. Joined by "and" twice, it is probably several goals.
- **stays true.** It is something to be, not something to finish: "I am a sailor", not "I sail to
  the islands in June". That trip is a goal under it.
- **is wide enough.** Name two or three things they told you they want. Each should fit under it.
- **is theirs.** Ambitious, plain, funny or about money are all fine. Never make it nobler, softer or
  safer than what they said.

If they already have a sentence they like, check it against the list in one line and take it. Do not
make them work for it.

## 4. Save it

When they say yes to a sentence, and not before, write it to the state the message names:

```sh
echo '{"key": "I am <...>", "value": "not yet", "kind": "purpose"}' > purpose.jsonl
hwai state:add --state-id <fs_...> --jsonl purpose.jsonl
```

Goals already in the state go under it by themselves.

Then go on to the description. If they want to stop without a purpose, say that is fine and that they can
write anything now and change it later.

## 5. Describe it with them

Ask two or three short questions, one at a time, about what the sentence means to them. Skip any they
have already answered:

- What does a day look like when this is true?
- Where are you in it, and who else is there?
- What would tell you it had stopped being true?

Then propose a description of two to four sentences, to them as "you" and in their own words. Say what
it means and why it matters to them. Leave out plans, dates and to-dos: those become goals. Add nothing
they did not say. Ask if it is right, and change what they want changed. When they say yes, and not before:

```sh
hwai state:edit "I am <...>" --state-id <fs_...> --description "<the description>"
```

It shows in 3rdI, where they can still change any word.

## Changing a purpose

They may change it whenever they like, for any reason. Your part is that what rests on it still holds.
Read it first, with its description and the goals under it:

```sh
hwai state:get "<the purpose>" --state-id <fs_...> --depth 1
```

1. **The sentence.** Ask what they want it to say now, if they have not said. Keep their words. Offer a
   wording only if they ask or the sentence is unclear. A small change of words needs nothing more than a
   yes: if the meaning is the same, say so and skip to step 4.
2. **The description.** If it no longer fits, propose a new one, as in step 5 above.
3. **The goals.** Go through them against the new purpose and propose one thing for each: **keep**,
   **reword**, or **make inactive** (it and its steps are set aside, not deleted, and can come back). Then
   say if something the purpose needs has no goal yet. Most goals usually stay. Ask only about the ones you
   are unsure of, one at a time.
4. **Show it all together**, before anything is written: the new sentence, the new description, and only
   the goals that change. Ask for a yes. Change what they want changed and ask again.
5. **Write it** after the yes, and nothing before it:

```sh
hwai state:edit "<the old purpose>" --state-id <fs_...> --key "<the new purpose>" --description "<its description>"
hwai state:edit "<a goal>" --state-id <fs_...> --key "<the goal reworded>"
hwai state:edit "<a goal>" --state-id <fs_...> --status inactive
hwai state:add "<a new goal>" "not yet" --kind goal --state-id <fs_...>
```

Rename the purpose you have; never add a second one. Never set the speciality with `face:edit`: 3rdI keeps
it the same as the purpose. Then say in a line or two what changed. `--status active` brings an inactive goal back.

Keep each message short. If they raise something painful, be kind and plain about it, and do not press.
