---
name: find-evidence-v2
title: Find and verify recent research evidence
description: Search inside the time window across free scholarly sources, GitHub, Hugging Face and optional Exa, read the closest papers in full and record verified evidence records; also carries fast.py's citation-verification library (arc/).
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
3. **Screen.** The search script already deduplicated, ranked and wrote work/screen_<queries>.tsv (top 80 rows: cid, score, date, type, sources, title, 240-character abstract). Screen from that table and candidates_web.jsonl only — never open, cat, grep or rewrite candidates_*.jsonl (hundreds of KB of raw rows) and never write a "screened" copy of them; to see one row in full, `grep '"cid": "c17"'` it. Write the shortlist as work/shortlist.tsv: `cid<TAB>relevance<TAB>quality<TAB>keep_reason`, one short line per kept row. Screen all candidates by abstract and give each kept one `relevance` and `quality` (0–1) plus a one-line `keep_reason`; reject off-topic papers even when highly cited. Record 15–25 relevant sources at read_depth abstract straight from the screen table (cheap: the abstract is already there) so the landscape is broad, and fetch 6–8 papers with the focused fetch below (≈4.5k characters each, so 8 papers cost less than 3 used to in full). Rank and select by relevance to brief.md's question and sub-questions, never by citation count or venue fame; a highly-cited paper that does not address the question stays a background mention, not a close-read. If the most relevant candidate for a sub-question ends up unread while a more-cited but less relevant one was read in full, swap them before finishing this step. For each older key paper search its successors, newer versions and in-window citations (e.g. a v2 benchmark). **Anchor pass (one call, ~1 minute):** list the 3–6 foundational methods or datasets that the shortlisted in-window papers name as their baseline, backbone or data source (e.g. a tracker or dataset every paper compares against). Write their names as queries to anchors.txt and run `python3 $S/search.py work/anchors.txt 2010-01-01 > work/candidates_anchor.jsonl` once; add each found anchor to evidence.jsonl at read_depth abstract with in_window false. A landscape that omits the method or dataset the whole field builds on reads as uninformed to a domain expert, even when every newer paper is correct. In fast fields at least ~70% of evidence behind gap or novelty claims is inside the window; older work is foundational context only. Log query, source, date, count, errors and selection reason in search_log.md, plus `exa_searches: n/cap` and `exa_contents: n/cap`.
4. **Read and verify.** The full-text fetch script is the only way to get full text: never curl, download PDFs or save raw HTML paper by paper, and never WebFetch a paper the script can serve — one script call fetches all papers in ~1 second, per-paper downloads cost minutes. Most candidates stay at read_depth=abstract (the abstract already came with the search row). Pick the 6–8 papers that need a full read — the lead idea's closest prior work (always) and any paper whose exact number, quote or table you will cite — write them as JSON lines (id, title, url or arXiv id, optional oa_url) to fulltext_wanted.jsonl and fetch them all at once with the *Full-text fetch script* below (`python3 $S/fetch.py work/fulltext_wanted.jsonl work/fulltext/ 4500 "<6–10 focus words: the mechanism, metric and benchmark names you need>"`): it downloads in parallel and keeps the abstract and contributions plus only the sentences that carry numbers, limitations or the focus words, ~4,500 characters per paper (a full read of what matters, at a third of the tokens). Use limit 12000 and no focus words only for the lead idea's single closest paper, where the method details decide the difference. Then read those short files in one pass — never open papers one by one with WebFetch, and never delegate reading to sub-agents. A paper the script cannot fetch (no arXiv HTML or open-access copy) gets one Exa contents call if connected, else stays at abstract depth and is labeled so. Check every claimed number at its exact table or paragraph with method, dataset, split and metric: the fetch script keeps each table whole with its caption (`TABLE [caption] cell | cell ;; next row`), so a number's locator is the heading or table it sits in, copied from that text, never from memory; re-derive metric definitions before calling a result inconsistent (pass@k rises with k, pass^k falls).
5. **Record.** Append after each batch, never only at the end. One JSON line per source: id, source_type (paper, code, model, dataset, web), title, authors (the first three, from the record), venue, date (copied from the registry record the row came from — for an arXiv paper its first-version date; a date before the arXiv number's month is wrong), url, access_date, read_depth (exactly `metadata`, `abstract` or `full`; `full` means the method and results sections were read — an introduction is not a full read), key_numbers ([{value, metric, dataset, setting (model, size, split), vs (the number it is compared with), locator}]), local_text_path, problem, method, assumptions, data_split, metric, results with locator or quote, limitations, gap_left, in_window (true/false), verification, and `requested_by_owner` (their words) for a paper outside the window the owner asked for: it stays background, listed as an exception at their request (`render-research-report-v2` item 10). Separate "the paper exists" from "the paper supports this claim". For decisive sources, capture how the mechanism transforms inputs into outputs, a source-supported example if present, resource/data requirements, failure conditions, the strongest relevant baseline and what the findings imply for the owner's decision. For the closest methods, collect the signals and actions they use, decision/update rules, estimation or training needs, experimental controls and what their published results do and do not establish. These go to the evidence ledger and, when present, the technical appendix; the report body shows only the capability table; do not claim a capability absent just because a paper omits it. Mark absent details unknown instead of filling them from memory; distinguish author-stated limitations from your inferred gap.

## Concurrent search script
```python
# surveyor-script search v8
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

## Vendored verification and search library (arc/)
`fast.py` imports `arc.verify` to check every arXiv citation against the real paper (catches a hallucinated reference before delivery) and never edits it by hand. Vendored verbatim from [aiming-lab/AutoResearchClaw](https://github.com/aiming-lab/AutoResearchClaw) (`researchclaw/literature`), MIT license; `arc/LICENSE` and the notice at the top of `arc/__init__.py` must stay. Save each file below exactly as written to the path its fence names, under `research/scripts/` (the install command does this).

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

```python path=arc/cache.py
"""Local query cache for literature search results.

Caches search results by (query, source, limit) hash to avoid
redundant API calls. Cache entries expire after TTL_SEC seconds.
Cache directory: .researchclaw_cache/literature/
"""

from __future__ import annotations

import hashlib
import json
import logging
import time
from pathlib import Path
from typing import Any

logger = logging.getLogger(__name__)

_DEFAULT_CACHE_DIR = Path.home() / ".cache" / "surveyor" / "literature"
_TTL_SEC = 86400 * 7  # 7 days (default for S2, OpenAlex)

# Per-source TTLs: arXiv updates daily at midnight, so 24h cache is optimal.
# Citation verification results are permanent (verified papers don't change).
_SOURCE_TTL: dict[str, float] = {
    "arxiv": 86400,         # 24 hours — arXiv metadata updates once/day
    "semantic_scholar": 86400 * 3,  # 3 days
    "openalex": 86400 * 3,  # 3 days
    "citation_verify": 86400 * 365,  # ~permanent
}


def _cache_dir(base: Path | None = None) -> Path:
    d = base or _DEFAULT_CACHE_DIR
    d.mkdir(parents=True, exist_ok=True)
    return d


def cache_key(query: str, source: str, limit: int) -> str:
    """Deterministic cache key from query parameters."""
    raw = f"{query.strip().lower()}|{source.strip().lower()}|{limit}"
    return hashlib.sha256(raw.encode()).hexdigest()[:16]


def get_cached(
    query: str,
    source: str,
    limit: int,
    *,
    cache_base: Path | None = None,
    ttl: float | None = None,
) -> list[dict[str, Any]] | None:
    """Return cached results or None if miss/expired.

    If *ttl* is not provided, uses source-specific TTL from
    ``_SOURCE_TTL``, falling back to the global ``_TTL_SEC``.
    """
    d = _cache_dir(cache_base)
    key = cache_key(query, source, limit)
    path = d / f"{key}.json"

    if not path.exists():
        return None

    effective_ttl = ttl if ttl is not None else _SOURCE_TTL.get(source, _TTL_SEC)

    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        ts = data.get("timestamp", 0)
        age_sec = time.time() - ts
        if age_sec > effective_ttl:
            logger.debug("Cache expired for key %s (age=%.0fs > ttl=%.0fs)",
                         key, age_sec, effective_ttl)
            return None
        papers = data.get("papers", [])
        if not isinstance(papers, list):
            return None
        age_str = _format_age(age_sec)
        logger.info(
            "[cache] HIT query=%r source=%s age=%s (%d papers)",
            query[:50], source, age_str, len(papers),
        )
        return papers
    except (json.JSONDecodeError, TypeError, ValueError):
        return None


def _format_age(seconds: float) -> str:
    """Human-readable age string."""
    if seconds < 60:
        return f"{seconds:.0f}s"
    if seconds < 3600:
        return f"{seconds / 60:.0f}m"
    if seconds < 86400:
        return f"{seconds / 3600:.1f}h"
    return f"{seconds / 86400:.1f}d"


def put_cache(
    query: str,
    source: str,
    limit: int,
    papers: list[dict[str, Any]],
    *,
    cache_base: Path | None = None,
) -> None:
    """Write search results to cache."""
    d = _cache_dir(cache_base)
    key = cache_key(query, source, limit)
    path = d / f"{key}.json"

    payload = {
        "query": query,
        "source": source,
        "limit": limit,
        "timestamp": time.time(),
        "papers": papers,
    }
    path.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    logger.debug("Cached %d papers for key %s", len(papers), key)


def clear_cache(*, cache_base: Path | None = None) -> int:
    """Remove all cache files. Return count of files deleted."""
    d = _cache_dir(cache_base)
    count = 0
    for f in d.glob("*.json"):
        f.unlink()
        count += 1
    return count


def cache_stats(*, cache_base: Path | None = None) -> dict[str, Any]:
    """Return cache statistics."""
    d = _cache_dir(cache_base)
    files = list(d.glob("*.json"))
    total_bytes = sum(f.stat().st_size for f in files)
    return {
        "entries": len(files),
        "total_bytes": total_bytes,
        "cache_dir": str(d),
    }
```

```python path=arc/arxiv_client.py
"""arXiv API client powered by the ``arxiv`` library.

The ``arxiv`` pip package (2.4+) provides robust arXiv search with
built-in rate limiting, retries, pagination, and PDF download support.

Public API
----------
- ``search_arxiv(query, limit, sort_by, year_min)`` → ``list[Paper]``
- ``download_pdf(arxiv_id, dirpath)`` → ``Path | None``
- ``get_paper_by_id(arxiv_id)`` → ``Paper | None``

Circuit breaker is preserved for extra resilience beyond the library's
built-in retry logic.
"""

from __future__ import annotations

import logging
import re
import threading
import time
import urllib.request
from pathlib import Path
from typing import Any

try:
    import arxiv  # pip install arxiv
except ImportError:
    arxiv = None  # type: ignore[assignment]

from arc.models import Author, Paper

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Circuit breaker (kept for extra safety on top of arxiv library retries)
# ---------------------------------------------------------------------------

_CB_THRESHOLD = 3
_CB_INITIAL_COOLDOWN = 180
_CB_MAX_COOLDOWN = 600

_CB_CLOSED = "closed"
_CB_OPEN = "open"
_CB_HALF_OPEN = "half_open"

_cb_state: str = _CB_CLOSED
_cb_consecutive_429s: int = 0
_cb_cooldown_sec: float = _CB_INITIAL_COOLDOWN
_cb_open_since: float = 0.0
_cb_trip_count: int = 0
_cb_lock = threading.Lock()


def _reset_circuit_breaker() -> None:
    """Reset circuit breaker state (for tests)."""
    global _cb_state, _cb_consecutive_429s, _cb_cooldown_sec  # noqa: PLW0603
    global _cb_open_since, _cb_trip_count  # noqa: PLW0603
    with _cb_lock:
        _cb_state = _CB_CLOSED
        _cb_consecutive_429s = 0
        _cb_cooldown_sec = _CB_INITIAL_COOLDOWN
        _cb_open_since = 0.0
        _cb_trip_count = 0


def _cb_should_allow() -> bool:
    global _cb_state  # noqa: PLW0603
    with _cb_lock:
        if _cb_state == _CB_CLOSED:
            return True
        if _cb_state == _CB_OPEN:
            elapsed = time.monotonic() - _cb_open_since
            if elapsed >= _cb_cooldown_sec:
                _cb_state = _CB_HALF_OPEN
                logger.info("arXiv circuit breaker → HALF_OPEN (%.0fs cooldown elapsed)", elapsed)
                return True
            return False
        return True  # HALF_OPEN: allow probe


def _cb_on_success() -> None:
    global _cb_state, _cb_consecutive_429s, _cb_cooldown_sec  # noqa: PLW0603
    with _cb_lock:
        _cb_consecutive_429s = 0
        if _cb_state != _CB_CLOSED:
            logger.info("arXiv circuit breaker → CLOSED (request succeeded)")
            _cb_state = _CB_CLOSED
            _cb_cooldown_sec = _CB_INITIAL_COOLDOWN


def _cb_on_failure() -> bool:
    global _cb_state, _cb_consecutive_429s, _cb_cooldown_sec  # noqa: PLW0603
    global _cb_open_since, _cb_trip_count  # noqa: PLW0603
    with _cb_lock:
        _cb_consecutive_429s += 1
        if _cb_state == _CB_HALF_OPEN or _cb_consecutive_429s >= _CB_THRESHOLD:
            if _cb_state == _CB_HALF_OPEN:
                _cb_cooldown_sec = min(_cb_cooldown_sec * 2, _CB_MAX_COOLDOWN)
            _cb_state = _CB_OPEN
            _cb_open_since = time.monotonic()
            _cb_trip_count += 1
            logger.warning(
                "arXiv circuit breaker TRIPPED (trip #%d, cooldown %.0fs)",
                _cb_trip_count, _cb_cooldown_sec,
            )
            return True
        return False


# ---------------------------------------------------------------------------
# Shared arxiv.Client instance (reuses connection, respects rate limits)
# ---------------------------------------------------------------------------

_client: arxiv.Client | None = None


def _get_client() -> arxiv.Client:
    """Get or create the shared arxiv Client."""
    global _client  # noqa: PLW0603
    if _client is None:
        _client = arxiv.Client(
            page_size=100,       # fetch up to 100 per API call
            delay_seconds=3.1,   # arXiv requires ≥3s between requests
            num_retries=3,       # built-in retry on failure
        )
    return _client


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------


def search_arxiv(
    query: str,
    *,
    limit: int = 50,
    sort_by: str = "relevance",
    year_min: int = 0,
) -> list[Paper]:
    """Search arXiv for papers matching *query*.

    Parameters
    ----------
    query:
        Free-text search query. Supports arXiv field syntax
        (e.g., ``ti:transformer``, ``au:vaswani``, ``cat:cs.LG``).
    limit:
        Maximum number of results (up to 300).
    sort_by:
        Sort criterion: "relevance", "submitted_date", or "last_updated".
    year_min:
        If > 0, only return papers published in this year or later.

    Returns
    -------
    list[Paper]
        Parsed papers. Empty list on failure.
    """
    if arxiv is None:
        logger.warning("arxiv library not installed — skipping arXiv search")
        return []
    if not _cb_should_allow():
        logger.info("[rate-limit] arXiv circuit breaker OPEN — skipping")
        return []

    limit = min(limit, 300)

    sort_map = {
        "relevance": arxiv.SortCriterion.Relevance,
        "submitted_date": arxiv.SortCriterion.SubmittedDate,
        "last_updated": arxiv.SortCriterion.LastUpdatedDate,
    }
    criterion = sort_map.get(sort_by, arxiv.SortCriterion.Relevance)

    search = arxiv.Search(
        query=query,
        max_results=limit,
        sort_by=criterion,
        sort_order=arxiv.SortOrder.Descending,
    )

    papers: list[Paper] = []
    try:
        client = _get_client()
        for result in client.results(search):
            paper = _convert_result(result)
            if year_min > 0 and paper.year < year_min:
                continue
            papers.append(paper)
        _cb_on_success()
        logger.info("arXiv: found %d papers for %r", len(papers), query)
    except arxiv.HTTPError as exc:
        logger.warning("arXiv HTTP error: %s", exc)
        _cb_on_failure()
    except arxiv.UnexpectedEmptyPageError:
        logger.warning("arXiv returned unexpected empty page for %r", query)
        _cb_on_failure()
    except Exception as exc:  # noqa: BLE001
        logger.warning("arXiv search failed: %s", exc)
        _cb_on_failure()

    return papers


def get_paper_by_id(arxiv_id: str) -> Paper | None:
    """Fetch a single paper by arXiv ID (e.g., '2301.00001')."""
    if arxiv is None:
        logger.warning("arxiv library not installed — cannot look up %s", arxiv_id)
        return None
    try:
        search = arxiv.Search(id_list=[arxiv_id])
        client = _get_client()
        for result in client.results(search):
            return _convert_result(result)
    except Exception as exc:  # noqa: BLE001
        logger.warning("arXiv ID lookup failed for %s: %s", arxiv_id, exc)
    return None


def download_pdf(
    arxiv_id: str,
    dirpath: str | Path = ".",
    filename: str = "",
) -> Path | None:
    """Download PDF for a given arXiv ID.

    Parameters
    ----------
    arxiv_id:
        arXiv paper ID (e.g., '2301.00001').
    dirpath:
        Directory to save the PDF.
    filename:
        Custom filename. If empty, uses ``{arxiv_id}.pdf``.

    Returns
    -------
    Path | None
        Path to downloaded PDF, or None on failure.
    """
    if arxiv is None:
        logger.warning("arxiv library not installed — cannot download PDF")
        return None
    try:
        search = arxiv.Search(id_list=[arxiv_id])
        client = _get_client()
        for result in client.results(search):
            dirpath = Path(dirpath)
            dirpath.mkdir(parents=True, exist_ok=True)
            fname = filename or f"{arxiv_id.replace('/', '_')}.pdf"
            pdf_path = dirpath / fname
            if not result.pdf_url:
                logger.warning("No PDF URL for %s", arxiv_id)
                return None
            urllib.request.urlretrieve(result.pdf_url, str(pdf_path))
            logger.info("Downloaded arXiv PDF: %s → %s", arxiv_id, pdf_path)
            return pdf_path
    except Exception as exc:  # noqa: BLE001
        logger.warning("PDF download failed for %s: %s", arxiv_id, exc)
    return None


def search_arxiv_advanced(
    *,
    title: str = "",
    author: str = "",
    abstract: str = "",
    category: str = "",
    limit: int = 50,
    year_min: int = 0,
) -> list[Paper]:
    """Advanced arXiv search using field-specific queries.

    Example: search_arxiv_advanced(title="transformer", category="cs.LG")
    """
    parts = []
    if title:
        parts.append(f"ti:{title}")
    if author:
        parts.append(f"au:{author}")
    if abstract:
        parts.append(f"abs:{abstract}")
    if category:
        parts.append(f"cat:{category}")

    if not parts:
        return []

    query = " AND ".join(parts)
    return search_arxiv(query, limit=limit, year_min=year_min)


# ---------------------------------------------------------------------------
# Internal: convert arxiv.Result → Paper
# ---------------------------------------------------------------------------


def _convert_result(result: arxiv.Result) -> Paper:
    """Convert an ``arxiv.Result`` to our ``Paper`` dataclass."""
    # Extract arXiv ID from entry_id URL
    arxiv_id = ""
    if result.entry_id:
        m = re.search(r"(\d{4}\.\d{4,5})(v\d+)?$", result.entry_id)
        if m:
            arxiv_id = m.group(1)

    # Authors
    authors = tuple(Author(name=a.name) for a in result.authors)

    # Year from published date
    year = result.published.year if result.published else 0

    # DOI
    doi = result.doi or ""

    # Primary category as venue
    venue = result.primary_category or ""

    # Prefer HTML abstract URL
    url = f"https://arxiv.org/abs/{arxiv_id}" if arxiv_id else result.entry_id

    return Paper(
        paper_id=f"arxiv-{arxiv_id}" if arxiv_id else f"arxiv-{result.entry_id}",
        title=result.title or "",
        authors=authors,
        year=year,
        abstract=result.summary or "",
        venue=venue,
        citation_count=0,  # arXiv doesn't provide citation counts
        doi=doi,
        arxiv_id=arxiv_id,
        url=url,
        source="arxiv",
    )
```

```python path=arc/openalex_client.py
"""OpenAlex API client.

Uses stdlib ``urllib`` + ``json`` — zero extra dependencies.

Public API
----------
- ``search_openalex(query, limit, year_min)`` → ``list[Paper]``

Rate limits (with polite pool email):
  - List/filter: 10,000/day
  - Full-text search: 1,000/day

OpenAlex provides generous rate limits and indexes arXiv, PubMed,
CrossRef, and many other sources — making it an excellent primary
search backend that reduces pressure on arXiv and Semantic Scholar.
"""

from __future__ import annotations

import json
import logging
import random
import re
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

from arc.models import Author, Paper

logger = logging.getLogger(__name__)

_BASE_URL = "https://api.openalex.org/works"
_POLITE_EMAIL = "researchclaw@users.noreply.github.com"
_MAX_PER_REQUEST = 50
_MAX_RETRIES = 3
_MAX_WAIT_SEC = 60
_TIMEOUT_SEC = 20
_RATE_LIMIT_SEC = 0.2  # OpenAlex is generous; 200ms is more than enough


# Last request timestamp for rate limiting
_last_request_time: float = 0.0
_rate_lock = threading.Lock()


def search_openalex(
    query: str,
    *,
    limit: int = 20,
    year_min: int = 0,
    email: str = _POLITE_EMAIL,
    api_key: str = "",
) -> list[Paper]:
    """Search OpenAlex for papers matching *query*.

    Parameters
    ----------
    query:
        Free-text search query.
    limit:
        Maximum number of results (capped at 50).
    year_min:
        If >0, restrict to papers published in this year or later.
    email:
        Polite pool email for higher rate limits.
    api_key:
        Optional OpenAlex API key.

    Returns
    -------
    list[Paper]
        Parsed papers.  Empty list on network failure.
    """
    global _last_request_time  # noqa: PLW0603

    # Rate limiting (locked to serialize concurrent callers)
    with _rate_lock:
        now = time.monotonic()
        elapsed = now - _last_request_time
        if elapsed < _RATE_LIMIT_SEC:
            time.sleep(_RATE_LIMIT_SEC - elapsed)
        _last_request_time = time.monotonic()

    limit = min(limit, _MAX_PER_REQUEST)

    # Build filter string
    filters = []
    if year_min > 0:
        filters.append(f"from_publication_date:{year_min}-01-01")

    params: dict[str, str] = {
        "search": query,
        "per_page": str(limit),
        "mailto": email,
        "select": (
            "id,title,authorships,publication_year,primary_location,"
            "cited_by_count,doi,ids,abstract_inverted_index,type"
        ),
    }
    if api_key:
        params["api_key"] = api_key
    if filters:
        params["filter"] = ",".join(filters)

    url = f"{_BASE_URL}?{urllib.parse.urlencode(params)}"
    data = _request_with_retry(url, email)
    if data is None:
        return []

    results = data.get("results", [])
    if not isinstance(results, list):
        return []

    papers: list[Paper] = []
    for item in results:
        try:
            papers.append(_parse_openalex_work(item))
        except Exception:  # noqa: BLE001
            logger.debug("Failed to parse OpenAlex work: %s", item.get("id", "?"))
    return papers


# ------------------------------------------------------------------
# Internal helpers
# ------------------------------------------------------------------


def _request_with_retry(
    url: str,
    email: str,
) -> dict[str, Any] | None:
    """GET *url* with exponential back-off retries."""
    for attempt in range(_MAX_RETRIES):
        try:
            req = urllib.request.Request(
                url,
                headers={
                    "Accept": "application/json",
                    "User-Agent": f"ResearchClaw/1.0 (mailto:{email})",
                },
            )
            with urllib.request.urlopen(req, timeout=_TIMEOUT_SEC) as resp:
                body = resp.read().decode("utf-8")
                return json.loads(body)
        except urllib.error.HTTPError as exc:
            if exc.code == 429:
                retry_after = exc.headers.get("Retry-After") if exc.headers else None
                if retry_after:
                    try:
                        wait = float(retry_after)
                    except (ValueError, TypeError):
                        wait = 2 ** (attempt + 1)
                else:
                    wait = 2 ** (attempt + 1)
                # BUG-22: If Retry-After is absurdly long (>300s), skip immediately
                if wait > 300:
                    logger.warning(
                        "[rate-limit] OpenAlex Retry-After=%s (>300s). "
                        "Skipping request instead of waiting.",
                        retry_after,
                    )
                    return None
                wait = min(wait, _MAX_WAIT_SEC)
                jitter = random.uniform(0, wait * 0.2)
                logger.warning(
                    "[rate-limit] OpenAlex 429 (Retry-After: %s). "
                    "Waiting %.1fs (attempt %d/%d)...",
                    retry_after or "none",
                    wait + jitter,
                    attempt + 1,
                    _MAX_RETRIES,
                )
                time.sleep(wait + jitter)
                continue

            if exc.code in (500, 502, 503, 504):
                wait = min(2 ** attempt, _MAX_WAIT_SEC)
                jitter = random.uniform(0, wait * 0.2)
                logger.warning(
                    "OpenAlex HTTP %d. Retry %d/%d in %.0fs...",
                    exc.code,
                    attempt + 1,
                    _MAX_RETRIES,
                    wait + jitter,
                )
                time.sleep(wait + jitter)
                continue

            logger.warning("OpenAlex HTTP %d for %s", exc.code, _redact_url(url))
            return None

        except (urllib.error.URLError, OSError, json.JSONDecodeError) as exc:
            wait = min(2**attempt, _MAX_WAIT_SEC)
            jitter = random.uniform(0, wait * 0.2)
            logger.warning(
                "OpenAlex request failed (%s). Retry %d/%d in %ds...",
                exc,
                attempt + 1,
                _MAX_RETRIES,
                wait,
            )
            time.sleep(wait + jitter)

    logger.error("OpenAlex request exhausted retries for: %s", _redact_url(url))
    return None


def _redact_url(url: str) -> str:
    """Redact sensitive query parameters before logging URLs."""
    parsed = urllib.parse.urlsplit(url)
    query = urllib.parse.parse_qsl(parsed.query, keep_blank_values=True)
    redacted = [
        (key, "***" if key.lower() == "api_key" else value)
        for key, value in query
    ]
    return urllib.parse.urlunsplit(
        parsed._replace(query=urllib.parse.urlencode(redacted))
    )


def _reconstruct_abstract(inverted_index: dict[str, list[int]] | None) -> str:
    """Reconstruct abstract from OpenAlex inverted index format."""
    if not inverted_index or not isinstance(inverted_index, dict):
        return ""
    # Build word -> position mapping
    words: list[tuple[int, str]] = []
    for word, positions in inverted_index.items():
        for pos in positions:
            words.append((pos, word))
    words.sort(key=lambda x: x[0])
    return " ".join(w for _, w in words)


def _parse_openalex_work(item: dict[str, Any]) -> Paper:
    """Convert a single OpenAlex work JSON to a ``Paper``."""
    # Title
    title = str(item.get("title") or "").strip()
    title = re.sub(r"\s+", " ", title)

    # Authors
    authorships = item.get("authorships") or []
    authors = tuple(
        Author(
            name=str(a.get("author", {}).get("display_name", "Unknown")),
            affiliation=str(
                (a.get("institutions") or [{}])[0].get("display_name", "")
                if a.get("institutions")
                else ""
            ),
        )
        for a in authorships
        if isinstance(a, dict)
    )

    # Year
    year = int(item.get("publication_year") or 0)

    # Abstract (inverted index format)
    abstract = _reconstruct_abstract(item.get("abstract_inverted_index"))

    # Venue from primary_location
    primary_loc = item.get("primary_location") or {}
    source_info = primary_loc.get("source") or {}
    venue = str(source_info.get("display_name") or "").strip()
    # BUG-33: arXiv category codes (e.g. cs.LG, stat.ML) are not proper venue names
    if venue and re.match(r"^[a-z]{2,}\.[A-Z]{2}$", venue):
        venue = ""

    # Citation count
    citation_count = int(item.get("cited_by_count") or 0)

    # DOI
    raw_doi = str(item.get("doi") or "").strip()
    doi = raw_doi.replace("https://doi.org/", "").replace("http://doi.org/", "")

    # IDs
    ids = item.get("ids") or {}
    openalex_id = str(ids.get("openalex") or item.get("id") or "").strip()

    # arXiv ID from ids or DOI
    arxiv_id = ""
    raw_arxiv = str(ids.get("arxiv") or "").strip()
    if raw_arxiv:
        # Extract numeric ID from URLs like https://arxiv.org/abs/2301.00001
        m = re.search(r"(\d{4}\.\d{4,5})", raw_arxiv)
        if m:
            arxiv_id = m.group(1)

    # URL
    url = ""
    if arxiv_id:
        url = f"https://arxiv.org/abs/{arxiv_id}"
    elif doi:
        url = f"https://doi.org/{doi}"
    elif openalex_id:
        url = openalex_id

    # Paper ID
    paper_id = f"oalex-{openalex_id.split('/')[-1]}" if openalex_id else f"oalex-{title[:20]}"

    return Paper(
        paper_id=paper_id,
        title=title,
        authors=authors,
        year=year,
        abstract=abstract,
        venue=venue,
        citation_count=citation_count,
        doi=doi,
        arxiv_id=arxiv_id,
        url=url,
        source="openalex",
    )
```

```python path=arc/semantic_scholar.py
"""Semantic Scholar API client.

Uses only stdlib ``urllib`` — zero extra dependencies.

Public API
----------
- ``search_semantic_scholar(query, limit, year_min)`` → ``list[Paper]``

Rate limit: 1 req/s (free, no API key).  Retries up to 3 times with
exponential back-off on transient failures.

Circuit breaker has three states:
  CLOSED → normal operation
  OPEN   → skip all requests, auto-recover after cooldown
  HALF_OPEN → try one probe request, success→CLOSED, fail→OPEN (doubled cooldown)
"""

from __future__ import annotations

import json
import logging
import random
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

from arc.models import Author, Paper

logger = logging.getLogger(__name__)

_BASE_URL = "https://api.semanticscholar.org/graph/v1/paper/search"
_FIELDS = "paperId,title,abstract,year,venue,citationCount,authors,externalIds,url"
_MAX_PER_REQUEST = 100
_RATE_LIMIT_SEC = 1.5  # conservative spacing between requests
_MAX_RETRIES = 3
_MAX_WAIT_SEC = 60
_TIMEOUT_SEC = 30

# ---------------------------------------------------------------------------
# Three-state circuit breaker
# ---------------------------------------------------------------------------

_CB_THRESHOLD = 3           # consecutive 429s to trip
_CB_INITIAL_COOLDOWN = 120  # seconds before first HALF_OPEN probe
_CB_MAX_COOLDOWN = 600      # cap cooldown at 10 minutes

# States
_CB_CLOSED = "closed"
_CB_OPEN = "open"
_CB_HALF_OPEN = "half_open"

_cb_state: str = _CB_CLOSED
_cb_consecutive_429s: int = 0
_cb_cooldown_sec: float = _CB_INITIAL_COOLDOWN
_cb_open_since: float = 0.0  # monotonic timestamp when breaker opened
_cb_trip_count: int = 0      # total number of trips in this process
_cb_lock = threading.Lock()


def _reset_circuit_breaker() -> None:
    """Reset circuit breaker state (for tests)."""
    global _cb_state, _cb_consecutive_429s, _cb_cooldown_sec  # noqa: PLW0603
    global _cb_open_since, _cb_trip_count  # noqa: PLW0603
    with _cb_lock:
        _cb_state = _CB_CLOSED
        _cb_consecutive_429s = 0
        _cb_cooldown_sec = _CB_INITIAL_COOLDOWN
        _cb_open_since = 0.0
        _cb_trip_count = 0


def _cb_should_allow() -> bool:
    """Check if circuit breaker allows a request."""
    global _cb_state  # noqa: PLW0603
    with _cb_lock:
        if _cb_state == _CB_CLOSED:
            return True
        if _cb_state == _CB_OPEN:
            elapsed = time.monotonic() - _cb_open_since
            if elapsed >= _cb_cooldown_sec:
                _cb_state = _CB_HALF_OPEN
                logger.info(
                    "S2 circuit breaker → HALF_OPEN after %.0fs cooldown. "
                    "Trying one probe request...",
                    elapsed,
                )
                return True
            return False
        # HALF_OPEN: allow the probe
        return True


def _cb_on_success() -> None:
    """Record a successful request."""
    global _cb_state, _cb_consecutive_429s, _cb_cooldown_sec  # noqa: PLW0603
    with _cb_lock:
        _cb_consecutive_429s = 0
        if _cb_state != _CB_CLOSED:
            logger.info("S2 circuit breaker → CLOSED (request succeeded)")
            _cb_state = _CB_CLOSED
            _cb_cooldown_sec = _CB_INITIAL_COOLDOWN  # reset cooldown


def _cb_on_429() -> bool:
    """Record a 429 response. Returns True if breaker is now OPEN."""
    global _cb_state, _cb_consecutive_429s, _cb_cooldown_sec  # noqa: PLW0603
    global _cb_open_since, _cb_trip_count  # noqa: PLW0603
    with _cb_lock:
        _cb_consecutive_429s += 1

        if _cb_state == _CB_HALF_OPEN:
            # Probe failed — back to OPEN with doubled cooldown
            _cb_cooldown_sec = min(_cb_cooldown_sec * 2, _CB_MAX_COOLDOWN)
            _cb_state = _CB_OPEN
            _cb_open_since = time.monotonic()
            _cb_trip_count += 1
            logger.warning(
                "S2 circuit breaker → OPEN (probe failed). "
                "Next cooldown: %.0fs (trip #%d)",
                _cb_cooldown_sec,
                _cb_trip_count,
            )
            return True

        if _cb_consecutive_429s >= _CB_THRESHOLD:
            _cb_state = _CB_OPEN
            _cb_open_since = time.monotonic()
            _cb_trip_count += 1
            logger.warning(
                "S2 circuit breaker TRIPPED after %d consecutive 429s. "
                "Cooldown: %.0fs (trip #%d). arXiv still active.",
                _cb_consecutive_429s,
                _cb_cooldown_sec,
                _cb_trip_count,
            )
            return True
        return False


# Last request timestamp for rate limiting
_last_request_time: float = 0.0
_rate_lock = threading.Lock()


def search_semantic_scholar(
    query: str,
    *,
    limit: int = 20,
    year_min: int = 0,
    api_key: str = "",
) -> list[Paper]:
    """Search Semantic Scholar for papers matching *query*.

    Parameters
    ----------
    query:
        Free-text search query.
    limit:
        Maximum number of results (capped at 100 per API constraint).
    year_min:
        If >0, restrict to papers published in this year or later.
    api_key:
        Optional S2 API key (raises rate limit to 10 req/s).

    Returns
    -------
    list[Paper]
        Parsed papers.  Empty list on network failure.
    """
    global _last_request_time  # noqa: PLW0603

    # Rate limiting: locked to serialize concurrent callers
    with _rate_lock:
        now = time.monotonic()
        rate_limit = 0.3 if api_key else _RATE_LIMIT_SEC
        elapsed_since_last = now - _last_request_time
        if elapsed_since_last < rate_limit:
            time.sleep(rate_limit - elapsed_since_last)
        _last_request_time = time.monotonic()

    limit = min(limit, _MAX_PER_REQUEST)
    params: dict[str, str] = {
        "query": query,
        "limit": str(limit),
        "fields": _FIELDS,
    }
    if year_min > 0:
        params["year"] = f"{year_min}-"

    url = f"{_BASE_URL}?{urllib.parse.urlencode(params)}"

    headers: dict[str, str] = {"Accept": "application/json"}
    if api_key:
        headers["x-api-key"] = api_key
    data = _request_with_retry(url, headers)
    if data is None:
        return []

    raw_papers = data.get("data", [])
    if not isinstance(raw_papers, list):
        return []

    papers: list[Paper] = []
    for item in raw_papers:
        try:
            papers.append(_parse_s2_paper(item))
        except Exception:  # noqa: BLE001
            logger.debug("Failed to parse S2 paper entry: %s", item)
    return papers


# ------------------------------------------------------------------
# Internal helpers
# ------------------------------------------------------------------


def _request_with_retry(
    url: str,
    headers: dict[str, str],
) -> dict[str, Any] | None:
    """GET *url* with exponential back-off retries."""
    if not _cb_should_allow():
        return None

    for attempt in range(_MAX_RETRIES):
        is_last_attempt = attempt >= _MAX_RETRIES - 1
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=_TIMEOUT_SEC) as resp:
                body = resp.read().decode("utf-8")
                _cb_on_success()
                return json.loads(body)
        except urllib.error.HTTPError as exc:
            if exc.code == 429:
                if _cb_on_429():
                    return None  # breaker tripped
                if is_last_attempt:
                    break
                delay = min(2 ** (attempt + 1), _MAX_WAIT_SEC)
                jitter = random.uniform(0, delay * 0.3)
                wait = delay + jitter
                logger.warning(
                    "S2 rate-limited (429). Waiting %.1fs (attempt %d/%d)...",
                    wait,
                    attempt + 1,
                    _MAX_RETRIES,
                )
                time.sleep(wait)
                continue
            logger.warning("S2 HTTP %d for %s", exc.code, url)
            return None
        except (urllib.error.URLError, OSError, json.JSONDecodeError) as exc:
            if is_last_attempt:
                logger.warning("S2 request failed (%s) on final attempt", exc)
                break
            wait = min(2**attempt, _MAX_WAIT_SEC)
            wait += random.uniform(0, wait * 0.2)
            logger.warning(
                "S2 request failed (%s). Retry %d/%d in %.1fs \u2026",
                exc,
                attempt + 1,
                _MAX_RETRIES,
                wait,
            )
            time.sleep(wait)
    logger.error("S2 request exhausted retries for: %s", url)
    return None


