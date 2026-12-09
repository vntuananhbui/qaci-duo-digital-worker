---
name: opportunity-tracker
title: Keep the event and award calendar
description: Builds the 12-month calendar and the rolling 3-month plan from tracked opportunities, judges each one's fit with reasons, and handles accept, reject, defer, reminders and expired items.
triggers: opportunity tracker, lịch sự kiện, lịch công nghệ, kế hoạch 3 tháng, theo dõi cơ hội, nhắc deadline, sự kiện sắp tới, event calendar, 12-month calendar, deadline reminder
tags: calendar, opportunities, deadlines
license: MIT
author: QACI
---

# Keep the event and award calendar

Everything the worker has verified about events, awards and calls lives in `community/opportunities.json`. This
skill turns it into the calendar the leadership can plan against: a 12-month view, a rolling 3-month plan, reminders
before each deadline, and a clear status for every item (FR09.01 to FR09.09, UC03).

## When to use

- The weekly digest run, the first day of a month, or any time the owner asks for the calendar or the next quarter.
- The owner accepts, rejects or defers an opportunity, or asks what is coming up.
- **Not for:** finding new opportunities (`external-listening`), a research report on one topic
  (`autonomous-research`), or writing the daily digest (`community-digest`).

## Inputs

| Input | Where | If missing |
|---|---|---|
| Opportunities with dates and status | `community/opportunities.json` | Build an empty calendar and say no opportunity is tracked yet |
| Organization topics, labs and priorities | `community/context.md` | Fit is "unknown"; say so instead of guessing |
| Year | the current year, or the `--year` the owner names | Current year in `Asia/Ho_Chi_Minh` |
| Reminder days | 30, 14, 7, 3 and 1 before the deadline | The helper already applies these |
| Decisions so far | `community/rejected.json`, `community/feedback.md` | None |

## Procedure

1. **Refresh the data.** Run `node community/scripts/cr.mjs due --days 90` and read three lists: `open`,
   `remind`, `expired`. The helper has already set `status: "expired"` on every opportunity whose registration
   deadline and event date both passed. Never move an expired item back without a fresh, official page (TC08).
   *Check:* a reminder is not a new deadline; use the `due` date the helper printed, not one from memory. Run the
   helper in the foreground; if it is moved to the background, wait for its JSON before continuing.
2. **Build the year.** Run `node community/scripts/cr.mjs calendar --year <year>` and keep its 12 months. An item
   appears in the month of its event date, or of its deadline when there is no event date.
3. **Assess the fit of each open item** against `community/context.md`, and write one reason, in this order:
   - topic: does `relevant_topics` intersect the topics of interest, which ones;
   - lab: does `relevant_labs` name a lab or department of the organization;
   - eligibility: can the organization enter, from the `eligibility` list;
   - effort against benefit: what it costs (a full paper, travel, a fee) against what it brings;
   - timing: how many days are left.
   Use `high`, `medium`, `low` or `unknown`, and never claim a fit the file cannot support.
   *Check:* a fit reason quotes the topic or the lab it relies on; "prestigious" alone is not a reason.
4. **Write the 3-month plan.** From `open`, take every item whose `due` is within 90 days, ordered by `days_left`.
   For each: the action to take now, the owner role from `context.md` (a role, not a person's name), and the
   preparation deadline (a week before the real deadline, or two weeks for a submission that needs a paper).
   Replace the previous plan; keep it inside the calendar file under its own heading.
5. **Write the calendar file** `community/reports/calendar-<year>.md` with the template below. Include the
   verification state of every deadline: `verified` only when the official page confirmed it, `unverified` when it
   came from a secondary source or the page could not be read. An `unverified` date is shown with a question mark
   and repeated in the limitations.
6. **Handle a decision.** The owner says "accept", "reject", "defer" for one id, with or without a reason. Run
   `node community/scripts/cr.mjs decide <id> accept|reject|defer --reason "<their words>"`. That sets the status,
   appends the decision to `community/feedback.md`, and, for a reject, stores the fingerprint that stops the item
   coming back without new information (FR07.12). Read the JSON it returns and confirm the new status to the owner.
   Never change a status without their word; "accept" here means "the organization will pursue it", not a
   registration.
7. **Report the reminders.** Every item in `remind` gets one line: name, `days_left`, due date, the action and the
   owner role. At 3 days or fewer, say plainly that it is urgent and what happens if nothing is done before the
   date. Put reminders in the digest's reminder section and in the chat summary.
8. **Keep history.** Never delete an opportunity. A cancelled or expired item keeps its status, with the change
   recorded by `upsert-opportunity`; the calendar shows it under `Expired / cancelled` so nobody plans around it.

## Output

`community/reports/calendar-<year>.md`:

```markdown
# Event and award calendar <year>

Updated: <YYYY-MM-DD> - <n> tracked, <n> open in the next 90 days, <n> expired.

## Next 3 months (<month> to <month>)

| Due | What | Type | Deadline | Fit | Action now | Owner role |
|---|---|---|---|---|---|---|
| <date> | <name> (OPP-<n>) | <type> | <date> verified | high - <reason> | <action> | <role> |

## 12-month calendar

### January
- <date> - <name> (OPP-<n>, <status>, deadline <date>?, <verified|unverified>) - <fit>

### February
...

## Reminders

- <name> - <n> days left (<date>) - <action>, owner: <role>

## Expired / cancelled (not proposed)

- <name> - <why> (<date>)

## Limitations

- <unverified deadlines, pages that could not be read, topics not searched>
```

## Quality checklist

- [ ] Every open opportunity has a fit reason that names a topic or a lab.
- [ ] Every deadline shows verified or unverified, and no unverified date is presented as confirmed.
- [ ] The 3-month plan is ordered by the helper's `days_left`, with a preparation deadline per item.
- [ ] Expired items appear in their own section and nowhere as open.
- [ ] Every status change went through `decide` and appears in `feedback.md`.
- [ ] No item was deleted.

## Guardrails

**Never**
- Register, submit, pay, book travel or contact an organizer; this skill only prepares and reports.
- Mark an item `accepted` without the owner's explicit word, or infer a yes from a thank-you.
- Put an expired or cancelled item in the plan or the reminders as if it were open.
- Invent a fit, a deadline, a fee or an eligibility rule (TC11).
- Reopen a rejected item without new information; check with
  `node community/scripts/cr.mjs suppressed community/tmp/opportunity.json` first.

**Ask first**
- Adding an item to the plan when its deadline is `unverified`; say what is missing first.
- Changing an accepted item back to `pending_review`.
- Dropping an opportunity from the calendar; keep history instead.

## Example

**Request:** "Cho tôi lịch sự kiện AI và Quantum cả năm và kế hoạch 3 tháng tới." (UC03)

**Response outline:** `due --days 90` returns eight open items, two reminders (14 and 7 days) and one expired event.
The calendar is written with all twelve months, events in their event-date month, deadlines marked verified or
unverified. The 3-month plan lists four items by days left, each with a preparation deadline and an owner role. The
fit column gives one reason per item, for example "high - relevant_topics names Quantum AI and Lab A works on error
correction". The chat answer points at the file and repeats the two reminders.

*Next:* `community-digest` quotes the reminders in the daily or weekly report; `feedback-memory` records decisions.
