---
name: snowball-citations
title: Snowball citations backward and forward
description: Follow each top verified paper's references and citing papers through OpenAlex (or Semantic Scholar when OpenAlex's quota is exhausted), screen new candidates with find-papers' own rules, and verify them, so a paper that several seeds cite is read or listed, never silently dropped.
triggers: snowball citations, citation snowballing, backward and forward search, forward citation search, backward citation search, find hub papers, who cites this paper
tags: research, literature, snowball, citations
license: Unspecified
author: QACI Duo
compatibility: Python 3, network to OpenAlex/Semantic Scholar (both free, no key required)
---

# Snowball citations

PRISMA-style systematic reviews require both a backward pass (what the key papers cite) and a forward pass
(who cites them); a search that only runs forward queries misses the older foundational work. This skill runs
both in one step, through OpenAlex (no key, a small shared daily budget) — falling back automatically, per seed,
to the Semantic Scholar Graph API (also free, no key) the moment OpenAlex's quota is exhausted — right after
`verify-citations`.

## Inputs
`verified.jsonl` (VERIFIED or VERIFIED, VENUE MISMATCH rows with a `score`).

## Procedure

1. **Pick seeds.** Standard depth: the top **6** VERIFIED rows by `score` (deep: 8; a narrow novelty check: 4–6).
   Quick depth skips this skill entirely (see `survey-literature`'s Pace) — if you are here, you are not in quick
   depth. These are the `seeds` argument to the helper.
2. **Run the helper.** Save the helper below once as `snowball.py` (exactly as written; do not rewrite it), then
   `python3 snowball.py verified.jsonl <seeds> 240 > snowball.jsonl` **in the foreground** with a Bash timeout of
   at least 300000 ms (never as a background task). It self-limits to 240 seconds and prints candidates ranked by
   how many seeds link to them (backward: what a seed cites; forward: who cites a seed), each tagged `n_seeds`.
   - It switches to Semantic Scholar **automatically**, per seed, the moment OpenAlex returns 429 (optional
     `OPENALEX_API_KEY`/`OPENALEX_MAILTO` env vars lift OpenAlex's shared quota when an operator has set them —
     never hard-coded, never asked for in chat); read its stderr (`OPENALEX_QUOTA_EXHAUSTED`/
     `SEMANTICSCHOLAR_RATE_LIMITED`) and log which backend actually served each seed.
   - **Both backends used up, or the run prints no candidates:** write this in `search_log.md` under "snowball"
     and continue — a failed or empty snowball pass never blocks the rest of the survey.
3. **Find hubs.** `python3 -c "import json; [print(json.dumps(r)) for r in (json.loads(l) for l in open('snowball.jsonl')) if r.get('n_seeds', 0) >= 3]" > hubs.jsonl`
   A hub is a paper that at least 3 seeds point to (backward or forward); every row of `hubs.jsonl` must end up
   either carded (`read-paper`) or listed under `SURVEY.md`'s "Also relevant, not read" line — never dropped
   silently. `review-survey`'s checker fails the survey if a hub is missing from both.
4. **Merge and screen in the same two calls `find-papers` uses — no separate prose pass.** Save `screen_merge.py`
   once if it is not already saved (it is the same helper `find-papers` uses; do not duplicate or rewrite it), then:
   `python3 screen_merge.py merge snowball.jsonl --seen shortlist.jsonl --cap 40` prints a numbered compact list of
   only the candidates **not already in `shortlist.jsonl`** (a paper 1 seed links to and that is off-topic is simply
   left off your decisions file; a hub, `n_seeds >= 3`, is never dropped for being off-topic — read it first to
   confirm it really is unrelated). Write one compact decision line per kept paper to
   `snowball_decisions.txt` (`<n> <score 1-5> <reason, at most 8 words>`, same format as `find-papers`), then
   `python3 screen_merge.py apply snowball_decisions.txt candidates_merged.jsonl --append` **appends** the kept
   rows straight to `shortlist.jsonl` (never overwrites the existing one).
5. **Verify only the new rows.** `apply`'s own stderr line (`kept N / merged M`) names `N`: `tail -n <N>
   shortlist.jsonl > snowball_shortlist.jsonl` captures exactly the rows it just appended, then
   `python3 verify.py snowball_shortlist.jsonl > snowball_verified.jsonl` (the same `verify.py` already saved by
   `verify-citations`; do not re-save or edit it), then append its lines to `verified.jsonl`.
6. **Log counts** in `search_log.md`: `snowball: seen N → kept N → verified N` (N = lines in `snowball.jsonl`,
   kept rows, and VERIFIED rows among them), plus the hub titles from `hubs.jsonl`. Update the `BACKEND STATUS:`
   line `find-papers` already wrote with a `semanticscholar=` token if this run used that fallback at all.

## Helper

```python
# usage: python3 snowball.py verified.jsonl [seeds, default 8] [seconds, default 240] > snowball.jsonl   (summary goes to stderr)
# Seeds = the top VERIFIED rows by score. For each seed: its reference list (backward) and the papers citing it
# (forward) — from OpenAlex first (free, no key), falling back automatically to Semantic Scholar Graph API (also
# free, no key) for any seed OpenAlex cannot serve once its shared quota is exhausted (HTTP 429), or for the whole
# run if SURVEY_FORCE_NO_OPENALEX=1 is set (for testing the fallback). Optional env OPENALEX_API_KEY/OPENALEX_MAILTO
# (never hard-coded, never asked for in chat) lift OpenAlex's shared quota when an operator has set them.
# A candidate is kept when at least 2 seeds point to it, or it is one of a seed's 5 most-cited citing papers.
import sys, os, json, re, time, urllib.parse, urllib.request
from collections import defaultdict
UA = {"User-Agent": "literature-snowball/0.2 (mailto:literature-snowball@example.org)"}
DEADLINE = time.time() + (int(sys.argv[3]) if len(sys.argv) > 3 else 240); left = lambda: DEADLINE - time.time()
norm = lambda s: re.sub(r"[^a-z0-9 ]", "", re.sub(r"\s+", " ", (s or "").lower())).strip()

def cid_of(title, arx, doi):
    arx = re.sub(r"v\d+$", "", str(arx or ""))
    return ("arxiv:" + arx) if arx else ("doi:" + str(doi).lower()) if doi else ("title:" + norm(title))

def get(url):
    for i in range(3):
        if left() < 5: return None
        try: return json.load(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=max(3, min(25, left()))))
        except urllib.error.HTTPError as e:
            if e.code in (404, 410): return None
            if e.code == 429: return "QUOTA"
            time.sleep(2 * (i + 1))
        except Exception: time.sleep(2 * (i + 1))
    return None

