---
name: listening-html-report
title: Turn every report or dashboard into one shared HTML layout
description: Build the one self-contained HTML file every report and dashboard is sent as, from the facts the calling skill gathered, then check it and attach it.
triggers: báo cáo html, dashboard, gửi báo cáo, xuất báo cáo, trình bày báo cáo, html report, report file, xem báo cáo
tags: listening, report, html
license: Unspecified
author: QACI Duo
---

# Turn every report or dashboard into one shared HTML layout

The owner is not technical and does not read Markdown. Every report and dashboard reaches them as one `.html` file attached with `attach_file`: QACI Duo previews it without scripts and lets them download it. This skill fixes the look, so every report looks the same and is readable on a phone.

## When to use

- A skill has gathered the facts of a report or dashboard (`digest`, research report, opportunity `calendar`, `dashboard`, `first report`) and the owner should read it.
- **Not for:** gathering facts, choosing what goes in the report, or the short chat message — the calling skill does that; not for a one-line reply.

## Inputs

| Input | Required | Default |
|---|---|---|
| The facts the calling skill gathered: the Markdown record it wrote, the helper JSON, the notes in `.scratch/` | yes | no facts: write nothing and say in chat what is missing |
| The report kind, organization from `mission.md`, the period, today's date and time in the owner's time zone | yes | today and time from `TZ=Asia/Ho_Chi_Minh date` |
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
   - first report: `dashboard/listening/dashboard_<yyyymmdd>.html`
