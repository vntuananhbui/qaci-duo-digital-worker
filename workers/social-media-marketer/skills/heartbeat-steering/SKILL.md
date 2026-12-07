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

The owner steers the heartbeat in plain words; you edit `marketing/heartbeat.md` (defaults and key names are in `campaign-templates`).

## When to use

- "Don't disturb me at night", "check less often", "pause it", "also watch X", "what are you checking?".
- **Not for:** the campaign's own settings (`campaign-setup`).

## Steps

1. Read `marketing/heartbeat.md`; `node marketing/scripts/cli.mjs heartbeat` shows what is in force.
2. Map the request to a key: quiet hours (`quiet_hours`: `notify`, `act`), rhythm (`interval_minutes`, `backoff`, `max_model_runs_per_day`), pause or resume (`enabled`), news scan or exploring (`news_scan`, `explore`), a thing to watch (add or delete a checklist line).
3. A new checklist line must pass all three: it repeats, you can check it from your own facts without asking, and missing it for a while costs something. Otherwise do a one-off now, or leave it to the morning or evening run, and tell the owner in one sentence.
4. Make the smallest edit. Run `node marketing/scripts/cli.mjs validate`; it must print `ĐẠT`. A refused value: tell the owner and propose the nearest allowed one.
5. If the interval changes for good, change the heartbeat routine's schedule with `manage_routine` to the same step and set `routine_step_minutes` to match.
6. Confirm in one plain sentence, then write a `choice` row in `decisions.jsonl` with the owner's words.

## Rules

**Never**
- Create another routine to watch something: add a checklist line.
- Let quiet hours drop a post the owner approved for that time.
- Write anything but settings and checklist lines in the file.
- Pause anything but the heartbeat when asked to pause it: the morning, evening and weekly runs keep going.

## Output

The edited `heartbeat.md` and one sentence to the owner.