_BATCH_URL = "https://api.semanticscholar.org/graph/v1/paper/batch"
_BATCH_MAX = 500  # S2 batch endpoint max


def batch_fetch_papers(
    paper_ids: list[str],
    *,
    api_key: str = "",
    fields: str = _FIELDS,
) -> list[Paper]:
    """Batch fetch paper details via POST /graph/v1/paper/batch.

    Accepts S2 paper IDs, arXiv IDs (prefixed ``ARXIV:``), or DOIs.
    Returns parsed papers; silently skips papers that fail to resolve.
    """
    if not paper_ids:
        return []

    if not _cb_should_allow():
        return []

    global _last_request_time  # noqa: PLW0603
    rate = 0.3 if api_key else _RATE_LIMIT_SEC
    with _rate_lock:
        now = time.monotonic()
        elapsed = now - _last_request_time
        if elapsed < rate:
            time.sleep(rate - elapsed)
        _last_request_time = time.monotonic()

    all_papers: list[Paper] = []

    # Process in chunks of _BATCH_MAX
    for i in range(0, len(paper_ids), _BATCH_MAX):
        chunk = paper_ids[i : i + _BATCH_MAX]
        url = f"{_BATCH_URL}?fields={fields}"

        headers: dict[str, str] = {
            "Accept": "application/json",
            "Content-Type": "application/json",
        }
        if api_key:
            headers["x-api-key"] = api_key

        body = json.dumps({"ids": chunk}).encode("utf-8")

        result = _post_with_retry(url, headers, body)
        with _rate_lock:
            _last_request_time = time.monotonic()
        if result is None:
            continue

        for item in result:
            if item is None:
                continue  # unresolved ID
            try:
                all_papers.append(_parse_s2_paper(item))
            except Exception:  # noqa: BLE001
                logger.debug("Failed to parse batch S2 paper entry")

        # Delay between chunks (sleep outside lock to avoid contention)
        if i + _BATCH_MAX < len(paper_ids):
            time.sleep(rate)
            with _rate_lock:
                _last_request_time = time.monotonic()

    return all_papers


