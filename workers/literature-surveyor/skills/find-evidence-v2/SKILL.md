---
name: find-evidence-v2
title: Find and verify recent research evidence
description: Search inside the time window across free scholarly sources, GitHub, Hugging Face and optional Exa, map who cites whom, read the closest papers in full and record verified evidence records; also carries fast.py's citation-verification library (arc/).
triggers: find papers, tìm paper, tìm bài báo, evidence ledger, đọc paper
tags: research, survey
license: MIT
author: QACI Duo
---

# Find and verify recent research evidence

## When to use
Step 3 of `research-surveyor-v2` or a watch tick.
**Not for:** synthesis, idea ranking or report writing.

## Inputs
brief.md (question, window start), sub-questions or angles.

## Procedure
1. **Search concurrently inside the window.** Every source is filtered to the window and ranked by relevance (arXiv by relevance with the window inside the query); sorting the whole index by date surfaces irrelevant and mis-dated records. Cover 4–6 angles: task, mechanism, strongest competing method, failure mode, adjacent field, plus the strongest novelty counterargument; write 8–12 queries (2 per angle, one using the field's own terms, one using a synonym or the benchmark name). Each query is 3–6 words of field terminology — never words lifted from the owner's brief, project names, numbers or instructions ("Research X", "including 71% ASR" are not queries). Run all free-source queries at once with the script below (run `python3 $S/search.py work/queries.txt <window-start> work/seeds.txt > work/candidates_free.jsonl` from the topic folder, where $S is research/scripts), aiming for 40–60 deduplicated candidates. work/seeds.txt holds 3–6 exact titles of the papers or benchmarks the field already builds on (from the owner's material, your own knowledge, or the first web results); the script adds every in-window paper that cites them (source `snowball`) — this is how work that uses different words for the same idea gets found, and it is where the closest competitors usually hide. **Web wave (same message as the script, mandatory):** keyword APIs miss recent preprints whose titles use other terms, so in the same assistant message as the search.py call, issue 6–8 WebSearch calls in parallel (all tool calls in one message run concurrently): each phrases the problem or mechanism in different words ("<mechanism> LLM agent memory arXiv <year>", "<failure mode> benchmark <year>", "dependency-aware <x>", the benchmark names), not the brief's wording. Append every paper-like hit (title, url, date if shown, one-line snippet, source "web") to work/candidates_web.jsonl and screen it together with the script's rows. Titles that appear in web results but not in the script's pool are the most important rows of the screen: look them up before deciding they are off-topic. Rows carry `source_type` (paper, code, model, dataset): GitHub repos and Hugging Face models/datasets show what is already built, maintained and reusable — keep the 2–5 most relevant non-paper rows (stars/downloads, recent activity) as evidence too, since an existing open implementation or dataset changes what is novel and what is feasible. Copy its `SEARCH_HEALTH` line into search_log.md. A single source that errors while others return rows (e.g. arXiv 403 from this network) is noted in one line and skipped — OpenAlex already indexes arXiv; do not debug it with curl, other User-Agents or redirects. If it exits with `SEARCH_FAILED`, retry once; if still broken, say so plainly in chat and in search_log.md ("tìm kiếm học thuật lỗi: …") before continuing with web search/Exa — a broken scholarly search must never pass silently as a thin field. Add the current and previous year to web-search queries. Never disable TLS verification, ask for an API key or install a paid dependency. Each row already carries the source's own abstract when one exists (arXiv's summary, OpenAlex's reconstructed abstract, Crossref's abstract) — a free read_depth=abstract summary with no extra fetch, and usually enough to screen a candidate or support an abstract-level claim without ever opening the full paper.
2. **Exa (optional, metered).** Tool-search `composio` once; Exa is absent only if no `COMPOSIO_*` tool returns or the call answers "not connected". When connected, call `COMPOSIO_SEARCH_TOOLS` once, then `EXA_SEARCH` via `COMPOSIO_MULTI_EXECUTE_TOOL` with `category: "research paper"`, `startPublishedDate: <window-start>`, `numResults` ≤10, ≤5 queries per call, no inline `text`/`highlights`. Use it for the recency pass, successor search, widening coverage past what the free sources found, and whenever a free source fails, rate-limits or returns a thin pool — Exa's own index is broader than any one free source, so a connected run should end up with more candidate papers, not just a fallback trickle. Prefer `EXA_GET_CONTENTS_ACTION` (one URL per call, full text back in one response) over a multi-call WebFetch chunk-by-chunk read for any paper it can serve: one Exa contents call is cheaper in agent turns than several "continue reading from where you left off" WebFetch calls, and it does not truncate mid-section the way a scraped HTML page can, so the extracted claims are more accurate. Fall back to WebFetch/arXiv HTML/PDF only when Exa is not connected or its contents call fails for that specific URL. Caps per run — quick: 5 searches / 4 contents; standard: 8 searches / 8 contents; deep: 12 searches / 15 contents (metered cost is logged; raise a depth's cap in a later revision if evidence shows it is too tight for real topics, not by habit). Write hits to candidates_exa.jsonl. Never call `COMPOSIO_REMOTE_BASH_TOOL` or `COMPOSIO_REMOTE_WORKBENCH`.
3. **Screen.** The search script already deduplicated, ranked and wrote work/screen_<queries>.tsv (top 80 rows: cid, score, date, type, sources, title, 240-character abstract). Screen from that table and candidates_web.jsonl only — never open, cat, grep or rewrite candidates_*.jsonl (hundreds of KB of raw rows) and never write a "screened" copy of them; to see one row in full, `grep '"cid": "c17"'` it. Write the shortlist as work/shortlist.tsv: `cid<TAB>relevance<TAB>quality<TAB>keep_reason`, one short line per kept row, and work/facets.json once: the sub-questions the answer must cover (both sides of a two-sided question) as `[{"name": "<2-4 words in the report language>", "side": "strength|weakness|neutral"}]`. Screen all candidates by abstract and give each kept one `relevance` and `quality` (0–1) plus a one-line `keep_reason`; reject off-topic papers even when highly cited. Record 15–25 relevant sources at read_depth abstract straight from the screen table (cheap: the abstract is already there) so the landscape is broad, and fetch 6–8 papers with the focused fetch below (≈4.5k characters each, so 8 papers cost less than 3 used to in full). Rank and select by relevance to brief.md's question and sub-questions, never by citation count or venue fame; a highly-cited paper that does not address the question stays a background mention, not a close-read. If the most relevant candidate for a sub-question ends up unread while a more-cited but less relevant one was read in full, swap them before finishing this step. For each older key paper search its successors, newer versions and in-window citations (e.g. a v2 benchmark). **Evidence graph (one command, no model tokens, ~5 seconds):** from the topic folder run `python3 $S/search.py graph .` — it reads shortlist.tsv, looks up each paper's references in OpenAlex (Semantic Scholar for the rest; at most 8 requests, 429s back off, cached in work/graph.json so a rerun asks only for new papers) and prints `GRAPH` lines. Use them for the reading choice: a `GRAPH_HUB` paper (cited by many shortlisted papers) is a foundation — background, not a reading slot, unless it is itself the closest work to the question; every `GRAPH_BRANCH` (papers that cite each other or share references) and every facet in facets.json gets at least one paper read; `GRAPH_FOUNDATION` titles are the anchors the field builds on (use them in the anchor pass). On `GRAPH_NONE` there is no citation data: the report then shows paper–facet links only, and you never state that one paper cites another or add an edge yourself. **Anchor pass (one call, ~1 minute):** list the 3–6 foundational methods or datasets that the shortlisted in-window papers name as their baseline, backbone or data source (e.g. a tracker or dataset every paper compares against). Write their names as queries to anchors.txt and run `python3 $S/search.py work/anchors.txt 2010-01-01 > work/candidates_anchor.jsonl` once; add each found anchor to evidence.jsonl at read_depth abstract with in_window false. A landscape that omits the method or dataset the whole field builds on reads as uninformed to a domain expert, even when every newer paper is correct. In fast fields at least ~70% of evidence behind gap or novelty claims is inside the window; older work is foundational context only. Log query, source, date, count, errors and selection reason in search_log.md, plus `exa_searches: n/cap` and `exa_contents: n/cap`.
4. **Read and verify.** The full-text fetch script is the only way to get full text: never curl, download PDFs or save raw HTML paper by paper, and never WebFetch a paper the script can serve — one script call fetches all papers in ~1 second, per-paper downloads cost minutes. Most candidates stay at read_depth=abstract (the abstract already came with the search row). Pick the 6–8 papers that need a full read — the lead idea's closest prior work (always) and any paper whose exact number, quote or table you will cite — write them as JSON lines (id, title, url or arXiv id, optional oa_url) to fulltext_wanted.jsonl and fetch them all at once with the *Full-text fetch script* below (`python3 $S/fetch.py work/fulltext_wanted.jsonl work/fulltext/ 4500 "<6–10 focus words: the mechanism, metric and benchmark names you need>"`): it downloads in parallel and keeps the abstract and contributions plus only the sentences that carry numbers, limitations or the focus words, ~4,500 characters per paper (a full read of what matters, at a third of the tokens). Use limit 12000 and no focus words only for the lead idea's single closest paper, where the method details decide the difference. Then read those short files in one pass — never open papers one by one with WebFetch, and never delegate reading to sub-agents. A paper the script cannot fetch (no arXiv HTML or open-access copy) gets one Exa contents call if connected, else stays at abstract depth and is labeled so. Check every claimed number at its exact table or paragraph with method, dataset, split and metric: the fetch script keeps each table whole with its caption (`TABLE [caption] cell | cell ;; next row`), so a number's locator is the heading or table it sits in, copied from that text, never from memory; re-derive metric definitions before calling a result inconsistent (pass@k rises with k, pass^k falls).
5. **Record.** Append after each batch, never only at the end. One JSON line per source: id, source_type (paper, code, model, dataset, web), title, authors (the first three, from the record), venue, date (copied from the registry record the row came from — for an arXiv paper its first-version date; a date before the arXiv number's month is wrong), url, access_date, read_depth (exactly `metadata`, `abstract` or `full`; `full` means the method and results sections were read — an introduction is not a full read), key_numbers ([{value, metric, dataset, setting (model, size, split), vs (the number it is compared with), locator}]), local_text_path, problem, method, assumptions, data_split, metric, results with locator or quote, limitations, gap_left, in_window (true/false), verification, `relevance` (0–1, from the screen), `facets` (the facets.json names this source gives evidence on), `closest` (true for the 1–3 closest works), `read_selected` (true for the papers you chose to read in full), and `requested_by_owner` (their words) for a paper outside the window the owner asked for: it stays background, listed as an exception at their request (`render-research-report-v2` item 10). Separate "the paper exists" from "the paper supports this claim". For decisive sources, capture how the mechanism transforms inputs into outputs, a source-supported example if present, resource/data requirements, failure conditions, the strongest relevant baseline and what the findings imply for the owner's decision. For the closest methods, collect the signals and actions they use, decision/update rules, estimation or training needs, experimental controls and what their published results do and do not establish. These go to the evidence ledger and, when present, the technical appendix; the report body shows only the capability table; do not claim a capability absent just because a paper omits it. Mark absent details unknown instead of filling them from memory; distinguish author-stated limitations from your inferred gap.

## Concurrent search script
Also builds the evidence graph: `search.py graph <topic-dir> [rows.jsonl]` (who cites whom among the shortlist) and `search.py graph-update <topic-dir>` (new papers citing the core ones, for the weekly scan).
```python
# surveyor-script search v9
import json, os, re, ssl, subprocess, sys, urllib.parse, urllib.request, concurrent.futures as cf
import xml.etree.ElementTree as ET, datetime
TODAY = datetime.date.today().isoformat()
UA = {"User-Agent": "research-surveyor/2"}
def ssl_context():
    # Some Pythons (e.g. python.org builds) ship without a CA bundle; use a verified one, never disable checks.
    try:
        import certifi
        return ssl.create_default_context(cafile=certifi.where())
    except Exception:
        pass
    for path in ("/etc/ssl/cert.pem", "/opt/homebrew/etc/openssl@3/cert.pem", "/usr/local/etc/openssl@3/cert.pem",
                 "/etc/ssl/certs/ca-certificates.crt", "/etc/pki/tls/certs/ca-bundle.crt"):
        if os.path.isfile(path):
            return ssl.create_default_context(cafile=path)
    return ssl.create_default_context()
CTX = ssl_context()
import threading, time
# Per-source concurrency caps: 12 parallel calls to one API trigger 429/503 (OpenAlex, arXiv).
LIMIT = {"export.arxiv.org": threading.Semaphore(2), "api.openalex.org": threading.Semaphore(3), "api.crossref.org": threading.Semaphore(4),
         "api.github.com": threading.Semaphore(1), "huggingface.co": threading.Semaphore(2)}
def get(url):
    sem = LIMIT.get(urllib.parse.urlparse(url).netloc, threading.Semaphore(4))
    for attempt in range(4):
        try:
            with sem:
                return fetch_once(url)
        except urllib.error.HTTPError as err:
            if err.code not in (429, 500, 502, 503) or attempt == 3:
                raise
        except (TimeoutError, OSError):
            if attempt == 3:
                raise
        time.sleep(1.5 * 2 ** attempt)  # back off on rate limits and timeouts
def fetch_once(url):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=20, context=CTX) as r:
            return r.read()
    except urllib.error.URLError as err:
        if isinstance(err, urllib.error.HTTPError) or "CERTIFICATE_VERIFY_FAILED" not in str(err):
            raise
        # curl verifies TLS with the system trust store, which this Python lacks.
        return subprocess.run(["curl", "-sSfL", "--max-time", "20", "-A", UA["User-Agent"], url],
                              check=True, capture_output=True).stdout
def arxiv(q, since):
    # Relevance-ranked, every word required, window applied in the query (sorting by date returns off-topic papers).
    terms = " AND ".join("all:" + w for w in q.split())
    window = "submittedDate:[" + since.replace("-", "") + "0000 TO " + TODAY.replace("-", "") + "2359]"
    u = ("https://export.arxiv.org/api/query?search_query=" + urllib.parse.quote("(" + terms + ") AND " + window)
         + "&sortBy=relevance&max_results=20")
    ns = {"a": "http://www.w3.org/2005/Atom"}
    for e in ET.fromstring(get(u)).findall("a:entry", ns):
        d = e.findtext("a:published", "", ns)[:10]
        if d >= since:
            yield {"title": " ".join(e.findtext("a:title", "", ns).split()), "date": d,
                   "authors": [" ".join(a.findtext("a:name", "", ns).split()) for a in e.findall("a:author", ns)][:3],
                   "url": e.findtext("a:id", "", ns), "source": "arxiv", "query": q,
                   "abstract": " ".join(e.findtext("a:summary", "", ns).split()) or None}
def deinvert(idx):
    if not idx:
        return None
    pos = {}
    for w, ps in idx.items():
        for p in ps:
            pos[p] = w
    return " ".join(pos[p] for p in sorted(pos))
def openalex(q, since):
    u = ("https://api.openalex.org/works?search=" + urllib.parse.quote(q)
         + "&filter=from_publication_date:" + since + ",to_publication_date:" + TODAY + "&per-page=20")
    for w in json.loads(get(u))["results"]:
        yield {"title": w.get("title"), "date": w.get("publication_date"), "url": w.get("doi") or w.get("id"),
               "authors": [((a.get("author") or {}).get("display_name") or "") for a in (w.get("authorships") or [])][:3],
               "venue": ((w.get("primary_location") or {}).get("source") or {}).get("display_name"),
               "source": "openalex", "query": q, "abstract": deinvert(w.get("abstract_inverted_index"))}
# Crossref also registers peer reviews, decision letters and parts of works under their own DOIs: none is a paper.
NOT_PAPERS = {"peer-review", "component", "grant", "dataset", "journal-issue", "proceedings", "book-series", "report-component"}
def crossref_date(w):
    # Crossref gives [year, month, day] with missing parts and no zero padding ([2025, 3]): pad it so dates sort and
    # compare like the other sources' ("2025-03"), and prefer the earliest published date the record has.
    for key in ("published-print", "published-online", "published", "issued"):
        parts = [p for p in ((w.get(key) or {}).get("date-parts") or [[]])[0] if p]
        if parts:
            return "-".join([f"{int(parts[0]):04d}"] + [f"{int(p):02d}" for p in parts[1:3]])
    return ""
def crossref_row(w, q):
    if w.get("type") in NOT_PAPERS:
        return None
    abstract = " ".join(re.sub(r"<[^>]+>", " ", w.get("abstract") or "").split()) or None
    return {"title": (w.get("title") or [""])[0], "date": crossref_date(w),
            "authors": [" ".join(filter(None, (a.get("given"), a.get("family")))) or a.get("name", "") for a in (w.get("author") or [])][:3],
            "url": "https://doi.org/" + w["DOI"], "source": "crossref", "query": q, "abstract": abstract}
def crossref(q, since):
    u = ("https://api.crossref.org/works?rows=20&filter=from-pub-date:" + since + ",until-pub-date:" + TODAY
         + "&query=" + urllib.parse.quote(q))
    for w in json.loads(get(u))["message"]["items"]:
        row = crossref_row(w, q)
        if row and row["date"] >= since[:len(row["date"])]:
            yield row
def github(q, since):
    # Code: repos matching the query, updated inside the window, most-starred first (unauthenticated: 10 searches/min).
    u = ("https://api.github.com/search/repositories?per_page=8&sort=stars&q="
         + urllib.parse.quote(q + " pushed:>=" + since))
    for r in json.loads(get(u)).get("items", []):
        yield {"title": r["full_name"] + " — " + (r.get("description") or "")[:160], "date": (r.get("pushed_at") or "")[:10],
               "url": r["html_url"], "source": "github", "source_type": "code", "stars": r.get("stargazers_count"),
               "query": q, "abstract": r.get("description")}
def huggingface(q, since):
    # Released models and datasets; HF search matches names, so use the 2 most specific words.
    term = " ".join(sorted(q.split(), key=len, reverse=True)[:2])
    for kind, st in (("models", "model"), ("datasets", "dataset")):
        u = "https://huggingface.co/api/" + kind + "?limit=6&sort=downloads&search=" + urllib.parse.quote(term)
        for r in json.loads(get(u)):
            d = (r.get("lastModified") or r.get("createdAt") or "")[:10]
            if not d or d >= since:
                yield {"title": r["id"], "date": d, "url": "https://huggingface.co/" + ("datasets/" if st == "dataset" else "") + r["id"],
                       "source": "huggingface", "source_type": st, "downloads": r.get("downloads"), "query": q, "abstract": None}
def snowball(title, since):
    # Forward citations: in-window papers that cite a seed paper. Finds work that uses different words for the same idea.
    found = json.loads(get("https://api.openalex.org/works?per-page=1&search=" + urllib.parse.quote(title)))["results"]
    if not found:
        return
    wid = found[0]["id"].rsplit("/", 1)[-1]
    u = ("https://api.openalex.org/works?per-page=25&sort=publication_date:desc&filter=cites:" + wid
         + ",from_publication_date:" + since + ",to_publication_date:" + TODAY)
    for w in json.loads(get(u))["results"]:
        yield {"title": w.get("title"), "date": w.get("publication_date"), "url": w.get("doi") or w.get("id"),
               "venue": ((w.get("primary_location") or {}).get("source") or {}).get("display_name"),
               "source": "snowball", "query": "cites: " + title[:80], "abstract": deinvert(w.get("abstract_inverted_index"))}
def run(fn, q, since):
    try:
        return list(fn(q, since))
    except Exception as err:
        return [{"error": str(err), "source": fn.__name__, "query": q}]
# ---------- evidence graph: who cites whom among the shortlisted papers (no model tokens) ----------
# python3 search.py graph <topic-dir> [rows.jsonl]   rows: {id, title, url, date, arxiv?, doi?, corpus?, facets?}; default:
#     work/shortlist.tsv ids looked up in work/candidates_*.jsonl, else work/evidence.jsonl. Writes work/graph.json (also the
#     cache: a paper already resolved is never fetched again) and prints GRAPH lines.
# python3 search.py graph-update <topic-dir>        papers that cite the core papers since the last update (OpenAlex):
#     adds them as new nodes and edges and prints one GRAPH_NEW {json} line per paper.
# Edges come only from OpenAlex referenced_works or Semantic Scholar references, never from a model. Bounded: at most
# SURVEYOR_GRAPH_MAX_CALLS requests (default 8) and SURVEYOR_GRAPH_DEADLINE seconds (default 40); 429 backs off.
# Optional: OPENALEX_API_KEY or OPENALEX_MAILTO (polite pool), S2_API_KEY (Semantic Scholar).
GRAPH = {"calls": 0, "t0": time.time(), "errors": {}}
G_MAX = int(os.environ.get("SURVEYOR_GRAPH_MAX_CALLS", "8")); G_DEADLINE = float(os.environ.get("SURVEYOR_GRAPH_DEADLINE", "40"))
OA_SELECT = "id,doi,title,publication_date,cited_by_count,referenced_works,ids,authorships"
def g_left(): return GRAPH["calls"] < G_MAX and time.time() - GRAPH["t0"] < G_DEADLINE
def g_call(url, body=None, headers=None, source="openalex"):
    # One bounded request: every attempt counts against the budget; 429/5xx wait (Retry-After, at most 8 s) and retry twice.
    for attempt in range(3):
        if not g_left():
            GRAPH["errors"][source] = GRAPH["errors"].get(source, "") or "budget"; return None
        GRAPH["calls"] += 1
        try:
            req = urllib.request.Request(url, data=body, headers=dict(UA, **(headers or {})))
            with urllib.request.urlopen(req, timeout=min(20, max(3, G_DEADLINE - (time.time() - GRAPH["t0"]))), context=CTX) as r:
                return json.loads(r.read())
        except urllib.error.HTTPError as err:
            GRAPH["errors"][source] = f"HTTP {err.code}"
            if err.code not in (429, 500, 502, 503) or attempt == 2: return None
            try: wait = float(err.headers.get("Retry-After") or 0)
            except (TypeError, ValueError): wait = 0
            time.sleep(min(8, wait or 1.5 * 2 ** attempt))
        except Exception as err:
            GRAPH["errors"][source] = type(err).__name__
            if attempt == 2: return None
            time.sleep(1.0)
    return None
def oa_url(params):
    key, mail = os.environ.get("OPENALEX_API_KEY"), os.environ.get("OPENALEX_MAILTO")
    return "https://api.openalex.org/works?" + params + (("&api_key=" + urllib.parse.quote(key)) if key else ("&mailto=" + urllib.parse.quote(mail)) if mail else "")
def keys_of(row):
    # Every identifier a row carries, normalized: arxiv:2401.12345, doi:10.x/y, oa:W123, corpus:123, s2:<paperId>.
    blob = " ".join(str(row.get(k) or "") for k in ("url", "arxiv", "doi", "oa_url", "id"))
    ks = set()
    for a in re.findall(r"(?i)arxiv[^\d\s]{0,12}(\d{4}\.\d{4,5})", blob) + ([row["arxiv"]] if re.fullmatch(r"\d{4}\.\d{4,5}", str(row.get("arxiv") or "")) else []):
        ks |= {"arxiv:" + a, "doi:10.48550/arxiv." + a}
    for m in re.findall(r"(?i)\b(10\.\d{4,9}/[^\s\"'<>|]+)", blob): ks.add("doi:" + m.lower().rstrip(".,;)"))
    for m in re.findall(r"openalex\.org/(W\d+)", blob): ks.add("oa:" + m)
    for m in re.findall(r"semanticscholar\.org/(?:p|paper)/(?:[^/\s]+/)?(\w+)", blob): ks.add(("corpus:" if m.isdigit() else "s2:") + m)
    if str(row.get("corpus") or "").isdigit(): ks.add("corpus:" + str(row["corpus"]))
    return ks
def oa_keys(w):
    ks = {"oa:" + str(w.get("id") or "").rsplit("/", 1)[-1]}
    if w.get("doi"): ks.add("doi:" + w["doi"].lower().split("doi.org/", 1)[-1])
    ids = w.get("ids") or {}
    if ids.get("doi"): ks.add("doi:" + str(ids["doi"]).lower().split("doi.org/", 1)[-1])
    m = re.search(r"(\d{4}\.\d{4,5})", str(ids.get("arxiv") or ""))
    if m: ks |= {"arxiv:" + m.group(1), "doi:10.48550/arxiv." + m.group(1)}
    return ks
def s2_keys(p):
    ext = (p or {}).get("externalIds") or {}
    ks = {"s2:" + p["paperId"]} if (p or {}).get("paperId") else set()
    if ext.get("ArXiv"): ks |= {"arxiv:" + ext["ArXiv"], "doi:10.48550/arxiv." + ext["ArXiv"]}
    if ext.get("DOI"): ks.add("doi:" + ext["DOI"].lower())
    if ext.get("CorpusId"): ks.add("corpus:" + str(ext["CorpusId"]))
    return ks
def g_rows(topic, path):
    def jl(p): return [json.loads(l) for l in open(p, encoding="utf-8") if l.strip().startswith("{")] if os.path.exists(p) else []
    if path: return jl(path)
    w = os.path.join(topic, "work"); sl = os.path.join(w, "shortlist.tsv")
    if os.path.exists(sl):
        want = [l.split("\t")[0].strip() for l in open(sl, encoding="utf-8") if l.strip() and not l.startswith("cid")]
        pool = {}
        for f in sorted(os.listdir(w)):
            if f.startswith("candidates_") and f.endswith(".jsonl"):
                for r in jl(os.path.join(w, f)): pool.setdefault(str(r.get("cid") or ""), r)
        rows = [dict(pool[c], id=c) for c in want if c in pool]
        if rows: return rows
    return [dict(r, id=r.get("id")) for r in jl(os.path.join(w, "evidence.jsonl")) if r.get("source_type", "paper") == "paper"]
def g_load(topic):
    try: return json.load(open(os.path.join(topic, "work", "graph.json"), encoding="utf-8"))
    except (OSError, ValueError): return {}
def g_save(topic, g):
    os.makedirs(os.path.join(topic, "work"), exist_ok=True)
    json.dump(g, open(os.path.join(topic, "work", "graph.json"), "w", encoding="utf-8"), ensure_ascii=False)
def communities(nodes, wts):
    # Greedy modularity merging (Clauset-Newman-Moore, stdlib, deterministic): start alone, merge the pair of groups that
    # raises modularity most, stop when no merge helps. Returns node -> group representative.
    m2 = sum(w for a in wts for w in wts[a].values())
    comm = {n: n for n in nodes}; members = {n: {n} for n in nodes}
    deg = {n: sum(wts.get(n, {}).values()) for n in nodes}
    while m2:
        tot = {c: sum(deg[x] for x in ms) for c, ms in members.items()}; between = {}
        for a in nodes:
            for b, w in wts.get(a, {}).items():
                if comm[a] < comm[b]: between[(comm[a], comm[b])] = between.get((comm[a], comm[b]), 0) + w
        gain = sorted(((2 * (w / m2 - tot[x] * tot[y] / m2 ** 2), x, y) for (x, y), w in between.items()), key=lambda t: (-t[0], t[1], t[2]))
        if not gain or gain[0][0] <= 1e-9: break
        _, x, y = gain[0]
        for n in members.pop(y): comm[n] = x; members[x].add(n)
    return comm
def graph_build(topic, path=None):
    rows = [r for r in g_rows(topic, path) if r.get("id") and r.get("title")]
    g = g_load(topic); papers = g.get("papers") or {}
    norm = lambda t: re.sub(r"\W", "", str(t or "").lower())[:50]
    for r in rows:  # merge rows into the cache; a resolved paper keeps its references (an id reused by a new search starts over)
        p = papers.setdefault(str(r["id"]), {})
        if p.get("title") and norm(p["title"]) != norm(r["title"]): p.clear()
        p.update({k: r.get(k) for k in ("title", "url", "date") if r.get(k)}); p["keys"] = sorted(set(p.get("keys") or []) | keys_of(r))
        if r.get("facets"): p["facets"] = sorted(set(r["facets"]))
    todo = [i for i in (str(r["id"]) for r in rows) if "refs" not in papers[i] and papers[i].get("tried") != TODAY]
    by_key = lambda ids: {k: i for i in ids for k in papers[i]["keys"]}
    # 1. OpenAlex: DOIs (arXiv papers as 10.48550/arxiv.<id>) and OpenAlex ids, 50 per request
    idx = by_key(todo); dois = sorted({k[4:] for k in idx if k.startswith("doi:")}); wids = sorted({k[3:] for k in idx if k.startswith("oa:")})
    batches = [("doi:", dois[i:i + 50]) for i in range(0, len(dois), 50)] + [("openalex:", wids[i:i + 50]) for i in range(0, len(wids), 50)]
    for field, part in batches:
        res = g_call(oa_url("per-page=50&select=" + OA_SELECT + "&filter=" + field + "|".join(urllib.parse.quote(x, safe="/.:") for x in part)))
        for w in (res or {}).get("results", []):
            ks = oa_keys(w); hit = next((idx[k] for k in ks if k in idx), None)
            if hit and "refs" not in papers[hit]:
                papers[hit].update(keys=sorted(set(papers[hit]["keys"]) | ks), oa=w["id"].rsplit("/", 1)[-1], cited_by=w.get("cited_by_count"),
                                   refs=["oa:" + x.rsplit("/", 1)[-1] for x in (w.get("referenced_works") or [])], via="openalex")
                if not papers[hit]["refs"]: del papers[hit]["refs"]  # OpenAlex often lists no references for a preprint: try S2
    # 2. Semantic Scholar batch for what OpenAlex could not give references for (one request, up to 500 ids)
    left = [i for i in todo if "refs" not in papers[i]]
    sid = {}
    for i in left:
        ks = papers[i]["keys"]
        k = next((k for k in ks if k.startswith("arxiv:")), None) or next((k for k in ks if k.startswith("doi:") and "10.48550" not in k), None) or next((k for k in ks if k.startswith("corpus:")), None)
        if k: sid[i] = {"arxiv": "ARXIV:", "doi": "DOI:", "corpus": "CorpusId:"}[k.split(":")[0]] + k.split(":", 1)[1]
    if sid:
        hdr = {"Content-Type": "application/json"}
        if os.environ.get("S2_API_KEY") or os.environ.get("SEMANTIC_SCHOLAR_API_KEY"): hdr["x-api-key"] = os.environ.get("S2_API_KEY") or os.environ["SEMANTIC_SCHOLAR_API_KEY"]
        order = list(sid)
        res = g_call("https://api.semanticscholar.org/graph/v1/paper/batch?fields=paperId,externalIds,citationCount,references.paperId,references.externalIds,references.title,references.year",
                     body=json.dumps({"ids": [sid[i] for i in order]}).encode(), headers=hdr, source="semanticscholar")
        meta = g.setdefault("ref_meta", {})
        for i, p in zip(order, res if isinstance(res, list) else []):
            if not p or not p.get("references"): continue
            refs = []
            for r in p["references"]:
                rk = sorted(s2_keys(r))
                if not rk: continue
                refs.append(rk[0])
                meta.setdefault(rk[0], {"keys": rk, "title": r.get("title"), "year": r.get("year")})
            papers[i].update(keys=sorted(set(papers[i]["keys"]) | s2_keys(p)), cited_by=p.get("citationCount"), refs=refs, via="semanticscholar")
    for i in todo: papers[i]["tried"] = TODAY  # a paper no source could resolve is asked again tomorrow, not on every rerun
    g["papers"] = papers; g_save(topic, g)  # cache what was fetched before anything else can fail
    # 3. edges, foundations (hubs), branches, computed over this shortlist only
    ids = [str(r["id"]) for r in rows]; idx = by_key(ids); meta = g.get("ref_meta") or {}
    def owner(k):  # a reference key -> the shortlisted paper it names (S2 refs carry several ids)
        if k in idx: return idx[k]
        return next((idx[x] for x in (meta.get(k) or {}).get("keys", []) if x in idx), None)
    edges, ext = [], {}
    for a in ids:
        for k in papers[a].get("refs") or []:
            b = owner(k)
            if b and b != a: edges.append({"source": a, "target": b, "via": papers[a]["via"]})
            elif not b: ext.setdefault(k, set()).add(a)
    edges = [dict(t) for t in {tuple(sorted(e.items())) for e in edges}]; edges.sort(key=lambda e: (e["source"], e["target"]))
    kept_updates = [e for e in g.get("edges") or [] if e.get("added") and e["target"] in ids]  # papers a later update found citing the core
    with_refs = [i for i in ids if papers[i].get("refs")]
    k_hub = max(3, round(0.2 * len(with_refs)))
    indeg = {}
    for e in edges: indeg[e["target"]] = indeg.get(e["target"], 0) + 1
    hub_nodes = sorted([i for i in ids if indeg.get(i, 0) >= k_hub], key=lambda i: -indeg[i])
    hubs = sorted(([k, sorted(v)] for k, v in ext.items() if len(v) >= k_hub), key=lambda kv: -len(kv[1]))[:10]
    want = [k[3:] for k, _ in hubs if k.startswith("oa:") and not (meta.get(k) or {}).get("title") and (meta.get(k) or {}).get("asked") != TODAY]
    if want:  # titles of the OpenAlex foundations, one request
        res = g_call(oa_url("per-page=50&select=id,doi,title,publication_year,cited_by_count,authorships&filter=openalex:" + "|".join(want)))
        if res is not None: meta.update({"oa:" + w: {"asked": TODAY} for w in want})
        for w in (res or {}).get("results", []):
            meta["oa:" + w["id"].rsplit("/", 1)[-1]] = {"keys": sorted(oa_keys(w)), "title": w.get("title"), "year": w.get("publication_year"), "cited_by": w.get("cited_by_count"),
                "authors": [((a.get("author") or {}).get("display_name") or "") for a in (w.get("authorships") or [])][:3], "url": w.get("doi") or w.get("id")}
    g["ref_meta"] = meta
    hub_rows = []
    for k, citers in hubs:
        m = meta.get(k) or {}
        if not m.get("title"): continue
        url = m.get("url") or next((("https://doi.org/" + x[4:]) for x in m.get("keys", []) if x.startswith("doi:") and "10.48550" not in x), None) or \
              next((("https://arxiv.org/abs/" + x[6:]) for x in m.get("keys", []) if x.startswith("arxiv:")), None) or ("https://openalex.org/" + k[3:] if k.startswith("oa:") else None)
        hub_rows.append({"id": "H:" + k, "title": m["title"], "year": m.get("year"), "authors": m.get("authors") or [], "url": url, "n": len(citers), "citers": citers,
                         "cited_by": m.get("cited_by"), "via": papers[citers[0]].get("via", "openalex")})
    # branches: shared references (cosine of the reference sets, bibliographic coupling) plus direct citations, ignoring
    # references nearly everyone shares and citations of a hub (a hub is a common foundation, not a branch); weak links dropped.
    common = {k for k, v in ext.items() if len(v) > 0.4 * max(1, len(with_refs))}
    refsets = {i: set(papers[i].get("refs") or []) - common for i in with_refs}
    pair = {}
    for x, a in enumerate(with_refs):
        for b in with_refs[x + 1:]:
            s = len(refsets[a] & refsets[b])
            if s: pair[(a, b)] = s / ((len(refsets[a]) * len(refsets[b])) ** 0.5)
    for e in edges:
        if e["target"] not in hub_nodes and e["source"] not in hub_nodes:
            k = tuple(sorted((e["source"], e["target"]))); pair[k] = pair.get(k, 0) + 0.25
    wts = {}
    for (a, b), w in pair.items():
        if w >= 0.2:
            for x, y in ((a, b), (b, a)): wts.setdefault(x, {})[y] = w
    linked = [i for i in ids if i in wts]
    lab = communities(linked, wts); size = {}
    for i in linked: size[lab[i]] = size.get(lab[i], 0) + 1
    rank = {l: n for n, l in enumerate(sorted(size, key=lambda l: (-size[l], l)))}
    clusters = {i: rank[lab[i]] for i in linked if size[lab[i]] >= 2}
    n_ok = len(with_refs)
    status = "none" if not n_ok else "ok" if n_ok >= 0.5 * len(ids) else "partial"
    g.update(schema=1, updated=TODAY, status=status, papers=papers, nodes=ids, edges=edges + kept_updates, hubs=hub_rows, hub_nodes=hub_nodes, clusters=clusters,
             calls=GRAPH["calls"], errors=GRAPH["errors"], with_refs=n_ok, sources={s: sum(papers[i].get("via") == s for i in ids) for s in ("openalex", "semanticscholar")})
    g_save(topic, g)
    title = lambda i: (papers[i].get("title") or "")[:90]
    print(f"GRAPH status={status} papers={len(ids)} with_refs={n_ok} edges={len(edges)} foundations={len(hub_rows)} branches={len(set(clusters.values()))} calls={GRAPH['calls']}"
          + (f" errors={json.dumps(GRAPH['errors'])}" if GRAPH["errors"] else ""))
    for i in hub_nodes: print(f"GRAPH_HUB {i} cited by {indeg[i]} shortlisted papers (background unless it answers the question directly): {title(i)}")
    for h in hub_rows[:6]: print(f"GRAPH_FOUNDATION cited by {h['n']} shortlisted papers: {h['title'][:90]} ({h.get('year') or '?'})")
    for c in sorted(set(clusters.values())):
        mem = [i for i in ids if clusters.get(i) == c]
        print(f"GRAPH_BRANCH {c + 1}: " + ", ".join(mem[:12]) + f" — e.g. {title(mem[0])}")
    if status == "none": print("GRAPH_NONE no citation data (" + (", ".join(f"{k}: {v}" for k, v in GRAPH["errors"].items()) or "no identifiers") + "): the report draws paper–facet links only; never invent citation edges")
def graph_update(topic):
    g = g_load(topic); papers = g.get("papers") or {}
    core = {p["oa"]: i for i, p in papers.items() if p.get("oa") and p.get("kind") != "new" and i in (g.get("nodes") or [])}
    if not core: print("GRAPH_UPDATE skipped: no core paper has an OpenAlex id"); return
    last = max([u.get("date", "") for u in g.get("updates") or []] + [g.get("updated") or TODAY])
    since = (datetime.date.fromisoformat(last) - datetime.timedelta(days=30)).isoformat()  # late-indexed papers; known ones are skipped
    known = {p.get("oa") for p in papers.values() if p.get("oa")}; new, ws = [], sorted(core)
    seen_keys = {k for p in papers.values() for k in p.get("keys") or []}
    for part in [ws[i:i + 50] for i in range(0, len(ws), 50)]:
        res = g_call(oa_url("per-page=50&sort=publication_date:desc&select=" + OA_SELECT + "&filter=cites:" + "|".join(part) + ",from_publication_date:" + since))
        if res is None: print(f"GRAPH_UPDATE_FAILED {json.dumps(GRAPH['errors'])}: no new edges recorded"); return
        for w in res.get("results", []):
            if len(new) >= 15: break  # newest first; the next update picks up the rest
            wid = w["id"].rsplit("/", 1)[-1]
            if wid in known or oa_keys(w) & seen_keys: continue
            known.add(wid)
            cited = sorted({core[r.rsplit("/", 1)[-1]] for r in (w.get("referenced_works") or []) if r.rsplit("/", 1)[-1] in core})
            if not cited: continue
            nid = "N:" + wid
            papers[nid] = {"title": w.get("title"), "url": w.get("doi") or w.get("id"), "date": w.get("publication_date"), "keys": sorted(oa_keys(w)), "oa": wid,
                           "kind": "new", "added": TODAY, "via": "openalex", "authors": [((a.get("author") or {}).get("display_name") or "") for a in (w.get("authorships") or [])][:3]}
            g.setdefault("edges", []).extend({"source": nid, "target": c, "via": "openalex", "added": TODAY} for c in cited)
            new.append(nid)
            print("GRAPH_NEW " + json.dumps({"title": w.get("title"), "url": papers[nid]["url"], "date": w.get("publication_date"), "source": "citation-graph", "source_type": "paper",
                                             "cites_core": [(papers[c].get("title") or "")[:100] for c in cited]}, ensure_ascii=False))
    g["papers"] = papers; g.setdefault("updates", []).append({"date": TODAY, "since": since, "new": new}); g_save(topic, g)
    print(f"GRAPH_UPDATE new={len(new)} since={since} calls={GRAPH['calls']}")
if len(sys.argv) > 2 and sys.argv[1] in ("graph", "graph-update"):
    (graph_build(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None) if sys.argv[1] == "graph" else graph_update(sys.argv[2]))
    sys.exit(0)
queries = [l.strip() for l in open(sys.argv[1]) if l.strip()]
hits, errors = {}, {}
with cf.ThreadPoolExecutor(12) as pool:
    jobs = [pool.submit(run, fn, q, sys.argv[2]) for q in queries for fn in (arxiv, openalex, crossref)]
    # Beyond papers: code, models and datasets for the first 6 queries (GitHub's free search limit).
    jobs += [pool.submit(run, fn, q, sys.argv[2]) for q in queries[:6] for fn in (github, huggingface)]
    # Optional 3rd argument: seeds.txt, one paper title per line (benchmarks, closest works); citing papers come back as source "snowball".
    seeds = [l.strip() for l in open(sys.argv[3]) if l.strip()][:8] if len(sys.argv) > 3 else []
    jobs += [pool.submit(run, snowball, t, sys.argv[2]) for t in seeds]
    rows = []
    for job in cf.as_completed(jobs):
        for row in job.result():
            if row.get("error"):
                errors[row["source"]] = errors.get(row["source"], 0) + 1
            elif row.get("title"):
                row.setdefault("source_type", "paper")
                hits[row["source"]] = hits.get(row["source"], 0) + 1
                rows.append(row)
# Deduplicate by normalized title and rank: hit by more queries/sources and more query words in title+abstract ranks higher.
words = {w for q in queries for w in re.findall(r"[a-z0-9]{4,}", q.lower())}
merged = {}
for row in rows:
    key = re.sub(r"[^a-z0-9]", "", (row["title"] or "").lower())[:80]
    m = merged.setdefault(key, dict(row, queries=set(), sources=set()))
    m["queries"].add(row.get("query")); m["sources"].add(row["source"])
    if not m.get("abstract") and row.get("abstract"): m["abstract"] = row["abstract"]
    if not m.get("authors") and row.get("authors"): m["authors"] = row["authors"]
    if row["source"] == "arxiv": m["arxiv"] = row.get("url"); m["date"] = row.get("date") or m.get("date")  # arXiv's v1 date is the registry date  # keep the arXiv link so fetch.py can get full text
def score(m):
    text = ((m["title"] or "") + " " + (m.get("abstract") or "")).lower()
    return 2 * len(m["queries"]) + len(m["sources"]) + sum(w in text for w in words) + (3 if "snowball" in m["sources"] else 0)
ranked = sorted(merged.values(), key=score, reverse=True)
for i, m in enumerate(ranked, 1):
    m["cid"] = f"c{i}"; m["score"] = score(m); m["queries"] = sorted(map(str, m["queries"])); m["sources"] = sorted(m["sources"])
    print(json.dumps(m, ensure_ascii=False))
# Compact screening table: the ONLY candidate file the model reads (~20 KB instead of ~700 KB of raw rows).
os.makedirs("work", exist_ok=True)
name = "work/screen_" + os.path.splitext(os.path.basename(sys.argv[1]))[0] + ".tsv"
with open(name, "w", encoding="utf-8") as f:
    f.write("cid\tscore\tdate\ttype\tsources\ttitle\tabstract\n")
    for m in ranked[:80]:
        clean = lambda t, n: " ".join(str(t or "").split())[:n]
        f.write("\t".join([m["cid"], str(m["score"]), str(m.get("date") or "")[:10], m["source_type"], ",".join(m["sources"]),
                           clean(m["title"], 140), clean(m.get("abstract"), 240)]) + "\n")
print("SCREEN_TABLE " + name + f" ({min(80, len(ranked))} of {len(ranked)} deduplicated rows)", file=sys.stderr)
# Health line on stderr: copy it into search_log.md. A source with 0 hits and errors is BROKEN, not "no results".
print("SEARCH_HEALTH " + json.dumps({"queries": len(queries), "hits": hits, "errors": errors}), file=sys.stderr)
if sum(hits.get(k, 0) for k in ("arxiv", "openalex", "crossref")) < 10:
    print("SEARCH_FAILED: scholarly sources returned under 10 rows; report this, do not silently fall back.", file=sys.stderr)
    sys.exit(2)
```

## Full-text fetch script
```python
# surveyor-script fetch v6
import json, os, re, ssl, subprocess, sys, urllib.request, concurrent.futures as cf
from html import unescape
UA = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15 research-surveyor/3"}
def ctx():
    try:
        import certifi
        return ssl.create_default_context(cafile=certifi.where())
    except Exception:
        for p in ("/etc/ssl/cert.pem", "/opt/homebrew/etc/openssl@3/cert.pem", "/etc/ssl/certs/ca-certificates.crt"):
            if os.path.isfile(p):
                return ssl.create_default_context(cafile=p)
    return ssl.create_default_context()
CTX = ctx()
def get(url):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=25, context=CTX) as r:
            return r.read().decode("utf-8", "replace")
    except urllib.error.URLError as err:
        if "CERTIFICATE_VERIFY_FAILED" not in str(err):
            raise
        return subprocess.run(["curl", "-sSfL", "--max-time", "25", "-A", UA["User-Agent"], url],
                              check=True, capture_output=True).stdout.decode("utf-8", "replace")
KEEP = re.compile(r"method|approach|framework|model|experiment|evaluat|result|ablation|dataset|benchmark|limitation|discussion|conclusion", re.I)
def sections(html):
    html = re.sub(r"(?is)<(script|style|nav|header|footer|math|button)[^>]*>.*?</\1>", " ", html)
    m = re.search(r"(?is)<article[^>]*>(.*)</article>", html)
    html = m.group(1) if m else html
    def table(mm):  # a table always travels with its own caption ("Table 8: results of Llama-3-8B ..."), so rows are never read under the wrong model
        f = mm.group(0); cap = re.search(r"(?is)<figcaption[^>]*>(.*?)</figcaption>", f)
        capt = " ".join(unescape(re.sub(r"<[^>]+>", " ", cap.group(1))).split()) if cap else ""
        body = re.sub(r"(?is)<figcaption[^>]*>.*?</figcaption>", " ", f)
        body = re.sub(r"(?i)</t[dh]>", " | ", re.sub(r"(?i)</tr>", " ;; ", body))
        return " \x00TABLE [" + capt[:300] + "] " + " ".join(unescape(re.sub(r"<[^>]+>", " ", body)).split())[:2500] + "\x00 "
    html = re.sub(r"(?is)<figure[^>]*ltx_table[^>]*>.*?</figure>|<table[^>]*>.*?</table>", table, html)
    clean = lambda t: " ".join(unescape(re.sub(r"<[^>]+>", " ", t)).split())
    bits = re.split(r"(?is)<h([1-4])[^>]*>(.*?)</h\1>", html)
    out = [f"## (start)\n{clean(bits[0])[:2500]}"]
    for k in range(1, len(bits) - 2, 3):
        title, body = clean(bits[k + 1])[:120], clean(bits[k + 2])
        if KEEP.search(title) or k == 1:
            out.append(f"## {title}\n{body}")
    return out
NUM = re.compile(r"\d+(\.\d+)?\s?(%|pp|points?|x\b)|outperform|improv|baseline|accuracy|f1|success rate", re.I)
LIM = re.compile(r"limitation|future work|we do not|does not|fail|out of scope|cannot", re.I)
def focus_cut(secs, focus, limit):
    # Query-focused reading: keep the opening (abstract + contributions), then the paragraphs that carry numbers,
    # limitations or the focus words, best first, until the budget is spent. Cuts ~12k chars of sections to ~4k.
    head = secs[0][:1800]
    fw = set(re.findall(r"[a-z0-9]{4,}", focus.lower()))
    paras = []
    for s in secs[1:]:
        title = s.split("\n", 1)[0]
        body = s.split("\n", 1)[-1]
        pieces = []
        for k, chunk in enumerate(body.split("\x00")):
            pieces += [chunk.strip()] if k % 2 else re.split(r"(?<=[.!?])\s+(?=[A-Z])", chunk)  # tables stay whole
        for p in pieces:
            if len(p) < 60: continue
            if p.startswith("TABLE ["):
                paras.append((2 + sum(w in p.lower() for w in fw), title, p[:1800])); continue
            score = 2 * bool(NUM.search(p)) + 2 * bool(LIM.search(p)) + sum(w in p.lower() for w in fw)
            if score: paras.append((score, title, p[:600]))
    out, used, last = [head], len(head), None
    for score, title, p in sorted(paras, key=lambda x: -x[0]):
        if used > limit: break
        out.append((title + "\n" if title != last else "") + p); used += len(p); last = title
    return "\n\n".join(out)
def pdf_sections(url):
    # open-access PDFs (publisher OA copies): pdftotext when present, else pypdf; split on numbered/upper headings
    import shutil, tempfile
    data = subprocess.run(["curl", "-sSfL", "--max-time", "40", "-A", UA["User-Agent"], url], check=True, capture_output=True).stdout
    if not data.startswith(b"%PDF"): return sections(data.decode("utf-8", "replace"))
    with tempfile.NamedTemporaryFile(suffix=".pdf") as f:
        f.write(data); f.flush()
        if shutil.which("pdftotext"):
            text = subprocess.run(["pdftotext", "-layout", f.name, "-"], capture_output=True).stdout.decode("utf-8", "replace")
        else:
            try:
                import pypdf
                text = "\n".join(p.extract_text() or "" for p in pypdf.PdfReader(f.name).pages[:30])
            except Exception:
                raise RuntimeError("no PDF text extractor (pdftotext or pypdf)")
    text = re.sub(r"[ \t]+", " ", text)
    parts = re.split(r"\n\s*((?:\d+\.?\s+)?(?:Abstract|Introduction|Method[s]?|Approach|Experiment[s]?|Results?|Evaluation|Discussion|Limitations?|Conclusions?)[^\n]{0,60})\n", text)
    out = [f"## (start)\n{' '.join(parts[0].split())[:2500]}"]
    for k in range(1, len(parts) - 1, 2):
        out.append(f"## {parts[k].strip()[:120]}\n{' '.join(parts[k + 1].split())}")
    return out
def arxiv_id(row):
    m = re.search(r"(\d{4}\.\d{4,5})", " ".join(str(row.get(k, "")) for k in ("url", "doi", "id", "arxiv")))
    return m.group(1) if m else None
def fetch(row, outdir, limit):
    rid = row.get("id") or arxiv_id(row) or re.sub(r"\W+", "_", row.get("title", "paper"))[:40]
    aid = arxiv_id(row)
    urls = [f"https://arxiv.org/html/{aid}"] if aid else []
    if row.get("oa_url"):
        urls.append(row["oa_url"])
    for u in urls:
        try:
            if u.lower().split("?")[0].endswith(".pdf") or "/pdf" in u.lower():
                secs = pdf_sections(u)
            else:
                secs = sections(get(u))
        except Exception as err:
            last = str(err)
            continue
        text = (focus_cut(secs, FOCUS, limit) if FOCUS else "\n\n".join(secs)[:limit]).replace("\x00", "\n")
        if len(text) < 1500:
            last = "too short (probably no HTML full text)"
            continue
        path = os.path.join(outdir, f"{rid}.txt")
        open(path, "w").write(f"# {row.get('title', '')}\nsource: {u}\n\n{text}")
        return {"id": rid, "ok": True, "path": path, "chars": len(text), "source": u}
    return {"id": rid, "ok": False, "error": locals().get("last", "no full-text URL (no arXiv id or oa_url)")}
rows = [json.loads(l) for l in open(sys.argv[1]) if l.strip()]
outdir = sys.argv[2]; os.makedirs(outdir, exist_ok=True)
limit = int(sys.argv[3]) if len(sys.argv) > 3 else 4500
FOCUS = sys.argv[4] if len(sys.argv) > 4 else ""
with cf.ThreadPoolExecutor(14) as pool:
    for res in pool.map(lambda r: fetch(r, outdir, limit), rows):
        print(json.dumps(res, ensure_ascii=False))
```

## Vendored verification library (arc/)
`fast.py` imports `arc.verify` to check every arXiv citation against the real paper (catches a hallucinated reference before delivery) and never edits it by hand. Vendored verbatim from [aiming-lab/AutoResearchClaw](https://github.com/aiming-lab/AutoResearchClaw) (`researchclaw/literature`), MIT license: only `models.py` and `verify.py`, which `verify_by_arxiv_id` needs (stdlib `urllib`, no other module). The library's search clients (`search.py`, `arxiv_client.py`, `openalex_client.py`, `semantic_scholar.py`, `cache.py`) are not shipped: only `verify_by_title_search` / `verify_citations` reach them, and no Surveyor script calls those; `arc/LICENSE` and the notice at the top of `arc/__init__.py` must stay. Save each file below exactly as written to the path its fence names, under `research/scripts/` (the install command does this).

```python path=arc/__init__.py
# Vendored from github.com/aiming-lab/AutoResearchClaw (researchclaw/literature), MIT License, see LICENSE.
```

```text path=arc/LICENSE
MIT License

Copyright (c) 2026 Aiming Lab

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

```python path=arc/models.py
"""Data models for literature search results.

Paper and Author are frozen dataclasses — immutable after creation.
``Paper.to_bibtex()`` generates a valid BibTeX entry from metadata,
and ``Paper.cite_key`` returns a normalised citation key.
"""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass, field


@dataclass(frozen=True)
class Author:
    """A paper author."""

    name: str
    affiliation: str = ""

    def last_name(self) -> str:
        """Return ASCII-folded last name for citation keys."""
        parts = self.name.strip().split()
        raw = parts[-1] if parts else "unknown"
        # Fold accented characters to ASCII
        nfkd = unicodedata.normalize("NFKD", raw)
        ascii_name = nfkd.encode("ascii", "ignore").decode("ascii")
        return re.sub(r"[^a-zA-Z]", "", ascii_name).lower() or "unknown"


@dataclass(frozen=True)
class Paper:
    """A single paper from Semantic Scholar, arXiv, or similar sources.

    Fields are designed to hold the union of metadata available from both
    Semantic Scholar and arXiv APIs.
    """

    paper_id: str
    title: str
    authors: tuple[Author, ...] = ()
    year: int = 0
    abstract: str = ""
    venue: str = ""
    citation_count: int = 0
    doi: str = ""
    arxiv_id: str = ""
    url: str = ""
    source: str = ""  # "semantic_scholar" | "arxiv"
    _bibtex_override: str = field(default="", repr=False)

    # ------------------------------------------------------------------
    # Citation key
    # ------------------------------------------------------------------

    @property
    def cite_key(self) -> str:
        """Normalised citation key: ``lastname<year><keyword>``.

        Example: ``smith2024transformer``
        """
        last = self.authors[0].last_name() if self.authors else "anon"
        yr = str(self.year) if self.year else "0000"
        # First meaningful noun-ish word from title (>3 chars, alpha only)
        kw = ""
        for word in self.title.split():
            cleaned = re.sub(r"[^a-zA-Z]", "", word).lower()
            if len(cleaned) > 3 and cleaned not in _STOPWORDS:
                kw = cleaned
                break
        return f"{last}{yr}{kw}"

    # ------------------------------------------------------------------
    # BibTeX generation
    # ------------------------------------------------------------------

    def to_bibtex(self) -> str:
        """Generate a BibTeX entry string.

        If ``_bibtex_override`` was populated (e.g. from CrossRef), return
        that directly.  Otherwise construct from metadata.
        """
        if self._bibtex_override:
            return self._bibtex_override.strip()

        key = self.cite_key
        authors_str = " and ".join(a.name for a in self.authors) or "Unknown"

        # T1.4: Detect arXiv category codes used as venue (e.g. "cs.CY", "math.OC")
        # These are NOT journal names and must be treated as arXiv preprints.
        import re as _re
        _venue = self.venue or ""
        _is_arxiv_category = bool(
            _re.match(
                r"^(?:cs|math|stat|eess|physics|q-bio|q-fin|astro-ph|cond-mat|"
                r"gr-qc|hep-ex|hep-lat|hep-ph|hep-th|nlin|nucl-ex|nucl-th|"
                r"quant-ph)\.[A-Z]{2}$",
                _venue,
            )
        )

        # Decide entry type
        if _venue and not _is_arxiv_category and any(
            kw in _venue.lower()
            for kw in (
                "conference",
                "proc",
                "workshop",
                "neurips",
                "icml",
                "iclr",
                "aaai",
                "cvpr",
                "acl",
                "emnlp",
                "naacl",
                "eccv",
                "iccv",
                "sigir",
                "kdd",
                "www",
                "ijcai",
            )
        ):
            entry_type = "inproceedings"
            venue_field = f"  booktitle = {{{_venue}}},"
        elif self.arxiv_id and (not _venue or _is_arxiv_category):
            # arXiv paper: use standard format with eprint ID
            entry_type = "article"
            venue_field = f"  journal = {{arXiv preprint arXiv:{self.arxiv_id}}},"
        else:
            entry_type = "article"
            venue_field = (
                f"  journal = {{{_venue or 'Unknown'}}}," if _venue else ""
            )

        lines = [f"@{entry_type}{{{key},"]
        lines.append(f"  title = {{{self.title}}},")
        lines.append(f"  author = {{{authors_str}}},")
        lines.append(f"  year = {{{self.year or 'Unknown'}}},")
        if venue_field:
            lines.append(venue_field)
        if self.doi:
            lines.append(f"  doi = {{{self.doi}}},")
        if self.arxiv_id:
            lines.append(f"  eprint = {{{self.arxiv_id}}},")
            lines.append("  archiveprefix = {arXiv},")
        if self.url:
            lines.append(f"  url = {{{self.url}}},")
        lines.append("}")
        return "\n".join(lines)

    # ------------------------------------------------------------------
    # Serialisation helpers (for JSONL output)
    # ------------------------------------------------------------------

    def to_dict(self) -> dict[str, object]:
        """Serialise to a plain dict for JSON/JSONL output."""
        return {
            "paper_id": self.paper_id,
            "title": self.title,
            "authors": [
                {"name": a.name, "affiliation": a.affiliation} for a in self.authors
            ],
            "year": self.year,
            "abstract": self.abstract,
            "venue": self.venue,
            "citation_count": self.citation_count,
            "doi": self.doi,
            "arxiv_id": self.arxiv_id,
            "url": self.url,
            "source": self.source,
            "cite_key": self.cite_key,
        }


# Common English stopwords to skip when picking a keyword for cite_key
_STOPWORDS = frozenset(
    {
        "the",
        "and",
        "for",
        "with",
        "from",
        "that",
        "this",
        "into",
        "over",
        "upon",
        "about",
        "through",
        "using",
        "based",
        "towards",
        "toward",
        "between",
        "under",
        "more",
        "than",
        "when",
        "what",
        "which",
        "where",
        "does",
        "have",
        "been",
        "some",
        "each",
        "also",
        "much",
        "very",
        "learning",  # too generic for ML papers
    }
)
```

```python path=arc/verify.py
"""Citation verification engine — detect hallucinated references.

Verifies each BibTeX entry against real academic APIs using a three-layer
strategy:

  L1: **arXiv ID lookup** — direct ``id_list`` query to arXiv API
  L2: **DOI resolution** — HTTP GET to CrossRef ``/works/{doi}``
  L3: **Title search** — search Semantic Scholar + arXiv by title

Classifications:

  - ``VERIFIED``:      API confirms existence + title similarity ≥ 0.80
  - ``SUSPICIOUS``:    Found a paper but metadata diverges (0.50 ≤ sim < 0.80)
  - ``HALLUCINATED``:  Not found via any API or sim < 0.50
  - ``SKIPPED``:       Entry cannot be verified (no title, or all APIs unreachable)

All network I/O uses stdlib ``urllib`` — zero extra pip dependencies.
"""

from __future__ import annotations

import json
import logging
import re
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from dataclasses import dataclass, field
from enum import Enum
from typing import Sequence

from arc.models import Author, Paper

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Public enums & data classes
# ---------------------------------------------------------------------------


class VerifyStatus(str, Enum):
    """Verification outcome for a single citation."""

    VERIFIED = "verified"
    SUSPICIOUS = "suspicious"
    HALLUCINATED = "hallucinated"
    SKIPPED = "skipped"


@dataclass
class CitationResult:
    """Verification result for one BibTeX entry."""

    cite_key: str
    title: str
    status: VerifyStatus
    confidence: float  # 0.0–1.0
    method: str  # "arxiv_id" | "doi" | "title_search" | "skipped"
    details: str = ""
    matched_paper: Paper | None = None
    relevance_score: float | None = None  # 0.0–1.0, set by LLM relevance check

    def to_dict(self) -> dict[str, object]:
        d: dict[str, object] = {
            "cite_key": self.cite_key,
            "title": self.title,
            "status": self.status.value,
            "confidence": round(self.confidence, 3),
            "method": self.method,
            "details": self.details,
        }
        if self.relevance_score is not None:
            d["relevance_score"] = round(self.relevance_score, 2)
        if self.matched_paper:
            d["matched_paper"] = {
                "title": self.matched_paper.title,
                "authors": [a.name for a in self.matched_paper.authors],
                "year": self.matched_paper.year,
                "source": self.matched_paper.source,
            }
        return d


@dataclass
class VerificationReport:
    """Aggregate report for all citations in a paper."""

    total: int = 0
    verified: int = 0
    suspicious: int = 0
    hallucinated: int = 0
    skipped: int = 0
    results: list[CitationResult] = field(default_factory=list)

    @property
    def integrity_score(self) -> float:
        """Fraction of verifiable citations that are verified (0.0–1.0)."""
        verifiable = self.total - self.skipped
        if verifiable <= 0:
            return 1.0
        return round(self.verified / verifiable, 3)

    def to_dict(self) -> dict[str, object]:
        return {
            "summary": {
                "total": self.total,
                "verified": self.verified,
                "suspicious": self.suspicious,
                "hallucinated": self.hallucinated,
                "skipped": self.skipped,
                "integrity_score": self.integrity_score,
            },
            "results": [r.to_dict() for r in self.results],
        }


# ---------------------------------------------------------------------------
# BibTeX parsing
# ---------------------------------------------------------------------------

_ENTRY_RE = re.compile(
    r"@(\w+)\s*\{\s*([^,\s]+)\s*,\s*(.*?)\s*\}(?=\s*(?:@|\Z))",
    re.DOTALL,
)

# Matches all three legal BibTeX field-value syntaxes:
#   field = {…}        (brace-delimited, incl. two levels of nesting)
#   field = "…"        (quote-delimited)
#   field = 2024       (bare number, e.g. year/volume)
_FIELD_RE = re.compile(
    r"(\w+)\s*=\s*"
    r"(?:"
    r"\{((?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\}"  # group 2: {…}
    r'|"([^"]*)"'  # group 3: "…"
    r"|([^,{}\s][^,{}]*?)"  # group 4: bare value
    r")\s*(?:,|$)",
    re.DOTALL,
)


def parse_bibtex_entries(bib_text: str) -> list[dict[str, str]]:
    """Parse BibTeX text into a list of field dicts.

    Each dict contains at least ``key`` and ``type``, plus any parsed fields
    (``title``, ``author``, ``year``, ``doi``, ``eprint``, ``url``, …).

    Accepts brace-, quote-, and bare-number-delimited field values so that a
    fabricated entry cannot slip through unverified by using ``title = "…"``
    instead of ``title = {…}``.
    """
    entries: list[dict[str, str]] = []
    for m in _ENTRY_RE.finditer(bib_text):
        entry: dict[str, str] = {
            "type": m.group(1).lower(),
            "key": m.group(2).strip(),
        }
        body = m.group(3)
        for fm in _FIELD_RE.finditer(body):
            value = fm.group(2)
            if value is None:
                value = fm.group(3)
            if value is None:
                value = fm.group(4)
            entry[fm.group(1).lower()] = (value or "").strip()
        entries.append(entry)
    return entries


# ---------------------------------------------------------------------------
# Title similarity
# ---------------------------------------------------------------------------


def title_similarity(a: str, b: str) -> float:
    """Word-overlap Jaccard-ish similarity between two titles.

    Returns 0.0–1.0.  Uses max(len) as denominator so short titles don't
    inflate the score.
    """

    def _words(t: str) -> set[str]:
        return set(re.sub(r"[^a-z0-9\s]", "", t.lower()).split()) - {""}

    wa, wb = _words(a), _words(b)
    if not wa or not wb:
        return 0.0
    return len(wa & wb) / max(len(wa), len(wb))


# ---------------------------------------------------------------------------
# L1: arXiv ID verification
# ---------------------------------------------------------------------------

_ARXIV_API = "https://export.arxiv.org/api/query"
_ARXIV_NS = {"atom": "http://www.w3.org/2005/Atom"}
_ARXIV_TIMEOUT = 20


def verify_by_arxiv_id(arxiv_id: str, expected_title: str) -> CitationResult | None:
    """Look up a paper by arXiv ID and compare titles.

    Returns *None* on network failure so that the caller can fall through
    to the next verification layer.
    """
    # arXiv ID lookup uses id_list, not search_query
    params = urllib.parse.urlencode({"id_list": arxiv_id, "max_results": "1"})
    url = f"{_ARXIV_API}?{params}"

    try:
        req = urllib.request.Request(url, headers={"User-Agent": "ResearchClaw/0.1"})
        with urllib.request.urlopen(req, timeout=_ARXIV_TIMEOUT) as resp:
            data = resp.read().decode("utf-8")
    except Exception as exc:
        logger.debug("arXiv ID verification failed for %s: %s", arxiv_id, exc)
        return None

    try:
        root = ET.fromstring(data)
    except ET.ParseError:
        return None

    entries = root.findall("atom:entry", _ARXIV_NS)
    if not entries:
        return CitationResult(
            cite_key="",
            title=expected_title,
            status=VerifyStatus.HALLUCINATED,
            confidence=0.9,
            method="arxiv_id",
            details=f"arXiv ID {arxiv_id} not found in arXiv",
        )

    # arXiv returns an "error" entry when ID is invalid
    entry = entries[0]
    found_title_el = entry.find("atom:title", _ARXIV_NS)
    found_title = (
        (found_title_el.text or "").strip() if found_title_el is not None else ""
    )
    found_title = re.sub(r"\s+", " ", found_title)

    # Check for arXiv error responses (they return entry with id but title "Error")
    entry_id = entry.findtext("atom:id", "", _ARXIV_NS)
    if "api/errors" in entry_id or not found_title or found_title.lower() == "error":
        return CitationResult(
            cite_key="",
            title=expected_title,
            status=VerifyStatus.HALLUCINATED,
            confidence=0.9,
            method="arxiv_id",
            details=f"arXiv ID {arxiv_id} returned error or empty response",
        )

    sim = title_similarity(expected_title, found_title)
    if sim >= 0.80:
        return CitationResult(
            cite_key="",
            title=expected_title,
            status=VerifyStatus.VERIFIED,
            confidence=sim,
            method="arxiv_id",
            details=f"Confirmed via arXiv: '{found_title}'",
        )
    elif sim >= 0.50:
        return CitationResult(
            cite_key="",
            title=expected_title,
            status=VerifyStatus.SUSPICIOUS,
            confidence=sim,
            method="arxiv_id",
            details=f"arXiv ID exists but title differs (sim={sim:.2f}): '{found_title}'",
        )
    else:
        return CitationResult(
            cite_key="",
            title=expected_title,
            status=VerifyStatus.SUSPICIOUS,
            confidence=sim,
            method="arxiv_id",
            details=f"arXiv ID exists but title mismatch (sim={sim:.2f}): '{found_title}'",
        )


# ---------------------------------------------------------------------------
# L2: DOI verification via CrossRef
# ---------------------------------------------------------------------------

_CROSSREF_API = "https://api.crossref.org/works"
_CROSSREF_TIMEOUT = 20
_DATACITE_API = "https://api.datacite.org/dois"
_DATACITE_TIMEOUT = 15


def _verify_doi_datacite(doi: str, expected_title: str) -> CitationResult | None:
    """Fallback DOI verification via DataCite API.

    arXiv DOIs (10.48550/arXiv.*) are registered with DataCite, not CrossRef.
    Returns *None* on network failure.
    """
    encoded_doi = urllib.parse.quote(doi, safe="")
    url = f"{_DATACITE_API}/{encoded_doi}"

    try:
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": "ResearchClaw/0.1",
                "Accept": "application/json",
            },
        )
        with urllib.request.urlopen(req, timeout=_DATACITE_TIMEOUT) as resp:
            body = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        if exc.code == 404:
            return CitationResult(
                cite_key="",
                title=expected_title,
                status=VerifyStatus.HALLUCINATED,
                confidence=0.9,
                method="doi",
                details=f"DOI {doi} not found via CrossRef or DataCite",
            )
        logger.debug("DataCite HTTP error for DOI %s: %s", doi, exc)
        return None
    except Exception as exc:
        logger.debug("DataCite verification failed for %s: %s", doi, exc)
        return None

    # Extract title from DataCite response
    attrs = body.get("data", {}).get("attributes", {})
    dc_titles = attrs.get("titles", [])
    found_title = dc_titles[0].get("title", "") if dc_titles else ""

    if not found_title:
        # DOI exists in DataCite but no title — still counts as verified
        return CitationResult(
            cite_key="",
            title=expected_title,
            status=VerifyStatus.VERIFIED,
            confidence=0.85,
            method="doi",
            details=f"DOI {doi} resolves via DataCite (no title comparison)",
        )

    sim = title_similarity(expected_title, found_title)
    if sim >= 0.80:
        return CitationResult(
            cite_key="",
            title=expected_title,
            status=VerifyStatus.VERIFIED,
            confidence=sim,
            method="doi",
            details=f"Confirmed via DataCite: '{found_title}'",
        )
    elif sim >= 0.50:
        return CitationResult(
            cite_key="",
            title=expected_title,
            status=VerifyStatus.SUSPICIOUS,
            confidence=sim,
            method="doi",
            details=f"DataCite DOI resolves but title differs (sim={sim:.2f}): '{found_title}'",
        )
    else:
        return CitationResult(
            cite_key="",
            title=expected_title,
            status=VerifyStatus.SUSPICIOUS,
            confidence=sim,
            method="doi",
            details=f"DataCite DOI resolves but title mismatch (sim={sim:.2f}): '{found_title}'",
        )


