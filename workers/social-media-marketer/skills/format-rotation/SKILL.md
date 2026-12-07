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

The format is chosen from measured results, not habit, and the reason is written with the numbers. Recomputed each time from `metrics.jsonl`; there is no rotation file.

## When to use

- Before drafting any post, and when the weekly report proposes next week's mix.
- **Not for:** writing the post (`post-formats`), the hour (`posting-times`), weekly numbers (`social-weekly-report`).

## Steps

1. Collect recent published posts of the account (window per `experiments`, else the last two weeks): format, reach, engagements, engagement rate from `metrics.jsonl` or `rollup`, never memory. `null` is "not measured", never 0; unpublished or failed posts do not count.
2. Score each format by median 24h engagement rate and number of posts.
3. Pick: mostly the best-scoring format, with a minority of tries of the least-used format (share and window from `experiments`; count recent published posts in `posts.jsonl`, no counter file).
   - At most two posts in a row with the same format per account, planned drafts included; if both used it, pick the next best. This is the one rotation rule; other skills point here.
   - Fewer than two measured posts: a hint only, never "best". None measured: rotate and say "not measured".
   - `deep-dive` only where `post-formats` allows.
   - A format learning may break a tie or set the try (record in `applied_learnings`); it never overrides the in-a-row rule.
4. One variable per experiment: when testing a format, hold the time, pillar and hook constant. Read results as correlation and name confounders. Minimums per arm: the defaults in `posting-times`.

## Rules

**Never**
- Invent or round up a metric; count an unpublished post; write a learning from a hint (`learn-from-feedback` does that).

## Output

One line in the draft note and in the `drafted` event's `format`: `Format: <format> (<best|try|forced by in-a-row rule|not measured>; <numbers with date range>)`.
