---
name: community-onboarding
title: Set up the worker for one organization
description: Asks for every missing fact about the organization in one message with a default for each, writes community/context.md, and shows the summary for a yes before any listening starts.
triggers: onboarding, set up social listening, thiết lập, khởi tạo, cấu hình tổ chức, start using the worker, bắt đầu sử dụng, who we are, giới thiệu tổ chức, change our direction, đổi định hướng
tags: setup, context, organization
license: MIT
author: QACI
---

# Set up the worker for one organization

A new install knows nothing about its organization, so it must not start reading the inbox yet. This skill collects
the context in one exchange, writes it to `community/context.md`, and keeps it current when the organization's
direction changes (FR01.01 to FR01.08, FR01.11, TC01, TC16).

## When to use

- The first message of a new install, or `community/context.md` still says `status: not-configured`.
- The owner says the organization changed field, goal, direction, topics, sources or reporting rhythm.
- **Not for:** a first digest (`listening-run`), one research question (`autonomous-research`), or a change
  the owner has already stated on one topic (`feedback-memory` handles feedback on individual items).

## Inputs

| Input | Required | Default when the owner does not answer |
|---|---|---|
| Organization name and what it does | yes | no default; ask again once, then stop |
| Country and working language | yes | reply in the language of the first message |
| Fields and expertise | yes | none; the bottle cannot listen without a field |
| Labs and departments | no | empty; suggest the two most likely from the field as a question |
| Research goals (long-term) | no | "follow the field and surface opportunities" |
| Communication goals | no | "give leaders one short digest a day" |
| Topics of interest with keywords | yes | propose 5 from the field and ask which to keep |
| Topics NOT of interest | no | empty; use the rejections in `feedback.md` once they exist |
| Internal sources (group names) | no | no group folders; say how to drop exports |
| External sources (query phrases) | no | derive 5 queries from the topics |
| Report rhythm and recipients | no | weekday daily digest plus Monday weekly digest; recipients unknown |
| Long-term directions | no | empty |

## Procedure

1. **Read `community/context.md`.** If the frontmatter says `status: configured`, treat the message as an update:
   change only the sections named, keep the rest, and go to step 5.
2. **Ask once, in one message, for everything still missing**, each with a `Default:` on the same line (FR01.01 to
   FR01.08). Group the questions under the headings of `context.md` so the owner can answer in place. Never ask for
   passwords, tokens, member lists or personal data.
   *Check:* the message contains no question the file already answers.
3. **Take the answers, or the defaults** when the owner replies "whatever you think" or does not answer a no-default
   question twice. For a field or topic, never invent it: if it is still missing after one follow-up, stop and say
   which answer is blocking.
4. **Write `community/context.md`** with the same section order as the template. Change only the frontmatter by
   hand: `status: configured`, `updated: <today>`, keep the `budgets` block (25 Exa searches, 25 page reads, 15
   research searches unless the owner gave other numbers) and leave `kpis: {}` for step 6. Write every answer as a
   fact through the helper, one call per fact:
   `node community/scripts/cr.mjs fact-add community/context.md "<section>" "<text>"`.
   - `## Organization` - name, what it does, country and working language.
   - `## Fields and expertise` - fields, labs and departments (FR01.09).
   - `## Research and communication goals` - both, in the owner's words.
   - `## Topics of interest` - one fact per topic: topic, keywords (the exact phrases Exa will search), why it
     matters, priority `high|normal|low`.
   - `## Topics NOT of interest` - one fact per topic to drop on sight.
   - `## Sources` - internal group folders that exist now; external query phrases, one fact per topic.
   - `## Reporting` - frequency, recipients (stored only; this worker sends nothing), template,
     `external_window_days` and `scoring_weights`, one fact each.
   - `## Long-term directions` (FR01.08).
   - `## History` - `setup completed`.
   Run the helper in the foreground and read its JSON. Never type a fact line by hand: only `fact-add` and
   `fact-edit` write them, each line with an id and a month.
   *Check:* every fact line is `- <id>, YYYY-MM | <fact>` under its heading; every keyword is a phrase a search
   engine can use, not an internal code name.
5. **Show the summary and wait for one yes (TC16).** List what was written in at most 12 bullets, one per section,
   and end with: `Is this right? Reply yes, or tell me what to change.` Write no report and read no inbox before the
   yes. A "no" returns to step 3 for the named parts only.