def verify_by_doi(doi: str, expected_title: str) -> CitationResult | None:
    """Verify a DOI via CrossRef API, with DataCite fallback for arXiv DOIs.

    Returns *None* on network failure.
    """
    encoded_doi = urllib.parse.quote(doi, safe="")
    url = f"{_CROSSREF_API}/{encoded_doi}"

    try:
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": "ResearchClaw/0.1 (mailto:researchclaw@example.com)",
                "Accept": "application/json",
            },
        )
        with urllib.request.urlopen(req, timeout=_CROSSREF_TIMEOUT) as resp:
            body = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        if exc.code == 404:
            # CrossRef 404 — try DataCite for arXiv/DataCite DOIs
            if doi.startswith("10.48550/") or doi.startswith("10.5281/"):
                dc_result = _verify_doi_datacite(doi, expected_title)
                if dc_result is not None:
                    return dc_result
            return CitationResult(
                cite_key="",
                title=expected_title,
                status=VerifyStatus.HALLUCINATED,
                confidence=0.9,
                method="doi",
                details=f"DOI {doi} not found (HTTP 404)",
            )
        logger.debug("CrossRef HTTP error for DOI %s: %s", doi, exc)
        return None
    except Exception as exc:
        logger.debug("DOI verification failed for %s: %s", doi, exc)
        return None

    # Extract title from CrossRef response
    message = body.get("message", {})
    titles = message.get("title", [])
    found_title = titles[0] if titles else ""

    if not found_title:
        # DOI exists but no title in response — still counts as verified
        return CitationResult(
            cite_key="",
            title=expected_title,
            status=VerifyStatus.VERIFIED,
            confidence=0.85,
            method="doi",
            details=f"DOI {doi} resolves via CrossRef (no title comparison)",
        )

    sim = title_similarity(expected_title, found_title)
    if sim >= 0.80:
        return CitationResult(
            cite_key="",
            title=expected_title,
            status=VerifyStatus.VERIFIED,
            confidence=sim,
            method="doi",
            details=f"Confirmed via CrossRef: '{found_title}'",
        )
    elif sim >= 0.50:
        return CitationResult(
            cite_key="",
            title=expected_title,
            status=VerifyStatus.SUSPICIOUS,
            confidence=sim,
            method="doi",
            details=f"DOI resolves but title differs (sim={sim:.2f}): '{found_title}'",
        )
    else:
        # DOI exists but title is very different — the DOI may be real
        # but the BibTeX entry may have wrong metadata
        return CitationResult(
            cite_key="",
            title=expected_title,
            status=VerifyStatus.SUSPICIOUS,
            confidence=sim,
            method="doi",
            details=f"DOI resolves but title mismatch (sim={sim:.2f}): '{found_title}'",
        )


