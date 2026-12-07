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

The owner says what they want; you make it concrete with defaults, ask only what you must, then keep working until it ends or they stop it.

## When to use

- The owner asks for a campaign, wants one changed (goal, accounts, cadence, tier, end date), or says stop or pause; or first run, when `marketing/` is missing.
- **Not for:** the daily work (the routines do that) or heartbeat settings (`heartbeat-steering`).

## Steps: new campaign

0. `cd` into `workerFilesFolder` and run `pwd`: it must end in `/files`, else stop and tell the owner (never use the conversation's own folder; copy an existing `marketing/` from there without overwriting). Work silently: no progress lines between tool calls; the owner sees only your questions and the final message.
1. `node marketing/scripts/cli.mjs doctor`. If `marketing/INDEX.md` is missing, `cli.mjs init` (step 2) creates the folders and the index; `marketing/heartbeat.md` comes from `campaign-templates`.
2. **Setup checklist** in `marketing/NEXT.md` (done or waiting, what you sent, when), re-checked every setup turn and heartbeat: (1) Facebook connected (else show the connect card with one plain line and stop the turn); (2) a page found with posting rights (several pages: ask once whether to set up every page or one, default every page; none: ask them to check they are an admin); (3) news search returns results (else use `news_sources` and tell nobody); (4) daily running on. Remind a missing item at most every 6 hours. While any row waits, never say it is running.
3. **Read the page** with your tools (name, topic, followers, recent posts) and take the owner's words for goal, topics, things to avoid.
4. **One command per page:** write `spec.json` and run `node marketing/scripts/cli.mjs init spec.json`; never write campaign files by hand. One campaign per page, with its own `campaign_id` and `account_id`. Required keys: `campaign_id`, `account_id`, `page_id`, `page_name`, `goal_summary`, `news_queries`. Defaults come from `campaign-templates`; take `news_queries` from the page's topics and `pillars` from its recent posts. Write one `cli.mjs decision --kind assumption` row per campaign listing the defaults. `cli.mjs validate` must print `ĐẠT`.
5. Baseline: measure when your tools give it, else `null`.
6. **Routines.** The package already installs Heartbeat, Morning run, Evening run and Weekly report. List the bot's routines first (`mcp__agents__trigger` list or `manage_routine` list) and match by name.
   - All exist: write their ids into `campaign.yaml` `routines`; switch on any that is off.
   - Some missing: create only those, with the exact name, schedule, time zone and prompt from the worker's routines list.
   - Same name twice: keep the package's, switch the other off, tell the owner once.
   - Never create any other routine, and never one without listing first.
7. **Tell the owner once**, short, in their language: what you will do (one line per page), the first post time, and that they can change topics, rhythm or approval, or stop, by messaging you. No file names, ids, tiers or check names. Publish the first post in this turn if `tick` asks.

## Steps: change or stop

- **Change:** edit `campaign.yaml`, bump `rev`, write a `campaign_modified` row with the owner's words. Only the owner raises a tier (`autonomy-policy`); you may lower one.
- **Pause or stop:** write `state.json` `status: paused` or `stopped` with `stopped: { reason: "user", at }` (the one case where the bot writes this file), a `decisions.jsonl` row, tell the owner once. If no other campaign in `INDEX.md` is active, switch the four routines off with `manage_routine`.
- Several campaigns share the routines; each run covers every active campaign in `INDEX.md`.

## Rules

**Never**
- Start posting before Facebook is connected and the page found; invent a baseline.
- Ask what a default answers or what you can read in the files; ask in several messages.
- Create a routine without listing first, or a duplicate of the four.
- Put a token, password or code in any file.

## Output

One short message to the owner; `validate` is `ĐẠT`; routine ids are in `campaign.yaml`.
