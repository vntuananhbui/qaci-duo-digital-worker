---
name: listening-first-report
title: Tell the owner what the field says, then ask what to follow
description: After the first listening report run is done, report one finding with a real number and its date range, two points to watch and where the report is, then ask what to follow daily.
triggers: first result, first findings, kết quả đầu tiên, what did you find, hôm nay nghe được gì
tags: listening, onboarding, report
license: Unspecified
author: QACI Duo
---

# Tell the owner what the field says

## When to use

- The first listening report run has finished, or the owner asks what that first run found.
- **Not for:** routine daily news — use `digest`.

## Inputs

| Input | Required | Default |
|---|---|---|
| `TASKS.md`, `mission.md`, `workstreams/*/golden.md`, `dashboard/listening/data.json` | yes | no dashboard yet: reply that it is still running |
| `cr.mjs state` (`first_report_sent`, `asked_go`) | yes | not set: first delivery |

## Procedure

1. Read the inputs and any `due` output. Keep the reply short, plain, and scannable in the owner's language. Every number must carry its date range and come from a source this run read. For deadlines, count only `can_submit: true` (`open_to_submit`) and label `attend_only` items `"<name>, chỉ còn tham dự"` (see `MEMORY.md`).
2. Render `dashboard/listening/dashboard_<yyyymmdd>.html` with `listening-html-report` (`cr.mjs render-report`) if not already rendered, and attach it with `attach_file`.
3. Format the reply as four points (no digest or deep research inside):

### Message

1. **Phát hiện quan trọng nhất:** one sentence with a real count and date range, noting it is a sample of readable sources, not the whole community.
2. **Hai điểm cần chú ý:** one line each with a count or verbatim quote (include anything unverified that could cost trust).
3. **Báo cáo:** attach `dashboard/listening/dashboard_<yyyymmdd>.html` (never `.md`).
4. **Hỏi bạn muốn theo dõi gì hằng ngày:** skip if a GO already exists in `employee.md` or `state.flags.asked_go` is set. Otherwise ask the same block as `listening-onboarding` step 5 (2–3 daily options, cadence with default **đủ cả ba**, and suggested `## Lab theo dõi` marked `(đoán)`). Wait for the owner's pick before recording the GO.

### Asked again later

If `state.flags.first_report_sent` is already set, repeat that same main finding (number, date range, date sent), the two points with links, and attach the `.html`. Add one line on what changed since (with its date range). Do not ask for GO again if it already exists.

*Next:* once the owner picks, record the GO (`listening-onboarding` step 5); `digest` handles ongoing reports.

## Output

```text
<Phát hiện chính: một câu, có số và khoảng ngày>
- <Điểm cần chú ý 1> · <nguồn>
- <Điểm cần chú ý 2> · <nguồn>
Báo cáo: (đính kèm)
<Khối hỏi theo dõi hằng ngày, nếu chưa có GO>
```

## Quality checklist

- [ ] Every number has a date range; sample disclaimer is included.
- [ ] Both points carry a count or quote; `.html` is attached via `attach_file`.
- [ ] GO block is included only when no GO / `Đã hỏi GO` exists yet.

## Guardrails

**Never:** Invent or round a number; give a number without its date range; claim community-wide sentiment beyond shown quotes; offer a bare path instead of attaching `.html`; record a GO before the owner picks.

**Ask first:** recording what to follow daily as a GO in `employee.md`.

## Example

**Request:** "Kết quả đầu tiên thế nào rồi?"

**Response outline:**
- "Trong <khoảng ngày> mình đọc được <số> bài và <số> nhóm nhắc tới mình (đây là mẫu đọc được, không phải toàn bộ cộng đồng). Hai điểm chú ý: <điểm 1 · nguồn>, <điểm 2 · nguồn>. Báo cáo đầy đủ mình đã đính kèm. Bạn muốn mình theo dõi gì hằng ngày: bản tin ngắn mỗi ngày, nhắc hạn sự kiện/giải thưởng, hay tổng hợp tuần? (Nhịp báo tin: đủ cả ba / chỉ 17:00 / chỉ khi có deadline hoặc tin nóng.)"
