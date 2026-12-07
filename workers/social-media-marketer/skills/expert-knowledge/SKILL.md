---
name: expert-knowledge
title: Expert knowledge library and depth recipe
description: Topic knowledge files and the depth recipe.
triggers: expert knowledge, topic library, depth recipe, knowledge post, explain the topic, add a topic
tags: marketing, social-media, knowledge, writing
license: Unspecified
author: QACI Duo
---

# Expert knowledge library and depth recipe

Field knowledge lives in small topic files, and every explanatory post follows the same five-step depth so it does not drift into slogans.

## When to use

- Any post, script or expert reply that explains something in the brand's field, or the owner adds or corrects a topic.
- **Not for:** company facts (`brand-facts`) or outside claims (`fact-check`, which still checks every name, date, number and law taken from a topic file).

## Steps

1. The library is `marketing/brand/knowledge/<topic-slug>.md` plus `INDEX.md` (one line per topic). Read `INDEX.md`, pick one topic, read only that file. Target customer comes from `brand/BRIEF.md`.
2. No file: create it from the layout below, every factual line with a source URL (research as in `fact-check`, or from a `research/` note whose claims already passed `fact-check`). Add it to `INDEX.md` and tell the owner.
3. Write the post body in this order, none dropped (short formats may use one line each; `news` and landscape posts may shorten step c):
   a. Everyday analogy from ordinary life.
   b. How it really works, accurate, no hand-waving.
   c. A concrete scene from the target customer's day, without an invented named customer.
   d. A few small things the reader can do this week.
   e. One common misconception corrected, with its source.
4. Pass every name, date, number or regulation from the file to `fact-check` with its URL as a lead; the post uses only claims that pass. Distinguish theory, lab demonstration and product; never claim performance without a source.

Learnings (hooks, times, formats) live in `accounts/<id>/learnings.md` (`learn-from-feedback`); never copy them into a topic file.

## Rules

**Never:** give legal advice, medical dosing or attack instructions (explain the idea, point to the official source); present an unsourced topic line as fact.
**Ask first:** a topic outside `pillars` in `brand/BRIEF.md`.

## Output

`brand/knowledge/<topic-slug>.md`:

```markdown
# <Topic>
Updated: <YYYY-MM-DD>
## Core idea
## Analogies that work
## How it really works
- <statement>. Source: <url>
## Scenes from the target customer's world
## Things a reader can do this week
## Common misconceptions
- Belief: ... / Actually: ... Source: <url>
## Terms with a plain explanation
```
