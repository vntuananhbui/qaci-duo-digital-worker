---
name: format-rotation
title: Choose the post format from real performance
description: Pick each post's format from measured results.
triggers: format rotation, which format, choose a format, best performing format, format mix
tags: marketing, social-media, analytics, formats
license: Unspecified
author: QACI Duo
---

# Choose the post format from real performance

The format of each post is chosen from measured results, not habit, and the reason is written down with the numbers
so the owner can check it. There is no rotation file: the answer is recomputed from `metrics.jsonl` each time.

## When to use

- Before drafting any post (`daily-news-post`, `plan-content-calendar`), and when the weekly report proposes next
  week's mix.
- **Not for:** writing the post (`post-formats`), choosing the hour (`posting-times`), or the full weekly numbers
  (`social-weekly-report`).

## Inputs

| Input | Required | Where |
|---|---|---|
| Account (id in `accounts/`) | yes | the draft being made |
| Today's date | yes | system date |
| Published posts of the last 14 days with format | yes | `posts.jsonl` (`drafted` events carry `format`; `published` events show what went out) |
| Measured results | yes | `metrics.jsonl` (window `24h` or `72h`), or `node marketing/scripts/cli.mjs rollup <campaign-dir>` |
| Active learnings about formats | no | `accounts/<id>/learnings.md` (confidence medium or higher, not expired) |

## Procedure

1. **Collect the last 14 days** of published posts on this account: format, reach, engagements, engagement rate,
   joined to `metrics.jsonl` by `post_id`. Take the numbers from `metrics.jsonl` or `rollup`, never from memory.
   *Check:* a `null` is "not measured", never 0; a post with a `null` rate is left out of the median and counted as
   unmeasured. A post that was not published or that failed is not counted at all.
2. **Score each format** on this account: the median engagement rate of its measured posts and how many posts that
   is. Use one window (24h) for all posts so they are comparable.
3. **Pick the format** with this rule:
   - About 70% of posts use the best-scoring format; 30% try a less-used format (the one with the fewest posts in
     14 days). Count the last 10 published posts of the account in `posts.jsonl`: if fewer than 3 were tries, this
     post is a try. No counter file is kept.
   - **At most 2 posts in a row with the same format on one account** (never 3). Look at the last two `drafted` or
     `published` posts, including drafts already planned for earlier times: if both used it, pick the next best.
     This is the one rotation rule; every other skill points here.
   - A format with **fewer than 2 measured posts** has a score that is a hint only: say so and do not call it best.
     With no measured post at all, rotate through the formats and say "not measured".
   - `deep-dive` only where `post-formats` allows it.
   - An active learning about formats may break a tie or set the try, and is recorded as `applied_learnings`; it does
     not override the 2-in-a-row rule. `learn-from-feedback` owns writing learnings.
4. **Write the reason** in the draft note with the real numbers, for example:
   `Format: practitioner (best: median ER 4.1% over 5 posts, 2026-11-11 to 2026-11-24, from metrics.jsonl; last two
   posts were news).` or `Format: landscape (try; 1 measured post, hint only).`

## Output

One line in the draft note and in the `drafted` event's `format` field:
`Format: <format> (<best|try|forced by the max-2-in-a-row rule|not measured>; <numbers with date range>)`.

## Quality checklist

- [ ] Numbers come from `metrics.jsonl` or `rollup`, with the date range; `null` is never counted as 0.
- [ ] At most 2 posts in a row with the same format on one account, planned drafts included.
- [ ] Under 2 measured posts is labelled a hint.
- [ ] No rotation file was read or written.

## Guardrails

**Never**
- Invent or round up a metric to justify a format.
- Count a post that was not published, or that failed, as measured.
- Treat a hint as a finding or write a learning (that is `learn-from-feedback`, with its own minimums).

## Example

**Request:** "Which format should the next Page post use?"

**Response outline:** Table for the Page, last 14 days from `metrics.jsonl` (24h window). news 3.2% over 4 posts,
landscape 2.1% over 3, practitioner 1 post (hint only, 1 post unmeasured). Last two posts: news, news. So
landscape, with the reason line written into the note.
