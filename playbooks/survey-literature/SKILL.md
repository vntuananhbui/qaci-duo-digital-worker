---
name: survey-literature
title: Survey the literature and check novelty
description: Survey a field or check an idea's novelty from papers searched across two sources, snowballed backward and forward, verified, read in full and reviewed, and hand back a SURVEY.md with located numbers, testable gaps and a brief the Experiment Designer can use.
triggers: survey, literature, papers, related papers, survey literature, literature review, find related papers, related work, survey a field, has this been done, is my idea novel, novelty check, check my references, verify citations, summarise this paper, map the field, state of the art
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
| Reference list to check | only for a reference check | — |

## Before you start: app access

Searching needs the **Exa** app connected and enabled for you (a bot installed from a package starts with app access off).
- No app tools at all in your turn: tell the owner in one sentence that app access needs to be turned on (Settings of this bot → Apps) and Exa connected, then end the turn.
- App tools present but Exa not connected: send a **Connect Exa** card, one sentence on why, then end the turn.
- Load the tools once: tool search for `COMPOSIO_SEARCH_TOOLS` and `COMPOSIO_MULTI_EXECUTE_TOOL`, call `COMPOSIO_SEARCH_TOOLS` once for the toolkits below, then execute their tools through `COMPOSIO_MULTI_EXECUTE_TOOL`, batching calls. Never guess a tool name or its parameters.

| Need | Tool |
|---|---|
| Find papers | `EXA_SEARCH` with `category: "research paper"`; for security and systems topics add queries with `includeDomains: ["usenix.org", "ndss-symposium.org", "dl.acm.org", "ieeexplore.ieee.org"]` (top security venues are often not on arXiv) |
| Official code of a method | `EXA_SEARCH` with `category: "github"` and the method name |
| Full text of a non-arXiv paper | `EXA_GET_CONTENTS_ACTION`, one URL per call |
| What a repository really does (recipe, data, hyperparameters, compute), optional | `DEEPWIKI_MCP_ASK_WIKI_QUESTION` with the repo `owner/name` |
| Facts about a CVE (affected versions, CWE, known exploited), optional | `CVE_NOW_MCP_GET_VULNERABILITY` |

OpenAlex (the second search source, and citation snowballing) needs no key or app — the Composio tools above are not involved in those two steps.

If a tool is missing or fails, say so in the search log and use the next source; never fill the gap from memory.

## Procedure

At every step, **open that skill first: read its SKILL.md (the exact path is in your Imported skills list)** and follow it exactly, including its *Check* and *Next* lines. The tested helper scripts (`verify.py`, `paper_text.py`, `snowball.py`, `check_survey.py`, …) exist only inside the skills: save them as written. Writing your own verifier or fetcher, or answering from search snippets, skips the checks and is the main cause of wrong citations and unlocated numbers.

| Skill | Job |
|---|---|
| `find-papers` | query plan → search Exa and OpenAlex → dedup → screen → `shortlist.jsonl`, `search_log.md` |
| `verify-citations` | resolve every paper against arXiv / CrossRef → `verified.jsonl` |
| `snowball-citations` | backward + forward citation search on the top seeds via OpenAlex → more `verified.jsonl` rows, `hubs.jsonl` |
| `read-paper` | fetch full texts, close-read a batch of papers into `cards/<key>.md` |
| `map-field` | approaches, numbers to beat, protocol, gaps → `field_map.md`, `benchmarks.jsonl`, `design_brief.md`, `outline.md` |
| `check-novelty` | idea vs closest work → `novelty.md`, appends to `outline.md` |
| `review-survey` | mechanical checker + skeptical-reviewer pass on the draft → fixes applied, `review.md` |

All working files live in `research/<topic-slug>/` (slug = 2–4 words from the topic) in the shared bot folder. Reuse files that already exist there.

1. **Pick the route.**

   | The owner wants… | Run, in order |
   |---|---|
   | Survey a field / related work | find-papers → verify-citations → snowball-citations → read-paper (top 6–8, **required**) → map-field (**required**) → review-survey |
   | "Has anyone done X?" | find-papers (narrow) → verify-citations → snowball-citations (narrower: top 4–6 seeds) → read-paper (closest 4–5, **required**) → map-field (so the design brief exists) → check-novelty → review-survey |
   | Survey **and** novelty | the survey route including snowball-citations and map-field (**required**), then check-novelty reusing the cards, then review-survey |
   | Check my reference list | verify-citations only, with `claimed_venue`/`claimed_year`; answer per entry: exists?, authors/year/venue correct?, suggested fix |
   | Summarise this paper | verify-citations (for the peer-reviewed venue) → read-paper on the full text → a full summary: what it measures and how, data/benchmark construction with counts, every main table's headline numbers (Table N), the analyses and ablations, stated limitations, and what a reader should be careful about |

2. **Stop and ask** after find-papers when the field is broad (show the query plan and scope), and when fewer than 10 relevant papers survive screening (say so and propose widening).
3. **Read gate.** Run `grep -l "depth: full-text" research/<topic-slug>/cards/*.md | wc -l`. A survey needs at least 6 full-text cards and a novelty check at least 4; if there are fewer, run read-paper on the next papers now.
   *Check:* this is the most common way an answer goes wrong — numbers quoted from abstracts or memory.
