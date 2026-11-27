---
name: review-survey
title: Review a survey like a skeptical reviewer
description: Mechanically check SURVEY.md's sections, verified references, located numbers and card coverage, then apply a skeptical-reviewer checklist for coverage, currency, claim support, balance, comparability, synthesis, novelty and handoff before delivery.
triggers: review the survey, review my survey, check the survey, survey review, skeptical review, review before delivery
tags: research, survey, review
license: Unspecified
author: QACI Duo
compatibility: Python 3, no network access required
---

# Review the survey

Runs after `SURVEY.md` is drafted and before it is delivered: a mechanical checker first (fast, exact, never
skipped), then a skeptical-reviewer read of the ten most important claims. `design-experiments` has
`review-design` for plans; this is its counterpart for surveys — a drafted survey is not finished work until it
has passed both.

## Inputs
`research/<topic-slug>/`: `survey/SURVEY.md`, `verified.jsonl`, `cards/`, `field_map.md`, `outline.md`, and
`hubs.jsonl` if `snowball-citations` ran.

## Procedure

1. **Run the mechanical checker.** Save the helper below once as `check_survey.py` (exactly as written), then
   `python3 check_survey.py research/<topic-slug>` (add `novelty` as a third word when this run was a novelty
   check only, to lower the card minimum to 4). Read every `PASS`/`FAIL`/`INFO` line; it checks:
   - every required section of the Output layout is present;
   - every reference in `SURVEY.md`'s References section has a VERIFIED row in `verified.jsonl` (matched by
     arXiv id, DOI or normalised title);
   - every sentence or table cell with a result number (a digit followed by `%`, or a decimal — years, arXiv ids
     and search-trail counts do not count) carries a location marker in the same sentence or row;
   - the full-text card count meets the read gate (≥ 6 for a survey, ≥ 4 for a novelty check);
   - every approach named in the Approaches table has at least one card among its representative papers;
   - every hub from `hubs.jsonl` (`n_seeds >= 3`) is carded or listed under "Also relevant, not read";
   - it reports the newest publication year among cited papers (`INFO` line) — read it, it is not a PASS/FAIL.
2. **Fix every FAIL** by editing `SURVEY.md` (add the missing section, drop or re-verify the bad reference, add
   the missing `(Table N)`/`(Fig. N)`/`(Sec. N)`/`(abstract)` marker, read another paper, add the missing card
   reference or the missing hub line).
3. **Skeptical-reviewer checklist.** Read `SURVEY.md` as a reviewer who wants to reject it. For each item below,
   write *finding — severity (blocking / major / minor) — fix*:
   - **Coverage**: an approach family or a `hubs.jsonl` hub is missing from the survey; only one database (Exa
     alone, no OpenAlex pass) was actually used.
   - **Currency**: nothing in the survey is from the last 12 months of the stated scope.
   - **Claim support**: pick the 10 most important claims in `SURVEY.md`. For each, reopen its card or the
     `fulltext/` lines it cites and confirm the card/full text actually says what the survey says. Fix or delete
     any claim that does not hold up.
   - **Balance**: limitations and negative results are reported, not only wins.
   - **Comparability**: two numbers compared as if equal come from incompatible protocols (different splits,
     metrics, model sizes).
   - **Synthesis**: a section lists papers one by one instead of comparing them on the same axis.
   - **Novelty verdict**: (when one was given) it is justified by the overlap table and an adequately wide
     search, not asserted.
   - **Handoff usable**: every "number to beat" has a source and a location; every gap names the experiment that
     would close it.
   - *Check:* no blocking finding remains open once step 4 is done.
4. **Apply every blocking and major fix** to `SURVEY.md`; list minor findings without necessarily fixing them.
5. **Re-run the checker.** Repeat steps 1–4 until no `FAIL` remains, or write the remaining `FAIL` lines under
   `SURVEY.md`'s "To re-check" section instead of silently leaving them.
6. **Write `review.md`**: the findings table (from steps 1 and 3) and what changed in `SURVEY.md`.

## Helper

```python
# usage: python3 check_survey.py <topic folder> [novelty]   -> prints PASS/FAIL/INFO lines, exit 1 if any FAIL
import sys, os, re, json, glob, unicodedata
folder = sys.argv[1].rstrip("/")
mode = sys.argv[2] if len(sys.argv) > 2 else "survey"
MIN_CARDS = 4 if mode == "novelty" else 6
norm = lambda s: re.sub(r"[^a-z0-9 ]", "", re.sub(r"\s+", " ", unicodedata.normalize("NFKD", s or "").lower())).strip()
def read(path):
    try: return open(path, encoding="utf8").read()
    except FileNotFoundError: return None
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

rows = []
vpath = f"{folder}/verified.jsonl"
if os.path.exists(vpath):
    rows = [json.loads(l) for l in open(vpath, encoding="utf8") if l.strip()]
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
for line in scan_region.split("\n"):
    if re.search(r"snowball:|found\s+\d+\s*→|→\s*\d+", line): continue
    clean = ARXIVID.sub("ARXIVID", line)
    if NUMBER.search(clean) and not LOCATION.search(clean):
        unlocated.append(line.strip()[:100])
check("every result number carries a location marker", not unlocated,
      "no (Table N)/(Fig. N)/(Sec. N)/(abstract) on: " + " | ".join(unlocated[:5]))

cards_dir = f"{folder}/cards"
card_files = sorted(glob.glob(f"{cards_dir}/*.md")) if os.path.isdir(cards_dir) else []
card_titles, full_text = [], 0
for cf in card_files:
    txt = open(cf, encoding="utf8").read()
    card_titles.append(norm(txt.split("\n", 1)[0]))
    if re.search(r"depth:\s*full-text", txt): full_text += 1
check(f"full-text cards >= {MIN_CARDS}", full_text >= MIN_CARDS, f"found {full_text}")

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
if os.path.exists(hpath):
    hubs = [json.loads(l) for l in open(hpath, encoding="utf8") if l.strip()]
    whole = norm(survey)
    uncovered = []
    for h in hubs:
        ht = norm(h.get("title"))
        if not (any(ht and (ht in ct or ct in ht) for ct in card_titles) or (ht and ht in whole)):
            uncovered.append(h.get("title"))
    check("every snowball hub (>=3 seeds) is carded or listed", not uncovered, "missing: " + "; ".join(uncovered))
else:
    print("SKIP: no hubs.jsonl (snowball did not run, or found no hub)")

years = []
for r in verified:
    y = r.get("published_year") or r.get("resolved_year") or r.get("year")
    try:
        if y: years.append(int(y))
    except (TypeError, ValueError): pass
print(f"INFO: newest publication year among cited papers: {max(years) if years else 'unknown'}")

print(f"\n{sum(results)}/{len(results)} checks passed")
sys.exit(1 if not all(results) else 0)
```

## Guardrails
- Never deliver `SURVEY.md` with an open blocking or major finding; fix it or move it to "To re-check" visibly.
- Never soften a FAIL by editing the checker; fix the survey, or justify in `review.md` why a FAIL is accepted
  (and copy that line into "To re-check").
- Claim-support re-reads use the card or `fulltext/` lines, never memory of what the card "probably" said.

**Next:** deliver `SURVEY.md` in the playbook's Output layout, with `review.md` alongside it.
