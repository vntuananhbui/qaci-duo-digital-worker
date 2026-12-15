---
name: listening-html-report
title: Turn a report or dashboard into one polished HTML file
description: Build the one self-contained HTML file every report and dashboard is sent as, from the facts the other skill gathered, then check it and attach it.
triggers: báo cáo html, dashboard, gửi báo cáo, xuất báo cáo, trình bày báo cáo, html report, report file, xem báo cáo
tags: listening, report, html
license: Unspecified
author: QACI Duo
---

# Turn a report or dashboard into one polished HTML file

The owner is not technical and does not read Markdown. Every report and dashboard reaches them as one `.html` file attached with `attach_file`: QACI Duo previews it without scripts and lets them download it. This skill fixes the look, so every report looks the same and is readable on a phone.

## When to use

- A skill has gathered the facts of a report or dashboard (digest, research report, opportunity calendar, first listening report) and the owner should read it.
- **Not for:** gathering facts, choosing what goes in the report, or the short chat message — the calling skill does that; not for a one-line reply.

## Inputs

| Input | Required | Default |
|---|---|---|
| The facts the calling skill gathered: the Markdown record it wrote, the helper JSON, the notes in `.scratch/` | yes | no facts: write nothing and say in chat what is missing |
| The report kind, organization from `mission.md`, the period, today's date in the owner's time zone | yes | today from `TZ=Asia/Ho_Chi_Minh date '+%d/%m/%Y'` |
| The `.md` record path (`digest/<yyyymmdd>-daily.md`, `research/<slug>/report.md`, …) | yes | none: the calling skill always writes one first |

## Procedure

1. Open this skill before writing any report or dashboard. Take only the facts the calling skill already gathered; never search, never add a number, date, quote or link that is not in that material.
2. Keep the Markdown record where the calling skill put it. The helper reads `digest/*.md` (`last-report`, `new-since`), so that file stays. Write the HTML beside it, same name, `.html` instead of `.md`:
   - daily digest: `digest/<yyyymmdd>-daily.html`
   - weekly digest: `digest/<yyyymmdd>-weekly.html`
   - monthly digest: `digest/<yyyy-mm>-monthly.html`
   - research: `research/<slug>/report.html`
   - opportunity calendar or 3-month plan: `calendar/<yyyymmdd>.html`
   - dashboard: `dashboard/listening/dashboard_<yyyymmdd>.html`
3. Copy the template at the bottom of this file into the `.html` path and fill it:
   - `{{title}}`, `{{kind}}`, `{{org}}`, `{{period}}`, `{{generated}}`: the report kind in Vietnamese (for example "Bản tin ngày", "Báo cáo nghiên cứu", "Lịch cơ hội"), the organization from `mission.md`, the period it covers, and today's date.
   - 2-4 key-number cards: each number from the helper or the record, with its date range in the label.
   - the "Điều ít người biết" section first, right after the key numbers: one card per item the calling skill flagged `little_known: true`, with its title, full `https://` link, date, and the line `Đã tìm trên Exa: “<query>”, không thấy ở nơi khác` (the `little_known_check.query` stored with it, in small text). No such item: remove the section and its heading.
   - the "Paper mới" section next, when today's paper-radar items were kept: cards like items, each with its title, full `https://` link, the repo link and star count when there is one, the trust label as plain text in a badge (`<span class="badge ok">tin được</span>`, or `<span class="badge warn">chưa rõ</span>` for a followed-lab item, never a script), and one line on why it matters. No such item: remove the section and its heading.
   - one section per workstream or per part of the report; items as cards: title, full `https://` link as the link text, sentiment badge (tích cực, tiêu cực, trái chiều, trung tính) and the item's date. Use the sentiment word from `listening/insights.jsonl`, never a new judgement, and the matching badge class (`pos`, `neg`, `mixed` or `neutral`).
   - the deadline table: one row per opportunity from `due` or `calendar`. A verified deadline shows the badge "đã xác minh" and quotes the organizer's sentence from `deadline_quote`; any other shows "chưa xác minh" and no quote.
   - the bar chart: 2-4 bars for the sentiment or theme counts, computed from the data. Height = round(value / largest value × 150), y = 190 − height, label y = y − 8. Bars stay inside the 480 × 220 viewBox.
   - the sources list at the end: one entry per source this run read, with its link and date.
   Replace every `{{placeholder}}`. Remove a section, card, table row or bar that has no data instead of leaving it blank or writing "không có dữ liệu". Keep the report in Vietnamese, in the owner's everyday words.
4. *Check:* before attaching, run these three commands on the file and read the output:
   - `grep -ciE '<script|@import|src="http' "<file>"` prints `0`
   - `grep -c '{{' "<file>"` prints `0`
   - `wc -c "<file>"` prints a number under about `1000000` (1 MB)
   Any other output: fix the file and run the check again. The first command must also stay 0 if you add anything.
5. Attach the `.html` file with `attach_file`, using its full path inside `workerFilesFolder`. Never attach the `.md` for the owner and never write a path in chat as the way to read it.
6. Write a short plain chat message, two to four lines: what the report is, the period, the one or two main numbers, and the one thing that needs the owner. The report itself stays in the attached file.

