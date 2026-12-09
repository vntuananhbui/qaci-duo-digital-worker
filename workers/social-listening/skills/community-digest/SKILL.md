---
name: community-digest
title: Write the daily, weekly and monthly reports
description: Writes the daily digest, weekly digest, monthly research report and opportunity alert as Markdown files with sources and limitations, carrying only items missing from the last report of that kind.
triggers: weekly digest, bản tin tuần, monthly research report, báo cáo tháng, opportunity alert, cảnh báo cơ hội, digest template, tổng hợp tuần, báo cáo nghiên cứu tháng, monthly digest
tags: digest, reporting, markdown
license: MIT
author: QACI
---

# Write the daily, weekly and monthly reports

One report, one file, one chat summary. This skill holds the four report shapes the worker produces and the rules
that keep them honest: only new items, a source for every claim, a limits section that says what was not seen, and
the sentiment-themes block built from the helper's counts (FR08.01 to FR08.12, TC22).

## When to use

- The daily run writes its `daily-<date>.md`; the `weekly-digest` routine writes `weekly-<date>.md`.
- The owner asks for a weekly or monthly report, or an alert on one opportunity.
- **Not for:** collecting the material (`internal-listening`, `external-listening`), ranking it (`insight-scoring`),
  or the calendar file (`opportunity-tracker`).

## Inputs

| Input | Where | If missing |
|---|---|---|
| Insights and opportunities | `community/insights.jsonl`, `community/opportunities.json` | Say the worker has nothing stored yet |
| The last report of this kind | `node community/scripts/cr.mjs last-report <kind>` | First run: everything stored is new |
| Reminders | `node community/scripts/cr.mjs due --days 90` | No reminder section content |
| Theme counts and sentiment | `node community/scripts/cr.mjs themes --days 7 --compare` (monthly: `--days 30`) | No sentiment-themes block; say why in the limitations |
| KPIs for the weekly report | `node community/scripts/cr.mjs kpis --days 7` | Report the block as "not enough data" |
| Custom template | `community/templates/<kind>.md` | Use the templates below |
| Date and kind | the request or the routine | Daily digest for today |

## Procedure

1. **Pick the kind and the path.** `daily-<YYYY-MM-DD>.md`, `weekly-<YYYY-MM-DD>.md`,
   `monthly-<YYYY-MM-DD>.md`, or `alert-<YYYY-MM-DD>.md`, all under `community/reports/`. Date is today in
   `Asia/Ho_Chi_Minh`; the weekly report covers the previous Monday to Sunday and is named by its Sunday.
2. **Find what is new (FR08.12).** Run `last-report <kind>`. If it returns a path, run
   `new-since <path>` and keep only the ids it lists as new. On a rerun, skip today's own file and use the newest
   report older than today, so a rewrite keeps what is already there. Run `due --days 90` for reminders, and keep
   the changed dates the last `upsert-opportunity` reported.
   *Check:* an id already in the previous report of the same kind is not repeated; a still-open opportunity appears
   only under reminders, with its days left. Run helpers in the foreground; if one is moved to the background, wait
   for its JSON before continuing.
3. **Order the new items** with `insight-scoring`: priority first, then deadline. Take the top items that fit the
   report's purpose; the rest stay for the next report.
4. **Build the sentiment-themes block.** Open the `sentiment-themes` skill (read its SKILL.md; the exact path is in
   your Imported skills list), run `node community/scripts/cr.mjs themes --days 7 --compare` (monthly: `--days 30`)
   and paste its block: **What people care about** (top five themes with count, sources and one quote each), **What
   they like**, **What frustrates them**, **Rising / fading** (only when `previous` has data). The daily digest
   carries the block when at least 3 of its new insights carry a sentiment; the weekly and monthly reports always
   carry it. Every number comes from the helper's JSON; never count or estimate yourself.
5. **For the weekly report, add the KPIs.** Run `node community/scripts/cr.mjs kpis --days 7` and report its values
   in `## KPIs (last 7 days)`: new insights, accepted, rejected, deferred, reject rate, new opportunities, reminders
   due and open owner items. A `null` reject rate is written as "not enough decisions yet".
6. **Write the report** with the template for its kind (below), or the owner's template when
   `community/templates/<kind>.md` exists. A custom template replaces the sections, not the rules: every report has
   a Sources section and a Limitations section, and every claim still carries its source.
7. **Write the Sources section** listing each URL and inbox file used in this report, one per line, with the date it
   was read or the date it was published (FR08.08). A source used in an earlier report and repeated in a reminder
   is listed again with its original date.
8. **Write the Limitations section**: sources not reached, `unverified` deadlines, the Exa budget stop, files that
   were sampled, questions with not enough data, and the sample limit of the sentiment-themes block - the exports and
   Exa results are a sample, not the whole community, and a count is stored insights, not people. Say "Exa was not
   connected, external part skipped" when it was.
9. **Separate the confidential items (TC19).** Anything with `sensitivity: confidential` goes in one
   `## Confidential (owner only)` section at the end, each item prefixed `[confidential]`. It never appears in a
   section meant to be forwarded, and the chat summary names it only as "1 confidential item, in the report".