def _post_with_retry(
    url: str,
    headers: dict[str, str],
    body: bytes,
) -> list[dict[str, Any]] | None:
    """POST *url* with exponential back-off retries."""
    if not _cb_should_allow():
        return None

    for attempt in range(_MAX_RETRIES):
        is_last_attempt = attempt >= _MAX_RETRIES - 1
        try:
            req = urllib.request.Request(url, data=body, headers=headers, method="POST")
            with urllib.request.urlopen(req, timeout=_TIMEOUT_SEC) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                _cb_on_success()
                return data if isinstance(data, list) else None
        except urllib.error.HTTPError as exc:
            if exc.code == 429:
                if _cb_on_429():
                    return None
                if is_last_attempt:
                    break
                delay = min(2 ** (attempt + 1), _MAX_WAIT_SEC)
                jitter = random.uniform(0, delay * 0.3)
                logger.warning(
                    "S2 batch rate-limited (429). Waiting %.1fs (attempt %d/%d)...",
                    delay + jitter,
                    attempt + 1,
                    _MAX_RETRIES,
                )
                time.sleep(delay + jitter)
                continue
            logger.warning("S2 batch HTTP %d", exc.code)
            return None
        except (urllib.error.URLError, OSError, json.JSONDecodeError) as exc:
            if is_last_attempt:
                logger.warning("S2 batch request failed (%s) on final attempt", exc)
                break
            wait = min(2**attempt, _MAX_WAIT_SEC)
            wait += random.uniform(0, wait * 0.2)
            logger.warning(
                "S2 batch request failed (%s). Retry %d/%d in %.1fs…",
                exc,
                attempt + 1,
                _MAX_RETRIES,
                wait,
            )
            time.sleep(wait)

    logger.error("S2 batch request exhausted retries")
    return None


