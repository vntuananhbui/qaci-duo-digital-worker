---
name: campaign-templates
title: Campaign and file templates
description: Blank campaign, account, state and heartbeat files.
triggers: campaign template, campaign.yaml, account.yaml, state.json, heartbeat.md template, new campaign files
tags: marketing, social-media, templates
license: Unspecified
author: QACI Duo
---

# Campaign and file templates

The one place where default values live. Other skills point at the keys below and never repeat the numbers. Start from the nearest template, fill it from the owner's words, never from an empty file.

## When to use

- From `campaign-setup`, or when the owner asks to see or change a campaign's settings.
- **Not for:** running a campaign or writing posts.

## Which template

| Owner says | Type | Differs from the base |
|---|---|---|
| grow, followers, audience | `growth-followers` | the base; primary KPI `followers_net` |
| news, trending, react | `news-reactive` | add `news:`; primary KPI engagement rate |
| launch, product, course, event | `launch` | add `milestones:` (name, from, to, posts_per_week); every price, date and offer must be in `brand/FACTS.md` |

## Filling rules

1. Owner's words first (quote them for goal, cadence, group instructions). Every other field keeps the default shown; list each chosen default in `assumptions:` and as a `kind: assumption` row in `decisions.jsonl`.
2. Ask only for what has no default and cannot be inferred, in one message, each with a `Default:`.
3. Dates are ISO 8601 with the time zone offset; `pillars` shares add up to 1.
4. `baseline` comes from tool readings with the window written; `null` when unavailable. Never invent one.
5. Until the owner confirms `cadence`, use the lowest rate in `limits`.

## campaign.yaml (base)

```yaml
schema_version: 1
rev: 1
template: growth-followers
id: <slug-yyyy-qN>
status: draft
timezone: Asia/Ho_Chi_Minh
starts_at: <ISO>
ends_at: <ISO>
goal: { summary: "<one sentence>", persona: "<who they are>" }
accounts: [<account-id>]
kpis:
  - { id: <acc>_followers_net, primary: true, account: <account-id>, metric: followers_net, baseline: { value: null, window: "<28 days>" }, target: { value: null, by: <date> }, direction: up }
pillars: [ { id: <p1>, share: 0.4 }, { id: <p2>, share: 0.3 }, { id: <p3>, share: 0.3 } ]
autonomy:
  default_tier: A1
  per_action: { publish_post: A2, reply_comment: A1, reply_comment_simple: A2, hide_spam_comment: A1, comment_on_others: A0, group_post: A1 }
  promote_when: { min_weeks_at_tier: 2, max_user_edit_rate: 0.2, incidents: 0, requires_explicit_user_yes: true }
  demote_on: [captcha, platform_warning, factcheck_fail, complaint_new, post_removed]
cadence: { default: "2-3 posts a day on a main account", confirmed_by: null, confirmed_at: null, quote: null }
limits:
  posts_per_day: { <account-id>: 1 }
  min_gap_minutes: 180
  posts_per_week: { <account-id>: 7 }
  replies_per_day: { default: 20 }
  reply_gap_seconds: [60, 180]
  group_posts_per_group_per_week: 1
budget: { max_turns_per_day: 40, max_actions_out_per_day: 12, usd_per_month: null }
stop_when: [ { type: deadline }, { type: kpi_reached }, { type: budget_exhausted }, { type: incidents_in_row, count: 3 }, { type: all_accounts_locked }, { type: user_stop } ]
forbidden_topics: []
forbidden_keywords: []
news_queries: []
news_sources: []
news: { freshness_window_hours: 48, min_independent_sources: 2 }
group_instructions: []
assumptions: []
routines: { pulse: "" }
```

The file also has a top-level display `name` (a short quoted string) next to `id`.

Setup defaults for `spec.json` (used by `campaign-setup`, after the owner chose): `start: true`; `tier: "A2"` (tiers bind routine runs only; in chat every outward action is approved by the owner); one Facebook page as the account, other channels only when asked; about one post per Heartbeat run when due, at most the day's limit; `days: 14`; `forbidden_topics: ["politics"]`. The daily report is at 17:00 Asia/Ho_Chi_Minh, sent by the Heartbeat.

## accounts/<id>/account.yaml

```yaml
schema_version: 1
id: <platform>-<slug>
platform: facebook
kind: page            # page | account | group | profile
handle_or_url: "<url>"
owner_ack: null       # needed before A2 on a group or personal profile
methods: { primary: api, fallback: browser }   # groups: primary browser, fallback null
api: { toolkit: "composio.facebook", page_id: "" }
browser: { profile: bot, signed_in_checked_at: null }
rules: { group_rules_summary: null, allowed_post_types: [text, link] }
status: ok
locked_until: null
lock_reason: null
```

## campaigns/<id>/state.json

```json
{ "schema_version": 1, "campaign": "<id>", "rev_seen": 1, "status": "draft", "tier": { "default": "A1", "since": null }, "accounts": {}, "counters": { "incidents_in_row": 0 }, "stopped": null, "updated_at": null, "updated_by": "campaign-setup" }
```

Only the gate and `campaign-setup` write this file.

## marketing/heartbeat.md

```markdown
---
schema_version: 1
enabled: true
interval_minutes: 30
routine_step_minutes: 30
quiet_hours: { start: "23:00", end: "07:00", notify: false, act: scheduled_only }
backoff: { idle_minutes: 180, interval_minutes: 60 }
max_model_runs_per_day: 40
explore: { enabled: true, every: "1h", window: "08:00-21:00", min_backlog: 10 }
news_scan: { enabled: true, every: "2h", window: "07:00-21:00", hot_sources: 3, hot_hours: 6 }
---
# Heartbeat

## The owner's checklist
```

Checklist line: `- id: <name> | every: <30m|3h|1d> | window: HH:MM-HH:MM | notify: silent|owner | do: <what>`; nothing shorter than 15 minutes. `news_scan` and `explore` are built in, not checklist lines.
