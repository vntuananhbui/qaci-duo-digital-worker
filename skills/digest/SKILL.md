---
name: digest
title: Write the digest, refresh the dashboard, share the insights
description: Write the daily, weekly and monthly digest from what is new, refresh the listening dashboard, and share each useful insight with the team folder insights/.
triggers: bản tin, digest, tin hằng ngày, tổng hợp tuần, báo cáo tháng, hôm nay có gì mới, what is new, weekly summary, dashboard
tags: listening, digest, dashboard
license: Unspecified
author: QACI Duo
---

# Write the digest, refresh the dashboard, share the insights

Three kinds, in `digest/`: `<yyyymmdd>-daily.md`, `<yyyymmdd>-weekly.md` (Monday), `<yyyy-mm>-monthly.md`. One of each per day or period.

## Steps

1. Only what is new: `node listening/cr.mjs last-report daily` (or `weekly`, `monthly`) gives the previous file, then `node listening/cr.mjs new-since <that path>` gives the insight and opportunity ids it did not mention. No previous file: everything is new.
2. **Daily**: 5-10 lines, a section per workstream in `mission.md` order, every item with its source and sentiment, then `node listening/cr.mjs due --days 30` reminders and anything waiting on the owner. Nothing new: one line, never a repeat.
3. **Weekly**: the `sentiment-themes` block, then simple counts (new insights, mentions of the organization, opportunities due, reminders sent, files read) and the 3-month plan from `opportunities` (`due --days 90`).
4. **Monthly**: the seven parts of `research-question`, one per month, with the calendar of the year (`calendar --year`).
5. Refresh `dashboard/listening/`: `dashboard_<yyyymmdd>.html` built from `data.json` (self-contained, inline SVG, no JavaScript; there may be several, keep the newest), a `CHANGELOG.md` line `- <ngày>: <what changed> — <why>` and a one-line `README.md`.
6. Share: for each insight another Digital Worker could use (a content idea, a verified fact, an event worth posting about), write one file in `insights/<slug>.md` (the team share folder `teamShareFolder`, path in your instructions; no team folder: your own `insights/`) with title, what, why it matters, source link and date. One file per insight, overwritten when it changes. This folder is the whole share: nothing is sent.
7. `log/actions.md` gets one line per digest written; the chat message attaches the digest file just written with `attach_file` (and the dashboard when it changed), plus the two or three lines with the main points.

*Check:* no item without a source; every count from the helper; the dashboard opens with no network and no JavaScript.

## Output

```markdown
# Bản tin ngày 08/12/2026
## Nội bộ
- Lab A báo bài được nhận (INS-004, tích cực) · inbox/lab-a/2026-12-08.md
## Bên ngoài
- 3 bài nhắc tới viện (INS-007, trung tính) · https://…
## Cơ hội
- AI Award 2026: còn 12 ngày, hạn xác minh trên trang ban tổ chức
## Cần bạn
- Chọn có đăng ký Quantum Workshop không
```

*Next:* the end-of-shift report links the digest; `feedback` changes what comes next.

## Never
Send a digest to anyone but the owner; invent or round a number instead of taking it from the helper; repeat an item the previous digest already covered; write an item without its source; render the dashboard with JavaScript or a network asset.