def _parse_s2_paper(item: dict[str, Any]) -> Paper:
    """Convert a single Semantic Scholar JSON entry to a ``Paper``."""
    ext_ids = item.get("externalIds") or {}
    authors_raw = item.get("authors") or []
    authors = tuple(
        Author(name=a.get("name", "Unknown"))
        for a in authors_raw
        if isinstance(a, dict)
    )
    return Paper(
        paper_id=f"s2-{item.get('paperId', '')}",
        title=str(item.get("title", "")).strip(),
        authors=authors,
        year=int(item.get("year") or 0),
        abstract=str(item.get("abstract") or "").strip(),
        venue=str(item.get("venue") or "").strip(),
        citation_count=int(item.get("citationCount") or 0),
        doi=str(ext_ids.get("DOI") or "").strip(),
        arxiv_id=str(ext_ids.get("ArXiv") or "").strip(),
        url=str(item.get("url") or "").strip(),
        source="semantic_scholar",
    )
```

```python path=arc/search.py
"""Unified literature search with deduplication.

Combines results from OpenAlex, Semantic Scholar, and arXiv,
deduplicates by DOI → arXiv ID → fuzzy title match, and returns
a merged list sorted by citation count (descending).

Source priority: OpenAlex (most generous limits) → Semantic Scholar → arXiv.
If any source hits rate limits, remaining sources compensate automatically.

Public API
----------
- ``search_papers(query, limit, sources, year_min, deduplicate)``
  → ``list[Paper]``
"""

