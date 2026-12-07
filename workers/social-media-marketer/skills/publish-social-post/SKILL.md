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
- **Not for:** planning (`plan-content-calendar`), drafting news (`daily-news-post`), replies (`triage-comments`).

## Showing content is not publishing

When the owner only asks to **see** content ("cho tôi các bài post nội dung", "show me post ideas", "viết thử một bài", "what would you post"), write drafts (`drafts/<post-id>.md`, status `draft`), show them in chat, and stop. Do not approve, freeze, run `can-act`, or publish, even at tier A2. Publish only when (a) the owner says so plainly for that post ("đăng đi", "post it", "publish this"), or (b) a routine the owner switched on on purpose reaches an approved, due post inside the campaign's frame. Unsure which one it is: it is a draft; end with "Muốn mình đăng bài nào thì nhắn mình." 

## Inputs

| Input | Required | Default |
|---|---|---|
| The draft (`drafts/<post-id>.md`) and its `posts.jsonl` row | yes | none |
| Account | no | the draft's `account` |
| Time | no | `scheduled_for`, inside a posting-times slot |

## Before you start

Run `node marketing/scripts/cli.mjs gate <campaign>` (installed by `autopilot-guard`). Read
`accounts/<id>/account.yaml` and the campaign's `autonomy.per_action`, `cadence`, `limits`.
- **Two ways to post, one rule.** Use the app (API) when the account has one. Use the browser the owner signed in
  (`browser-posting`) for accounts without an app, for groups, and for what the API cannot do. When you switch, write `fallback_from` and `fallback_reason` on the action.
  Never switch accounts inside one browser profile. No tool for either way: tell the owner, stop.
- Load tools once: tool search for `COMPOSIO_SEARCH_TOOLS` and `COMPOSIO_MULTI_EXECUTE_TOOL`; call the first for the
  toolkits below, run them with the second. Take parameter names from the returned schema; never guess.
  **Call `COMPOSIO_SEARCH_TOOLS` once per session**, write down the tool names and parameters it returns (in `NEXT.md` notes or your scratch notes), and reuse them; do not call it again for the same toolkit unless a call fails because a name or parameter is wrong. 

| Need | Tool |
|---|---|
| Facebook Page id | `FACEBOOK_LIST_MANAGED_PAGES` (save the id in `account.yaml`) |
| Facebook text post | `FACEBOOK_CREATE_POST` (`page_id`, `message`) |
| LinkedIn author | `LINKEDIN_GET_MY_INFO` (gives the `urn:li:person:<id>` author) |
| LinkedIn post | `LINKEDIN_CREATE_LINKED_IN_POST` (`author`, `commentary` = the post text, `visibility: "PUBLIC"`, `lifecycleState: "PUBLISHED"`); not connected: `browser-posting` |
| Threads post (optional) | `THREADS_CREATE_AND_SHARE_POST` (`text`) |

## Text only

This package posts **text only**. Do not make, render, upload or attach an image, a card or any media file, and do not call a photo-post tool. A channel that cannot post without media (Instagram) is out of scope: do not post there; say so to the owner if asked. Instagram stays for reading comments and insights only.

## Procedure

1. **Final copy per channel.** An outline-only (`planned`) item is drafted first with `plan-content-calendar` step 6. Write each
   channel's version and run `plain-writing`:

   | Channel | Length and form |
   |---|---|
   | Facebook | long, 80-200 words |
      | LinkedIn | 150-250 words, max 3 hashtags |
   | Threads | up to 500 characters, 3-4 sourced data points |
   | Group | the owner's text, written for the group's rules (step 2) |

   *Check:* run `node marketing/scripts/cli.mjs lint-post <campaign> --post <post-id>`: exit 0, no `[Owner fills`, every claim in `claims/<post-id>.json` with a url and a verbatim quote (run `fact-check` if not). Exit 3 means do not publish; fix it or write `blocked`.
2. **Groups.** Act only on the owner's prompt. Read the group's rules (`account.yaml`, else its Rules page) and write for them. Copy the owner's sentence word for word into `campaign.yaml` `group_instructions` and
   `decisions.jsonl` (`kind: user_instruction`, `user_instruction`). No prompt: ask, with default "do not post". Never
   join a group, like, follow or message first unless the prompt names that exact action.
