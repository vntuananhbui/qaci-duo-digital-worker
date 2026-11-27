---
name: survey-literature
title: Survey the literature and check novelty
description: Survey a field or check an idea's novelty from papers searched across two sources, snowballed backward and forward, verified, read in full and reviewed, and hand back a SURVEY.md with located numbers, testable gaps and a brief the Experiment Designer can use.
triggers: survey, literature, papers, related papers, survey literature, literature review, find related papers, related work, survey a field, has this been done, is my idea novel, novelty check, check my references, verify citations, summarise this paper, map the field, state of the art, audit this survey, improve the survey, update the survey, re-check the survey
tags: research, survey, literature, novelty
license: Unspecified
author: QACI Duo
---

# Survey the literature and check novelty

Runs a literature request as a short chain of skills that hand off through files, so every paper in `SURVEY.md` was found by a search across two sources, screened whether it surfaced directly or by snowballing, verified against a registry, and, where it matters, actually read — and the draft survey has passed a mechanical checker and a skeptical review before delivery. The result is for a researcher who needs to know where the field stands, whether their idea is new, and what an experiment would have to beat.

## When to use

- Survey a field or write related work; "has anyone done X?"; check a reference list; summarise one paper.
- **Not for:** designing the experiments themselves (the separate Experiment Designer worker, `design-experiments`), running them, or writing the paper.

## Inputs

Ask once, all questions together, before searching. When nobody can answer (one-shot run), state the assumption and continue.

| Input | Required | Default |
|---|---|---|
| Research question or topic | yes | — |
| The owner's idea, if any (2–5 sentences) | no | survey only, no novelty verdict |
| Scope: subfield, years, venues, languages | no | last 5 years, all venues |
| Depth: "quick"/"brief"/"nhanh" for a fast pass, otherwise standard | no | standard (see Pace) |
| Reference list to check | only for a reference check | — |

## Before you start: app access

**Searching never needs an app.** OpenAlex, arXiv and citation snowballing are the main sources and need no key or
app at all — a survey runs on these alone. **Exa is an optional, paid, metered supplement** (`find-papers`' own
caps and order) for what the free sources cannot do: semantic queries, non-arXiv security/systems venues, and
official code.
- **No Exa connection** (app tools absent, or present but Exa not connected): proceed anyway on OpenAlex + arXiv +
  snowballing — never end the turn for this. State "Exa not used" in `SURVEY.md`'s Method and Limitations, and
  tell the owner in one line what connecting Exa would add (semantic/venue/code coverage); offer a **Connect Exa**
  card as an optional suggestion **at the end** of your reply, not a blocking step. The only thing that actually
  stops a survey is the shell or network itself being unavailable (even OpenAlex/arXiv unreachable) — say so
  plainly and stop only then.
- When Exa is connected: load the tools once (tool search for `COMPOSIO_SEARCH_TOOLS` and `COMPOSIO_MULTI_EXECUTE_TOOL`), call `COMPOSIO_SEARCH_TOOLS` once, then run `EXA_SEARCH`/`EXA_GET_CONTENTS_ACTION` through `COMPOSIO_MULTI_EXECUTE_TOOL` within `find-papers`' caps. Never guess a tool name or its parameters.
- **Everything else runs locally, on your own tools, always.** Every helper script (`openalex_search.py`, `arxiv_search.py`, `verify.py`, `snowball.py`, `paper_text.py`, `check_survey.py`, …) and every file read or write happens with your own Bash/Read/Write tools, never a Composio tool. Never call `COMPOSIO_REMOTE_BASH_TOOL`, `COMPOSIO_REMOTE_WORKBENCH`, or any other Composio remote sandbox/file tool, and never add `sync_response_to_workbench` (or any option that asks Composio to save a result to a remote sandbox file) to a `COMPOSIO_MULTI_EXECUTE_TOOL` call — a result saved there can only be read back through those same remote tools, and QACI Duo treats that as sending something on your behalf: it raises an **Allow/Deny** approval card, and a one-shot run with nobody to answer it stalls with no survey delivered. If a batch's response says anywhere that it was saved, synced or stored outside this reply, do not open it with a remote tool: re-run the same queries as two or more smaller `COMPOSIO_MULTI_EXECUTE_TOOL` calls instead (see Pace) so each comes back inline.
- **A legitimate approval card is different:** if one appears for something you actually need (not a search or a helper script — for example the owner asked you to send or publish something), tell the owner in one sentence what is being approved and why, then continue once they answer. Never do anything that triggers a card for convenience, such as moving a result to a remote file instead of batching it smaller.