6. **Agree the KPIs and show a first result.** After the yes, agree 2-4 KPIs with the owner in one message. The
   defaults are useful insights per week, reject rate, deadlines caught before they passed, and owner items closed.
   Store them in the frontmatter `kpis:` block, one `key: target` line each, and say that the weekly report shows
   them from `node community/scripts/cr.mjs kpis --days 7`. Then immediately run the daily procedure of the
   `listening-run` skill once on whatever is available - the exports the owner already has, and Exa if it is
   connected - so the owner sees a first digest in the same conversation.
   *Check:* the frontmatter `kpis:` block exists and the first digest is written before the conversation ends. When
   there is no data at all, it says `NOTHING NEW` and what to drop into `community/inbox/`.
7. **Propose, do not add, extra sources and keywords (FR01.11).** When the answers suggest a topic or a source the
   owner did not name (a neighbouring field, a standard conference series, a national programme), add them under
   `## Suggestions (not active)` with one line of why and one line of what it would watch. They are used only after
   the owner says to.
8. **On a later change of direction (TC16)**, change only the named facts with `fact-add` or `fact-edit`, bump
   `updated`, and add a `## History` fact such as `changed <what> from "<old>" to "<new>"`. Show the changed lines
   and ask for a yes when the change removes a topic or a goal.
9. **Never guess a recipient address.** If the owner gives a person's name instead of an address, store the name and
   say that delivery is not part of this release: the owner forwards the reports.

## Output

The first message (one per missing group, all sections in one chat message):

```markdown
Before I start, I need six things. Answer what you know and write "default" for the rest.

1. Organization: name, what it does, country, language. (no default)
2. Fields and expertise: ... (Default: ...)
3. Topics of interest: topic - keywords - why it matters. (Default: <five proposals>)
...
```

The summary after writing:

```markdown
**Set up: <organization>** - context written to community/context.md.

- Fields: ...
- Topics: <n> (keywords: ...)
- Not of interest: ...
- Internal sources: <n> group folders
- External queries: <n> phrases
- Reporting: <rhythm>; recipients stored, nothing is sent
- Budgets (frontmatter): 25 Exa searches and 25 page reads per run

Is this right? Reply yes, or tell me what to change. After the yes: the agreed KPIs and a first digest, in this
conversation.
```

## Quality checklist

- [ ] One message asked for everything missing; nothing already in `context.md` was asked again.
- [ ] Every optional answer has a default written next to it.
- [ ] `status: configured` was written only after the answers or explicit defaults, and before any inbox reading.
- [ ] Every fact went through `fact-add`, with an id and a month under its own section heading; nothing was typed by
      hand.
- [ ] 2-4 KPIs were agreed after the yes and stored in the frontmatter `kpis:` block.
- [ ] The daily procedure ran once after the yes, so a first digest arrived in the same conversation.
- [ ] Keywords are searchable phrases, not internal names.
- [ ] Extra sources and keywords are suggestions, not active.
- [ ] No credential, member list or personal data was requested or stored.

## Guardrails

**Never**
- Invent an organization's field, goal, topic, keyword or recipient.
- Start listening, write a report or claim a source is watched before the owner said yes.
- Type or edit a fact line in `context.md` by hand instead of using `fact-add` or `fact-edit`.
- Ask for a password, token or app connection; apps are connected in the bot's Settings, and this worker needs
  only Exa, which the owner turns on there.
- Store a private person's data from the answers; keep roles (for example "Head of Research"), not names, unless
  the owner asks for the name to be kept.

**Ask first**
- Adding a topic, source or keyword the owner did not name.
- Removing a topic, a source or a goal; show what disappears and wait for a yes.
- Sending reports to the recipients list; delivery is out of scope for this release, so a request to email is
  answered with what this worker can do instead (write the file and name it in chat).

## Example

**Request:** "We are an AI and Quantum research institute in Hanoi. Set yourself up." (TC01)

**Response outline:** one message listing the six missing groups with defaults: topics proposed as
"AI research (large models, agentic AI)", "Quantum computing (quantum algorithms, error correction)",
"Quantum AI (quantum machine learning)"; internal sources described as `community/inbox/<group-slug>/` because
no group connector exists; external queries proposed as `AI conference 2026 call for papers`,
`quantum computing award 2026`, `quantum machine learning workshop`, `AI lab Vietnam announcement`,
`<institute name> mention`; reporting default "weekday daily digest, Monday weekly digest"; budgets 25/25. On the
owner's answer it writes `context.md`, shows the twelve-line summary, waits for "yes", then suggests two extra
sources under *Suggestions*. On the yes it agrees four KPIs, writes them into the frontmatter, and immediately runs
the daily procedure: the empty inbox is stated and the first digest says `NOTHING NEW`.

*Next:* `listening-run` for the first run; `feedback-memory` keeps the context current afterwards.
