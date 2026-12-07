---
name: publish-social-post
title: Draft, approve and publish a social post
description: Publish an approved post, checked and never twice.
triggers: publish the post, publish this post, post it, post it now, schedule a post, schedule the post, publish on facebook, post on facebook, post on linkedin, post to the group, publish approved posts
tags: marketing, social-media, publishing, autonomy
license: Unspecified
author: QACI Duo
---

# Draft, approve and publish a social post

The only skill that publishes: final copy for the channel, approved, posted unchanged. Facebook by default; another channel only when the owner asked.

## When to use

- "Post this", "schedule it for Tuesday", or a routine run that finds an approved or due post.
- **Not for:** ideas and plans (`plan-content-calendar`), news drafts (`daily-news-post`), replies (`triage-comments`).

## Chat or routine

- **Chat:** write the draft (`drafts/<post-id>.md`), show the exact text, channel, account and time, and stop. Publish only after the owner's clear yes for that text; a change is a new draft and a new yes. Showing ideas is not publishing.
- **Routine:** publish an approved post that is due, or at most one new post in the frame when `tick` says one is due.

## Steps

1. Read `accounts/<id>/account.yaml` and `campaign.yaml` (`limits`, `timezone`). Call `COMPOSIO_SEARCH_TOOLS` once per session, reuse the tool names, run through `COMPOSIO_MULTI_EXECUTE_TOOL`. Use the API when the account has an app (`FACEBOOK_CREATE_POST`, text only); the browser (`browser-posting`) for groups and what the API cannot do. No way to post: say so and stop.
2. Final copy (`post-formats`, `plain-writing`). Run `cli.mjs lint-post <campaign> --post <id>`: exit 3 means fix first. Missing claims: `fact-check`.
3. Groups: act only on the owner's words, copied into `group_instructions`. Never join, like, follow or message first.
4. `can-act <campaign> --account A --type publish_post` (`--approved` after the owner's yes), then `idem <campaign> --account A --type T --target <post-id>`. A refusal from `can-act` is final (report `reason`); `idem` exit 4 means already done: write `skipped_duplicate` and stop.
5. Publish the exact approved text; freeze it in `approved/<post-id>.md`.
6. Record with scripts only: `cli.mjs post ... --event approved`, then `cli.mjs log ... --type publish_post ... --result ok`, then `cli.mjs post ... --event published --url <url> --action-id <id>`; `validate`. A failure: record `failed` with the exact error, one retry at most, tell the owner.
7. A CAPTCHA, "unusual activity" or lost sign-in: stop that account, lock it in `account.yaml`, tell the owner, never retry.

## Rules

**Never**
- Publish in chat without the owner's yes, a post with `[Owner fills` or unsourced claims, or edit approved text.
- Attach an image or media, delete or boost a post, spend ad money, or type a password or code.
- Post in a group without the owner's words or beyond its cap.

## Output

| Channel | Post id | Status | Time | Link / error |
|---|---|---|---|---|
