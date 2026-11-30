---
name: survey-literature
title: Survey the literature and check novelty
description: Survey a field or check an idea's novelty from papers searched, snowballed, verified, read in full and reviewed through one pipeline script, and hand back a SURVEY.md with located numbers, testable gaps and a brief the Experiment Designer can use.
triggers: survey, literature, papers, related papers, survey literature, literature review, find related papers, related work, survey a field, has this been done, is my idea novel, novelty check, check my references, verify citations, summarise this paper, map the field, state of the art, audit this survey, improve the survey, update the survey, re-check the survey
tags: research, survey, literature, novelty
license: Unspecified
author: QACI Duo
---

# Survey the literature and check novelty

A short chain of decisions, each backed by a file a script produced: **the bot decides, `_tools/survey_pipeline.py`
does everything mechanical.** Never hand-type what a subcommand already prints or writes; never re-type a helper —
extract it once (step 0). The result is for a researcher who needs to know where the field stands, whether their
idea is new, and what an experiment would have to beat.

## When to use

- Survey a field or write related work; "has anyone done X?"; check a reference list; summarise one paper.
- **Not for:** designing experiments (the separate `design-experiments` playbook), running them, or writing the paper.

## Inputs

Ask once, all together; state the assumption and continue if nobody answers.

| Input | Required | Default |
|---|---|---|
| Research question or topic | yes | — |
| The owner's idea, if any (2–5 sentences) | no | survey only, no novelty verdict |
| Scope: subfield, years, venues | no | last 5 years, all venues |
| Depth: "quick"/"brief"/"nhanh", or explicit "deep" | no | standard |
| Reference list to check | only for a reference check | — |

## Before you start: app access

Searching never needs an app — OpenAlex, arXiv, Semantic Scholar (automatic fallback) are free and are the main
sources. **Exa is optional, paid, metered** — never a blocker: with none connected, proceed on the free sources,
write "Exa not used" in `SURVEY.md`'s Method, and offer a **Connect Exa** card at the end of your reply, never
mid-run. Only the shell or network itself being unreachable actually stops a survey.

**Never assume Exa is missing.** Before `collect`, tool-search `composio` once: only if no `COMPOSIO_*` tool comes
back, or the Exa search itself answers "not connected", is Exa absent. When Exa **is** connected: tool-search `COMPOSIO_SEARCH_TOOLS`/`COMPOSIO_MULTI_EXECUTE_TOOL` once, call
`COMPOSIO_SEARCH_TOOLS`, then run `EXA_SEARCH` (`category: "research paper"`, `"github"` for code; `includeDomains`
for a non-arXiv venue) through `COMPOSIO_MULTI_EXECUTE_TOOL` — **≤5 queries/call, `numResults` ≤10, never inline
`text`/`highlights`** (that overflow is what triggers a remote-sandbox save). Standard: 2 always, up to 6 total
when a free backend is down or the pool is thin; quick: 1–3; deep: ≤12; full-page contents
(`EXA_GET_CONTENTS_ACTION`) ≤3 standard/0 quick/≤6 deep, one URL per call, only when there's no arXiv HTML and no
open-access text. Write every hit to `candidates_exa.jsonl` (`title`, `authors`, `year`/`arxiv`/`url`, `found_by`,
`source: "exa"`) — `collect` merges it automatically whenever that file exists. **Never** call
`COMPOSIO_REMOTE_BASH_TOOL`/`COMPOSIO_REMOTE_WORKBENCH`/`sync_response_to_workbench`; run an oversized batch
smaller instead. A real approval card for something the owner actually asked for is answered in one sentence.

## Procedure

