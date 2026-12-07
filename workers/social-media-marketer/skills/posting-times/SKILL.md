---
name: posting-times
title: Choose posting times from data
description: Choose posting times from the account's data.
triggers: posting times, best time to post, schedule slots, posting schedule, time slots, post at what time, cadence slots
tags: marketing, social-media, scheduling, experiments
license: Unspecified
author: QACI Duo
---

# Choose posting times from data

Slots are a hypothesis until the account's own numbers say otherwise. Test one variable at a time and write what you learn. This skill holds the shared experiment defaults.

## When to use

- Planning or drafting posts, and when a time experiment closes.
- **Not for:** how many posts a day (`campaign.yaml` `cadence`, `limits`) or which format (`format-rotation`).

## Steps

1. Read `campaign.yaml` (`limits.posts_per_day`, `limits.min_gap_minutes`, `timezone`, `experiments`), `brand/BRIEF.md` for the audience, `metrics.jsonl`, `accounts/<id>/kpi_daily.jsonl`, `experiments.jsonl`.
2. First candidate slots come from public benchmarks or the cadence set at setup. Write "prior, not tested".
3. Fill the day within the limits and the audience's `timezone`. Fewer ideas than slots: leave slots empty. Never move a post later than its approved time without recording why.
4. One experiment at a time on the hour: two candidate slots, with format, pillar and hook held constant. Append to `experiments.jsonl` (id, opened, account, variable `post_time`, arms, metric `engagement_rate`, minimum posts per arm, status `running`); put `experiment_id` and `arm` on each draft.
5. Close only with enough data: the minimum posts per arm, median 24h engagement rate, the window dates and nameable confounders (topic, weekday). Not enough: keep `running`, say "hint only". A result gets `confidence` and an expiry.
6. Record a `choice` row in `decisions.jsonl` and the slots in force with evidence (n, median, confidence) in `accounts/<id>/SUMMARY.md`. Lessons go to `learnings.md` only through `learn-from-feedback`.
7. Posting density is its own experiment; never run it together with a time experiment on one account.

**Experiment defaults** (the owner overrides in `experiments`; other skills point here): at least 5 measured posts per arm; a result expires after 90 days.

## Rules

**Never**
- Post to hit a number; schedule inside `limits.min_gap_minutes`; treat one loud or quiet hour as a rule; change a slot the owner asked for.

## Output

`scheduled_for` times for the drafts, the slots in force with evidence, and any experiment row written.
