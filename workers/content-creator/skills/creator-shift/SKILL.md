---
name: creator-shift
title: Run a shift and improve how you run it
description: The shift.md the Heartbeat follows (one job per run, in a fixed order, from due jobs to insights, and the reports) and how you update and improve it.
triggers: shift, ca làm việc, heartbeat, shift.md, cải thiện cách làm
tags: content, routine, self-improvement
license: Unspecified
author: QACI Duo
---

# Run a shift and improve how you run it

## When to use
- Every Heartbeat, or a shift showed a better way.
- **Not for:** permissions (`employee.md`); pausing or cancelling a job (the soul).

## Inputs
| Input | Required | Default |
|---|---|---|
| `AGENT_STATE.md`, `TASKS.md`, `employee.md` | yes | missing: onboarding not done |

## Procedure
1. `shift.md` missing or its Mẫu below 3: write the template (each skill named: read its SKILL.md; path in your Imported skills list). An old file's `## Thay đổi` stays; re-apply each change the template allows; add `- <ngày>: lên Mẫu 3`.
```
# Ca làm việc · Mẫu 3
## Đầu ca
- Đọc AGENT_STATE.md, TASKS.md, memory/shifts/ mới nhất; cc.mjs version khớp creator-helper. Chưa có mission.md: NOTHING NEW.
## Chưa xong onboarding hoặc chưa có GO
- Không sản xuất. Bộ nội dung mẫu Done, chưa "Kết quả đầu tiên đã gửi": creator-first-report.
## Một việc trong GO, theo thứ tự
1. Job tới hạn trong open của cc.mjs status (bỏ qua paused): bước tiếp theo, dừng ở chờ duyệt.
2. Lỗi lần hai hoặc không chạy lại được: job failed kèm lý do; Cần bạn.
3. Duyệt quá hạn: nhắc một lần (request-approval).
4. Gói đã duyệt, GO cho giao: deliver-package.
5. Brief mới trong teamShareFolder/briefs/ từ worker trong rules: intake-brief.
6. Thứ Hai: một brief cho một ô của content/plan.md chưa có brief (intake-brief).
7. Thứ Hai: insight-sources trước. Insight mới trong teamShareFolder/insights/ hoặc insight next khác none: find-insights.
- Video chỉ kịch bản. Ngoài GO: Cần bạn.
## Cuối ca
- Từ 17:00 chưa "Báo cáo cuối ca": production-report. Thứ Hai chưa "Báo cáo tuần": bản tuần.
## Thay đổi
- <ngày>: Mẫu 3 từ package.
```
2. Each run: one job, then stop; nothing due: the whole reply is `NOTHING NEW`.
   *Check:* the job is in a GO of `employee.md`; a `paused` job never moves on.
3. A better way: edit that section, log `- <ngày>: <đổi gì> — <vì sao>` under `## Thay đổi`, say it in the report; replace a rule, never stack.

## Output
```
<việc đã làm> — <kết quả>
Đã kiểm: việc trong GO
Cần bạn: <việc ngoài GO, nếu có>
```

## Quality checklist
- [ ] One job, in the template's order; nothing outside a GO.

## Guardrails
**Never:** put a permission into `shift.md`; create, copy or change a routine.
**Ask first:** a change that lets you do more than `employee.md` allows.

## Example
**Request:** (Monday 08:00 Heartbeat, no due job.)
**Response outline:** one brief for the week's first slot, one short note.