0. **Bootstrap once, mechanically — never Write a helper by hand.** Run this exactly once per topic folder, from
   your working directory, passing the topic slug and every `SKILL.md` path from your *Imported skills list*:

   ```python
   python3 -c "
   import os, sys
   slug = sys.argv[1]
   outdir = f'research/{slug}/_tools'
   os.makedirs(outdir, exist_ok=True)
   n = 0
   for path in sys.argv[2:]:
       lines = open(path, encoding='utf8').read().split(chr(10))
       i = 0
       while i < len(lines):
           if lines[i].strip() == '```python' and i + 1 < len(lines) and lines[i + 1].startswith('# file: '):
               name = lines[i + 1][len('# file: '):].strip()
               j = i + 1
               body = []
               while j < len(lines) and lines[j].strip() != '```':
                   body.append(lines[j]); j += 1
               open(os.path.join(outdir, name), 'w', encoding='utf8').write(chr(10).join(body) + chr(10))
               n += 1
               i = j
           i += 1
   print(f'extracted {n} helper file(s) into {outdir}/')
   " <topic-slug> <every SKILL.md path from your Imported skills list>
   ```

   This writes `research/<slug>/_tools/survey_pipeline.py` byte-for-byte from the skill text — never read, retype
   or hand-copy a helper. Every command below is `python3 _tools/survey_pipeline.py <subcommand> ...` run from
   `research/<topic-slug>/`; safe to re-run, never hangs (hard deadlines), and logs its own phase start/end to
   `search_log.md` automatically. Each command's printed output is all you need to decide the next step: **never
   open, grep or import `survey_pipeline.py`**, and never re-derive its lists with your own scripts.
0a. **Write `contract.md`** — the definition of done, so "done" is judged against it later, not opinion:

    ```markdown
    # Contract: <topic>
    ## Sub-questions
    - <2–5, straight from the owner's request>
    ## Minimum evidence per sub-question
    - <sub-question>: at least 2 full-text cards and its own SURVEY.md section
    ## Depth and time budget
    Depth: standard | quick | deep — <why>
    ## Scope years
    year_min: <a bare 4-digit year and nothing else on the line, if the owner gave one>
    year_max: <likewise>
    ## Allowed exceptions (outside year range, foundational)
    - <title, only if named; usually empty>
    ## Hard thresholds (gates)
    refs_verified_pct: 100
    numbers_located_pct: 95
    hubs_uncovered_max: 0
    claims_not_supported_max: 0
    sub_question_min_cards: 2
    coverage_listed_pct: 90
    ```

    Show this in 5–8 lines with your intake questions. Default **standard**; "quick"/"brief"/"nhanh" ⇒ **quick**
    (8-card cap, 1 audit round, no snowball); **deep** only on explicit request. Budgets in minutes (`check` prints
    `OVER BUDGET` past 150%): search 12/18, reading 10/15, map 6/8, audit 10/12 (standard-quick vs. deep). Write
    `queries.txt`: 3–4 angles, 3–8 words each, no near-duplicates — standard ≤12 lines/quick ≤6/deep ≤16.

1. **Decision 1 — route and collect.** Pick the route below, then `python3 _tools/survey_pipeline.py collect
   queries.txt <depth>`: numbered candidate list (cap 120/60/120), each flagged `OUT-OF-SCOPE-YEAR` against
   `contract.md`, plus `BACKEND STATUS:` (OpenAlex → auto Semantic Scholar on quota, arXiv always, Exa merged in
   when `candidates_exa.jsonl` exists). **Run `collect` once.** One re-run is allowed, only when a whole
   sub-question has no candidates; a missing landmark paper is the snowball step's job, not a reason to re-collect.
   The year flag uses the earlier of the registry year and the arXiv posting year, so a 2023 preprint with a 2024
   venue is in scope for "up to 2023".

   | The owner wants… | Then run |
   |---|---|
   | Survey a field / related work | steps 2–6 in full, 15/8/25-paper cap |
   | "Has anyone done X?" | steps 2–4 narrower (4–6 snowball seeds, 4–5-paper read), then `check-novelty` |
   | Check a reference list | skip to `_tools/survey_pipeline.py prepare verify <file>` only |
   | Summarise one paper | `prepare verify` the one paper, then one `prepare fetch`, then read it yourself |
   | Audit / update an existing survey | **do not start over** — read the existing files, open `review-survey` directly (an update also re-runs `collect` for anything newer than `search_log.md`'s `last_searched` line and snowballs forward from the top VERIFIED rows first) |

2. **Decision 2 — screening.** Write one line per paper you keep to `screen_decisions.txt`: `<n> <score 1–5>
   <reason ≤8 words>` (shared keywords across domains don't count; an `OUT-OF-SCOPE-YEAR` paper needs a reason
   naming it foundational; `shortlist` then records it as a scope exception by itself — do not edit `contract.md`
   or re-collect for it, and keep such papers to a handful). A paper you omit is dropped, no reason needed. Then
   `python3 _tools/survey_pipeline.py shortlist screen_decisions.txt <depth>`.
   *Check:* 15–40 kept for a broad field, 8–20 narrow (half that in quick); fewer than 10 survived — **ask** before widening.
3. **Decision 3 — snowball and re-screen.** `python3 _tools/survey_pipeline.py prepare snowball <depth>` verifies
   the shortlist, snowballs backward+forward from the top seeds (OpenAlex → Semantic Scholar), and prints new
   candidates not already shortlisted (a hub, `n_seeds≥3`, is never dropped for being off-topic — screen it, don't
   skip it). Write `snowball_decisions.txt` the same way as step 2, then `python3 _tools/survey_pipeline.py
   shortlist snowball_decisions.txt --append <depth>`; the new rows are verified by `prepare reading` in step 4, not
   by you. Quick depth skips this decision entirely.
4. **Decision 4 — read.** Open the `read-paper` skill (read its SKILL.md). It runs `prepare reading <depth>`,
   launches one reader sub-agent per eligible paper (batches of 3, the one card template and bounded brief defined
   there — never redefine it here), writes any stub/ineligible paper's card itself, then runs `cards-check` (fixing
   every FAIL from `fulltext/`, never with another sub-agent) and `cards_digest.md`.
5. **Decision 5 — map the field.** Open the `map-field` skill (read its SKILL.md) on `cards_digest.md` to cluster
   approaches, pick numbers to beat into `benchmarks.jsonl`, and write `field_map.md`, `design_brief.md` and
   `outline.md` (the claim → card/location map `SURVEY.md` is drafted from — a claim with no card entry is dropped
   or moved to "To re-check"). If the owner has an idea, open `check-novelty` next; it appends its own claims to
   `outline.md`.
6. **Decision 6 — write `SURVEY.md`.** `python3 _tools/survey_pipeline.py refs <topic>` writes `refs_block.md` and,
   the first time, the `SURVEY.md` skeleton (every heading, Method counts line, References + "Also relevant, not
   read" built mechanically — never retype or re-derive them). **Edit the `<TODO…>` placeholders only**, from
   `outline.md` and the cards, by approach and sub-question, not source by source: reconcile contradictions, call
   out imbalance as a finding, separate assumed-but-untested claims from "nobody has tried Y". Layout: see Output.
7. **Decision 7 — audit.** Open `review-survey`. One full round by a fresh auditor sub-agent (bounded brief:
   `check` output + ≤8 highest-stakes claims + `contract.md`'s criteria, no network), fixes applied, then a short
   confirm pass by a **new** fresh sub-agent on only the edited claims/new sources (≤8 claims, ≤10 calls). A second
   full round only when a gate still fails, or round 1 had a blocking finding/≥2 major findings/changed a
   number-verdict-taxonomy — and elapsed < 40 min. Run `python3 _tools/survey_pipeline.py check` (no arguments
   for a survey) before the audit: each `FAIL` names its fix after `DO:` — apply exactly that, once. **When `check`
   prints `DELIVER NOW`, stop auditing and go to step 8 in the same reply**; otherwise never skip this step.
8. **Decision 8 — deliver.** Call `attach_file` with `SURVEY.md`'s path. If the last `GATES` line is not
   `failed=none`, your first sentence is `Delivered with N unmet criteria: <names>.` Then: the three-sentence
   summary, how many audit rounds ran, the first and last `SCORECARD`/`GATES` lines, the "To re-check" list, what
   was **not** audited, and the absolute path of `research/<topic-slug>/`. Never claim more than `review.md` shows.

**Stop and ask**: when the field is broad (show the query plan and scope) right after `collect`, and whenever
fewer than 10 papers survive a screening pass.

## Output

`SURVEY.md` keeps the skeleton `refs` wrote. Section order (all written by `refs`'s skeleton except the ones you
fill in): Scope and definitions · Method · Taxonomy · Approaches · Key papers, close-read · Evaluation practice ·
Trends · Where the evidence agrees, conflicts, or is missing · Open problems · Overlap with your idea (only with
an idea) · Handoff to experiment design · Limitations of this survey · References · To re-check · Files. Revising
an existing survey: add `Version <N> — <date> — audited <rounds> round(s)` as the very first line and a `###
Changes since the previous version` section after the three-sentence summary — never silently drop earlier content.

## Quality checklist

- [ ] `contract.md`/`queries.txt` predate `collect`; every sub-question has its own section and evidence.
- [ ] Every reference is VERIFIED in `verified.jsonl`; nothing typed from memory; every number has a card location; `cards-check` passed.
- [ ] The reading cap was respected; no stub/missing-fulltext paper was ever handed to a sub-agent.
- [ ] `field_map.md`, `benchmarks.jsonl`, `design_brief.md`, `outline.md` exist and match the Handoff section.
- [ ] References + "Also relevant, not read" came from `refs`, never hand-typed; `check`'s `GATES` all pass or are justified.
- [ ] Every snowball hub is carded or listed; `review.md` logs every round's auditor, `SCORECARD`/`GATES`, fixes applied.
- [ ] The reply states depth, audit rounds, first/last `SCORECARD`/`GATES`, leading with `Delivered with N unmet criteria:` when one still fails.

## Guardrails

**Never**
- Call a Composio remote-sandbox tool or set `sync_response_to_workbench` — split an oversized Exa batch instead.
- Cite a paper that is not VERIFIED, or type a title/author/number/DOI from memory.
- Conclude "no overlap"/"nobody has done this" from a thin search — say "insufficient search" instead.
- Drop a snowball hub silently, or deliver `SURVEY.md` before `review-survey` reaches its own stop condition.
- Hand a paper with no real full text (stub under 3,000 bytes) to a reader sub-agent — write that card yourself.
- Pick **deep** depth yourself, or keep expanding a phase past `check`'s `OVER BUDGET` line — log the cut and move on.
- Retype a helper by hand instead of step 0's bootstrap command, or hand-patch an extracted copy (fix the skill text instead).
- Hand your result to another Digital Worker, or claim more audit rounds or gates passed than `review.md` shows.

**Ask first**
- Widening the scope, or continuing past a screening pass where fewer than 10 papers survived.

## Example

"Has anyone trained a verifier on execution traces to rerank SWE-bench patches? Survey the area too." → bootstrap,
`contract.md`, `collect` (94→22 screened), `prepare snowball` (+9, 2 hubs), `prepare reading` (15 papers, 13
eligible, 5 reader batches), `cards-check` 15/15, `map-field` (4 approaches), `check-novelty` (*differentiate*),
`refs` skeleton filled in, `review-survey` (1 round, 1 major finding fixed, `GATES failed=none`). Delivered: 1
audit round, 15 full-text cards, "To re-check" empty.
