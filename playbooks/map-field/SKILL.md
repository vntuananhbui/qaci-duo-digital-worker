---
name: map-field
title: Map a field and write the design brief
description: Turn paper cards into a field map (approaches, baselines, benchmarks, open problems, conflicts), a design handoff (benchmarks.jsonl, design_brief.md), and an outline.md of supported claims the survey is written from.
triggers: map the field, state of the art, numbers to beat, research gaps
tags: research, literature, synthesis
license: Unspecified
author: QACI Duo
---

# Map the field

## Inputs
`cards_digest.md` (written by `read-paper`'s `cards-check` step — title + Problem/Method/Headline results/
Limitations from every card; open an individual `cards/<key>.md` with `Read` only when a number's exact wording or
location needs double-checking), `verified.jsonl` (VERIFIED only), `shortlist.jsonl`, `hubs.jsonl` if it exists.

## Procedure

1. **Cluster** the carded papers into 3–6 approaches by core idea, not keyword. Name each in plain words; 2–5
   representative papers each (origin, strongest current result, notable variant). Every representative paper is
   VERIFIED and carded; a paper without a card is marked "not read".
2. **Numbers to beat → `benchmarks.jsonl`.** One line per reported result: `{"benchmark", "dataset", "split",
   "metric", "method", "value", "setting", "paper", "location", "code"}` — every line from a card, never from
   memory or an abstract-only card unless `"location": "abstract"`.
3. **Standard protocol.** Which datasets/splits/metrics/baselines recur, typical compute; note incompatible
   protocols (different splits, metrics) that make numbers non-comparable.
4. **Open problems** from stated limitations and failure cases, each with evidence (paper, location).
   **Conflicts**: two papers with incompatible results, and the likely reason (setup, data, metric).
5. **Write `field_map.md`** (approaches, protocol, open problems, conflicts) and **`design_brief.md`**:

   ```markdown
   # Design brief: <topic>
   ## Numbers to beat        (best 3-8 rows of benchmarks.jsonl: benchmark | metric | method | value | setting | source)
   ## Standard protocol      datasets + splits, primary metric, usual baselines, typical compute
   ## Testable gaps          2-4 gaps: what is missing, evidence (paper, location), the experiment that would close it
   ## Pitfalls seen in the literature   leakage, incomparable protocols, tuning on test, conflicting results
   ## Not yet read           papers that matter but have no full-text card, including any uncarded snowball hub
   ```

6. **Write `outline.md`.** For every `SURVEY.md` section (see `survey-literature`'s Output layout), list the 2–6
   claims that section will make, each with the card key(s) and exact location. A claim with no card support is
   dropped or written under "To re-check" instead. Leave "Overlap with your idea" blank — `check-novelty` appends
   to it. `survey-literature`'s write step drafts `SURVEY.md` from `outline.md` only, never straight from cards:

   ```markdown
   # Outline: <topic>
   ## <Section name, exactly as in the Output layout>
   - <claim> — card: <key> (<location>)
   ## To re-check
   - <claim that had no card support, dropped from SURVEY.md>
   ```

## Guardrails
- Claims supported only by abstract-only cards are labelled "to re-check".
- A gap is a gap in the literature you read, not a claim that nobody did it.
- Every claim in `outline.md` names the card(s) and location it rests on; an unsupported claim never reaches `SURVEY.md`.

**Next:** if the owner has an idea or asked about novelty, open `check-novelty` to append its claims to
`outline.md`; otherwise go back to `survey-literature`'s step 6 (`refs`, then write `SURVEY.md`).
