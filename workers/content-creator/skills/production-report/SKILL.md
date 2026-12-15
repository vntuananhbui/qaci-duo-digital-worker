---
name: production-report
title: Report production and cost for the day or the week
description: Compute the day's or week's production, cost and insights with the helper, keep the dashboard, and send the end-of-shift or weekly report, plus a status note for the Social Media Marketer when allowed.
triggers: báo cáo hôm nay, báo cáo tuần, báo cáo sản xuất, chi phí tháng này, production report, cost report, báo cáo cuối ca
tags: content, report, cost
license: Unspecified
author: QACI Duo
---

# Report production and cost for the day or the week

## When to use
- From 17:00 on a work day, Monday for the week, or on request.
- **Not for:** the first result (`creator-first-report`).

## Inputs
| Input | Required | Default |
|---|---|---|
| Period | no | today; Monday: last week (`YYYY-Www`) |
| Budget | no | `content/rules.md`; none: "chưa đặt" |

## Procedure
1. Run `node content/cc.mjs report --day <yyyy-mm-dd>` (or `--week`, `--month`; `--budget-day`, `--budget-month` from the rules), in the foreground, 60-second limit; use only its numbers. Missing or not `cc v4`: open the `creator-helper` skill (read its SKILL.md; the exact path is in your Imported skills list) first.
   *Check:* `missing_files` is empty, else name the asset.
2. Update `dashboard/content/`: `dashboard_<yyyymmdd>.html` (inline SVG, no JavaScript), `data.json` (helper output), `README.md`, a `CHANGELOG.md` line.
3. Message (Output). Daily: ≤3 of `insight list --status new --loai 1,2` with [Làm bài] [Để sau] [Bỏ], then `insight set --status proposed`; ≤2 type 3; `jobs.paused`; `failures`. Weekly: `insights` by type, versus the plan (đủ, thiếu, trễ), `review` (first-time approval, change rounds, top tags), new lessons, next week.
4. `attach_file` the dashboard (fails: give the path). End the shift as `employee-workspace` says; log `- HH:MM [tất cả] Báo cáo cuối ca` (weekly: `Báo cáo tuần`).
5. Rules allow sharing with the Social Media Marketer: overwrite `teamShareFolder/briefs/content-creator-status.md` with its packages only (status, deadline, cost); nothing confidential.

## Output
```
**Đã làm** · <n> asset làm, <n> duyệt, <n> đã giao; <gói> (link)
**Tiếp theo** · <việc và hạn>
**Cần bạn** · <duyệt trước giờ X; lỗi và cách xử lý>
Chi phí: <ngày> USD, tháng <n>/<hạn mức> (<k> dòng chưa có giá)
Insight mới · <tin, mảng, link> · Đáng biết · <tin>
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
**Response outline:** month total against the limit, by tool and job, unpriced rows counted.