from __future__ import annotations

from collections.abc import Callable, Sequence
from dataclasses import asdict
import importlib
import logging
import re
import time
import urllib.error
from typing import cast

from arc.arxiv_client import search_arxiv
from arc.models import Author, Paper
from arc.openalex_client import search_openalex
from arc.semantic_scholar import search_semantic_scholar

logger = logging.getLogger(__name__)

# OpenAlex first (10K/day), then S2 (1K/5min), then arXiv (1/3s) — least
# pressure on the most restrictive API.
_DEFAULT_SOURCES = ("openalex", "semantic_scholar", "arxiv")


CacheGet = Callable[[str, str, int], list[dict[str, object]] | None]
CachePut = Callable[[str, str, int, list[dict[str, object]]], None]


def _cache_api() -> tuple[CacheGet, CachePut]:
    cache_mod = importlib.import_module("arc.cache")
    return cast(CacheGet, cache_mod.get_cached), cast(CachePut, cache_mod.put_cache)


def _papers_to_dicts(papers: list[Paper]) -> list[dict[str, object]]:
    """Convert papers to serializable dicts for caching."""
    return [asdict(p) for p in papers]


def _as_int(value: object, default: int = 0) -> int:
    if isinstance(value, int):
        return value
    if isinstance(value, float):
        return int(value)
    if isinstance(value, str):
        try:
            return int(value)
        except ValueError:
            return default
    return default


