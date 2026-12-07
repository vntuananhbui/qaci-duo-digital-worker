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

The only skill that publishes: final copy per channel, approved at the campaign's tier (`autonomy-policy`), posted unchanged.

## When to use

- "Publish Tuesday's post", "post in the group as I said", or the run that publishes approved, due posts.
- **Not for:** planning (`plan-content-calendar`), news drafts (`daily-news-post`), replies (`triage-comments`).

## Showing content is not publishing

If the owner only asks to see content ("show me post ideas", "viết thử một bài"), write drafts (`drafts/<post-id>.md`, status `draft`), show them, and stop: no approving, freezing, `can-act` or publishing, even at A2. Publish only when the owner says so plainly for that post, or a routine they switched on on purpose reaches an approved, due post inside the frame. Unsure: it is a draft.

## Text only

Posts are text only: never make, upload or attach an image or any media, never call a photo-post tool. Instagram is out of scope for posting (read comments and insights only).

## Steps

0. Run `node marketing/scripts/cli.mjs gate <campaign>`; read `accounts/<id>/account.yaml` and `campaign.yaml` (`autonomy.per_action`, `cadence`, `limits`, `timezone`). Call COMPOSIO_SEARCH_TOOLS once per session, note the tool names and parameters, and reuse them; run them with COMPOSIO_MULTI_EXECUTE_TOOL. Use the API when the account has an app (`FACEBOOK_CREATE_POST` is a text post); use the browser (`browser-posting`) for accounts without an app, groups, and what the API cannot do, and write `fallback_from` and `fallback_reason`. Never switch accounts inside one browser profile. No tool for either way: tell the owner and stop.
1. **Final copy per channel** (length and form from `post-formats`, then `plain-writing`). A `planned` item is drafted first (`plan-content-calendar`). Run `node marketing/scripts/cli.mjs lint-post <campaign> --post <post-id>`: exit 0 required; exit 3 means do not publish (fix, or write `blocked`). Claims missing from `claims/<post-id>.json`: run `fact-check`.
2. **Groups:** act only on the owner's words. Read the group's rules, copy the owner's sentence verbatim into `campaign.yaml` `group_instructions` and `decisions.jsonl` (`kind: user_instruction`). No instruction: ask, default "do not post". Never join, like, follow or message first.
3. **Approval by tier** (`per_action.publish_post` or `group_post`):
   - A0: stays a draft.
   - A1: show the exact text, time and claims (claim, url, quote) and ask "Approve / Change / Skip". Silence is not approval. On Approve freeze it in `approved/<post-id>.md` and write the `approved` event; a change is a new draft and new approval.
   - A2: inside the frame, freeze it and write `approved` with `approved_by: policy:A2`; outside the frame (unsourced claim, new channel, forbidden-adjacent topic), ask.
4. **Gate:** `can-act <campaign> --account A --type publish_post` (add `--approved`, or `--prompted` for an ordered group post), then `idem <campaign> --account A --type T --target <post-id>`. Exit 3 is a refusal: report `reason`, never override, except a direct, explicit owner order to post this exact text now (`autonomy-policy`: `--urgent` and a logged override). Exit 4: append `skipped_duplicate` and stop. Limits come from `campaign.yaml` through `can-act`; post inside `posting-times` slots.
5. **Publish** the frozen text exactly. *Check:* text sent equals the approved file.
6. **Record with scripts only** (`cli.mjs post`, `cli.mjs log`; never write `posts.jsonl` or `actions.jsonl` by hand): `post ... --event approved --approved-by "<who>" --path approved/<id>.md` before sending; after, `log <campaign> --type publish_post --target <post id> --method <method> --tier <tier> --result ok` (prints `action_id`), then `post ... --event published --url <url> --method <method> --action-id <id>`. Then `validate`. Failure: `failed` with the exact error, one retry at most (`classify-api`), tell the owner.
7. **Warning** (CAPTCHA, "unusual activity", blocked, lost sign-in): stop that account, run `classify-api` / `classify-page`, write `account.yaml` (`status: locked`, `locked_until`, `lock_reason`), lower the tier, tell the owner. Never retry.
8. Metrics read later go to `metrics.jsonl`: `null` when not shown, never 0.

## Rules

**Never**
- Publish at A1 without approval of the exact text, or a post with `[Owner fills` or unsourced claims; edit approved text.
- Write `actions.jsonl` or `posts.jsonl` by hand.
- Delete or boost a post, spend ad money, or type a password or code (use request_sign_in); call `publish_page`.
- Post in a group without the owner's words or beyond its cap.

**Ask first:** deleting anything, Meta Ads, a new channel, a post outside the frame.

## Output

| Channel | Post id | Tier | Status | Time | Link / error |
|---|---|---|---|---|---|