*Next:* `digest` links the file in its log line; the end-of-shift report names the same file.

## Output

One self-contained `.html` file at the path above, attached with `attach_file`, and a 2-4 line plain chat message. The `.md` record stays in place unchanged as the bot's own record.

## Quality checklist

- [ ] The file starts with `<!doctype html>`, has `<html lang="vi">`, `<meta charset="utf-8">`, the viewport meta and exactly one inline `<style>`.
- [ ] No `<script>`, no external CSS, font, image or CDN; only the inline style and inline SVG.
- [ ] Every placeholder is replaced and every empty section is removed.
- [ ] Every number, date, quote and link appears in the source data; every link is a full `https://` URL.
- [ ] Every verified deadline quotes the organizer's sentence; every other one says "chưa xác minh".
- [ ] "Điều ít người biết" comes first after the key numbers, each card carries its full link and its `little_known_check.query`, and the section is removed when there is no such item.
- [ ] "Paper mới" follows it with cards like items (title, full link, repo and stars when there is one, trust label "tin được" or "chưa rõ" as text, one line on why it matters), and is removed when there is no such item.
- [ ] The check commands print 0, 0 and a size under 1 MB, and the file is attached, not just named.

## Guardrails

**Never:** Add JavaScript, `<script>`, an `@import` or any external stylesheet, font, image or CDN asset; write a number, link, quote or date that is not in the source data; call an item little known without its `little_known_check.query`; leave a `{{placeholder}}` or an empty section in the file; write a path in chat instead of attaching the file; send the HTML to anyone other than the owner; change the `.md` record in a way that breaks `last-report` or `new-since`.

**Ask first:** sending the HTML report to anyone other than the owner (another person, a group or an email list) — the owner's approval is needed each time.

## Example

**Request:** "Gửi mình bản tin hôm nay, dễ đọc trên điện thoại."

**Response outline:**
- Open the `listening-html-report` skill, take the facts `digest` already gathered, write `digest/20261208-daily.html` beside `digest/20261208-daily.md`.
- Fill the template, remove the sections with no data, run the check (0, 0, under 1 MB), attach the `.html`.
- "Bản tin hôm nay đây ạ (tệp đính kèm). Trong ngày có 4 tin mới; đáng chú ý nhất là buổi công bố kết quả Quantum AI · https://…. Còn 12 ngày tới hạn AI Award 2026, bạn xem giúp mình có đăng ký không."

## Template

Copy this whole block into the `.html` file and fill every placeholder.

