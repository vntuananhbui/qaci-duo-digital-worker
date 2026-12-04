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

Slots are a hypothesis until the account's own numbers say otherwise. This skill sets them, tests them one variable at a time, and writes what it learns.

## When to use

- Planning or drafting posts (`plan-content-calendar`, `daily-news-post`) and when a time experiment closes.
- **Not for:** how many posts a day (that is the owner-confirmed cadence in `campaign.yaml`) or which format (`format-rotation`).

## Inputs

| Input | Source |
|---|---|
| Posts per day and the minimum gap | `campaign.yaml` `limits.posts_per_day`, `limits.min_gap_minutes` (default 180) |
| The account's time zone and audience | `campaign.yaml` `timezone`, `brand/BRIEF.md` |
| Results | `metrics.jsonl` (24h engagement rate and reach by hour), `accounts/<id>/kpi_daily.jsonl` |
| Running experiments | `experiments.jsonl` |

## Procedure

1. **Start from a prior, say it is a prior.** Public benchmarks disagree: one large study puts the best Facebook window at Tuesday and Wednesday around midday to evening, another at weekday mornings. Use them only to pick the first candidate slots (for example 08:00-09:00, 12:00-13:00, 19:00-21:00 local time) and write "prior, not tested" in the note.
2. **Fill the day.** Place as many posts as the cadence allows, in candidate slots at least the minimum gap apart, inside the time zone of the audience. Fewer ideas than slots: leave the slots empty. Never move a post later than its approved time without recording why.
3. **Run one experiment at a time.** Variable: the hour. Arms: two candidate slots. Hold the format, the pillar and the hook style constant (compare only like with like). Write `experiments.jsonl`: `{id, opened, account, variable: "post_time", arms, metric: "engagement_rate", min_n_per_arm: 5, holds, status: "running"}` and put `experiment_id` and `arm` on each draft.
4. **Close it only with enough data.** At least 5 measured posts per arm, medians of the 24h engagement rate, the dates of the window, and the confounders you can name (topic, day of the week, a video that day). Fewer: keep it `running` and say "hint only". A result gets a `confidence` and an expiry (default 90 days).
5. **Record the choice** as a `choice` row in `decisions.jsonl`, and write the slots that are in force with their evidence in `accounts/<id>/SUMMARY.md` ("Posting times": slot, n, median engagement rate, confidence). Add a lesson to `accounts/<id>/learnings.md` only through `learn-from-feedback`.
6. **Posting more often is its own experiment** (for example 1 versus 3 a day): never run it together with a time experiment on the same account.

## Output

A list of `scheduled_for` times for the drafts, the current slots with their evidence, and any experiment row written.

## Quality checklist

- [ ] Every slot is at least `min_gap_minutes` after the previous post of the account, and the day does not exceed `posts_per_day`.
- [ ] Priors are labelled as priors; no result is called a finding with fewer than 5 posts per arm.
- [ ] One variable changed at a time; the rest held constant.

## Guardrails

**Never**
- Post to hit a number, or schedule a second post inside the gap.
- Treat a quiet or loud hour of one week as a rule.
- Change a slot an owner asked for explicitly.
