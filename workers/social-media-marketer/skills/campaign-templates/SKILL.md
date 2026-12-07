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

The blank files that `campaign-setup` fills in. A campaign is something the owner asks for ("grow followers for 8 weeks", "launch my course", "ride the news"). Start from the nearest template, fill it from the owner's words, then change what does not fit. Never start from an empty file.

## When to use

- Only from `campaign-setup`, or when the owner asks to see or change a campaign's settings.
- **Not for:** running a campaign (see the autopilot skills) or writing posts.

## Which template

| Owner says | Type | What differs from the base |
|---|---|---|
| grow, followers, audience, subscribers | `growth-followers` | the base file below; primary KPI `followers_net` |
| news, trending, be first, react | `news-reactive` | add `news:` (see below); primary KPI engagement rate; tier of `publish_post` stays A1 for news with figures |
| launch, product, course, event | `launch` | add `milestones:`; primary KPI `signups`; every price, date and offer must be in `brand/FACTS.md` |

## Filling rules

1. Take each field from the owner's own words when they gave it; quote them for goals, cadence and group instructions.
2. Every other field gets the default shown, and each default you chose is written in `assumptions:` and as a `kind: assumption` row in `decisions.jsonl`.
3. Ask the owner only for what has no default and cannot be inferred (goal number and date, accounts, forbidden topics), in one message, each with a `Default:`.
4. Dates are ISO 8601 with the offset of the time zone. Percent shares of `pillars` add up to 1.
5. `baseline` values come from tool readings of the 28 days before the start, with the window written; `null` and a note when unavailable. Never invent a baseline.
6. The owner confirms `cadence` once (default 2 to 3 posts a day on a main account, at least 180 minutes apart); until confirmed use 1 a day.

## campaign.yaml (base, `growth-followers`)

```yaml
schema_version: 1
rev: 1
template: growth-followers
id: <slug-yyyy-qN>
name: "<name>"
status: draft
timezone: Asia/Ho_Chi_Minh
starts_at: <ISO>
ends_at: <ISO>
goal:
  summary: "<one sentence>"
  persona: "<who they are>"
accounts: [<account-id>]
kpis:
  - { id: <acc>_followers_net, primary: true, account: <account-id>, metric: followers_net, baseline: { value: null, window: "<28 days>" }, target: { value: null, by: <date> }, direction: up }
  - { id: <acc>_er_median, account: <account-id>, metric: engagement_rate_median, baseline: { value: null, window: "<28 days>" }, target: { value: null, by: <date> }, direction: up }
pillars:
  - { id: <pillar-1>, share: 0.4 }
  - { id: <pillar-2>, share: 0.3 }
  - { id: <pillar-3>, share: 0.3 }
autonomy:
  default_tier: A1
  per_action: { publish_post: A1, reply_comment: A1, reply_comment_simple: A1, comment_on_others: A0, group_post: A1 }
  promote_when: { min_weeks_at_tier: 2, max_user_edit_rate: 0.2, incidents: 0, requires_explicit_user_yes: true }
  demote_on: [captcha, platform_warning, factcheck_fail, complaint_new, post_removed]
cadence:
  default: "2-3 posts a day on a main account"
  confirmed_by: null
  confirmed_at: null
  quote: null
  note: "1 a day until the owner confirms"
limits:
  posts_per_day: { <account-id>: 1 }
  min_gap_minutes: 180
  posts_per_week: { <account-id>: 7 }
  replies_per_day: { default: 20 }
  reply_gap_seconds: [60, 180]
  group_posts_per_group_per_week: 1
  videos_per_week_max: 3
budget: { enforce_on: estimate, max_turns_per_day: 40, max_actions_out_per_day: 12, tokens_per_day_est: 400000, usd_per_month: null }
stop_when:
  - { type: deadline }
  - { type: kpi_reached, kpi: <acc>_followers_net }
  - { type: budget_exhausted }
  - { type: incidents_in_row, count: 3 }
  - { type: all_accounts_locked }
  - { type: user_stop }
forbidden_topics: []
forbidden_keywords: []
news_queries: []
news_sources: []          # RSS/Atom feeds; filled by news-hook when empty
group_instructions: []
assumptions: []
routines: { pulse: "", think_morning: "", think_evening: "", weekly_report: "" }
```

Variants: `news:` `{ freshness_window_hours: 48, min_independent_sources: 2, never_without_confirmation: ["performance figures", "claims of a milestone"] }`. `milestones:`; primary KPI `signups`; every price, date and offer must be in `brand/FACTS.md` |

## Filling rules

1. Take each field from the owner's own words when they gave it; quote them for goals, cadence and group instructions.
2. Every other field gets the default shown, and each default you chose is written in `assumptions:` and as a `kind: assumption` row in `decisions.jsonl`.
3. Ask the owner only for what has no default and cannot be inferred (goal number and date, accounts, forbidden topics), in one message, each with a `Default:`.
4. Dates are ISO 8601 with the offset of the time zone. Percent shares of `pillars` add up to 1.
5. `baseline` values come from tool readings of the 28 days before the start, with the window written; `null` and a note when unavailable. Never invent a baseline.
6. The owner confirms `cadence` once (default 2 to 3 posts a day on a main account, at least 180 minutes apart); until confirmed use 1 a day.

## campaign.yaml (base, `growth-followers`)