| Need | Tool |
|---|---|
| Find papers (free, primary) | `openalex_search.py`, `arxiv_search.py` — see `find-papers` |
| A semantic query, or a non-arXiv security/systems venue, or official code — Exa only, within its cap | `EXA_SEARCH`, `category: "research paper"` (`"github"` for code); venues via `includeDomains: ["usenix.org", "ndss-symposium.org", "dl.acm.org", "ieeexplore.ieee.org"]` |
| Full text of a non-arXiv paper | an open-access location from OpenAlex first (see `read-paper`), `EXA_GET_CONTENTS_ACTION` only if that fails, within its cap |
| What a repository really does (recipe, data, hyperparameters, compute), optional | `DEEPWIKI_MCP_ASK_WIKI_QUESTION` with the repo `owner/name` |
| Facts about a CVE (affected versions, CWE, known exploited), optional | `CVE_NOW_MCP_GET_VULNERABILITY` |

If a tool is missing or fails, say so in the search log and use the next source; never fill the gap from memory.

## Procedure

At every step, **open that skill first: read its SKILL.md (the exact path is in your Imported skills list)** and follow it exactly, including its *Check* and *Next* lines. The tested helper scripts (`verify.py`, `paper_text.py`, `snowball.py`, `check_survey.py`, …) exist only inside the skills: save them as written. Writing your own verifier or fetcher, or answering from search snippets, skips the checks and is the main cause of wrong citations and unlocated numbers.

| Skill | Job |
|---|---|
| `find-papers` | query plan → OpenAlex + arXiv, Exa only for gaps → dedup → screen → `shortlist.jsonl`, `search_log.md` |
| `verify-citations` | resolve every paper against arXiv / CrossRef → `verified.jsonl` |
| `snowball-citations` | backward + forward citation search on the top seeds via OpenAlex → more `verified.jsonl` rows, `hubs.jsonl` |
| `read-paper` | fetch full texts, close-read a batch of papers into `cards/<key>.md` (in parallel, one sub-agent per paper, when available — mechanically checked by `check_cards.py`) |
| `map-field` | approaches, numbers to beat, protocol, gaps → `field_map.md`, `benchmarks.jsonl`, `design_brief.md`, `outline.md` |
| `check-novelty` | idea vs closest work → `novelty.md`, appends to `outline.md` |
| `review-survey` | bounded audit-and-improve loop (checker + independent skeptical/claim audit, 1–3 rounds) → fixes applied, `review.md`, `audit_claims.md` |

All working files live in `research/<topic-slug>/` (slug = 2–4 words from the topic) in the shared bot folder. Reuse files that already exist there.

