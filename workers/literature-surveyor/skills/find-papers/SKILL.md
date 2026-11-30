---
name: find-papers
title: Find papers for a research question
description: One pipeline script's subcommands — collect, shortlist, prepare (snowball/verify/reading/fetch), cards-check, refs, check — that do every mechanical step of a literature search, screening, snowballing, full-text fetch, card verification and survey-skeleton build.
triggers: find papers, search the literature, query plan, shortlist papers
tags: research, literature, search
license: Unspecified
author: QACI Duo
compatibility: Python 3 with network access; Exa app connection optional, for what OpenAlex/arXiv/S2 cannot do
---

# Find papers

`survey-literature`'s step 0 extracts the helper below to `_tools/survey_pipeline.py` once per topic; every other
survey skill (`verify-citations`, `snowball-citations`, `read-paper`, `review-survey`) calls its subcommands rather
than carrying its own copy. `design-experiments`' narrow use (fill one missing baseline) is 3 calls: `collect` (the
2–4 queries that define the baseline), `prepare verify <a small picked-rows file>`, `prepare fetch <arxiv ids>` —
then read the fetched text yourself, single-context (4 or fewer papers never need a reader sub-agent).

## Inputs
`queries.txt` (one query per line, 3–8 words, no near-duplicates — see `survey-literature`'s step 0a for the
angle/cap guidance); the topic's `contract.md` if one exists (year scope, sub-questions); depth (`quick`/
`standard`/`deep`, default `standard`).

## Procedure

Every subcommand is one `Bash` call, run from `research/<topic-slug>/`, with a hard network deadline (never hangs)
and its own phase-timing logged to `search_log.md` automatically:

| Subcommand | Does | Reads | Writes |
|---|---|---|---|
| `collect queries.txt [depth]` | OpenAlex (auto Semantic Scholar fallback on quota) + arXiv for every query; merges `candidates_exa.jsonl` if present; flags rows outside `contract.md`'s year scope | `queries.txt`, `contract.md`, `candidates_exa.jsonl`? | `candidates_merged.jsonl`; prints the numbered compact list + `BACKEND STATUS:` |
| `shortlist decisions.txt [--append]` | builds/extends the shortlist from compact decision lines (`n score reason≤8words`) | `decisions.txt`, `candidates_merged.jsonl` | `shortlist.jsonl` |
| `prepare snowball [depth]` | verifies the shortlist; snowballs backward+forward from the top seeds; merges new candidates against the shortlist | `shortlist.jsonl` | `verified.jsonl`, `snowball.jsonl`, `hubs.jsonl`, `candidates_merged.jsonl`; prints the new compact list |
| `prepare verify <file> [out] [--append\|--retry-failed]` | standalone verify of any rows file (no snowball/fetch) — `design-experiments`'s path, and the one way to retry only `LOOKUP FAILED` rows (never the whole file) | `<file>` | `verified.jsonl` (or `out`) |
| `prepare reading [depth]` | verifies newly-shortlisted rows; picks the capped reading set (hubs first, then 1–2/sub-question, then score); fetches every full text | `shortlist.jsonl`, `verified.jsonl`, `hubs.jsonl`, `contract.md` | `fulltext/*.txt`; appends to `verified.jsonl`; prints the list with byte size + sub-agent eligibility |
| `prepare fetch <id\|doi>...` | standalone full-text fetch (arXiv HTML, else OpenAlex open-access) | — | `fulltext/*.txt`; prints status + eligibility |
| `cards-check` | card-vs-fulltext number/location check | `cards/*.md`, `fulltext/*.txt` | PASS/FAIL per card; `cards_digest.md` |
| `refs [topic] [--novelty]` | References + "Also relevant, not read" blocks; survey skeleton (first run only — never overwrites) | `verified.jsonl`, `shortlist.jsonl`, `cards/` | `refs_block.md`; `survey/SURVEY.md` skeleton |
| `check [novelty] [depth]` | SCORECARD + GATES against `contract.md`'s thresholds; phase-budget `OVER BUDGET` guidance | `survey/SURVEY.md`, `verified.jsonl`, `cards/`, `contract.md`, `search_log.md` | prints PASS/FAIL/SCORECARD/GATES/PHASE_TIME lines, exit 1 on any failure |

