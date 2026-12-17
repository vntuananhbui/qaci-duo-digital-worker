---
name: listening-news-image
title: Turn news into a dark-mode editorial card image (9:16)
description: Turn one sourced news item or a digest into a 9:16 dark-mode editorial news card (or carousel) using cr.mjs render-card with FPT Orange accent, real photos or AI illustrations, after owner approval.
triggers: tạo ảnh tin, làm ảnh tin, làm ảnh bản tin, ảnh tin tức, ảnh từ tin này, tạo content, làm content, news card, carousel tin, ảnh editorial, ảnh tiktok
tags: listening, image, content, card
license: Unspecified
author: QACI Duo
---

# Turn news into a dark-mode editorial card image (9:16)

Creates crisp 1080×1920 (9:16) **Swiss Tech Dossier** dark-mode news cards (sharp bordered grid, `[01 // BRIEFING]`, wide 16:9 image frame, `[02 // DỮ LIỆU]` column with FPT Orange bars, `[03 // TÓM TẮT]` pull-quote + body, and solid orange `TIẾP THEO →` strip) using `node listening/cr.mjs render-card`. Never ask `generate_image` to draw the whole card or Vietnamese text — `cr.mjs` renders the exact typography, layout, and credits so diacritics and numbers are never distorted.

## When to use

- The owner asks to create an image / card / carousel from a sourced news item or today's digest.
- The owner asks generically to create content (*"tạo content từ tin này"*, *"làm content"*): **ask first in one line — `"Bạn muốn làm video hay ảnh?"`**. If video, open `listening-news-video`; if image, continue below.
- **Not for:** a routine run (never render cards in a routine; only suggest in chat after delivering news), posting to social media, or editing videos (`listening-news-video`).

## Inputs

| Input | Required | Default |
|---|---|---|
| One sourced item (from `digest/` or `listening/insights.jsonl`) or multiple items for a carousel | yes | today's top sourced item from `digest/<yyyymmdd>-daily.md` |
| Brand & accent | no | `brand`: `"QACI"` (or org short name in `mission.md`), `org_label`: `"FPT CORPORATION"`, `accent`: `"#F37021"` (FPT Orange) |
| Photo for the left frame | no | real photo URL from the source page or owner's file; otherwise `generate_image` square illustration (if available) |

## Procedure

