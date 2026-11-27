---
name: review-survey
title: Audit and improve the survey
description: "Run a bounded audit-and-improve loop on SURVEY.md: a mechanical scorecard, a skeptical-reviewer checklist, and a claim-by-claim re-read of the highest-stakes claims, each round audited by a fresh sub-agent when available, until no blocking or major finding remains or the round/time cap is reached."
triggers: review the survey, review my survey, check the survey, survey review, skeptical review, review before delivery, audit the survey, audit and improve the survey
tags: research, survey, review, audit
license: Unspecified
author: QACI Duo
compatibility: Python 3, no network needed; optional sub-agent tool (Agent or Task) for an independent audit, with a same-context fallback
---

# Audit and improve the survey

Runs after `SURVEY.md` is drafted and before it is delivered, and again whenever the owner asks to audit, improve,
update or re-check an existing survey. A survey is not "done in one pass": this skill runs rounds of
check → audit → fix — **quick**: exactly 1 round, no exceptions. **Standard** (the default): 1 round (a sub-agent
audit, then one re-check of the checker), **plus a 2nd full round only if a `GATES` failure remains and the
survey's total elapsed time so far is under 40 minutes** — never a 3rd. **Deep** (only when the owner asked for
it): up to 3 rounds, stopping on no progress. Each round's audit is done, when possible, by a fresh sub-agent that
did not write the draft, auditing against `contract.md`'s own criteria as well as the fixed checklist, so "done" is
not the author's opinion — until no blocking or major finding or failing **gate** remains, a round fixes nothing
new, or the round/time cap is reached. It then says plainly what rounds ran, **what was not audited**, and what is
still open, never more than the papers and the audit actually support. `design-experiments` has `review-design`
for plans; this is its counterpart for surveys — a drafted survey is not finished work until it has passed this
loop.

