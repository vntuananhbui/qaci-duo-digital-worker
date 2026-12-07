---
name: keyword-research
title: Research topics and questions people search around the pillars
description: Find topics, angles and questions people search or ask about the campaign's pillars, sourced with Exa.
triggers: keyword research, research keywords, research topics, what are people searching, search questions, content ideas from search, nghien cuu tu khoa, nghien cuu chu de
tags: marketing, social-media, research, content
license: Unspecified
author: QACI Duo
---

# Research topics and questions people search around the pillars

Finds real audience questions per pillar so `plan-content-calendar` and `write-long-form-content` start from evidence.

## When to use

- The owner asks for keyword or topic research, or the backlog is short of sourced ideas for a pillar.
- **Not for:** breaking news (`news-hook`), writing posts (`post-formats`, `write-long-form-content`), or search-volume or competition numbers (Exa gives none).

## Steps

1. Run `gate <campaign>`. Exa needed (toolkit `exa`): not enabled, say so in one sentence and stop. **Call `COMPOSIO_SEARCH_TOOLS` once per session**, write down the tool names and parameters, and reuse them; take them from the schema.
2. Read `campaign.yaml` (`pillars`), `brand/BRIEF.md` (audience) and the tail of `backlog.jsonl` to avoid duplicates. Pillars and seeds default to all pillars and their names.
3. Per pillar run a few Exa searches, each phrase plain and as a question, `numResults: 5`. Keep only real questions, discussions or explainers, not product pages or ads.
4. When a title is not enough, confirm with EXA_GET_CONTENTS_ACTION: one URL per call, capped at about 3000 characters (`text: {maxCharacters: 3000}` if allowed; never plain `text: true`).
5. Overwrite `campaigns/<id>/research/keywords.md`, grouped by pillar. Append new ideas to `backlog.jsonl` (`source: keyword-research`), skipping topics already in `backlog.jsonl` or `posts.jsonl`.
6. Tell the owner in one line how many topics per pillar and where to read them; say this is topic research, not volume data.

## Rules

**Never:** state a search-volume, competition or difficulty number; invent a topic or source. Every row traces to a real result.

## Output

```markdown
# Search topics <date> (<campaign>)
## Pillar: <pillar>
| Topic | Question / angle | Why it fits | Source URL |
```
Plus new `backlog.jsonl` rows.
