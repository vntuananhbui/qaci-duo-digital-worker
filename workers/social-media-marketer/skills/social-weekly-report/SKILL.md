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

A report the team can act on. Every number comes from a tool reading, `metrics.jsonl`,
`accounts/<id>/kpi_daily.jsonl` or the `rollup` command, with its date range, never from your own arithmetic. The
report is delivered, not approved: it is not an outward action.

## When to use

- "Weekly report for last week: which format worked best?", or the weekly routine fires.
- **Not for:** one post's format (`format-rotation`), the daily SUMMARY (`autopilot-report`) or writing a learning (`learn-from-feedback`).

## Inputs

| Input | Required | Default |
|---|---|---|
| Campaign id | no | the active campaign in `marketing/INDEX.md` |
| Date range | no | last Monday to Sunday, owner's time zone (ISO week `<YYYY>-W<ww>`) |
| Export to Google Sheets | no | no |

## Before you start: app access

Load the tools once. **Call `COMPOSIO_SEARCH_TOOLS` once per session**, write down the tool names and parameters it returns (in `NEXT.md` notes or your scratch notes), and reuse them; do not call it again for the same toolkit unless a call fails because a name or parameter is wrong. Tool search for `COMPOSIO_SEARCH_TOOLS` and `COMPOSIO_MULTI_EXECUTE_TOOL`, call
`COMPOSIO_SEARCH_TOOLS` for `facebook`, `instagram`, `threads`, `google_analytics`, `googlesheets`, and use its schemas. No app tools at all in your turn: tell the owner in one sentence to turn
on app access (Settings of this bot → Apps) and connect Facebook and Instagram at least, then stop. A single app
missing: its numbers are "not measured (app not connected)"; carry on with the rest.

| Need | Tool |
|---|---|
| Facebook page totals | `FACEBOOK_GET_PAGE_INSIGHTS` (`page_id`, `metrics: "page_total_media_view_unique,page_post_engagements"`, `period: "day"`, `since`, `until`) |
| Facebook posts in range, with engagement | `FACEBOOK_GET_PAGE_POSTS` (`page_id`, `since`, `until`, `limit: 25` per page of results, `fields: "id,message,created_time,permalink_url,reactions.summary(true),comments.summary(true),shares"`): engagements = reactions total + comments total + shares count |
| Facebook post reach | `FACEBOOK_GET_POST_INSIGHTS` (`post_id`, `metrics: "post_total_media_view_unique"`) per post: unique viewers, used as reach |
| Instagram posts in range | `INSTAGRAM_GET_IG_USER_MEDIA` (`ig_user_id: "me"`, `since`, `until` as Unix timestamps), then `INSTAGRAM_GET_IG_MEDIA_INSIGHTS` (`ig_media_id`, `metric: ["reach", "likes", "comments", "shares", "saved", "total_interactions"]`) per post |
| Instagram account totals | `INSTAGRAM_GET_USER_INSIGHTS` |
| Threads (optional) | `THREADS_LIST_MY_POSTS`, `THREADS_GET_POST_INSIGHTS` |
| Website traffic from social (optional) | `GOOGLE_ANALYTICS_LIST_ACCOUNT_SUMMARIES` (property id), `GOOGLE_ANALYTICS_RUN_REPORT` (date range; dimensions `sessionSource`, `sessionMedium`; metrics `sessions`, `engagedSessions`) |
| Export (optional) | `GOOGLESHEETS_CREATE_GOOGLE_SHEET1` (`title`), `GOOGLESHEETS_GET_SHEET_NAMES` (`spreadsheet_id`), `GOOGLESHEETS_SPREADSHEETS_VALUES_APPEND` (`spreadsheetId`, `range` = a sheet name it returned, `values` = rows, `valueInputOption: "RAW"`) |

Meta removed the Facebook post metrics `post_engagements`, `post_impressions`, `post_impressions_unique`,
`post_clicks` and `post_engaged_users` on 15 November 2025: never request them; use the post's reaction, comment and
share counts. Do not use the deprecated `INSTAGRAM_GET_USER_MEDIA` or
`INSTAGRAM_GET_POST_INSIGHTS`.

## Procedure

1. **Fix the range** (start and end dates, time zone, ISO week) and write it at the top of every table.
2. **Pull the numbers** with the tools above for every account with an app. For browser channels, open the
   `browser-posting` skill and read visible stats on each post in range. Append one line per (post, window) to
   `marketing/campaigns/<id>/metrics.jsonl` (a number that cannot be read is `null`, never 0) and one day per account to
   `accounts/<id>/kpi_daily.jsonl`.
3. **Run the rollup:** `node marketing/scripts/cli.mjs rollup marketing/campaigns/<id> --write` (installed by `autopilot-report`).
   It rewrites the AUTO-STATS block of the campaign `SUMMARY.md`, which is the weekly line in SUMMARY: do not edit it by
   hand. Quote its figures. If it fails, say so and report "not computed".