10. **Keep the report in Markdown.** Name the file in chat; never attach an `.html` file, and never produce a PDF or
   a spreadsheet in this release. Delivery to the recipients list is not part of this release; the list in
   `context.md` is stored for later (FR01.07, FR08.10 out of scope).
11. **Chat summary.** One short paragraph: the report kind and path, the counts, the single most important item,
   reminders, and the limits. When a daily report has nothing new, `NOTHING NEW` plus any reminders, and write no
   report file.

## Output

Daily digest:

```markdown
# Daily digest <YYYY-MM-DD>

## What matters today
- <top item with its source and score>

## Internal intelligence
- <finding> - <why it matters> - `<inbox file>`

## External intelligence
- <event, award or news> - <deadline> - <official URL>

## Cross-source insights
- <what the combination shows> - <internal file> + <external URL>

## What people care about
1. `<theme>` - <n> insights, <n> sources (positive <n>, negative <n>, mixed <n>, neutral <n>). "<quote>" (<source>). INS-<n>.
2. ...

## What they like
- "<quote>" - <theme> (<source>)

## What frustrates them
- "<quote>" - <theme> (<source>)

## Rising / fading
- Rising: `<theme>` (<previous> -> <now>)
- No previous window with data yet: no rising or fading.

## Opportunities and reminders
- <name> - <n> days left (<date>) - <action>, owner: <role>

## Content ideas
- <one-line idea, never a finished post>

## Sources
- <URL> (read <date>)
- `<inbox file>`

## Limitations
- <what was not searched, not reached, or unverified>

## Confidential (owner only)
- [confidential] <item> - <why it matters>
```

Weekly digest: the same sections plus `## The week in one paragraph`, `## What people care about` (always, from
`themes --days 7 --compare`), `## KPIs (last 7 days)` (always, from `kpis --days 7`), `## Decisions you made` (from
`community/feedback.md`) and `## Next week` (three actions with owner roles and dates). It covers Monday to Sunday
and repeats only items new since the previous weekly report.

Monthly research report: the seven parts of the standard structure (`Executive Summary`, `Internal Intelligence`,
`External Intelligence`, `Cross-source Insights`, `Opportunities & Risks`, `Recommended Actions`,
`Sources & Limitations`), named `monthly-<YYYY-MM-DD>.md` with the last day of the month. Open section 2 with the
sentiment-themes block from `themes --days 30 --compare` (always), with the same sample limit.

Opportunity alert, for one item whose deadline or date changed or falls within 7 days:

```markdown
# Opportunity alert <YYYY-MM-DD>

- **<name>** (OPP-<n>) - <type> - <field> moved from <old> to <new> (verified <date>)
- Deadline: <date> (<n> days left) - <verified|unverified>
- Fit: <one sentence> - Owner: <role>
- Next action: <action> by <date>
- Source: <official URL>
```

## Quality checklist

- [ ] Only ids returned by `new-since` appear as new; nothing repeats from the previous report of the same kind.
- [ ] The sentiment-themes block appears when the rule requires it, and every count in it matches `themes`.
- [ ] The weekly report shows the `kpis --days 7` values; a null reject rate is explained.
- [ ] Every claim has a URL or an inbox file, and the Sources section lists all of them.
- [ ] The Limitations section is present and honest about gaps and unverified dates.
- [ ] Confidential items are in their own section, flagged.
- [ ] The file is Markdown and its path is named in chat.
- [ ] Counts in the chat summary match the report.

## Guardrails

**Never**
- Send, email or forward the report, or publish it anywhere.
- Add an item, a date or a number that is not in `insights.jsonl`, `opportunities.json`, the helper's JSON or this
  run's sources.
- Present an unverified deadline as confirmed or an expired item as open.
- Put a confidential item in a section meant to be shared, or in the chat summary's body.
- Produce HTML, a PDF or a spreadsheet.

**Ask first**
- Using a custom template that removes the Sources or Limitations section; say which rule it breaks.
- Sending the report to the recipients list (not available in this release; offer the file instead).
- Mentioning a confidential item outside the owner's chat.

## Example

**Request:** "Bản tin tuần này có gì?" (Friday, the previous weekly report was last Friday.)

**Response outline:** `last-report weekly` finds last week's file; `new-since` returns four insights and two
opportunities. `themes --days 7 --compare` gives `compute access` first with three sources and a non-empty previous
window, so rising and fading are shown. `kpis --days 7` gives four new insights, one reject, a reject rate of 0.2 and
one open owner item. The report is written as `community/reports/weekly-2026-12-13.md` with the week in one
paragraph, the four items ordered by priority, the sentiment-themes block, the KPI section, the decisions recorded in
`feedback.md`, three actions for next week, six sources, a limitation that Exa stopped at 25 searches, and one
confidential item at the end. The chat answer names the path and counts.

*Next:* `feedback-memory` turns the owner's answers into changes; `opportunity-tracker` keeps the calendar current.
