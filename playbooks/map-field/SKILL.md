---
name: map-field
title: Map a field and write the design brief
description: Turn paper cards into a field map (approaches, baselines, benchmarks, open problems, conflicts), a design handoff (benchmarks.jsonl, design_brief.md), and an outline.md of supported claims that the survey is written from.
triggers: map the field, state of the art, numbers to beat, research gaps
tags: research, literature, synthesis
license: Unspecified
author: QACI Duo
---

# Map the field

## Inputs
`cards/` (full-text cards first), `verified.jsonl` (VERIFIED only), `shortlist.jsonl`.

## Procedure

0. **15 or more cards: build a digest first, don't re-`Read` every card.** One command —
   `grep -h -E "^# |- Problem:|- Method \(core idea|- Headline results:|- Limitations stated by the authors:" cards/*.md > cards_digest.md` —
   pulls the title and the four fields that matter for clustering and gap-finding out of every card into one file.
   Work from `cards_digest.md` for steps 1, 3 and 4 below; open an individual card with `Read` only when a specific
   number's exact wording or location needs double-checking. Re-reading every full card one by one after you just
   ran `check_cards.py` on all of them is wasted, expensive context — this is exactly that redundant pass, skipped.
   Fewer than 15 cards: reading them directly is fine, skip this step.
1. **Cluster** the verified papers into 3–6 approaches by core idea, not keyword. Name each in plain words; give 2–5 representative papers (origin, strongest current result, notable variant).
   - *Check:* every representative paper is VERIFIED; papers without a card are marked "not read".
2. **Numbers to beat → `benchmarks.jsonl`.** One line per reported result found in a card:
   `{"benchmark", "dataset", "split", "metric", "method", "value", "setting", "paper", "location", "code"}`
   (`setting` = model size, temperature, label fraction, leads... whatever makes the number comparable; `location` = Table/Sec from the card).
   - *Check:* every line comes from a card; no number from memory or abstract-only cards unless marked `"location": "abstract"`.
3. **Standard protocol.** From the cards: which datasets and splits recur, the primary metric(s), the baselines most papers compare against, typical compute. Note where papers use incompatible protocols (different splits, metrics), because their numbers cannot be compared directly.
4. **Open problems** from stated limitations and failure cases, each with evidence (paper, location). **Conflicts**: two papers with incompatible results, and the likely reason (setup, data, metric).
5. **Write `field_map.md`** (approaches, protocol, open problems, conflicts) and **`design_brief.md`**. If
   `hubs.jsonl` exists (from `snowball-citations`), every hub that has no card goes under "Not yet read" by name —
   never dropped.

```markdown
# Design brief: <topic>
## Numbers to beat        (best 3–8 rows of benchmarks.jsonl as a table: benchmark | metric | method | value | setting | source)
## Standard protocol      datasets + official splits, primary metric, usual baselines, typical compute
## Testable gaps          2–4 gaps, each: what is missing, evidence (paper, location), the experiment that would close it, the benchmark it would show on
## Pitfalls seen in the literature   leakage, incomparable protocols, tuning on test, conflicting results
## Not yet read           papers that matter but have no full-text card, including any uncarded snowball hub
```

6. **Write `outline.md`.** For every section of the playbook's `SURVEY.md` Output layout (Scope and definitions,
   Method, Taxonomy, Approaches, Key papers close-read, Evaluation practice, Trends, Where the evidence agrees /
   conflicts / is missing, Open problems, Handoff), list the **2–6 claims that section will make**, each with the
   card key(s) and the exact location (Table/Fig./Sec./abstract) that supports it. A claim with no card support
   is dropped or written under "To re-check" instead of under a section. Leave "Overlap with your idea" blank
   here — `check-novelty` appends its own claims to `outline.md` when it runs. `survey-literature`'s write step
   drafts `SURVEY.md` from `outline.md` only, never straight from cards or memory:

```markdown
# Outline: <topic>
## <Section name, exactly as in the Output layout>
- <claim> — card: <key> (<location>)
- <claim> — card: <key> (<location>)
## To re-check
- <claim that had no card support, dropped from SURVEY.md>
```

## Guardrails
- Claims supported only by abstract-only cards are labelled "to re-check".
- A gap is a gap in the literature you read, not a claim that nobody did it.
- Every claim written into `outline.md` names the card(s) and location it rests on; an unsupported claim never
  reaches `SURVEY.md`.

**Next:** if the user has an idea or asked about novelty, open the `check-novelty` skill (read its SKILL.md) to
append its claims to `outline.md`; otherwise go back to the playbook and write `SURVEY.md` from `outline.md`,
then open the `review-survey` skill before delivery.
