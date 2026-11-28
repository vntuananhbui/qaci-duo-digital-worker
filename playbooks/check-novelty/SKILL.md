---
name: check-novelty
title: Check whether an idea has been done
description: Compare the user's idea with the closest verified prior work on problem, method, data and evaluation, and give a proceed, differentiate, already-done or insufficient-search verdict with the evidence.
triggers: has this been done, is my idea novel, novelty check, closest prior work
tags: research, novelty
license: Unspecified
author: QACI Duo
---

# Check novelty

## Inputs
The idea in 2–5 sentences (required); `verified.jsonl` and `cards/` if a survey already ran.

## Procedure

1. **Targeted search, free sources first.** Write 3–5 keyword queries describing the idea (mechanism + task) and
   run `_tools/survey_pipeline.py collect` — this does most of the work for free. Exa adds **at most 2 searches**
   on top (only if connected, never more, never a query already run): the idea's own paragraph, plus one variant.
   Then `shortlist` and `prepare verify` as usual.
2. **Pick the closest 4–5** VERIFIED papers and open `read-paper` on them as one batch; the comparison below uses
   only their cards.
3. **Compare** on four axes — problem, method, data, evaluation — as a table: same / partly / different, with the
   location in the paper.
4. **Verdict:**
   - *already done*: a paper matches on problem and method.
   - *differentiate*: overlap on 2–3 axes; state the smallest change that makes the idea distinct, and the
     benchmark/baseline number (from `benchmarks.jsonl` or a card) it would have to beat.
   - *proceed*: no paper overlaps on both problem and method **and** the search was adequate.
   - *insufficient search*: fewer than 10 relevant papers screened, or the closest papers could not be read in full.
5. If `design_brief.md` exists, add the differentiated idea as the first entry under its Testable gaps.
6. Write `novelty.md`: verdict, closest paper, the table, the queries used, what would change the verdict.
7. **Append to `outline.md`** the 2–6 claims the "Overlap with your idea" section will make (the verdict and each
   axis), each with the card key and location it rests on.

## Guardrails
- Never conclude "proceed" from a thin search.
- The verdict is a recommendation; the decision is the owner's.

**Next:** back to `survey-literature`'s step 6 — write `SURVEY.md` from `outline.md` only, then `review-survey`.
