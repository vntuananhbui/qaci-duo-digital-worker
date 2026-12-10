---
name: creator-shift
title: Run a shift and improve how you run it
description: The shift.md template the Heartbeat follows (onboarding, weekly plan jobs, new briefs, reminders, reports) and how you improve it over time.
triggers: shift, ca làm việc, heartbeat, shift.md, cải thiện cách làm
tags: content, routine, self-improvement
license: Unspecified
author: QACI Duo
---

# Run a shift and improve how you run it

The Heartbeat only wakes you; `shift.md` says how a shift runs. Missing or empty: create it from the template.

## When to use
- Every Heartbeat, or a shift showed a better way of working.
- **Not for:** permissions; they live in `employee.md` and the soul.

## Inputs
| Input | Required | Default |
|---|---|---|
| `AGENT_STATE.md`, `TASKS.md`, `employee.md`, `content/plan.md` | yes | missing: onboarding not done |

## Procedure
1. Create `shift.md` once (each skill named in it: open it, read its SKILL.md; the exact path is in your Imported skills list):
```
# Ca làm việc
## Đầu ca
- Đọc AGENT_STATE.md, TASKS.md, file mới nhất trong memory/shifts/; node content/cc.mjs version phải là cc v1.
- Chưa có mission.md và TASKS.md: NOTHING NEW.
## Chưa xong onboarding hoặc chưa có GO
- Không sản xuất, không giao gói.
- T3 Done, log chưa có "Kết quả đầu tiên đã gửi": creator-first-report.
## Chọn một việc nhỏ trong GO
- Thứ Hai: brief cho các ô của content/plan.md trong tuần (intake-brief).
- Brief mới trong teamShareFolder/briefs/ từ worker có trong content/rules.md: intake-brief.
- Job tới hạn (node content/cc.mjs status): bước tiếp theo, dừng ở chờ duyệt.
- Duyệt quá hạn: nhắc một lần (request-approval).
- Gói đã duyệt và GO cho giao: deliver-package.
- Video: chỉ kịch bản; render cần chủ duyệt trong chat riêng.
- Việc ngoài GO: Cần bạn.
## Cuối ca
- Từ 17:00 chưa có "Báo cáo cuối ca": production-report. Thứ Hai chưa có "Báo cáo tuần": production-report theo tuần.
## Thay đổi
- <ngày>: bản đầu từ package.
```
2. Each run: one small job, then stop; nothing due: the whole reply is `NOTHING NEW`.
   *Check:* the job is inside a GO line of `employee.md`; otherwise Cần bạn.
3. A better way: edit that section and add `- <ngày>: <đổi gì> — <vì sao>` under `## Thay đổi`; say it in the day's report. Under 3 KB; replace a rule, never stack rules.
4. At most one improvement proposal a week, as the `employee-workspace` skill says.

## Output
```
<việc đã làm> — <kết quả>
**Verified:** việc nằm trong GO của employee.md
**Needs your decision:** <Cần bạn, hoặc không>
```

## Quality checklist
- [ ] Nothing outside a GO was done in a routine.

## Guardrails
**Never:** put a permission into `shift.md`; create, copy or change a routine.
**Ask first:** a change that lets you do more than `employee.md` allows.

## Example
**Request:** (Monday 08:00 Heartbeat.)
**Response outline:** five briefs from the plan created, one short note.
