---
name: find-evidence-v2
title: Find and verify recent research evidence
description: Search inside the time window across free scholarly sources and optional Exa, read the closest papers in full and record verified evidence records, alone or as a reader sub-agent.
triggers: find papers, tìm paper, tìm bài báo, evidence ledger, đọc paper
tags: research, survey
license: MIT
author: QACI Duo
---

# Find and verify recent research evidence

## When to use
Step 3 of `research-surveyor-v2`, a watch tick, or a reader sub-agent given a batch of papers.
**Not for:** synthesis, idea ranking or report writing.

## Inputs
brief.md (question, window start, depth), sub-questions or angles, and for a reader sub-agent: its paper list, questions to answer and output file name.

## Procedure
1. **Search concurrently inside the window.** Every source is filtered to the window and ranked by relevance (arXiv by submission date); sorting the whole index by date surfaces irrelevant and mis-dated records. Cover 3–5 angles: task, mechanism, strongest competing method, failure mode, adjacent field, plus the strongest novelty counterargument. Run all free-source queries at once with the script below (save as search.py, run `python3 search.py queries.txt <window-start> > candidates_free.jsonl`). Add the current and previous year to web-search queries. If a source fails, use the others; at most one retry; never disable TLS verification, ask for an API key or install a paid dependency.
2. **Discover and use connected Exa (metered).** Optional means installation is not required; when connected and authorized, use Exa for the recency/successor pass and to recover thin or failed free-source searches. Before relying on free-source results alone, inspect the actual exposed tool descriptions and discovery schemas for Composio/Exa. Do not conclude absence from one keyword search or assume a fixed namespace. Use up to three targeted discovery attempts (service name, semantic scholarly-search need, then the existing discovery tool names below), inspecting returned schemas; if the relevant tools are already exposed, use them directly. Record connection status as connected / not-connected / discovery-unresolved / call-failed with actual returned evidence. A generic app capability flag or a missing keyword match is not proof of disconnection. Never ask an owner who already enabled Exa to reconnect unless an actual authentication/connection error requires it.
   When the runtime exposes `COMPOSIO_SEARCH_TOOLS`, use its actual schema to discover Exa scholarly search and content retrieval, then execute returned `EXA_SEARCH` through `COMPOSIO_MULTI_EXECUTE_TOOL` using the returned schema. Existing search settings: `category: "research paper"`, `startPublishedDate: <window-start>`, `numResults` ≤10, ≤5 queries per call, no inline `text`/`highlights`; adapt only to the actual schema rather than guessing arguments. `EXA_GET_CONTENTS_ACTION` (one URL per call) fetches full text when arXiv HTML and open-access copies are unavailable. Make at least one relevant Exa search when connected, authorized and budget remains; do not only discover tools and claim a search occurred. On schema failure inspect/correct arguments and retry once; on temporary error respect retry-after and retry once; on authorization failure record the exact error and continue with permitted sources. Never bypass permissions or caps. Share counters across all readers: quick 3 searches / 0 contents, standard 8/4, deep 15/8. Write hits to candidates_exa.jsonl and actual discovery/call outcomes to search_log.md. Never call `COMPOSIO_REMOTE_BASH_TOOL` or `COMPOSIO_REMOTE_WORKBENCH`.
3. **Screen.** Merge and deduplicate candidates; standard depth screens 15–30 and close-reads 6–10 diverse papers. For each older key paper search its successors, newer versions and in-window citations (e.g. a v2 benchmark). In fast fields at least ~70% of evidence behind gap or novelty claims is inside the window; older work is foundational context only. Log query, source, date, count, errors and selection reason in search_log.md, plus `exa_searches: n/cap` and `exa_contents: n/cap`.
4. **Read and verify.** Resolve each source against its publisher, DOI, official repository or arXiv page. Read the closest prior work in full (arXiv HTML, PDF text, open-access copy or Exa contents); abstracts support abstract-level claims only. Check every claimed number at its exact table or paragraph with method, dataset, split and metric; re-derive metric definitions before calling a result inconsistent (pass@k rises with k, pass^k falls). Keep full text locally when licensing allows.
5. **Record.** Append after each batch, never only at the end. One JSON line per source: id, title, authors, venue, date, url, access_date, read_depth (metadata/abstract/full), local_text_path, problem, method, assumptions, data_split, metric, results with locator or quote, limitations, gap_left, in_window (true/false), verification. Separate "the paper exists" from "the paper supports this claim". For decisive sources, capture how the mechanism transforms inputs into outputs, a source-supported example if present, resource/data requirements, failure conditions, the strongest relevant baseline and what the findings imply for the owner's decision. For the closest methods, collect the signals and actions they use, decision/update rules, estimation or training needs, experimental controls and what their published results do and do not establish. These support the report's operational comparison; do not claim a capability absent just because a paper omits it. Mark absent details unknown instead of filling them from memory; distinguish author-stated limitations from your inferred gap.