# ---------------------------------------------------------------------------
# L3-alt: OpenAlex title search (primary L3 source — higher rate limits)
# ---------------------------------------------------------------------------

_OPENALEX_API = "https://api.openalex.org/works"
_OPENALEX_TIMEOUT = 15
_OPENALEX_EMAIL = "researchclaw@users.noreply.github.com"


def verify_by_openalex(title: str) -> CitationResult | None:
    """Verify a paper via OpenAlex API (10K+ calls/day vs S2's ~1 req/s).

    Returns *None* only on network failure (allows fallthrough to S2).
    """
    params = urllib.parse.urlencode({
        "filter": "title.search:" + title.replace(",", " ").replace(":", " "),
        "per_page": "5",
        "mailto": _OPENALEX_EMAIL,
    })
    url = f"{_OPENALEX_API}?{params}"

    try:
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": f"ResearchClaw/0.1 (mailto:{_OPENALEX_EMAIL})",
                "Accept": "application/json",
            },
        )
        with urllib.request.urlopen(req, timeout=_OPENALEX_TIMEOUT) as resp:
            body = json.loads(resp.read().decode("utf-8"))
    except Exception as exc:
        logger.debug("OpenAlex search failed for %r: %s", title, exc)
        return None

    results = body.get("results", [])
    if not results:
        return CitationResult(
            cite_key="",
            title=title,
            status=VerifyStatus.HALLUCINATED,
            confidence=0.7,
            method="openalex",
            details="No results found via OpenAlex",
        )

    best_sim = 0.0
    best_result = None
    for r in results:
        found_title = r.get("title", "")
        if found_title:
            sim = title_similarity(title, found_title)
            if sim > best_sim:
                best_sim = sim
                best_result = r

    if best_sim >= 0.80:
        return CitationResult(
            cite_key="",
            title=title,
            status=VerifyStatus.VERIFIED,
            confidence=best_sim,
            method="openalex",
            details=f"Confirmed via OpenAlex: '{best_result.get('title', '')}'",
        )
    elif best_sim >= 0.50:
        return CitationResult(
            cite_key="",
            title=title,
            status=VerifyStatus.SUSPICIOUS,
            confidence=best_sim,
            method="openalex",
            details=f"Partial match via OpenAlex (sim={best_sim:.2f}): '{best_result.get('title', '')}'",
        )
    else:
        return CitationResult(
            cite_key="",
            title=title,
            status=VerifyStatus.HALLUCINATED,
            confidence=0.7,
            method="openalex",
            details="No close match found via OpenAlex",
        )


