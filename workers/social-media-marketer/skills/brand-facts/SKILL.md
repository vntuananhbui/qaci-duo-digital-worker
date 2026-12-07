---
name: brand-facts
title: Brand facts (FACTS.md)
description: The only source of facts about the brand.
triggers: brand facts, facts md, company facts, what can we say, owner fills, update facts
tags: marketing, social-media, brand, facts
license: Unspecified
author: QACI Duo
---

# Brand facts (FACTS.md)

`marketing/brand/FACTS.md` is the only source for the company's own claims: products, prices, offers, dates, customer numbers, history. A post says only what is listed. It is also the only source for automatic FAQ replies (`autonomy-policy`, `triage-comments`); a question the facts do not answer goes to the owner.

## When to use

- New company setup (`campaign-setup` calls this first), "update our facts", or any draft that says something about the company.
- **Not for:** outside facts such as news, laws, other vendors (`fact-check`).

## Steps

1. Open or create `FACTS.md`. If missing, ask the owner once for products, prices and offers, namable customers, history and words never to use, each with a `Default:` (none published, none named). One fact per line with an ID (`F01`), the fact, and its source (date and "owner in chat" or document). Nothing goes in that the owner did not give or confirm, never from the website or memory.
2. Check a draft: list every company statement (product, feature, price, discount, number, customer, testimonial, date, team, award) and match each to a fact ID.
3. A statement with no fact becomes `[Owner fills: <what is needed>]`. Do not soften it to "many"; vague is still invented.
4. Record `Facts used: F03, F07` and `Owner fills: <n>` in the post note. Any `[Owner fills` left: write a `blocked` event in `posts.jsonl`, never publish, schedule, auto-approve or send as final copy; put the question in `NEXT.md`.
5. Update `FACTS.md` only on a new or confirmed fact; keep the old line marked `(replaced by Fxx, <date>)` and tell the owner what changed.

## Rules

**Never:** invent or round a number, customer, testimonial, award or price; promise a price or discount outside `FACTS.md`; store customers' personal data.
**Ask first:** any change to `FACTS.md`, and switching the content stage.

## Output

```markdown
# FACTS.md: <company>
Last confirmed by the owner: <YYYY-MM-DD>
Content stage: expertise-only | posts with offers
## Products
- F01 <product>: <what it does>. Source: <owner in chat, date>
## Prices and offers (only these may be published)
## Numbers we may publish
## Customers and partners who agreed to be named
## History
## Never say
- N01 ...
```