OA_PARAMS = {}
if os.environ.get("OPENALEX_API_KEY"): OA_PARAMS["api_key"] = os.environ["OPENALEX_API_KEY"]
if os.environ.get("OPENALEX_MAILTO"): OA_PARAMS["mailto"] = os.environ["OPENALEX_MAILTO"]
API = "https://api.openalex.org/works"; SEL = "id,title,publication_year,doi,cited_by_count,locations,type"

def oa_row(w, how, seed):
    arx = None
    for l in w.get("locations") or []:
        m = re.search(r"arxiv\.org/(?:abs|pdf)/([0-9]{4}\.[0-9]{4,5})", (l.get("landing_page_url") or "") + " " + (l.get("pdf_url") or ""))
        if m: arx = m.group(1); break
    doi = (w.get("doi") or "").replace("https://doi.org/", "") or None
    return {"title": w.get("title"), "year": w.get("publication_year"), "arxiv": arx, "doi": doi, "cited_by": w.get("cited_by_count") or 0,
            "url": ("https://arxiv.org/abs/" + arx) if arx else ("https://doi.org/" + doi if doi else w["id"]), "found_by": f"snowball:{how}:{seed}"}

def oa_snowball(seed, key):
    """Returns ("quota", None) | (None, None) [not found] | (nb, nf, {cid: (row, how)})."""
    doi = seed.get("resolved_doi") or seed.get("doi"); arx = seed.get("resolved_arxiv") or seed.get("arxiv")
    params = dict(OA_PARAMS, select="id,referenced_works")
    w = get(f"{API}/doi:{urllib.parse.quote(doi)}?" + urllib.parse.urlencode(params)) if doi else None
    if not isinstance(w, dict) and arx:
        w = get(f"{API}/doi:10.48550/arxiv.{arx}?" + urllib.parse.urlencode(params))
    if w == "QUOTA": return "quota", None
    if not isinstance(w, dict):
        d = get(API + "?" + urllib.parse.urlencode(dict(OA_PARAMS, search=(seed.get("resolved_title") or seed["title"])[:250], per_page=3, select="id,title,referenced_works")))
        if d == "QUOTA": return "quota", None
        hit = [x for x in (d or {}).get("results", []) if norm(x.get("title")) == norm(seed.get("resolved_title") or seed["title"])]
        w = hit[0] if hit else None
    if not w: return None, None
    oid = w["id"].rsplit("/", 1)[-1]; refs = [x.rsplit("/", 1)[-1] for x in w.get("referenced_works", [])][:200]
    found, nb, nf = {}, 0, 0
    for i in range(0, len(refs), 50):
        d = get(API + "?" + urllib.parse.urlencode(dict(OA_PARAMS, filter="openalex:" + "|".join(refs[i:i + 50]), per_page=50, select=SEL)))
        if d == "QUOTA": return "quota", found or None
        for x in (d or {}).get("results", []) if isinstance(d, dict) else []:
            r = oa_row(x, "cited-by-seed", key); found[cid_of(r["title"], r["arxiv"], r["doi"])] = (r, "backward"); nb += 1
    d = get(API + "?" + urllib.parse.urlencode(dict(OA_PARAMS, **{"filter": "cites:" + oid, "sort": "cited_by_count:desc", "per_page": 25, "select": SEL})))
    if d == "QUOTA": return "quota", found or None
    for n, x in enumerate((d or {}).get("results", []) if isinstance(d, dict) else []):
        r = oa_row(x, "cites-seed", key); found[cid_of(r["title"], r["arxiv"], r["doi"])] = (r, "forward-" + str(n)); nf += 1
    return (nb, nf), found

