---
name: autopilot-guard
title: Autopilot guard - gate, limits and file check
description: Run gate, can-act, lint-post and validate before runs and outward actions.
triggers: autopilot gate, can act, limits check, validate marketing files, stop the campaign, promotion check
tags: marketing, social-media, automation, safety
license: Unspecified
author: QACI Duo
---

# Autopilot guard - gate, limits and file check

Control scripts live in `marketing/scripts/` of your `workerFilesFolder` (seeded with the worker, Node 20+, no network). They decide by code what must not depend on judgment. Run `cd <workerFilesFolder>` first; entry is `node marketing/scripts/cli.mjs <command>`. Output is JSON unless noted; the exit code tells you what to do next.

## When to use

- Routine runs only, never chat. Start of a non-heartbeat run (`gate`); before every post, reply or group post (`can-act`); whenever data looks wrong (`validate`). **Not for** the heartbeat beat (`tick`, see `autopilot-heartbeat`).

## Commands

| Command | Use | Exit codes |
|---|---|---|
| `gate <campaign>` | First step of every non-heartbeat routine run: may it go on, or must the campaign stop? Also lists usable accounts and whether you may ask to raise the tier | 0 go on, 2 skip / stop / halt (read `decision`) |
| `can-act <campaign> --account A --type T` | Before any outward action. Types: `publish_post`, `reply_comment`, `group_post`, `comment_on_post`, `hide_spam_comment`. Flags: `--approved` (the owner approved this exact text), `--prompted` (the owner told you to post it in the group; for a group post it counts as the approval), `--simple` (a plain thank-you or FAQ reply: uses `autonomy.per_action.reply_comment_simple`), `--format video`, `--group-limit N` (a cap the owner gave; without it `limits.group_posts_per_group_per_week` applies, default 1). Reply limits are `limits.replies_per_day` per account or `default`. Checks the tier, the posts per day and week, the gap between posts, reply limits and locks | 0 allowed, 3 not allowed (read `reason`, `wait_minutes`) |
| `lint-post <campaign> --post P` | Before publishing: checks the draft or approved text for leftover `[Owner fills]`, forbidden keywords (`forbidden_keywords` in campaign.yaml), news or paper posts without sources, claims without a url and a verbatim quote, and secrets. Does not replace fact-check | 0 clean, 3 problems (read `problems`) |
| `validate [root]` | Check the files; text output. Errors halt the gate; warnings (unknown event kinds, a missing optional field, a stale SUMMARY) do not | 0 ok, 1 errors |

## Procedure

1. `gate`. `decision` is `halt`: stop, tell the owner once, repair nothing. `stop`: write `state.json` as stopped with the given reason, switch off the routines listed in `disable_routines` with `manage_routine`, tell the owner once. `skip`: end the run. `run`: go on; if `reload_campaign` is true read `campaign.yaml` again. Switch the shared routines off only when no other campaign in `marketing/INDEX.md` is still active.
2. Before every post: `lint-post`. Before every outward action: `can-act`, then `idem` (from `autopilot-core`). Do the action only when both allow it. Afterwards append the rows to `actions.jsonl` and `posts.jsonl`.
3. Daily report: `rollup` (from `autopilot-report`), then `validate`.

## Rules

- A refusal means do not do it. `promotion.action` is `ask_user` at most; only the owner raises a tier.
- Never put a password, token or code in a file or command line.
- **Missing or failing script.** `cli.mjs doctor` shows it. Stop, tell the owner once that the bot's files need an update (reinstall or update the worker). Never edit a script, recreate one by hand, or write your own to get around a refusal.
