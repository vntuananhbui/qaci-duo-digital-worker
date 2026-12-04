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

A longer, sourced piece for a blog or an email, built the same disciplined way as a social post but with room for
depth. Always a draft: there is no verified blog-publishing or email-sending channel, so this skill never posts,
schedules or sends anything.

## When to use

- The owner asks for a blog post, article, marketing email or newsletter, or picks a `backlog.jsonl` idea marked
  for long-form.
- **Not for:** a social post (`post-formats`), a news reaction post (`daily-news-post`), or finding the topic
  (`keyword-research`, `social-listening`).

## Inputs

| Input | Required | Default |
|---|---|---|
| Format | no | blog post, unless the owner says email/newsletter, or asks to adapt an existing blog draft into one |
| Topic or source draft | no | the next long-form idea in `backlog.jsonl`, or the latest `drafts/blog/*.md` for an email adapted from it; else ask once with no default |
| Length | no | blog 600-1000 words; email 150-300 words |

## Procedure

1. Read `brand/BRIEF.md`, `brand/FACTS.md`, and the topic's source material: open the matching `expert-knowledge`
   topic file when one exists, else gather sourced facts the way `expert-knowledge` does (never from memory alone).
   Adapting a blog post into an email: reuse its sourced claims (`claims/<post-id>.json`) rather than re-deriving or
   inventing new ones.
2. **Blog — outline first:** a title, 3-6 section headers, one sentence each on what the section proves or
   explains. Show nothing to the owner yet; this is a working file. **Email:** a subject line (under 60 characters,
   no clickbait) and one line of preview text.
3. **Write the draft**: `fact-check` every claim and number (url and verbatim quote saved to
   `campaigns/<id>/claims/<post-id>.json`), brand voice and plain words via `plain-writing`, the quantum/AI
   labelling rule from `plan-content-calendar` (theory, lab demonstration or product) where it applies. Blog: a
   short sourced conclusion, never a call to action that promises something not in `FACTS.md`. Email: one clear
   point, at most one link, at most one price or offer and only if it is in `brand/FACTS.md`.
4. **Save** the draft: blog to `campaigns/<id>/drafts/blog/<slug>.md` (front matter: `title`, `topic`, `pillar`,
   `sources`, `written_at`); email to `campaigns/<id>/drafts/email/<slug>.md` (front matter: `subject`, `preview`,
   `topic`, `sources`, `written_at`). Mark the backlog idea `picked` if it came from there.
5. **Hand off**, never publish or send: `attach_file` the draft (Markdown) and a 1-2 line summary in the owner's
   language. There is no verified channel to publish a blog post or send an email from here; if the owner wants one
   connected (for example a blog CMS or Gmail), tell them it needs its own setup and verification first, the same
   way every other app in this worker was added.

## Output

A single `drafts/blog/<slug>.md` or `drafts/email/<slug>.md` file, attached, with a sourced claims file per claim used.

## Quality checklist

- [ ] Every number or claim has a source url and a verbatim quote in `claims/`.
- [ ] No `[Owner fills]` left in the delivered draft; a real gap is named in the reply instead.
- [ ] Brand voice (`plain-writing`) and `brand/FACTS.md` only for company facts.
- [ ] Email: subject under 60 characters; at most one link and one offer.
- [ ] Nothing was published, scheduled or sent.

## Guardrails

**Never**
- Publish, schedule, email or post this draft anywhere; it is a file handed to the owner, always.
- Invent a source, a statistic, a customer, a quote, a discount or a deadline.
- Collect or store a recipient's email address or any personal data.

## Example

**Request:** "Write a blog post on why agent memory matters, then turn it into an email."

**Response outline:** Picks the backlog idea if one matches, else asks the topic once. Outlines 4 sections, writes
~800 words with 3 sourced claims, saves `drafts/blog/why-agent-memory-matters.md`. Then reuses its 2 strongest
sourced points for a 220-word email, subject "Why your AI agent forgets things (and how to fix it)", saves
`drafts/email/why-agent-memory-matters.md`. Attaches both with: "Draft blog post (~800 words, 3 sources) and a
220-word email adapted from it — see the attached files."
