---
name: plan-content-calendar
title: Plan a month of social media content
description: Plan posting slots as planned and drafted posts.
triggers: content calendar, content plan, plan content, plan next month, plan the month, social media plan, posting schedule, editorial calendar, plan posts, content for next month
tags: marketing, social-media, planning, calendar
license: Unspecified
author: QACI Duo
---

# Plan a month of social media content

Turns the campaign into a month of slots the team can review. The plan lives in `posts.jsonl`: each planned post is a
`drafted` event with `scheduled_for`. `campaigns/<id>/CALENDAR.md` is only a rendered copy for people to read; never
edit it by hand and never treat it as the source. Week 1 is written in full; later weeks are outlines, drafted one
week at a time so each week can use the latest numbers and learnings.

## When to use

- "Plan next month's content", "make a posting schedule", a launch that needs a month of posts, or the weekly run
  finding fewer than 7 days of slots planned.
- **Not for:** one news post (`daily-news-post`), publishing (`publish-social-post`), choosing the exact hour
  (`posting-times`), or video scripts (`video-handoff`).

## Inputs

Read these; ask the owner only for what is missing, once, with a `Default:`, and put the question in `NEXT.md`.

| Input | Where | If missing |
|---|---|---|
| Accounts, pillars and their share, goal, forbidden topics | `campaigns/<id>/campaign.yaml` | run `campaign-setup` |
| Cadence and limits | `campaign.yaml`: `cadence`, `limits.posts_per_day`, `limits.min_gap_minutes` | 1 post a day per main account until the owner confirms the cadence in `campaign-setup` |
| Brand rules and facts | `brand/BRIEF.md`, `brand/FACTS.md` (`brand-facts`), `brand/knowledge/INDEX.md` (`expert-knowledge`) | gap stays `[Owner fills: …]` |
| Ideas | `backlog.jsonl` (last line per `idea_id`, `status: new`) and `research/` | an empty slot, see step 2 |
| Learnings | `accounts/<id>/learnings.md` | none applied |
| Recent posts | `posts.jsonl` (`tail`) | — |

## Procedure

1. **Run `node marketing/scripts/cli.mjs gate <campaign>`** and obey it. Then read the inputs above (`tail` or `grep`
   the JSONL files, never read one whole).
2. **Lay out the slots** per account for the month: the number a day comes from `limits.posts_per_day`, each at least
   `limits.min_gap_minutes` apart, and never above `limits.posts_per_week`. Times come from the `posting-times`
   skill, not from this skill. A slot with no sourced idea in `backlog.jsonl` stays empty: do not invent a topic to
   fill it, and say how many slots are empty. Ask `social-listening` or `news-hook` to look for ideas if many are.
3. **Assign pillars** so the month matches the shares in `campaign.yaml` per account (round to the nearest post;
   show planned share vs target). Pick each slot's idea from `backlog.jsonl`; mark it `picked` with a new line.
4. **Assign formats** with `format-rotation` (it reads `metrics.jsonl`; at most 2 posts in a row with the same
   format per account). Check each format against `post-formats`.
5. **Read active learnings** (confidence medium or higher, not expired) from `accounts/<id>/learnings.md`, apply the
   ones whose "Applies to" fits, and record their ids as `applied_learnings`. `learn-from-feedback` owns writing them.
6. **Draft week 1 in full, outline later weeks.** To write a draft open, in order: `expert-knowledge` (one topic
   file), `post-formats`, `brand-facts`, `fact-check` (claims with URL and verbatim quote, saved in
   `claims/<post-id>.json`) and `plain-writing`. Save it to `drafts/<post-id>.md`. For the brand's quantum and AI
   topics, state whether each statement is theory, a lab demonstration or a product, and give a performance claim
   only with its problem, its conditions and a source. News slots are not pre-written: they are left to
   `daily-news-post`. Video posts get a one-line idea for `video-handoff`. Outlines (angle, pillar, format, topic,
   time, image brief) are `planned` events in `posts.jsonl` (no `draft_path` yet), shown in the CALENDAR.md view; an
   outline is turned into a `drafted` event when its draft is written. Outline only the next 3 days, not the month:
   at 2 to 3 posts a day, a month of outlines would go stale before it is used.