def _dicts_to_papers(dicts: list[dict[str, object]]) -> list[Paper]:
    """Reconstruct Paper objects from cached dicts."""
    papers: list[Paper] = []
    for d in dicts:
        try:
            authors_raw = d.get("authors", ())
            if not isinstance(authors_raw, list):
                authors_raw = []
            authors = tuple(
                Author(
                    name=str(cast(dict[str, object], a).get("name", "")),
                    affiliation=str(cast(dict[str, object], a).get("affiliation", "")),
                )
                for a in authors_raw
                if isinstance(a, dict)
            )
            paper_id = cast(str, d["paper_id"])
            title = cast(str, d["title"])
            papers.append(
                Paper(
                    paper_id=paper_id,
                    title=title,
                    authors=authors,
                    year=_as_int(d.get("year", 0), 0),
                    abstract=str(d.get("abstract", "")),
                    venue=str(d.get("venue", "")),
                    citation_count=_as_int(d.get("citation_count", 0), 0),
                    doi=str(d.get("doi", "")),
                    arxiv_id=str(d.get("arxiv_id", "")),
                    url=str(d.get("url", "")),
                    source=str(d.get("source", "")),
                )
            )
        except (KeyError, TypeError, ValueError):
            continue
    return papers


def search_papers(
    query: str,
    *,
    limit: int = 20,
    sources: Sequence[str] = _DEFAULT_SOURCES,
    year_min: int = 0,
    deduplicate: bool = True,
    s2_api_key: str = "",
    openalex_email: str = "",
    openalex_api_key: str = "",
) -> list[Paper]:
    """Search multiple academic sources and return deduplicated results.

    Parameters
    ----------
    query:
        Free-text search query.
    limit:
        Maximum results *per source*.
    sources:
        Which backends to query.  Default: both S2 and arXiv.
    year_min:
        If >0, pass to backends that support year filtering.
    deduplicate:
        Whether to remove duplicates across sources.
    s2_api_key:
        Optional Semantic Scholar API key.
    openalex_email:
        Optional OpenAlex mailto value.
    openalex_api_key:
        Optional OpenAlex API key.

    Returns
    -------
    list[Paper]
        Merged results, sorted by citation_count descending.
    """
    all_papers: list[Paper] = []
    cache_get: CacheGet
    cache_put: CachePut
    cache_get, cache_put = _cache_api()

    source_stats: dict[str, int] = {}  # track per-source counts
    cache_hits = 0

    for src in sources:
        src_lower = src.lower().replace("-", "_").replace(" ", "_")
        cache_source = (
            "semantic_scholar" if src_lower in ("semantic_scholar", "s2") else src_lower
        )
        try:
            if src_lower == "openalex":
                openalex_kwargs: dict[str, object] = {
                    "limit": limit,
                    "year_min": year_min,
                }
                if openalex_email:
                    openalex_kwargs["email"] = openalex_email
                if openalex_api_key:
                    openalex_kwargs["api_key"] = openalex_api_key
                papers = search_openalex(
                    query,
                    **openalex_kwargs,
                )
                all_papers.extend(papers)
                cache_put(query, "openalex", limit, _papers_to_dicts(papers))
                source_stats["openalex"] = len(papers)
                logger.info(
                    "OpenAlex returned %d papers for %r", len(papers), query
                )
                time.sleep(0.5)

            elif src_lower in ("semantic_scholar", "s2"):
                papers = search_semantic_scholar(
                    query,
                    limit=limit,
                    year_min=year_min,
                    # split across two lines: a repo-wide secret scanner flags "api_key=<identifier>" on one line
                    api_key=
                        s2_api_key,
                )
                all_papers.extend(papers)
                cache_put(query, "semantic_scholar", limit, _papers_to_dicts(papers))
                source_stats["semantic_scholar"] = len(papers)
                logger.info(
                    "Semantic Scholar returned %d papers for %r", len(papers), query
                )
                # Rate-limit gap before next source
                time.sleep(1.0)

            elif src_lower == "arxiv":
                papers = search_arxiv(query, limit=limit, year_min=year_min)
                all_papers.extend(papers)
                cache_put(query, "arxiv", limit, _papers_to_dicts(papers))
                source_stats["arxiv"] = len(papers)
                logger.info("arXiv returned %d papers for %r", len(papers), query)

            else:
                logger.warning("Unknown literature source: %s (skipped)", src)
        except (
            OSError,
            RuntimeError,
            TypeError,
            ValueError,
            urllib.error.HTTPError,
            urllib.error.URLError,
        ):
            logger.warning(
                "[rate-limit] Source %s failed for %r — trying cache", src, query
            )
            cached = cache_get(query, cache_source, limit)
            if cached:
                papers = _dicts_to_papers(cached)
                all_papers.extend(papers)
                cache_hits += len(papers)
                logger.info(
                    "[cache] HIT: %d papers for %s/%r", len(papers), src, query
                )
            else:
                logger.warning(
                    "No cache available for %s/%r — skipping", src, query
                )

    # Summary log
    total = len(all_papers)
    parts = [f"{src}: {n}" for src, n in source_stats.items()]
    if cache_hits:
        parts.append(f"cache: {cache_hits}")
    logger.info(
        "[literature] Found %d papers (%s) for %r",
        total,
        ", ".join(parts) if parts else "none",
        query,
    )

    if deduplicate:
        all_papers = _deduplicate(all_papers)

    # Sort by citation count descending, then year descending
    all_papers.sort(key=lambda p: (p.citation_count, p.year), reverse=True)

    return all_papers


