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

Fills the news slots of the plan. It produces a draft opened with fresh, sourced news, or no post at all when no news
qualifies. It never publishes: publishing belongs to `publish-social-post`.

## When to use

- "Write today's post from the news", a heartbeat item or the morning run finding a news slot due.
- **Not for:** a month of posts (`plan-content-calendar`), publishing (`publish-social-post`), or scanning the news
  (`news-hook`).

## Inputs

| Input | Where | If missing |
|---|---|---|
| Accounts, pillars, cadence, `limits`, `news` rules, tier | `campaigns/<id>/campaign.yaml` | run `campaign-setup` |
| News ideas | `backlog.jsonl` (`status: new`, written by `news-hook`) and `research/<date>-<topic>.md` | run `news-hook`; nothing qualifies means no post |
| Slots taken today | `posts.jsonl` (`tail`) | — |
| Brand and facts | `brand/BRIEF.md`, `brand/FACTS.md` | ask once, with a `Default:` |
| Learnings | `accounts/<id>/learnings.md` | none applied |

## Procedure

Run `node marketing/scripts/cli.mjs gate <campaign>` first. Open each skill named below when you reach it.

1. **Check today's slots.** Count today's posts per account in `posts.jsonl` (drafted, approved or published). Stay
   within `limits.posts_per_day`, keep `limits.min_gap_minutes` between posts, and respect `limits.posts_per_week`.
   The old fixed "one news slot a week" is gone: how many news posts fit comes from `campaign.yaml` (the `news`
   pillar share and the limits). No room today means reply in one line "No news slot today" and stop. An owner
   request outside the limits gets a question with a `Default:`, not an extra post. An account locked in
   `accounts/<id>/account.yaml` (`status`, `locked_until`) gets no draft.
2. **Find the hook.** Use an unused news idea from `backlog.jsonl` that `news-hook` wrote, or run `news-hook`. It
   returns an item that passed its four tests, or nothing.
3. **No qualifying news: do not fill the slot.** Take a sourced non-news idea from `backlog.jsonl` for the same
   slot only if one exists (a knowledge post, labelled as such in the note); otherwise leave the slot empty and end.
   Never reuse an old item and never call it new.
4. **Pick the format** with `format-rotation` per account (it reads `metrics.jsonl`; at most 2 in a row with the
   same format wins over the usual `news`). Time comes from `posting-times`.
5. **Read active learnings** (confidence medium or higher, not expired) for the account from
   `accounts/<id>/learnings.md`, apply those that fit and record them as `applied_learnings`.
6. **Draft** with `post-formats` and `expert-knowledge` (one topic file, the 5-step depth recipe). The first 1 to 2
   sentences are the news with its event date and source; then turn to the pillar. Describe the news with the date
   it happened, never as "today" if it was not. For quantum and AI news, say whether it is theory, a lab
   demonstration or a product, and give a performance claim only with its problem, conditions and source.
7. **Check and rewrite.** Company facts with `brand-facts`; claims with `fact-check` (the news item's primary
   source is claim 1; save `claims/<post-id>.json`); then `plain-writing` for the account's reader.
8. **Record it by tier** (`campaign.yaml: autonomy.per_action.publish_post`). Save `drafts/<post-id>.md`, then
   append to `posts.jsonl` a `drafted` event (`pillar, format, topic, scheduled_for, draft_path, applied_learnings`;
   for a HOT item (news-scan's HOT rule) also `--data '{"hot":true}'`, so the deadline below is real). `[Owner
   fills` in the text: add `blocked` and list it in `NEXT.md`. **A0:** stop. **A1:** add `awaiting_approval` and show
   the owner the exact text, image brief, claims (claim, url, quote), format reason and facts used. For a HOT item
   only, also state the deadline and default plainly: "... duyệt để đăng lúc `<scheduled_for>` không? Nếu không trả
   lời kịp giờ, mình sẽ đăng đúng bản nháp này lúc đó (mặc định cho tin nóng); nhắn mình bất cứ lúc nào trước đó nếu
   muốn sửa hoặc huỷ." — a non-HOT post never gets this phrasing: it keeps waiting with no default, as usual. **A2:**
   after `fact-check` passes, freeze `approved/<post-id>.md` and add `approved` with `approved_by: policy:A2`,
   `approved_path`, `text_sha256`, `edited: false`. Mark the backlog idea `used` with a new line. Do not publish:
   `publish-social-post` runs `can-act` and `idem` and posts at `scheduled_for`.

## Output

```markdown
Today's post: <date>, account <id>
Hook: <headline> (<event date>, <source url>) -> pillar <pillar>   | or: no qualifying news, slot left empty
| Account | Post id | Format (reason) | Words/chars | Tier | Events written |
Preview: text, image brief, claims (claim | url | quote), facts used, applied learnings
```

## Quality checklist

- [ ] News passed the four tests, or the slot is empty (or a labelled knowledge post from the backlog).
- [ ] Format reason has numbers from `metrics.jsonl` or "not measured"; at most 2 in a row with the same format.
- [ ] Every claim sourced; no `[Owner fills` in a post that reaches `awaiting_approval` or `approved`.
- [ ] Events match the tier; `applied_learnings` recorded.
- [ ] Nothing was published.

## Guardrails

**Never**
- Publish or schedule from this skill, or write `approved` above the tier allows.
- Pass old news off as new, or comment on politics.
- Exceed `limits.posts_per_day`, `limits.min_gap_minutes` or `limits.posts_per_week` in the file.
- Edit an approved text; a change is a new draft.

**Ask first**
- Anything past the limits, or using a competitor's news critically.

## Example

**Request:** "Write today's post from the news."

**Response outline:** Page has 1 of 3 posts today and the gap is met. An idea from `news-hook` (a lab error-correction
result, labelled lab demonstration, primary source opened) turns to the "explain" pillar. Format `landscape` (median
ER from `metrics.jsonl`, 4 posts), `applied_learnings: [L-0002]`. `drafted` + `awaiting_approval` at A1, preview shown.
