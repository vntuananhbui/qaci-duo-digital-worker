---
name: autopilot-guard
title: Autopilot guard - gate, limits and file check
description: Install gate, can-act, lint-post and validate.
triggers: autopilot gate, can act, limits check, validate marketing files, stop the campaign, promotion check
tags: marketing, social-media, automation, safety
license: Unspecified
author: QACI Duo
---

# Autopilot guard - gate, limits and file check

Part of the worker's control scripts (version 4): small Node files in `marketing/scripts/` that the bot saves once from these skills and then only runs. They decide, by code, what must not depend on judgment. No network, no packages: Node 20 or later.

## When to use

- At the start of every morning, evening and weekly run (`gate`), before every post, reply or group post (`can-act`), and whenever data looks wrong (`validate`).
- **Not for** the heartbeat beat: that is `tick` in `autopilot-heartbeat`.

## Requires

These skills must be installed first: `autopilot-core`. `node marketing/scripts/cli.mjs doctor` shows what is missing.

## Install (once per worker folder)

1. Run the check below. If it prints `ĐẠT`, stop here: the files are already installed and correct.
2. Otherwise open the `autopilot-script-sources` skill (read only the part you need: `grep -n '^### marketing/scripts/' <its SKILL.md>` lists the files and their lines) and save the code block of each file reported wrong or missing **exactly as written** to the path in its heading. Do not reformat, shorten or "fix" anything. Only a file reported as wrong or missing needs saving again.
3. Run the check again. It must print `ĐẠT`. A file that still fails was copied wrongly: save it again. Never run a file that fails the check and never edit one by hand.

```bash
node -e "const c=require('crypto'),f=require('fs');const w={'validate.mjs':'1f1421dde101df675a4c7a8bdd8e9836e16c74488502f61f8106d4b7e2d1e6ad','lint.mjs':'036c70537b33abbe74df7c0ccb225f225be23fded75d789874efb1ef7edb9d6c','gate.mjs':'644615f9bfb42c1cee5c0e5b76909b554413a18d8576c6b12cf507ef4780d842','init.mjs':'fd6b5b85470c936fee2d70a9f0e6cff6bf17a4addf65c1342422b888c7505627'};let bad=0;for(const [n,h] of Object.entries(w)){let g=null;try{g=c.createHash('sha256').update(f.readFileSync('marketing/scripts/'+n,'utf8').trimEnd()+'\n').digest('hex')}catch(e){}if(g!==h){console.log('SAI HOẶC THIẾU',n);bad=1}}console.log(bad?'KHÔNG ĐẠT':'ĐẠT');process.exit(bad)"
```

## Commands

Run from your `workerFilesFolder` (cd into it first): `node marketing/scripts/cli.mjs <command>`. Output is JSON unless noted. Exit codes tell you what to do next.

| Command | Use | Exit codes |
|---|---|---|
| `gate <campaign>` | First step of every non-heartbeat run: may it go on, or must the campaign stop? Also lists usable accounts and whether you may ask to raise the tier | 0 go on, 2 skip / stop / halt (read `decision`) |
| `can-act <campaign> --account A --type T` | Before any outward action. Types: `publish_post`, `reply_comment`, `group_post`, `comment_on_post`, `hide_spam_comment`. Flags: `--approved` (the owner approved this exact text), `--prompted` (the owner told you to post it in the group; for a group post it counts as the approval), `--simple` (a plain thank-you or FAQ reply: uses `autonomy.per_action.reply_comment_simple`), `--format video`, `--group-limit N` (a cap the owner gave; without it `limits.group_posts_per_group_per_week` applies, default 1). Reply limits are `limits.replies_per_day` per account or `default`. Checks the tier, the posts per day and week, the gap between posts, reply limits and locks | 0 allowed, 3 not allowed (read `reason`, `wait_minutes`) |
| `lint-post <campaign> --post P` | Before publishing: checks the draft or approved text for leftover `[Owner fills]`, forbidden keywords (`forbidden_keywords` in campaign.yaml), news or paper posts without sources, claims without a url and a verbatim quote, and secrets. Does not replace fact-check | 0 clean, 3 problems (read `problems`) |
| `validate [root]` | Check the files; text output. Errors halt the gate; warnings (unknown event kinds, a missing optional field, a stale SUMMARY) do not | 0 ok, 1 errors |

## Procedure

1. `gate`. `decision` is `halt`: stop, tell the owner once, repair nothing. `stop`: write `state.json` as stopped with the given reason, switch off the routines listed in `disable_routines` with `manage_routine`, tell the owner once. `skip`: end the run. `run`: go on; if `reload_campaign` is true read `campaign.yaml` again. Switch the shared routines off only when no other campaign in `marketing/INDEX.md` is still active.
2. Before every post: `lint-post`. Before every outward action: `can-act`, then `idem` (from `autopilot-core`). Do the action only when both allow it. Afterwards append the rows to `actions.jsonl` and `posts.jsonl`.
3. Evening run: `rollup` (from `autopilot-report`), then `validate`.

## Guardrails

**Never**
- Run a file that fails its check, edit a script, or write a script of your own to get around a refusal.
- Put a password, token or code into a file or a command line.
- Treat the exit code or `reason` as advice: a refusal means do not do it. `promotion.action` is `ask_user` at most, and only the owner raises a tier.

## Files

The source of this skill's scripts is in the `autopilot-script-sources` skill (reference only; the normal install already placed them, so you almost never need to open it). Files: `marketing/scripts/validate.mjs`, `marketing/scripts/lint.mjs`, `marketing/scripts/gate.mjs`, `marketing/scripts/init.mjs`.
