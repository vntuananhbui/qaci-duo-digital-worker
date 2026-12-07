---
name: autopilot-core
title: Autopilot core - command line and shared helpers
description: Install and check the shared control scripts.
triggers: autopilot core, install control scripts, decide, idem check, classify error, heartbeat settings, doctor, selftest
tags: marketing, social-media, automation, safety
license: Unspecified
author: QACI Duo
---

# Autopilot core - command line and shared helpers

Part of the worker's control scripts (version 4): small Node files in `marketing/scripts/` that the bot saves once from these skills and then only runs. They decide, by code, what must not depend on judgment. No network, no packages: Node 20 or later.

## When to use

- First run of a campaign, or when `node marketing/scripts/cli.mjs version` is missing or is not `autopilot 4`.
- Before an outward action (`idem`), to know whether a step is yours to take (`decide`), and to turn an API error or a page you read into an action (`classify-api`, `classify-page`).

## Requires

None. Install this skill first.

## Install (once per worker folder)

1. Run the check below. If it prints `ĐẠT`, stop here: the files are already installed and correct.
2. Otherwise open the `autopilot-script-sources` skill (read only the part you need: `grep -n '^### marketing/scripts/' <its SKILL.md>` lists the files and their lines) and save the code block of each file reported wrong or missing **exactly as written** to the path in its heading. Do not reformat, shorten or "fix" anything. Only a file reported as wrong or missing needs saving again.
3. Run the check again. It must print `ĐẠT`. A file that still fails was copied wrongly: save it again. Never run a file that fails the check and never edit one by hand.

```bash
node -e "const c=require('crypto'),f=require('fs');const w={'miniyaml.mjs':'ee5178abc5bc09d54b92341587ef96b752f4bd1b46b7057bb66b0192ce819232','lib.mjs':'a1b8a8a532bde3bb1310371039efcc76296ba4202e694a5102483898bd5ef274','idem.mjs':'f6511789b88746208021192fb751a733d61b10dcdada339d07eef85dc8a3cf24','errors.mjs':'45998468aef22518cfc556852f178281829b59fe1a8512c48a3cc0ffb8099c34','decide.mjs':'ed89f9471a897700290e28ca3492af01d5696aaefb0c63185d9ef557ddd9b56c','heartbeat-config.mjs':'88daae05afd01e39c852892e875e9fa7b775f367f341d95a46f1c694a75875cd','cli.mjs':'ee08f88a7e105c73a1cbae0ad85c9315a15533bdd218605db0a64483fbfb5c67'};let bad=0;for(const [n,h] of Object.entries(w)){let g=null;try{g=c.createHash('sha256').update(f.readFileSync('marketing/scripts/'+n,'utf8').trimEnd()+'\n').digest('hex')}catch(e){}if(g!==h){console.log('SAI HOẶC THIẾU',n);bad=1}}console.log(bad?'KHÔNG ĐẠT':'ĐẠT');process.exit(bad)"
```

Then run `node marketing/scripts/cli.mjs selftest`; it must pass.

## Commands

Run from your `workerFilesFolder` (cd into it first): `node marketing/scripts/cli.mjs <command>`. Output is JSON unless noted. Exit codes tell you what to do next.

| Command | Use | Exit codes |
|---|---|---|
| `decide --kind K [--tier A1] [--prompted] [--named]` | Is this step yours to take, or must you ask? Kinds are listed in BRIEF.md | 0; read `mode` |
| `idem <campaign> --account A --type T --target X` | Right before an outward action, and again after a restart | 0 do it, 4 already done: write `skipped_duplicate` |
| `log <campaign> --account A --type T --target X --result ok|failed [--post-id P] [--url U] [--method M] [--tier T] [--note N]` | **The only way to write a row to `actions.jsonl`** (publish, reply, heartbeat item, nudge): it fills `v`, `ts`, `action_id` and the right `idem`. Never write that file by hand | 0 |
| `classify-api --status N --body JSON` / `classify-page --file f.html` | Turn an API error or a page you read into an action (retry, lock the account, ask the owner) | 0 |
| `heartbeat` | Show the heartbeat settings in force (`marketing/heartbeat.md`, or the defaults) | 0 |
| `doctor` | Which of the other autopilot skills are installed and importable | 0 all, 1 something missing |
| `selftest` / `version` | Integrity check / version | 0 |

## Guardrails

**Never**
- Run a file that fails its check, edit a script, or write a script of your own to get around a refusal.
- Put a password, token or code into a file or a command line.

## Files

The source of this skill's scripts is in the `autopilot-script-sources` skill (reference only; the normal install already placed them, so you almost never need to open it). Files: `marketing/scripts/miniyaml.mjs`, `marketing/scripts/lib.mjs`, `marketing/scripts/idem.mjs`, `marketing/scripts/errors.mjs`, `marketing/scripts/decide.mjs`, `marketing/scripts/heartbeat-config.mjs`, `marketing/scripts/cli.mjs`.
