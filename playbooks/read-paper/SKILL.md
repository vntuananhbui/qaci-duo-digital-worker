---
name: read-paper
title: Close-read papers into evidence cards
description: Close-read verified papers from their full text (arXiv HTML with tables, a free open-access location, or Exa contents as a last, capped resort) into cards whose every number carries its table or section.
triggers: read this paper, summarise this paper, extract results table, paper card
tags: research, literature, reading
license: Unspecified
author: QACI Duo
compatibility: Python 3, network to arxiv.org/OpenAlex; Exa optional, last resort; sub-agent tool optional too
---

# Read papers

## Inputs
The VERIFIED, screened-in entries from `verified.jsonl` ∩ `shortlist.jsonl`; `contract.md` and `hubs.jsonl` if
they exist (used to pick *which* papers, below); or the closest 4–5 for a novelty check, or 1–4 to fill one
missing baseline number (`design-experiments`). Read them as one batch.

**This is a hard cap on the whole phase, not a target** — standard depth reads **at most 15** papers in full,
quick **8**, deep **25**; **without the sub-agent tool, the cap is 8 regardless of depth**. There is no "read more
later if the time budget allows": every other screened-in VERIFIED paper goes to "Also relevant, not read" (via
`map-field`'s `refs_block.py`), not read — that is by design, not a shortfall.

**A real note on the sub-agent tool, before you rely on it**: it is always synchronous and this engine offers no
way to cancel or time-box one call once it is launched — an ordinary-looking call can occasionally take far
longer than expected to return, for reasons outside this skill's (or the sub-agent's own) control, and the whole
parent turn blocks until it does. Nothing below *prevents* that; it bounds how much is ever entrusted to one call
and what happens when one is slow, so one bad call costs minutes of one paper, not the whole survey.

## Procedure

0. **Pick the capped reading list, with a diversity rule, before fetching anything.** From the VERIFIED,
   screened-in papers, apply the cap from Inputs above. Fill it in this order: (a) every hub in `hubs.jsonl`
   (`n_seeds >= 3`) that is screened-in; (b) the highest-scoring screened-in paper for each approach/sub-question
   named in `contract.md` (1–2 each — so no approach ends up with zero full-text evidence); (c) fill whatever cap
   remains by score. Papers never selected are not a failure — they are exactly what "Also relevant, not read" is
   for. For a novelty check: the closest 4–5 by the comparison itself, no diversity rule needed.