# ---------------------------------------------------------------------------
# Verification result cache (avoids re-verifying known papers)
# ---------------------------------------------------------------------------

import hashlib
from pathlib import Path

_CACHE_DIR = Path.home() / ".cache" / "researchclaw" / "citation_verify"


def _cache_key(title: str) -> str:
    return hashlib.sha256(title.lower().strip().encode()).hexdigest()[:16]


def _read_cache(title: str) -> CitationResult | None:
    _CACHE_DIR.mkdir(parents=True, exist_ok=True)
    cache_file = _CACHE_DIR / f"{_cache_key(title)}.json"
    if cache_file.exists():
        try:
            data = json.loads(cache_file.read_text(encoding="utf-8"))
            return CitationResult(
                cite_key=data.get("cite_key", ""),
                title=data.get("title", title),
                status=VerifyStatus(data["status"]),
                confidence=data["confidence"],
                method=data["method"],
                details=data.get("details", ""),
            )
        except (json.JSONDecodeError, KeyError, ValueError):
            return None
    return None


def _write_cache(title: str, result: CitationResult) -> None:
    _CACHE_DIR.mkdir(parents=True, exist_ok=True)
    cache_file = _CACHE_DIR / f"{_cache_key(title)}.json"
    cache_file.write_text(
        json.dumps(result.to_dict(), indent=2),
        encoding="utf-8",
    )