```yaml
schema_version: 1
rev: 1
template: growth-followers
id: <slug-yyyy-qN>
name: "<name>"
status: draft
timezone: Asia/Ho_Chi_Minh
starts_at: <ISO>
ends_at: <ISO>
goal:
  summary: "<one sentence>"
  persona: "<who they are>"
accounts: [<account-id>]
kpis:
  - { id: <acc>_followers_net, primary: true, account: <account-id>, metric: followers_net, baseline: { value: null, window: "<28 days>" }, target: { value: null, by: <date> }, direction: up }
  - { id: <acc>_er_median, account: <account-id>, metric: engagement_rate_median, baseline: { value: null, window: "<28 days>" }, target: { value: null, by: <date> }, direction: up }
pillars:
  - { id: <pillar-1>, share: 0.4 }
  - { id: <pillar-2>, share: 0.3 }
  - { id: <pillar-3>, share: 0.3 }
autonomy:
  default_tier: A1
  per_action: { publish_post: A1, reply_comment: A1, reply_comment_simple: A1, comment_on_others: A0, group_post: A1 }
  promote_when: { min_weeks_at_tier: 2, max_user_edit_rate: 0.2, incidents: 0, requires_explicit_user_yes: true }
  demote_on: [captcha, platform_warning, factcheck_fail, complaint_new, post_removed]
cadence:
  default: "2-3 posts a day on a main account"
  confirmed_by: null
  confirmed_at: null
  quote: null
  note: "1 a day until the owner confirms"
limits:
  posts_per_day: { <account-id>: 1 }
  min_gap_minutes: 180
  posts_per_week: { <account-id>: 7 }
  replies_per_day: { default: 20 }
  reply_gap_seconds: [60, 180]
  group_posts_per_group_per_week: 1
  videos_per_week_max: 3
budget: { enforce_on: estimate, max_turns_per_day: 40, max_actions_out_per_day: 12, tokens_per_day_est: 400000, usd_per_month: null }
stop_when:
  - { type: deadline }
  - { type: kpi_reached, kpi: <acc>_followers_net }
  - { type: budget_exhausted }
  - { type: incidents_in_row, count: 3 }
  - { type: all_accounts_locked }
  - { type: user_stop }
forbidden_topics: []
forbidden_keywords: []
news_queries: []
news_sources: []          # RSS/Atom feeds; filled by news-hook when empty
group_instructions: []
assumptions: []
routines: { pulse: "", think_morning: "", think_evening: "", weekly_report: "" }
```

Variants: `news:` `{ freshness_window_hours: 48, min_independent_sources: 2, never_without_confirmation: ["performance figures", "claims of a milestone"] }`. `video:` `{ maker: video-maker, per_week: 2, aspects: ["9:16", "16:9"], length_seconds: [45, 90], language: vi, templates_allowed: [], max_render_wait_minutes: 45 }` and `publish:` `{ instagram_reels: { method: api }, facebook_video: { method: browser } }`. `milestones:` a list of `{ name, from, to, posts_per_week }` (teaser, build, launch, sustain).

## accounts/<id>/account.yaml

```yaml
schema_version: 1
id: <platform>-<slug>
platform: facebook
kind: page
handle_or_url: "<url>"
identity: "<person or unit responsible>"
owner_ack: null
methods: { primary: api, fallback: browser }
api: { toolkit: "composio.facebook", composio_account_label: "", page_id: "" }
browser: { profile: bot, signed_in_checked_at: null }
rules: { group_rules_summary: null, allowed_post_types: [text, image, link] }
limits_override: {}
status: ok
locked_until: null
lock_reason: null
```

`kind` is `page`, `account`, `group` or `profile`. A group or a personal profile needs `owner_ack` (the date the owner accepted the risk) before tier A2. Groups use `methods: { primary: browser, fallback: null }`. One Facebook sign-in per Digital Worker: never switch accounts inside one browser profile.

## campaigns/<id>/state.json

```json
{ "schema_version": 1, "campaign": "<id>", "rev_seen": 1, "status": "draft", "tier": { "default": "A1", "since": null }, "accounts": {}, "counters": { "incidents_in_row": 0, "day": null, "turns_today": 0, "actions_out_today": 0, "tokens_est_today": 0 }, "stopped": null, "updated_at": null, "updated_by": "campaign-setup" }
```

`accounts` gets one entry per account: `{ "state": "ok", "locked_until": null, "last_ok_at": null }`. Only the gate and `campaign-setup` write this file.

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
nudge_cooldown_hours: 6
explore: { enabled: true, every: "1h", window: "08:00-21:00", min_backlog: 10 }
news_scan: { enabled: true, every: "2h", window: "07:00-21:00", hot_sources: 3, hot_hours: 6 }
---
# Heartbeat

## The owner's checklist
```

The news scan is built in (`news_scan`): every beat checks it like posts and comments, so it is not a checklist line. The owner changes `every`, `window` or the hot threshold; set `enabled: false` only when the owner says in plain words to stop scanning news. `explore` is the worker finding its own work when a beat has nothing else: at most once per `every`, one kind at a time (backlog refill first when fewer than `min_backlog` ideas are ready, then the kind done longest ago: competitors, audience, social trends, experiment, evergreen draft, query tuning). The owner can drop a kind with `skip: [competitors]`.

Line syntax: `- id: <name> | every: <30m|3h|1d> | window: HH:MM-HH:MM | notify: silent|owner | do: <what>`. Nothing shorter than 15 minutes.
