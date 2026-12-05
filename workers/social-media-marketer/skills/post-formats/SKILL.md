---
name: post-formats
title: Post formats (explainer, news, hands-on, video and more)
description: The required parts of each post format.
triggers: post formats, post format, explainer post, hands-on post, video post, landscape post, deep dive post, practitioner post, news format
tags: marketing, social-media, writing, formats
license: Unspecified
author: QACI Duo
---

# Post formats

Every post is one of these formats: `explainer`, `news`, `hands-on`, `video`, `landscape`, `deep-dive`, `practitioner`. A fixed shape per format keeps posts comparable, so `format-rotation` and the
weekly report can say which format works on which account.

## When to use

- Every time a post is drafted (`plan-content-calendar`, `daily-news-post`).
- **Not for:** choosing the format (`format-rotation`), the hour (`posting-times`), or the channel's length rules
  (`publish-social-post`).

## Inputs

| Input | Required | Where |
|---|---|---|
| The format chosen | yes | `format-rotation` |
| Topic slug | yes | `brand/knowledge/` via `expert-knowledge`, or the idea in `backlog.jsonl` |
| Account and channel | yes | `accounts/<id>/account.yaml` |
| Pillar | yes | `campaign.yaml` |

## Procedure

1. **Check the format is allowed on the channel.** `deep-dive` is for Facebook and LinkedIn only. On other channels
   pick again with `format-rotation`.
2. **Build the required parts:**

   | Format | Required parts | Claims |
   |---|---|---|
   | `landscape` | One hot problem the audience has; how 3 to 4 named players (vendors, tools, approaches) solve it; one line on how to choose | exactly one sourced claim per player, from that player's official page |
   | `news` | The news item (from `news-hook`, its backlog line and research note), one keyword it makes important, a plain explanation of that keyword, what it means for the reader | the news item's primary source plus any claim in the explanation |
   | `explainer` | One question the audience has, a plain analogy, how it really works in 3 to 5 sentences, the common misconception, one thing to take away | every specific is sourced; say if it is theory, a lab demonstration or a product |
   | `hands-on` | A small thing the reader can run or try in 10 minutes: what it does, the steps or code, what to expect, where it breaks | the tool, its version and the result are from its official documentation or from running it; never claim a result you did not get |
   | `video` | The hook in two seconds, one idea, on-screen text for every beat, a caption of at most 150 characters; script from `write-video-script`, made through `video-handoff` | the same claims file as the script |
   | `deep-dive` | Long form: the problem, the full 5-step depth recipe with more room, an example, sources at the end | every specific is sourced |
   | `practitioner` | Real work the company did, real numbers, one mistake made, and the rule it led to | numbers and the story must be in `brand/FACTS.md` or given by the owner; otherwise `[Owner fills: …]` |

   Apply the 5-step depth recipe from `expert-knowledge` inside every format (shortened where the channel is short).
   Company facts come from `brand-facts`, claims are checked with `fact-check`, and wording with `plain-writing`.
   For quantum and AI topics, say in the text whether a statement is theory, a lab demonstration or a product, and
   give a performance claim only with its problem, its conditions and a source.
   Write each required part as its own short paragraph (1 to 3 sentences), a blank line between paragraphs: a
   reader scanning on a phone should see the shape of the post, never one dense block of text.
3. **Make the image**, for `explainer`, `hands-on`, `landscape` and `practitioner` (not `news`, `video` or
   `deep-dive`): run `image-card`, unless the owner turned cards off (`campaign.yaml` `image_cards: false`). No
   Chrome on the machine: `image-card` itself falls back to text-only and records it; keep going either way.
4. **Tag the post.** First lines of `drafts/<post-id>.md`: `format: <format>`, `topic: <topic-slug>`,
   `pillar: <pillar>`, `channel: <channel>`. The same `format`, `topic` and `pillar` go in the `drafted` event in
   `posts.jsonl`, with `applied_learnings` if any (listing is by `plan-content-calendar` or `daily-news-post`).
   *Check:* the tags match one of the format names above exactly.

## Output

```markdown
format: landscape
topic: error-correction
pillar: explain
channel: facebook
---
<post text>
---
Note: <format-rotation reason with numbers> | Facts used: … | Claims: claims/<post-id>.json | Applied learnings: …
```

## Quality checklist

- [ ] The format is one of the four and allowed on the channel.
- [ ] Every required part of the format is present, each its own short paragraph.
- [ ] `landscape` has one sourced claim per named player; `practitioner` numbers come from `brand/FACTS.md` or the owner.
- [ ] `explainer`, `hands-on`, `landscape`, `practitioner`: an image card made, or `image_cards: false`, or a noted fallback.
- [ ] The draft file tags and the `drafted` event agree.

## Guardrails

**Never**
- Invent a practitioner story, a mistake, or its numbers.
- Disparage a named player; describe what each does, with its own source.
- Blur theory, lab demonstration and product, or state a speed-up without its problem and conditions.

## Example

**Request:** "Draft a landscape post for LinkedIn on ways to learn quantum computing."

**Response outline:** Problem: beginners do not know where to start. Three approaches named (a university course,
a cloud simulator, a textbook), one sourced claim each from its official page, a line on how to choose. Tagged
`format: landscape`, `topic: learn-quantum`, recorded as a `drafted` event.
