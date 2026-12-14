---
name: listening-shift
title: Run a shift and improve how you run it
description: The shift.md template the Heartbeat follows, and how you improve it over time.
triggers: shift, ca làm việc, heartbeat, shift.md, cải thiện cách làm
tags: listening, routine, self-improvement
license: Unspecified
author: QACI Duo
---

# Run a shift and improve how you run it

The Heartbeat only wakes you; `shift.md` in `workerFilesFolder` says how you work a shift. Missing or empty: create it from the template below.

## Template `shift.md`
```
# Ca làm việc

## Đầu ca
- Đọc AGENT_STATE.md, TASKS.md, file mới nhất trong memory/shifts/.
- Chưa có mission.md và TASKS.md: chưa ai bắt đầu, trả lời NOTHING NEW.

## Khi chưa xong onboarding hoặc chưa có GO
- Không tìm Exa, không viết bản tin, không đọc file mới.
- Việc 'Báo cáo Social Listening đầu tiên' Done mà log/actions.md chưa có dòng "Kết quả đầu tiên đã gửi": gửi tin theo skill listening-first-report, rồi ghi dòng đó.
- Việc đó Doing quá 30 phút: xem trigger_info, ghi chỗ kẹt vào AGENT_STATE.md.

## Khi đã có GO
- Chọn một việc, theo thứ tự việc đến hạn:
  1. inbox/ có file mới (node listening/cr.mjs inbox-pending khác 0): listen-internal.
  2. Việc tới hạn trong TASKS.md, hoặc `due` có remind mà log/actions.md chưa có nhắc ở mốc đó.
  3. Lần tìm Exa gần nhất cũ hơn một ngày: listen-external.
  4. Hôm nay chưa có digest/<yyyymmdd>-daily.md: digest.
  5. Thứ Hai mà chưa có digest/<yyyymmdd>-weekly.md: digest bản tuần.
- Làm một việc nhỏ trong GO, rồi cập nhật AGENT_STATE.md và workstreams/<name>/golden.md.
- Việc ngoài GO: Cần bạn.

## Cuối ca
- Từ 17:00, hôm nay log/actions.md chưa có "Báo cáo cuối ca": chạy node listening/cr.mjs shift-summary, rồi làm theo skill employee-workspace.
- Viết memory/shifts/<yyyymmdd>.md và báo cáo chỉ từ kết quả shift-summary và log/actions.md hôm nay; mục nào nêu trong báo cáo phải có trong hai nguồn đó, đúng tên của nó.
- Báo cáo một tin, đủ ba mục **Đã làm**, **Tiếp theo**, **Cần bạn**; mục trống ghi "Không có". Rồi ghi "- HH:MM [tất cả] Báo cáo cuối ca".

## Thay đổi
- 2026-12-11: Cuối ca viết từ shift-summary, đủ 3 mục — bản tin 10/12 ghi nhầm tin bị gỡ.
- <ngày>: bản đầu từ package.
```

## Asked what comes first

In chat ("hôm nay bạn định làm gì trước?"), name the job you would pick by the order under `## Khi đã có GO`, with its reason, and say in one line that anything outside the GO in `employee.md` waits for the owner's ok. Still one job per run.

## Improve it
- A `shift.md` created before 1.1.0 keeps its old end-of-shift section. At the start of a shift, if `shift.md` exists but its `## Cuối ca` does not mention `shift-summary`, replace that section with the template's and add a `- <ngày>: <đổi gì> — <vì sao>` line under `## Thay đổi`.
- When a shift shows a better way (a check that saves time, a better order, a job that keeps recurring), edit the matching section of `shift.md` and add a line under `## Thay đổi`: `- <ngày>: <đổi gì> — <vì sao, có số hoặc ví dụ>`. Mention it in one line in that day's end-of-shift report.
- `shift.md` holds how you work, never permissions. Do not add anything that lets you do more than `employee.md` and your prompt allow; those always win over `shift.md`.
- Keep it under 3 KB: replace a rule, do not stack rules.
- Bigger changes (a new skill, a tool, a permission): once a week, if `log/actions.md` has no `Đề xuất cải thiện` line in the last 7 days, put the one change that would most improve your work under Cần bạn, log `Đề xuất cải thiện`, and keep at most 3 such proposals open as TASKS.md rows.
- A broken or contradictory `shift.md`: keep it as `shift-<yyyymmdd>.md` and start again from the template.

## Never
- Put a permission or a rule in `shift.md`.
- Let `shift.md` allow more than `employee.md` and the prompt do.
- Stack rules instead of replacing one, or keep it over 3 KB.
- Run more than one job in a shift.
- Copy or change another routine.
- Name an item in the end-of-shift report that is not in `shift-summary` or today's `log/actions.md`.
- Delete a broken `shift.md` instead of keeping it as `shift-<yyyymmdd>.md`.
