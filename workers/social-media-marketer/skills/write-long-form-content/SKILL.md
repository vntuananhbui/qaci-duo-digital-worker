---
name: write-long-form-content
title: Write a blog post or marketing email in the brand's voice
description: Write a sourced, long-form blog post or marketing email draft; always a draft, never sent or published.
triggers: write a blog post, blog post, write an article, long-form post, write a blog, viet bai blog, viet blog, write an email, marketing email, email campaign, newsletter, write a newsletter, viet email, email marketing
tags: marketing, social-media, content, blog, email
license: Unspecified
author: QACI Duo
---

# Write a blog post or marketing email in the brand's voice

A longer sourced text for the owner, written as carefully as a post. Always a draft file: it is never published, scheduled or sent. Text only.

## When to use

- The owner asks for a blog post, article, marketing email or newsletter, or picks a long-form idea in `backlog.jsonl`.
- **Not for:** a social post (`post-formats`), a news reaction (`daily-news-post`), topic finding (`keyword-research`, `social-listening`).

## Steps

1. Read `brand/BRIEF.md` (voice, length), `brand/FACTS.md` and the topic's `expert-knowledge` file; else gather sourced facts the same way, never from memory. Adapting a blog into an email: reuse its `claims/<post-id>.json`. No topic: ask once. Default form is a blog post; length from `brand/BRIEF.md`.
2. Blog: outline first (title, section headers, one line each on what each proves). Email: subject and one line of preview text, no clickbait.
3. Write: `fact-check` every claim and number (url and verbatim quote in `claims/<post-id>.json`); voice via `plain-writing`; label theory, lab demo or product. A call to action or offer only if in `FACTS.md`; an email makes one clear point.
4. Save to `drafts/blog/<slug>.md` (front matter `title`, `topic`, `pillar`, `sources`, `written_at`) or `drafts/email/<slug>.md` (`subject`, `preview`, `topic`, `sources`, `written_at`). Mark the backlog idea `picked`.
5. Hand off with `attach_file` and a short summary in the owner's language. For a CMS or email app the owner wants connected, say it needs its own setup first.

## Rules

**Never**
- Publish, schedule, email or post it anywhere.
- Invent a source, statistic, customer, quote, discount or deadline.
- Collect a recipient's email or personal data.

## Output

One attached draft file plus a claims file, no `[Owner fills]` left (name a real gap in the reply).
