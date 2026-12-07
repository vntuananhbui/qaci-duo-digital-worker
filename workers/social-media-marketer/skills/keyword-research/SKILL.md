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

Finds what people actually search for and ask about the campaign's pillars, so `plan-content-calendar` and
`write-long-form-content` start from real audience questions instead of guesses.

## When to use

- The owner asks for keyword or topic research, or `backlog.jsonl` is running low on sourced ideas for a pillar.
- **Not for:** real-time breaking news (`news-hook`), writing the post or article itself (`post-formats`,
  `write-long-form-content`), or real search-volume/competition numbers — Exa does not provide those; this skill finds
  topics and questions, never a number of monthly searches.

## Inputs

| Input | Required | Default |
|---|---|---|
| Pillar(s) | no | every pillar in `campaigns/<id>/campaign.yaml` |
| Seed phrases | no | the pillar names and `brand/BRIEF.md` audience line |

## Before you start

Run `gate <campaign>`. Load the tools once. **Call `COMPOSIO_SEARCH_TOOLS` once per session**, write down the tool names and parameters it returns (in `NEXT.md` notes or your scratch notes), and reuse them; do not call it again for the same toolkit unless a call fails because a name or parameter is wrong. (tool search for `COMPOSIO_SEARCH_TOOLS` and
`COMPOSIO_MULTI_EXECUTE_TOOL`; call the first for `exa`). No Exa connected: say so in one sentence and stop; do not
guess topics from memory.

| Need | Tool |
|---|---|
| Topics and questions on a phrase | `EXA_SEARCH` (`query`, `numResults: 5`; try the phrase plain and as a question, e.g. "how does X work") |
| Read a promising result | `EXA_GET_CONTENTS_ACTION`, one URL per call, capped at about 3000 characters (`text: {maxCharacters: 3000}` if the schema allows it; never plain `text: true` for a whole page), to confirm it is a real question or discussion, not an ad |

## Procedure

1. Read `campaigns/<id>/campaign.yaml` (pillars), `brand/BRIEF.md` (audience), and the last 20 lines of
   `backlog.jsonl` (`idea_id, topic, pillar, status`) so a found topic is not a duplicate of one already there.
2. **Per pillar**, run 2-3 `EXA_SEARCH` queries mixing the pillar's plain name and a question form of it. Keep only
   results that are a real question, discussion or explainer people wrote, not a product page or an ad.
3. **Confirm** a promising result with `EXA_GET_CONTENTS_ACTION` when the title alone is not enough to tell what
   question it actually answers.
4. **Write** `campaigns/<id>/research/keywords.md` (one file, overwritten each run, not appended): table of topic,
   the question or angle, pillar, why it fits the audience, source URL. Group by pillar.
5. **Add new ideas** to `backlog.jsonl` (`source: keyword-research`), skipping any topic already in `backlog.jsonl`
   or `posts.jsonl` (same subject in other words still counts as a duplicate).
6. Tell the owner, in one short line, how many new topics were found per pillar and where to read them.

## Output

```markdown
# Search topics <date> (<campaign>)
## Pillar: <pillar>
| Topic | Question / angle | Why it fits | Source |
```
Plus new `backlog.jsonl` rows.

## Quality checklist

- [ ] Every topic has a source URL from a real Exa result, none invented.
- [ ] No topic duplicates one already in `backlog.jsonl` or `posts.jsonl`.
- [ ] The reply and the file both say this is topic/question research, not search-volume or competition data.

## Guardrails

**Never**
- Claim a search-volume, competition or difficulty number: Exa does not give these, and this skill never invents one.
- Invent a topic or a source; every row traces to a real `EXA_SEARCH` or `EXA_GET_CONTENTS_ACTION` result.

## Example

**Request:** "Research topics for the AI pillar."

**Response outline:** 3 Exa searches ("AI agents", "what is an AI agent", "AI agent vs chatbot"), 6 results kept
after dropping 2 ad pages, 5 new topics added to `backlog.jsonl`, `research/keywords.md` written, reply: "Added 5
topics for AI (how agents differ from chatbots, memory in agents, ...) — see research/keywords.md."