# ---------------------------------------------------------------------------
# L3: Title search via Semantic Scholar + arXiv
# ---------------------------------------------------------------------------


def verify_by_title_search(
    title: str,
    *,
    s2_api_key: str = "",
) -> CitationResult | None:
    """Search for a paper by title and verify its existence.

    Uses the unified ``search_papers`` function from our literature module.
    Returns *None* only on total network failure.
    """
    from arc.search import search_papers

    try:
        results = search_papers(
            title,
            limit=5,
            s2_api_key=s2_api_key,
            deduplicate=True,
        )
    except Exception as exc:
        logger.debug("Title search failed for %r: %s", title, exc)
        return None

    if not results:
        return CitationResult(
            cite_key="",
            title=title,
            status=VerifyStatus.HALLUCINATED,
            confidence=0.7,
            method="title_search",
            details="No results found via Semantic Scholar + arXiv",
        )

    # Find best title match
    best_sim = 0.0
    best_paper: Paper | None = None
    for paper in results:
        sim = title_similarity(title, paper.title)
        if sim > best_sim:
            best_sim = sim
            best_paper = paper

    if best_sim >= 0.80:
        return CitationResult(
            cite_key="",
            title=title,
            status=VerifyStatus.VERIFIED,
            confidence=best_sim,
            method="title_search",
            details=f"Found via search: '{best_paper.title}'" if best_paper else "",
            matched_paper=best_paper,
        )
    elif best_sim >= 0.50:
        return CitationResult(
            cite_key="",
            title=title,
            status=VerifyStatus.SUSPICIOUS,
            confidence=best_sim,
            method="title_search",
            details=(
                f"Partial match (sim={best_sim:.2f}): '{best_paper.title}'"
                if best_paper
                else ""
            ),
            matched_paper=best_paper,
        )
    else:
        return CitationResult(
            cite_key="",
            title=title,
            status=VerifyStatus.HALLUCINATED,
            confidence=1.0 - best_sim,
            method="title_search",
            details=(
                f"Best match too weak (sim={best_sim:.2f}): '{best_paper.title}'"
                if best_paper
                else "No match found"
            ),
        )


