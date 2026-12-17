---
name: listen-papers
title: Find the newest papers and repos in the field (arXiv, Hugging Face, GitHub)
description: Each day it finds the newest papers and repositories in the organization's fields on arXiv, Hugging Face Daily Papers and GitHub, then keeps the ones that matter as sourced insights.
triggers: paper mới, arxiv, github trending, repo mới, hugging face papers, nghiên cứu mới, paper radar, bài báo mới, repo hot, hôm nay có paper gì, bài mới công bố
tags: listening, papers, arxiv, github
license: Unspecified
author: QACI Duo
---

# Find the newest papers and repos in the field

Reads three public sources: arXiv (`export.arxiv.org`), Hugging Face Daily Papers (`huggingface.co/api/daily_papers`), and GitHub (`api.github.com/search/repositories` + weekly `github.com/trending`). Covers the field only (not the organization's own papers).

## When to use

- Once a day inside the GO, or when the owner asks what papers or repos are new or rising.
- **Not for:** the org's own papers or a deep literature survey (`research-question`).

## Inputs

| Input | Required | Default |
|---|---|---|
| `mission.md`: `## Mảng theo dõi`, `## Hướng quan tâm`, `## Lab theo dõi` | yes | no areas: use topics; no labs: omit `--labs` and note it |
| `node listening/cr.mjs version` = `cr v10` | yes | restore from `listening-helper` if missing/older |
| `--since <yyyy-mm-dd>` | yes | 2 days ago (owner's timezone) or last completed run |

## Procedure

1. **Fetch (foreground, wait to finish — 90s deadline):**
   `node listening/cr.mjs papers-fetch --areas <keys> [--topics "<phrases>"] [--labs "<labs>"] --since <yyyy-mm-dd> [--trending]`
   Pass short domain phrases in `--topics` (not conversational text). Add `--trending` on Mondays. Report any `errors` in one line (e.g. `"arXiv lỗi: HTTP 503"`); never fill failed sources from memory.
2. **Rank (no network, same `--since`):**
   `node listening/cr.mjs papers-rank .scratch/papers/<today> --areas <keys> [--topics "<phrases>"] [--labs "<labs>"] --since <yyyy-mm-dd> --limit 5`
   Merges arXiv/HF/GitHub, skips already-seen URLs, and saves `rank.json`. Fewer than 5 items (or 0) is normal.
3. **Vet (foreground, wait):**
   `node listening/cr.mjs papers-vet .scratch/papers/<today>`
   Scores top items with `trust` (`tin được`, `chưa rõ`, `đáng ngờ`) and `trust_reasons`. Weigh the signals (HF votes, venue acceptance, followed lab, account age, star spikes). Never report `đáng ngờ` (spam, withdrawn, dead link); report each `errors` line (a failed check cannot be `tin được`). For "worth reading", prefer HF Daily Papers and followed labs; label `chưa rõ` with its reason.
4. **Spot-check & record.** For each item you keep, open its abstract (`https://arxiv.org/abs/<id>`) or repo README once (never download PDFs) to confirm key numbers/venue and ensure no wallet or install-script bait. Save via `add-insights` (batch JSON array, or `add-insight` for one) (`source_type: "external"`, `source_url` from `papers-vet`, `reasoning_summary` noting trust level, reasons, and which `## Mục tiêu` line it serves), then run `node listening/cr.mjs mark papers_done --daily`. Log dropped `đáng ngờ` items in `log/actions.md`.
5. **Lab suggestion.** If a lab recurs across several items over a week, suggest it once for `## Lab theo dõi` marked `(đoán)` and add only after approval.

*Next:* when `kb_*` tools are available, run `match-qaci-context` on standout papers to flag internal overlaps (`kb_internal_overlap`); `digest` includes kept items under **Paper mới**.

## Output

Up to 5 kept items with title, full link, repo + stars (if any), trust label + reasons, and one line on why it matters:

```text
Paper mới hôm nay: 2 mục đáng đọc
- <tên paper> · https://arxiv.org/abs/2612.16002 · code: https://github.com/HKUDS/<repo> (128★) — tin được: nhận ở NeurIPS 2026
- <tên repo> · https://github.com/<owner>/<repo> (540★) — chưa rõ (<lý do>) — <vì sao đáng chú ý>
```

## Quality checklist

- [ ] Same `--since` passed to `papers-fetch` and `papers-rank`; commands ran in the foreground.
- [ ] All `errors` reported in one line; `đáng ngờ` items dropped and logged.
- [ ] Every kept item has its full `https://` link, trust label + reasons, and verified numbers from the abstract/JSON.

## Guardrails

**Never:** Invent a paper, author, link, or star/upvote count; download PDFs; report `đáng ngờ` items or omit trust reasons; tell the owner to download, install, or run code from a repo; send arXiv more than 1 request per 3 seconds; leave `papers-fetch` in the background; fill failed sources from memory.

**Ask first:** adding a new lab to `## Lab theo dõi` or a topic to `mission.md`.

## Example

**Request:** "Hôm nay có paper hay repo nào mới trong ngành không?"

**Response outline:**
- "Hôm nay có <số> mục đáng đọc: <tên paper> · https://arxiv.org/abs/... · code https://github.com/... (128★) — tin được — <vì sao>. Mình đã lưu vào danh sách tin."
