---
name: verify-citations
title: Verify citations against arXiv, CrossRef and OpenAlex
description: Resolve each paper against arXiv, CrossRef and OpenAlex via survey_pipeline.py, label it VERIFIED, SUSPICIOUS or NOT FOUND by title match, and record the registry's own metadata.
triggers: verify citations, check my references, does this paper exist, check venue
tags: research, citations, verification
license: Unspecified
author: QACI Duo
compatibility: Python 3 with network to arXiv, CrossRef and OpenAlex (via survey_pipeline.py)
---

# Verify citations

## Inputs
A JSON-lines file with at least `title` and, when known, `arxiv`/`doi` (`shortlist.jsonl`, or a small rows file you
wrote for a reference check or a one-paper read — copy from search results, never from memory). For a reference
check, also copy the venue/year **as the user wrote them** into `claimed_venue`/`claimed_year`.

## Procedure

1. `python3 _tools/survey_pipeline.py prepare verify <file.jsonl> [out] [--append]` resolves every row concurrently
   (arXiv batched up to 50 ids/call, politeness-limited; CrossRef/OpenAlex for everything else) and checks venue
   for every row that claims one plus the top 10 unclaimed by score, also concurrently — well under 90s for 60–80
   rows, deadline 150s. Statuses: **VERIFIED** (title similarity ≥0.85), **SUSPICIOUS** (0.6–0.85), **NOT FOUND**
   (no record), **LOOKUP FAILED** (registry didn't answer). A peer-reviewed venue, when found, becomes
   `published_in`/`published_year` with `venue_check`: MATCH / MISMATCH (status becomes `VERIFIED, VENUE MISMATCH`)
   / UNCONFIRMED (could not confirm — not the same as wrong).
2. **Rows left `LOOKUP FAILED`: never rerun the whole file.** `python3 _tools/survey_pipeline.py prepare verify
   verified.jsonl --retry-failed` rereads its own output and retries only those rows, once; still failed after
   that → list under "To re-check".
3. **Venue still UNCONFIRMED and it matters** (a reference check, a key paper's venue): one `EXA_SEARCH` with the
   exact title and `includeDomains: ["openreview.net", "proceedings.neurips.cc", "papers.nips.cc",
   "proceedings.mlr.press", "openaccess.thecvf.com", "aclanthology.org", "dl.acm.org", "ieeexplore.ieee.org",
   "usenix.org", "ndss-symposium.org"]`. A hit confirms (record the URL); no hit stays "could not confirm".
4. SUSPICIOUS: open the URL once and decide by hand, record why. From now on cite using the `resolved_*` fields.

## Guardrails
- Never silently replace a NOT FOUND entry; "possibly intended: …" only after the suggestion is itself VERIFIED.
- Report a venue as wrong only on MISMATCH; UNCONFIRMED is "could not confirm", not "wrong".
- Never cite a SUSPICIOUS or LOOKUP FAILED paper as fact, or rerun the whole file to chase a handful of failures.

**Next:** `survey-literature`'s route table (snowball for a full survey, `read-paper` directly for a narrower one).
`design-experiments`: go straight to `read-paper`'s single-context path on the verified rows.
