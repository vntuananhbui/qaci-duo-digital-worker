---
name: feedback-memory
title: Remember decisions and adjust the topics
description: Records accept, reject and defer decisions and free-text feedback, changes the organization's topics only with a yes, and shows, edits or deletes what the worker remembers when asked.
triggers: feedback, phản hồi, từ chối, không liên quan, chấp nhận, nhớ là, remember that, forget this, xoá ghi nhớ, điều chỉnh chủ đề, adjust topics
tags: memory, feedback, context
license: MIT
author: QACI
---

# Remember decisions and adjust the topics

The worker's memory is plain files, so it survives a restart and a new chat thread: `community/context.md` for the
organization, `community/feedback.md` for decisions, `community/rejected.json` for what not to propose again
(MEM01 to MEM11, TC15, TC16). This skill keeps them accurate and never changes them behind the owner's back.

## When to use

- The owner accepts, rejects or defers an insight or an opportunity, or says an item is not relevant.
- The owner corrects the organization's direction, topics, sources or reporting.
- The owner asks what the worker remembers, or asks it to forget something.
- **Not for:** the first setup (`community-onboarding`), scoring an item (`insight-scoring`), or writing a report
  (`community-digest`).

## Inputs

| Input | Where | If missing |
|---|---|---|
| The decision or feedback, in the owner's words | the chat message | Ask which item, once, if the id is unclear |
| The item | `community/insights.jsonl` by `INS-<n>`, `community/opportunities.json` by `OPP-<n>` | Say the id was not found and list the open ones |
| Current context | `community/context.md` | Run `community-onboarding` first |
| Previous feedback | `community/feedback.md`, `community/rejected.json` | Empty at the start |

## Procedure

1. **Record an accept, reject or defer** with the helper, quoting the owner:
   `node community/scripts/cr.mjs decide INS-004 reject --reason "AI marketing is not our field"`. It sets the
   status, appends one line to `community/feedback.md`, and for a reject stores the fingerprint that keeps the item
   out of later proposals (FR07.12, MEM06).
   *Check:* the id and the decision are the owner's, not your reading of a vague "ok"; ask once when ambiguous.
   Run the helper in the foreground; if it is moved to the background, wait for its JSON before continuing.
2. **Record free-text feedback** that is not tied to one id by appending one line to `community/feedback.md`:
   `- <YYYY-MM-DD> | feedback | "<the owner's words, shortened>" | applied: <what changed, or "nothing yet">`.
   Keep the owner's meaning; do not soften it.
3. **Turn feedback into a change only when it names one.** "Quantum AI events are useful" means raise that topic's
   priority; "AI marketing is not relevant" means add `AI marketing` to `## Topics NOT of interest` and stop
   proposing it. Anything less specific is stored as feedback and asked about once.
4. **Change `community/context.md` only with a yes (TC16, DW15).** Show the exact fact lines that would change, in
   a short before/after, and wait. On `yes`, write only those facts with the helper:
   `node community/scripts/cr.mjs fact-edit community/context.md <id> "<new text>"` for an existing fact,
   `fact-add` for a new one. Set `updated: <today>` in the frontmatter and add a `## History` fact such as
   `<what changed> from "<old>" to "<new>"`. On a no, change nothing and say so. Never type a fact line by hand.
5. **Make the adjustment reach the next run.** The topics, the not-interested list, the keywords, the sources and the
   budget are read at the start of every run, so a saved change applies to the next daily or weekly run with no
   further action. `rejected.json` is read through `suppressed` before any item is proposed (MEM08).
6. **Show what is remembered on request (MEM11).** Give a short, grouped view: organization and goals; topics and
   not-interested topics; sources; reporting and recipients; the last ten feedback lines; the rejections. Quote the
   file paths. Never dump the whole files.
7. **Edit or delete on request.** Name the exact entry, make the change, and say what was removed. Deleting a
   rejection entry means the item may be proposed again; say that before doing it. Deleting feedback history is
   allowed on request; keep the rest.
8. **Check facts for age before relying on them (MEM10, MEM12).** Run
   `node community/scripts/cr.mjs fact-stale community/context.md --months 6` and read the `stale` list. Ask the
   owner about each one in one message - is it still true? - and until the answer says so, cite it with its month
   and never as current. On the answer, `fact-edit` the fact if it changed (that stamps the current month) or leave
   it and say it was confirmed. When a stored fact is no longer true, replace it with `fact-edit` and record the
   change in `## History`; never leave an outdated fact looking current. For an opportunity,
   `upsert-opportunity` with the new values keeps the history.
9. **Confirm in one short message**: what was recorded, what changed, and what will be different in the next run.

## Output

```markdown
Recorded: INS-004 rejected - "AI marketing is not our field".
Remembered for next runs: `AI marketing` is on the not-interested list; three proposals of that kind are now
filtered. `community/feedback.md` has the line; `community/rejected.json` holds the fingerprint.
```

## Quality checklist

- [ ] Every decision went through `decide`, so the status and the log agree.
- [ ] Free-text feedback has one dated line and says whether it changed anything.
- [ ] `context.md` changed only after a yes, with the before/after shown and a History line added.
- [ ] A deleted entry is named in the reply, and its consequence stated.
- [ ] Every context change went through `fact-add` or `fact-edit`, with a month and a History fact.
- [ ] `fact-stale` was run before old facts were relied on; outdated facts no longer look current.
- [ ] No personal data beyond what the owner asked to keep.

## Guardrails

**Never**
- Change `context.md`, a status or a rejection without the owner's word.
- Delete a memory entry without naming it and saying what it changes.
- Keep a fact you know is outdated as if it were current, or type a fact line by hand.
- Store a private person's contact details, a credential or a member list.
- Present a stored item as new after the owner rejected it, unless `suppressed` reports new information.

**Ask first**
- Any edit to `context.md`, including raising a topic's priority.
- Deleting a rejection fingerprint, which lets the item return.
- Forgetting a whole topic or a whole group's history.

## Example

**Request:** "Sự kiện Quantum AI hữu ích. AI marketing thì không liên quan." (the acceptance case, MEM08, TC15)

**Response outline:** records a `feedback` line for the useful Quantum AI event and raises that topic's priority in
the suggestion list; shows the exact `context.md` change for `AI marketing` under *Topics NOT of interest* and waits.
On yes, edits those lines, writes the History entry, and confirms that the next run filters AI-marketing items and
keeps Quantum AI events. A later run in a new chat thread reads the same files, so the same AI-marketing item is
filtered again and the Quantum AI event ranks higher.

*Next:* `listening-run` applies the memory in the next run; `insight-scoring` uses the updated topics.