OpenAlex/Semantic Scholar/arXiv need no key; an operator may set `OPENALEX_API_KEY`/`OPENALEX_MAILTO` in the bot's
own environment to lift OpenAlex's shared quota — never ask the owner for one in chat. A failed or empty backend
is reported in `BACKEND STATUS:`/stderr, never silently treated as "nothing exists" — the next backend (or Exa,
within `survey-literature`'s caps) is tried instead.

## Helper: survey_pipeline.py

```python
# file: survey_pipeline.py
# usage: python3 survey_pipeline.py <subcommand> [args...]
#   collect <queries.txt> [depth]          search OpenAlex(+S2 fallback)+arXiv for every query line, merge with
#                                           candidates_exa.jsonl (if present), apply contract.md's year scope,
#                                           print a numbered compact candidate list (cap 120/60/120) + BACKEND STATUS.
#   shortlist <decisions.txt> [--append]   build/append shortlist.jsonl from compact decision lines
#                                           ("n score reason<=8 words"), against the last candidates_merged.jsonl.
#   prepare snowball [depth]               verify shortlist.jsonl -> verified.jsonl; pick seeds; snowball
#                                           (OpenAlex->S2); merge new candidates vs shortlist.jsonl; print a
#                                           compact list for one more screening pass. Write decisions, then run
#                                           `shortlist <file> --append`.
#   prepare reading [depth]                verify only shortlist rows not yet in verified.jsonl; pick the capped
#                                           reading set (hubs first, 1-2/sub-question, then score); fetch full
#                                           texts; print the reading list with file sizes and sub-agent eligibility.
#   prepare verify <file.jsonl>            standalone verify of any rows file -> verified.jsonl (no snowball/fetch;
#                                           used by design-experiments' narrow path and internally by `prepare reading`).
#   prepare fetch <id-or-doi> [more...]     standalone full-text fetch for given arXiv ids / DOIs -> fulltext/*.txt,
#                                           prints OK/NO_HTML/NO_OA + eligibility (used by design-experiments too).
#   cards-check                            check_cards.py's number/location check over cards/ + write cards_digest.md
#   refs                                   write refs_block.md (References + Also relevant, not read) and a
#                                           survey/SURVEY.md skeleton (headings, Method counts, refs blocks, Files)
#   check [novelty]                        SCORECARD + GATES (contract.md thresholds) + phase-budget check,
#                                           prints "OVER BUDGET: ..." guidance when a phase is over 150% of budget
#
# Every subcommand logs its own PHASE <name> START/END lines to search_log.md automatically (no separate
# phase-timing calls needed). Safe to re-run: every write is either an overwrite of a derived file or an
# explicit --append; nothing here hangs (every network call has a hard deadline).
#
# Optional env vars (never hard-coded, never asked for in chat): OPENALEX_API_KEY, OPENALEX_MAILTO.
import sys, os, re, io, json, time, glob, html, difflib, threading, unicodedata
import urllib.parse, urllib.request, urllib.error
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed

UA = {"User-Agent": "survey-pipeline/1.0 (mailto:survey-pipeline@example.org)"}
OA_PARAMS = {}
if os.environ.get("OPENALEX_API_KEY"): OA_PARAMS["api_key"] = os.environ["OPENALEX_API_KEY"]
if os.environ.get("OPENALEX_MAILTO"): OA_PARAMS["mailto"] = os.environ["OPENALEX_MAILTO"]

norm = lambda s: re.sub(r"[^a-z0-9 ]", "", re.sub(r"\s+", " ", unicodedata.normalize("NFKD", s or "").lower())).strip()
sim = lambda a, b: difflib.SequenceMatcher(None, norm(a), norm(b)).ratio()
words = lambda s: {w for w in re.split(r"[^a-z0-9]+", (s or "").lower()) if len(w) > 3}

DEPTH_CAPS = {
    "quick":    {"candidates": 60, "shortlist": 20, "seeds": 4, "read": 8},
    "standard": {"candidates": 120, "shortlist": 40, "seeds": 6, "read": 15},
    "deep":     {"candidates": 120, "shortlist": 40, "seeds": 8, "read": 25},
}
PHASE_BUDGET_MIN = {
    "quick":    {"search": 12, "reading": 10, "map": 6, "audit": 10},
    "standard": {"search": 12, "reading": 10, "map": 6, "audit": 10},
    "deep":     {"search": 18, "reading": 15, "map": 8, "audit": 12},
}
STUB_CHARS = 3000

# --------------------------------------------------------------------------------------------------------------
# Phase timing: every subcommand call logs its own START/END to search_log.md -- mechanical, never a free note.
SUBCOMMAND_PHASE = {
    "collect": "search", "shortlist": "search", "prepare-snowball": "search", "prepare-verify": "search",
    "prepare-reading": "reading", "prepare-fetch": "reading", "cards-check": "reading",
    "refs": "map", "check": "audit",
}

def log_line(line):
    with open("search_log.md", "a", encoding="utf8") as f:
        f.write(line.rstrip("\n") + "\n")

class Phase:
    def __init__(self, name):
        self.name = name
        self.t0 = time.time()
    def __enter__(self):
        log_line(f"PHASE {self.name} START {self.t0:.0f}")
        return self
    def __exit__(self, *exc):
        now = time.time()
        elapsed = (now - self.t0) / 60
        log_line(f"PHASE {self.name} END {now:.0f} elapsed={elapsed:.1f}min")
        return False

def phase_elapsed_minutes(name, text=None):
    """Sum of (end-start) minutes across every START/END pair logged for this phase name."""
    text = text if text is not None else (open("search_log.md", encoding="utf8").read() if os.path.exists("search_log.md") else "")
    starts = [int(x) for x in re.findall(rf"PHASE {re.escape(name)} START (\d+)", text)]
    ends = [int(x) for x in re.findall(rf"PHASE {re.escape(name)} END (\d+)", text)]
    total = 0.0
    for s, e in zip(starts, ends):
        total += max(0.0, (e - s) / 60)
    return total

def total_elapsed_minutes():
    text = open("search_log.md", encoding="utf8").read() if os.path.exists("search_log.md") else ""
    starts = [int(x) for x in re.findall(r"PHASE \S+ START (\d+)", text)]
    return round((time.time() - min(starts)) / 60, 1) if starts else 0.0

# --------------------------------------------------------------------------------------------------------------
# contract.md reader (sub-questions, year scope, gate thresholds, allowed exceptions)

DEFAULT_GATES = {"refs_verified_pct": 100.0, "numbers_located_pct": 95.0, "hubs_uncovered_max": 0.0,
    "claims_not_supported_max": 0.0, "sub_question_min_cards": 2.0, "coverage_listed_pct": 90.0}

def read_contract(path="contract.md"):
    text = open(path, encoding="utf8").read() if os.path.exists(path) else ""
    out = {"text": text, "subqs": [], "year_min": None, "year_max": None, "exceptions": [], "gates": dict(DEFAULT_GATES)}
    def block(name):
        m = re.search(rf"^#{{1,3}}\s*{name}.*?\n(.*?)(?=\n#{{1,3}}\s|\Z)", text, re.S | re.M)
        return m.group(1) if m else ""
    out["subqs"] = [l.strip().lstrip("-").strip() for l in block("Sub-questions").splitlines() if l.strip().startswith("-")]
    for line in block("Scope years").splitlines():
        km = re.match(r"\s*-?\s*year_(min|max)\s*:\s*(\d{4})\b", line.strip(), re.I)
        if km:
            out["year_min" if km.group(1).lower() == "min" else "year_max"] = int(km.group(2))
    out["exceptions"] = [norm(l.strip().lstrip("-").strip()) for l in block("Allowed exceptions").splitlines() if l.strip().startswith("-")]
    for line in block("Hard thresholds").splitlines():
        kv = re.match(r"\s*-?\s*([a-z_]+)\s*:\s*([0-9.]+)\s*$", line.strip(), re.I)
        if kv and kv.group(1).lower() in DEFAULT_GATES:
            out["gates"][kv.group(1).lower()] = float(kv.group(2))
    return out

def scope_year(r):
    """Year used for scope: the earlier of the registry year and the arXiv posting year (a 2023 preprint
    published at a 2024 venue counts as 2023)."""
    ys = []
    try:
        if r.get("year"): ys.append(int(r.get("year")))
    except (TypeError, ValueError): pass
    m = re.match(r"(\d{2})(\d{2})\.\d{4,5}", str(r.get("resolved_arxiv") or r.get("arxiv") or ""))
    if m and 1 <= int(m.group(2)) <= 12: ys.append(2000 + int(m.group(1)))
    return min(ys) if ys else None

def in_scope_year(y, contract):
    if not y: return True
    if contract["year_min"] and y < contract["year_min"]: return False
    if contract["year_max"] and y > contract["year_max"]: return False
    return True

# --------------------------------------------------------------------------------------------------------------
# Network helpers shared by search/verify/snowball

def http_get(url, deadline, headers=UA):
    while True:
        left = deadline - time.time()
        if left < 5: raise RuntimeError("time budget used up")
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=max(3, min(20, left))).read()
        except urllib.error.HTTPError as e:
            if e.code in (404, 410): return None
            if e.code == 429: raise
            time.sleep(min(2, max(0, deadline - time.time())))
        except Exception:
            time.sleep(min(2, max(0, deadline - time.time())))

_arxiv_lock = threading.Lock()
_arxiv_next_ok = [0.0]
def arxiv_request(params, deadline):
    with _arxiv_lock:
        wait = _arxiv_next_ok[0] - time.time()
        if wait > 0: time.sleep(min(wait, max(0, deadline - time.time())))
        _arxiv_next_ok[0] = time.time() + 3
    try:
        data = http_get("https://export.arxiv.org/api/query?" + urllib.parse.urlencode(params), deadline)
    except Exception:
        return []
    out = []
    ns = {"a": "http://www.w3.org/2005/Atom"}
    for e in (ET.fromstring(data).findall("a:entry", ns) if data else []):
        t = e.find("a:title", ns)
        if t is None or not t.text or t.text.strip().lower() == "error": continue
        aid = re.sub(r"v\d+$", "", e.find("a:id", ns).text.rsplit("/abs/", 1)[-1])
        out.append({"title": " ".join(t.text.split()),
            "authors": [a.find("a:name", ns).text for a in e.findall("a:author", ns)][:6],
            "year": int(e.find("a:published", ns).text[:4]), "venue": "arXiv", "arxiv": aid,
            "url": "https://arxiv.org/abs/" + aid,
            "abstract": " ".join((e.find("a:summary", ns).text or "").split())[:600]})
    return out

def crossref_item(m):
    return {"title": (m.get("title") or [""])[0],
        "authors": [f"{a.get('given','')} {a.get('family','')}".strip() for a in m.get("author", [])][:6],
        "year": (m.get("issued", {}).get("date-parts") or [[None]])[0][0],
        "venue": (m.get("container-title") or [""])[0], "doi": m["DOI"], "url": "https://doi.org/" + m["DOI"]}

# --------------------------------------------------------------------------------------------------------------
# Search: OpenAlex first, Semantic Scholar fallback (both free, no key)

def oa_reconstruct(inv):
    if not inv: return ""
    pos = {}
    for word, idxs in inv.items():
        for i in idxs: pos[i] = word
    return " ".join(pos[i] for i in sorted(pos))[:600]

def openalex_search(query, n, deadline):
    params = dict(OA_PARAMS, search=query, per_page=n,
        select="id,title,authorships,publication_year,doi,cited_by_count,locations,abstract_inverted_index")
    url = "https://api.openalex.org/works?" + urllib.parse.urlencode(params)
    try:
        data = json.loads(http_get(url, deadline) or b"{}")
    except urllib.error.HTTPError as e:
        if e.code == 429:
            print("OPENALEX_QUOTA_EXHAUSTED", file=sys.stderr)
            return None
        raise
    out = []
    for w in data.get("results", []):
        arx = None
        for loc in w.get("locations") or []:
            m = re.search(r"arxiv\.org/(?:abs|pdf)/([0-9]{4}\.[0-9]{4,5})",
                          (loc.get("landing_page_url") or "") + " " + (loc.get("pdf_url") or ""))
            if m: arx = m.group(1); break
        doi = (w.get("doi") or "").replace("https://doi.org/", "") or None
        authors = [a.get("author", {}).get("display_name") for a in (w.get("authorships") or [])]
        out.append({"title": w.get("title"), "authors": [a for a in authors if a][:6], "year": w.get("publication_year"),
            "arxiv": arx, "doi": doi, "cited_by": w.get("cited_by_count") or 0,
            "url": ("https://arxiv.org/abs/" + arx) if arx else ("https://doi.org/" + doi if doi else w.get("id")),
            "abstract": oa_reconstruct(w.get("abstract_inverted_index")), "found_by": query, "backend": "openalex"})
    return out

def semanticscholar_search(query, n, deadline):
    url = "https://api.semanticscholar.org/graph/v1/paper/search?" + urllib.parse.urlencode(
        {"query": query, "limit": min(n, 100), "fields": "title,year,externalIds,citationCount,authors,abstract"})
    data = None
    for attempt in range(4):
        left = deadline - time.time()
        if left < 5: break
        try:
            data = json.loads(urllib.request.urlopen(urllib.request.Request(url, headers=UA),
                                                       timeout=min(20, max(3, left))).read())
            break
        except urllib.error.HTTPError as e:
            if e.code != 429: raise
            time.sleep(min(4 * (attempt + 1), max(0, deadline - time.time())))
        except Exception:
            time.sleep(min(2, max(0, deadline - time.time())))
    if data is None:
        print("SEMANTICSCHOLAR_RATE_LIMITED", file=sys.stderr)
        return "RATE_LIMITED"
    out = []
    for p in data.get("data", []):
        ext = p.get("externalIds") or {}
        arx, doi = ext.get("ArXiv"), ext.get("DOI")
        authors = [a.get("name") for a in (p.get("authors") or [])]
        out.append({"title": p.get("title"), "authors": [a for a in authors if a][:6], "year": p.get("year"),
            "arxiv": arx, "doi": doi, "cited_by": p.get("citationCount") or 0,
            "url": ("https://arxiv.org/abs/" + arx) if arx else ("https://doi.org/" + doi if doi else None),
            "abstract": (p.get("abstract") or "")[:600], "found_by": query, "backend": "semanticscholar"})
    return out

def free_search(query, n, deadline, backend_status):
    """OpenAlex -> Semantic Scholar fallback. Updates backend_status in place."""
    results = None
    if os.environ.get("SURVEY_FORCE_NO_OPENALEX") != "1":
        try:
            results = openalex_search(query, n, deadline)
        except Exception:
            results = None
    if results is None:
        backend_status["openalex"] = ("quota", backend_status.get("openalex", ("quota", 0))[1])
        time.sleep(0.3)
        s2 = semanticscholar_search(query, n, deadline)
        rate_limited = s2 == "RATE_LIMITED"
        results = [] if rate_limited else s2
        st, cnt = backend_status.get("semanticscholar", ("ok", 0))
        backend_status["semanticscholar"] = (("error" if rate_limited and cnt == 0 else st) if not results else "ok", cnt + len(results))
    else:
        st, cnt = backend_status.get("openalex", ("ok", 0))
        backend_status["openalex"] = ("ok", cnt + len(results))
    arx = []
    try:
        arx = arxiv_request({"search_query": "all:" + query, "max_results": max(10, n), "sortBy": "relevance"}, deadline)
        for r in arx: r.setdefault("found_by", query)
        st, cnt = backend_status.get("arxiv", ("ok", 0))
        backend_status["arxiv"] = ("ok" if arx or st == "ok" else st, cnt + len(arx))
    except Exception:
        pass
    return (results or []) + arx

# --------------------------------------------------------------------------------------------------------------
# Merge / screen (dedup, cap, numbered compact list; decisions -> shortlist.jsonl)

def row_key(r):
    doi = (r.get("doi") or "").lower().strip()
    arx = re.sub(r"v\d+$", "", str(r.get("arxiv") or ""))
    if not arx:
        m = re.match(r"10\.48550/arxiv\.(.+)$", doi)
        if m: arx = re.sub(r"v\d+$", "", m.group(1))
    return ("arxiv:" + arx) if arx else ("doi:" + doi) if doi else ("title:" + norm(r.get("title")))

def read_jsonl(path):
    if not os.path.exists(path): return []
    out = []
    for line in open(path, encoding="utf8"):
        line = line.strip()
        if not line: continue
        try: out.append(json.loads(line))
        except Exception: continue
    return out

def write_jsonl(path, rows, mode="w"):
    with open(path, mode, encoding="utf8") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")

def merge_candidates(sources, cap, seen_file, contract):
    """sources: list of (src_label, list[dict]) already fetched (free backends) plus any file paths (candidates_exa.jsonl)."""
    already = set()
    if seen_file and os.path.exists(seen_file):
        for r in read_jsonl(seen_file):
            already.add(row_key(r))
    seen, order = {}, []
    for src, rows in sources:
        for r in rows:
            if not r.get("title"): continue
            key = row_key(r)
            if key in already: continue
            if key in seen:
                m = seen[key]
                m["cited_by"] = max(m.get("cited_by") or 0, r.get("cited_by") or 0)
                if src not in m["sources"]: m["sources"].append(src)
                if not m.get("arxiv") and r.get("arxiv"): m["arxiv"] = r.get("arxiv")
                if not m.get("doi") and r.get("doi"): m["doi"] = r.get("doi")
                if not m.get("abstract") and r.get("abstract"): m["abstract"] = r.get("abstract")
                fb, nfb = m.get("found_by") or "", r.get("found_by") or ""
                if nfb and nfb not in fb: m["found_by"] = (fb + " | " + nfb).strip(" |")
            else:
                r = dict(r); r["sources"] = [src]; seen[key] = r; order.append(key)
    merged = [seen[k] for k in order]
    for r in merged:
        r["in_scope"] = in_scope_year(scope_year(r), contract)
    if cap and len(merged) > cap:
        merged.sort(key=lambda r: (-len(r.get("sources", [])), -(r.get("cited_by") or 0)))
        merged = merged[:cap]
    write_jsonl("candidates_merged.jsonl", [dict(r, n=i) for i, r in enumerate(merged, 1)])
    return merged

def print_compact_list(merged):
    for i, r in enumerate(merged, 1):
        title = (r.get("title") or "")[:90]
        flag = "" if r.get("in_scope", True) else " OUT-OF-SCOPE-YEAR"
        print(f"{i} | {r.get('year', '?')} | {r.get('cited_by', 0) or 0} | {title} | {','.join(r.get('sources', []))}{flag}")

def apply_decisions(decisions_file, merged_file, cap, append):
    merged = {r["n"]: r for r in read_jsonl(merged_file)}
    kept = {}
    for line in open(decisions_file, encoding="utf8"):
        line = line.strip()
        if not line or line.startswith("#"): continue
        parts = line.split(None, 2)
        if len(parts) < 2: continue
        try: n = int(parts[0])
        except ValueError: continue
        if n not in merged: continue
        score = int(parts[1]) if parts[1].isdigit() else 3
        reason = parts[2] if len(parts) > 2 else ""
        kept[n] = (score, reason)
    shortlist = []
    for n, (score, reason) in kept.items():
        row = dict(merged[n]); row.pop("n", None)
        row["score"] = score; row["keep_reason"] = reason
        if row.get("in_scope") is False: row["scope_exception"] = True
        shortlist.append(row)
    shortlist.sort(key=lambda r: -(r.get("score") or 0))
    truncated = 0
    if cap and len(shortlist) > cap:
        truncated = len(shortlist) - cap
        shortlist = shortlist[:cap]
    write_jsonl("shortlist.jsonl", shortlist, "a" if append else "w")
    dropped = sorted((r for n, r in merged.items() if n not in kept), key=lambda r: -(r.get("cited_by") or 0))
    print(f"kept {len(shortlist)} / merged {len(merged)} -> shortlist.jsonl" +
          (f" ({truncated} lower-score kept rows truncated by cap)" if truncated else ""), file=sys.stderr)
    print("highest-cited dropped (one Method sentence for these; the rest need only the count):", file=sys.stderr)
    for r in dropped[:10]:
        print(f"  n={r.get('n')} cited_by={r.get('cited_by', 0) or 0} {str(r.get('title'))[:80]}", file=sys.stderr)
    exc = [r for r in shortlist if r.get("scope_exception")]
    if exc:
        print(f"{len(exc)} kept row(s) are outside the year scope and are recorded as scope exceptions automatically "
              "(no contract.md edit, no re-collect; keep these to a handful of foundational papers):", file=sys.stderr)
        for r in exc[:8]: print(f"  {r.get('year')} {str(r.get('title'))[:80]}", file=sys.stderr)
    if append:
        print("next: `prepare reading <depth>` verifies these new rows itself; do not run `prepare verify` by hand", file=sys.stderr)

# --------------------------------------------------------------------------------------------------------------
# Verify (arXiv/CrossRef/OpenAlex resolution, venue check)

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
_VENUE_SRC = {"openalex": True}

def venue_names(title, year, author, deadline):
    ok_year = lambda y: not year or not y or abs(int(y) - int(year)) <= 1
    if _VENUE_SRC["openalex"]:
        try:
            params = dict(OA_PARAMS, search=title[:250], per_page=5, select="title,publication_year,locations")
            d = json.loads(http_get("https://api.openalex.org/works?" + urllib.parse.urlencode(params), deadline) or b"{}")
            for w in d.get("results", []):
                if norm(title) == norm(w.get("title") or "") and ok_year(w.get("publication_year")):
                    names = [(l.get("source") or {}).get("display_name") or "" for l in w.get("locations", [])]
                    names = [n for n in dict.fromkeys(names) if n and not re.search(NONPEER, n, re.I)]
                    if names: return names, w.get("publication_year")
        except urllib.error.HTTPError as e:
            if e.code == 429:
                print("OPENALEX_QUOTA_EXHAUSTED", file=sys.stderr)
                _VENUE_SRC["openalex"] = False
        except Exception:
            pass
    try:
        d = http_get("https://api.crossref.org/works?rows=5&select=title,container-title,issued,type&query.bibliographic=" +
                      urllib.parse.quote((title[:300] + " " + author).strip()), deadline)
        for m in (json.loads(d)["message"]["items"] if d else []):
            y = (m.get("issued", {}).get("date-parts") or [[None]])[0][0]
            if norm(title) == norm((m.get("title") or [""])[0]) and ok_year(y) and m.get("container-title") and m.get("type") in ("proceedings-article", "journal-article"):
                return [m["container-title"][0]], y
    except Exception:
        pass
    return None, None

def venue_matches(claimed, names):
    c = norm(claimed); keys = [k for k in ALIASES if re.search(r"\b" + re.escape(norm(k)) + r"\b", c)]
    for n in names:
        nn = norm(n)
        if c and (c in nn or nn in c): return True
        if any(a in nn for k in keys for a in ALIASES[k]) or any(re.search(r"\b" + re.escape(norm(k)) + r"\b", nn) for k in keys): return True
    return False

def verify_rows(rows, seconds=150):
    deadline = time.time() + seconds
    ids = sorted({re.sub(r"v\d+$", "", str(r["arxiv"])) for r in rows if r.get("arxiv")})
    by_id = {}
    for i in range(0, len(ids), 50):
        for c in arxiv_request({"id_list": ",".join(ids[i:i + 50]), "max_results": 50}, deadline):
            by_id[c["arxiv"]] = c

    def resolve_row(r):
        cands, err = [], None
        if deadline - time.time() < 10:
            r.update(status="LOOKUP FAILED", match=0, error="time budget used up; rerun --only-failed")
            return r
        try:
            aid = re.sub(r"v\d+$", "", str(r.get("arxiv") or ""))
            if aid in by_id: cands.append(by_id[aid])
            if r.get("doi"):
                d = http_get("https://api.crossref.org/works/" + urllib.parse.quote(r["doi"]), deadline)
                if d: cands.append(crossref_item(json.loads(d)["message"]))
            if not cands or max(sim(r["title"], c["title"]) for c in cands) < 0.85:
                d = http_get("https://api.crossref.org/works?rows=3&query.bibliographic=" + urllib.parse.quote(r["title"][:300]), deadline)
                if d: cands += [crossref_item(m) for m in json.loads(d)["message"]["items"] if m.get("title")]
            if not aid and not any(norm(r["title"]) == norm(c["title"]) for c in cands):
                cands += arxiv_request({"search_query": 'ti:"' + re.sub(r'["]', "", r["title"][:200]) + '"', "max_results": 3}, deadline)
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
        rows = [f.result() for f in as_completed([pool.submit(resolve_row, r) for r in rows])]

    verified_rows = [r for r in rows if r["status"] == "VERIFIED"]
    claims_venue = [r for r in verified_rows if r.get("claimed_venue")]
    top_unclaimed = sorted([r for r in verified_rows if not r.get("claimed_venue") and r.get("resolved_venue") in ("arXiv", "", None)],
                           key=lambda r: -(r.get("score") or 0))[:10]
    venue_rows = claims_venue + top_unclaimed

    def check_venue(r):
        if deadline - time.time() < 5: return
        try:
            names, vyear = venue_names(r["resolved_title"], r.get("resolved_year"),
                                        ((r.get("resolved_authors") or [""])[0].split() or [""])[-1], deadline)
        except Exception:
            names, vyear = None, None
        if names: r["published_in"] = names; r["published_year"] = vyear
        if r.get("claimed_venue"):
            if not names:
                r["venue_check"] = "UNCONFIRMED (no peer-reviewed venue found" + ("" if _VENUE_SRC["openalex"] else "; OpenAlex quota used up") + ")"
            elif venue_matches(r["claimed_venue"], names) and (not r.get("claimed_year") or not vyear or abs(int(r["claimed_year"]) - int(vyear)) <= 1):
                r["venue_check"] = "MATCH"
            else:
                r["venue_check"] = f"MISMATCH: record says {names[0]} {vyear or ''}".strip()
                r["status"] = "VERIFIED, VENUE MISMATCH"

    if venue_rows:
        with ThreadPoolExecutor(max_workers=6) as pool:
            for _ in as_completed([pool.submit(check_venue, r) for r in venue_rows]): pass
    return rows

# --------------------------------------------------------------------------------------------------------------
# Snowball (backward + forward citation search, OpenAlex -> Semantic Scholar fallback)

def cid_of(title, arx, doi):
    arx = re.sub(r"v\d+$", "", str(arx or ""))
    return ("arxiv:" + arx) if arx else ("doi:" + str(doi).lower()) if doi else ("title:" + norm(title))

API = "https://api.openalex.org/works"
SEL = "id,title,publication_year,doi,cited_by_count,locations,type"

def oa_row(w, how, seed):
    arx = None
    for l in w.get("locations") or []:
        m = re.search(r"arxiv\.org/(?:abs|pdf)/([0-9]{4}\.[0-9]{4,5})", (l.get("landing_page_url") or "") + " " + (l.get("pdf_url") or ""))
        if m: arx = m.group(1); break
    doi = (w.get("doi") or "").replace("https://doi.org/", "") or None
    return {"title": w.get("title"), "year": w.get("publication_year"), "arxiv": arx, "doi": doi,
        "cited_by": w.get("cited_by_count") or 0,
        "url": ("https://arxiv.org/abs/" + arx) if arx else ("https://doi.org/" + doi if doi else w["id"]),
        "found_by": f"snowball:{how}:{seed}"}

def oa_get(url, deadline):
    try:
        d = http_get(url, deadline)
        return json.loads(d) if d else None
    except urllib.error.HTTPError as e:
        if e.code == 429: return "QUOTA"
        return None
    except Exception:
        return None

def oa_snowball(seed, key, deadline):
    doi = seed.get("resolved_doi") or seed.get("doi"); arx = seed.get("resolved_arxiv") or seed.get("arxiv")
    params = dict(OA_PARAMS, select="id,referenced_works")
    w = oa_get(f"{API}/doi:{urllib.parse.quote(doi)}?" + urllib.parse.urlencode(params), deadline) if doi else None
    if not isinstance(w, dict) and arx:
        w = oa_get(f"{API}/doi:10.48550/arxiv.{arx}?" + urllib.parse.urlencode(params), deadline)
    if w == "QUOTA": return "quota", None
    if not isinstance(w, dict):
        d = oa_get(API + "?" + urllib.parse.urlencode(dict(OA_PARAMS, search=(seed.get("resolved_title") or seed["title"])[:250], per_page=3, select="id,title,referenced_works")), deadline)
        if d == "QUOTA": return "quota", None
        hit = [x for x in (d or {}).get("results", []) if norm(x.get("title")) == norm(seed.get("resolved_title") or seed["title"])]
        w = hit[0] if hit else None
    if not w: return None, None
    oid = w["id"].rsplit("/", 1)[-1]; refs = [x.rsplit("/", 1)[-1] for x in w.get("referenced_works", [])][:200]
    found, nb, nf = {}, 0, 0
    for i in range(0, len(refs), 50):
        d = oa_get(API + "?" + urllib.parse.urlencode(dict(OA_PARAMS, filter="openalex:" + "|".join(refs[i:i + 50]), per_page=50, select=SEL)), deadline)
        if d == "QUOTA": return "quota", found or None
        for x in (d or {}).get("results", []) if isinstance(d, dict) else []:
            r = oa_row(x, "cited-by-seed", key); found[cid_of(r["title"], r["arxiv"], r["doi"])] = (r, "backward"); nb += 1
    d = oa_get(API + "?" + urllib.parse.urlencode(dict(OA_PARAMS, **{"filter": "cites:" + oid, "sort": "cited_by_count:desc", "per_page": 25, "select": SEL})), deadline)
    if d == "QUOTA": return "quota", found or None
    for n, x in enumerate((d or {}).get("results", []) if isinstance(d, dict) else []):
        r = oa_row(x, "cites-seed", key); found[cid_of(r["title"], r["arxiv"], r["doi"])] = (r, "forward-" + str(n)); nf += 1
    return (nb, nf), found

def s2_get(url, deadline):
    for i in range(4):
        left = deadline - time.time()
        if left < 5: return "RATE_LIMITED"
        try:
            return json.loads(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=max(3, min(20, left))).read())
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            if e.code == 429: time.sleep(min(4 * (i + 1), max(0, left))); continue
            return None
        except Exception:
            time.sleep(min(3 * (i + 1), max(0, left)))
    return "RATE_LIMITED"

def s2_pid(seed):
    arx = re.sub(r"v\d+$", "", str(seed.get("resolved_arxiv") or seed.get("arxiv") or ""))
    doi = seed.get("resolved_doi") or seed.get("doi")
    if arx: return "arXiv:" + arx
    if doi: return "DOI:" + doi
    return None

def s2_row(p, how, seed):
    ext = p.get("externalIds") or {}
    arx, doi = ext.get("ArXiv"), ext.get("DOI")
    return {"title": p.get("title"), "year": p.get("year"), "arxiv": arx, "doi": doi, "cited_by": p.get("citationCount") or 0,
        "url": ("https://arxiv.org/abs/" + arx) if arx else ("https://doi.org/" + doi if doi else None), "found_by": f"snowball:{how}:{seed}"}

def s2_snowball(seed, key, deadline):
    pid = s2_pid(seed)
    if not pid: return (0, 0, {})
    found, nb, nf = {}, 0, 0
    d = s2_get(f"https://api.semanticscholar.org/graph/v1/paper/{pid}/references?" +
               urllib.parse.urlencode({"fields": "title,year,externalIds,citationCount", "limit": 200}), deadline)
    if d == "RATE_LIMITED": return "rate_limited"
    for item in (d or {}).get("data", []) if isinstance(d, dict) else []:
        p = item.get("citedPaper") or {}
        if not p.get("title"): continue
        r = s2_row(p, "cited-by-seed", key); found[cid_of(r["title"], r["arxiv"], r["doi"])] = (r, "backward"); nb += 1
    time.sleep(0.5)
    d2 = s2_get(f"https://api.semanticscholar.org/graph/v1/paper/{pid}/citations?" +
                urllib.parse.urlencode({"fields": "title,year,externalIds,citationCount", "limit": 100}), deadline)
    if d2 == "RATE_LIMITED": return (nb, 0, found) if found else "rate_limited"
    citing = [item.get("citingPaper") or {} for item in ((d2 or {}).get("data", []) if isinstance(d2, dict) else [])]
    citing = sorted([p for p in citing if p.get("title")], key=lambda p: -(p.get("citationCount") or 0))
    for n, p in enumerate(citing):
        r = s2_row(p, "cites-seed", key); found[cid_of(r["title"], r["arxiv"], r["doi"])] = (r, "forward-" + str(n)); nf += 1
    return (nb, nf, found)

def snowball(verified_rows, n_seeds, seconds=240):
    deadline = time.time() + seconds
    have = {norm(r.get("resolved_title") or r.get("title")) for r in verified_rows}
    seeds = sorted([r for r in verified_rows if str(r.get("status", "")).startswith("VERIFIED")],
                   key=lambda r: -(r.get("score") or 0))[:n_seeds]
    cand, links, top_citing, log = {}, defaultdict(set), set(), []
    openalex_dead = os.environ.get("SURVEY_FORCE_NO_OPENALEX") == "1"
    s2_dead = False
    for s in seeds:
        key = s.get("key") or norm(s.get("title"))[:30]
        if deadline - time.time() < 15: log.append(f"{key}: SKIPPED (time budget)"); continue
        backend, nb, nf, found = None, 0, 0, {}
        if not openalex_dead:
            result, data = oa_snowball(s, key, deadline)
            if result == "quota":
                openalex_dead = True
                print("OPENALEX_QUOTA_EXHAUSTED", file=sys.stderr)
                if data: backend, nb, nf, found = "openalex(partial)", 0, 0, data
            elif result is None:
                log.append(f"{key}: not in OpenAlex")
            else:
                backend, (nb, nf), found = "openalex", result, data
        if backend is None and not s2_dead:
            s2result = s2_snowball(s, key, deadline)
            if s2result == "rate_limited":
                s2_dead = True
                print("SEMANTICSCHOLAR_RATE_LIMITED", file=sys.stderr)
            else:
                nb, nf, found = s2result
                backend = "semanticscholar" if (nb or nf) else backend
        if backend is None:
            log.append(f"{key}: both backends unavailable or seed not found"); continue
        for cid, (r, how) in found.items():
            cand.setdefault(cid, r); links[cid].add(key)
            if how.startswith("forward-") and int(how.split("-")[1]) < 5: top_citing.add(cid)
        log.append(f"{key} [{backend}]: {nb} references, {nf} citing")
        time.sleep(0.2)
    kept = [dict(c, seeds=sorted(links[i]), n_seeds=len(links[i])) for i, c in cand.items()
            if c["title"] and norm(c["title"]) not in have and (len(links[i]) >= 2 or i in top_citing)]
    kept.sort(key=lambda c: (-c["n_seeds"], -c["cited_by"]))
    return kept[:60], seeds, len(cand), log

# --------------------------------------------------------------------------------------------------------------
# Full text fetch (arXiv HTML; open-access HTML fallback via OpenAlex)

def html_to_text(raw):
    raw = re.sub(r"(?is)<(script|style|nav|header|footer|math)[^>]*>.*?</\1>", " ", raw)
    raw = re.sub(r"(?is)<annotation[^>]*>(.*?)</annotation>", r" \1 ", raw)
    def table(m):
        rows = re.findall(r"(?is)<tr[^>]*>(.*?)</tr>", m.group(0))
        cells = lambda r: [re.sub(r"\s+", " ", html.unescape(re.sub(r"(?s)<[^>]+>", " ", c))).strip()
                           for c in re.findall(r"(?is)<t[dh][^>]*>(.*?)</t[dh]>", r)]
        return "\n[TABLE]\n" + "\n".join("| " + " | ".join(cells(r)) + " |" for r in rows) + "\n[/TABLE]\n"
    raw = re.sub(r"(?is)<table[^>]*>.*?</table>", table, raw)
    raw = re.sub(r"(?i)<h[1-6][^>]*>", "\n\n## ", raw)
    raw = re.sub(r"(?i)<(figcaption|caption)[^>]*>", "\n[CAPTION] ", raw)
    raw = re.sub(r"(?i)</(p|div|li|tr|h[1-6]|figcaption|caption|table)>", "\n", raw)
    t = html.unescape(re.sub(r"(?s)<[^>]+>", " ", raw))
    t = re.sub(r"[ \t\r\f\v]+", " ", t)
    return re.sub(r"\n\s*\n+", "\n\n", t).strip()

def fetch_arxiv_fulltext(aid, deadline):
    aid = re.sub(r"v\d+$", "", aid.strip())
    url = "https://arxiv.org/html/" + aid
    try:
        raw = http_get(url, deadline)
    except Exception:
        raw = None
    if not raw or b"<article" not in raw:
        return "NO_HTML", None
    text = html_to_text(raw.decode("utf8", "ignore"))[:250000]
    os.makedirs("fulltext", exist_ok=True)
    path = f"fulltext/{aid}.txt"
    open(path, "w", encoding="utf8").write(f"SOURCE: {url}\n\n{text}")
    return "OK", path

def fetch_oa_fulltext(doi, key, deadline):
    oa_params = dict(OA_PARAMS)
    url = "https://api.openalex.org/works/doi:" + urllib.parse.quote(doi)
    if oa_params: url += "?" + urllib.parse.urlencode(oa_params)
    try:
        d = json.loads(http_get(url, deadline) or b"{}")
    except urllib.error.HTTPError as e:
        if e.code == 429:
            print("OPENALEX_QUOTA_EXHAUSTED", file=sys.stderr)
            return "NO_OA", None, "OpenAlex quota exhausted"
        return "NO_OA", None, f"OpenAlex lookup failed: HTTP {e.code}"
    except Exception as e:
        return "NO_OA", None, f"OpenAlex lookup failed: {e}"
    boa = d.get("best_oa_location") or {}
    candidates = [u for u in (boa.get("pdf_url"), boa.get("landing_page_url"), (d.get("open_access") or {}).get("oa_url")) if u]
    if not candidates:
        return "NO_OA", None, "no open-access location in OpenAlex"
    tried = []
    for u in dict.fromkeys(candidates):
        try:
            r = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=20)
            ctype = (r.headers.get("Content-Type") or "").lower()
            raw = r.read()
        except Exception as e:
            tried.append(f"{u} -> fetch failed: {e}"); continue
        is_html = "html" in ctype or raw[:200].lower().lstrip().startswith(b"<!doctype html") or b"<html" in raw[:500].lower()
        if is_html:
            text = html_to_text(raw.decode("utf8", "ignore"))[:250000]
            os.makedirs("fulltext", exist_ok=True)
            path = f"fulltext/{key}.txt"
            open(path, "w", encoding="utf8").write(f"SOURCE: {u}\n\n{text}")
            return "OK", path, None
        tried.append(f"{u} -> not HTML ({ctype or 'unknown'})")
    return "NOT_HTML", None, " | ".join(tried)

def eligibility(path):
    if not path or not os.path.exists(path): return False
    return os.path.getsize(path) >= STUB_CHARS

# --------------------------------------------------------------------------------------------------------------
# cards-check (card-vs-fulltext number/location verification) + cards_digest.md

FIELDS = ["Problem:", "Method (core idea in 2 sentences):", "Data and split:", "Metrics and baselines:",
    "Headline results:", "Code / data release:", "Compute reported:",
    "Limitations stated by the authors:", "Relevance to the user's topic or idea:"]
NUMBER = re.compile(r"(?<![\w.])(\d+(?:\.\d+)?%|\d+\.\d+)(?![\w.])")
LOCATION = re.compile(r"\((Table|Fig\.|Sec\.)\s*(\d+)\)|\((abstract)\)")
denoise = lambda text: re.sub(r"(?<=\d),(?=\d{3}\b)", "", text)
bare = lambda num: num.rstrip("%")

def check_cards(folder="."):
    cards_dir = os.path.join(folder, "cards")
    card_files = sorted(glob.glob(f"{cards_dir}/*.md"))
    results = []
    if not card_files:
        print(f"FAIL: no cards found in {cards_dir}")
        return 1
    for cf in card_files:
        key = os.path.splitext(os.path.basename(cf))[0]
        txt = open(cf, encoding="utf8").read()
        issues = []
        missing_fields = [f for f in FIELDS if f not in txt and not (f.startswith("Method") and re.search(r"Method[^\n:]*:", txt))]
        if missing_fields: issues.append("missing field(s): " + ", ".join(missing_fields))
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
                if not locm: continue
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
                    ok_loc = True
                if not ok_loc:
                    offending.append(f"location ({kind or 'abstract'} {n or ''}) not found in fulltext".strip())
            if offending: issues.append("unverified: " + "; ".join(sorted(set(offending))))
        ok = not issues
        results.append(ok)
        print(("PASS: " if ok else "FAIL: ") + key + ((" — " + "; ".join(issues)) if issues else ""))
    print(f"\n{sum(results)}/{len(results)} cards passed")
    # cards_digest.md: title + the four clustering/gap fields from every card, one file, no re-Read needed
    digest_fields = ["- Problem:", "- Method (core idea", "- Headline results:", "- Limitations stated by the authors:"]
    with open("cards_digest.md", "w", encoding="utf8") as out:
        for cf in card_files:
            for line in open(cf, encoding="utf8"):
                if line.startswith("# ") or any(line.strip().startswith(f) for f in digest_fields):
                    out.write(line if line.endswith("\n") else line + "\n")
    print(f"cards_digest.md written from {len(card_files)} cards", file=sys.stderr)
    return 0 if all(results) else 1

# --------------------------------------------------------------------------------------------------------------
# refs (References + Also relevant blocks) + SURVEY.md skeleton

SURVEY_SECTIONS = ["Scope and definitions", "Method", "Taxonomy", "Approaches", "Key papers, close-read",
    "Evaluation practice", "Trends", "Where the evidence agrees, conflicts, or is missing",
    "Open problems", "Overlap with your idea", "Handoff to experiment design",
    "Limitations of this survey", "References", "To re-check", "Files"]

def fmt_link(r):
    arx = r.get("resolved_arxiv") or r.get("arxiv")
    doi = r.get("resolved_doi") or r.get("doi")
    if arx: return f"https://arxiv.org/abs/{arx}"
    if doi: return f"https://doi.org/{doi}"
    return r.get("resolved_url") or r.get("url") or ""

def refs_blocks(folder="."):
    verified = [r for r in read_jsonl(f"{folder}/verified.jsonl") if str(r.get("status", "")).startswith("VERIFIED")]
    shortlist = read_jsonl(f"{folder}/shortlist.jsonl")
    screened_in = {row_key(r): r for r in shortlist}
    cards_dir = f"{folder}/cards"
    card_titles = []
    for cf in sorted(glob.glob(f"{cards_dir}/*.md")) if os.path.isdir(cards_dir) else []:
        card_titles.append(norm(open(cf, encoding="utf8").readline()))

    def has_card(title):
        nt = norm(title)
        return any(nt and (nt in ct or ct in nt) for ct in card_titles)

    read_rows, not_read_rows, not_screened = [], [], 0
    for r in verified:
        short = screened_in.get(row_key(r))
        if short is None:
            not_screened += 1; continue
        title = " ".join(str(r.get("resolved_title") or r.get("title") or "").split())
        (read_rows if has_card(title) else not_read_rows).append(r if has_card(title) else (r, short))
    buf = io.StringIO()
    buf.write("### References\n")
    for i, r in enumerate(read_rows, 1):
        title = " ".join(str(r.get("resolved_title") or r.get("title") or "").split())
        authors = ", ".join(r.get("resolved_authors") or r.get("authors") or []) or "authors not reported"
        venue = (r.get("published_in") or [r.get("resolved_venue")] or ["arXiv"])[0] or "arXiv"
        year = r.get("published_year") or r.get("resolved_year") or r.get("year") or "n.d."
        buf.write(f"{i}. **{title}** — {authors} ({venue} {year}) — {fmt_link(r)}\n")
    if not read_rows: buf.write("(no full-text-read VERIFIED paper yet)\n")
    buf.write("\n**Also relevant, not read:**\n")
    if not not_read_rows:
        buf.write("None — every VERIFIED, screened-in paper was read.\n")
    for r, short in not_read_rows:
        title = " ".join(str(r.get("resolved_title") or r.get("title") or "").split())
        year = r.get("published_year") or r.get("resolved_year") or r.get("year") or "n.d."
        reason = (short.get("keep_reason") or "screened in; not read").strip()
        buf.write(f"- **{title}** ({year}) — {fmt_link(r)} — {reason}\n")
    listed_now = norm(buf.getvalue())
    extra_hubs = [h for h in read_jsonl(f"{folder}/hubs.jsonl")
                  if norm(h.get("title")) and norm(h.get("title")) not in listed_now and not has_card(h.get("title") or "")]
    for h in extra_hubs:
        link = ("https://arxiv.org/abs/" + str(h["arxiv"])) if h.get("arxiv") else (("https://doi.org/" + str(h["doi"])) if h.get("doi") else "no link")
        buf.write(f"- **{' '.join(str(h.get('title')).split())}** ({h.get('year') or 'n.d.'}) — {link} — "
                  f"cited by {h.get('n_seeds', 3)} of the seed papers (shared background or benchmark); not screened in, not read\n")
    summary = (f"{len(read_rows)} read + {len(not_read_rows)} not-read = {len(read_rows) + len(not_read_rows)} "
               f"screened-in VERIFIED papers covered; {not_screened} VERIFIED row(s) never screened in (omitted from both blocks).")
    return buf.getvalue(), summary, read_rows, not_read_rows

def backend_status_line(folder="."):
    log = open(f"{folder}/search_log.md", encoding="utf8").read() if os.path.exists(f"{folder}/search_log.md") else ""
    m = re.search(r"BACKEND STATUS:\s*(.+)", log)
    return m.group(1).strip() if m else "(none logged)"

def write_skeleton(folder, topic, refs_text, summary, novelty=False):
    counts_line = backend_status_line(folder)
    files = sorted(os.listdir(folder)) if os.path.isdir(folder) else []
    body = f"""## {topic}
<Three sentences: main approaches, best current results, biggest gap{" or the novelty verdict" if novelty else ""}.>

### Scope and definitions
<TODO: what is in/out of scope; key terms; years covered.>

### Method
Backend status: {counts_line}
{summary}

### Taxonomy
<TODO: one or two sentences — the organising principle behind Approaches.>

### Approaches
| Approach | Core idea | Representative papers | Strength | Known limitation |
|---|---|---|---|---|
<TODO>

### Key papers, close-read
<TODO: one entry per card — title (venue year, link): problem, method, headline result (Table X), limitation (Sec. Y).>

### Evaluation practice
<TODO>

### Trends
<TODO>

### Where the evidence agrees, conflicts, or is missing
<TODO>

### Open problems
<TODO>

### Overlap with your idea
<TODO: only if the owner gave an idea — verdict, closest paper, axis comparison.>

### Handoff to experiment design
<TODO: numbers to beat, standard protocol, 2-4 testable gaps.>

### Limitations of this survey
<TODO>

{refs_text}
### To re-check
<TODO>

### Files
{chr(10).join("- " + f for f in files)}
"""
    os.makedirs(f"{folder}/survey", exist_ok=True)
    path = f"{folder}/survey/SURVEY.md"
    if not os.path.exists(path):
        open(path, "w", encoding="utf8").write(body)
        return path, True
    return path, False

# --------------------------------------------------------------------------------------------------------------
# check (SCORECARD + GATES + phase-budget guidance) -- merges check_survey.py's logic

def run_check(folder=".", mode="survey", depth="standard"):
    contract = read_contract(f"{folder}/contract.md")
    survey_path = f"{folder}/survey/SURVEY.md"
    survey = open(survey_path, encoding="utf8").read() if os.path.exists(survey_path) else None
    results = []
    def check(name, ok, detail=""):
        results.append(ok)
        print(("PASS: " if ok else "FAIL: ") + name + ((" — " + detail) if detail and not ok else ""))
    if survey is None:
        print(f"FAIL: survey file exists — {survey_path} not found")
        return 1

    heads = [(m.start(), m.group(1).strip()) for m in re.finditer(r"^#{2,3}\s+(.+?)\s*$", survey, re.M)]
    present = {h for _, h in heads}
    missing = [h for h in SURVEY_SECTIONS if h not in present and not (mode != "novelty" and h == "Overlap with your idea")]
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

    NUMBER_RE = re.compile(r"(?<![\w.])(\d+(?:\.\d+)?%|\d+\.\d+)(?![\w.])")
    LOCATION_RE = re.compile(r"(?:Table|Tab\.|Fig\.|Figure|Sec\.|Section|Appendix|§)\s*[0-9A-Z]|abstract", re.I)
    ARXIVID = re.compile(r"\b\d{4}\.\d{4,5}\b")
    ref_pos = re.search(r"^#{2,3}\s+References\s*$", survey, re.M)
    scan_region = survey[:ref_pos.start()] if ref_pos else survey
    unlocated, scanned_numbers = [], 0
    for line in scan_region.split("\n"):
        if re.search(r"snowball:|found\s+\d+\s*→|→\s*\d+", line): continue
        clean = ARXIVID.sub("ARXIVID", line)
        if NUMBER_RE.search(clean):
            scanned_numbers += 1
            if not LOCATION_RE.search(clean): unlocated.append(line.strip()[:100])
    check("every result number carries a location marker", not unlocated,
          f"{len(unlocated)} line(s) carry a number but no Table/Fig./Sec./abstract location. DO: for each line below, copy the "
          "location from that paper's card, or delete the number: " + " | ".join(unlocated[:12]))

    cards_dir = f"{folder}/cards"
    card_files = sorted(glob.glob(f"{cards_dir}/*.md")) if os.path.isdir(cards_dir) else []
    card_titles, card_bodies, full_text = [], [], 0
    for cf in card_files:
        txt = open(cf, encoding="utf8").read()
        card_titles.append(norm(txt.split("\n", 1)[0]))
        card_bodies.append(txt.lower())
        if re.search(r"depth:\s*(full-text|partial)", txt): full_text += 1
    abstract_only_cards = len(card_files) - full_text
    min_cards = 4 if mode == "novelty" else 6
    check(f"full-text cards >= {min_cards}", full_text >= min_cards, f"found {full_text}")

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
        card_ids = {re.sub(r"[^0-9]", "", os.path.basename(cf)) for cf in card_files}
        rep_ids = {re.sub(r"[^0-9]", "", i) for i in re.findall(r"\d{4}\.\d{4,5}", reps)}
        norm_bodies = [norm(b) for b in card_bodies]
        named = any(rt and (any(rt in ct or ct in rt for ct in card_titles) or any(rt in nb for nb in norm_bodies))
                    for rt in [norm(re.sub(r"\(.*?\)", "", t)) for t in re.split(r",|;", reps) if t.strip()])
        if rep_titles and not (named or (rep_ids & card_ids)):
            missing_appr.append(name)
    check("every approach in the table has >=1 card", len(appr_rows) > 0 and not missing_appr,
          "no table rows found" if not appr_rows else "no card for: " + ", ".join(missing_appr) +
          ". DO: in the 'Representative papers' cell name at least one paper you carded, with its arXiv id")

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
        check("every snowball hub (>=3 seeds) is carded or listed", not uncovered_hubs, "missing: " + "; ".join(uncovered_hubs) +
              ". DO: add one line per missing hub under 'Also relevant, not read' (title, year, why it is background)")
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

    search_log = open(f"{folder}/search_log.md", encoding="utf8").read() if os.path.exists(f"{folder}/search_log.md") else ""
    exa_m = re.search(r"exa_searches:\s*(\d+)\s*/\s*(\d+)", search_log)
    exc_m = re.search(r"exa_contents:\s*(\d+)\s*/\s*(\d+)", search_log)
    exa_searches = f"{exa_m.group(1)}/{exa_m.group(2)}" if exa_m else "0/0 (not used)"
    exa_contents = f"{exc_m.group(1)}/{exc_m.group(2)}" if exc_m else "0/0 (not used)"

    scorecard = (f"SCORECARD checks_passed={sum(results)}/{len(results)} fulltext_cards={full_text} "
        f"refs={len(ref_items)} refs_verified={len(ref_items) - len(bad_refs)} "
        f"numbers_located={scanned_numbers - len(unlocated)}/{scanned_numbers} "
        f"hubs_covered={(str(hubs_covered) + '/' + str(hubs_total)) if hubs_total is not None else 'n/a'} "
        f"newest_year={newest if newest else 'unknown'} abstract_only_claims={abstract_only_cards} "
        f"exa_searches={exa_searches} exa_contents={exa_contents}")
    print(scorecard)

    gate_cfg = contract["gates"]
    refs_verified_pct = 100.0 if not ref_items else 100.0 * (len(ref_items) - len(bad_refs)) / len(ref_items)
    numbers_located_pct = 100.0 if not scanned_numbers else 100.0 * (scanned_numbers - len(unlocated)) / scanned_numbers
    hubs_uncovered_n = len(uncovered_hubs) if hubs_total is not None else 0
    audit_claims = open(f"{folder}/audit_claims.md", encoding="utf8").read() if os.path.exists(f"{folder}/audit_claims.md") else ""
    claims_not_supported_n = len(re.findall(r"not supported", audit_claims, re.I))

    failing_subqs = []
    for sq in contract["subqs"]:
        kws = words(sq)
        if not kws: continue
        matching = sum(1 for body in card_bodies if kws & words(body))
        covered = bool(kws & words(survey))
        if matching < gate_cfg["sub_question_min_cards"] or not covered:
            failing_subqs.append(sq[:60])

    shortlist = read_jsonl(f"{folder}/shortlist.jsonl")
    screened_in_keys = {row_key(r) for r in shortlist}
    screened_in_verified = [r for r in verified if row_key(r) in screened_in_keys]
    whole_survey = norm(survey)
    listed = [r for r in screened_in_verified if norm(r.get("resolved_title") or r.get("title")) and norm(r.get("resolved_title") or r.get("title")) in whole_survey]
    coverage_listed_pct = 100.0 if not screened_in_verified else 100.0 * len(listed) / len(screened_in_verified)
    not_read_screened_in = [r for r in screened_in_verified if not has_card(r.get("resolved_title") or r.get("title"))]
    also_relevant_present = re.search(r"Also relevant,\s*not read", survey, re.I) is not None
    coverage_section_missing = bool(not_read_screened_in) and not also_relevant_present

    scope_violations = []
    scope_ok_titles = set()
    for r in read_jsonl(f"{folder}/shortlist.jsonl") + read_jsonl(f"{folder}/verified.jsonl"):
        if r.get("scope_exception") or (scope_year(r) and in_scope_year(scope_year(r), contract)):
            for t in (r.get("title"), r.get("resolved_title")):
                if t: scope_ok_titles.add(norm(t))
    if contract["year_min"] or contract["year_max"]:
        for item in ref_items:
            m = re.search(r"\*\*(.+?)\*\*", item)
            title = m.group(1) if m else item
            ym = re.search(r"\((?:[^()]*?)(\d{4})\)", item)
            if not ym: continue
            y = int(ym.group(1))
            nt = norm(title)
            out_of_range = (contract["year_min"] and y < contract["year_min"]) or (contract["year_max"] and y > contract["year_max"])
            if out_of_range and nt in scope_ok_titles: continue
            if out_of_range and not any(nt and (nt in ae or ae in nt) for ae in contract["exceptions"]):
                scope_violations.append(f"{title} ({y})")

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
    exa_connected_but_unused = exa_status is not None and exa_status[0] not in ("no_exa_file", "ok") and exa_n == 0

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
    if failing_subqs: print("GATES detail: sub-questions under-evidenced: " + "; ".join(failing_subqs))
    if coverage_section_missing:
        print("GATES detail: coverage_listed_pct: 'Also relevant, not read' section is missing while "
              f"{len(not_read_screened_in)} screened-in VERIFIED paper(s) have no card")
    elif coverage_listed_pct < gate_cfg["coverage_listed_pct"]:
        not_listed = [r for r in screened_in_verified if r not in listed]
        print("GATES detail: coverage_listed_pct: not listed anywhere: " +
              "; ".join(((r.get("resolved_title") or r.get("title")) or "")[:60] for r in not_listed[:5]))
    if scope_violations:
        print("GATES detail: scope_years: outside [" + f"{contract['year_min'] or '-inf'}, {contract['year_max'] or 'inf'}" +
              "] and not an allowed exception: " + "; ".join(scope_violations[:5]))
    if not sources_used_ok:
        print(f"GATES detail: sources_used: only {sources_returned} backend(s) returned results and the shortlist has only {len(shortlist)} rows (<15)")
    if exa_connected_but_unused:
        print(f"WARNING: exa_searches=0 while Exa was connected ({exa_status[0]}) — confirm this was deliberate, logged in search_log.md")

    # --- phase/time budget check (replaces separate phase.py calls) ------------------------------------------------
    budgets = PHASE_BUDGET_MIN.get(depth, PHASE_BUDGET_MIN["standard"])
    for phase_name, budget in budgets.items():
        elapsed = phase_elapsed_minutes(phase_name)
        if elapsed == 0: continue
        over = elapsed > budget * 1.5
        print(f"PHASE_TIME {phase_name}: {elapsed:.1f} min vs {budget} min budget" + (" — OVER BUDGET: stop expanding this phase, log what was cut, move on" if over else ""))
    total = total_elapsed_minutes()
    print(f"TOTAL_ELAPSED: {total:.1f} min")
    print("Every FAIL above names its own fix after 'DO:'. Never open, grep or sed survey_pipeline.py to work out a check.")
    limit = {"quick": 25, "deep": 80}.get(depth, 45)
    if total > limit:
        print(f"DELIVER NOW: {total:.0f} min elapsed, past the {limit}-minute limit. Do not start or continue an audit round. "
              "Copy each remaining FAIL/GATES line into 'To re-check' in SURVEY.md and send the survey to the owner in this reply.")
        return 0

    return 1 if (not all(results) or gate_fail_names) else 0

# --------------------------------------------------------------------------------------------------------------
# CLI

def pick_reading_set(verified_rows, shortlist_rows, hubs, contract, cap):
    screened_in_keys = {row_key(r) for r in shortlist_rows}
    pool = {row_key(r): r for r in verified_rows if row_key(r) in screened_in_keys and str(r.get("status", "")).startswith("VERIFIED")}
    chosen, chosen_keys = [], set()
    hub_keys = {cid_of(h.get("title"), h.get("arxiv"), h.get("doi")) for h in hubs if h.get("n_seeds", 0) >= 3}
    for k, r in pool.items():
        if k in hub_keys and k not in chosen_keys and len(chosen) < cap:
            chosen.append(r); chosen_keys.add(k)
    for sq in contract["subqs"]:
        kws = words(sq)
        if not kws: continue
        candidates = sorted([r for k, r in pool.items() if k not in chosen_keys and kws & words(r.get("title") or "")],
                             key=lambda r: -(r.get("score") or 0))
        for r in candidates[:2]:
            if len(chosen) >= cap: break
            chosen.append(r); chosen_keys.add(row_key(r))
    rest = sorted([r for k, r in pool.items() if k not in chosen_keys], key=lambda r: -(r.get("score") or 0))
    for r in rest:
        if len(chosen) >= cap: break
        chosen.append(r); chosen_keys.add(row_key(r))
    return chosen[:cap]

def cmd_collect(args):
    queries_file = args[0]
    depth = args[1] if len(args) > 1 else "standard"
    caps = DEPTH_CAPS.get(depth, DEPTH_CAPS["standard"])
    contract = read_contract()
    with Phase("search"):
        queries = [l.strip() for l in open(queries_file, encoding="utf8") if l.strip() and not l.startswith("#")]
        deadline = time.time() + 90
        backend_status = {}
        sources = []
        per_query_n = 20
        for q in queries:
            hits = free_search(q, per_query_n, deadline, backend_status)
            sources.append(("free", hits))
        exa_file = "candidates_exa.jsonl"
        if os.path.exists(exa_file):
            exa_rows = read_jsonl(exa_file)
            sources.append(("exa", exa_rows))
            backend_status["exa"] = ("ok" if exa_rows else "not_used", len(exa_rows))
        else:
            backend_status.setdefault("exa", ("no_exa_file", 0))
        merged = merge_candidates(sources, caps["candidates"], None, contract)
        print_compact_list(merged)
        status_line = "BACKEND STATUS: " + " ".join(f"{k}={v[0]}({v[1]})" for k, v in backend_status.items())
        log_line(f"found->merged: {sum(len(r) for _, r in sources)} -> {len(merged)}")
        log_line(status_line)
        log_line(f"last_searched: {time.strftime('%Y-%m-%d')}")
        print(f"\n{len(merged)} candidates -> candidates_merged.jsonl", file=sys.stderr)
        print(status_line, file=sys.stderr)
        if backend_status.get("exa", ("",))[0] == "no_exa_file":
            print("exa=no_exa_file means only that candidates_exa.jsonl was not written; it says nothing about whether Exa is connected", file=sys.stderr)
        n_runs = len(re.findall(r"^found->merged:", open("search_log.md", encoding="utf8").read(), re.M)) if os.path.exists("search_log.md") else 1
        if n_runs >= 2:
            print(f"NOTE: collect has now run {n_runs} times. Do not run it again: screen this list; a landmark paper still missing "
                  "will come in through the snowball step.", file=sys.stderr)

def cmd_shortlist(args):
    decisions_file = args[0]
    append = "--append" in args
    depth = next((a for a in args[1:] if a in DEPTH_CAPS), "standard")
    caps = DEPTH_CAPS.get(depth, DEPTH_CAPS["standard"])
    with Phase("search"):
        apply_decisions(decisions_file, "candidates_merged.jsonl", caps["shortlist"], append)

def cmd_prepare_snowball(args):
    depth = args[0] if args else "standard"
    caps = DEPTH_CAPS.get(depth, DEPTH_CAPS["standard"])
    contract = read_contract()
    with Phase("search"):
        shortlist_rows = read_jsonl("shortlist.jsonl")
        verified = verify_rows([dict(r) for r in shortlist_rows], seconds=150)
        write_jsonl("verified.jsonl", verified)
        print(f"verified {sum(1 for r in verified if str(r['status']).startswith('VERIFIED'))}/{len(verified)} shortlist rows", file=sys.stderr)
        cand, seeds, n_seen, log = snowball(verified, caps["seeds"], seconds=240)
        write_jsonl("snowball.jsonl", cand)
        hubs = [r for r in cand if r.get("n_seeds", 0) >= 3]
        write_jsonl("hubs.jsonl", hubs)
        for l in log: print("  " + l, file=sys.stderr)
        print(f"snowball: seeds {len(seeds)}; seen {n_seen}; new candidates {len(cand)}; hubs {len(hubs)}", file=sys.stderr)
        log_line(f"snowball: seeds {len(seeds)} -> seen {n_seen} -> kept {len(cand)}; hubs {len(hubs)}")
        merged = merge_candidates([("snowball", cand)], None, "shortlist.jsonl", contract)
        print_compact_list(merged)
        if not merged:
            print("(no new snowball candidates outside the existing shortlist)", file=sys.stderr)

def cmd_prepare_verify(args):
    retry_failed = "--retry-failed" in args
    pos = [a for a in args if not a.startswith("--")]
    file = pos[0] if pos else "shortlist.jsonl"
    out = pos[1] if len(pos) > 1 else "verified.jsonl"
    append = "--append" in args
    with Phase("search"):
        if retry_failed:
            # Re-verify only this file's own LOOKUP FAILED rows, once, and rewrite them in place -- never rerun
            # the whole file to chase a handful of failures.
            all_rows = read_jsonl(file)
            failed_idx = [i for i, r in enumerate(all_rows) if r.get("status") == "LOOKUP FAILED"]
            if not failed_idx:
                print("no LOOKUP FAILED rows to retry", file=sys.stderr); return
            retried = verify_rows([dict(all_rows[i]) for i in failed_idx], seconds=150)
            for i, r in zip(failed_idx, retried): all_rows[i] = r
            write_jsonl(file, all_rows, "w")
            c = Counter(r["status"] for r in retried)
            print(f"retried {len(failed_idx)} LOOKUP FAILED row(s): " +
                  ", ".join(f"{k} {c.get(k,0)}" for k in ("VERIFIED", "VERIFIED, VENUE MISMATCH", "SUSPICIOUS", "NOT FOUND", "LOOKUP FAILED")), file=sys.stderr)
            return
        rows = verify_rows([dict(r) for r in read_jsonl(file)], seconds=150)
        write_jsonl(out, rows, "a" if append else "w")
        c = Counter(r["status"] for r in rows)
        print("counts: " + ", ".join(f"{k} {c.get(k,0)}" for k in ("VERIFIED", "VERIFIED, VENUE MISMATCH", "SUSPICIOUS", "NOT FOUND", "LOOKUP FAILED")), file=sys.stderr)

def cmd_prepare_reading(args):
    depth = args[0] if args else "standard"
    caps = DEPTH_CAPS.get(depth, DEPTH_CAPS["standard"])
    contract = read_contract()
    with Phase("reading"):
        shortlist_rows = read_jsonl("shortlist.jsonl")
        verified = read_jsonl("verified.jsonl")
        verified_keys = {row_key(r) for r in verified}
        new_rows = [dict(r) for r in shortlist_rows if row_key(r) not in verified_keys]
        if new_rows:
            new_verified = verify_rows(new_rows, seconds=150)
            write_jsonl("verified.jsonl", new_verified, "a")
            verified = verified + new_verified
            print(f"verified {len(new_verified)} new row(s) (not yet in verified.jsonl)", file=sys.stderr)
        else:
            print("no new shortlist rows to verify", file=sys.stderr)
        hubs = read_jsonl("hubs.jsonl")
        chosen = pick_reading_set(verified, shortlist_rows, hubs, contract, caps["read"])
        deadline = time.time() + 280
        rows_out = []
        for r in chosen:
            arx = r.get("resolved_arxiv") or r.get("arxiv")
            key = re.sub(r"v\d+$", "", str(arx)) if arx else row_key(r).split(":", 1)[-1][:40]
            key = re.sub(r"[^a-z0-9]+", "-", key.lower()).strip("-") or "paper"
            status, path = ("NO_HTML", None)
            if arx:
                status, path = fetch_arxiv_fulltext(arx, deadline)
            if status != "OK":
                doi = r.get("resolved_doi") or r.get("doi")
                if doi:
                    status2, path2, why = fetch_oa_fulltext(doi, key, deadline)
                    if status2 == "OK": status, path = status2, path2
            elig = eligibility(path)
            size = os.path.getsize(path) if path and os.path.exists(path) else 0
            rows_out.append((key, r.get("resolved_title") or r.get("title"), status, path, size, elig))
        print(f"{'key':30} {'status':8} {'bytes':>8} {'sub-agent-eligible':18} title")
        for key, title, status, path, size, elig in rows_out:
            print(f"{key[:30]:30} {status:8} {size:8d} {'yes' if elig else 'no (abstract-only)':18} {str(title)[:70]}")
        n_elig = sum(1 for *_, elig in rows_out if elig)
        print(f"\n{len(rows_out)} papers in reading set, {n_elig} sub-agent-eligible, {len(rows_out) - n_elig} not (write those cards yourself)", file=sys.stderr)
        log_line(f"reading set: {len(rows_out)} papers, {n_elig} eligible for sub-agent reading")

def cmd_prepare_fetch(args):
    deadline = time.time() + 280
    with Phase("reading"):
        for a in args:
            if re.match(r"^\d{4}\.\d{4,5}$", a):
                status, path = fetch_arxiv_fulltext(a, deadline)
                size = os.path.getsize(path) if path and os.path.exists(path) else 0
                print(f"{a}\t{status}\t{size} bytes\t{path or ''}\teligible={eligibility(path)}")
            else:
                status, path, why = fetch_oa_fulltext(a, re.sub(r'[^a-z0-9]+', '-', a.lower()).strip('-'), deadline)
                size = os.path.getsize(path) if path and os.path.exists(path) else 0
                print(f"{a}\t{status}\t{size} bytes\t{path or ''}\teligible={eligibility(path)}" + (f"\t{why}" if why else ""))

def cmd_cards_check(args):
    with Phase("reading"):
        return check_cards(".")

def cmd_refs(args):
    topic = args[0] if args else "topic"
    novelty = "--novelty" in args
    with Phase("map"):
        refs_text, summary, read_rows, not_read_rows = refs_blocks(".")
        open("refs_block.md", "w", encoding="utf8").write(refs_text)
        print(refs_text)
        print(summary, file=sys.stderr)
        path, created = write_skeleton(".", topic, refs_text, summary, novelty)
        print(f"{'wrote new' if created else 'left existing (not overwritten)'} skeleton: {path}", file=sys.stderr)

def cmd_check(args):
    mode = args[0] if args and args[0] == "novelty" else "survey"
    depth = next((a for a in args if a in DEPTH_CAPS), "standard")
    with Phase("audit"):
        return run_check(".", mode, depth)

def main():
    if len(sys.argv) < 2:
        print(__doc__ or "usage: survey_pipeline.py <subcommand> ...", file=sys.stderr); sys.exit(2)
    sub = sys.argv[1]
    rest = sys.argv[2:]
    if sub == "collect": cmd_collect(rest)
    elif sub == "shortlist": cmd_shortlist(rest)
    elif sub == "prepare":
        mode = rest[0] if rest else ""
        rest2 = rest[1:]
        if mode == "snowball": cmd_prepare_snowball(rest2)
        elif mode == "verify": cmd_prepare_verify(rest2)
        elif mode == "reading": sys.exit(cmd_prepare_reading(rest2) or 0)
        elif mode == "fetch": cmd_prepare_fetch(rest2)
        else:
            print("usage: prepare snowball|verify|reading|fetch ...", file=sys.stderr); sys.exit(2)
    elif sub == "cards-check": sys.exit(cmd_cards_check(rest) or 0)
    elif sub == "refs": cmd_refs(rest)
    elif sub == "check": sys.exit(cmd_check(rest) or 0)
    else:
        print(f"usage: survey_pipeline.py collect|shortlist|prepare|cards-check|refs|check ... (unknown: {sub})", file=sys.stderr)
        sys.exit(2)

if __name__ == "__main__":
    main()
```

## Guardrails
- Never add a paper you did not see in a search result, or write a prose `keep_reason` longer than 8 words.
- Never exceed a depth's query/candidate/shortlist/seed caps "to be thorough" — a thin result is reported as such.
- Never call a Composio remote-sandbox tool; split an oversized Exa batch smaller instead (see `survey-literature`).
- Never rerun a whole file to chase a handful of `LOOKUP FAILED` rows — `prepare verify --retry-failed` exists for exactly that, once.
- Never hand-edit the extracted `_tools/survey_pipeline.py` — fix this skill's own copy and re-bootstrap.

**Next:** continue `survey-literature`'s decision sequence (`shortlist` → `prepare snowball` → `prepare reading`).
