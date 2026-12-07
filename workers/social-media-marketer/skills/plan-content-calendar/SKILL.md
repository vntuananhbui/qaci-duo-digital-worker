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

Turns the campaign into slots the owner can review. The record is `posts.jsonl`; `campaigns/<id>/CALENDAR.md` is a rendered copy, never edited by hand. Text only: no images, cards or video, and Instagram gets no posts.

## When to use

- "Plan next month's content", a launch needing a plan, or the weekly run finding too few upcoming days planned.
- Owner only wants to see content or try a piece: make a draft only, never approve or publish (`publish-social-post` does that).
- **Not for:** one news post (`daily-news-post`), publishing (`publish-social-post`), the hour (`posting-times`).

## Steps

1. Run `node marketing/scripts/cli.mjs gate <campaign>` and obey it. Read `campaign.yaml` (`pillars`, `cadence`, `limits`, `autonomy.per_action`), `brand/BRIEF.md`, `brand/FACTS.md`, `backlog.jsonl` (status `new`), and `tail` of `posts.jsonl`. Missing `cadence`: use the safe default `campaign-setup` defines. Missing input: ask once in `NEXT.md` with a `Default:`.
2. Lay out slots per account within `limits.posts_per_day`, `limits.min_gap_minutes` and `limits.posts_per_week`; times from `posting-times`. A slot with no sourced idea stays empty and is listed. Never post filler.
3. Assign pillars to match the `pillars` shares (show planned vs target); mark each picked idea `picked` in the backlog.
4. Assign formats with `format-rotation`, shapes from `post-formats`.
5. Read learnings still valid (not expired, confidence medium or higher) in `accounts/<id>/learnings.md`; apply those that fit and record ids as `applied_learnings`.
6. Draft the first week in full: open `expert-knowledge`, `post-formats`, `brand-facts`, `fact-check` (claims saved in `claims/<post-id>.json`), `plain-writing`; save `drafts/<post-id>.md`. Label theory, lab demo or product clearly; a performance claim needs problem, conditions and source. News slots are not pre-written; leave them to `daily-news-post`.
7. Later weeks are outlines only: `planned` events in `posts.jsonl` for the next few days, never the whole month.
8. Record each full draft by tier: append `drafted` (`pillar, format, topic, scheduled_for, draft_path, applied_learnings`). `[Owner fills` means `blocked` plus a line in `NEXT.md`. A0 stops; A1 adds `awaiting_approval`; A2 only after `fact-check` passes freezes `approved/<post-id>.md` and adds `approved` with `approved_by: policy:A2`, `approved_path`, `text_sha256`, `edited: false`.
9. Render `CALENDAR.md` from `posts.jsonl`; log assumptions in `decisions.jsonl`.
10. Optional Sheets export on request: find tools with `COMPOSIO_SEARCH_TOOLS`, take names and parameters from the schema; not connected: say so and skip.

## Rules

**Never**
- Publish or schedule from here; edit an old `posts.jsonl` line or approved text (add a new line or draft).
- Invent prices, customers, metrics or news; use a number not from `metrics.jsonl` or `rollup` ("not measured").

**Ask first**
- Adding an account, changing `cadence` or `limits`, any paid advertising.

## Output

The events above, `drafts/<post-id>.md` files, and a `CALENDAR.md` view with a header line (cadence and who confirmed it, planned vs target pillar share, empty-slot count) and a table of date/time, account, pillar, format, topic, status, learnings.

**Next:** `publish-social-post` at the approved time.