4. **Final gate.** Run `ls research/<topic-slug>/`. For a survey or "has this been done" request, `cards/`, `benchmarks.jsonl`, `design_brief.md` and `outline.md` must exist (`novelty.md` too when the owner has an idea, `hubs.jsonl` when snowball-citations found any candidate at all). If one is missing, run the skill that writes it now — the Experiment Designer starts from these files.
5. **Write `research/<topic-slug>/survey/SURVEY.md`** in the Output layout below, **from `outline.md` only** — every claim in `SURVEY.md` must trace to a line `map-field` or `check-novelty` wrote in `outline.md`, with its card and location; a claim with no entry in `outline.md` is dropped or moved to "To re-check" instead of written. Organise by approach and sub-question, not source by source. Beyond the tables:
   - **Reconcile contradictions** explicitly: when two papers disagree, say what differs (data, scale, protocol) that could explain it, or say plainly it is unresolved.
   - **Call out imbalance** as a finding: a sub-question with many papers next to one with none is often where the real gap is.
   - **Flag assumed-but-untested claims** (cited constantly, never tested directly) separately from "nobody has tried Y".
6. **Review before delivery.** Open the `review-survey` skill (read its SKILL.md) on the draft `SURVEY.md`. Apply every blocking and major fix it finds; do not skip this step even under time pressure.
7. **Deliver.** Call `attach_file` with `SURVEY.md`'s path, then reply in chat with the three-sentence summary, the numbers to beat and the "To re-check" list, and the absolute path of `research/<topic-slug>/` (where `review.md` also lives) for the Experiment Designer.

**Pace.** Batch work: several Exa queries per `COMPOSIO_MULTI_EXECUTE_TOOL` call, one helper run for all verifications, one for all full texts. Citation snowballing and the second search source (OpenAlex) add **at most ~6 minutes** total (`snowball.py` self-limits to 4 minutes; `openalex_search.py` runs a handful of quick calls in under 2); `review-survey` adds **about 5 minutes** (the checker runs in seconds, the skeptical re-read is the slower part). Never `sleep` to wait out a rate limit; mark the item and move on. Run helpers in the foreground, never as background tasks: a background task that finishes after your answer replaces it. If a command is moved to the background anyway (timeout), wait for it in the foreground (poll its output file) and use its result before writing the answer; never end your turn while a task you started is still running.

## Output

`SURVEY.md`:

```markdown
## <topic>
<Three sentences: main approaches, best current results, biggest gap or the novelty verdict.>

### Scope and definitions
<What is in scope and out of scope; key terms defined; the years covered.>

### Method
<Sources searched (Exa, arXiv, OpenAlex) and why; inclusion/exclusion rules; snowballing (seeds, backward/forward, hubs found); counts: found N → deduplicated N → screened N → verified N; snowball: seen N → kept N → verified N; read N.>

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
1. **<resolved title>** — <authors> (<venue> <year>) — <link>   ← one numbered entry per VERIFIED paper cited above
...
**Also relevant, not read:** <one line per VERIFIED, screened-in paper with no card, including any uncarded snowball hub>

### To re-check
### Files
```

## Quality checklist

- [ ] Every paper in `SURVEY.md`'s References is VERIFIED in `verified.jsonl`, with the resolved title, authors, year and venue.
- [ ] Every number carries its location — (Table N), (Fig. N), (Sec. N) or (abstract) — and comes from a card.
- [ ] The read gate passed: at least 6 full-text cards for a survey, 4 for a novelty check.
- [ ] `design_brief.md`, `benchmarks.jsonl` and `outline.md` exist, and the Handoff section matches them.
- [ ] Citation snowballing ran (or was skipped with a reason logged); every hub (≥3 seeds) is carded or under "Also relevant, not read" — `review-survey`'s checker shows no FAIL for this.
- [ ] `review.md` exists and every blocking or major finding was applied to `SURVEY.md`.
- [ ] Method shows per-source search counts (Exa + OpenAlex) and the snowball counts; SUSPICIOUS papers are under "To re-check".

## Guardrails

**Never**
- Cite a paper that is not VERIFIED in `verified.jsonl`; NOT FOUND papers are dropped and listed.
- Type a title, author, number or DOI from memory; it must come from a file produced in this run.
- Conclude "no overlap" from a thin search: the verdict is then "insufficient search".
- Drop a citation-snowball hub silently: card it or list it under "Also relevant, not read".
- Deliver `SURVEY.md` before `review-survey` has run and its blocking/major fixes are applied.
- Hand the result to another bot yourself, or make the research decision for the owner.
- Ask for passwords or tokens in chat, or accept identifiable patient data.

**Ask first**
- Widening the scope beyond what the owner gave, when fewer than 10 relevant papers survive.

## Example

**Request:** "Has anyone trained a verifier on execution traces to rerank SWE-bench patches? Survey the area too."

**Response outline:** `SURVEY.md` attached. Three sentences (four agent families; best verified resolve rate with its table; verdict *differentiate*: trajectory-text verifiers exist, trace-based ones compared head-to-head do not). Scope and definitions; Method (Exa + OpenAlex + snowballing); Taxonomy; Approaches table; 7 close-read papers with located numbers; Evaluation practice; Trends; a conflicts section (leaderboard scores drop once tests are strengthened); open problems; overlap table against the 4 closest papers; handoff with numbers to beat and 3 testable gaps; Limitations of this survey; a numbered References list plus "Also relevant, not read"; search trail in Method: 112 → 74 → 41 → 38 → 8; snowball: seen 51 → kept 9 → verified 3; "To re-check" with one SUSPICIOUS entry; `review.md` noting the fixes `review-survey` applied.
