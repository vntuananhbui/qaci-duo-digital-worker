---
name: daily-news-post
title: Write today's post from the news
description: A post from fresh, sourced news for today's slot.
triggers: post from the news, today s post, daily post, write today s post, news post, post of the day, daily news post
tags: marketing, social-media, news, writing
license: Unspecified
author: QACI Duo
---

# Write today's post from the news

Fills a news slot with one text draft built on fresh, sourced news, or no post when nothing qualifies. Text only. It never publishes.

## When to use

- A news slot is due (heartbeat or morning run), or "write today's post from the news".
- Owner only wants to see or try the content: make a draft only, no approval, no publishing (`publish-social-post`).
- **Not for:** a month of posts (`plan-content-calendar`), publishing, scanning news (`news-hook`).

## Steps

1. Run `node marketing/scripts/cli.mjs gate <campaign>`. Read `campaign.yaml` (`limits`, `news.freshness_window_hours`, `pillars`, `autonomy.per_action`) and `tail` of `posts.jsonl`. Check today's count against `limits.posts_per_day`, `limits.min_gap_minutes`, `limits.posts_per_week`; a locked account (`account.yaml` status) gets no draft. No room: reply "No news slot today" and stop. Owner requests beyond limits get a question with a `Default:`.
2. Take an unused fresh news item from `backlog.jsonl` (from `news-hook`) or run `news-hook`.
3. No qualifying news: use a sourced non-news idea labelled as such, or leave the slot empty. Never recycle old news as new.
4. Format from `format-rotation`, time from `posting-times`, valid learnings (`learnings.md`) recorded as `applied_learnings`.
5. Draft with `post-formats` and `expert-knowledge`: open with the news, its event date and source, then turn to the pillar. Never say "today" for older events. Label theory, lab demo or product; performance claims need problem, conditions, source.
6. Check: `brand-facts`, `fact-check` first (the news primary source is claim 1; save `claims/<post-id>.json`), then `plain-writing`, then run `lint-post` (`autopilot-guard`).
7. Record with `cli.mjs post`: save `drafts/<post-id>.md`, add `drafted` (`pillar, format, topic, scheduled_for, draft_path, applied_learnings`; HOT items add `--data '{"hot":true}'`). `[Owner fills` means `blocked` and a line in `NEXT.md`. A0 stops. A1 adds `awaiting_approval` and shows the exact text, claims (claim, url, quote), format reason and facts used. A2 after `fact-check` freezes `approved/<post-id>.md` and adds `approved` with `approved_by: policy:A2`, `approved_path`, `text_sha256`, `edited: false`. Mark the backlog idea `used`.
8. HOT item at A1: also state the Default (this exact draft will be posted) and the deadline (`scheduled_for`), in the owner's language, and say they can edit or cancel any time before. Past the deadline with no reply, `hot_timeout_publish` (`autopilot-heartbeat`) carries out the Default and records `approved_by: policy:hot_timeout`. Non-HOT posts wait with no default.

## Rules

**Never**
- Publish or schedule from here; write `approved` above the tier; edit an approved text (new draft instead).
- Pass old news off as new; comment on politics; exceed `limits`.

**Ask first**
- Anything past the limits; using a competitor's news critically.

## Output

Today's account and post id, the hook (headline, event date, source url, pillar) or "no qualifying news", format with reason, tier, events written, and the preview.

**Next:** `publish-social-post`.