3. Copy the template at the bottom of this file into the `.html` path and fill it. Take today's date and time from `TZ=Asia/Ho_Chi_Minh date`, not from memory.
4. Required parts: Cần bạn when something needs the user; the facts with their quotes; deadlines with `deadline_vn` (Vietnam time) next to the organizer's zone; the `Dự kiến` table when there are unverified dates; Nguồn. The other parts below — key numbers, Điều ít người biết, Paper mới, Lịch hạn, Có gì mới, Theo mảng — are optional: the model chooses which parts and order fit the question, most important first. Remove any part with no data (and the "Cần bạn" block when nothing needs the user). Repeat a block (`article.sig`, `.row`, `li`, `.topic`) once per item. Replace every `{{placeholder}}`; never leave a blank section or write "không có dữ liệu".
5. **Cần bạn:** one sentence, the single thing the user must decide or do — the nearest open deadline they have not answered, or a risk — with its link. `ask_text`, `ask_url`, `ask_link_text` (the site's domain or the item name). Nothing needs the owner: remove the block.
6. **Key numbers:** 2–4 cards, each number from the helper or the record with its date range in the label. The insight card's stacked bar: each `*_pct` = count / total × 100, one decimal; drop the `<i>` of a sentiment with 0. The "Hạn gần nhất" card uses the nearest deadline still open. A "Hạn còn nộp được" card counts only deadlines whose submission date is today or later: an attend-only event is never counted.
7. **Điều ít người biết:** one `article.sig` per item the calling skill flagged `little_known: true`, with title, full `https://` link, date, summary and the line `Đã tìm trên Exa: “<query>”, không thấy ở nơi khác` using the `little_known_check.query` stored with it. No such item: remove the section and its heading.
8. **Paper mới:** when today's paper-radar items were kept, one `article.sig` per paper with title, full `https://` link, repo link and star count when there is one, trust label as text in a badge (`<span class="chip ok">tin được</span>`, or `<span class="chip warn">chưa rõ</span>` with why it is unclear, never a script), and one line on why it matters. No such item: remove the section and its heading.
9. **Lịch hạn:** one `.row` per deadline from `due`/`calendar`. `bar_pct` = days_left / 120 × 100, rounded, capped at 100; the heading says the 120-day horizon. `row_class` = `near` when days_left ≤ 30, otherwise empty. Each date shows the organizer's zone `deadline_tz` and `deadline_vn` next to it (e.g. `14/01 AoE (18:59 15/01 giờ Việt Nam)`). A verified deadline keeps the `<details>` with the organizer's sentence from `deadline_quote`; an unverified one (`verified: false`) goes in the separate `Dự kiến` table with `source_channels`, labelled "dự kiến (chưa xác minh)", never as a date the owner can rely on. An event whose submission deadline has passed but the event itself is ahead uses the `row past` variant, "chỉ còn tham dự", days_left counted to the event date, and is not counted in any deadline number. `deadline_extra` is a second date from the source (full paper, registration) or is removed with its ` · `.
10. **Links:** `href` is the full `https://` URL; the link text is the site's domain name (tên miền, e.g. `cisa.gov`) or the item name. Printing shows every full URL through the template's print rule.
11. **Có gì mới:** one `.topic` per workstream/topic, items newest first. Each item has title, full `https://` link as its domain text, date, summary and a sentiment chip whose word and class come from `listening/insights.jsonl`: tích cực `pos`, tiêu cực `neg`, trái chiều `mixed`, trung tính `neu` — never a new judgement. The `<details>` "Câu gốc" only when the stored item has a quote; otherwise remove it.
12. **Theo mảng:** a ring chart of the areas in `mission.md` `## Mảng theo dõi` (up to 5 segments), not free-text themes. seg_i = value_i / total × 377, one decimal; off_i = sum of the seg before it (the first circle has no offset). Remove the circle and legend line of an unused area. `coverage_gap` names what was searched and not found (e.g. no page names the organization), or is removed.
13. **Nguồn:** the sources list at the end, one `<li>` per source this run read, with its full link, title and date, and `source_count` from the same list. Keep the report in Vietnamese, in the owner's everyday words.
14. *Check:* before attaching, run these three commands on the file and read the output:
    - `grep -ciE '<script|@import|src="http' "<file>"` prints `0`
    - `grep -c '{{' "<file>"` prints `0`
    - `wc -c "<file>"` prints a number under about `1000000` (1 MB)
    Any other output: fix the file and run the check again. The first command must also stay 0 if you add anything.
15. Attach the `.html` file with `attach_file`, using its full path inside `workerFilesFolder`. Never attach the `.md` for the owner and never write a path in chat as the way to read it.
16. Write a short plain chat message, two to four lines: what the report is, the period, the one or two main numbers, and the one thing that needs the owner. The report itself stays in the attached file.

*Next:* `digest` links the file in its log line; the end-of-shift report names the same file.

## Output

One self-contained `.html` file at the path above, attached with `attach_file`, and a 2-4 line plain chat message. The `.md` record stays in place unchanged as the bot's own record.

## Quality checklist

- [ ] The file starts with `<!doctype html>`, has `<html lang="vi">`, `<meta charset="utf-8">`, the viewport meta and one inline `<style>`.
- [ ] No `<script>`, no external CSS, font, image or CDN; only the inline style and inline SVG.
- [ ] Every required part is present, most important first, every placeholder is replaced, and every empty section is removed.
- [ ] Every number, date, quote and link appears in the source data; every link is a full `https://` URL whose text is the domain name (tên miền) or the item name.
- [ ] Every verified deadline shows the organizer's quote and `deadline_vn` next to the organizer's zone; every unverified one is in the `Dự kiến` table as "dự kiến (chưa xác minh)" with its source; an attend-only event says "chỉ còn tham dự" and is not counted as an open deadline.
- [ ] "Điều ít người biết" carries each card's full link and its `little_known_check.query`, and is removed when there is no such item.
- [ ] "Paper mới" has cards like items (title, full link, repo and stars when there is one, trust label "tin được" or "chưa rõ" as text, one line on why it matters), and is removed when there is no such item.
- [ ] The check commands print 0, 0 and a size under 1 MB, and the file is attached, not just named.

## Guardrails

**Never:** Add JavaScript, `<script>`, an `@import` or any external stylesheet, font, image or CDN asset; write a number, link, quote or date that is not in the source data; call an item little known without its `little_known_check.query`; leave a `{{placeholder}}` or an empty section in the file; write a path in chat instead of attaching the file; send the HTML to anyone other than the owner; change the `.md` record in a way that breaks `last-report` or `new-since`.

**Ask first:** sending the HTML report to anyone other than the owner (another person, a group or an email list) — the owner's approval is needed each time.

## Example

**Request:** "Gửi mình bản tin hôm nay, dễ đọc trên điện thoại."

**Response outline:**
- Open the `listening-html-report` skill, take the facts `digest` already gathered, write `digest/20261208-daily.html` beside `digest/20261208-daily.md`.
- Fill the template: Cần bạn names the nearest open deadline; the two key numbers are 12 insight mới (bar 58.3% tích cực) and 14 ngày to the nearest deadline; the deadline row says 14 / 120; one `.topic` per workstream, newest first; the ring shows two areas from `## Mảng theo dõi`; sources at the end.
- Run the check (0, 0, under 1 MB), attach the `.html`.
- "Bản tin hôm nay đây ạ (tệp đính kèm). Trong ngày có 12 insight mới; đáng chú ý nhất là có 2 bài nghiên cứu mới về mô hình ngôn ngữ lớn. Còn 14 ngày tới hạn AI Award 2026, bạn xem giúp mình có đăng ký không."

## Template

Copy this whole block into the `.html` file and fill every placeholder.

```html
<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{{title}} · {{org}} · {{generated_date}}</title>
<style>
:root{--bg:#eff4ff;--card:#fff;--ink:#0d1c2e;--soft:#4a5568;--line:#dce9ff;--well:#f8f9ff;--act:#760009;--link:#006399;--pos:#15803d;--pos-t:#dcfce7;--neg:#b91c1c;--neg-t:#fee2e2;--mixed:#a16207;--mixed-t:#fef3c7;--neu:#475569;--neu-t:#e2e8f0;--ok:#0f766e;--ok-t:#ccfbf1}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;font-variant-numeric:tabular-nums}
main{max-width:960px;margin:0 auto;padding:20px 14px 48px;display:grid;gap:18px}
a{color:var(--link);text-underline-offset:3px;word-break:break-word}
a:focus-visible{outline:2px solid var(--link);outline-offset:2px}
h1{font-size:clamp(1.4rem,4.6vw,1.75rem);line-height:1.2;margin:0 0 4px;letter-spacing:-.02em;text-wrap:balance}
h2{font-size:1.15rem;margin:0 0 4px;letter-spacing:-.01em}
h3{font-size:.98rem;line-height:1.4;margin:0}
p{margin:0}
.card{background:var(--card);border-radius:12px;padding:18px;box-shadow:0 1px 2px rgba(13,28,46,.06)}
.lede{color:var(--soft);font-size:.88rem;margin-bottom:12px}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.8rem;color:var(--soft)}
.ask{background:var(--act);color:#fff}
.ask p{font-size:1rem}
.ask a{color:#fff;font-weight:600}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}
.kpis .card{padding:14px;display:grid;gap:6px;align-content:start}
.lab{font-size:.8rem;font-weight:600;color:var(--soft)}
.kpis strong{font-size:2rem;line-height:1;letter-spacing:-.02em}
.note{font-size:.8rem;color:var(--soft)}
.hot{color:var(--act)}
.stack{display:flex;height:8px;border-radius:99px;overflow:hidden;background:var(--line)}
.stack i{display:block}
.s-pos{background:var(--pos)}.s-neg{background:var(--neg)}.s-mixed{background:var(--mixed)}.s-neu{background:var(--neu)}
.chip{display:inline-block;font-size:.74rem;font-weight:600;border-radius:99px;padding:1px 9px}
.pos{background:var(--pos-t);color:var(--pos)}
.neg{background:var(--neg-t);color:var(--neg)}
.mixed{background:var(--mixed-t);color:var(--mixed)}
.neu{background:var(--neu-t);color:var(--neu)}
.ok{background:var(--ok-t);color:var(--ok)}
.warn{background:var(--mixed-t);color:var(--mixed)}
.dl{display:grid;gap:8px}
.row,.scale{display:grid;grid-template-columns:minmax(0,4fr) minmax(0,5fr) auto;gap:6px 16px;align-items:center}
.row{background:var(--well);border-radius:8px;padding:12px}
.scale{padding:0 12px}
.scale div{display:flex;justify-content:space-between}
.bar{height:10px;border-radius:99px;background:var(--line);overflow:hidden}
.bar i{display:block;height:100%;border-radius:99px;background:var(--link)}
.near .bar i{background:var(--act)}
.past .bar i{background:var(--neu)}
.days{font-weight:700;text-align:right;white-space:nowrap}
.near .days{color:var(--act)}
.past{opacity:.8}
.row details,.row .chip{grid-column:1/-1;justify-self:start}
details{font-size:.84rem;color:var(--soft)}
summary{cursor:pointer;color:var(--link);font-weight:600}
blockquote{margin:6px 0 0;padding:8px 10px;background:var(--card);border-radius:6px;font-style:italic}
.topic{margin-top:16px}
.topic>.mono{display:block;margin-bottom:6px}
.sig{display:grid;gap:4px;padding:12px 0;border-top:1px solid var(--line)}
.sig .meta{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.src,.check{font-size:.85rem}
.check{color:var(--soft)}
.mix{display:grid;grid-template-columns:150px 1fr;gap:16px;align-items:center}
.legend{display:grid;gap:8px;font-size:.9rem}
.legend div{display:flex;justify-content:space-between;gap:8px}
.dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px}
.gap{background:var(--well);border-radius:8px;padding:10px 12px;font-size:.85rem;color:var(--soft);margin-top:12px}
table{width:100%;border-collapse:collapse;font-size:.86rem}
th,td{text-align:left;padding:6px 4px;border-top:1px solid var(--line)}
ol{padding-left:22px;margin:8px 0 0;font-size:.86rem}
li{margin:4px 0}
@media (max-width:640px){.kpis{grid-template-columns:1fr 1fr}.row{grid-template-columns:1fr auto}.row .bar{grid-column:1/-1;grid-row:2}.scale{display:none}.mix{grid-template-columns:1fr;justify-items:center}.legend{width:100%}}
@media print{body{background:#fff}.card{box-shadow:none;border:1px solid #ccc}.ask{background:#fff;color:#000}.ask a{color:#000}a::after{content:" (" attr(href) ")";font-size:.72rem;color:#333}.card,.row,.sig{break-inside:avoid}}
</style>
</head>
<body>
<main>

<header class="card">
<h1>{{title}} · {{org}}</h1>
<p class="mono">{{period}} · lập lúc {{generated}} · {{source_count}} nguồn đã đọc</p>
</header>

<section class="card ask" aria-label="Cần bạn">
<p><strong>Cần bạn:</strong> {{ask_text}} <a href="{{ask_url}}">{{ask_link_text}}</a></p>
</section>

<section class="kpis" aria-label="Các con số chính">
<div class="card"><span class="lab">Insight mới</span><strong>{{insight_count}}</strong>
<div class="stack" role="img" aria-label="{{sentiment_summary}}"><i class="s-pos" style="width:{{pos_pct}}%"></i><i class="s-neg" style="width:{{neg_pct}}%"></i><i class="s-mixed" style="width:{{mixed_pct}}%"></i><i class="s-neu" style="width:{{neu_pct}}%"></i></div>
<span class="note">{{sentiment_summary}}</span></div>
<div class="card"><span class="lab">Hạn gần nhất</span><strong class="hot">{{nearest_days}} <small>ngày</small></strong><span class="note">{{nearest_name}}</span></div>
<div class="card"><span class="lab">{{kpi_label}}</span><strong>{{kpi_number}}</strong><span class="note">{{kpi_note}}</span></div>
</section>

<section class="card" aria-label="Điều ít người biết">
<h2>Điều ít người biết</h2>
<article class="sig"><div class="meta"><span class="mono">{{rare_date}}</span></div><h3>{{rare_title}}</h3><p>{{rare_summary}}</p><p class="src"><a href="{{rare_url}}">{{rare_domain}}</a></p><p class="check">Đã tìm trên Exa: “{{rare_query}}”, không thấy ở nơi khác</p></article>
</section>

<section class="card" aria-label="Paper mới">
<h2>Paper mới</h2>
<article class="sig"><div class="meta"><span class="chip {{trust_class}}">{{trust_label}}</span><span class="mono">{{paper_date}}</span></div><h3>{{paper_title}}</h3><p>{{paper_why}}</p><p class="src"><a href="{{paper_url}}">{{paper_domain}}</a> · <a href="{{repo_url}}">{{repo_name}}</a> · {{repo_stars}} sao</p></article>
</section>

<section class="card" aria-label="Lịch hạn">
<h2>Lịch hạn, 120 ngày tới</h2>
<p class="lede">Thanh dài bằng số ngày còn lại tính từ {{today}}.</p>
<div class="scale mono" aria-hidden="true"><span></span><div><span>hôm nay</span><span>+60</span><span>+120</span></div><span>còn</span></div>
<div class="dl">
<div class="row {{row_class}}"><div><h3><a href="{{deadline_url}}">{{deadline_name}}</a></h3><span class="mono">{{deadline_date}} {{deadline_tz}} · {{deadline_vn}} · {{deadline_extra}}</span></div><div class="bar"><i style="width:{{bar_pct}}%"></i></div><span class="days">{{days_left}} ngày</span>
<details><summary>Câu trên trang</summary><blockquote>“{{deadline_quote}}”</blockquote></details></div>
<div class="row past"><div><h3><a href="{{deadline_url}}">{{deadline_name}}, chỉ còn tham dự</a></h3><span class="mono">sự kiện {{event_date}} · hạn nộp {{deadline_date}} đã qua</span></div><div class="bar"><i style="width:{{bar_pct}}%"></i></div><span class="days">{{days_left}} ngày</span></div>
</div>
</section>

<section class="card" aria-label="Dự kiến">
<h2>Dự kiến</h2>
<p class="lede">Dự kiến (chưa xác minh), không phải ngày chắc chắn.</p>
<table>
<thead><tr><th>Việc</th><th>Hạn dự kiến</th><th>Nguồn tìm thấy</th></tr></thead>
<tbody>
<tr><td>{{draft_name}}</td><td>dự kiến (chưa xác minh)</td><td><a href="{{draft_source_url}}">{{draft_source_domain}}</a></td></tr>
</tbody>
</table>
</section>

<section class="card" aria-label="Có gì mới">
<h2>Có gì mới</h2>
<div class="topic"><span class="mono">{{topic_name}} · {{topic_count}} tin</span>
<article class="sig"><div class="meta"><span class="chip {{sentiment_class}}">{{sentiment}}</span><span class="mono">{{item_date}}</span></div><h3>{{item_title}}</h3><p>{{item_summary}}</p><p class="src"><a href="{{item_url}}">{{item_domain}}</a></p>
<details><summary>Câu gốc</summary><blockquote>“{{item_quote}}”</blockquote></details></article>
</div>
</section>

<section class="card" aria-label="Theo mảng">
<h2>Theo mảng</h2>
<div class="mix">
<svg viewBox="0 0 180 180" width="150" height="150" role="img" aria-label="{{mix_summary}}">
<circle cx="90" cy="90" r="60" fill="none" stroke="#dce9ff" stroke-width="22"/>
<circle cx="90" cy="90" r="60" fill="none" stroke="#003a5c" stroke-width="22" stroke-dasharray="{{seg1}} 377" transform="rotate(-90 90 90)"/>
<circle cx="90" cy="90" r="60" fill="none" stroke="#006399" stroke-width="22" stroke-dasharray="{{seg2}} 377" stroke-dashoffset="-{{off2}}" transform="rotate(-90 90 90)"/>
<circle cx="90" cy="90" r="60" fill="none" stroke="#4f9fd6" stroke-width="22" stroke-dasharray="{{seg3}} 377" stroke-dashoffset="-{{off3}}" transform="rotate(-90 90 90)"/>
<circle cx="90" cy="90" r="60" fill="none" stroke="#a9cdea" stroke-width="22" stroke-dasharray="{{seg4}} 377" stroke-dashoffset="-{{off4}}" transform="rotate(-90 90 90)"/>
<circle cx="90" cy="90" r="60" fill="none" stroke="#7fc4ea" stroke-width="22" stroke-dasharray="{{seg5}} 377" stroke-dashoffset="-{{off5}}" transform="rotate(-90 90 90)"/>
<text x="90" y="88" text-anchor="middle" font-size="28" font-weight="700" fill="#0d1c2e">{{mix_total}}</text>
<text x="90" y="108" text-anchor="middle" font-size="12" fill="#4a5568">insight</text>
</svg>
<div class="legend">
<div><span><i class="dot" style="background:#003a5c"></i>{{area1}}</span><span>{{area1_count}}</span></div>
<div><span><i class="dot" style="background:#006399"></i>{{area2}}</span><span>{{area2_count}}</span></div>
<div><span><i class="dot" style="background:#4f9fd6"></i>{{area3}}</span><span>{{area3_count}}</span></div>
<div><span><i class="dot" style="background:#a9cdea"></i>{{area4}}</span><span>{{area4_count}}</span></div>
<div><span><i class="dot" style="background:#7fc4ea"></i>{{area5}}</span><span>{{area5_count}}</span></div>
</div>
</div>
<p class="gap">Mẫu những gì đọc được, không phải toàn bộ cộng đồng. {{coverage_gap}}</p>
</section>

<footer class="card">
<h2>Nguồn</h2>
<ol>
<li><a href="{{source_url}}">{{source_title}}</a> · {{source_date}}</li>
</ol>
</footer>

</main>
</body>
</html>
```
