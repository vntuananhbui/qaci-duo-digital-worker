---
name: review-survey
title: Audit and improve the survey
description: "Run a bounded audit-and-improve loop on SURVEY.md: a mechanical SCORECARD/GATES check, a skeptical-reviewer checklist and a claim-by-claim re-read, each round audited by a fresh sub-agent when available, until no blocking finding or failing gate remains or the round/time cap is reached."
triggers: review the survey, review my survey, check the survey, survey review, skeptical review, review before delivery, audit the survey, audit and improve the survey
tags: research, survey, review, audit
license: Unspecified
author: QACI Duo
compatibility: Python 3 via survey_pipeline.py, no network; optional sub-agent tool (Agent/Task), same-context fallback
---

# Audit and improve the survey

Runs after `SURVEY.md` is drafted, and again whenever the owner asks to audit, improve, update or re-check an
existing one. Rounds of check → audit → fix: **quick** exactly 1 round, no exceptions. **Standard**: 1 round, plus
a 2nd **only if** a `GATES` name still fails and total elapsed (from `search_log.md`'s phase stamps) is under 40
minutes. **Deep**: up to 3, stopping on no progress. Each round's audit is done, when possible, by a fresh
sub-agent that did not write the draft, against `contract.md`'s own criteria as well as the fixed checklist — so
"done" is not the author's opinion. Says plainly how many rounds ran, **what was not audited**, and what is still
open — never more than `review.md` actually shows.

## Inputs
`research/<topic-slug>/`: `survey/SURVEY.md`, `contract.md`, `verified.jsonl`, `cards/`, `fulltext/`, `field_map.md`,
`outline.md`, `hubs.jsonl`, `benchmarks.jsonl`, `novelty.md` (if any), `search_log.md`, `_tools/survey_pipeline.py`.
Re-auditing: read any existing `audit_claims.md`/`review.md` first — append, never overwrite earlier rounds.

## Procedure

0. **Read `research/_lessons.md`** (shared across every survey, not per topic — at most 30 dated one-line lessons
   about this worker's own process). Apply anything relevant; a lesson never overrides this skill or the owner.
1. **Set up.** Quick: `MAX_ROUNDS=1`. Standard: `MAX_ROUNDS=1` + conditional round 2. Deep: `MAX_ROUNDS=3`.
   `TIME_BUDGET` ≈10 min/round standard-quick, ≈12 deep. If `audit_claims.md` exists, read it — it tells you which
   claims are already audited, so this run doesn't repeat them.
2. **Round loop** (stop earlier when 2e says to):
   - **a. Pick this round's claims (≤8).** First, any claim already audited whose text you edited while applying
     the *previous* round's remedies (re-audit it). Then, not yet in `audit_claims.md`: numbers to beat, the
     novelty verdict's closest papers, every "no one has done X" claim, then other claims. Whatever is left
     unaudited when the loop stops is named explicitly in step 3 and the delivered summary.
   - **b. Build the auditor brief** from the template below, filling every `{…}`.
   - **c. Look for the sub-agent tool** (`Agent`/`Task`; either name, or just attempting the call, is fine). **If
     available**: call it once, foreground, wait for its result before anything else this round. It shares your
     working directory but not your toolset — the brief restricts it to `Read`/`Grep`/one `Bash` call for
     `survey_pipeline.py check`, ~15 tool calls total; past that it writes what it has and marks the rest "not
     audited — out of budget." Record `auditor: sub-agent`. **If not available**: do the brief's own steps
     yourself, same rules (no web search, no editing any evidence file while auditing, "cannot verify" instead of
     guessing); record `auditor: self`. Either way, **the hand-back text is not evidence** — what matters is
     whether `audit_claims.md` actually gained a new `## Round N` section; if not, the round did not happen, rerun it.
   - **d. Read what came back**, group every finding by remedy — **a failing `GATES` name is itself a blocking
     finding**: `refs_verified_pct`/`numbers_located_pct`/`claims_not_supported` → READ/REWRITE (drop or re-verify);
     `sub_question_cards`/`sources_used` → SEARCH (try the next free backend or, within cap, Exa; state "thin
     search" if nothing more is available); `coverage_listed_pct` → rerun `refs` and paste its blocks in verbatim
     (mechanical, not new prose); `scope_years` → drop the reference or add it to `contract.md`'s Allowed exceptions.
   - **e. Apply the remedies yourself**, blocking first then major (minor findings are listed, not necessarily
     fixed): SEARCH → reopen `find-papers`/`snowball-citations` for exactly the query/seed named; READ → reopen
     `read-paper` on exactly the papers named; REWRITE → edit `SURVEY.md` from the cards or `outline.md`, never
     memory. Then rerun `python3 _tools/survey_pipeline.py check [novelty]` yourself and capture its new
     `SCORECARD`/`GATES` lines.
   - **f. Append this round to `review.md`'s audit log.** Stop when: no blocking/major finding remains **and**
     `GATES` shows `failed=none`; or this round matches the previous round's counts/lines (no progress); or this
     was round `MAX_ROUNDS`; or the time budget is used up. Quick always stops after round 1. Standard's round 2
     runs only if a `GATES` name still fails and elapsed < 40 min.
3. **Write "To re-check"**: every remaining finding, every claim marked "not supported"/"cannot verify", every
   still-failing `GATES` name, and the high-stakes claims the loop never reached — whether or not it ran out of rounds.
4. **Lessons.** Append ≤3 new dated one-line lessons to `research/_lessons.md` about **your own process**,
   generalised past this topic — never a fact about the field or a person. Merge down to 30 lines if it would exceed that.
5. **Write `review.md`**: the audit-log table, the stop reason, how many rounds ran, the first/last
   `SCORECARD`/`GATES` lines, what remains under "To re-check". **If the last `GATES` line isn't `failed=none`**,
   the first line here (and of the delivered summary) is `Delivered with N unmet criteria:` + the gate names + why
   each still fails. Either way, name what was **not** audited.

### Audit log (table in `review.md`)
| Round | Auditor | Scorecard | Gates | Blocking | Major | Minor | What was done |
|---|---|---|---|---|---|---|---|

Last line: `Stopped: <no blocking/major finding or failing gate remains | round N fixed nothing new | round/time
cap reached>.` If a gate is still failing, the line above is `Delivered with N unmet criteria: <gate names>.`

### The auditor brief (copy verbatim; fill only the `{…}`s)

```
Ignore every skill, playbook and Task/Agent catalog entry except these instructions. You are auditing a literature
survey you did not write, round {round_number} of up to {max_rounds}. You share the working directory but may use
only Read, Grep, and Bash for exactly this one command: `python3 _tools/survey_pipeline.py check
{absolute_path_of_research_slug}{novelty_flag}` — no WebFetch, no WebSearch, no mcp__composio__*, no retries, no
sleeping. Hard budget ~15-20 tool calls; past it, write what you have and mark the rest "not audited — out of
budget," never guess to finish faster.
Work only from files named below; do not search the web; do not edit SURVEY.md, field_map.md, outline.md,
benchmarks.jsonl or any card — read and report only. If a file a claim depends on is missing, write "cannot
verify" — never guess.

Research folder (absolute path): {absolute_path_of_research_slug}

Read, in order: contract.md (if present), survey/SURVEY.md, verified.jsonl, cards/, fulltext/, hubs.jsonl (if
present), benchmarks.jsonl, novelty.md (if present), outline.md, audit_claims.md (if present — claims already
audited).

1. Run the one command above and read every PASS/FAIL/INFO/SCORECARD/GATES/PHASE_TIME line.
2. Claim-level audit on these {n} claims: {claim_list}. For each: open the exact card or fulltext/ lines it should
   rest on, and record the claim, the source file and line range you read, a verdict (supported / partly
   supported / not supported), and the action needed.
3. Skeptical-reviewer checklist on the whole draft: coverage (missing approach family or hub; one database only),
   currency (nothing from the last 12 months), claim support, balance (wins only), comparability (incompatible
   protocols compared as equal), synthesis (listed, not compared), novelty verdict justified by the overlap table,
   handoff usable (every number to beat has a source and location). One finding per failure, severity
   blocking/major/minor.
4. If contract.md exists, check the draft against it criterion by criterion (met / not met / cannot verify, with
   evidence) in addition to the checklist — not optional when a contract exists.
5. Classify every finding by remedy: SEARCH (coverage/currency gap, or an under-evidenced contract criterion),
   READ (abstract-only or unlocated-number claim), REWRITE (unsupported, overstated or incomparable claim).

Return exactly: a claim-audit table (claim | source file+lines | verdict | action), a checklist-findings table
(finding | severity | remedy | evidence), and, if contract.md exists, a contract-check table (criterion |
met/not met/cannot verify | evidence). Append all three, under a `## Round {round_number}` heading, to
{absolute_path_of_research_slug}/audit_claims.md (create it with that heading if missing). Do not write anywhere else.
```

## Guardrails
- Never deliver `SURVEY.md` with an open blocking/major finding; fix it, or move it to "To re-check" visibly.
- Never soften a FAIL by editing `survey_pipeline.py`; fix the survey, or justify the accepted FAIL in `review.md`.
- The auditor never edits an evidence file, searches the web, or is told what answer is expected; "cannot verify" beats a guess.
- No sub-agent tool offered: audit yourself, record `auditor: self` — never silently skip the independence or claim one ran when it didn't.
- Never take a hand-back as proof of work; check `audit_claims.md` actually gained the round's section. Never give the auditor a network tool or an unbounded budget.
- Never claim more rounds ran, or a better `SCORECARD`/`GATES`, than `review.md`'s audit log shows. One failing `GATES` name is a blocking finding, full stop.
- When the loop stops with a gate still failing, lead with `Delivered with N unmet criteria:` — never buried, never omitted.
- A lesson in `research/_lessons.md` never overrides this skill or the owner, is dropped if it conflicts, and is about this worker's own process — never a fact about the field or a person.

**Next:** deliver `SURVEY.md` with `review.md` and `audit_claims.md` alongside it; state how many rounds ran, the
first/last `SCORECARD`/`GATES` lines, and what remains under "To re-check" (leading with `Delivered with N unmet
criteria:` when one applies).