1. **Draft the card content** (1 card per item; facts only from the sourced item — never invent numbers, quotes, or dates):
   - `headline`: bold uppercase Vietnamese title, ≤10 words (punchy, clear).
   - `kicker` (optional): top-left grid label (default `"[01 // BRIEFING]"`).
   - `data`: 2–4 short `{ "label", "value" }` rows for `[02 // DỮ LIỆU]` (optional `bar_pct` 8–100 for the orange accent bar).
   - `tags`: 2–4 short uppercase tags displayed above the headline (e.g. `["AI", "QUANTUM", "CYBER SECURITY"]`).
   - `quote`: one crisp takeaway sentence (pull-quote).
   - `body`: concise factual summary, **35–55 words** (flows into `[03 // TÓM TẮT]`).
   - `caption`, `image_credit`, `source`, `date` (`dd.mm.yyyy` or `dd/mm/yyyy`).
   - For a carousel: add `next` (next slide's short title, except on the last slide) and `page` (`"P. 01 / 04"`).
2. **Ask the owner to approve** the drafted text in one concise message (and confirm whether to generate an AI illustration if no real photo is provided). Stop until they approve.
3. **Prepare the photo (only after approval):**
   - Prefer a real photo from the owner or the source page (`https://...` or local file path).
   - If none exists and `generate_image` is available, generate **only the inner landscape 16:9 photo** (`size: "1536x1024"`, or `"1024x1024"` if unsupported — `cr.mjs` crops cleanly with `object-fit: cover`, `name: "<slug>"`):
     `Dark moody editorial studio photography of <concrete subject from the news>, subtle warm orange rim lighting (#F37021), deep charcoal background, minimalist, high contrast, sharp focus. No text, no letters, no logos, no watermark, no real people's faces.`
     Set `image_credit: "Minh họa tạo bằng AI"`.
   - If `generate_image` is unavailable, omit `image` (`cr.mjs` renders a clean dark placeholder) and mention it in one line.
4. **Render the card:** save the JSON spec to `.scratch/card-<n>.json` and run:
   `node listening/cr.mjs render-card .scratch/card-<n>.json --out content/<yyyymmdd>-<slug>.png`
   `cr.mjs` writes the sibling `.html` and screenshots a `1080×1920` `.png` via headless Chromium when available; otherwise it returns `format: "html"` with the self-contained `.html` path.
5. **Deliver & log:** attach `result.out` with `attach_file` (full path inside `workerFilesFolder`). If `format: "html"`, note in one line that the environment has no Chromium so you attached the ready-to-screenshot HTML card. Include the source link in chat, and log one line in `log/actions.md`.

### JSON spec shape

```json
{
  "brand": "QACI",
  "org_label": "FPT CORPORATION",
  "accent": "#F37021",
  "kicker": "[01 // BRIEFING]",
  "headline": "TIÊU ĐỀ NGẮN GỌN IN HOA",
  "image": "https://example.org/photo.jpg",
  "caption": "Chú thích ngắn cho ảnh",
  "data": [
    { "label": "THỜI GIAN", "value": "13/12/2025", "bar_pct": 65 },
    { "label": "QUY MÔ", "value": "100 triệu USD", "bar_pct": 100 }
  ],
  "tags": ["AI", "QUANTUM", "CYBER SECURITY"],
  "quote": "Một câu chốt súc tích nổi bật nhất của tin.",
  "body": "Đoạn tóm tắt ngắn khoảng 35-55 từ, giữ nguyên sự thật và số liệu từ nguồn gốc.",
  "next": "TIÊU ĐỀ SLIDE TIẾP THEO",
  "page": "P. 01 / 04",
  "date": "17.12.2026",
  "image_credit": "Tên nguồn ảnh hoặc Minh họa tạo bằng AI",
  "source": "fpt.com"
}
```

*Next:* `listening-news-video` if the owner also wants a short video from the same news.

## Output

Approved card draft before rendering; after rendering, the attached `.png` (or `.html` fallback) in `content/<yyyymmdd>-<slug>.png` with source link and a 1–2 line reply.

## Quality checklist

- [ ] Asked `"Bạn muốn làm video hay ảnh?"` when format was unspecified.
- [ ] Every fact, number, quote and credit comes from the sourced item; body is 35–55 words.
- [ ] Owner approved the draft before rendering or calling `generate_image`.
- [ ] `generate_image` used only for the inner illustration (no text/logos/real faces) with AI credit when used.
- [ ] Attached `result.out` via `attach_file` and logged one line in `log/actions.md`.

## Guardrails

**Never:** Ask `generate_image` to render the whole card or Vietnamese text; invent facts, numbers, dates or quotes; generate a real person's face or brand logo with AI; include internal QACI KB data (unpublished projects, `rejected_resubmit`, `effort_percent`) in a public card; render in a routine or without owner approval; post or send the image to anyone other than the owner.

**Ask first:** whether the owner wants video or image (when unspecified), and approving the card text before rendering.

## Example

**Request:** "Tạo content từ tin đầu tiên trong bản tin hôm nay."

**Response outline:**
- "Bạn muốn làm **video** hay **ảnh** từ tin này?"
- *(After "ảnh"):* Shows the drafted headline, 3 `DATA` rows, pull-quote, and 45-word body, asking for a yes (and whether to use the source photo or generate an AI illustration).
- *(After "ok"):* Runs `cr.mjs render-card`, attaches `content/20261217-tin-1.png` (or `.html`), and gives the source link.
