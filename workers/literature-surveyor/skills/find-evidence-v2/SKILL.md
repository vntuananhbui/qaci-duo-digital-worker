---
name: find-evidence-v2
title: Find and verify recent research evidence
description: Search inside the time window across free scholarly sources, GitHub, Hugging Face and optional Exa, read the closest papers in full and record verified evidence records.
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
4. **Read and verify.** The full-text fetch script is the only way to get full text: never curl, download PDFs or save raw HTML paper by paper, and never WebFetch a paper the script can serve — one script call fetches all papers in ~1 second, per-paper downloads cost minutes. Most candidates stay at read_depth=abstract (the abstract already came with the search row). Pick the 6–8 papers that need a full read — the lead idea's closest prior work (always) and any paper whose exact number, quote or table you will cite — write them as JSON lines (id, title, url or arXiv id, optional oa_url) to fulltext_wanted.jsonl and fetch them all at once with the *Full-text fetch script* below (`python3 $S/fetch.py work/fulltext_wanted.jsonl work/fulltext/ 4500 "<6–10 focus words: the mechanism, metric and benchmark names you need>"`): it downloads in parallel and keeps the abstract and contributions plus only the sentences that carry numbers, limitations or the focus words, ~4,500 characters per paper (a full read of what matters, at a third of the tokens). Use limit 12000 and no focus words only for the lead idea's single closest paper, where the method details decide the difference. Then read those short files in one pass — never open papers one by one with WebFetch, and never delegate reading to sub-agents. A paper the script cannot fetch (no arXiv HTML or open-access copy) gets one Exa contents call if connected, else stays at abstract depth and is labeled so. Check every claimed number at its exact table or paragraph with method, dataset, split and metric: the fetch script keeps each table whole as `[TABLE] Table N: caption :: row ;; row` under its section heading, so a number's locator is the heading or `Table N` it sits in, copied from that text, never from memory; re-derive metric definitions before calling a result inconsistent (pass@k rises with k, pass^k falls).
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
# surveyor-script fetch v5
import json, os, re, ssl, subprocess, sys, urllib.request, concurrent.futures as cf
from html import unescape
UA = {"User-Agent": "research-surveyor/2"}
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
clean = lambda t: " ".join(unescape(re.sub(r"<[^>]+>", " ", t)).split())
def tables(html):
    # Each table becomes one block, "[TABLE] Table 3: caption :: cell | cell ;; next row", between \x02 and \x03, so a
    # number keeps the table it came from and the locator a claim cites can be checked against the text.
    def one(m):
        block = m.group(0)
        if re.search(r"(?i)<table[^>]*class=\"[^\"]*(eqn|equation)", block): return " "
        cap = re.search(r"(?is)<figcaption[^>]*>(.*?)</figcaption>|<caption[^>]*>(.*?)</caption>", block)
        cap = clean(cap.group(1) or cap.group(2) or "") if cap else ""
        rows = [" | ".join(clean(c) for c in re.findall(r"(?is)<t[hd][^>]*>(.*?)</t[hd]>", r)) for r in re.findall(r"(?is)<tr[^>]*>(.*?)</tr>", block)]
        rows = [r for r in rows if r.strip(" |")]
        return f" \x02[TABLE] {cap or 'Table'} :: " + " ;; ".join(rows)[:1500] + " \x03 " if rows else " "
    html = re.sub(r"(?is)<figure[^>]*ltx_table[^>]*>.*?</figure>", one, html)
    return re.sub(r"(?is)<table[^>]*>.*?</table>", one, html)
def sections(html):
    html = re.sub(r"(?is)<(script|style|nav|header|footer|math|button)[^>]*>.*?</\1>", " ", html)
    m = re.search(r"(?is)<article[^>]*>(.*)</article>", html)
    html = tables(m.group(1) if m else html)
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
        for chunk in re.split(r"(\x02.*?\x03)", s.split("\n", 1)[-1]):
            if chunk.startswith("\x02"):  # a table stays whole, with its caption: numbers in it are what claims cite
                t = chunk.strip("\x02\x03 ")
                score = 3 * bool(NUM.search(t)) + sum(w in t.lower() for w in fw)
                if score: paras.append((score, title, t[:1200]))
                continue
            for p in re.split(r"(?<=[.!?])\s+(?=[A-Z])", chunk):
                if len(p) < 60: continue
                score = 2 * bool(NUM.search(p)) + 2 * bool(LIM.search(p)) + sum(w in p.lower() for w in fw)
                if score: paras.append((score, title, p[:600]))
    out, used, last = [head], len(head), None
    for score, title, p in sorted(paras, key=lambda x: -x[0]):
        if used > limit: break
        out.append((title + "\n" if title != last else "") + p); used += len(p); last = title
    return "\n\n".join(out)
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
            secs = sections(get(u))
        except Exception as err:
            last = str(err)
            continue
        text = focus_cut(secs, FOCUS, limit) if FOCUS else "\n\n".join(secs)[:limit]
        text = re.sub(r" ?\x02", "\n", re.sub(r"\x03 ?", "\n", text))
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

## Output
candidates_free.jsonl, candidates_web.jsonl, seeds.txt, fulltext/, candidates_exa.jsonl, search_log.md, evidence.jsonl, local full-text copies.

## Quality checklist
- [ ] Searches were filtered to the window; the web wave ran; seeds.txt was snowballed; successors of older key papers were checked.
- [ ] Closest prior work is read in full or explicitly marked unread.
- [ ] Every number used later has a locator; metric definitions were checked.

## Guardrails
**Never:** invent a source, quote or number; treat a title match as support; exceed the Exa caps; send the owner's private documents to a search service.
**Ask first:** paid sources or any download that needs credentials.

## Example
A quick run on MCP tool-selection turns up four 2026 candidates; read three in full via arXiv HTML and one via Exa contents, note a fifth, closer paper cited by two of them, then write evidence.jsonl.