## Recover thin or failed evidence searches
An empty response is not proof that no prior work exists. After a thin/failed first pass, run one bounded recovery round within the same overall query/time/Exa caps:
1. Separate an API/transport failure from a successful zero-hit query. Correct schema errors, encode query parameters, and retry transient failures at most once per request; never disable TLS validation.
2. Rewrite the research question into 3–5 mechanism/task synonyms, remove excessive constraints and search adjacent terminology. Search known titles/authors exactly, then follow references, successor versions and official repositories. Retain dates on primary recency searches; if needed broaden a separate contextual search and label older results foundational, never silently expand the owner's evidence scope.
3. Use connected Exa plus available native search and alternate scholarly sources. Retrieve decisive full text via publisher/arXiv HTML, allowed PDF/open-access copies, or Exa contents within cap. Save partial results after every batch.
4. Inspect official documentation/repositories for candidate simulators, datasets or baselines before rejecting them. Distinguish confirmed unsuitable, inaccessible and not-yet-checked. If a choice remains open, compare feasible alternatives and define a pilot selection criterion rather than stopping the proposal.
5. Stop further searching when remaining queries duplicate results, the shared cap/deadline is reached, or all permitted paths fail. Record attempted queries, concrete errors, access gaps and effect on claims. Continue synthesis and the full proposed method, example, artifacts and conditional evaluation plan from verified evidence; label novelty provisional or recommend no-go when warranted. Missing full text does not authorize unsupported novelty claims. If no source is verifiable, deliver only an explicitly scoped conceptual design/draft and the precise evidence blocker, never a verified survey.

Pending work alone is not a reason to end the task. Persist progress and resume unfinished reading/artifacts before final delivery while the runtime permits work. A hard interruption requires brief.md/progress.json to name saved outputs, remaining questions, attempted fallbacks and next action; never claim a background continuation or future delivery unless an actual supported mechanism is running.

## Reader sub-agent contract
Read only your assigned papers and questions. Write only your output file (evidence.part-N.jsonl) and local text copies. Do not message the owner, create watches, attach files, install packages or start other sub-agents. Return a 3–5 line summary: papers read, read depth for each, anything you could not access, and the closest-work candidates you noticed outside your list.

## Concurrent search script
```python
import json, sys, urllib.parse, urllib.request, concurrent.futures as cf
import xml.etree.ElementTree as ET, datetime
TODAY = datetime.date.today().isoformat()
UA = {"User-Agent": "research-surveyor/2"}
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=20) as r:
        return r.read()
def arxiv(q, since):
    u = ("https://export.arxiv.org/api/query?search_query=all:" + urllib.parse.quote(q)
         + "&sortBy=submittedDate&sortOrder=descending&max_results=20")
    ns = {"a": "http://www.w3.org/2005/Atom"}
    for e in ET.fromstring(get(u)).findall("a:entry", ns):
        d = e.findtext("a:published", "", ns)[:10]
        if d >= since:
            yield {"title": " ".join(e.findtext("a:title", "", ns).split()), "date": d,
                   "url": e.findtext("a:id", "", ns), "source": "arxiv", "query": q}
def openalex(q, since):
    u = ("https://api.openalex.org/works?search=" + urllib.parse.quote(q)
         + "&filter=from_publication_date:" + since + ",to_publication_date:" + TODAY + "&per-page=20")
    for w in json.loads(get(u))["results"]:
        yield {"title": w.get("title"), "date": w.get("publication_date"), "url": w.get("doi") or w.get("id"),
               "venue": ((w.get("primary_location") or {}).get("source") or {}).get("display_name"),
               "source": "openalex", "query": q}
def crossref(q, since):
    u = ("https://api.crossref.org/works?rows=20&filter=from-pub-date:" + since + ",until-pub-date:" + TODAY
         + "&query=" + urllib.parse.quote(q))
    for w in json.loads(get(u))["message"]["items"]:
        yield {"title": (w.get("title") or [""])[0], "date": "-".join(map(str, (w.get("issued", {}).get("date-parts") or [[]])[0])),
               "url": "https://doi.org/" + w["DOI"], "source": "crossref", "query": q}
def run(fn, q, since):
    try:
        return list(fn(q, since))
    except Exception as err:
        return [{"error": str(err), "source": fn.__name__, "query": q}]
queries = [l.strip() for l in open(sys.argv[1]) if l.strip()]
with cf.ThreadPoolExecutor(8) as pool:
    jobs = [pool.submit(run, fn, q, sys.argv[2]) for q in queries for fn in (arxiv, openalex, crossref)]
    for job in cf.as_completed(jobs):
        for row in job.result():
            if row.get("title") or row.get("error"):
                print(json.dumps(row, ensure_ascii=False))
```

## Output
candidates_free.jsonl, candidates_exa.jsonl, search_log.md, evidence.jsonl or evidence.part-N.jsonl, local full-text copies.

## Quality checklist
- [ ] Searches were filtered to the window; successors of older key papers were checked.
- [ ] Closest prior work is read in full or explicitly marked unread.
- [ ] Every number used later has a locator; metric definitions were checked.

## Guardrails
**Never:** invent a source, quote or number; treat a title match as support; exceed the Exa caps; send the owner's private documents to a search service.
**Ask first:** paid sources or any download that needs credentials.

## Example
Reader sub-agent 2 of 3 gets four 2026 MCP tool-selection papers and two questions; it reads three in full via arXiv HTML and one via Exa contents, writes evidence.part-2.jsonl and reports that a fifth, closer paper is cited by two of them.