1. **Fetch all full texts in one command**, for the capped list from step 0 only. Save the
   helper below once as `paper_text.py` (exactly as written), then run it on every arXiv ID in the batch:
   `python3 paper_text.py 2401.15077 2211.17192 ...` (foreground, Bash timeout at least 360000 ms; it stops itself
   after 5 minutes)
   Run it from the topic folder (`cd research/<slug>`) so `fulltext/` sits next to `cards/` and travels with them to
   the next step. It writes `fulltext/<id>.txt` with section headings (`## 4 Experiments`), table captions
   (`[CAPTION] Table 1 : ...`) and table rows (`| V 7B | 3.33x | ...`).
   - **Papers with no arXiv ID, or a `NO_HTML` line: try a free open-access location first, Exa only if that
     fails.** Save `oa_fulltext.py` below once, then `python3 oa_fulltext.py <doi> [key]` per paper (no key, no
     app — it asks OpenAlex for `best_oa_location`/`open_access.oa_url`). `OK`: done, `fulltext/<key>.txt` written
     (still run it through the step 2 stub check below — some open-access locations are an abstract page, not the
     real paper). `NO_OA` or `NOT_HTML`: **then** get the text with `EXA_GET_CONTENTS_ACTION` through
     `COMPOSIO_MULTI_EXECUTE_TOOL` (one URL per call, `text: true`, within `find-papers`' Exa-contents cap) and
     save it to `fulltext/<key>.txt`; if that fails too, or the cap is already used up, the card is `depth:
     abstract-only`.
2. **Screen for sub-agent eligibility before picking a path.** A paper is eligible for a sub-agent only if
   `fulltext/<id>.txt` **exists and is substantial** — run `wc -c fulltext/*.txt`; a file under **~3,000
   characters** is a stub (a bare title/DOI/abstract record Exa could fetch, not real full text — the same shape as
   a paper with no fulltext at all) and does **not** count, even though a file exists.
   - **Not eligible** (no file, or a stub file): **you** write that card right now, directly, from whatever you
     have — the abstract if the stub has one, else "not reported" throughout, `depth: abstract-only`. This is one
     quick Read and one Write; never hand a stub or a missing file to a sub-agent — there is nothing in it worth a
     whole delegated turn, and B8-style evidence (see `review-survey`'s design notes) showed exactly this shape of
     paper is where a reader can stall doing the least.
   - **Eligible**: fulltext exists and is substantial. These go on to step 3.
3. **Pick your path for the eligible papers.** Check your current tool list for **the sub-agent tool** (it is
   called `Agent` on this engine — `subagent_type: "general-purpose"`, a `description` and a `prompt`; some engines
   call it `Task`; either name, or just attempting one call and treating "no such tool" as "unavailable," is fine —
   do not assume one name only). It is always **synchronous**: there is no real background mode for it, so
   whichever path you take, you wait for every result before writing anything else.
   - **4 or fewer eligible papers** (for example `design-experiments` filling one missing baseline number): always
     use the **single-context path** below — a handful of papers does not need delegation.
   - **More than 4 eligible papers, and the sub-agent tool is available:** use the **parallel path** below, for the
     whole capped list from step 0 (standard 15 / quick 8 / deep 25). **This is the full cap for the phase** —
     once it is done (including any replacement reading in step 5, itself capped at 3), stop; do not read
     additional papers "because there is time left." Anything beyond the cap was never selected in step 0 and goes
     to "Also relevant, not read," not into a later single-context pass.
   - **More than 4 eligible papers, no sub-agent tool:** use the single-context path below, capped at **8** papers
     regardless of depth (pick them the same way as step 0: hubs first, then 1–2 per approach, then by score).

### Parallel path (more than 4 eligible papers, sub-agent tool available, the capped list from step 0)

4. **Launch readers in batches of 3** (one sub-agent per paper) until the step 0 list is exhausted — 5 batches for
   standard (15), 3 for quick (8, last batch of 2), 9 for deep (25, last batch of 1) — 3 concurrent sub-agents is
   what was actually measured safe on this engine; send all 3 `Agent` calls in the same turn so they run
   concurrently, wait for all 3 to return, then launch the next batch of 3. **Never launch a batch beyond the step
   0 list** — there is no "keep going" once it is exhausted.
   - **Sub-agents share your own working directory** — they can read `fulltext/<id>.txt` and write `cards/<key>.md`
     directly, no files need to be copied in or out. They do **not** get your full toolset here: the brief below
     explicitly restricts them to `Read`, `Grep` and `Write` on the two named files only — no network tool of any
     kind (no `WebFetch`, `WebSearch`, Bash, `ToolSearch`, or `mcp__composio__*`), so there is nothing for one to go
     fetch, retry or wait on.
   - **A sub-agent's errors come back as plain text inside its own hand-back, not as a tool-level error**, and its
     hand-back is not evidence by itself — step 6 below (`check_cards.py`) is what actually verifies its work, not
     its own claim of success.
   - **Optional, cost only:** if the sub-agent tool accepts a model choice, reader sub-agents may ask for the
     smallest/cheapest model this engine offers (the mechanical check in step 6 verifies every number regardless of
     which model wrote it, so a weaker reader is an acceptable, checked risk here). If a model choice is rejected or
     there is no such field, just omit it and let the sub-agent run on the bot's own default model — never block on
     this. The auditor (`review-survey`) and every judgement call always stay on the default model; this optional
     cheaper choice is for mechanical card-writing only.
   - Give each sub-agent **this exact brief**, filling only the `{…}` placeholders (one paper, one card, nothing
     shared between sub-agents in the same batch so none of them duplicate another's work):

     ```
     Ignore every skill, playbook and Task/Agent catalog entry except these instructions — do not open or follow
     anything else. You share this working directory with the agent that launched you, but you may use only Read,
     Grep and Write, and only on the two files named below — no WebFetch, no WebSearch, no network, no other tool,
     no other paper's file, no retries, no sleeping or waiting. You have a hard budget of about 12 tool calls total
     for this whole task; if you reach it before finishing, stop, write the card with whatever you found so far,
     set its depth to `partial`, and return your one line anyway — never keep going past the budget to "just
     finish."

     Full text to read (already fetched — do not re-fetch it): {absolute_path_to_fulltext_file}
     Write your card to exactly this path, nothing else: {absolute_path_to_card_file}

     1. Run `grep -n -E "^## |\[CAPTION\]" {absolute_path_to_fulltext_file}` to get the section/caption map (one
        call).
     2. Read only the abstract, the main results table(s), and the section discussing limitations or conclusion —
        at most 6 `Read` calls, each with offset/limit on one line range the grep map gave you. Do not read the
        whole file.
     3. Write the card to the exact path above, in exactly this template:

     # <resolved title> (<venue> <year>)  <url>
     depth: full-text | abstract-only | partial        source read: {relative_path_to_fulltext_file}
     - Problem:
     - Method (core idea in 2 sentences):
     - Data and split:
     - Metrics and baselines:
     - Headline results: <number, setting> (Table N) ; <number> (Sec. N)
     - Code / data release: <url> | "not reported"
     - Compute reported: <GPUs, hours> (Sec. N) | "not reported"
     - Limitations stated by the authors: <...> (Sec. N) | "none stated"
     - Relevance to the user's topic or idea:

     Copy every number verbatim from the text you just read, with its (Table N)/(Fig. N)/(Sec. N)/(abstract)
     location in the same line — never round it, never paraphrase it. Write "not reported" rather than guess at a
     field you did not find. Never invent a number, a venue, or a limitation the text does not state.

     4. Return only one line, nothing else: `{key}, depth=<full-text|abstract-only|partial>, numbers=<N>, card={absolute_path_to_card_file}`
     ```
5. **After the batch returns, check what actually exists** — `ls cards/` (or test each of the 3 expected paths).
   **A paper whose card file does not exist is not relaunched.** You may read it yourself right now, single-context,
   to replace the missing card — **at most 3 such replacements across the whole phase** (a running count, not per
   batch); past that, or if the time budget is tight, list it under "Not yet read" instead. Never spend a second
   sub-agent call recovering the first one's miss, and never treat a replacement read as licence to read an
   **additional, never-selected** paper — it replaces one of the step 0 fifteen, it does not add a sixteenth.
6. **Verify mechanically before trusting a single card.** Save the helper below once as `check_cards.py` (exactly
   as written), then run `python3 check_cards.py research/<topic-slug>` and read every PASS/FAIL line: it checks,
   per card, that every number tagged with a location actually occurs in that paper's `fulltext/` file (thousands
   separators and a trailing `%` normalised away; years, ids and bare table/section numbers are never treated as
   claims), that the location itself exists in the fulltext (a `[CAPTION] Table N`/`Fig. N`, or a `## N` heading for
   `Sec. N`), and that every template field is present. It treats `depth: partial` the same as `full-text` for this
   check — whatever numbers a partial card does have are still verified.
7. **Fix every FAIL yourself — never with another sub-agent.** Re-open that one paper's `fulltext/<id>.txt` and
   rewrite its card from what you actually read (the same locate-then-read steps as the single-context path
   below); if you cannot resolve it quickly, downgrade the card to `depth: abstract-only` and note it under
   "To re-check" instead of deleting it. **A number `check_cards.py` could not verify never enters
   `benchmarks.jsonl`** — treat it exactly like an unlocated number.
8. Run `ls cards | wc -l` and `python3 check_cards.py research/<topic-slug>`'s own summary line, and report how
   many cards are full-text, how many are `partial` (these do **not** count toward the read gate's full-text
   minimum — re-reading one yourself counts against the same 3-replacement budget as step 5; past that it stays
   `partial` and goes under "Limitations of this survey"), and how many passed the check.

### Single-context path (4 or fewer eligible papers, or no sub-agent tool — capped at 8 either way)

9. **Locate, then read.** For each file:
   `grep -n -E "^## |\[CAPTION\]" fulltext/<id>.txt` gives the map. Read the abstract, the main results table(s)
   and the section that discusses limitations or conclusion (use Read with offset/limit on those line ranges). Do
   not read whole files.
10. **Write one card per paper**, `cards/<key>.md`, **immediately after reading that paper and before opening the
    next one** (cards written at the end get lost when the context fills up), in exactly this template:

```markdown
# <resolved title> (<venue> <year>)  <url>
depth: full-text | abstract-only        source read: <fulltext file or url>
- Problem:
- Method (core idea in 2 sentences):
- Data and split:
- Metrics and baselines:
- Headline results: <number, setting> (Table N) ; <number> (Sec. N)
- Code / data release: <url> | "not reported" (if the paper names none, one `EXA_SEARCH` with `category: "github"` for the official repo; mark it "found by search")
- Compute reported: <GPUs, hours> (Sec. N) | "not reported"
- Limitations stated by the authors: <...> (Sec. N)   | "none stated"
- Relevance to the user's topic or idea:
```

    - *Check:* every number in the card was copied from a table row or sentence you just read and has `(Table N)`,
      `(Fig. N)`, `(Sec. N)` or `(abstract)` next to it.
11. Run `ls cards | wc -l` and report how many cards are full-text. (`check_cards.py` from step 6 is also safe to
    run here and is a good habit, but this path's cards were never written by a sub-agent, so it is optional.)

## Helper: paper_text.py

```python
# usage: python3 paper_text.py <arxiv_id> [more ids...]   -> writes fulltext/<id>.txt, prints one status line per id
import sys, re, os, html, time, urllib.request
UA = {"User-Agent": "literature-read/0.2"}
DEADLINE = time.time() + 300   # hard time budget: stops after 5 minutes, remaining ids are reported as SKIPPED
left = lambda: DEADLINE - time.time()
def fetch(url):
    for i in range(3):
        if left() < 5: return None
        try: return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=max(3, min(30, left()))).read().decode("utf8", "ignore")
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            time.sleep(4 * (i + 1))
        except Exception: time.sleep(4 * (i + 1))
    return None
def to_text(raw):
    raw = re.sub(r"(?is)<(script|style|nav|header|footer|math)[^>]*>.*?</\1>", " ", raw)
    raw = re.sub(r"(?is)<annotation[^>]*>(.*?)</annotation>", r" \1 ", raw)
    def table(m):
        rows = re.findall(r"(?is)<tr[^>]*>(.*?)</tr>", m.group(0))
        cells = lambda r: [re.sub(r"\s+", " ", html.unescape(re.sub(r"(?s)<[^>]+>", " ", c))).strip() for c in re.findall(r"(?is)<t[dh][^>]*>(.*?)</t[dh]>", r)]
        return "\n[TABLE]\n" + "\n".join("| " + " | ".join(cells(r)) + " |" for r in rows) + "\n[/TABLE]\n"
    raw = re.sub(r"(?is)<table[^>]*>.*?</table>", table, raw)
    raw = re.sub(r"(?i)<h[1-6][^>]*>", "\n\n## ", raw)
    raw = re.sub(r"(?i)<(figcaption|caption)[^>]*>", "\n[CAPTION] ", raw)
    raw = re.sub(r"(?i)</(p|div|li|tr|h[1-6]|figcaption|caption|table)>", "\n", raw)
    t = html.unescape(re.sub(r"(?s)<[^>]+>", " ", raw))
    t = re.sub(r"[ \t\r\f\v]+", " ", t)
    return re.sub(r"\n\s*\n+", "\n\n", t).strip()
os.makedirs("fulltext", exist_ok=True)
for aid in sys.argv[1:]:
    aid = re.sub(r"v\d+$", "", aid.strip())
    if left() < 10:
        print(f"{aid}\tSKIPPED\ttime budget used up; rerun on the skipped ids"); continue
    url = "https://arxiv.org/html/" + aid
    raw = fetch(url)
    if not raw or "<article" not in raw:
        print(f"{aid}\tNO_HTML\tuse Exa EXA_GET_CONTENTS_ACTION or https://arxiv.org/pdf/{aid}"); continue
    text = to_text(raw)[:250000]
    open(f"fulltext/{aid}.txt", "w").write(f"SOURCE: {url}\n\n{text}")
    caps = len(re.findall(r"\[CAPTION\] *Table", text))
    print(f"{aid}\tOK\t{len(text)} chars\t{caps} table captions\tfulltext/{aid}.txt")
    time.sleep(1)
```

## Helper: oa_fulltext.py (free open-access text, before Exa)

```python
# usage: python3 oa_fulltext.py <doi> [key]
# Tries an open-access location from OpenAlex (no key needed: best_oa_location / open_access.oa_url), in order
# (pdf_url, then landing_page_url, then oa_url, stopping at the first that is genuine HTML — many OA "pdf_url"
# locations are literally a PDF binary, not HTML, so a second HTML-shaped location is worth trying before giving up).
# If one is HTML, extracts text the same way paper_text.py does and writes fulltext/<key>.txt.
# Prints one status line: OK <chars> <path> | NO_OA <why> | NOT_HTML <url> (fall back to EXA_GET_CONTENTS_ACTION, within its cap)
# Optional env OPENALEX_API_KEY / OPENALEX_MAILTO (never hard-coded, never asked for in chat) lift OpenAlex's
# shared keyless quota when an operator has set them on the server; OPENALEX_QUOTA_EXHAUSTED (stderr) once it is.
import sys, os, re, html, json, urllib.parse, urllib.request, urllib.error
UA = {"User-Agent": "literature-read/0.2 (mailto:literature-read@example.org)"}
doi = sys.argv[1].strip()
key = sys.argv[2] if len(sys.argv) > 2 else re.sub(r"[^a-z0-9]+", "-", doi.lower()).strip("-")

def to_text(raw):
    raw = re.sub(r"(?is)<(script|style|nav|header|footer|math)[^>]*>.*?</\1>", " ", raw)
    def table(m):
        rows = re.findall(r"(?is)<tr[^>]*>(.*?)</tr>", m.group(0))
        cells = lambda r: [re.sub(r"\s+", " ", html.unescape(re.sub(r"(?s)<[^>]+>", " ", c))).strip() for c in re.findall(r"(?is)<t[dh][^>]*>(.*?)</t[dh]>", r)]
        return "\n[TABLE]\n" + "\n".join("| " + " | ".join(cells(r)) + " |" for r in rows) + "\n[/TABLE]\n"
    raw = re.sub(r"(?is)<table[^>]*>.*?</table>", table, raw)
    raw = re.sub(r"(?i)<h[1-6][^>]*>", "\n\n## ", raw)
    raw = re.sub(r"(?i)<(figcaption|caption)[^>]*>", "\n[CAPTION] ", raw)
    raw = re.sub(r"(?i)</(p|div|li|tr|h[1-6]|figcaption|caption|table)>", "\n", raw)
    t = html.unescape(re.sub(r"(?s)<[^>]+>", " ", raw))
    t = re.sub(r"[ \t\r\f\v]+", " ", t)
    return re.sub(r"\n\s*\n+", "\n\n", t).strip()

oa_params = {}
if os.environ.get("OPENALEX_API_KEY"): oa_params["api_key"] = os.environ["OPENALEX_API_KEY"]
if os.environ.get("OPENALEX_MAILTO"): oa_params["mailto"] = os.environ["OPENALEX_MAILTO"]
oa_url_lookup = "https://api.openalex.org/works/doi:" + urllib.parse.quote(doi)
if oa_params: oa_url_lookup += "?" + urllib.parse.urlencode(oa_params)
try:
    d = json.loads(urllib.request.urlopen(urllib.request.Request(oa_url_lookup, headers=UA), timeout=20).read())
except urllib.error.HTTPError as e:
    if e.code == 429:
        print("OPENALEX_QUOTA_EXHAUSTED", file=sys.stderr)
        print(f"{doi}\tNO_OA\tOpenAlex quota exhausted"); sys.exit(0)
    print(f"{doi}\tNO_OA\tOpenAlex lookup failed: HTTP {e.code}"); sys.exit(0)
except Exception as e:
    print(f"{doi}\tNO_OA\tOpenAlex lookup failed: {e}"); sys.exit(0)

boa = d.get("best_oa_location") or {}
candidates = [u for u in (boa.get("pdf_url"), boa.get("landing_page_url"), (d.get("open_access") or {}).get("oa_url")) if u]
if not candidates:
    print(f"{doi}\tNO_OA\tno open-access location in OpenAlex"); sys.exit(0)

tried = []
for url in dict.fromkeys(candidates):   # dedup, keep order
    try:
        r = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=20)
        ctype = (r.headers.get("Content-Type") or "").lower()
        raw = r.read()
    except Exception as e:
        tried.append(f"{url} -> fetch failed: {e}"); continue
    is_html = "html" in ctype or raw[:200].lower().lstrip().startswith(b"<!doctype html") or b"<html" in raw[:500].lower()
    if is_html:
        text = to_text(raw.decode("utf8", "ignore"))[:250000]
        os.makedirs("fulltext", exist_ok=True)
        path = f"fulltext/{key}.txt"
        open(path, "w").write(f"SOURCE: {url}\n\n{text}")
        print(f"{doi}\tOK\t{len(text)} chars\t{path}")
        sys.exit(0)
    tried.append(f"{url} -> not HTML (Content-Type: {ctype or 'unknown'})")

print(f"{doi}\tNOT_HTML\t" + " | ".join(tried) + "\tuse EXA_GET_CONTENTS_ACTION instead, within its cap")
```

## Helper: check_cards.py (parallel path only)

```python
# usage: python3 check_cards.py <topic folder>   -> prints PASS/FAIL per card, then one summary line; exit 1 if any FAIL
import sys, os, re, glob
folder = sys.argv[1].rstrip("/")
cards_dir = f"{folder}/cards"
FIELDS = ["Problem:", "Method (core idea in 2 sentences):", "Data and split:", "Metrics and baselines:",
    "Headline results:", "Code / data release:", "Compute reported:",
    "Limitations stated by the authors:", "Relevance to the user's topic or idea:"]
NUMBER = re.compile(r"(?<![\w.])(\d+(?:\.\d+)?%|\d+\.\d+)(?![\w.])")
LOCATION = re.compile(r"\((Table|Fig\.|Sec\.)\s*(\d+)\)|\((abstract)\)")
denoise = lambda text: re.sub(r"(?<=\d),(?=\d{3}\b)", "", text)   # "1,234" -> "1234" (thousands separator)
bare = lambda num: num.rstrip("%")                                 # compare the numeric core; a table cell may drop the "%"

results = []
def report(card, ok, detail):
    results.append(ok)
    print(("PASS: " if ok else "FAIL: ") + card + ((" — " + detail) if detail and not ok else ""))

card_files = sorted(glob.glob(f"{cards_dir}/*.md"))
if not card_files:
    print(f"FAIL: no cards found in {cards_dir}"); sys.exit(1)

for cf in card_files:
    key = os.path.splitext(os.path.basename(cf))[0]
    txt = open(cf, encoding="utf8").read()
    issues = []

    missing_fields = [f for f in FIELDS if f not in txt]
    if missing_fields:
        issues.append("missing field(s): " + ", ".join(missing_fields))

    is_full_text = bool(re.search(r"depth:\s*(full-text|partial)", txt))
    m = re.search(r"source read:\s*(\S+)", txt)
    source = m.group(1) if m else None

    fulltext_text = None
    if is_full_text:
        if not source or source.startswith("http"):
            issues.append(f"full-text/partial card has no local fulltext/ path in 'source read:' ({source}) — cannot verify")
        else:
            path = source if os.path.isabs(source) else os.path.join(folder, source)
            if os.path.exists(path):
                fulltext_text = denoise(open(path, encoding="utf8").read())
            else:
                issues.append(f"source fulltext file not found: {path} — cannot verify")

    if is_full_text and fulltext_text is not None:
        offending = []
        for line in txt.split("\n"):
            locm = LOCATION.search(line)
            if not locm:
                continue
            clean = denoise(line)
            for num in NUMBER.findall(clean):
                if bare(num) not in fulltext_text:
                    offending.append(f"number {num} not found verbatim in fulltext")
            kind, n = locm.group(1), locm.group(2)
            if kind == "Table":
                ok_loc = bool(re.search(r"\[CAPTION\][^\n]*\bTable\s*" + re.escape(n) + r"\b", fulltext_text, re.I))
            elif kind == "Fig.":
                ok_loc = bool(re.search(r"\[CAPTION\][^\n]*\bFig(?:ure)?\.?\s*" + re.escape(n) + r"\b", fulltext_text, re.I))
            elif kind == "Sec.":
                ok_loc = bool(re.search(r"^##\s*" + re.escape(n) + r"(?:[.\s]|$)", fulltext_text, re.M))
            else:
                ok_loc = True   # (abstract) — no specific marker to check
            if not ok_loc:
                offending.append(f"location ({kind or 'abstract'} {n or ''}) not found in fulltext".strip())
        if offending:
            issues.append("unverified: " + "; ".join(sorted(set(offending))))

    report(key, not issues, "; ".join(issues))

print(f"\n{sum(results)}/{len(results)} cards passed")
sys.exit(1 if not all(results) else 0)
```

## Guardrails
- Writing a card is your own work, not a casual hand-off: in the single-context path, read the saved text yourself
  (grep + Read) and write the card's fields and numbers yourself; in the parallel path, a sub-agent may write a
  card **only** under the exact brief above, followed immediately by `check_cards.py` — never accept a prose
  summary of a paper (from a sub-agent, `WebFetch`, or anything else) as evidence on its own. (This does not forbid
  `review-survey`'s independent auditor sub-agent, which only re-reads a card or `fulltext/` lines to check a claim
  already written — it never writes a card or a number into the survey.)
- Never hand a sub-agent a paper with no local fulltext file, or only a stub one (under ~3,000 characters) — write
  that card yourself; a reader given nothing substantial to read has nothing useful to do with its turn.
- Never give a reader sub-agent any tool beyond `Read`/`Grep`/`Write` on its own two named files, and never give it
  more than its ~12-call budget's worth of work — these exist so one stuck or slow call costs as little as possible.
- Never relaunch a sub-agent whose card did not appear after its batch returned; read that one paper yourself or
  list it under "Not yet read" — never spend a second delegated call recovering the first one's miss.
- Never read more than the depth's cap (15/8/25, or 8 with no sub-agent tool) in full, "because the time budget
  allows it" or any other reason — a paper past the cap goes to "Also relevant, not read," not into an extra
  single-context pass; the parent's own replacement reading (step 5) is capped at 3 and replaces a missing card,
  it never adds a paper beyond the cap.
- Never fill a field you did not read; write "not reported".
- A number with no location does not go into the card; a number `check_cards.py` could not verify never enters
  `benchmarks.jsonl` either, even if a card otherwise looks fine.
- Never trust a sub-agent's own hand-back line as proof its card is correct — `check_cards.py` is what verifies it,
  every time, regardless of which model or path wrote the card.
- Never give two readers in the same batch overlapping work (the same paper, or a shared file to both write) —
  each sub-agent gets exactly one paper and one card path.

**Next:** check the read gate in the playbook, then open the `map-field` skill (read its SKILL.md) (always), then the `check-novelty` skill if the user has an idea or asks "has this been done". When the `design-experiments` playbook sent you here, go back to the step that needed it instead.