3. **Approval by tier** (`per_action.publish_post` or `group_post`).
   - **A0:** the draft stays a draft.
   - **A1:** show per channel the exact text, media, time and claims (claim, url, quote). Ask with the ask-user tool
     "Approve this exact text for <channel> at <time>?" Approve / Change / Skip. Silence is not approval. On Approve,
     freeze it in `approved/<post-id>.md` and append `approved` (`approved_by: user`, or `user_prompt` for a group post
     the owner ordered; `approved_path`, `text_sha256`, `edited`). A change is a new draft and a new approval.
   - **A2:** inside the approved frame (pillars, formats, hours, limits) write the frozen file and the `approved` event
     yourself with `approved_by: policy:A2`, then report it in the next summary. A claim you cannot source twice, a new
     channel or a forbidden-adjacent topic is outside the frame: ask.
4. **Gate every outward action.** Run `node marketing/scripts/cli.mjs can-act <campaign> --account A --type publish_post`
   (add `--approved` when the owner approved this exact text, `--prompted` for a group post the owner ordered), then `idem <campaign> --account A --type T --target <post-id>`. Do the action only if
   both allow it. Exit 3 (`can-act`) is a refusal: read `reason`, report it, never override it — **except** the one
   case `autonomy-policy` names: the owner gave a direct, explicit instruction to post this exact text right now.
   Then re-run with `--urgent` instead, and log it at once (`decision --kind override --quote "<owner's exact
   words>"`) before publishing. Exit 4 (`idem`) means already done: append a `skipped_duplicate` action and stop.
   Limits come from `campaign.yaml` through `can-act` (defaults: 1 a day until the owner confirms the rhythm, then
   2-3 a day per main account, 180 minutes apart). Post inside `posting-times` slots; a slot with no sourced idea
   stays empty.
5. **Publish** with the channel's tool, text only, read from the frozen file. Approved after its time: publish at once if
   `can-act` allows, else take the next free slot and tell the owner. *Check:* text sent equals the approved file .
6. **Record, only with the scripts** (never write `posts.jsonl` or `actions.jsonl` by hand). Before sending, the text must be in `approved/<post id>.md` with an `approved` event: `cli.mjs post <campaign> --post <id> --account <acc> --event approved --approved-by "<owner (chat, date)> or <tier A2, owner's words>" --path approved/<id>.md`. After sending: `cli.mjs log <campaign> --type publish_post --target <post id> --method <method> --tier <tier> --result ok` prints the `action_id`; then `cli.mjs post <campaign> --post <id> --account <acc> --event published --url <url> --method <method> --action-id <that id>`. Run `validate` once at the end.
   `instructed_by: user_prompt` for a group, `fallback_from`/`fallback_reason` when you switched) and to `posts.jsonl`
   a `published` event (`url, method, action_id`). Failure: `failed` with the exact error, one retry at most (follow
   `classify-api`), tell the owner.
7. **Warnings.** A CAPTCHA, security check, "unusual activity", "temporarily blocked" or a lost sign-in: stop that
   account at once; run `classify-api` / `classify-page` and do what it prescribes; write the exact message to
   `accounts/<id>/account.yaml` (`status: locked`, `locked_until`, `lock_reason`); append a `channel_locked` action;
   lower the tier, tell the owner. Do not retry or solve it.
8. **After publishing,** metrics read later go to `metrics.jsonl` (null when not shown, never 0; `source` api or
   browser).

## Output

```markdown
| Channel | Post id | Tier | Status | Time | Link / error |
|---|---|---|---|---|---|
| facebook | p-20261209-fb-01 | A1 | published | 19:30 | <link> |
```

## Quality checklist

- [ ] The tier's approval was in place; the text posted equals `approved/<post-id>.md`.
- [ ] `can-act` and `idem` ran before the action; a refusal was not overridden except a logged, explicit `--urgent`.
- [ ] Rows written to `actions.jsonl` and `posts.jsonl`; a warning stopped the account (`account.yaml`).

## Guardrails

**Never**
- Write `actions.jsonl` by hand or invent an `idem`: `cli.mjs log` writes the row, with the post id as `--target`.
- Publish at A1 without the owner's approval of the exact text, or any post with `[Owner fills` or unsourced claims.
- Override an exit 3 or 4 without a direct, explicit owner instruction logged as `override` (`autonomy-policy`), or
  edit an approved text before or after publishing.
- Delete or boost a post, spend ad money, or type a password or code (use request_sign_in).
- Post in a group without the owner's prompt, or beyond its cap.

**Ask first**
- Deleting anything, Meta Ads, a new channel, a post outside the approved frame.

## Example

"Publish Tuesday's post on Facebook." A1: preview, owner approves, file frozen, `can-act --approved` and `idem` pass, post goes out, rows written.
