---
name: listening-html-report
title: Render every report or dashboard as one HTML file
description: Build one self-contained HTML file (inline CSS/SVG, no JavaScript) via cr.mjs render-report from gathered facts, then attach it with attach_file.
triggers: báo cáo html, dashboard, gửi báo cáo, xuất báo cáo, trình bày báo cáo, html report, report file, xem báo cáo
tags: listening, report, html
license: Unspecified
author: QACI Duo
---

# Render every report or dashboard as one HTML file

Every report and dashboard goes to the owner as one self-contained `.html` file attached with `attach_file` (QACI Duo previews it without scripts). Never write HTML or SVG by hand — `cr.mjs render-report` handles layout, CSS, escaping, bar widths, SVG ring math, responsive mobile/print rules, and `deadline_vn` conversion.

## When to use

- A skill has gathered facts for a digest, research report, opportunity calendar, dashboard, or first report.
- **Not for:** gathering facts or short chat replies.

## Inputs

| Input | Required | Default |
|---|---|---|
| Facts gathered by the calling skill (helper JSON, `.md` record, or `.scratch/` notes) | yes | no facts: write nothing and say in chat what is missing |
| Output `.html` path | yes | `digest/<yyyymmdd>-daily.html` (`-weekly`, `<yyyy-mm>-monthly`), `research/<slug>/report.html`, `calendar/<yyyymmdd>.html`, or `dashboard/listening/dashboard_<yyyymmdd>.html` |

## Procedure

1. Keep the calling skill's Markdown record only when it uses one (`digest/*.md` for `last-report`/`new-since`, `research/<slug>/report.md` if written). Calendar reports do not require a `.md` file first.
2. Write a JSON spec to `.scratch/report.json` containing only verified facts from this run (no new numbers, dates, quotes, or links). Include required sections when data exists: `ask` (Cần bạn), facts with quotes (`news`/`papers`/`rare`/`sections`), `deadlines` (verified only; `cr.mjs` converts `tz` to `deadline_vn` and renders `can_submit: false` / `stage: "attend_only"` as `chỉ còn tham dự`), `drafts` (unverified items, labelled `dự kiến (chưa xác minh)`), and `sources`. Omit empty sections — `render-report` skips them automatically. Use `order` to put the most important section first.
3. Run `node listening/cr.mjs render-report .scratch/report.json --out <path.html>`. It prints `{"out", "bytes", "sections"}` and blocks scripts/external assets.
4. Attach `<path.html>` with `attach_file` (full path inside `workerFilesFolder`), never the `.md`. Add a 2–4 line plain chat summary.

### JSON spec shape (all sections except `title` are optional)

```json
{
  "title": "Bản tin ngày 17/12/2026",
  "org": "Tên tổ chức",
  "period": "16–17/12/2026",
  "order": ["ask", "kpis", "cards", "rare", "papers", "deadlines", "drafts", "news", "mix", "sections", "sources"],
  "ask": { "text": "Một việc cần quyết.", "url": "https://...", "link_text": "tên miền" },
  "kpis": [
    { "label": "Insight mới (7 ngày)", "value": "12", "note": "7 tích cực · 5 trung tính", "sentiment": { "positive": 7, "neutral": 5 } },
    { "label": "Hạn còn nộp được", "value": "3", "hot": true }
  ],
  "cards": [{ "kicker": "[01 // BRIEFING]", "headline": "...", "data": [{ "label": "QUY MÔ", "value": "100 triệu USD" }], "quote": "...", "body": "...", "source": "fpt.com" }],
  "rare": [{ "title": "...", "date": "2026-12-16", "summary": "...", "url": "https://...", "query": "từ khóa Exa" }],
  "papers": [{ "title": "...", "date": "2026-12-16", "why": "...", "url": "https://arxiv.org/abs/...", "trust": "tin được", "repo_url": "https://github.com/...", "repo_stars": 128 }],
  "deadlines": [
    { "name": "IJCAI 2027 paper", "url": "https://...", "date": "2027-01-14", "tz": "AoE", "days_left": 28, "quote": "Câu trích nguyên văn", "can_submit": true },
    { "name": "NeurIPS 2026", "url": "https://...", "event_date": "2027-02-10", "date": "2026-11-01", "days_left": 55, "can_submit": false, "stage": "attend_only" }
  ],
  "drafts": [{ "name": "Workshop B", "source_url": "https://..." }],
  "news": [{ "topic": "Bên ngoài", "items": [{ "title": "...", "date": "2026-12-16", "summary": "...", "url": "https://...", "sentiment": "positive", "quote": "..." }] }],
  "mix": { "areas": [{ "label": "AI", "count": 6 }, { "label": "Quantum", "count": 4 }], "coverage_gap": "..." },
  "sections": [{ "heading": "Tóm tắt", "paragraphs": ["..."], "bullets": ["..."], "table": { "headers": ["..."], "rows": [["..."]] } }],
  "sources": [{ "title": "...", "url": "https://...", "date": "2026-12-16" }]
}
```

Notes:
- `cards` (optional): embeds a pure-CSS, zero-JS horizontal scrollable strip of 9:16 Swiss Tech Dossier cards (same spec as `listening-news-image`). Uses local images/SVG only (external `https://` URLs are omitted so the HTML stays offline); keep total embedded images compact to stay under ~1 MB for `attach_file`.
- `mix.areas` uses the areas from `mission.md` `## Mảng theo dõi` (up to 5).
- `kpis` for open deadlines counts only `can_submit: true` (from `due.open_to_submit`).
- `rare` is only for items with `little_known: true` and includes its `little_known_check.query`.
- Keep `report` text in Vietnamese; URLs must be full `https://` links (`cr.mjs` renders the domain or label and prints full URLs on print).

*Next:* `digest` logs the file; the end-of-shift report names the same file.

## Output

One self-contained `.html` file attached with `attach_file`, plus a 2–4 line chat summary.

## Quality checklist

- [ ] Built via `cr.mjs render-report` (no hand-written HTML/SVG).
- [ ] Every number, date, quote and link comes from gathered facts; unverified deadlines are in `drafts` as "chưa xác minh".
- [ ] Attend-only items are not counted as open deadlines.
- [ ] Attached `.html` with `attach_file`, never `.md` or a bare path.

## Guardrails

**Never:** Write custom `<script>`, external CSS/fonts/images, or hand-edit the HTML to invent facts; put unverified dates in `deadlines` as confirmed; send the report to anyone other than the owner; break `digest/*.md` used by `last-report`/`new-since`.

**Ask first:** sending the HTML report to anyone other than the owner (another person, group, or email list).

## Example

**Request:** "Gửi mình bản tin hôm nay, dễ đọc trên điện thoại."

**Response outline:**
- Write `.scratch/report.json` from `digest/20261217-daily.md`, run `node listening/cr.mjs render-report .scratch/report.json --out digest/20261217-daily.html`, attach with `attach_file`.
- "Bản tin hôm nay đây ạ (tệp đính kèm). Có 12 insight mới; còn 14 ngày tới hạn AI Award 2026, bạn xem giúp mình có đăng ký không."
