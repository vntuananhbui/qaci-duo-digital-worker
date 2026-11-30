---
name: snowball-citations
title: Snowball citations backward and forward
description: Follow each top verified paper's references and citing papers through OpenAlex (or Semantic Scholar when OpenAlex's quota is exhausted) via survey_pipeline.py, so a paper several seeds cite is read or listed, never silently dropped.
triggers: snowball citations, citation snowballing, backward and forward search, forward citation search, backward citation search, find hub papers, who cites this paper
tags: research, literature, snowball, citations
license: Unspecified
author: QACI Duo
compatibility: Python 3, network to OpenAlex/Semantic Scholar (both free, no key) via survey_pipeline.py
---

# Snowball citations

PRISMA-style systematic reviews need both a backward pass (what the key papers cite) and a forward pass (who cites
them) — a forward-only search misses older foundational work. Runs right after `verify-citations`.

## Inputs
`verified.jsonl` (VERIFIED / VERIFIED, VENUE MISMATCH rows with a `score`). Quick depth skips this skill entirely.

## Procedure

1. `python3 _tools/survey_pipeline.py prepare snowball <depth>` verifies `shortlist.jsonl`, picks seeds (top 6
   VERIFIED by score — standard; 8 deep; 4–6 narrow novelty check), follows each seed's references (backward) and
   citing papers (forward) via OpenAlex, falling back to Semantic Scholar per seed the moment OpenAlex's quota is
   exhausted, writes `snowball.jsonl` and `hubs.jsonl` (≥3 seeds point to it), and prints a compact list of
   candidates not already in `shortlist.jsonl` — a hub is never dropped for being off-topic, screen it to confirm.
   Both backends exhausted, or no candidates: this is logged in `search_log.md`, never treated as "no related work".
2. Write `snowball_decisions.txt` the same way as `find-papers`' screening (`<n> <score 1–5> <reason ≤8 words>`),
   then `python3 _tools/survey_pipeline.py shortlist snowball_decisions.txt --append <depth>` appends the kept
   rows to `shortlist.jsonl` and `prepare snowball`'s own next call (or `prepare reading`) verifies only the new
   rows — never the whole file again.

## Guardrails
- Never drop a hub (`n_seeds >= 3`) silently: it must end up carded or under "Also relevant, not read".
- Never invent a seed → candidate link; use only what the pipeline printed.
- Never append an unscreened candidate straight to `shortlist.jsonl`.

**Next:** `read-paper` on the top seeds plus anything newly verified from snowballing (survey: 6–8 by score;
novelty: closest 4–5).