# ---------------------------------------------------------------------------
# Main entry point
# ---------------------------------------------------------------------------


def verify_citations(
    bib_text: str,
    *,
    s2_api_key: str = "",
    inter_verify_delay: float = 1.5,
) -> VerificationReport:
    """Verify all BibTeX entries against real academic APIs.

    Three-layer verification:

    1. If entry has ``eprint`` (arXiv ID) → arXiv API lookup
    2. If entry has ``doi`` → CrossRef API lookup
    3. Otherwise → title search via Semantic Scholar + arXiv

    Parameters
    ----------
    bib_text:
        Raw BibTeX string.
    s2_api_key:
        Optional Semantic Scholar API key for L3 title search.
    inter_verify_delay:
        Seconds to wait between API calls (rate limiting).
    """
    entries = parse_bibtex_entries(bib_text)
    report = VerificationReport(total=len(entries))

    # Adaptive delays: OpenAlex/CrossRef can be queried much faster than arXiv
    _DELAY_ARXIV = inter_verify_delay       # arXiv: conservative (1.5s default)
    _DELAY_CROSSREF = 0.3                   # CrossRef: 50 req/s polite pool
    _DELAY_OPENALEX = 0.2                   # OpenAlex: 10K/day
    api_call_count = 0

    # BUG-22: Global timeout — stop verifying after 5 minutes total
    _verify_start = time.monotonic()
    _VERIFY_TIMEOUT_SEC = 300  # 5 minutes

    for i, entry in enumerate(entries):
        # BUG-22: Check global timeout — mark remaining as SKIPPED
        if time.monotonic() - _verify_start > _VERIFY_TIMEOUT_SEC:
            logger.warning(
                "Verification timeout (%.0fs). Marking remaining %d/%d "
                "citations as SKIPPED.",
                _VERIFY_TIMEOUT_SEC, len(entries) - i, len(entries),
            )
            for remaining_entry in entries[i:]:
                _rkey = remaining_entry.get("key", f"unknown_{i}")
                _rtitle = remaining_entry.get("title", "")
                report.results.append(CitationResult(
                    cite_key=_rkey,
                    title=_rtitle,
                    status=VerifyStatus.SKIPPED,
                    confidence=0.0,
                    method="skipped",
                    details="Verification timeout exceeded",
                ))
                report.skipped += 1
            break

        key = entry.get("key", f"unknown_{i}")
        title = entry.get("title", "")
        arxiv_id = entry.get("eprint", "")
        doi = entry.get("doi", "")

        # Skip entries with no title
        if not title:
            result = CitationResult(
                cite_key=key,
                title="",
                status=VerifyStatus.SKIPPED,
                confidence=0.0,
                method="skipped",
                details="No title in BibTeX entry",
            )
            report.skipped += 1
            report.results.append(result)
            continue

        # Check cache first
        cached = _read_cache(title)
        if cached is not None:
            cached.cite_key = key
            report.results.append(cached)
            if cached.status == VerifyStatus.VERIFIED:
                report.verified += 1
            elif cached.status == VerifyStatus.SUSPICIOUS:
                report.suspicious += 1
            elif cached.status == VerifyStatus.HALLUCINATED:
                report.hallucinated += 1
            else:
                report.skipped += 1
            logger.debug("[cache] verify HIT [%s] %r → %s", key, title[:50], cached.status.value)
            continue

        result: CitationResult | None = None

        # Verification order optimized to minimize arXiv API pressure:
        #   DOI → CrossRef (fast, high limit)
        #   > OpenAlex title search (10K/day)
        #   > arXiv ID lookup (only if others fail, 1/3s)
        #   > S2 title search (last resort)

        # L2 first: DOI verification via CrossRef (fast, generous limits)
        if result is None and doi:
            if api_call_count > 0:
                time.sleep(_DELAY_CROSSREF)
            result = verify_by_doi(doi, title)
            api_call_count += 1
            if result is not None:
                logger.info(
                    "L2 DOI [%s] %s → %s (%.2f)",
                    key,
                    doi,
                    result.status.value,
                    result.confidence,
                )

        # L3a: OpenAlex title search (high rate limits, good coverage)
        if result is None:
            if api_call_count > 0:
                time.sleep(_DELAY_OPENALEX)
            result = verify_by_openalex(title)
            api_call_count += 1
            if result is not None:
                logger.info(
                    "L3a OpenAlex [%s] %r → %s (%.2f)",
                    key,
                    title[:50],
                    result.status.value,
                    result.confidence,
                )

        # L1: arXiv ID — only if DOI and OpenAlex both failed
        if result is None and arxiv_id:
            if api_call_count > 0:
                time.sleep(_DELAY_ARXIV)
            result = verify_by_arxiv_id(arxiv_id, title)
            api_call_count += 1
            if result is not None:
                logger.info(
                    "L1 arXiv ID [%s] %s → %s (%.2f)",
                    key,
                    arxiv_id,
                    result.status.value,
                    result.confidence,
                )

        # L3b: S2 title search — last resort fallback
        if result is None:
            result = verify_by_title_search(title, s2_api_key=s2_api_key)
            api_call_count += 1
            if result is not None:
                logger.info(
                    "L3b S2 [%s] %r → %s (%.2f)",
                    key,
                    title[:50],
                    result.status.value,
                    result.confidence,
                )

        # Fallback: all layers failed (network issues)
        if result is None:
            result = CitationResult(
                cite_key=key,
                title=title,
                status=VerifyStatus.SKIPPED,
                confidence=0.0,
                method="skipped",
                details="All verification methods failed (network error?)",
            )


        result = CitationResult(
            cite_key=key,
            title=result.title,
            status=result.status,
            confidence=result.confidence,
            method=result.method,
            details=result.details,
            matched_paper=result.matched_paper,
        )

        # Cache the result (skip SKIPPED — network failures shouldn't be cached)
        if result.status != VerifyStatus.SKIPPED:
            _write_cache(title, result)

        if result.status == VerifyStatus.VERIFIED:
            report.verified += 1
        elif result.status == VerifyStatus.SUSPICIOUS:
            report.suspicious += 1
        elif result.status == VerifyStatus.HALLUCINATED:
            report.hallucinated += 1
        else:
            report.skipped += 1

        report.results.append(result)

    return report


