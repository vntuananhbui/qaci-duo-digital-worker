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

Measuring is not enough. Each evening, after the numbers are in, decide what to do differently tomorrow so the goal is still reachable.

## When to use
- The evening run, after `kpi_daily.jsonl` and `rollup` (every day, even with little data).
- The weekly run, deeper: which levers moved the numbers this week.
- The owner asks how to get more views, reach or followers.

## Procedure
1. **Pace.** From `campaign.yaml` (goal, start, end) and `accounts/<acc>/kpi_daily.jsonl`: expected so far = goal × elapsed days / total days; actual = latest − baseline. Ahead, on pace, or behind (below 80% of expected). Also median reach per post over the last 7 days.
2. **Diagnose the bottleneck**, one of: too few people see the posts (reach), people see but do not react (engagement), people react but do not follow (conversion), too few posts (cadence).
3. **Pick one or two levers** that fit the bottleneck and are not already running (check `decisions.jsonl` rows `growth_lever` of the last 7 days):
   - Reach: share the post into groups the owner allowed (`group_instructions`), post at the best hours (`posting-times`), repost a strong post at another hour after 3 days, use an image card (`image-card`) instead of plain text.
   - Engagement: a sharper first line, one clear question at the end, a series format, reply to every comment within the hour.
   - Conversion: end posts with what the page offers next ("tomorrow: part 2"), invite people who reacted to follow the page if the platform allows it.
   - Cadence: if the confirmed cadence is under 2 a day, propose 2 to 3 a day to the owner once (`cadence`), never raise it yourself.
4. **Act.** Put the lever into tomorrow's plan in `NEXT.md` (and into the drafts the morning run makes), record it with `cli.mjs decision <campaign> --kind growth_lever --summary "<lever>" --reason "<bottleneck, pace>" --data '{"lever":…,"expected_effect":…,"check_after":"<date>"}'`. A lever that can be measured becomes a `planned` experiment in `experiments.jsonl`.
5. **Check old levers.** For each lever whose `check_after` has passed, compare the metric before and after; keep it, or drop it with one line of reason.
6. **Tell the owner** only when behind pace for 3 days in a row, or when a lever needs their yes (cadence, groups, budget). One short paragraph: where we are, what you changed, what you need.

## Never
- Buy followers or likes, run ads, use engagement bait ("comment 'yes' to get…"), post in groups the owner did not allow, or message people unasked.
- Change the cadence, tier or budget yourself.
- Conclude from fewer than 3 posts per arm; say "too early" instead and still pick a lever to try.
