---
name: autopilot-report
title: Autopilot report - numbers for the summaries
description: Compute summary numbers with rollup instead of adding them by hand.
triggers: rollup, summary numbers, campaign stats, weekly report numbers, autostats
tags: marketing, social-media, automation, safety
license: Unspecified
author: QACI Duo
---

# Autopilot report - numbers for the summaries

Control scripts live in `marketing/scripts/` of your `workerFilesFolder` (seeded with the worker, Node 20+, no network). They decide by code what must not depend on judgment. Run `cd <workerFilesFolder>` first; entry is `node marketing/scripts/cli.mjs <command>`. Output is JSON unless noted; the exit code tells you what to do next.

## When to use

- The daily report and before rewriting a SUMMARY, and whenever a number in a report must be checked.

## Commands

| Command | Use | Exit codes |
|---|---|---|
| `rollup <campaign-dir> [--write]` | The numbers for a SUMMARY and the weekly report: post states, followers, engagement trend (last k posts against the k before), posts that applied a lesson against those that did not, outward actions and the share done at tier A2 or higher, duplicates skipped, fallbacks, incidents, questions to the owner, backlog, experiments, usage (the agent's estimate and the server ledger kept apart). `--write` puts them between the AUTO-STATS markers | 0 |

## Rules

- Never edit the text between the AUTO-STATS markers by hand.
- Never put a password, token or code in a file or command line.
- **Missing or failing script.** `cli.mjs doctor` shows it. Stop, tell the owner once that the bot's files need an update (reinstall or update the worker). Never edit a script, recreate one by hand, or write your own to get around a refusal.
