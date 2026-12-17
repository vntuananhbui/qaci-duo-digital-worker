---
name: listen-social
title: Listen to X and viral AI demos with Exa
description: Track notable accounts on X (from cr.mjs sources) and hands-on AI/tech demo posts using Exa, cross-check viral claims on Reddit and Hacker News, and tag each item with a verification label.
triggers: tin trên x, twitter, mạng xã hội, social listening x, demo hot, tin viral, demo ai, kol ai nói gì, watchlist x, kiểm chứng bài x, bài facebook này thật không
tags: listening, social, x, demos, exa
license: Unspecified
author: QACI Duo
---

# Listen to X and viral AI demos with Exa

Catches hands-on demos, capability tests, and fast-moving commentary (such as surprising model tests that break days before formal news) by searching X via Exa — no separate X API or scraping required. The watchlist in `cr.mjs sources` (`social_accounts`) is a floor, not a ceiling.

## When to use

- Once a day inside the GO (during Heartbeat), or when the owner asks what is trending/viral on X or wants to verify a viral post/link from X or Facebook.
- **Not for:** formal events/awards/CFPs (`listen-external` / `opportunities`), arXiv/HF/GitHub paper radar (`listen-papers`), or logging into/scraping private social pages.

## Inputs

| Input | Required | Default |
|---|---|---|
| `node listening/cr.mjs sources --areas <keys>` (`social_accounts`) | yes | uses all 5 areas if `## Mảng theo dõi` is missing |
| `mission.md` (`## Model theo dõi`, `## Tài khoản theo dõi`, `## Hướng quan tâm`) | no | use default `social_accounts` + recent major models in the field |
| `startPublishedDate` (`YYYY-MM-DD`) | yes | 2 days ago (or `state.last_search` if earlier) |
| Exa daily budget (shared with `listen-external`) | no | spend 3–6 `EXA_SEARCH` calls for a routine social sweep; stop at the GO cap |

## Procedure

1. **Load the watchlist.** Run `node listening/cr.mjs sources --areas <keys>` to read `social_accounts` (lab leaders, demo testers, researchers, quantum, cyber), plus any extra handles or models in `mission.md`. To add a new account the owner approves, use `node listening/cr.mjs source-add <file.json>` with `"type": "social"`, `"handle"`, `"name"`, `"areas"`.
2. **Search X via Exa** (stay concise to save quota — batch handles/topics into 2–4 broad queries, **do not** set `category: "news"`, use `numResults: 10`, `startPublishedDate`, `includeDomains: ["x.com", "twitter.com"]`):
   - **Watchlist sweep:** group handles/names by topic or group (e.g. lab leaders & demo testers: `@karpathy`, `@emollick`, `@simonw`, `@poteto`, `@thsottiaux`, `@sama`, `@elonmusk`, `@DrJimFan`, `@_akhaliq`, etc.) + model/topic keywords.
   - **Viral demo sweep:** combine watched model names or field terms with demo signals (`demo`, `tested`, `can actually`, `hands-on`, `tries`, `solved`, `reconstruct`, `benchmark`, `breakthrough`).
   - **If the owner pasted a Facebook/X claim or link:** skip the broad sweep; search directly for the original claim/author/model on `x.com`, `reddit.com`, `news.ycombinator.com`, and official lab sites to find the primary source.
   - If Exa tools are missing: send the Connect card (`listen-external` step 7) and stop. Never answer from memory.
3. **Cross-check standout claims.** Viral clips are frequently cherry-picked or misleading. For any surprising capability claim you plan to report, run 1 quick `EXA_SEARCH` with `includeDomains: ["reddit.com", "news.ycombinator.com"]` (and check for `fake`, `debunked`, `reproduced`, `confirmed`) so you report both sides.
4. **Assign one verification label** to every kept item:
   - **`xác nhận chính thức`** — confirmed by the lab's official account, blog, or repo.
   - **`nhiều người tái lập`** — at least 2 independent sources (e.g. X + Reddit/HN) reproduced or verified it.
   - **`1 nguồn (chưa kiểm chứng)`** — only seen in a single personal post/clip so far.
   - **`bị bác bỏ / gây hiểu nhầm`** — debunked, corrected, or heavily disputed by the community/lab.
5. **Save & mark done.** Filter out noise, memes, and pure hype. Write kept items as a JSON array to `.scratch/social-insights.json` and run `node listening/cr.mjs add-insights .scratch/social-insights.json` (`source_type: "external"`, `source_url` = exact X/Reddit/HN URL returned by Exa, `supporting_text` = verbatim quote/snippet, `themes` lowercase `≤5`, `reasoning_summary` = verification label + why it matters). Run `node listening/cr.mjs mark social_done --daily`.
6. **Optional content handoff:** for a high-signal item, offer in one line to turn it into content (video or image).

*Next:* when `kb_*` tools are available, run `match-qaci-context` on standout demos to flag internal overlaps; `digest` includes kept items; `listening-news-image` or `listening-news-video` can turn a standout demo into content when the owner asks.

## Output

Up to 5 standout social/demo items, each with title, full `https://` link, author/handle, verification label, and one line on why it matters:

```text
Tin social / demo đáng chú ý: 2 mục
- <Tên demo / phát hiện> (@handle) · https://x.com/... — 1 nguồn (chưa kiểm chứng) — <1 dòng vì sao đáng chú ý>
- <Tên demo / bài test> (@handle) · https://x.com/... — nhiều người tái lập — <1 dòng + link phản biện/Reddit nếu có>
```

## Quality checklist

- [ ] Searched with `includeDomains: ["x.com", "twitter.com"]` without `category: "news"`, within the Exa budget.
- [ ] Standout claims cross-checked on `reddit.com` / `news.ycombinator.com`; every item carries one of the 4 verification labels.
- [ ] Every URL, handle, and quote came from Exa results; saved via `add-insights` and marked `social_done --daily`.

## Guardrails

**Never:** Log in to or scrape X, Facebook, or private groups; invent a tweet, handle, link, or engagement count; present a `1 nguồn (chưa kiểm chứng)` viral post as confirmed fact; answer from memory when Exa is off.

**Ask first:** adding a new account to `sources.json` via `source-add`, or spending past the GO's daily Exa budget.

## Example

**Request:** "Trên X hôm nay có demo AI nào hay không?"

**Response outline:**
- "Hôm nay trên X có <số> demo đáng chú ý: <tên demo> (@emollick) · https://x.com/... — **1 nguồn (chưa kiểm chứng)** — <1 dòng>. Bạn muốn mình tạo content (video hay ảnh) từ tin này không?"
