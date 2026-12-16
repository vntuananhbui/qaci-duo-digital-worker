---
name: digest
title: Write the digest, refresh the dashboard, share the insights
description: Write the daily, weekly and monthly digest from what is new as one HTML file, refresh the listening dashboard, and share each useful insight with the team folder insights/.
triggers: bản tin, digest, tin hằng ngày, tổng hợp tuần, báo cáo tháng, hôm nay có gì mới, what is new, weekly summary, dashboard
tags: listening, digest, dashboard
license: Unspecified
author: QACI Duo
---

# Write the digest, refresh the dashboard, share the insights

Three kinds, in `digest/`: `<yyyymmdd>-daily.md`, `<yyyymmdd>-weekly.md` (Monday), `<yyyy-mm>-monthly.md`. One of each per day or period. Each is two files with the same facts: the `.md` record the helper reads (`last-report`, `new-since`) and the `.html` the owner gets, built with `listening-html-report`.

## When to use

- A daily, weekly or monthly digest is due, or the owner asks what is new.
- **Not for:** one deep question with sources — use `research-question`.

## Inputs

| Input | Required | Default |
|---|---|---|
| The kind and the period | yes | today's daily; the weekly on Monday; the monthly when `digest/` has no `<yyyy-mm>-monthly.md` |
| `node listening/cr.mjs last-report` / `new-since` / `due --days 30` / `calendar --year`, `mission.md`, `dashboard/listening/data.json` | yes | no previous digest: everything is new |

## Procedure

1. Only what is new: `node listening/cr.mjs last-report daily` (or `weekly`, `monthly`) gives the previous file, then `node listening/cr.mjs new-since <that path>` gives the insight and opportunity ids it did not mention, and in `little_known` the items flagged `little_known: true` with their link and check query. No previous file: everything is new.
2. **Điều ít người biết** comes first in every digest: one line per item from `little_known` — title, full link, and the check query in small text (`Đã tìm trên Exa: “<query>”, không thấy ở nơi khác`). None: leave the section out, never write an empty heading.
3. **Paper mới**: right after Điều ít người biết, up to 5 items from today's paper radar (skill `listen-papers`) that were kept as insights — title, full link, the repo link and star count when there is one, its trust level in one short phrase (`tin được`, or `chưa rõ` only for an item from a followed lab, labelled "chưa rõ"), and one line on why it matters. Newest first; a day with none leaves the section out.
4. **Daily**: 5-10 lines, a section per workstream in `mission.md` order, every item with its source and sentiment, then `node listening/cr.mjs due --days 30` reminders and anything waiting on the owner. For deadlines from `due`, count only `can_submit: true` items (use `open_to_submit`); an item with `can_submit: false` and `stage: "attend_only"` is shown as "<name>, chỉ còn tham dự" with its passed submission date, never as an open deadline. Nothing new: one line, never a repeat.
5. **Weekly**: the `sentiment-themes` block, then simple counts (new insights, mentions of the organization, opportunities due, reminders sent, files read) and the 3-month plan from `opportunities` (`due --days 90`).
6. **Monthly**: the seven parts of `research-question`, one per month, with the calendar of the year (`calendar --year`).
7. Refresh `dashboard/listening/`: open the `listening-html-report` skill (read its SKILL.md; the exact path is in your Imported skills list) and build `dashboard_<yyyymmdd>.html` from `data.json` and the counts of this run: self-contained, inline style and inline SVG, no JavaScript; there may be several, keep the newest. Add a `CHANGELOG.md` line `- <ngày>: <what changed> — <why>` and a one-line `README.md`.
8. Share: for each insight another Digital Worker could use (a content idea, a verified fact, an event worth posting about), write one file in `insights/<slug>.md` (the team share folder `teamShareFolder`, path in your instructions; no team folder: your own `insights/`) with title, what, why it matters, source link and date. One file per insight, overwritten when it changes. This folder is the whole share: nothing is sent.
9. `log/actions.md` gets one line per digest written. Then write the HTML with `listening-html-report` from the same facts: `digest/<yyyymmdd>-daily.html` (weekly `<yyyymmdd>-weekly.html`, monthly `<yyyy-mm>-monthly.html`) beside the `.md`, and attach that `.html` with `attach_file` — never the `.md`, which only the helper reads. Add the two or three lines with the main points to chat.