```html
<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{{title}}</title>
<style>
:root { --ink: #14212b; --muted: #4d5f6d; --line: #d8e0e6; --bg: #f6f8fa; --card: #ffffff; --teal: #0d9488; --pos: #15803d; --neg: #b91c1c; --mixed: #a16207; --neutral: #475569; }
* { box-sizing: border-box; }
body { margin: 0; padding: 24px 16px 48px; background: var(--bg); color: var(--ink); font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; font-size: 16px; line-height: 1.55; }
main { max-width: 900px; margin: 0 auto; }
header { border-bottom: 3px solid var(--teal); padding-bottom: 16px; margin-bottom: 24px; }
h1 { font-size: 1.7rem; margin: 0 0 4px; line-height: 1.25; }
h2 { font-size: 1.2rem; margin: 28px 0 12px; }
h3 { font-size: 1rem; margin: 0 0 6px; }
p { margin: 0 0 8px; }
.meta { color: var(--muted); font-size: .9rem; }
.kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; margin: 20px 0 8px; }
.kpi { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 14px 16px; }
.kpi b { display: block; font-size: 1.9rem; color: var(--teal); line-height: 1.1; }
.kpi span { color: var(--muted); font-size: .9rem; }
.card { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 14px 16px; margin: 0 0 12px; }
.card a { color: #0b5f8a; word-break: break-word; }
.badge { display: inline-block; border-radius: 999px; padding: 1px 9px; font-size: .78rem; font-weight: 600; }
.pos { background: #dcfce7; color: var(--pos); }
.neg { background: #fee2e2; color: var(--neg); }
.mixed { background: #fef3c7; color: var(--mixed); }
.neutral { background: #e2e8f0; color: var(--neutral); }
.ok { background: #ccfbf1; color: #0f766e; }
.warn { background: #fef3c7; color: var(--mixed); }
table { width: 100%; border-collapse: collapse; background: var(--card); font-size: .92rem; }
th, td { text-align: left; padding: 9px 10px; border-bottom: 1px solid var(--line); vertical-align: top; }
th { background: #eef4f6; }
blockquote { margin: 6px 0 0; padding-left: 12px; border-left: 3px solid var(--line); color: var(--muted); font-size: .88rem; }
.chart { background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 16px; overflow-x: auto; }
.chart svg { display: block; width: 100%; max-width: 640px; height: auto; }
.bar { fill: var(--teal); }
.bar-label { fill: var(--ink); font-size: 13px; }
.axis { stroke: var(--line); stroke-width: 1; }
.axis-text { fill: var(--muted); font-size: 12px; }
.check { margin: 8px 0 0; color: var(--muted); font-size: .82rem; }
footer { margin-top: 32px; border-top: 1px solid var(--line); padding-top: 16px; color: var(--muted); font-size: .9rem; }
footer ol { padding-left: 20px; }
@media (max-width: 560px) { body { padding: 16px 10px 32px; } h1 { font-size: 1.4rem; } th, td { padding: 7px 6px; } }
@media print { body { background: #fff; color: #000; padding: 0; } .card, .kpi, .chart, table { box-shadow: none; } a { color: #000; text-decoration: none; } h2 { page-break-after: avoid; } .card, tr { page-break-inside: avoid; } }
</style>
</head>
<body>
<main>
<header>
<p class="meta">{{kind}} · {{org}}</p>
<h1>{{title}}</h1>
<p class="meta">Kỳ báo cáo: {{period}} · Lập ngày {{generated}} · Giờ Việt Nam</p>
</header>

<section class="kpis" aria-label="Các con số chính">
<div class="kpi"><b>{{kpi1_number}}</b><span>{{kpi1_label}}</span></div>
<div class="kpi"><b>{{kpi2_number}}</b><span>{{kpi2_label}}</span></div>
</section>

<section>
<h2>Điều ít người biết</h2>
<article class="card">
<h3>{{rare_title}}</h3>
<p><span class="meta">{{rare_date}}</span></p>
<p>{{rare_summary}}</p>
<p><a href="{{rare_url}}">{{rare_url}}</a></p>
<p class="check">Đã tìm trên Exa: “{{rare_query}}”, không thấy ở nơi khác</p>
</article>
</section>

<section>
<h2>Paper mới</h2>
<article class="card">
<h3>{{paper_title}}</h3>
<p><span class="badge ok">{{paper_trust}}</span> <span class="meta">{{paper_date}}</span></p>
<p>{{paper_summary}}</p>
<p><a href="{{paper_url}}">{{paper_url}}</a></p>
</article>
</section>

<section>
<h2>{{section_title}}</h2>
<article class="card">
<h3>{{item_title}}</h3>
<p><span class="badge {{item_sentiment_class}}">{{item_sentiment}}</span> <span class="meta">{{item_date}}</span></p>
<p>{{item_summary}}</p>
<p><a href="{{item_url}}">{{item_url}}</a></p>
</article>
</section>

<section>
<h2>Deadline sắp tới</h2>
<table>
<thead>
<tr><th scope="col">Cơ hội</th><th scope="col">Hạn</th><th scope="col">Trạng thái</th></tr>
</thead>
<tbody>
<tr>
<td>{{deadline_name}}</td>
<td>{{deadline_date}}</td>
<td><span class="badge ok">đã xác minh</span><blockquote>{{deadline_quote}}</blockquote></td>
</tr>
<tr>
<td>{{deadline_name}}</td>
<td>{{deadline_date}}</td>
<td><span class="badge warn">chưa xác minh</span></td>
</tr>
</tbody>
</table>
</section>

<section>
<h2>{{chart_title}}</h2>
<div class="chart">
<svg viewBox="0 0 480 220" role="img" aria-label="{{chart_title}}">
<line class="axis" x1="70" y1="16" x2="70" y2="190"/>
<line class="axis" x1="70" y1="190" x2="460" y2="190"/>
<rect class="bar" x="86" y="{{bar1_y}}" width="56" height="{{bar1_height}}"/>
<text class="bar-label" x="114" y="{{bar1_label_y}}" text-anchor="middle">{{bar1_value}}</text>
<text class="axis-text" x="114" y="208" text-anchor="middle">{{bar1_name}}</text>
<rect class="bar" x="186" y="{{bar2_y}}" width="56" height="{{bar2_height}}"/>
<text class="bar-label" x="214" y="{{bar2_label_y}}" text-anchor="middle">{{bar2_value}}</text>
<text class="axis-text" x="214" y="208" text-anchor="middle">{{bar2_name}}</text>
<rect class="bar" x="286" y="{{bar3_y}}" width="56" height="{{bar3_height}}"/>
<text class="bar-label" x="314" y="{{bar3_label_y}}" text-anchor="middle">{{bar3_value}}</text>
<text class="axis-text" x="314" y="208" text-anchor="middle">{{bar3_name}}</text>
<rect class="bar" x="386" y="{{bar4_y}}" width="56" height="{{bar4_height}}"/>
<text class="bar-label" x="414" y="{{bar4_label_y}}" text-anchor="middle">{{bar4_value}}</text>
<text class="axis-text" x="414" y="208" text-anchor="middle">{{bar4_name}}</text>
</svg>
</div>
</section>

<footer>
<h2>Nguồn</h2>
<ol>
<li><a href="{{source_url}}">{{source_title}}</a> — {{source_date}}</li>
</ol>
<p>Tổng hợp ngày {{generated}} từ {{source_count}} nguồn đã đọc. Đây là mẫu của những gì đọc được, không phải toàn bộ cộng đồng.</p>
</footer>
</main>
</body>
</html>
```