7. **Record each full draft** by tier (`campaign.yaml: autonomy.per_action.publish_post`):
   - Always append a `drafted` event to `posts.jsonl` with `pillar, format, topic, scheduled_for, draft_path,
     applied_learnings, by`. A draft with `[Owner fills` gets a `blocked` event and is listed in `NEXT.md`.
   - **A0:** stop there. **A1:** append `awaiting_approval`. **A2:** only after `fact-check` passes, freeze the text
     in `approved/<post-id>.md` and append `approved` with `approved_by: policy:A2`, `approved_path`,
     `text_sha256`, `edited: false`.
   - Publishing belongs to `publish-social-post`. Never publish or schedule from here.
8. **Render** `campaigns/<id>/CALENDAR.md` from `posts.jsonl` (date, account, pillar, format, topic, status) and
   point to it in the reply. Log tier-bound assumptions (for example an unconfirmed cadence) in `decisions.jsonl`.
9. **Optional export.** If the owner asks and Google Sheets is connected, export the table with
   `GOOGLESHEETS_CREATE_GOOGLE_SHEET1` (`title`; gives the spreadsheet id), `GOOGLESHEETS_GET_SHEET_NAMES`
   (`spreadsheet_id`) and `GOOGLESHEETS_SPREADSHEETS_VALUES_APPEND` (`spreadsheetId`, `range` = a sheet name it
   returned, `values` = rows, `valueInputOption: "RAW"`). Load them through `COMPOSIO_SEARCH_TOOLS` and take
   parameter names from the schema it returns. Not connected: say so in one sentence and skip.

## Output

The `posts.jsonl` events above, `drafts/<post-id>.md` files, and the rendered view:

```markdown
# Content calendar <month> (<campaign>)   [rendered from posts.jsonl, do not edit]
Cadence: <posts/day per account>, gap >= <n> min, confirmed by <owner|not yet: 1 a day>
Pillar share planned vs target: explain 38%/35%, ...   Empty slots (no sourced idea): <n>
| Date / time | Account | Pillar | Format | Topic | Status | Learnings |
```

## Quality checklist

- [ ] Posts per day, gap and posts per week match `campaign.yaml`; no cadence confirmed means 1 a day.
- [ ] No filler: every filled slot has a backlog idea, an empty slot is reported.
- [ ] Pillar share within one post of target per account; at most 2 posts in a row with the same format.
- [ ] Every draft has `applied_learnings` (may be empty), a claims file and a matching event for its tier.
- [ ] Quantum and AI statements are labelled theory, lab demonstration or product.
- [ ] Items with `[Owner fills` are `blocked` and listed in `NEXT.md`.

## Guardrails

**Never**
- Publish, schedule or send anything while planning.
- Promise prices or discounts not in `brand/FACTS.md`, or invent customers, metrics or news.
- Edit an old `posts.jsonl` line or an approved text: add a new line or a new draft.
- Use a number that does not come from `metrics.jsonl` or `node marketing/scripts/cli.mjs rollup`; write "not measured".

**Ask first**
- Adding an account, changing the cadence or limits, anything involving paid ads.

## Example

**Request:** "Plan next month for the AI and quantum Page and Instagram."

**Response outline:** Reads `campaign.yaml` (Page 3 a day, Instagram 2, gap 180 min, confirmed). Times from
`posting-times`. 41 backlog ideas fill 60 of 84 week 1 to 4 slots; 24 stay empty and are listed. Week 1 drafted in
full at A1 (`drafted` + `awaiting_approval`), later weeks outlined, `applied_learnings: [L-0003]` where it fits, and
CALENDAR.md rendered.