0. **Read the shared lessons file.** `research/_lessons.md`, one level above the topic folders, holds at most 30 dated one-line lessons this worker wrote about its own process after earlier audits. If it exists, read it now and apply anything relevant; it never overrides this skill's rules or the owner's own instructions.
0a. **Write `contract.md` before searching** — the definition of done for *this* request, so "done" is later judged
    against it, not the author's own opinion:

    ```markdown
    # Contract: <topic>
    ## Sub-questions
    - <2-5 sub-questions derived straight from the owner's request>
    ## Minimum evidence per sub-question
    - <sub-question>: at least N full-text cards and its own SURVEY.md section (or an explicit "no shared
      benchmark" finding when that is the honest answer)
    ## Out of scope
    <one line>
    ## Depth and time budget
    Depth: standard | quick | deep — <why>
    ## Scope years
    year_min: <from the owner's scope, if a year range was given, else omit>
    year_max: <likewise>
    ## Allowed exceptions (outside year range, foundational or otherwise explicit)
    - <title, only if the owner's scope names one; usually empty>
    ## Hard thresholds (gates)
    refs_verified_pct: 100
    numbers_located_pct: 95
    hubs_uncovered_max: 0
    claims_not_supported_max: 0
    sub_question_min_cards: 2
    coverage_listed_pct: 90
    ```

    In an interactive chat, show this as 5–8 lines alongside your intake questions (no extra round-trip). In a
    one-shot run, state it in your opening message and proceed. `review-survey`'s auditor audits against this file
    as well as its own checklist; only change the gate defaults above when the owner's request genuinely calls for
    a different bar, and say so.
1. **Pick the route.**

   | The owner wants… | Run, in order |
   |---|---|
   | Survey a field / related work | find-papers → verify-citations → snowball-citations → read-paper (top 6–8 **required**, up to 15–20 when the sub-agent tool lets you parallel-read and the shortlist has them — see Read gate) → map-field (**required**) → review-survey |
   | "Has anyone done X?" | find-papers (narrow) → verify-citations → snowball-citations (narrower: top 4–6 seeds) → read-paper (closest 4–5, **required**) → map-field (so the design brief exists) → check-novelty → review-survey |
   | Survey **and** novelty | the survey route including snowball-citations and map-field (**required**), then check-novelty reusing the cards, then review-survey |
   | Check my reference list | verify-citations only, with `claimed_venue`/`claimed_year`; answer per entry: exists?, authors/year/venue correct?, suggested fix |
   | Summarise this paper | verify-citations (for the peer-reviewed venue) → read-paper on the full text → a full summary: what it measures and how, data/benchmark construction with counts, every main table's headline numbers (Table N), the analyses and ablations, stated limitations, and what a reader should be careful about |
   | Audit / improve / update / re-check an existing survey | **Do not start over.** Read the existing `research/<topic-slug>/survey/SURVEY.md`, `review.md`, `audit_claims.md` and `search_log.md` first (ask for the slug or the folder path if it is not given). Then run `review-survey`'s audit loop directly on what is there. For an **update** specifically: before auditing, read `last_searched` from `search_log.md`, run find-papers for papers newer than that date only, and snowball forward from the existing top VERIFIED papers (`snowball-citations`) — then audit. Revise `SURVEY.md` **in place**: add a version line as its very first line, `Version <N> — <date> — audited <rounds> round(s)`, and a `### Changes since the previous version` section right after the three-sentence summary. Never silently drop earlier content — list every claim moved or removed there, with why. |

