---
name: fact-check
title: Fact-check a post's claims
description: Source every claim with a url and a verbatim quote.
triggers: fact check, check the claims, verify this post, source the claims, check sources
tags: marketing, social-media, fact-check, sources
license: Unspecified
author: QACI Duo
---

# Fact-check a post's claims

Every specific statement about the outside world in a post is a claim with an official URL and the exact supporting sentence. Unsourced claims are cut, not blurred.

## When to use

- Before any post, script or reply goes to approval or is auto-approved.
- **Not for:** the company's own facts (`brand-facts`).

## Setup

Needs the Exa app (toolkit `exa`); not enabled or no tools: tell the owner in one sentence to turn on app access (Settings, then Apps) and end the turn. **Call `COMPOSIO_SEARCH_TOOLS` once per session**, write down the tool names and parameters, and reuse them; take them from the schema, run through `COMPOSIO_MULTI_EXECUTE_TOOL`. Find pages with Exa search (restrict to the official domain when known, `numResults: 5`). Read with EXA_GET_CONTENTS_ACTION, one URL per call, capped at about 3000 characters (`text: {maxCharacters: 3000}` if allowed; never the whole page).

## Steps

1. Read `drafts/<post-id>.md`. List every product or feature name, date, percentage, amount, count, price, and law (name, number, article, date), including those inside analogies and to-dos. One claim each.
2. Find the official source (vendor docs, regulator, standard publisher, annual report). A blog or news piece is a lead to the source it cites.
3. Fetch the URL and copy the supporting sentence verbatim into `quote`. Check it appears character for character.
4. Decide: `sourced`, `corrected` (change the post to match the source), or `removed` (no official source: delete it, do not soften it).
5. Write `claims/<post-id>.json` and add `Claims: <n> sourced, <n> corrected, <n> removed` to the post note. If a claim stays unsourced and cannot be cut, write a `blocked` event in `posts.jsonl`, tell the owner, and lower that account's `publish_post` tier to A1 (see `autonomy-policy`; only the owner raises it).
6. Re-read the draft; no unsourced specific may remain.

AI and quantum: label each claim theory, lab demonstration or product. A performance claim ("faster than", "advantage") needs the problem, conditions (hardware, size, baseline) and a source, or it is `removed`.

*Next:* `plain-writing`.

## Rules

**Never:** invent a URL, quote, source, number, person or link, or cite an unfetched page; publish a post with an unsourced specific; give legal advice (state what the official text says and link it).

## Output

```json
[{"claim": "<exact statement>", "url": "<fetched official url>", "quote": "<verbatim sentence>", "status": "sourced|corrected|removed", "checked": "<YYYY-MM-DD>"}]
```