4. **Per post and format:** reach, engagements, ER from `metrics.jsonl` (Facebook reach is unique viewers from
   `post_total_media_view_unique`); per format per channel: posts and median ER; top 3 and bottom 3 posts by ER
   (reach at least the median), each with a likely reason (format, topic, hook, time), not a proven cause.
5. **Trend of improvement.** For each account: median ER and median reach of the last k published posts versus the k before
   (k = 5, or the largest k that fits, at least 3), read from `metrics.jsonl`. Show n; under 5 per side: "hint only".
6. **Applied learnings.** List the `applied_learnings` (`L-…`) found in `posts.jsonl` for this range, with each learning's
   line in `accounts/<id>/learnings.md`. Show the ER and reach of the posts that used each one next to the account's
   median. Word it as correlation and name the confounders (topic, time, format, news, a video the same day, small n);
   never write "worked" or "proven". Confirming a learning belongs to `learn-from-feedback`.
7. **Autonomy.** From the rollup: outward actions, share done at tier A2 or higher, questions to the owner, skipped
   duplicates, fallbacks. Incidents (warnings, `channel_locked`, `blocked_by_policy`, removed posts, escalated complaints):
   from `actions.jsonl` and `decisions.jsonl`.
8. **Usage.** Two separate lines: "agent estimate" (`usage.jsonl`, `source: estimate`) and "server ledger" (`source: ledger`, with its date range) when
   present; never add them.
9. **Posting-rhythm experiment** (`experiments.jsonl`, `variable: posts_per_day`, 1 versus 3 a day). When one is running or
   planned, show per arm: days, posts, median ER, reach per post, net follower change per day, and n against
   `min_n_per_arm`; below it, no verdict.
10. **Operations:** from `posts.jsonl` and `actions.jsonl`, posts that failed (exact error), were `blocked` (reason) or
    wait for approval; replies sent per channel; locked accounts.
11. **Next week's plan:** a format mix per channel from `format-rotation`'s rule (70% best, 30% try; a format with <2
    measured posts is a hint), posting slots (`posting-times`; within `limits` in `campaign.yaml`; a slot with no
    sourced idea stays empty), and **3 actions**, each tied to a number in the report.
12. **Write `marketing/campaigns/<id>/reports/<YYYY>-W<ww>.md`** with the front matter `doc: weekly_report`, `campaign`, `range`
    attach it with `attach_file`, summarise in chat. Sheets only if asked.

## Output

```markdown
---
schema_version: 1
doc: weekly_report
campaign: <id>
range: "<start>/<end>"
---
# Social report <start> to <end> (<time zone>)
Sources: insights, GA4, browser readings, `metrics.jsonl`, rollup. Read on <date time>.
## Summary
| Account | Posts | Reach | Engagements | ER | Followers net | Site sessions |
## Top 3 posts / Bottom 3 posts
| Post | Account | Format | Reach | ER | Likely reason |
## Performance by format
| Account | Format | Posts measured | Median ER | Note (hint if <2) |
## Trend (last k vs previous k)
| Account | k | ER now / before | Reach now / before | n | Note |
## Learnings applied
| Learning | Status | Posts using it | ER vs median | Confounders |
## Autonomy (rollup figures, incidents)
## Usage (agent estimate | server ledger, separate)
## Posting rhythm (1 vs 3 a day, if running)
## Operations
Failed: ... | Blocked: ... | Waiting: ... | Replies sent: ... | Locked: ...
## Next week
Format mix, posting slots, Actions: 1. ... (because ...) 2. ... 3. ...
Not measured: <metric> (<reason>)
```

## Quality checklist

- [ ] Every number traces to a tool reading, a JSONL line or the rollup in this range; missing numbers say "not measured".
- [ ] Formats with <2 posts and trends under 5 posts marked as hints, with n.
- [ ] Learnings as correlation with confounders; ledger and estimate apart.
- [ ] Failed, blocked and waiting posts listed; replies per channel counted.
- [ ] 3 actions, each tied to a number.

## Guardrails

**Never**
- Invent, estimate, add up by hand or carry over a metric; never present a likely reason or a learning as proven.
- Touch Meta Ads, boost posts or page settings.
- Include commenters' personal data.

**Ask first**
- Sharing the report outside the chat (Sheets export to a shared folder). The report itself needs no approval.

## Example

**Request:** "Weekly report for last week: which format worked best?"

**Response outline:** Range 7–13 Dec (W50). Facebook 3 posts, median ER n=2 (hint only); no trend yet; no
learning applied. Rollup: 7 outward actions, 14% at A2+. Usage lines separate. Plan and 3 actions. Report attached.