2. **Stop and ask** after find-papers when the field is broad (show the query plan and scope), and when fewer than 10 relevant papers survive screening (say so and propose widening).
3. **Read gate.** Run `grep -l "depth: full-text" research/<topic-slug>/cards/*.md | wc -l` (and, if `read-paper`'s parallel path ran, `python3 check_cards.py research/<topic-slug>` — only its PASSing cards count, `partial` does not). `read-paper` enforces its own hard cap (15/8/25, or 8 with no sub-agent tool — never more); this gate is the **minimum**: 12 standard/deep, 8 quick, 6 novelty with the sub-agent tool, else 6/4/4. Short of it: run read-paper again now, unless the reading phase already overran (see Pace) — then stop and list the rest under "Not yet read".
   *Check:* this is the most common way an answer goes wrong — numbers quoted from abstracts or memory.
4. **Final gate.** Run `ls research/<topic-slug>/`. For a survey or "has this been done" request, `contract.md`, `cards/`, `benchmarks.jsonl`, `design_brief.md` and `outline.md` must exist (`novelty.md` too when the owner has an idea, `hubs.jsonl` when snowball-citations found any candidate at all). If one is missing, run the skill that writes it now — the Experiment Designer starts from these files.
5. **Write `research/<topic-slug>/survey/SURVEY.md`** in the Output layout below, **from `outline.md` only** — every claim in `SURVEY.md` must trace to a line `map-field` or `check-novelty` wrote in `outline.md`, with its card and location; a claim with no entry in `outline.md` is dropped or moved to "To re-check" instead of written. Organise by approach and sub-question, not source by source. Beyond the tables:
   - **Reconcile contradictions** explicitly: when two papers disagree, say what differs (data, scale, protocol) that could explain it, or say plainly it is unresolved.
   - **Call out imbalance** as a finding: a sub-question with many papers next to one with none is often where the real gap is.
   - **Flag assumed-but-untested claims** (cited constantly, never tested directly) separately from "nobody has tried Y".
6. **Audit and improve before delivery.** Open the `review-survey` skill (read its SKILL.md) on the draft `SURVEY.md`. It audits against `contract.md` and `check_survey.py`'s `GATES` as well as its checklist (own round cap by depth — see Pace), each round independent when the sub-agent tool is available, and applies every blocking finding and failing gate it can; never skip this step or stop it early — let it reach its own stop condition.
7. **Deliver.** Call `attach_file` with `SURVEY.md`'s path. If `review.md`'s last `GATES` line is not `failed=none`, your very first sentence is `Delivered with N unmet criteria: <names>.` Then reply with the three-sentence summary, the numbers to beat, **how many audit rounds ran, the first and last `SCORECARD`/`GATES` lines from `review.md`**, and the "To re-check" list, and the absolute path of `research/<topic-slug>/` (where `review.md`, `audit_claims.md` and `contract.md` also live) for the Experiment Designer. Never claim the survey is more complete than that.

**Pace — budget: pick a depth and say so.** A real survey through this worker has cost as much as **$26** and run
past **110 minutes** on one pass — both scale mainly with how many papers get read and how many audit rounds run.
Default depth is **standard**. "Quick"/"brief"/"nhanh" (or a request for a fast pass) means **quick** depth
(at most 8 full-text cards, 1 audit round, skip the forward snowball pass). **Deep** is slower and costlier and
the owner must explicitly ask for it — never pick it yourself. State the chosen depth once in your opening message
and again in `SURVEY.md`'s Method.

**Track the time budget mechanically, not with free-form notes.** `phase.py <name> start` / `phase.py <name> end
<budget>` (saved once from `find-papers`; reused everywhere) appends to `search_log.md` and prints elapsed vs.
budget, with an explicit **OVER BUDGET** instruction past 150% — when you see it, stop expanding that phase, record
what you cut under `SURVEY.md`'s "Limitations of this survey" and "Not yet read," and move on: a finished, honest
survey beats an unfinished thorough one.

| Phase | Standard / quick | Deep | Notes |
|---|---|---|---|
| Search + verify + snowball | 12 min | 18 min | quick skips the forward snowball pass; `find-papers`' own caps: ≤12 queries total std/≤6 quick (mostly OpenAlex+arXiv, free), Exa only ≤6 searches std/≤3 quick/≤12 deep, candidates ≤120 std/≤60 quick, shortlist ≤40 std/≤20 quick, snowball seeds 6 std/8 deep |
| Reading (`read-paper`) | 10 min | 15 min | hard cap 15 papers std/8 quick/25 deep (8 flat with no sub-agent tool) — never more, whatever time remains; log this phase with `phase.py` too |
| Map + outline | 6 min | 8 min | 15+ cards: build `cards_digest.md` first (see `map-field`), don't re-`Read` every card |
| Write `SURVEY.md` | 7 min | 9 min | |
| Audit (`review-survey`) | 10 min: 1 round, +1 more only if a `GATES` name still fails and total elapsed < 40 min (quick: always exactly 1) | 12 min, up to 3 rounds | |

Keep every Exa batch small enough to come back inline: **at most 5 queries per `COMPOSIO_MULTI_EXECUTE_TOOL` call,
`numResults` at most 10, never page text in a search batch** (`EXA_GET_CONTENTS_ACTION` is for that, one URL per
call, within its own cap) — an oversized batch overflows into a remote sandbox file (see "Before you start"). One
helper run for all verifications, one for all full texts. Never `sleep` to wait out a rate limit; mark the item
and move on. Run every helper and every sub-agent in the foreground: never end your turn while one is still
running.

## Output

`SURVEY.md`:

```markdown
<Only when revising an existing survey: `Version <N> — <date> — audited <rounds> round(s)` as the very first line.>

## <topic>
<Three sentences: main approaches, best current results, biggest gap or the novelty verdict.>

<Only when revising an existing survey: ### Changes since the previous version — every claim moved or removed, with why; nothing dropped silently.>

### Scope and definitions
<What is in scope and out of scope; key terms defined; the years covered.>

### Method
<Depth and why. Which backends actually returned results — the `BACKEND STATUS:` line from `search_log.md`
(openalex/arxiv/semanticscholar/exa, each ok/quota/error/not_connected/not_used, with hits) — not just which were
tried; "Exa not used" and what connecting it would add, if so. Inclusion/exclusion rules; snowballing (seeds,
backward/forward, hubs found); counts: found N → deduplicated N → screened N → verified N; snowball: seen N →
kept N → verified N; read N (capped list, by the parallel sub-agent path or single-context).>

### Taxonomy
<One or two sentences: the organising principle behind the Approaches table below.>

### Approaches
| Approach | Core idea | Representative papers | Strength | Known limitation |

### Key papers, close-read
- **<resolved title>** (<venue year>, <link>) — problem, method, headline result (Table X), stated limitation (Sec. Y).   ← one entry per card

### Evaluation practice
<Datasets, metrics, the usual protocol and baselines, typical compute, and where the evaluation practice is weak.>

### Trends
<What changed over the years covered, each claim with dated evidence (paper, year, location).>

### Where the evidence agrees, conflicts, or is missing   (contradictions reconciled, imbalance, assumed-but-untested claims)
### Open problems   (each with evidence: paper, location)
### Overlap with your idea   (verdict, closest paper, same / different on problem, method, data, evaluation)
### Handoff to experiment design
Numbers to beat (benchmark, metric, method, value, source with location), the standard protocol, and 2–4 testable gaps, each with the experiment that would close it. Same content as `design_brief.md`; the files are in `<absolute path of research/<topic-slug>/>`.

### Limitations of this survey
<What was not searched or not read in full; abstract-only evidence used anywhere; databases not covered.>

### References
<Paste `map-field`'s `refs_block.py` output verbatim — both blocks, never hand-typed: every VERIFIED screened-in
paper that was read, numbered, then "Also relevant, not read" for every one that was not, each with its own
`keep_reason`.>

### To re-check
### Files
```

## Quality checklist

- [ ] `contract.md` exists and was written before searching; every sub-question in it has its own SURVEY.md section and the minimum evidence it asked for (or an honest "no shared benchmark" finding).
- [ ] Every paper in `SURVEY.md`'s References is VERIFIED in `verified.jsonl`, with the resolved title, authors, year and venue.
- [ ] Every number carries its location — (Table N), (Fig. N), (Sec. N) or (abstract) — and comes from a card.
- [ ] The read gate passed: at least 12 checker-passing full-text cards for a standard/deep survey (6 for a quick one), 4 for a novelty check (6 when the sub-agent tool was available); no paper with no local full text, or only a stub one, was ever handed to a sub-agent.
- [ ] `design_brief.md`, `benchmarks.jsonl` and `outline.md` exist, and the Handoff section matches them.
- [ ] References + "Also relevant, not read" came from `refs_block.py` and cover every screened-in VERIFIED paper (`coverage_listed_pct` gate); no cited paper falls outside `contract.md`'s year range without being an allowed exception (`scope_years` gate).
- [ ] Citation snowballing ran (or was skipped with a reason logged); every hub (≥3 seeds) is carded or under "Also relevant, not read" — `review-survey`'s checker shows no FAIL for this.
- [ ] `review.md` exists with an audit-log table (every round, its `SCORECARD`/`GATES`, auditor `sub-agent`/`self`) and every blocking finding or failing gate was applied to `SURVEY.md`; `audit_claims.md` exists with the claim-level audit.
- [ ] Method states depth and `BACKEND STATUS:`; `exa_searches`/`exa_contents` logged; `GATES` `sources_used` passes (or "thin search" stated), no unexplained `exa_searches=0`; SUSPICIOUS papers under "To re-check".
- [ ] The chat reply and `SURVEY.md`/`review.md` state how many audit rounds ran and the first and last `SCORECARD`/`GATES` lines, leading with `Delivered with N unmet criteria:` when one still fails; nothing is claimed as more complete than that.
- [ ] Every phase's start time was logged to `search_log.md`; any phase cut short by the time budget is listed under "Limitations of this survey" and "Not yet read", not silently dropped.

## Guardrails

**Never**
- Call `COMPOSIO_REMOTE_BASH_TOOL`, `COMPOSIO_REMOTE_WORKBENCH`, or any other Composio remote sandbox/file tool, or set `sync_response_to_workbench`; run every helper and every file operation with your own local tools, and split an oversized batch into smaller ones instead.
- Cite a paper that is not VERIFIED in `verified.jsonl`; NOT FOUND papers are dropped and listed.
- Type a title, author, number or DOI from memory; it must come from a file produced in this run.
- Conclude "no overlap" from a thin search: the verdict is then "insufficient search".
- Drop a citation-snowball hub silently: card it or list it under "Also relevant, not read".
- Deliver `SURVEY.md` before `review-survey`'s audit loop has reached its own stop condition and its blocking/major fixes are applied.
- Hand the result to another Digital Worker yourself, or make the research decision for the owner. (`review-survey`/`read-paper` launching their own sub-agents is not this — a fresh context of the same worker, never talking to the owner; you still verify and apply what it produces.)
- Claim a survey audited more rounds, or a better `SCORECARD`/`GATES` line, than `review.md` actually shows; claim a sub-agent ran the audit when it did not (record `auditor: self` honestly instead).
- Hand a paper with no local full text, or only a short stub one, to a reader sub-agent — write that card yourself.
- Pick **deep** depth yourself; it is costlier and slower, so only the owner's own explicit ask selects it.
- Keep expanding a phase past 150% of its time budget without saying so; cut it, log it, move on.
- Ask for passwords or tokens in chat, or accept identifiable patient data.

**Ask first**
- Widening the scope beyond what the owner gave, when fewer than 10 relevant papers survive.

## Example

**Request:** "Has anyone trained a verifier on execution traces to rerank SWE-bench patches? Survey the area too."

**Response outline:** `contract.md` first (sub-questions, year range, standard depth). `SURVEY.md` attached: three
sentences (four agent families; best resolve rate with its table; verdict *differentiate*). Scope; Method (OpenAlex
+ arXiv, 2 Exa queries for venue coverage, snowballing; "Exa not used beyond that" if it was ever disconnected; 15
papers via the parallel path, `check_cards.py` 15/15); Taxonomy; Approaches; 15 close-read papers; Evaluation
practice; Trends; conflicts; open problems; overlap table; handoff with 3 testable gaps; Limitations; References
+ "Also relevant, not read" from `refs_block.py`; search trail 112 → 74 → 41 → 38 → 8; snowball 51 → 9 → 3;
`exa_searches: 2/6`; "To re-check" with one SUSPICIOUS entry; `review.md`'s audit log (2 rounds, first `SCORECARD
checks_passed=5/6 GATES failed=numbers_located_pct` → last `…=6/6 GATES failed=none`) and `audit_claims.md`.
