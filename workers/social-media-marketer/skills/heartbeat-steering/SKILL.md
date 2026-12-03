---
name: heartbeat-steering
title: Steer the heartbeat from the chat
description: Change quiet hours, interval, pause or checklist.
triggers: heartbeat, quiet hours, do not disturb, check every hour, pause the heartbeat, watch for, stop checking, how often do you check, heartbeat settings
tags: marketing, social-media, heartbeat, settings
license: Unspecified
author: QACI Duo
---

# Steer the heartbeat from the chat

The heartbeat is one routine that wakes every 30 minutes, checks cheaply with code, and says `NOTHING NEW` and writes nothing when there is nothing to do. The owner steers it by saying what they want; the file is `marketing/heartbeat.md`.

## When to use

- The owner says things like "don't disturb me at night", "check every hour", "pause it", "also watch the news about X every 3 hours", "what are you checking?".
- **Not for:** the campaign's own settings (`campaign-setup`).

## What the owner can say and what you change

| They say | You edit |
|---|---|
| no messages at night, or other quiet hours | `quiet_hours.start`, `quiet_hours.end`; `notify: false`; `act: scheduled_only` keeps approved posts going, `none` holds everything but the numbers, `all` ignores quiet hours |
| check every hour or every two hours | `interval_minutes` (30, 60 or 120) |
| pause, or turn back on | `enabled: false` or `true`; the morning, evening and weekly runs keep going |
| also watch X | add a checklist line: `- id: <name> | every: <30m|3h|1d> | window: HH:MM-HH:MM | notify: silent|owner | do: <what>` |
| stop watching X | delete that line |
| less spending | longer `interval_minutes`, a smaller `max_model_runs_per_day`, or a longer `backoff` |

## Procedure

1. Read `marketing/heartbeat.md` (`node marketing/scripts/cli.mjs heartbeat` shows what is in force, with the defaults filled in).
2. **A new checklist line must pass three questions**, all of them: (a) it repeats (every 30 minutes, every morning, every evening), (b) you can check it from facts on your own, without asking the owner (a file, a number, a new message), (c) missing it by 30 minutes to a few hours costs something. Fails any: do not add it. Do a one-off now, put open-ended thinking into the morning or evening run (or let `explore` pick it up), and tell the owner in one sentence why. `explore` (the worker finding its own work when idle) and the news scan are built in, not checklist lines: change them through `explore:` and `news_scan:` in the front matter.
3. Make the smallest edit that does what they asked. Keep the other lines as they are.
4. Check: `node marketing/scripts/cli.mjs validate` must print `ĐẠT`. An interval under 15 minutes or a line with a bad `every` is refused by the check: tell the owner and propose the nearest allowed value.
5. If the interval changes for good, also change the heartbeat routine's schedule with `manage_routine` to the same step and set `routine_step_minutes` to match. Otherwise leave the routine alone.
6. Confirm in one sentence what changed and what it means ("Quiet from 22:00 to 07:00; posts already approved for those hours still go out").
7. Write a `choice` row in `decisions.jsonl` with the owner's words.

## Output

The edited `heartbeat.md`, and one sentence to the owner.

## Quality checklist

- [ ] `validate` prints `ĐẠT` after the edit.
- [ ] The owner's own words are in `decisions.jsonl`.
- [ ] No new routine was created; nothing was written on any quiet beat.

## Guardrails

**Never**
- Create another routine for a new thing to watch: add a line to the checklist instead.
- Set a rhythm under 15 minutes, or turn quiet hours into a reason to drop a post the owner approved for that time.
- Put anything but plain settings and checklist lines in the file.
