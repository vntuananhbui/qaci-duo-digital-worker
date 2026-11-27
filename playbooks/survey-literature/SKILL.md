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

Searching needs the **Exa** app connected and enabled for you (a bot installed from a package starts with app access off).
- No app tools at all in your turn: tell the owner in one sentence that app access needs to be turned on (Settings of this bot → Apps) and Exa connected, then end the turn.
- App tools present but Exa not connected: send a **Connect Exa** card, one sentence on why, then end the turn.
- Load the tools once: tool search for `COMPOSIO_SEARCH_TOOLS` and `COMPOSIO_MULTI_EXECUTE_TOOL`, call `COMPOSIO_SEARCH_TOOLS` once for the toolkits below, then execute their tools through `COMPOSIO_MULTI_EXECUTE_TOOL`, batching calls. Never guess a tool name or its parameters.
- **Everything else runs locally, on your own tools, always.** Every helper script (`openalex_search.py`, `verify.py`, `snowball.py`, `paper_text.py`, `check_survey.py`, …) and every file read or write happens with your own Bash/Read/Write tools, never a Composio tool. Never call `COMPOSIO_REMOTE_BASH_TOOL`, `COMPOSIO_REMOTE_WORKBENCH`, or any other Composio remote sandbox/file tool, and never add `sync_response_to_workbench` (or any option that asks Composio to save a result to a remote sandbox file) to a `COMPOSIO_MULTI_EXECUTE_TOOL` call — a result saved there can only be read back through those same remote tools, and QACI Duo treats that as sending something on your behalf: it raises an **Allow/Deny** approval card, and a one-shot run with nobody to answer it stalls with no survey delivered. If a batch's response says anywhere that it was saved, synced or stored outside this reply, do not open it with a remote tool: re-run the same queries as two or more smaller `COMPOSIO_MULTI_EXECUTE_TOOL` calls instead (see Pace) so each comes back inline.
- **A legitimate approval card is different:** if one appears for something you actually need (not a search or a helper script — for example the owner asked you to send or publish something), tell the owner in one sentence what is being approved and why, then continue once they answer. Never do anything that triggers a card for convenience, such as moving a result to a remote file instead of batching it smaller.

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
| `read-paper` | fetch full texts, close-read a batch of papers into `cards/<key>.md` (in parallel, one sub-agent per paper, when available — mechanically checked by `check_cards.py`) |
| `map-field` | approaches, numbers to beat, protocol, gaps → `field_map.md`, `benchmarks.jsonl`, `design_brief.md`, `outline.md` |
| `check-novelty` | idea vs closest work → `novelty.md`, appends to `outline.md` |
| `review-survey` | bounded audit-and-improve loop (checker + independent skeptical/claim audit, 1–3 rounds) → fixes applied, `review.md`, `audit_claims.md` |

All working files live in `research/<topic-slug>/` (slug = 2–4 words from the topic) in the shared bot folder. Reuse files that already exist there.