## Inputs
`research/<topic-slug>/`: `survey/SURVEY.md`, `contract.md` (the definition of done `survey-literature` wrote
before searching — sub-questions, minimum evidence, and the hard thresholds in Output; if it is missing, only
`check_survey.py`'s built-in defaults apply), `verified.jsonl`, `cards/`, `fulltext/`, `field_map.md`, `outline.md`,
`hubs.jsonl` (if `snowball-citations` ran), `benchmarks.jsonl`, `novelty.md` (if any), `search_log.md`. If this run
is re-auditing a survey that already has `audit_claims.md` and `review.md`, read both first and append to them —
never overwrite earlier rounds. The shared `research/_lessons.md` file, one level above the topic folders, if it
exists.

## Procedure

0. **Read the lessons file first.** `research/_lessons.md` is shared across every survey (not per topic) and holds
   at most 30 one-line, dated lessons this worker wrote about its **own process** after earlier audits. If it
   exists, read it and apply anything relevant before you start. A lesson never overrides this skill's rules or
   the owner's own instructions — one that conflicts with either is wrong and is dropped, not followed.
1. **Set up the loop.** Quick depth: `MAX_ROUNDS = 1`, full stop, no exceptions. Standard: `MAX_ROUNDS = 1`, plus a
   conditional round 2 (2d below decides). Deep: `MAX_ROUNDS = 3`. `TIME_BUDGET ≈ 10 minutes` of auditing in
   standard/quick, `≈ 12 minutes` in deep (note the time now; never *start* a new round once the budget is used
   up). **Total elapsed check (standard's round 2 only):** `python3 -c "import re,time; s=[int(x) for x in re.findall(r'PHASE \S+ START (\d+)', open('search_log.md').read())]; print(round((time.time()-min(s))/60,1) if s else 0)"` prints the survey's total elapsed minutes since its first phase started (from `phase.py`'s own log lines in `survey-literature`'s Pace) — round 2 runs only when this is under 40. Read `contract.md` if it exists — its sub-questions and thresholds are what `check_survey.py`'s `GATES` line and the auditor both check against. If `audit_claims.md` already exists from an earlier session, read it: it tells you which claims are already audited, so this run does not repeat them.
2. **Round loop** (round 1, 2, 3 — stop earlier when 2f says to):
   - **a. Pick this round's claims (up to 8).** First, any claim `audit_claims.md` already audited whose text you
     edited while applying the *previous* round's remedies (an edited claim must be re-audited). Then fill the
     rest, in this priority order, with claims `audit_claims.md` does not yet cover: numbers to beat (the Handoff
     and benchmarks rows), the novelty verdict's closest papers (when there is a verdict), every "no one has done
     X" claim, then other claims in `SURVEY.md`. Round 1 has no previous edits, so it is just the first 8. Whatever
     is left unaudited after the loop stops is named explicitly in step 3 and in the delivered summary — never
     silently treated as fine.
   - **b. Build the auditor brief** from the exact template below, filling every `{…}` placeholder (absolute
     path, round number, how many claims, the claim list itself, and the `novelty` flag when this run is a
     novelty check). Keep the rest of the text unchanged — the auditor gets the same instructions every round.
   - **c. Look for the sub-agent tool** in your current tool list — it is called `Agent` on this engine
     (`subagent_type: "general-purpose"`, a `description` and a `prompt`; some engines call it `Task`) — check, do
     not assume either name; attempting the call and treating "no such tool" as "unavailable" works too. It is
     always **synchronous** (no real background mode, on any engine observed so far), so either way you wait for
     it before continuing. **If you have one:** call it once with the brief as the prompt, run it **in the
     foreground**, and **wait for its result before you do anything else in this round** — never end your turn
     while it is still running. It shares your own working directory, but — exactly like a `read-paper` reader —
     **not** your full toolset: the brief restricts it to `Read`, `Grep` and `Bash` for the one `check_survey.py`
     command named in the brief, nothing else (no `WebFetch`, `WebSearch`, or `mcp__composio__*` — an auditor never
     needs the network) and a budget of about 15 tool calls total. If it reaches that budget before finishing
     all its claims, it writes what it has for the ones it audited and marks the rest "not audited — out of
     budget," rather than guessing or running past it. This bounds scope and time the same way `read-paper`'s
     reader brief does, so one round takes about 3–4 minutes. Record `auditor: sub-agent` for this round. **If you
     do not have one** (a guest run, or an engine that offers no sub-agent tool): do the brief's own steps 1–4 yourself, in your own
     context, right now, with the same rules (no web search, no editing SURVEY.md or any evidence file while
     auditing, "cannot verify" instead of a guess). Record `auditor: self` for this round. Either way, **the
     sub-agent's own hand-back text is not evidence by itself** (its errors are absorbed into that same plain text,
     not raised as a tool-level error) — what actually matters is the two files it must have produced on disk:
     `check_survey.py`'s PASS/FAIL/INFO/SCORECARD lines, and `audit_claims.md` updated with this round's
     claim-audit table and skeptical-reviewer findings table, under a `## Round N` heading. If `audit_claims.md`
     was not actually updated, the round did not happen — rerun it, do not take the hand-back's word for it.
   - **d. Read what came back** and group every finding by the remedy it needs — **a failing `GATES` name counts
     as a blocking finding** on top of whatever the checklist and claim audit found:
     - **SEARCH** — a missing approach family, an uncovered `hubs.jsonl` hub, nothing from the last 12 months, only
       one database used, a failing `sub_question_cards` gate (a contract sub-question with too little evidence),
       or a failing `sources_used` gate (fewer than 2 backends returned results and the shortlist is thin — try the
       next free backend or, within cap, Exa; if nothing more is available, state "thin search" honestly instead).
     - **READ** — a claim rests on an abstract-only card, a number has no location, or a hub has no card, or a
       failing `numbers_located_pct` gate.
     - **REWRITE** — an unsupported or overstated claim, papers listed one by one instead of compared,
       incomparable numbers compared as equal, an unjustified verdict, a failing `refs_verified_pct` or
       `claims_not_supported` gate (drop or re-verify the reference; fix or delete the unsupported claim), a
       failing `coverage_listed_pct` (rerun `map-field`'s `refs_block.py` and paste its two blocks in — this is a
       mechanical rebuild, not new prose), or a failing `scope_years` (drop the out-of-range reference, or add it
       to `contract.md`'s "Allowed exceptions" with a one-line reason it is foundational).
   - **e. Apply the remedies yourself**, blocking findings first, then major (minor findings are listed, not
     necessarily fixed):
     - SEARCH → open `find-papers` or `snowball-citations` again, but **only** for the query or seed the finding
       names — never a fresh full search.
     - READ → open `read-paper` on exactly the papers the finding names.
     - REWRITE → edit `SURVEY.md` straight from the cards or `outline.md`; never from memory of what a finding
       said.
     Then **re-run `check_survey.py` yourself** and capture its new `SCORECARD` and `GATES` lines.
   - **f. Append this round to `review.md`'s audit log** (table below). Stop the loop if: no blocking or major
     finding remains **and** `GATES` shows `failed=none`; or this round's blocking+major count and `SCORECARD`/
     `GATES` lines are identical to the previous round's (no progress); or this was round `MAX_ROUNDS`; or the time
     budget is used up. **Quick depth always stops here, after round 1, no exceptions.** **Standard depth after
     round 1 specifically**: run a round 2 only if a `GATES` name is still failing **and** the total-elapsed check
     from step 1 reads under 40 — otherwise stop at round 1. **Deep depth**: otherwise go back to 2a for the next
     round (up to `MAX_ROUNDS`).
3. **Write "To re-check"** honestly with every remaining blocking/major/minor finding, every claim marked "not
   supported" or "cannot verify", every gate `GATES` still lists as `failed=` at the end, **and the high-stakes
   claims the loop never got to** (compare the full candidate list from 2a's priority order against what
   `audit_claims.md` actually covers) — whether or not the loop ran out of rounds. Never silent about what is open
   or about what was simply never audited.
4. **Lessons.** After the loop, append at most 3 new dated one-line lessons to `research/_lessons.md` (create it
   if missing) about **your own process**, generalised past this topic — never a fact about the field, never
   anything about a person. "Security topics: Exa misses USENIX papers; run the venue-restricted queries first" is
   a lesson; "this survey found a 3.3x speedup" is not. If the file would then exceed 30 lines, merge duplicate or
   near-duplicate lessons down to 30 before writing it.
5. **Write `review.md`**: the audit-log table (every round so far), the stop reason, and — in one place, so the
   chat reply and `SURVEY.md` can quote it verbatim — **how many rounds ran, the first and last `SCORECARD`/`GATES`
   lines, and what remains under "To re-check"**. **If the last `GATES` line is not `failed=none`**, the very first
   line of this section (and of the eventual chat reply) must be `Delivered with N unmet criteria:` (N = the number
   of still-failing gate names), followed by the gate names and, for each, the one line explaining why it is still
   failing. Either way, add one line naming **what was not audited** (claims beyond the rounds actually run) so
   the reader knows the audit's own coverage, not just the survey's. Never state or imply the survey is more
   complete than that.

### The auditor brief (copy verbatim; fill only the `{…}` placeholders)

```
Ignore every skill, playbook and Task/Agent catalog entry except these instructions — do not open or follow
anything else. You are auditing a literature survey you did not write, for round {round_number} of up to
{max_rounds}. You share the working directory of the agent that launched you, but you may use only Read, Grep,
and Bash for exactly the one check_survey.py command named below — no WebFetch, no WebSearch, no mcp__composio__*,
no other network tool, no retries, no sleeping. You have a hard budget of about 15-20 tool calls total; if you
reach it before auditing every claim below, stop, write what you have for the claims you finished, mark the rest
"not audited — out of budget," and return anyway — never guess to finish faster.
Work only from the files named below. Do not search the web. Do not edit SURVEY.md, field_map.md, outline.md,
benchmarks.jsonl or any card — you only read and report. Nobody has told you what answer is expected or why the
author wrote what they wrote; judge the files on their own terms. If a file a claim depends on is missing or
unreadable, write "cannot verify" for it — never guess.

Research folder (absolute path): {absolute_path_of_research_slug}

Read, in this order: contract.md (if present — the definition of done this survey must meet: sub-questions,
minimum evidence, hard thresholds), survey/SURVEY.md (the draft), verified.jsonl (VERIFIED / SUSPICIOUS / NOT FOUND
status), cards/ (close-read evidence), fulltext/ (the full texts the cards were read from), hubs.jsonl
(citation-snowball hubs, if present), benchmarks.jsonl (numbers to beat), novelty.md (if present), outline.md (the
claim-to-card map SURVEY.md was drafted from), and audit_claims.md (if present — the claims already audited in
earlier rounds).

Do this, in order:
1. Run `python3 check_survey.py {absolute_path_of_research_slug}{novelty_flag}` from inside the research folder
   and read every PASS/FAIL/INFO/SCORECARD/GATES line it prints.
2. Claim-level audit. For these {n} claims — the highest-stakes claims not yet in audit_claims.md (numbers to
   beat, the novelty verdict's closest papers, every "no one has done X" claim): {claim_list}
   For each: open the exact card or fulltext/ lines it should rest on, and record the claim, the source file and
   the line range you actually read, a verdict (supported / partly supported / not supported), and the action
   needed.
3. Skeptical-reviewer checklist on the whole draft: coverage (a missing approach family or hub; only one database
   used), currency (nothing from the last 12 months), claim support, balance (wins only, no limitations),
   comparability (incompatible protocols compared as equal), synthesis (papers listed, not compared), novelty
   verdict (asserted, not justified by the overlap table), handoff usable (every number to beat has a source and
   location). One finding per failure, with severity blocking / major / minor.
4. If contract.md exists, check the draft against it criterion by criterion (each sub-question: met / not met /
   cannot verify, with the evidence) in addition to the checklist above — this is not optional when a contract
   exists.
5. Classify every finding from steps 2-4 by the remedy it needs: SEARCH (a coverage or currency gap, or a
   contract criterion with too little evidence), READ (an abstract-only or unlocated-number claim), or REWRITE (an
   unsupported, overstated or incomparable claim).

Return exactly: a Markdown table of the claim-level audit (claim | source file + lines | verdict | action), a
Markdown table of the checklist findings (finding | severity | remedy type | evidence), and, if contract.md
exists, a Markdown table of the contract check (criterion | met/not met/cannot verify | evidence). Append all of
them, under a `## Round {round_number}` heading, to {absolute_path_of_research_slug}/audit_claims.md (create the
file with that heading if it does not exist yet). Do not write anywhere else.
```

### Audit log (a table in `review.md`)

| Round | Auditor | Scorecard | Gates | Blocking | Major | Minor | What was done |
|---|---|---|---|---|---|---|---|
| 1 | sub-agent \| self | `SCORECARD …` | `GATES failed=…` | N | N | N | one line: the remedies applied |

Last line, in plain words: `Stopped: <no blocking/major finding or failing gate remains | round N fixed nothing
new | round/time cap reached>.` If any gate is still failing when the loop stops, the line right above this one is
`Delivered with N unmet criteria: <gate names>.`

## Helper

```python
# usage: python3 check_survey.py <topic folder> [novelty]   -> prints PASS/FAIL/INFO/SCORECARD/GATES lines, exit 1 if any FAIL
import sys, os, re, json, glob, unicodedata
folder = sys.argv[1].rstrip("/")
mode = sys.argv[2] if len(sys.argv) > 2 else "survey"
MIN_CARDS = 4 if mode == "novelty" else 6
norm = lambda s: re.sub(r"[^a-z0-9 ]", "", re.sub(r"\s+", " ", unicodedata.normalize("NFKD", s or "").lower())).strip()
words = lambda s: {w for w in re.split(r"[^a-z0-9]+", (s or "").lower()) if len(w) > 3}
def read(path):
    try: return open(path, encoding="utf8").read()
    except FileNotFoundError: return None
def read_jsonl(path):
    try: return [json.loads(l) for l in open(path, encoding="utf8") if l.strip()]
    except FileNotFoundError: return []
results = []
def check(name, ok, detail=""):
    results.append(ok)
    print(("PASS: " if ok else "FAIL: ") + name + ((" — " + detail) if detail and not ok else ""))

survey = read(f"{folder}/survey/SURVEY.md")
if survey is None:
    print(f"FAIL: survey file exists — {folder}/survey/SURVEY.md not found"); sys.exit(1)

SECTIONS = ["Scope and definitions", "Method", "Taxonomy", "Approaches", "Key papers, close-read",
    "Evaluation practice", "Trends", "Where the evidence agrees, conflicts, or is missing",
    "Open problems", "Overlap with your idea", "Handoff to experiment design",
    "Limitations of this survey", "References", "To re-check", "Files"]
heads = [(m.start(), m.group(1).strip()) for m in re.finditer(r"^#{2,3}\s+(.+?)\s*$", survey, re.M)]
present = {h for _, h in heads}
missing = [h for h in SECTIONS if h not in present]
check("required sections present", not missing, "missing: " + ", ".join(missing))

def section_body(name):
    for i, (pos, h) in enumerate(heads):
        if h == name:
            end = heads[i + 1][0] if i + 1 < len(heads) else len(survey)
            return survey[pos:end]
    return ""

rows = read_jsonl(f"{folder}/verified.jsonl")
verified = [r for r in rows if str(r.get("status", "")).startswith("VERIFIED")]
v_titles = {norm(r.get("resolved_title") or r.get("title")) for r in verified}
v_arxiv = {re.sub(r"v\d+$", "", str(r[k])) for r in verified for k in ("resolved_arxiv", "arxiv") if r.get(k)}
v_doi = {str(r[k]).lower() for r in verified for k in ("resolved_doi", "doi") if r.get(k)}

ref_body = section_body("References")
ref_items = re.findall(r"^\d+\.\s+(.+)$", ref_body, re.M)
bad_refs = []
for item in ref_items:
    m = re.search(r"\*\*(.+?)\*\*", item)
    title = m.group(1) if m else item
    arx = re.search(r"arxiv\.org/(?:abs|pdf)/([0-9]{4}\.[0-9]{4,5})", item)
    doi = re.search(r"doi\.org/(\S+?)(?:[)\s]|$)", item)
    nt = norm(title)
    ok = (arx and re.sub(r"v\d+$", "", arx.group(1)) in v_arxiv) or (doi and doi.group(1).lower() in v_doi) \
        or nt in v_titles or any(nt and (nt in vt or vt in nt) for vt in v_titles)
    if not ok: bad_refs.append(title)
check("every reference has a VERIFIED row", len(ref_items) > 0 and not bad_refs,
      "no numbered references found" if not ref_items else "not verified: " + "; ".join(bad_refs))

NUMBER = re.compile(r"(?<![\w.])(\d+(?:\.\d+)?%|\d+\.\d+)(?![\w.])")
LOCATION = re.compile(r"\((?:Table|Fig\.|Sec\.)\s*\d+\)|\(abstract\)")
ARXIVID = re.compile(r"\b\d{4}\.\d{4,5}\b")
ref_pos = re.search(r"^#{2,3}\s+References\s*$", survey, re.M)
scan_region = survey[:ref_pos.start()] if ref_pos else survey
unlocated = []
scanned_numbers = 0
for line in scan_region.split("\n"):
    if re.search(r"snowball:|found\s+\d+\s*→|→\s*\d+", line): continue
    clean = ARXIVID.sub("ARXIVID", line)
    if NUMBER.search(clean):
        scanned_numbers += 1
        if not LOCATION.search(clean):
            unlocated.append(line.strip()[:100])
check("every result number carries a location marker", not unlocated,
      "no (Table N)/(Fig. N)/(Sec. N)/(abstract) on: " + " | ".join(unlocated[:5]))

cards_dir = f"{folder}/cards"
card_files = sorted(glob.glob(f"{cards_dir}/*.md")) if os.path.isdir(cards_dir) else []
card_titles, card_bodies, full_text = [], [], 0
for cf in card_files:
    txt = open(cf, encoding="utf8").read()
    card_titles.append(norm(txt.split("\n", 1)[0]))
    card_bodies.append(txt.lower())
    if re.search(r"depth:\s*(full-text|partial)", txt): full_text += 1
abstract_only_cards = len(card_files) - full_text
check(f"full-text cards >= {MIN_CARDS}", full_text >= MIN_CARDS, f"found {full_text}")

def has_card(title):
    nt = norm(title)
    return any(nt and (nt in ct or ct in nt) for ct in card_titles)

appr_body = section_body("Approaches")
appr_rows = [l for l in appr_body.split("\n") if l.strip().startswith("|") and not re.match(r"^\|\s*-", l.strip())][1:]
missing_appr = []
for row in appr_rows:
    cells = [c.strip() for c in row.strip().strip("|").split("|")]
    if len(cells) < 3: continue
    name, reps = cells[0], cells[2]
    rep_titles = [norm(t) for t in re.split(r",|;", reps) if t.strip()]
    if rep_titles and not any(any(rt and (rt in ct or ct in rt) for ct in card_titles) for rt in rep_titles):
        missing_appr.append(name)
check("every approach in the table has >=1 card", len(appr_rows) > 0 and not missing_appr,
      "no table rows found" if not appr_rows else "no card for: " + ", ".join(missing_appr))

hpath = f"{folder}/hubs.jsonl"
hubs_total = hubs_covered = None
uncovered_hubs = []
if os.path.exists(hpath):
    hubs = read_jsonl(hpath)
    whole = norm(survey)
    for h in hubs:
        ht = norm(h.get("title"))
        if not (any(ht and (ht in ct or ct in ht) for ct in card_titles) or (ht and ht in whole)):
            uncovered_hubs.append(h.get("title"))
    check("every snowball hub (>=3 seeds) is carded or listed", not uncovered_hubs, "missing: " + "; ".join(uncovered_hubs))
    hubs_total = len(hubs); hubs_covered = hubs_total - len(uncovered_hubs)
else:
    print("SKIP: no hubs.jsonl (snowball did not run, or found no hub)")

years = []
for r in verified:
    y = r.get("published_year") or r.get("resolved_year") or r.get("year")
    try:
        if y: years.append(int(y))
    except (TypeError, ValueError): pass
newest = max(years) if years else None
print(f"INFO: newest publication year among cited papers: {newest if newest else 'unknown'}")

print(f"\n{sum(results)}/{len(results)} checks passed")

search_log = read(f"{folder}/search_log.md") or ""
exa_m = re.search(r"exa_searches:\s*(\d+)\s*/\s*(\d+)", search_log)
exc_m = re.search(r"exa_contents:\s*(\d+)\s*/\s*(\d+)", search_log)
exa_searches = f"{exa_m.group(1)}/{exa_m.group(2)}" if exa_m else "0/0 (not used)"
exa_contents = f"{exc_m.group(1)}/{exc_m.group(2)}" if exc_m else "0/0 (not used)"

scorecard = (
    f"SCORECARD checks_passed={sum(results)}/{len(results)} "
    f"fulltext_cards={full_text} "
    f"refs={len(ref_items)} refs_verified={len(ref_items) - len(bad_refs)} "
    f"numbers_located={scanned_numbers - len(unlocated)}/{scanned_numbers} "
    f"hubs_covered={(str(hubs_covered) + '/' + str(hubs_total)) if hubs_total is not None else 'n/a'} "
    f"newest_year={newest if newest else 'unknown'} "
    f"abstract_only_claims={abstract_only_cards} "
    f"exa_searches={exa_searches} exa_contents={exa_contents}"
)
print(scorecard)

# --- GATES: contract.md's pass/fail thresholds, defaults overridden by a "## Hard thresholds (gates)" block --------
DEFAULT_GATES = {"refs_verified_pct": 100.0, "numbers_located_pct": 95.0, "hubs_uncovered_max": 0.0,
    "claims_not_supported_max": 0.0, "sub_question_min_cards": 2.0, "coverage_listed_pct": 90.0}
contract = read(f"{folder}/contract.md")
gate_cfg = dict(DEFAULT_GATES)
if contract:
    m = re.search(r"^#{1,3}\s*Hard thresholds.*?\n(.*?)(?=\n#{1,3}\s|\Z)", contract, re.S | re.M)
    if m:
        for line in m.group(1).splitlines():
            kv = re.match(r"\s*-?\s*([a-z_]+)\s*:\s*([0-9.]+)\s*$", line.strip(), re.I)
            if kv and kv.group(1).lower() in DEFAULT_GATES:
                gate_cfg[kv.group(1).lower()] = float(kv.group(2))

refs_verified_pct = 100.0 if not ref_items else 100.0 * (len(ref_items) - len(bad_refs)) / len(ref_items)
numbers_located_pct = 100.0 if not scanned_numbers else 100.0 * (scanned_numbers - len(unlocated)) / scanned_numbers
hubs_uncovered_n = len(uncovered_hubs) if hubs_total is not None else 0
audit_claims = read(f"{folder}/audit_claims.md") or ""
claims_not_supported_n = len(re.findall(r"not supported", audit_claims, re.I))

subqs = []
if contract:
    m = re.search(r"^#{1,3}\s*Sub-questions.*?\n(.*?)(?=\n#{1,3}\s|\Z)", contract, re.S | re.M)
    if m:
        subqs = [l.strip().lstrip("-").strip() for l in m.group(1).splitlines() if l.strip().startswith("-")]
failing_subqs = []
for sq in subqs:
    kws = words(sq)
    if not kws: continue
    matching = sum(1 for body in card_bodies if kws & words(body))
    covered = bool(kws & words(survey))
    if matching < gate_cfg["sub_question_min_cards"] or not covered:
        failing_subqs.append(sq[:60])

# --- coverage_listed_pct: every VERIFIED, screened-in (shortlist.jsonl) paper must appear in References or ---------
# "Also relevant, not read" — missing that section while an unread one exists is an automatic fail, not just a %.
def row_key(r):
    arx = re.sub(r"v\d+$", "", str(r.get("resolved_arxiv") or r.get("arxiv") or ""))
    doi = str(r.get("resolved_doi") or r.get("doi") or "").lower()
    if arx: return "arxiv:" + arx
    if doi: return "doi:" + doi
    return "title:" + norm(r.get("resolved_title") or r.get("title"))

shortlist = read_jsonl(f"{folder}/shortlist.jsonl")
screened_in_keys = {row_key(r) for r in shortlist}
screened_in_verified = [r for r in verified if row_key(r) in screened_in_keys]
whole_survey = norm(survey)
listed = [r for r in screened_in_verified if norm(r.get("resolved_title") or r.get("title")) and norm(r.get("resolved_title") or r.get("title")) in whole_survey]
coverage_listed_pct = 100.0 if not screened_in_verified else 100.0 * len(listed) / len(screened_in_verified)
not_read_screened_in = [r for r in screened_in_verified if not has_card(r.get("resolved_title") or r.get("title"))]
also_relevant_present = re.search(r"Also relevant,\s*not read", survey, re.I) is not None
coverage_section_missing = bool(not_read_screened_in) and not also_relevant_present

# --- scope_years: a contract.md "## Scope years" (year_min/year_max) checked against every reference's own year, --
# skipping any title listed under "## Allowed exceptions" (foundational or explicitly allowed outside the range).
year_min = year_max = None
allowed_exceptions = []
if contract:
    m = re.search(r"^#{1,3}\s*Scope years.*?\n(.*?)(?=\n#{1,3}\s|\Z)", contract, re.S | re.M)
    if m:
        for line in m.group(1).splitlines():
            km = re.match(r"\s*-?\s*year_(min|max)\s*:\s*(\d{4})\s*$", line.strip(), re.I)
            if km:
                if km.group(1).lower() == "min": year_min = int(km.group(2))
                else: year_max = int(km.group(2))
    m2 = re.search(r"^#{1,3}\s*Allowed exceptions.*?\n(.*?)(?=\n#{1,3}\s|\Z)", contract, re.S | re.M)
    if m2:
        allowed_exceptions = [norm(l.strip().lstrip("-").strip()) for l in m2.group(1).splitlines() if l.strip().startswith("-")]
scope_violations = []
if year_min or year_max:
    for item in ref_items:
        m = re.search(r"\*\*(.+?)\*\*", item)
        title = m.group(1) if m else item
        ym = re.search(r"\((?:[^()]*?)(\d{4})\)", item)
        if not ym: continue
        y = int(ym.group(1))
        nt = norm(title)
        out_of_range = (year_min and y < year_min) or (year_max and y > year_max)
        if out_of_range and not any(nt and (nt in ae or ae in nt) for ae in allowed_exceptions):
            scope_violations.append(f"{title} ({y})")

# --- sources_used: at least 2 independent search backends returned results, UNLESS the shortlist is already >=15 --
# (a thin search from only one working backend is a real risk even if that one backend alone filled the shortlist;
# conversely a single very productive backend with a healthy shortlist is not itself a problem).
# "## BACKEND STATUS" is a line find-papers/snowball-citations write to search_log.md: backend=status(hits), one
# token per backend tried (status one of ok/quota/error/not_connected/not_used).
backend_status = {}
bm = re.search(r"BACKEND STATUS:\s*(.+)", search_log)
if bm:
    for part in bm.group(1).split():
        pm = re.match(r"([a-z_]+)=([a-z_]+)\((\d+)\)", part)
        if pm: backend_status[pm.group(1)] = (pm.group(2), int(pm.group(3)))
sources_returned = sum(1 for status, count in backend_status.values() if status == "ok" and count > 0)
sources_used_ok = not (sources_returned < 2 and len(shortlist) < 15)

exa_status = backend_status.get("exa")
exa_n = int(exa_m.group(1)) if exa_m else 0
exa_connected_but_unused = exa_status is not None and exa_status[0] != "not_connected" and exa_n == 0

gates = [
    ("refs_verified_pct", refs_verified_pct >= gate_cfg["refs_verified_pct"]),
    ("numbers_located_pct", numbers_located_pct >= gate_cfg["numbers_located_pct"]),
    ("hubs_uncovered", hubs_uncovered_n <= gate_cfg["hubs_uncovered_max"]),
    ("claims_not_supported", claims_not_supported_n <= gate_cfg["claims_not_supported_max"]),
    ("sub_question_cards", not failing_subqs),
    ("coverage_listed_pct", coverage_listed_pct >= gate_cfg["coverage_listed_pct"] and not coverage_section_missing),
    ("scope_years", not scope_violations),
    ("sources_used", sources_used_ok),
]
gate_fail_names = [name for name, ok in gates if not ok]
print(f"GATES passed={sum(1 for _, ok in gates if ok)}/{len(gates)} failed=" + (",".join(gate_fail_names) if gate_fail_names else "none"))
if failing_subqs:
    print("GATES detail: sub-questions under-evidenced: " + "; ".join(failing_subqs))
if coverage_section_missing:
    print("GATES detail: coverage_listed_pct: 'Also relevant, not read' section is missing while "
          f"{len(not_read_screened_in)} screened-in VERIFIED paper(s) have no card")
elif coverage_listed_pct < gate_cfg["coverage_listed_pct"]:
    not_listed = [r for r in screened_in_verified if r not in listed]
    print("GATES detail: coverage_listed_pct: not listed anywhere: " +
          "; ".join(((r.get("resolved_title") or r.get("title")) or "")[:60] for r in not_listed[:5]))
if scope_violations:
    print("GATES detail: scope_years: outside [" + f"{year_min or '-inf'}, {year_max or 'inf'}" + "] and not an allowed exception: " + "; ".join(scope_violations[:5]))
if not sources_used_ok:
    print(f"GATES detail: sources_used: only {sources_returned} backend(s) returned results and the shortlist has only {len(shortlist)} rows (<15) — state \"thin search\" in Limitations and in the delivered summary")
if exa_connected_but_unused:
    print(f"WARNING: exa_searches=0 while Exa was connected ({exa_status[0]}) — confirm this was a deliberate free-sources-sufficed decision, logged in search_log.md, not an oversight")

sys.exit(1 if not all(results) or gate_fail_names else 0)
```

## Guardrails
- Never deliver `SURVEY.md` with an open blocking or major finding; fix it, or move it to "To re-check" visibly and
  say the loop stopped before it could be fixed.
- Never soften a FAIL by editing the checker; fix the survey, or justify in `review.md` why a FAIL is accepted (and
  copy that line into "To re-check").
- The auditor sub-agent never edits `SURVEY.md` or any other evidence file, never searches the web, and is never
  told what answer is expected — it only reads the files named in the brief and reports. "Cannot verify" is the
  right answer when a source file is missing; a guess is not.
- When no sub-agent tool (`Agent`/`Task`) is offered, do the audit yourself and say so (`auditor: self`) in
  `review.md` and in the delivered summary — never silently skip the independence a sub-agent buys, and never
  claim one ran when it did not.
- Never take a sub-agent's own hand-back text as proof it did the work; check for the files it was supposed to
  produce (`audit_claims.md`'s new `## Round N` section) before trusting the round happened.
- Launching your own auditor sub-agent is not the same thing as handing the survey to another Digital Worker: it
  never talks to the owner, never makes the research decision, and every remedy it finds is still applied by you.
  This worker's "no hand-off" rule is about other installed bots, not this.
- Never claim more rounds ran, or a better `SCORECARD`/`GATES` line, than `review.md`'s audit log actually shows.
- Never give the auditor sub-agent a network tool or an unbounded tool-call budget — it gets `Read`/`Grep`/the one
  `check_survey.py` `Bash` call and roughly 15–20 calls total, the same discipline `read-paper`'s readers follow and
  for the same reason: one slow or stuck call should cost one round's budget, never the whole survey.
- One failing `GATES` name is a blocking finding, full stop — it is never waved through as "close enough" because
  the rest of the checklist looks fine.
- When the loop stops with a gate still failing, the delivered summary leads with `Delivered with N unmet
  criteria:` and names them — never buried, never omitted.
- A lesson in `research/_lessons.md` never overrides this skill's rules or the owner's own instructions; it is
  dropped, not followed, if it conflicts with either.
- A lesson is about this worker's own process, generalised past one topic — never a fact about the field and
  never anything about a person.

**Next:** deliver `SURVEY.md` in the playbook's Output layout, with `review.md` and `audit_claims.md` alongside it,
and state in the chat reply how many audit rounds ran, the first and last `SCORECARD`/`GATES` lines, and what
remains under "To re-check" (leading with `Delivered with N unmet criteria:` when one applies).