def s2_get(url):
    for i in range(4):
        if left() < 5: return "RATE_LIMITED"
        try:
            return json.loads(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=max(3, min(20, left()))).read())
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            if e.code == 429: time.sleep(min(4 * (i + 1), max(0, left()))); continue
            return None
        except Exception: time.sleep(min(3 * (i + 1), max(0, left())))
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

def s2_snowball(seed, key):
    """Returns "rate_limited" | (nb, nf, {cid: (row, how)})."""
    pid = s2_pid(seed)
    if not pid: return (0, 0, {})
    found, nb, nf = {}, 0, 0
    d = s2_get(f"https://api.semanticscholar.org/graph/v1/paper/{pid}/references?" + urllib.parse.urlencode({"fields": "title,year,externalIds,citationCount", "limit": 200}))
    if d == "RATE_LIMITED": return "rate_limited"
    for item in (d or {}).get("data", []) if isinstance(d, dict) else []:
        p = item.get("citedPaper") or {}
        if not p.get("title"): continue
        r = s2_row(p, "cited-by-seed", key); found[cid_of(r["title"], r["arxiv"], r["doi"])] = (r, "backward"); nb += 1
    time.sleep(1)
    d2 = s2_get(f"https://api.semanticscholar.org/graph/v1/paper/{pid}/citations?" + urllib.parse.urlencode({"fields": "title,year,externalIds,citationCount", "limit": 100}))
    if d2 == "RATE_LIMITED": return (nb, 0, found) if found else "rate_limited"
    citing = [item.get("citingPaper") or {} for item in ((d2 or {}).get("data", []) if isinstance(d2, dict) else [])]
    citing = [p for p in citing if p.get("title")]
    citing.sort(key=lambda p: -(p.get("citationCount") or 0))
    for n, p in enumerate(citing):
        r = s2_row(p, "cites-seed", key); found[cid_of(r["title"], r["arxiv"], r["doi"])] = (r, "forward-" + str(n)); nf += 1
    return (nb, nf, found)

