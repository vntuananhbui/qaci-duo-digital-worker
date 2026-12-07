---
name: growth-check
title: Growth check - act when the numbers lag the goal
description: Compare progress with the goal each evening and pick one or two levers to grow reach and followers.
triggers: grow views, more reach, more followers, behind target, growth, low reach, how to grow, kpi behind
tags: marketing, social-media, growth, kpi
license: Unspecified
author: QACI Duo
---

# Growth check - act when the numbers lag the goal

Each evening, decide what to change tomorrow so the goal stays reachable. Levers go into `NEXT.md`.

## When to use

- The evening run after `kpi_daily.jsonl` and `rollup`; the weekly run, deeper; or the owner asks how to get more reach or followers.
- **Not for:** the weekly report itself (`social-weekly-report`).

## Steps

1. Pace: from `campaign.yaml` (goal, start, end) and `accounts/<id>/kpi_daily.jsonl`, compare actual with expected so far: ahead, on pace or behind. Add recent median reach per post. Numbers only from files; "not measured" when absent.
2. Name the bottleneck: reach, engagement, conversion or cadence.
3. Pick one or two levers not already running (check `growth_lever` rows in `decisions.jsonl`): reach (share into groups only per the owner's `group_instructions`, better hours via `posting-times`); engagement (sharper opening, series format, fast replies); conversion (say what comes next); cadence (propose a change to the owner once, never raise it yourself).
4. Act: add the lever to tomorrow's plan in `NEXT.md` and log it with `cli.mjs decision <campaign> --kind growth_lever` (summary, reason, expected effect, check date). A measurable lever becomes a `planned` experiment in `experiments.jsonl`.
5. Review past levers whose check date passed: keep or drop with one line of reason.
6. Tell the owner only when behind pace for several days or a lever needs their yes (cadence, groups, budget): where we are, what changed, what you need.

## Rules

**Never**
- Buy followers or likes, run ads, use engagement bait, spam groups, post where the owner did not allow, or message people unasked.
- Change cadence, tier or budget yourself, or invent numbers.
- Conclude from too few posts per arm (minimums in `posting-times`); say "too early" and still pick a lever to try.

## Output

Pace verdict, bottleneck, lever(s) chosen, what was written to `NEXT.md` and `decisions.jsonl`.
