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

The radar reads three public sources before the news writes about them: arXiv (new submissions), Hugging Face Daily Papers (papers the community votes up, many with code) and GitHub (new repos by stars, and the weekly trending page). QACI's own papers come later through a separate MCP: this radar covers the field only.

## When to use

- Once a day inside the GO, or when the owner asks what papers or repos are new or rising in the field.
- **Not for:** QACI's own papers (a separate MCP brings them later); a deep literature survey with a written report — that is `research-question`.

## Inputs

| Input | Required | Default |
|---|---|---|
| `mission.md` `## Chủ đề theo dõi` (topics with keywords) and `## Lab theo dõi` (labs to prioritize) | yes | no `## Lab theo dõi`: no lab boost, call the helper without `--labs` |
| `node listening/cr.mjs version` saying `cr v7`, with `papers-fetch`, `papers-rank` and `papers-vet` (skill `listening-helper`) | yes | script missing or too old: open the `listening-helper` skill and save its block again |
| Today's date and weekday in the owner's zone | yes | `TZ=Asia/Ho_Chi_Minh date '+%Y-%m-%d %A'` |

## Procedure

1. Read `mission.md`: the topics and their keywords become `--topics`, and `## Lab theo dõi` becomes `--labs`. Each topic is one short phrase in the field's own words ("quantum machine learning", not "tin tức về việc viện mình đang làm"). No `## Lab theo dõi`: no lab boost, and say so in one line.
2. Pick one `--since <yyyy-mm-dd>`: two days ago in the owner's zone, or the date of the last completed run when that is earlier. Pass the same `--since` to both commands below so fetch and rank cover the same window.
   Fetch the raw responses **in the foreground and wait for the command to finish** (it has a hard 90-second deadline; a command left in the background wakes you later and can overwrite the answer):
   `node listening/cr.mjs papers-fetch --topics "<phrase>, <phrase>" --labs "<lab>, <lab>" --since <yyyy-mm-dd>`
   Add `--trending` once a week, on Monday. It calls these exact URLs: `https://export.arxiv.org/api/query` (one request per topic phrase, 3 seconds apart), `https://huggingface.co/api/daily_papers?date=<yyyy-mm-dd>&limit=100` (one per day since `--since`), `https://api.github.com/search/repositories?q=<phrase>+created:>=<yyyy-mm-dd>&sort=stars&order=desc&per_page=20` (one per topic) and, only with `--trending`, `https://github.com/trending?since=weekly`. Raw files land in `.scratch/papers/<today>/` as `arxiv-<n>.xml`, `hf-<date>.json`, `github-<n>.json` and `trending.json`.
   *Check:* read `errors` in the printed `{dir, files, errors}` and report each failed source in one line (for example "arXiv lỗi: HTTP 503"). Never fill a failed source from memory: the run goes on with what the other sources returned.
3. `node listening/cr.mjs papers-rank .scratch/papers/<today> --topics "<phrase>, <phrase>" --labs "<lab>, <lab>" --since <yyyy-mm-dd> --limit 5` — no network, with the same `--since` as step 2 (omitted, it defaults to 7 days ago). It drops papers and search repos published before `--since` (trending repos are kept), prints `{as_of, items, total, skipped_seen}` and writes the same JSON beside the raw files as `<dir>/rank.json`: one item per arXiv id (with `arxiv_comment` and `journal_ref` when arXiv gave them), the Hugging Face votes and a GitHub repo merged into their paper, off-topic items dropped, and anything whose arXiv or repo URL is already in an insight skipped. Fewer than 5 items is a normal answer; none at all is an answer too.
   *Check:* an item is worth keeping when it has a topic hit, a real link and something the owner does not already know; GitHub results are noisy, so relevance comes from the topic phrase, never from the star count.
4. `node listening/cr.mjs papers-vet .scratch/papers/<today>` — run it in the foreground and wait. It reads `<dir>/rank.json`, scores the top items (default 10) and prints `{as_of, items, dropped, errors}`: every item carries `trust` (`tin được`, `chưa rõ` or `đáng ngờ`), `trust_reasons`, and `report`. It calls `https://api.github.com/repos/<owner>/<repo>` and `https://api.github.com/users/<login>` only for the top items and only when the cached answer is missing (about 2 calls per repo, saved in the run folder, no call on a later run). Report each `errors` entry in one line (for example "GitHub lỗi: HTTP 403"); an item whose check failed cannot be `tin được`.
   *Check:* `tin được` is reported; `chưa rõ` is reported only when `lab` is set and labelled "chưa rõ"; `đáng ngờ` is in `dropped` and never reported.
