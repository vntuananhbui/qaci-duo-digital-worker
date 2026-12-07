---
name: social-weekly-report
title: Weekly social media report
description: The weekly report from computed numbers.
triggers: weekly report, weekly campaign report, trend of improvement, autonomy figures, social report, report for last week, which format worked, performance report, how did our posts do, social media report, insights report
tags: marketing, social-media, analytics, report
license: Unspecified
author: QACI Duo
---

# Weekly social media report

Every number comes from a tool reading, `metrics.jsonl`, `kpi_daily.jsonl` or the rollup script, never your own arithmetic. Delivering is not an outward action.

## When to use

- A weekly report is asked for, (there is no weekly routine unless the owner asks for one).
- **Not for:** one post's format (`format-rotation`), the daily summary (`autopilot-report`), writing a learning (`learn-from-feedback`).

## Setup

- Range: last full week in `timezone` from `campaign.yaml`, unless the owner gives one. Campaign: active one in `marketing/INDEX.md`.
- Tools: Facebook, Threads, Google Analytics and Sheets only when the app is enabled. **Call `COMPOSIO_SEARCH_TOOLS` once per session** (toolkits `facebook`, `threads`, `google_analytics`, `googlesheets`; Instagram insights and comments are read-only), write down the tool names and parameters, reuse them, take them from the schema; run through `COMPOSIO_MULTI_EXECUTE_TOOL`. No app tools at all: tell the owner in one sentence to enable Facebook at minimum (Settings, then Apps) and stop. One app missing: "not measured (app not connected)", carry on.
- Page posts: fetch by `since`/`until`, set the limit per page of results and request only the fields needed. Use post-level insights; never metrics the schema marks deprecated.

## Steps

1. Write the range at the top of every table.
2. Pull numbers per account. For browser channels read visible stats (`browser-posting`). Append one line per (post, window) to `metrics.jsonl` (unreadable is `null`, never 0) and one day per account to `kpi_daily.jsonl`.
3. Run `node marketing/scripts/cli.mjs rollup marketing/campaigns/<id> --write`, then paste or attach its figures. Never edit its block or add up by hand. If it fails, say "not computed".
4. Per post and format: reach, engagements, ER; per format per channel, posts and median ER; top and bottom posts with a likely reason (format, topic, hook, time), never a proven cause.
5. Trend per account: recent posts versus the previous group of equal size; show n and mark small n "hint only".
6. Applied learnings: list `applied_learnings` from `posts.jsonl` with their result next to the account median. Say correlation, name confounders (topic, time, format, news, small n); never "worked" or "proven".
7. Autonomy and incidents from the rollup, `actions.jsonl` and `decisions.jsonl`. Usage: agent estimate and server ledger on separate lines, never summed. Operations: failed (exact error), blocked, waiting, replies sent, locked accounts.
8. Experiments in `experiments.jsonl`: per arm days, posts, median ER, n against `min_n_per_arm`; below it, no verdict.
9. Next week: format mix by `format-rotation`, slots by `posting-times`, and three actions, each tied to a number and respecting `limits.*` and `autonomy.per_action`.
10. Save `reports/<YYYY>-W<ww>.md`, attach it with `attach_file` (Markdown), summarise in chat. Sheets only if asked.

## Rules

**Never:** invent, estimate or carry over a metric (not measured is "not measured", not 0); present a reason or learning as proven; delete or publish anything; touch ads, boosts or page settings; include commenters' personal data.
**Ask first:** sharing the report outside chat (shared Sheets).

## Output

```markdown
---
schema_version: 1
doc: weekly_report
campaign: <id>
range: "<start>/<end>"
---
# Social report <start> to <end> (<timezone>)
## Summary
## Top and bottom posts
## By format
## Trend
## Learnings applied
## Autonomy, usage, operations
## Next week (3 actions, each with its number)
Not measured: <metric> (<reason>)
```