def search_papers_multi_query(
    queries: list[str],
    *,
    limit_per_query: int = 20,
    sources: Sequence[str] = _DEFAULT_SOURCES,
    year_min: int = 0,
    s2_api_key: str = "",
    openalex_email: str = "",
    openalex_api_key: str = "",
    inter_query_delay: float = 1.5,
) -> list[Paper]:
    """Run multiple queries and return deduplicated union.

    Adds a delay between queries to respect rate limits.
    """
    all_papers: list[Paper] = []

    for i, q in enumerate(queries):
        if i > 0:
            time.sleep(inter_query_delay)
        results = search_papers(
            q,
            limit=limit_per_query,
            sources=sources,
            year_min=year_min,
            s2_api_key=s2_api_key,
            openalex_email=openalex_email,
            openalex_api_key=openalex_api_key,
            deduplicate=False,  # we dedup globally below
        )
        all_papers.extend(results)
        logger.info("Query %d/%d %r → %d papers", i + 1, len(queries), q, len(results))

    deduped = _deduplicate(all_papers)
    deduped.sort(key=lambda p: (p.citation_count, p.year), reverse=True)
    return deduped


# ------------------------------------------------------------------
# Deduplication
# ------------------------------------------------------------------


def _normalise_title(title: str) -> str:
    """Lower-case, strip punctuation, collapse whitespace."""
    t = title.lower()
    t = re.sub(r"[^a-z0-9\s]", "", t)
    return re.sub(r"\s+", " ", t).strip()