# ---------------------------------------------------------------------------
# Post-processing helpers
# ---------------------------------------------------------------------------


def filter_verified_bibtex(
    bib_text: str,
    report: VerificationReport,
    *,
    include_suspicious: bool = True,
) -> str:
    """Return a cleaned BibTeX string with only verified entries.

    Parameters
    ----------
    bib_text:
        Original BibTeX string.
    report:
        Verification report from ``verify_citations()``.
    include_suspicious:
        If True, keep SUSPICIOUS entries.  If False, only keep VERIFIED.
    """
    # Build set of keys to keep
    keep_keys: set[str] = set()
    for r in report.results:
        if r.status == VerifyStatus.VERIFIED:
            keep_keys.add(r.cite_key)
        elif r.status == VerifyStatus.SUSPICIOUS and include_suspicious:
            keep_keys.add(r.cite_key)
        elif r.status == VerifyStatus.SKIPPED:
            keep_keys.add(r.cite_key)  # keep unverifiable entries

    # Rebuild BibTeX keeping only entries whose keys are in keep_keys
    kept: list[str] = []
    for m in _ENTRY_RE.finditer(bib_text):
        key = m.group(2).strip()
        if key in keep_keys:
            kept.append(m.group(0))

    return "\n\n".join(kept) + "\n" if kept else ""