rows = [json.loads(l) for l in open(sys.argv[1]) if l.strip()]
have = {norm(r.get("resolved_title") or r.get("title")) for r in rows}
seeds = sorted([r for r in rows if str(r.get("status", "")).startswith("VERIFIED")], key=lambda r: -(r.get("score") or 0))[: int(sys.argv[2]) if len(sys.argv) > 2 else 8]
cand, links, top_citing, log = {}, defaultdict(set), set(), []
openalex_dead = os.environ.get("SURVEY_FORCE_NO_OPENALEX") == "1"
s2_dead = False
for s in seeds:
    key = s.get("key") or norm(s.get("title"))[:30]
    if left() < 15: log.append(f"{key}: SKIPPED (time budget)"); continue
    backend, nb, nf, found = None, 0, 0, {}
    if not openalex_dead:
        result, data = oa_snowball(s, key)
        if result == "quota":
            openalex_dead = True
            print("OPENALEX_QUOTA_EXHAUSTED", file=sys.stderr)
            if data: backend, nb, nf, found = "openalex(partial)", 0, 0, data
        elif result is None:
            log.append(f"{key}: not in OpenAlex")
        else:
            backend, (nb, nf), found = "openalex", result, data
    if backend is None and not s2_dead:
        s2result = s2_snowball(s, key)
        if s2result == "rate_limited":
            s2_dead = True
            print("SEMANTICSCHOLAR_RATE_LIMITED", file=sys.stderr)
        else:
            nb, nf, found = s2result
            backend = "semanticscholar" if (nb or nf) else backend
    if backend is None:
        log.append(f"{key}: both backends unavailable or seed not found")
        continue
    for cid, (r, how) in found.items():
        cand.setdefault(cid, r); links[cid].add(key)
        if how.startswith("forward-") and int(how.split("-")[1]) < 5: top_citing.add(cid)
    log.append(f"{key} [{backend}]: {nb} references, {nf} citing")
    time.sleep(0.3)
kept = [dict(c, seeds=sorted(links[i]), n_seeds=len(links[i])) for i, c in cand.items()
        if c["title"] and norm(c["title"]) not in have and (len(links[i]) >= 2 or i in top_citing)]
kept.sort(key=lambda c: (-c["n_seeds"], -c["cited_by"]))
for c in kept[:60]: print(json.dumps(c, ensure_ascii=False))
print("snowball: seeds " + str(len(seeds)) + "; candidates seen " + str(len(cand)) + "; new and kept " + str(min(60, len(kept))) + "\n" + "\n".join(log), file=sys.stderr)
```

## Guardrails
- Never drop a hub (`n_seeds >= 3`) silently: card it or list it under "Also relevant, not read".
- Never invent a seed → candidate link; use only what the helper printed.
- A quota-used-up or empty snowball pass is reported in `search_log.md`, never treated as "no related work".
- Screen before verifying: never append an unscreened candidate straight to `shortlist.jsonl`.

**Next:** open the `read-paper` skill (read its SKILL.md) now on the top 6–8 (survey) or closest 4–5 (novelty)
VERIFIED papers by score, which may now include newly verified snowball candidates and hubs.