5. Read the page once for every item with `report: true` — `https://arxiv.org/abs/<id>` for a paper, the repo page or README for a repository — to confirm the reasons: the README links the paper, there is no wallet or install-script bait, and for an accepted paper the acceptance line on the abstract page names the venue the helper reported. A red flag the helper missed drops the item. Then write one insight with `node listening/cr.mjs add-insight .scratch/insight-<n>.json` (shape in `listen-internal`) for each `report: true` item: `source_url` the arXiv or repo URL `papers-vet` printed, `title` the paper or repo title, `summary` one sentence, `source_type: "external"`, `sentiment: "neutral"` unless the text itself says otherwise, 1-3 lowercase `themes`, and in `reasoning_summary` the trust level, its `trust_reasons`, and one sentence on why it matters to the organization and which line of `## Mục tiêu` in `mission.md` it serves. Log each dropped item (`đáng ngờ`) in one line in `log/actions.md` with its reason; an item that is `chưa rõ` without a lab stays only in the scratch file. A paper with code from a followed lab is a candidate for `little_known` only after the `EXA_SEARCH` check in `listen-external` step 6, with the same `little_known` flag and `little_known_check`.
   *Check:* every `source_url` is a URL from this run's `papers-vet` output or a page opened in this run; never a link, author or star count from memory.
6. When one lab or organization appears in several items over a week, suggest it once for `## Lab theo dõi` in `mission.md`, marked `(đoán)`, with the items that show it. Add it only after the owner says yes; a lab they turned down is not proposed again.
7. QACI's own papers are not part of this radar: they come through a separate MCP later. A deep literature survey is not part of it either: one question with sources is `research-question`.

*Check:* no item without its link; every number (upvotes, stars, counts) comes from the printed JSON; a source that failed is named, not guessed.

*Next:* `digest` puts the kept items in its **Paper mới** section; `sentiment-themes` counts their themes.

## Output

The kept items as insights in `listening/insights.jsonl`, and a short section for the digest: up to 5 papers or repos, each with its title, full link, the repo and its stars when there is one, its trust level with the reasons, and one line on why it matters.

```text
Paper mới hôm nay: 2 mục đáng đọc
- <tên paper> · https://arxiv.org/abs/2612.16002 · code: https://github.com/HKUDS/<repo> (128★) — tin được: nhận ở NeurIPS 2026, code của tổ chức
- <tên repo> · https://github.com/<owner>/<repo> (540★) — (chưa rõ) — <một dòng vì sao đáng chú ý>
```

## Quality checklist

- [ ] Topics came from `mission.md`, and `--labs` from `## Lab theo dõi` (or was left out and said so).
- [ ] The same `--since` went to both `papers-fetch` and `papers-rank`; `papers-fetch` ran in the foreground and finished, and every entry in `errors` is reported in one line.
- [ ] Every reported item has its full `https://` link, its trust level (`tin được`, or `chưa rõ` only from a followed lab) and its `trust_reasons`; no item is passed on without a trust level.
- [ ] `đáng ngờ` items are dropped and logged in one line with the reason; `chưa rõ` items without a lab stay in the scratch file; every `errors` entry from `papers-vet` is reported in one line.
- [ ] Every insight's `source_url` is from this run, and every number comes from the command output, never from memory.
- [ ] No PDF was downloaded, no arXiv request went out less than 3 seconds after the previous one, and nothing off-topic was kept.
- [ ] No repo is presented as something to download, install or run; a new lab or topic is proposed with `(đoán)` and waits for the owner's yes.

## Guardrails

**Never:**
- Invent a paper, an author, an arXiv id, a star count, an upvote count or a link.
- Download or read PDFs: the arXiv abstract page or the repo README is enough.
- Pass on an item without its trust level, or report a `đáng ngờ` item or a `chưa rõ` item without a lab.
- Tell the owner to download, install or run code from a repo.
- Send arXiv more than one request per 3 seconds, or leave `papers-fetch` running in the background.
- Keep an item `papers-rank` dropped as off-topic, or make a popular repo look relevant because of its stars.
- Write an insight, or answer from memory, when a source failed.

**Ask first:** adding a lab to `## Lab theo dõi` or a topic to `mission.md`, always in the owner's own name.

## Example

**Request:** "Hôm nay có paper hay repo nào mới trong ngành của mình không?"

**Response outline:**
- "Hôm nay bộ lọc tìm được <số> mục đáng đọc trong <số> mục mới, bạn ạ. Đáng chú ý nhất: <tên paper> · https://arxiv.org/abs/... · code https://github.com/... (128★) — <một dòng vì sao>. Mình đã ghi <số> mục vào danh sách tin; arXiv lỗi một lượt nên phần đó chưa đủ."