def annotate_paper_hallucinations(
    paper_text: str,
    report: VerificationReport,
) -> str:
    """Remove hallucinated citations from paper text.

    - HALLUCINATED citations: removed from text (recorded in verification report)
    - SUSPICIOUS/VERIFIED/SKIPPED: left as-is

    Works with both ``\\cite{key}`` (LaTeX) and ``[key]`` (Markdown) formats.
    """
    hallucinated_keys: set[str] = set()
    for r in report.results:
        if r.status == VerifyStatus.HALLUCINATED:
            hallucinated_keys.add(r.cite_key)

    if not hallucinated_keys:
        return paper_text

    result = paper_text

    # Handle \cite{key1, key2} format — remove only hallucinated keys
    def _replace_latex(m: re.Match[str]) -> str:
        keys = [k.strip() for k in m.group(1).split(",")]
        kept = [k for k in keys if k not in hallucinated_keys]
        if not kept:
            return ""  # All keys hallucinated — remove entire cite
        return "\\cite{" + ", ".join(kept) + "}"

    result = re.sub(r"\\cite\{([^}]+)\}", _replace_latex, result)

    # Handle [key1, key2] and [key1; key2] format (Markdown multi-key)
    _CITE_KEY_PAT = r"[a-zA-Z]+\d{4}[a-zA-Z]*"

    def _replace_markdown_multi(m: re.Match[str]) -> str:
        keys = [k.strip() for k in re.split(r"[,;]\s*", m.group(1))]
        kept = [k for k in keys if k not in hallucinated_keys]
        if not kept:
            return ""
        return "[" + ", ".join(kept) + "]"

    result = re.sub(
        rf"\[({_CITE_KEY_PAT}(?:\s*[,;]\s*{_CITE_KEY_PAT})*)\]",
        _replace_markdown_multi,
        result,
    )

    # Clean up artifacts: double spaces, empty parenthetical citations, orphan punctuation
    result = re.sub(r" {2,}", " ", result)
    result = re.sub(r"\(\s*\)", "", result)
    result = re.sub(r"\[\s*\]", "", result)

    return result
```

## Output
candidates_free.jsonl, candidates_web.jsonl, seeds.txt, facets.json, graph.json, fulltext/, candidates_exa.jsonl, search_log.md, evidence.jsonl, local full-text copies (all under the topic's work/). On the fast path fast.py writes the same evidence.jsonl and fulltext/ itself.

## Quality checklist
- [ ] Searches were filtered to the window; the web wave ran; seeds.txt was snowballed; successors of older key papers were checked.
- [ ] Closest prior work is read in full or explicitly marked unread; no hub took a reading slot it did not earn; every branch and facet has a read paper or says it has none.
- [ ] Every number used later has a locator copied from the fetched text; metric definitions were checked.

## Guardrails
**Never:** invent a source, quote or number; treat a title match as support; exceed the Exa caps; send the owner's private documents to a search service; edit the vendored arc/ library.
**Ask first:** paid sources or any download that needs credentials.

## Example
A quick run on MCP tool-selection turns up four 2026 candidates; read three in full via arXiv HTML and one via Exa contents, note a fifth, closer paper cited by two of them, then write evidence.jsonl with read_depth per source and the locator of every number.
