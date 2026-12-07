---
name: plain-writing
title: Rewrite for the channel's reader, without machine voice
description: Rewrite a draft in the owner's voice.
triggers: plain writing, does not sound like ai, sound human, rewrite this draft, remove ai voice, make it sound natural, rewrite for linkedin, rewrite for facebook
tags: marketing, social-media, writing, voice
license: Unspecified
author: QACI Duo
---

# Rewrite for the channel's reader, without machine voice

Rewrite each draft in simple words for its reader, in the owner's voice, free of machine patterns. Facts do not move.

## When to use

- Last step before a post or reply goes to the owner (A1) or is approved by policy (A2); or the owner pastes a draft and wants it to sound human.
- **Not for:** facts (`fact-check`) or format choice (`format-rotation`).

## Steps

1. Voice: read `marketing/brand/VOICE_SAMPLES/` and `brand/BRIEF.md`; keep short notes (sentence length, openings, pronouns, how terms are explained, endings) in `VOICE_SAMPLES/VOICE_NOTES.md`. No samples: say the voice is generic.
2. Write for a non-expert reader of the channel: plain words, any needed term explained once, concrete over abstract; practitioner channels keep exact terms. Length from `account.yaml` `rules` or `brand/BRIEF.md` (defaults in `post-formats`).
3. Remove machine voice: set-up-then-reveal contrasts ("not X, it's Y"), a closing moral, filler openers, forced triplets and "N lessons" lists, em dashes, hype words, caps for emphasis, emoji bullets, a closing question, chatbot sign-offs.
4. If a voice check command exists in `marketing/scripts/`, run it in the foreground and wait for it (never as a background job); otherwise check by eye. Either way confirm no number, date, name, quote or link was lost. Put anything lost back exactly.
5. Show the owner what changed and why, briefly.

## Rules

**Never**
- Change a number, date, name, quote or source, or add a claim.
- Edit a post that already has an `approved` event: any change is a new draft that goes through approval again. At A2 this rewrite happens before `approved`, never after.

## Output

The rewritten text, then: voice basis (n samples or generic), one-line list of edits, and "numbers, dates, names, quotes, sources unchanged".
