---
name: post-formats
title: Post formats (explainer, news, hands-on and more)
description: The required parts of each post format.
triggers: post formats, post format, explainer post, hands-on post, landscape post, deep dive post, practitioner post, news format
tags: marketing, social-media, writing, formats
license: Unspecified
author: QACI Duo
---

# Post formats

Every post is `explainer`, `news`, `hands-on`, `landscape`, `deep-dive` or `practitioner`. A fixed shape keeps posts comparable for `format-rotation` and the weekly report.

## When to use

- Every time a post is drafted.
- **Not for:** choosing the format (`format-rotation`), the hour (`posting-times`).

## Steps

1. Inputs: the chosen format, topic slug (`expert-knowledge` or `backlog.jsonl`), account and channel (`accounts/<id>/account.yaml`), pillar (`campaign.yaml`). `deep-dive` only on channels that suit long text; otherwise re-pick with `format-rotation`.
2. Build the required parts:

   | Format | Required parts | Claims |
   |---|---|---|
   | `landscape` | one real audience problem; how a few named players solve it; one line on how to choose | one sourced claim per player, from its official page |
   | `news` | the news item (from `news-hook`), one keyword it makes important and a plain explanation, what it means for the reader | the primary source plus any claim in the explanation |
   | `explainer` | one audience question, a plain analogy, how it really works, the common misconception, one takeaway | every specific sourced; say theory, lab demo or product |
   | `hands-on` | something small the reader can try: what it does, steps or code, what to expect, where it breaks | tool, version and result from official docs or from running it; never claim an unobtained result |
   | `deep-dive` | the problem, the full depth recipe with more room, an example, sources at the end | every specific sourced |
   | `practitioner` | real work the company did, real numbers, one mistake, the rule it led to | numbers and story from `brand/FACTS.md` or the owner, else `[Owner fills: ...]` |

3. Apply the depth recipe of `expert-knowledge` in every format. Use `brand-facts`, `fact-check`, `plain-writing`. Label theory, lab demo or product; a performance claim needs problem, conditions, source.
4. Each required part is its own short paragraph with a blank line between, so a phone reader sees the shape.
5. **Length:** from `account.yaml` `rules` or `brand/BRIEF.md`. Default if neither says (the owner overrides): short channels brief, Facebook and LinkedIn a few short paragraphs, `deep-dive` longer.
6. **Text only.** Make no image, card or video.
7. **Tag the draft.** First lines of `drafts/<post-id>.md`: `format`, `topic`, `pillar`, `channel`. The same `format`, `topic`, `pillar` go in the `drafted` event. The tags match a format name exactly.

## Rules

**Never**
- Invent a practitioner story, mistake or numbers; disparage a named player; blur theory, lab demo and product; state a speed-up without problem and conditions.

## Output

`drafts/<post-id>.md`: the four tag lines, `---`, the post text, `---`, then a note (rotation reason with numbers, facts used, `claims/<post-id>.json`, applied learnings).