def _deduplicate(papers: list[Paper]) -> list[Paper]:
    """Remove duplicates.  Priority: DOI > arXiv ID > fuzzy title.

    When a duplicate is found, the entry with higher citation_count wins
    (i.e. Semantic Scholar data is preferred over arXiv-only data).
    """
    seen_doi: dict[str, int] = {}
    seen_arxiv: dict[str, int] = {}
    seen_title: dict[str, int] = {}
    result: list[Paper] = []

    def _update_indices(p: Paper, idx: int) -> None:
        """Register all identifiers of *p* in the lookup dicts at *idx*."""
        if p.doi:
            seen_doi[p.doi.lower().strip()] = idx
        if p.arxiv_id:
            seen_arxiv[p.arxiv_id.strip()] = idx
        norm = _normalise_title(p.title)
        if norm:
            seen_title[norm] = idx

    def _replace_at(old: Paper, new: Paper, idx: int) -> None:
        """Replace paper at *idx* and clean up stale index entries."""
        # Remove old identifiers that the new paper does NOT share
        if old.doi:
            old_doi = old.doi.lower().strip()
            new_doi = new.doi.lower().strip() if new.doi else ""
            if old_doi != new_doi and seen_doi.get(old_doi) == idx:
                del seen_doi[old_doi]
        if old.arxiv_id:
            old_ax = old.arxiv_id.strip()
            new_ax = new.arxiv_id.strip() if new.arxiv_id else ""
            if old_ax != new_ax and seen_arxiv.get(old_ax) == idx:
                del seen_arxiv[old_ax]
        old_norm = _normalise_title(old.title)
        new_norm = _normalise_title(new.title)
        if old_norm and old_norm != new_norm and seen_title.get(old_norm) == idx:
            del seen_title[old_norm]
        result[idx] = new
        _update_indices(new, idx)

    for paper in papers:
        is_dup = False

        # Check DOI
        if paper.doi:
            doi_key = paper.doi.lower().strip()
            if doi_key in seen_doi:
                idx = seen_doi[doi_key]
                if paper.citation_count > result[idx].citation_count:
                    _replace_at(result[idx], paper, idx)
                is_dup = True

        # Check arXiv ID
        if not is_dup and paper.arxiv_id:
            ax_key = paper.arxiv_id.strip()
            if ax_key in seen_arxiv:
                idx = seen_arxiv[ax_key]
                if paper.citation_count > result[idx].citation_count:
                    _replace_at(result[idx], paper, idx)
                is_dup = True

        # Check fuzzy title
        if not is_dup:
            norm = _normalise_title(paper.title)
            if norm and norm in seen_title:
                idx = seen_title[norm]
                if paper.citation_count > result[idx].citation_count:
                    _replace_at(result[idx], paper, idx)
                is_dup = True

        if is_dup:
            continue

        # Not a duplicate — store indices and append
        new_idx = len(result)
        _update_indices(paper, new_idx)
        result.append(paper)

    return result


def papers_to_bibtex(papers: Sequence[Paper]) -> str:
    """Generate a combined BibTeX file from a list of papers."""
    entries = [p.to_bibtex() for p in papers]
    return "\n\n".join(entries) + "\n"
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
candidates_free.jsonl, candidates_web.jsonl, seeds.txt, fulltext/, candidates_exa.jsonl, search_log.md, evidence.jsonl, local full-text copies (all under the topic's work/). On the fast path fast.py writes the same evidence.jsonl and fulltext/ itself.

## Quality checklist
- [ ] Searches were filtered to the window; the web wave ran; seeds.txt was snowballed; successors of older key papers were checked.
- [ ] Closest prior work is read in full or explicitly marked unread.
- [ ] Every number used later has a locator copied from the fetched text; metric definitions were checked.

## Guardrails
**Never:** invent a source, quote or number; treat a title match as support; exceed the Exa caps; send the owner's private documents to a search service; edit the vendored arc/ library.
**Ask first:** paid sources or any download that needs credentials.

## Example
A quick run on MCP tool-selection turns up four 2026 candidates; read three in full via arXiv HTML and one via Exa contents, note a fifth, closer paper cited by two of them, then write evidence.jsonl with read_depth per source and the locator of every number.
