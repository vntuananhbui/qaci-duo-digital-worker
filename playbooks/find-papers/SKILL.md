---
name: find-papers
title: Find papers for a research question
description: Plan queries from several angles, search Exa plus a second database (OpenAlex), deduplicate and screen candidates with written reasons, and write shortlist.jsonl plus a search log with per-source counts.
triggers: find papers, search the literature, query plan, shortlist papers
tags: research, literature, search
license: Unspecified
author: QACI Duo
compatibility: Python 3 with network access; Exa app connection recommended
---

# Find papers

## Inputs
Topic or question (required); the user's idea; seed papers; scope (default: last 6 years plus foundational work).

## Procedure

1. **Plan queries.** Write 3–4 angles (core problem, method family, benchmarks/datasets, foundations or applications) and 3–5 queries per angle, each 3–8 words, no filler words. Add one "survey" and one "benchmark" variant of the core query. Write them to `search_log.md`.
   - *Check:* queries are not near-duplicates; at least 10 in total.
2. **Search — Exa first.** Exa is your primary search engine, through the Composio tools.
   - If the Composio tools are not loaded yet, load them first (tool search for `COMPOSIO_SEARCH_TOOLS` and `COMPOSIO_MULTI_EXECUTE_TOOL`).
   - Call `COMPOSIO_SEARCH_TOOLS` once to get `EXA_SEARCH`, then run `EXA_SEARCH` through `COMPOSIO_MULTI_EXECUTE_TOOL` in batches of **at most 5 queries, `numResults` at most 10 each**, with `category: "research paper"` and a start published date from the scope — never request page text (`contents`/`text`) inside a search batch. A plan of 15–20 queries is 3–4 separate batches, run one after another; a single call that tries to carry them all risks a response too large to return inline, which Composio then saves to a remote sandbox file you can only read with an approval-triggering remote tool (see `survey-literature`'s "Before you start" and Pace sections) — never fetch it that way. If a batch's response says it was saved or synced outside this reply, re-run the same queries as smaller batches instead.
   - Run every helper script and file operation yourself, with your own local Bash/Read/Write tools — never `COMPOSIO_REMOTE_BASH_TOOL`, `COMPOSIO_REMOTE_WORKBENCH`, or any other Composio remote sandbox/file tool.
   - Security, systems or software-engineering topics: also run 3–5 queries restricted to the venue domains in the playbook's Connectors table.
   - Use the arXiv helper below only for queries where Exa returned too little, or if Exa fails; say which in `search_log.md`.
   - Seed papers: also search their titles to find close neighbours.
   - Log hits per query and per source in `search_log.md`.
3. **Search — a second database.** Relying on one source misses what that source's index misses. Save the helper
   below once as `openalex_search.py` (exactly as written), then run it for the **4–6 core queries** from step 1
   (not every angle — this is a cross-check, not a second full search):
   `python3 openalex_search.py "query words" 20 >> candidates_openalex.jsonl`, one call per query, in the
   foreground (each call is a single quick HTTPS request; no special timeout needed).
   - If a call errors or returns nothing, say so in `search_log.md` and move to the next query; never block on it.
   - Merge `candidates_openalex.jsonl` into the same candidate pool as the Exa and arXiv results before deduping.
   - Log **hits per source** in `search_log.md`: `Exa N, arXiv helper N, OpenAlex N`.
4. **Normalise and dedup.** One JSON line per paper: `{"key", "title", "authors", "year", "venue", "url", "arxiv", "doi", "found_by"}` taken from the search result, not from memory. When a result URL is `arxiv.org/abs/<id>` or `arxiv.org/pdf/<id>`, put `<id>` in `arxiv`; later skills depend on it. Dedup by DOI, then arXiv ID, then lower-cased title without punctuation.
5. **Screen.** Keep a paper only if it addresses the topic's problem in the same domain. Rules: shared keywords across domains do not count; drop results with no abstract and no venue; prefer the scope's years but keep foundational papers. Write a one-line `keep_reason` for each kept paper and a `score` 1–5 for relevance.
   - *Check:* 15–40 kept for a broad field, 8–20 for a narrow one; if fewer than 10, say so.
6. **Write** `shortlist.jsonl` (kept, sorted by score) and add counts to `search_log.md`: `found → deduplicated → kept`, plus the per-source hit counts from step 3. Also write or update a `last_searched: <YYYY-MM-DD>` line in `search_log.md` (today's date) — every run, not only the first: a later "update the survey" request reads this line to search only what is newer.

## arXiv helper

```python
# save as arxiv_search.py; usage: python3 arxiv_search.py "query words" 25 >> candidates.jsonl
import sys, json, urllib.parse, urllib.request, xml.etree.ElementTree as ET
q, n = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 25
url = "https://export.arxiv.org/api/query?" + urllib.parse.urlencode({"search_query": "all:" + q, "max_results": n, "sortBy": "relevance"})
ns = {"a": "http://www.w3.org/2005/Atom"}
root = ET.fromstring(urllib.request.urlopen(url, timeout=30).read())
for e in root.findall("a:entry", ns):
    aid = e.find("a:id", ns).text.rsplit("/abs/", 1)[-1].split("v")[0]
    print(json.dumps({"title": " ".join(e.find("a:title", ns).text.split()), "authors": [a.find("a:name", ns).text for a in e.findall("a:author", ns)][:6],
        "year": int(e.find("a:published", ns).text[:4]), "arxiv": aid, "url": "https://arxiv.org/abs/" + aid,
        "abstract": " ".join(e.find("a:summary", ns).text.split())[:600], "found_by": q}))
```

## OpenAlex helper (second source)

```python
# save as openalex_search.py; usage: python3 openalex_search.py "query words" 20 >> candidates_openalex.jsonl
import sys, json, re, urllib.parse, urllib.request
q, n = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 25
UA = {"User-Agent": "literature-search/0.1 (mailto:literature-search@example.org)"}
def reconstruct(inv):
    if not inv: return ""
    pos = {}
    for word, idxs in inv.items():
        for i in idxs: pos[i] = word
    return " ".join(pos[i] for i in sorted(pos))[:600]
url = "https://api.openalex.org/works?" + urllib.parse.urlencode({"search": q, "per_page": n,
    "select": "id,title,authorships,publication_year,doi,cited_by_count,locations,abstract_inverted_index"})
data = json.loads(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read())
for w in data.get("results", []):
    arx = None
    for loc in w.get("locations") or []:
        m = re.search(r"arxiv\.org/(?:abs|pdf)/([0-9]{4}\.[0-9]{4,5})", (loc.get("landing_page_url") or "") + " " + (loc.get("pdf_url") or ""))
        if m: arx = m.group(1); break
    doi = (w.get("doi") or "").replace("https://doi.org/", "") or None
    authors = [a.get("author", {}).get("display_name") for a in (w.get("authorships") or [])]
    print(json.dumps({"title": w.get("title"), "authors": [a for a in authors if a][:6], "year": w.get("publication_year"),
        "arxiv": arx, "doi": doi, "cited_by": w.get("cited_by_count") or 0,
        "url": ("https://arxiv.org/abs/" + arx) if arx else ("https://doi.org/" + doi if doi else w.get("id")),
        "abstract": reconstruct(w.get("abstract_inverted_index")), "found_by": q}))
```

## Guardrails
- Never add a paper you did not see in a search result.
- A failed search is reported as such, never as "nothing exists".
- Exa stays the primary source; OpenAlex is a cross-check, not a replacement — never skip the Exa pass.
- Never call a Composio remote sandbox/file tool (`COMPOSIO_REMOTE_BASH_TOOL`, `COMPOSIO_REMOTE_WORKBENCH`) or set `sync_response_to_workbench`; read every result with your own tools, and split an oversized batch into smaller ones instead of reaching for a remote tool to read it.

**Next:** open the `verify-citations` skill (read its SKILL.md) now and run its helper on `shortlist.jsonl`. When the `design-experiments` playbook sent you here, go back to the step that needed it instead.