0. **Read the shared lessons file.** `research/_lessons.md`, one level above the topic folders, holds at most 30 dated one-line lessons this worker wrote about its own process after earlier audits. If it exists, read it now and apply anything relevant; it never overrides this skill's rules or the owner's own instructions.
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
3. **Read gate.** Run `grep -l "depth: full-text" research/<topic-slug>/cards/*.md | wc -l` (and, if `read-paper`'s parallel path ran, `python3 check_cards.py research/<topic-slug>` — only its PASSing cards count here). **When the sub-agent tool is available**: a standard-depth survey needs at least 12 full-text, checker-passing cards (target 15–20 when the shortlist has that many), a novelty check at least 6. **When it is not available, or the owner asked for a quick survey** (see Pace): a survey needs at least 6, a novelty check at least 4 — unchanged from before. Either way, if there are fewer, run read-paper on the next papers now.
   *Check:* this is the most common way an answer goes wrong — numbers quoted from abstracts or memory.
4. **Final gate.** Run `ls research/<topic-slug>/`. For a survey or "has this been done" request, `cards/`, `benchmarks.jsonl`, `design_brief.md` and `outline.md` must exist (`novelty.md` too when the owner has an idea, `hubs.jsonl` when snowball-citations found any candidate at all). If one is missing, run the skill that writes it now — the Experiment Designer starts from these files.
5. **Write `research/<topic-slug>/survey/SURVEY.md`** in the Output layout below, **from `outline.md` only** — every claim in `SURVEY.md` must trace to a line `map-field` or `check-novelty` wrote in `outline.md`, with its card and location; a claim with no entry in `outline.md` is dropped or moved to "To re-check" instead of written. Organise by approach and sub-question, not source by source. Beyond the tables:
   - **Reconcile contradictions** explicitly: when two papers disagree, say what differs (data, scale, protocol) that could explain it, or say plainly it is unresolved.
   - **Call out imbalance** as a finding: a sub-question with many papers next to one with none is often where the real gap is.
   - **Flag assumed-but-untested claims** (cited constantly, never tested directly) separately from "nobody has tried Y".
6. **Audit and improve before delivery.** Open the `review-survey` skill (read its SKILL.md) on the draft `SURVEY.md`. It runs its own bounded loop (1–3 rounds, each one audited independently when the sub-agent tool — `Agent`, or `Task` on older engines — is available) and applies every blocking and major fix it finds; do not skip this step or stop it early even under time pressure — let it reach its own stop condition.
7. **Deliver.** Call `attach_file` with `SURVEY.md`'s path, then reply in chat with the three-sentence summary, the numbers to beat, **how many audit rounds ran, the first and last `SCORECARD` line from `review.md`**, and the "To re-check" list, and the absolute path of `research/<topic-slug>/` (where `review.md` and `audit_claims.md` also live) for the Experiment Designer. Never claim the survey is more complete than that.

**Pace.** **Budget: pick a depth and say so.** A real survey through this worker has cost as much as **$26** on a
single pass — cost scales mainly with how many papers get read. Default depth is **standard** (the read gate and
routes above). If the owner's message says "quick", "brief" or "nhanh" (or they ask for a fast pass), run **quick**
depth instead: at most 8 full-text cards, **1 audit round only** (even if `review-survey` would otherwise continue),
and skip `snowball-citations`' forward pass (backward only, or skip snowballing entirely if time is short). State
the chosen depth once in your opening message and again in `SURVEY.md`'s Method section. Within either depth, batch
work, but keep each batch small enough to come back inline: **at most 5 Exa queries per `COMPOSIO_MULTI_EXECUTE_TOOL` call, `numResults` at most 10, and never request page text inside a search batch** (no `contents`/`text` on `EXA_SEARCH` — fetching a page's text is `EXA_GET_CONTENTS_ACTION`'s job, one URL per call). A 20-query plan is 4 batches run one after another, never one call of 20 — a single oversized batch is what overflows the inline response and makes Composio fall back to a remote sandbox file (see the rule above). One helper run for all verifications, one for all full texts. Citation snowballing and the second search source (OpenAlex) add **at most ~6 minutes** total (`snowball.py` self-limits to 4 minutes; `openalex_search.py` runs a handful of quick calls in under 2); the `review-survey` audit loop adds **at most ~12–15 minutes** (it is itself time-boxed to about 12 minutes of auditing across up to 3 rounds, plus the time to apply fixes). Never `sleep` to wait out a rate limit; mark the item and move on. Run helpers in the foreground, never as background tasks: a background task that finishes after your answer replaces it. If a command is moved to the background anyway (timeout), wait for it in the foreground (poll its output file) and use its result before writing the answer; never end your turn while a task you started is still running — the same applies to an auditor sub-agent `review-survey` launches: wait for it in the foreground too.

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
<Depth: standard or quick, and why. Sources searched (Exa, arXiv, OpenAlex) and why; inclusion/exclusion rules; snowballing (seeds, backward/forward, hubs found); counts: found N → deduplicated N → screened N → verified N; snowball: seen N → kept N → verified N; read N, by the parallel sub-agent path or the single-context path.>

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
- [ ] The read gate passed: at least 12 checker-passing full-text cards for a standard survey (6 for a quick one), 4 for a novelty check (6 when the sub-agent tool was available), and `check_cards.py` found no FAIL left unresolved when the parallel path was used.
- [ ] `design_brief.md`, `benchmarks.jsonl` and `outline.md` exist, and the Handoff section matches them.
- [ ] Citation snowballing ran (or was skipped with a reason logged); every hub (≥3 seeds) is carded or under "Also relevant, not read" — `review-survey`'s checker shows no FAIL for this.
- [ ] `review.md` exists with an audit-log table (every round, its `SCORECARD`, auditor `sub-agent`/`self`) and every blocking or major finding was applied to `SURVEY.md`; `audit_claims.md` exists with the claim-level audit.
- [ ] Method shows per-source search counts (Exa + OpenAlex) and the snowball counts; SUSPICIOUS papers are under "To re-check".
- [ ] The chat reply and `SURVEY.md`/`review.md` state how many audit rounds ran and the first and last `SCORECARD` line; nothing is claimed as more complete than that.

## Guardrails

**Never**
- Call `COMPOSIO_REMOTE_BASH_TOOL`, `COMPOSIO_REMOTE_WORKBENCH`, or any other Composio remote sandbox/file tool, or set `sync_response_to_workbench`; run every helper and every file operation with your own local tools, and split an oversized batch into smaller ones instead.
- Cite a paper that is not VERIFIED in `verified.jsonl`; NOT FOUND papers are dropped and listed.
- Type a title, author, number or DOI from memory; it must come from a file produced in this run.
- Conclude "no overlap" from a thin search: the verdict is then "insufficient search".
- Drop a citation-snowball hub silently: card it or list it under "Also relevant, not read".
- Deliver `SURVEY.md` before `review-survey`'s audit loop has reached its own stop condition and its blocking/major fixes are applied.
- Hand the result to another Digital Worker yourself, or make the research decision for the owner. (`review-survey` and `read-paper` launching their own sub-agents, when the sub-agent tool is available, is not this — it is a fresh context of the same worker, shares its working directory, never talks to the owner, and the remedies/cards it produces are still verified and applied by you.)
- Claim a survey audited more rounds, or a better `SCORECARD`, than `review.md` actually shows; claim a sub-agent ran the audit when it did not (record `auditor: self` honestly instead).
- Ask for passwords or tokens in chat, or accept identifiable patient data.

**Ask first**
- Widening the scope beyond what the owner gave, when fewer than 10 relevant papers survive.

## Example

**Request:** "Has anyone trained a verifier on execution traces to rerank SWE-bench patches? Survey the area too."

**Response outline:** `SURVEY.md` attached. Three sentences (four agent families; best verified resolve rate with its table; verdict *differentiate*: trajectory-text verifiers exist, trace-based ones compared head-to-head do not). Scope and definitions; Method (standard depth; Exa + OpenAlex + snowballing; 17 papers close-read via the parallel sub-agent path, `check_cards.py` 17/17 passed); Taxonomy; Approaches table; 17 close-read papers with located numbers; Evaluation practice; Trends; a conflicts section (leaderboard scores drop once tests are strengthened); open problems; overlap table against the 4 closest papers; handoff with numbers to beat and 3 testable gaps; Limitations of this survey; a numbered References list plus "Also relevant, not read"; search trail in Method: 112 → 74 → 41 → 38 → 8; snowball: seen 51 → kept 9 → verified 3; "To re-check" with one SUSPICIOUS entry; `review.md`'s audit log (2 rounds, first `SCORECARD checks_passed=5/6` → last `SCORECARD checks_passed=6/6`, `auditor: sub-agent` both rounds) and `audit_claims.md` alongside it.
