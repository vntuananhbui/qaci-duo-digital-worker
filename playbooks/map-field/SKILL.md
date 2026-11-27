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

7. **Build the References and "Also relevant, not read" blocks mechanically — no model writing.** Save the helper
   below once as `refs_block.py` (exactly as written), then `python3 refs_block.py research/<topic-slug> >
   refs_block.md`. It reads `verified.jsonl`, `shortlist.jsonl` and `cards/` itself and prints both blocks ready
   to paste: every VERIFIED, screened-in paper that has a card goes into **References**; every VERIFIED,
   screened-in paper that does **not** have one goes into **Also relevant, not read**, with its own `keep_reason`
   from `shortlist.jsonl` reused as the one-clause reason — so this costs no extra writing either. `survey-literature`'s write step pastes `refs_block.md` verbatim into those two parts of `SURVEY.md`; never retype or re-derive them by hand.

## Helper: refs_block.py

```python
# usage: python3 refs_block.py <topic folder>   -> prints the References block and the "Also relevant, not read"
#   block, ready to paste into SURVEY.md, built entirely from files (no model writing, no missed papers)
import sys, os, re, json, glob
folder = sys.argv[1].rstrip("/")
norm = lambda s: re.sub(r"[^a-z0-9 ]", "", re.sub(r"\s+", " ", (s or "").lower())).strip()

def read_jsonl(path):
    if not os.path.exists(path): return []
    return [json.loads(l) for l in open(path, encoding="utf8") if l.strip()]

verified = [r for r in read_jsonl(f"{folder}/verified.jsonl") if str(r.get("status", "")).startswith("VERIFIED")]
shortlist = read_jsonl(f"{folder}/shortlist.jsonl")

def row_key(r):
    arx = re.sub(r"v\d+$", "", str(r.get("resolved_arxiv") or r.get("arxiv") or ""))
    doi = str(r.get("resolved_doi") or r.get("doi") or "").lower()
    if arx: return "arxiv:" + arx
    if doi: return "doi:" + doi
    return "title:" + norm(r.get("resolved_title") or r.get("title"))

screened_in = {row_key(r): r for r in shortlist}

card_titles = []
cards_dir = f"{folder}/cards"
for cf in sorted(glob.glob(f"{cards_dir}/*.md")) if os.path.isdir(cards_dir) else []:
    first = open(cf, encoding="utf8").readline()
    card_titles.append(norm(first))

def has_card(title):
    nt = norm(title)
    return any(nt and (nt in ct or ct in nt) for ct in card_titles)

read_rows, not_read_rows, not_screened = [], [], 0
for r in verified:
    key = row_key(r)
    short = screened_in.get(key)
    if short is None:
        not_screened += 1   # VERIFIED but never passed screening (e.g. a venue-check-only row) — not cited either way
        continue
    title = r.get("resolved_title") or r.get("title")
    if has_card(title):
        read_rows.append(r)
    else:
        not_read_rows.append((r, short))

def fmt_link(r):
    arx = r.get("resolved_arxiv") or r.get("arxiv")
    doi = r.get("resolved_doi") or r.get("doi")
    if arx: return f"https://arxiv.org/abs/{arx}"
    if doi: return f"https://doi.org/{doi}"
    return r.get("resolved_url") or r.get("url") or ""

print("### References")
for i, r in enumerate(read_rows, 1):
    title = r.get("resolved_title") or r.get("title")
    authors = ", ".join(r.get("resolved_authors") or r.get("authors") or []) or "authors not reported"
    venue = (r.get("published_in") or [r.get("resolved_venue")] or ["arXiv"])[0] or "arXiv"
    year = r.get("published_year") or r.get("resolved_year") or r.get("year") or "n.d."
    print(f"{i}. **{title}** — {authors} ({venue} {year}) — {fmt_link(r)}")
if not read_rows:
    print("(no full-text-read VERIFIED paper yet)")

print("\n**Also relevant, not read:**")
if not not_read_rows:
    print("None — every VERIFIED, screened-in paper was read.")
for r, short in not_read_rows:
    title = r.get("resolved_title") or r.get("title")
    year = r.get("published_year") or r.get("resolved_year") or r.get("year") or "n.d."
    reason = (short.get("keep_reason") or "screened in; not read").strip()
    print(f"- **{title}** ({year}) — {fmt_link(r)} — {reason}")

print(f"\n{len(read_rows)} read + {len(not_read_rows)} not-read = {len(read_rows) + len(not_read_rows)} screened-in "
      f"VERIFIED papers covered; {not_screened} VERIFIED row(s) were never screened in (omitted from both blocks).",
      file=sys.stderr)
```

## Guardrails
- Claims supported only by abstract-only cards are labelled "to re-check".
- A gap is a gap in the literature you read, not a claim that nobody did it.
- Every claim written into `outline.md` names the card(s) and location it rests on; an unsupported claim never
  reaches `SURVEY.md`.
- Never hand-type `SURVEY.md`'s References or "Also relevant, not read" blocks, or drop a screened-in VERIFIED
  paper from both — `refs_block.py` is the only source for them, and `review-survey`'s `coverage_listed_pct` gate
  fails if either is incomplete or missing.

**Next:** if the user has an idea or asked about novelty, open the `check-novelty` skill (read its SKILL.md) to
append its claims to `outline.md`; otherwise go back to the playbook and write `SURVEY.md` from `outline.md`,
then open the `review-survey` skill before delivery.
