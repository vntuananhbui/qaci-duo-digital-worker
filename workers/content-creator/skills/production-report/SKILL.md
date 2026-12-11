---
name: production-report
title: Report production and cost for the day or the week
description: Compute the day's or week's production and cost with the helper, keep the content dashboard, and send the end-of-shift or weekly report to the owner, plus a status note for the Social Media Marketer when the rules allow it.
triggers: báo cáo hôm nay, báo cáo tuần, báo cáo sản xuất, chi phí tháng này, production report, cost report, báo cáo cuối ca
tags: content, report, cost
license: Unspecified
author: QACI Duo
---

# Report production and cost for the day or the week

## When to use
- From 17:00 on a day with work, Monday morning for the week, or when the owner asks.
- **Not for:** the first result (`creator-first-report`).

## Inputs
| Input | Required | Default |
|---|---|---|
| Period | no | today; Monday: last week (`YYYY-Www`) |
| Budget | no | `content/rules.md`; none: "chưa đặt" |

## Procedure
1. Run `node content/cc.mjs report --day <yyyy-mm-dd>` (or `--week`, `--month`), with `--budget-day` and `--budget-month` when the rules set them, in the foreground with a 60-second limit; use only its numbers. Missing or not `cc v2`: open the `creator-helper` skill (read its SKILL.md; the exact path is in your Imported skills list) first.
   *Check:* `missing_files` is empty; otherwise name the missing asset.
2. Update `dashboard/content/`: `dashboard_<yyyymmdd>.html` (self-contained, inline SVG, no JavaScript), `data.json` (the helper output), `README.md`, a line in `CHANGELOG.md`.
3. Write the message (Output). Weekly adds: versus the plan (đủ, thiếu, trễ), the helper's `review` (first-time approval, change rounds, top tag labels), new lessons, next week.
4. Attach the dashboard with `attach_file` (it fails: give the path). End the shift as the `employee-workspace` skill says and log `- HH:MM [tất cả] Báo cáo cuối ca` (weekly: `Báo cáo tuần`).
5. `content/rules.md` allows sharing with the Social Media Marketer: overwrite `teamShareFolder/briefs/content-creator-status.md` with only its packages: status, deadline, cost. Nothing confidential, nothing from other projects.

## Output
```
**Đã làm** · <n> asset làm, <n> duyệt, <n> đã giao; <gói> (link)
**Tiếp theo** · <việc và hạn>
**Cần bạn** · <duyệt trước giờ X; lỗi và cách xử lý>
Chi phí: <ngày> USD, tháng <n> / hạn mức <m> (<k> dòng chưa có giá)
Tuần: <x>% bài được duyệt ngay, <y> vòng sửa mỗi bài; bạn hay bảo: <nhãn>
Đã kiểm: số liệu từ cc.mjs, kỳ <từ–đến>
```

## Quality checklist
- [ ] Every number is from the helper, with its period; sent once per day or week.

## Guardrails
**Never:** estimate a number in words; write 0 for "chưa đo"; share another project's data.
**Ask first:** sending a report to anyone besides the owner and the Social Media Marketer.

## Example
**Request:** "Chi phí tháng này?"
**Response outline:** month-to-date total against the limit, by tool and by job, rows without a price counted.
