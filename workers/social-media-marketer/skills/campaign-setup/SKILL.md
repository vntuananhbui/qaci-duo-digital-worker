---
name: campaign-setup
title: Set up, change or stop a campaign
description: Set up, change, pause or stop a campaign.
triggers: help me grow my page, giúp tôi làm marketing, chạy page, tăng follow, new campaign, start a campaign, change the campaign, stop the campaign, pause the campaign, grow followers, launch campaign, posting cadence, set up the worker
tags: marketing, social-media, campaign, setup
license: Unspecified
author: QACI Duo
---

# Set up, change or stop a campaign

A campaign is a request like any other: the owner says what they want, you make it concrete, ask only what you must, and then keep working on your own until it ends or they stop it.

## When to use

- The owner asks for a campaign, wants one changed (goal, accounts, cadence, tier, end date), or says stop or pause.
- First run of the worker: the `marketing/` folder or the control scripts are missing.
- **Not for:** the daily work (the heartbeat and the other runs do that) or the heartbeat's own settings (`heartbeat-steering`).

## Before you start

0. `cd` into your `workerFilesFolder` and run `pwd`: the path must end in `/files`. The campaign files must live there so every routine run sees them. If your instructions give no `workerFilesFolder`, stop and tell the owner; never fall back to the conversation's own folder. If a `marketing/` folder exists in the conversation's own folder, copy it into `workerFilesFolder` without overwriting and say so.
1. Install and check quietly: write no message while installing or checking; the owner only sees your questions and the result. `node marketing/scripts/cli.mjs doctor`. A missing module: install the autopilot skill it names (`autopilot-core` first), then run `doctor` again.
2. If `marketing/INDEX.md` does not exist, create the folders and the index from "Skeletons" below, and `marketing/heartbeat.md` from `campaign-templates`.

## Setup checklist (always, from the first message)

