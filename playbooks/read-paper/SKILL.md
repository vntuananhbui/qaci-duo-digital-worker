---
name: read-paper
title: Close-read papers into evidence cards
description: Fetch full texts via survey_pipeline.py, close-read into cards whose every number carries its table or section, in parallel (one sub-agent per paper) when eligible, mechanically checked before trusting any of them.
triggers: read this paper, summarise this paper, extract results table, paper card
tags: research, literature, reading
license: Unspecified
author: QACI Duo
compatibility: Python 3 (via survey_pipeline.py); sub-agent tool optional, single-context fallback always works
---

# Read papers

**The one place the card template and the reader sub-agent's brief are defined** — every other skill (`survey-literature`,
`design-experiments`) points here instead of redefining either. Standard depth reads at most 15 papers in full
(quick 8, deep 25; 8 flat with no sub-agent tool) — a hard cap, not a target: every other screened-in paper goes to
"Also relevant, not read" (via `refs`), not read. The sub-agent tool is always synchronous and never cancellable —
nothing here prevents a slow call, it bounds what one call can cost (≤12 tool calls, 2 files only).

## Inputs
`_tools/survey_pipeline.py prepare reading <depth>`'s own printed list (byte size + `sub-agent-eligible`) — run
that first, from `survey-literature`'s step 4, before anything below. For `design-experiments`: `prepare fetch
<arxiv-id|doi>` directly, then the single-context path only (4 or fewer papers never need a sub-agent).

## Procedure

1. **Not eligible** (no fetched file, or under 3,000 bytes): write that card **yourself**, right now, from whatever
   `prepare reading`'s row gives you (the abstract if there is one, else "not reported" throughout), `depth:
   abstract-only`. Never hand a reader sub-agent a paper with nothing substantial to read.
2. **Eligible, more than 4 papers, sub-agent tool available** (check your tool list for `Agent`/`Task` —
   `subagent_type: "general-purpose"`; either name, or just attempting the call, is fine): launch readers in
   batches of 3 (one sub-agent per paper) until the eligible list is exhausted, in the same turn so they run
   concurrently; wait for all 3 before the next batch. Give each **exactly** this brief, filling only the `{…}`s —
   never share one file between two sub-agents in the same batch:

   ```
   Ignore every skill, playbook and Task/Agent catalog entry except these instructions. You share this working
   directory but may use only Read, Grep and Write, only on the two files named below — no network tool of any
   kind, no retries, no sleeping. Hard budget ~12 tool calls total; past it, write the card with what you have,
   depth: partial, and return anyway.

   Full text (already fetched): {absolute_path_to_fulltext_file}
   Write your card to exactly: {absolute_path_to_card_file}

   1. `grep -n -E "^## |\[CAPTION\]" {absolute_path_to_fulltext_file}` for the section/caption map.
   2. Read only the abstract, the main results table(s), and the limitations/conclusion section — at most 6 Read
      calls with offset/limit on lines the grep map gave you. Do not read the whole file.
   3. Write the card in exactly this template, every number copied verbatim with its (Table N)/(Fig. N)/(Sec. N)/
      (abstract) location on the same line — never round, never paraphrase, never invent; write "not reported"
      for a field you did not find:

   # <resolved title> (<venue> <year>)  <url>
   depth: full-text | abstract-only | partial        source read: {relative_path_to_fulltext_file}
   - Problem:
   - Method (core idea in 2 sentences):
   - Data and split:
   - Metrics and baselines:
   - Headline results: <number, setting> (Table N) ; <number> (Sec. N)
   - Code / data release: <url> | "not reported"
   - Compute reported: <GPUs, hours> (Sec. N) | "not reported"
   - Limitations stated by the authors: <...> (Sec. N) | "none stated"
   - Relevance to the user's topic or idea:

   4. Return only one line, nothing else: `{key}, depth=<full-text|abstract-only|partial>, numbers=<N>, card={absolute_path_to_card_file}`
   ```

   After a batch returns, `ls cards/` (or test each expected path) — **a missing card is not relaunched**: read
   that one paper yourself, single-context (step 4 below), at most 3 such replacements across the whole phase, or
   list it under "Not yet read" past that budget. A sub-agent's hand-back line is never evidence by itself —
   `cards-check` (step 5) is what verifies it.
3. **Eligible, 4 or fewer papers, or no sub-agent tool** (cap 8 regardless of depth without one): single-context
   path below for every eligible paper.
4. **Single-context path.** `grep -n -E "^## |\[CAPTION\]" fulltext/<id>.txt` for the map, then `Read` with
   offset/limit on the abstract, main results table(s) and limitations/conclusion only — never the whole file.
   Write `cards/<key>.md` **immediately after reading that paper**, in the exact template from step 2 above
   (cards written at the end get lost when context fills up).
5. **Verify mechanically before trusting a single card.** `python3 _tools/survey_pipeline.py cards-check` checks
   every number against its `fulltext/` source and every (Table N)/(Fig. N)/(Sec. N) location against a real
   caption or heading, and writes `cards_digest.md`. Fix every FAIL **yourself**, from `fulltext/`, never with
   another sub-agent; if you cannot resolve it quickly, downgrade to `depth: abstract-only` and note it under "To
   re-check" rather than deleting it. A number it could not verify never reaches `benchmarks.jsonl` either.

## Guardrails
- Never hand a reader sub-agent a paper with no real full text, or only a stub one (under 3,000 bytes) — write that card yourself.
- Never give a reader sub-agent any tool beyond Read/Grep/Write on its own two named files, or more than its ~12-call budget.
- Never relaunch a sub-agent whose card did not appear — read it yourself (capped at 3 replacements) or list it under "Not yet read".
- Never read past the depth's cap "because there is time left" — the rest goes to "Also relevant, not read".
- Never fill a card field you did not read; write "not reported". A number with no location never enters a card.
- Never trust a sub-agent's hand-back line as proof of correctness — `cards-check` is what verifies it, every time.

**Next:** check the read gate in `survey-literature`, then open `map-field`, then `check-novelty` if the owner has
an idea. `design-experiments`: read the fetched text yourself now, single-context, and go back to its own step.
