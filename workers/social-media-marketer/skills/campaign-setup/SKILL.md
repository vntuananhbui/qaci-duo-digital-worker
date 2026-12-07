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

A campaign is the owner's choice, never your starting point. You can write, schedule and reply without one. This skill is for when the owner wants you to run the page on your own.

## When to use

- The owner asks for a campaign or for you to "run" or "manage" the page, wants one changed, or says stop or pause.
- **Not for:** drafts, a single post, comment replies, or heartbeat settings (`heartbeat-steering`).

## Steps: new campaign

1. **Ask first, do nothing else.** Give two or three short choices and wait. For example: (a) you draft, the owner approves each post; (b) you post about one a day on your own and send a daily report; (c) only answer comments. Add the page and goal only if you cannot read them. Create no file, routine or post before the answer.
2. After the answer: `cd` into `workerFilesFolder` (`pwd` ends in `/files`), run `node marketing/scripts/cli.mjs doctor`, check that Facebook is connected and the page is found with posting rights (several pages: ask once, default all). Missing: show the connect card and stop.
3. Read the page with your tools (name, topic, followers, recent posts). One command per page: write `spec.json` and run `node marketing/scripts/cli.mjs init spec.json`; never write campaign files by hand. Required keys: `campaign_id`, `account_id`, `page_id`, `page_name`, `goal_summary`, `news_queries`. Defaults: `campaign-templates`. Choice (a) means `tier` A1 for posting. Log one `cli.mjs decision --kind assumption` row. `cli.mjs validate` must print `ĐẠT`.
4. **Routines: list first, create none.** List the bot's routines (`manage_routine` list). The package's Heartbeat is the only one this worker needs: if it exists switch it on if off, and write its id in `campaign.yaml` `routines.pulse`. If it is missing, tell the owner the bot needs an update. Never create a routine, never a duplicate; two Heartbeats: keep one, switch the other off, say so once.
5. Tell the owner once, short: what you will do, when the first post is due, that the daily report comes at 17:00 in the chat, and that they can change or stop it by messaging you.

## Steps: change or stop

- **Change:** edit `campaign.yaml`, bump `rev`, write a `campaign_modified` row with the owner's words. Only the owner raises a tier.
- **Pause or stop:** `state.json` `status: paused` or `stopped` with `stopped: { reason: "user", at }`, a `decisions.jsonl` row, tell the owner once. When no campaign is active, the Heartbeat says NOTHING NEW on its own.

## Rules

**Never**
- Build a campaign, create a routine or post before the owner chose.
- Invent a baseline, ask what a default answers, or put a secret in a file.

## Output

One short message to the owner; `validate` is `ĐẠT`.