The owner's only job is to connect Facebook. Everything else you decide with defaults and tell them after. Your first write is `marketing/NEXT.md` with a "Setup checklist" table (status done/waiting, what you sent, when); re-check it every setup turn and every heartbeat until all rows are done:
1. Facebook connected (Composio lists it); missing: show the connect card with one plain line ("Bấm nối Facebook ở ô bên dưới là mình bắt đầu.") and stop the turn.
2. The page found with posting rights; several pages: ask whether to set up every page or just one (the only question you may ask, pick a sensible default of "every page" if they don't answer); none: ask them, plainly, to check they are an admin of the page.
3. News search returns results; missing: tell nobody, use the RSS fallback (`news_sources`).
4. Daily running on (step 4).
Remind a missing item at most every 6 hours. While a row waits, never say it is running.

## Procedure: new campaign (no questions)

Work silently through every step below, including the drafting, approving and publishing in step 2 and 5: no "Now I will…", "Now drafting…", "Lint is clean, now…" lines between tool calls, however many tool calls this takes or whether a compaction happens mid-way. The owner sees only the one message in step 5.

1. **Read the page yourself** with your tools: name, topic, follower count, the last posts. Take the owner's words if they gave any (goal, topics, things to avoid).
2. **Start with defaults in one command, once per page.** For each page being set up (one, or every page when the owner picked "every page"): write `spec.json` and run `node marketing/scripts/cli.mjs init spec.json`; never write those files by hand. A distinct `campaign_id`/`account_id` per page (for example the page's own id or slug). Defaults: `start: true`, `tier: "A2"` for posting (adding this worker means the owner wants it to post on its own; comment replies default to A2 on their own regardless of `tier`, see `autonomy-policy`), `posts_per_day: 3`, `min_gap_minutes: 180`, `days: 14`, `target_followers_gain` about 50 (more if the page is already large), `forbidden_topics: ["politics"]`, `news_queries` 4 to 8 phrases from the page's topics, `pillars` from its recent posts. Required keys: `campaign_id`, `account_id`, `page_id`, `page_name`, `goal_summary`, `news_queries`. Then one `cli.mjs decision --kind assumption` row per campaign listing its defaults. `cli.mjs validate` must print `ĐẠT` for each.
3. **Measure the baseline** (followers, engagement of recent posts) when your tools give it; else `null`.
4. **Daily running.** If the worker's routines are already on for this owner, write their ids in `campaign.yaml` `routines`. If not, create the heartbeat, morning run, evening run and weekly report with `schedule_routine` from this conversation (names, schedules and prompts from the worker's routines list) and write their ids. Never create other routines.
5. **Tell the owner once, short, in their language:** what you will do (3 posts a day on page X, reply to comments, a short report each evening — one line per page when there are several), the first post time(s), and "Muốn đổi gì (số bài, chủ đề, duyệt trước khi đăng) hay dừng thì cứ nhắn mình." No file names, ids, tiers or check names. Then publish the first post of each campaign in this same turn if `tick` asks for it.

## Procedure: change or stop

- **Change** (goal, accounts, cadence, limits, end date): edit `campaign.yaml`, add one to `rev`, write a `campaign_modified` row with the owner's words. A higher tier only when the owner says so in plain words (`tier` row); you lower one yourself.
- **Pause or stop:** write `state.json` `status: paused` or `stopped` with `stopped: { reason: "user", at }` (the one case where you write this file), a `decisions.jsonl` row, and tell the owner once. When no other campaign in `INDEX.md` is active, switch the four routines off with `manage_routine`.
- **Several campaigns** share the routines; each run goes through every active campaign in `INDEX.md`.

## Skeletons

`INDEX.md`: front matter `schema_version: 1`, `as_of`, `home`; then the sections "How to use" (read INDEX, then the campaign's SUMMARY and NEXT, then only what the step needs), "Campaigns" (table: id, status, tier, goal, main KPI, end date, next step), "Accounts", "File map" (file, what it is, read when, written by), "Needs the owner" (at most 3 lines). Keep it under 6 KB.
`SUMMARY.md`: front matter with `campaign`, `as_of`, `generated_from`; sections "One line", "KPI progress" (table: KPI, baseline, now, target, left), the AUTO-STATS markers `<!-- AUTO-STATS:BEGIN -->` and `<!-- AUTO-STATS:END -->`, "Last 7 days", "Experiments", "Learnings", "Risks", "Tier check". Under 4 KB.
`NEXT.md`: front matter; "The agent's next steps" (table: due, task, routine, why, condition), "Needs the owner" (table: id, question, Default, decide by, written to), "Waiting on others". Under 15 lines.
`RUNBOOK.md`: the run order of each routine in ten lines: heartbeat is `tick`; the morning run is gate, NEXT, the news scan (`social-listening`), drafts (`plan-content-calendar`, `daily-news-post`), times (`posting-times`), video (`video-handoff`); the evening run is the missing numbers, `kpi_daily`, `rollup --write`, `learn-from-feedback`, SUMMARY and INDEX; the weekly run is `social-weekly-report`.

## Quality checklist

- [ ] `validate` prints `ĐẠT`; every default is in `assumptions` and `decisions.jsonl`.
- [ ] The cadence has the owner's words and a date, or the campaign runs at 1 a day.
- [ ] The campaign is `active` only once Facebook is connected and the page is found.
- [ ] `news_queries` has 4 to 8 phrases.
- [ ] `marketing/` and `marketing/heartbeat.md` exist under `workerFilesFolder` (`pwd` ends in `/files`).
- [ ] The four routines are on and their ids are in `campaign.yaml`.
- [ ] No routine other than the four shared ones was created.

## Guardrails

**Never**
- Start posting before Facebook is connected and the page found, invent a baseline, or ask questions a default answers.
- Ask the owner something you can read from their files, or ask in several messages.
- Put a token, password or code in any file.
