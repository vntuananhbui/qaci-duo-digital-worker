---
name: verify-citations
title: Verify citations against arXiv and CrossRef
description: Resolve each paper against arXiv and CrossRef, label it VERIFIED, SUSPICIOUS or NOT FOUND by title match, and write verified.jsonl with the registry's own metadata.
triggers: verify citations, check my references, does this paper exist, check venue
tags: research, citations, verification
license: Unspecified
author: QACI Duo
compatibility: Python 3 with network access to arXiv, CrossRef and OpenAlex
---

# Verify citations

## Inputs
`shortlist.jsonl`, a `.bib` file, or a pasted reference list.

## Procedure

1. Put the references into a JSON-lines file with at least `title` and, when known, `arxiv` or `doi` (copied from the search results). When checking a user's reference list, also copy the venue and year **as the user wrote them** into `claimed_venue` and `claimed_year`.
2. Save the helper below once as `verify.py` (exactly as written; do not rewrite it) and run `python3 verify.py shortlist.jsonl > verified.jsonl` **in the foreground** with a Bash timeout of at least 160000 ms (never as a background task). It batches every arXiv id (up to 50 per call, 1 request per ~3s — arXiv's own politeness limit, kept by batching harder rather than calling more often), resolves every other row through CrossRef and OpenAlex **concurrently** (a small thread pool; arXiv title search is the last resort only for a row with no arXiv id that CrossRef still could not confirm), and checks venue for every row that claims one plus the top 10 unclaimed by score — also concurrently. It finishes in well under 90s for 60–80 rows on a normal network (default deadline 150s) and marks any row it could not reach as LOOKUP FAILED.
   - **Rows left `LOOKUP FAILED`: never rerun the whole file.** `python3 verify.py verified.jsonl --only-failed > verified2.jsonl` rereads its own output, retries only the `LOOKUP FAILED` rows once, and reprints every row (retried or not). If any are still `LOOKUP FAILED` after that one retry, list them under "To re-check" and move on.
   - **VERIFIED**: title similarity ≥ 0.85. **SUSPICIOUS**: 0.6–0.85. **NOT FOUND**: no record. **LOOKUP FAILED**: the registry did not answer.
   - For papers that claim a venue, or that the registry only knows as a preprint, it asks OpenAlex for the peer-reviewed venue: `published_in`, `published_year`, and `venue_check` = MATCH / MISMATCH (status becomes `VERIFIED, VENUE MISMATCH`) / UNCONFIRMED. Use `published_in` as the venue when citing; a paper with no peer-reviewed venue on record is cited as arXiv.
3. **Venue still UNCONFIRMED and it matters** (a reference check, a paper summary, the venue of a key paper): one `EXA_SEARCH` per paper with the exact title and `includeDomains: ["openreview.net", "proceedings.neurips.cc", "papers.nips.cc", "proceedings.mlr.press", "openaccess.thecvf.com", "aclanthology.org", "dl.acm.org", "ieeexplore.ieee.org", "usenix.org", "ndss-symposium.org"]`, batched in one call. A hit on the venue's own site confirms the venue (record the URL); no hit leaves it "could not confirm", which is not the same as wrong.
4. SUSPICIOUS: open the URL once and decide by hand; record why. LOOKUP FAILED after the one `--only-failed` retry: list under "To re-check". Do not loop or sleep-wait beyond that one retry.
5. From now on use the `resolved_*` fields (title, authors, year, venue, url) for every citation.
   - *Check:* the counts line the helper prints is copied into `search_log.md`.

## Helper

```python
# usage: python3 verify.py shortlist.jsonl [seconds, default 150] > verified.jsonl   (summary counts go to stderr)
#        python3 verify.py verified.jsonl --only-failed [seconds, default 150] > verified.jsonl
#        (second form: rereads a previous run's own output, retries only its LOOKUP FAILED rows, reprints everyone)
# Each input line: {"title", optional "arxiv", "doi", and the venue/year the citation CLAIMS as "claimed_venue", "claimed_year"}
import sys, os, json, re, time, difflib, threading, urllib.parse, urllib.request, xml.etree.ElementTree as ET
from collections import Counter
from concurrent.futures import ThreadPoolExecutor, as_completed

UA = {"User-Agent": "literature-check/0.3"}
ONLY_FAILED = "--only-failed" in sys.argv
ARGS = [a for a in sys.argv[1:] if a != "--only-failed"]
DEADLINE = time.time() + (int(ARGS[1]) if len(ARGS) > 1 else 150)   # hard time budget in seconds (default 150s)
left = lambda: DEADLINE - time.time()
norm = lambda s: re.sub(r"[^a-z0-9 ]", "", re.sub(r"\s+", " ", (s or "").lower())).strip()
sim = lambda a, b: difflib.SequenceMatcher(None, norm(a), norm(b)).ratio()

def get(url):
    for i in range(3):
        if left() < 5: break
        try: return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=max(3, min(20, left()))).read()
        except urllib.error.HTTPError as e:
            if e.code in (404, 410): return None
            time.sleep(min(2 * (i + 1), max(0, left())))
        except Exception: time.sleep(min(2 * (i + 1), max(0, left())))
    raise RuntimeError("registry did not answer" if left() >= 5 else "time budget used up")
NS = {"a": "http://www.w3.org/2005/Atom"}

# arxiv.org asks for no more than ~1 request/3s; batch harder (id_list up to 50 per call) instead of calling more
# often, and share one lock/clock across every thread so id-batches and title-search fallbacks never overlap.
_arxiv_lock = threading.Lock()
_arxiv_next_ok = [0.0]
def arxiv_request(params):
    with _arxiv_lock:
        wait = _arxiv_next_ok[0] - time.time()
        if wait > 0: time.sleep(min(wait, max(0, left())))
        _arxiv_next_ok[0] = time.time() + 3
    data = get("https://export.arxiv.org/api/query?" + urllib.parse.urlencode(params))
    out = []
    for e in (ET.fromstring(data).findall("a:entry", NS) if data else []):
        t = e.find("a:title", NS)
        if t is None or not t.text or t.text.strip().lower() == "error": continue
        aid = re.sub(r"v\d+$", "", e.find("a:id", NS).text.rsplit("/abs/", 1)[-1])
        out.append({"title": " ".join(t.text.split()), "authors": [a.find("a:name", NS).text for a in e.findall("a:author", NS)][:6],
                    "year": int(e.find("a:published", NS).text[:4]), "venue": "arXiv", "arxiv": aid, "url": "https://arxiv.org/abs/" + aid})
    return out
def crossref_item(m):
    return {"title": (m.get("title") or [""])[0], "authors": [f"{a.get('given','')} {a.get('family','')}".strip() for a in m.get("author", [])][:6],
            "year": (m.get("issued", {}).get("date-parts") or [[None]])[0][0], "venue": (m.get("container-title") or [""])[0], "doi": m["DOI"], "url": "https://doi.org/" + m["DOI"]}

ALIASES = {"neurips": ["neural information processing systems", "nips"], "iclr": ["international conference on learning representations"],
    "icml": ["international conference on machine learning"], "cvpr": ["computer vision and pattern recognition"],
    "iccv": ["international conference on computer vision"], "eccv": ["european conference on computer vision"],
    "acl": ["association for computational linguistics"], "emnlp": ["empirical methods in natural language processing"],
    "naacl": ["north american chapter"], "aaai": ["aaai conference"], "ijcai": ["international joint conference on artificial intelligence"],
    "kdd": ["knowledge discovery and data mining"], "icse": ["international conference on software engineering"],
    "fse": ["foundations of software engineering"], "pldi": ["programming language design and implementation"],
    "usenix security": ["usenix security"], "ccs": ["computer and communications security"], "ndss": ["network and distributed system security"],
    "s&p": ["symposium on security and privacy"], "sp": ["symposium on security and privacy"], "aisec": ["artificial intelligence and security"],
    "miccai": ["medical image computing and computer assisted intervention"], "tmlr": ["transactions on machine learning research"]}
NONPEER = r"arxiv|biorxiv|medrxiv|repository|pubmed|zenodo|ssrn|semantic scholar|university|research square"
VENUE_SRC = {"openalex": True}
OA_PARAMS = {}
if os.environ.get("OPENALEX_API_KEY"): OA_PARAMS["api_key"] = os.environ["OPENALEX_API_KEY"]
if os.environ.get("OPENALEX_MAILTO"): OA_PARAMS["mailto"] = os.environ["OPENALEX_MAILTO"]
def venue_names(title, year=None, author=""):
    """Peer-reviewed venues and year for a title: OpenAlex (no key, small shared daily budget; switched off after
    a 429, with an optional OPENALEX_API_KEY/OPENALEX_MAILTO env var to lift that shared budget), then CrossRef."""
    ok_year = lambda y: not year or not y or abs(int(y) - int(year)) <= 1
    if VENUE_SRC["openalex"]:
        try:
            params = dict(OA_PARAMS, search=title[:250], per_page=5, select="title,publication_year,locations")
            d = urllib.request.urlopen(urllib.request.Request("https://api.openalex.org/works?" + urllib.parse.urlencode(
                params), headers=UA), timeout=max(3, min(15, left()))).read()
            for w in json.loads(d).get("results", []):
                if norm(title) == norm(w.get("title") or "") and ok_year(w.get("publication_year")):
                    names = [(l.get("source") or {}).get("display_name") or "" for l in w.get("locations", [])]
                    names = [n for n in dict.fromkeys(names) if n and not re.search(NONPEER, n, re.I)]
                    if names: return names, w.get("publication_year")
        except urllib.error.HTTPError as e:
            if e.code == 429:
                if VENUE_SRC["openalex"]: print("OPENALEX_QUOTA_EXHAUSTED", file=sys.stderr)
                VENUE_SRC["openalex"] = False
        except Exception: pass
    d = get("https://api.crossref.org/works?rows=5&select=title,container-title,issued,type&query.bibliographic=" + urllib.parse.quote((title[:300] + " " + author).strip()))
    for m in (json.loads(d)["message"]["items"] if d else []):
        y = (m.get("issued", {}).get("date-parts") or [[None]])[0][0]
        if norm(title) == norm((m.get("title") or [""])[0]) and ok_year(y) and m.get("container-title") and m.get("type") in ("proceedings-article", "journal-article"):
            return [m["container-title"][0]], y
    return None, None
def venue_matches(claimed, names):
    c = norm(claimed); keys = [k for k in ALIASES if re.search(r"\b" + re.escape(norm(k)) + r"\b", c)]
    for n in names:
        nn = norm(n)
        if c and (c in nn or nn in c): return True
        if any(a in nn for k in keys for a in ALIASES[k]) or any(re.search(r"\b" + re.escape(norm(k)) + r"\b", nn) for k in keys): return True
    return False

all_rows = [json.loads(l) for l in open(ARGS[0]) if l.strip()]
rows = [r for r in all_rows if r.get("status") == "LOOKUP FAILED"] if ONLY_FAILED else all_rows

# --- Step 1: every arXiv id in one or two batched calls (id_list up to 50), never one call per row -----------------
ids = sorted({re.sub(r"v\d+$", "", str(r["arxiv"])) for r in rows if r.get("arxiv")})
by_id = {}
for i in range(0, len(ids), 50):
    try:
        for c in arxiv_request({"id_list": ",".join(ids[i:i + 50]), "max_results": 50}): by_id[c["arxiv"]] = c
    except Exception: pass

# --- Step 2: resolve every row concurrently (CrossRef/OpenAlex/arXiv-title-search-as-last-resort) ------------------
def resolve_row(r):
    cands, err = [], None
    if left() < 10:
        r.update(status="LOOKUP FAILED", match=0, error="time budget used up; rerun with --only-failed")
        return r
    try:
        aid = re.sub(r"v\d+$", "", str(r.get("arxiv") or ""))
        if aid in by_id: cands.append(by_id[aid])
        if r.get("doi"):
            d = get("https://api.crossref.org/works/" + urllib.parse.quote(r["doi"]))
            if d: cands.append(crossref_item(json.loads(d)["message"]))
        if not cands or max(sim(r["title"], c["title"]) for c in cands) < 0.85:
            d = get("https://api.crossref.org/works?rows=3&query.bibliographic=" + urllib.parse.quote(r["title"][:300]))
            if d: cands += [crossref_item(m) for m in json.loads(d)["message"]["items"] if m.get("title")]
        if not aid and not any(norm(r["title"]) == norm(c["title"]) for c in cands):
            # last resort only, for rows with no arXiv id that CrossRef still could not confirm exactly
            cands += arxiv_request({"search_query": 'ti:"' + re.sub(r'["]', "", r["title"][:200]) + '"', "max_results": 3})
    except Exception as e:
        err = str(e)[:100]
    best = max(cands, key=lambda c: (round(sim(r["title"], c["title"]), 2), norm(r["title"]) == norm(c["title"]), c.get("venue") != "arXiv"), default=None)
    s = sim(r["title"], best["title"]) if best else 0
    r["status"] = "VERIFIED" if s >= 0.85 else "SUSPICIOUS" if s >= 0.6 else ("LOOKUP FAILED" if err else "NOT FOUND")
    r["match"] = round(s, 2)
    if err: r["error"] = err
    if best and s >= 0.6: r.update({"resolved_" + k: v for k, v in best.items()})
    return r

with ThreadPoolExecutor(max_workers=6) as pool:
    for _ in as_completed([pool.submit(resolve_row, r) for r in rows]): pass

# --- Step 3: venue checks, concurrently, only for rows that claim a venue or are the top 10 by score ---------------
verified_rows = [r for r in rows if r["status"] == "VERIFIED"]
claims_venue = [r for r in verified_rows if r.get("claimed_venue")]
top_unclaimed = sorted([r for r in verified_rows if not r.get("claimed_venue") and r.get("resolved_venue") in ("arXiv", "", None)],
                       key=lambda r: -(r.get("score") or 0))[:10]
venue_rows = claims_venue + top_unclaimed

def check_venue(r):
    if left() < 5: return
    try:
        names, vyear = venue_names(r["resolved_title"], r.get("resolved_year"), ((r.get("resolved_authors") or [""])[0].split() or [""])[-1])
    except Exception:
        names, vyear = None, None
    if names: r["published_in"] = names; r["published_year"] = vyear
    if r.get("claimed_venue"):
        if not names: r["venue_check"] = "UNCONFIRMED (no peer-reviewed venue found in OpenAlex/CrossRef" + ("" if VENUE_SRC["openalex"] else "; OpenAlex quota used up") + ")"
        elif venue_matches(r["claimed_venue"], names) and (not r.get("claimed_year") or not vyear or abs(int(r["claimed_year"]) - int(vyear)) <= 1):
            r["venue_check"] = "MATCH"
        else:
            r["venue_check"] = f"MISMATCH: record says {names[0]} {vyear or ''}".strip(); r["status"] = "VERIFIED, VENUE MISMATCH"

if venue_rows:
    with ThreadPoolExecutor(max_workers=6) as pool:
        for _ in as_completed([pool.submit(check_venue, r) for r in venue_rows]): pass

for r in all_rows:
    print(json.dumps(r, ensure_ascii=False))
c = Counter(r["status"] for r in all_rows)
print("counts: " + ", ".join(f"{k} {c[k]}" for k in ("VERIFIED", "VERIFIED, VENUE MISMATCH", "SUSPICIOUS", "NOT FOUND", "LOOKUP FAILED")), file=sys.stderr)
```

## Guardrails
- Never silently replace a NOT FOUND entry. You may suggest the closest real paper as "possibly intended: …" only after it is itself VERIFIED, and label it as a suggestion.
- Report a venue as wrong only when `venue_check` says MISMATCH; UNCONFIRMED means "could not confirm", not "wrong".
- Never cite a SUSPICIOUS or LOOKUP FAILED paper as fact.
- Never rerun the whole file to chase a handful of `LOOKUP FAILED` rows; `--only-failed` exists exactly for that, once.

**Next:** open the `snowball-citations` skill (read its SKILL.md) now to add backward and forward citation
coverage, then `read-paper` (survey: top 6–8 VERIFIED by score; novelty: closest 4–5, now including anything
snowballing verified). Do not write the answer yet. When the `design-experiments` playbook sent you here, go
back to the step that needed it instead — skip snowballing; design-experiments only needs the verified papers.