*Check:* no item without a source; every count from the helper; the HTML `.html` is attached and the dashboard opens with no network and no JavaScript.
4. **Weekly**: the `sentiment-themes` block, then simple counts (new insights, mentions of the organization, opportunities due, reminders sent, files read) and the 3-month plan from `opportunities` (`due --days 90`).
5. **Monthly**: the seven parts of `research-question`, one per month, with the calendar of the year (`calendar --year`).
6. Refresh `dashboard/listening/`: open the `listening-html-report` skill (read its SKILL.md; the exact path is in your Imported skills list) and build `dashboard_<yyyymmdd>.html` from `data.json` and the counts of this run: self-contained, inline style and inline SVG, no JavaScript; there may be several, keep the newest. Add a `CHANGELOG.md` line `- <ngày>: <what changed> — <why>` and a one-line `README.md`.
7. Share: for each insight another Digital Worker could use (a content idea, a verified fact, an event worth posting about), write one file in `insights/<slug>.md` (the team share folder `teamShareFolder`, path in your instructions; no team folder: your own `insights/`) with title, what, why it matters, source link and date. One file per insight, overwritten when it changes. This folder is the whole share: nothing is sent.
8. `log/actions.md` gets one line per digest written. Then write the HTML with `listening-html-report` from the same facts: `digest/<yyyymmdd>-daily.html` (weekly `<yyyymmdd>-weekly.html`, monthly `<yyyy-mm>-monthly.html`) beside the `.md`, and attach that `.html` with `attach_file` — never the `.md`, which only the helper reads. Add the two or three lines with the main points to chat.

*Check:* no item without a source; every count from the helper; the HTML `.html` is attached and the dashboard opens with no network and no JavaScript.

*Next:* the end-of-shift report links the digest; `feedback` changes what comes next.

## Output

Two files with the same facts: `digest/<yyyymmdd>-daily.md` (the record the helper reads) and `digest/<yyyymmdd>-daily.html` (the one attached to the owner). The same rule for the weekly and monthly files, and `dashboard/listening/dashboard_<yyyymmdd>.html` when the dashboard changed.

```markdown
# Bản tin ngày 08/12/2026
## Điều ít người biết
- Workshop lượng tử chỉ đăng trên trang lab (INS-009) · https://… · Đã tìm trên Exa: "quantum ai workshop 2027 call for papers", không thấy ở nơi khác
## Paper mới
- <Tên paper> · https://arxiv.org/abs/2612.16002 · code: https://github.com/HKUDS/<repo> (128★) — tin được: nhận ở NeurIPS 2026, code của tổ chức — <một dòng vì sao đáng chú ý>
- <Tên repo> · https://github.com/<lab>/<repo> (54★) — chưa rõ — <một dòng vì sao đáng chú ý>
## Nội bộ
- Lab A báo bài được nhận (INS-004, tích cực) · inbox/lab-a/2026-12-08.md
## Bên ngoài
- 3 bài nhắc tới viện (INS-007, trung tính) · https://…
## Cơ hội
- AI Award 2026: còn 12 ngày, hạn xác minh trên trang ban tổ chức
## Cần bạn
- Chọn có đăng ký Quantum Workshop không
```

## Quality checklist

- [ ] No item without its source, and no item the previous digest already covered.
- [ ] "Điều ít người biết" leads, lists only `little_known: true` items with their link and check query, and is left out when there is none.
- [ ] "Paper mới" follows it with up to 5 kept paper-radar items, each with title, link, repo and stars when there is one, its trust level in one short phrase ("chưa rõ" only for a followed lab), and one line on why it matters; left out when there is none.
- [ ] Every count comes from the helper with the date range it covers, none by hand.
- [ ] Every deadline is either quoted from the organizer's page or marked "chưa xác minh".
- [ ] The dashboard opens with no network and no JavaScript.
- [ ] The digest is attached as `digest/<yyyymmdd>-daily.html` (or the weekly/monthly `.html`) with `attach_file`, the `.md` record is written beside it, and `log/actions.md` has its line.

## Guardrails

**Never:** Send a digest to anyone but the owner; invent or round a number instead of taking it from the helper; repeat an item the previous digest already covered; write an item without its source; render the digest or the dashboard with JavaScript or a network asset; attach the `.md` instead of the `.html`.

**Ask first:** adding or changing a report recipient in `mission.md`; the digest itself goes only to the owner.

## Example

**Request:** "Hôm nay có gì mới?"

**Response outline:**
- Ba dòng: số tin mới trong ngày, một tin đáng chú ý kèm nguồn, việc cần bạn quyết.
- "Bản tin hôm nay đây ạ (tệp đính kèm). Trong ngày có <số> tin mới; đáng chú ý nhất là <tin> · <nguồn>. Còn <số> ngày tới hạn <cơ hội>."
