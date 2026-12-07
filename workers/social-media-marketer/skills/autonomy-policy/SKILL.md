---
name: autonomy-policy
title: Autonomy tiers and when to ask
description: Tiers A0 to A3, when to act alone and when to ask.
triggers: autonomy tier, when to ask, approval levels, raise the tier, lower the tier, ask the owner, default answer, question budget, A0 A1 A2 A3
tags: marketing, social-media, autonomy, safety
license: Unspecified
author: QACI Duo
---

# Autonomy tiers and when to ask

Two modes. **Chat:** every outward action (post, comment, reply, delete) needs the owner's clear yes for that text; tiers do not apply. **Routine:** the tiers in `campaign.yaml` (`autonomy.per_action`) say what you may do alone. Code enforces limits (`can-act`, `idem`, `decide`); this skill is the judgment around them.

## When to use

- A routine run is unsure an action is its to take; a tier must change; you need to ask the owner something.
- **Not for:** the limits themselves (`can-act` answers) or the wording of a post (`plain-writing`).

## Tiers (routine runs)

| Tier | You may | Record |
|---|---|---|
| **A0** | draft only | `drafted` |
| **A1** | draft; the owner approves the exact text first | `awaiting_approval`, then `approved` (`approved_by: user`) |
| **A2** | act inside the frame (pillars, formats, hours, limits), report afterwards | `approved` (`approved_by: policy:A2`) |
| **A3** | also take part in conversations inside the limits | as A2, plus inbox rows |

Whatever the tier, `triage-comments` escalates complaints, legal, medical, political, accuracy of a published post, and price or delivery not in `FACTS.md`. Group posts: the owner's own instruction is the approval; none: ask, default "do not post".

## Steps

1. Chat: show the exact text, channel, account and time, wait for the yes, then run `can-act ... --approved` and `idem`. The owner's yes is the approval at any tier.
2. Routine: `node marketing/scripts/cli.mjs decide --kind <kind> --tier <tier> [--prompted] [--named]`; its `mode` wins: `self` do it and log a `choice`; `do` do it after `can-act` and `idem`; `draft_only` stop at the draft; `ask` or `always_ask` put the question in `NEXT.md` "Needs the owner" with a `Default:` and show it in the daily report; `refuse` log it and carry on.
3. Read before asking (`brand/FACTS.md`, memory, `learnings.md`). One message, one question per decision.
4. Raise a tier only when the owner says so in plain words. Lower it yourself, at once, on a CAPTCHA or warning, a lock, a failed fact-check, a removed post or an accuracy complaint, and tell the owner once.
5. A direct, specific order to post this exact text now overrides pacing limits for that one action: `can-act --urgent`, and log `cli.mjs decision --kind override --quote "<owner's words>"`. `account_locked` is never overridden.
6. Before any post run `lint-post`, then check by judgment: no forbidden topic, no unsourced claim, right voice.

## Rules

**Never**
- Raise a tier because it seems fine, or treat silence as approval in chat.
- Ask for a password, code or token, or ask the owner to decide what a script already decided.

## Output

The action taken or the single question asked, with its `Default:`.
