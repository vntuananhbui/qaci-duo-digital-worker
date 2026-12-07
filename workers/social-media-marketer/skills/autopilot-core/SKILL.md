---
name: autopilot-core
title: Autopilot core - command line and shared helpers
description: The shared control-script commands (decide, idem, log, classify, doctor).
triggers: autopilot core, control scripts, decide, idem check, classify error, heartbeat settings, doctor, selftest
tags: marketing, social-media, automation, safety
license: Unspecified
author: QACI Duo
---

# Autopilot core - command line and shared helpers

Control scripts live in `marketing/scripts/` of your `workerFilesFolder` (seeded with the worker, Node 20+, no network). They decide by code what must not depend on judgment. Run `cd <workerFilesFolder>` first; entry is `node marketing/scripts/cli.mjs <command>`. Output is JSON unless noted; the exit code tells you what to do next.

## When to use

- Before an outward action (`idem`), to know whether a step is yours (`decide`), to turn an API error or a page into an action (`classify-*`), to write a log row (`log`), or when something looks broken (`doctor`).

## Commands

| Command | Use | Exit codes |
|---|---|---|
| `decide --kind K [--tier A1] [--prompted] [--named]` | Is this step yours to take, or must you ask? Kinds are listed in BRIEF.md | 0; read `mode` |
| `idem <campaign> --account A --type T --target X` | Right before an outward action, and again after a restart | 0 do it, 4 already done: write `skipped_duplicate` |
| `log <campaign> --account A --type T --target X --result ok|failed [--post-id P] [--url U] [--method M] [--tier T] [--note N]` | **The only way to write a row to `actions.jsonl`** (publish, reply, heartbeat item, nudge): it fills `v`, `ts`, `action_id` and the right `idem`. Never write that file by hand | 0 |
| `classify-api --status N --body JSON` / `classify-page --file f.html` | Turn an API error or a page you read into an action (retry, lock the account, ask the owner) | 0 |
| `heartbeat` | Show the heartbeat settings in force (`marketing/heartbeat.md`, or the defaults) | 0 |
| `doctor` | Which scripts are present and importable | 0 all, 1 something missing |
| `selftest` / `version` | Integrity check / version | 0 |

## Rules

- A script's refusal or exit code is not advice.
- Never put a password, token or code in a file or command line.
- **Missing or failing script.** `cli.mjs doctor` shows it. Stop, tell the owner once that the bot's files need an update (reinstall or update the worker). Never edit a script, recreate one by hand, or write your own to get around a refusal.
