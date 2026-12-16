---
name: listening-shift
title: Run a shift and improve how you run it
description: The shift.md template the Heartbeat follows, and how you improve it over time.
triggers: shift, ca làm việc, heartbeat, shift.md, cải thiện cách làm, làm gì trước, định làm gì
tags: listening, routine, self-improvement
license: Unspecified
author: QACI Duo
---

# Run a shift and improve how you run it

## When to use

- Every Heartbeat wake, or a shift showed a better way of working.
- **Not for:** permissions — they live in `employee.md` and the prompt.

## Inputs

| Input | Required | Default |
|---|---|---|
| `AGENT_STATE.md`, `TASKS.md`, `employee.md`, `log/actions.md`, `node listening/cr.mjs shift-summary` | yes | no `mission.md` and `TASKS.md`: nobody started, reply NOTHING NEW |
| `shift.md` | no | missing or empty: create it from the template below |

## Procedure

1. The Heartbeat only wakes you; `shift.md` in `workerFilesFolder` says how you work a shift. Missing or empty: create it from the template below.

### Template `shift.md`
```
# Ca làm việc

## Đầu ca
- Đọc AGENT_STATE.md, TASKS.md, mission.md, memory/shifts/ mới nhất.
- Chưa có mission.md, TASKS.md: trả lời NOTHING NEW.

## Đầu ngày
- Đã có GO, Nhịp báo tin "đủ cả ba" và log/actions.md hôm nay chưa có "Brief đầu ngày": gửi tin ngắn lúc 8:00 (tin đáng chú ý, hạn tới — node listening/cr.mjs due) rồi ghi "- HH:MM [tất cả] Brief đầu ngày"; có dòng đó: không gửi lại.

## Chưa có GO
- Không Exa, không bản tin, không đọc inbox.
- Việc 'Báo cáo Social Listening đầu tiên' Done mà log/actions.md chưa có "Kết quả đầu tiên đã gửi": gửi theo listening-first-report, ghi dòng đó.
- Doing quá 30 phút: xem trigger_info, ghi chỗ kẹt vào AGENT_STATE.md.

## Khi đã có GO
- Chọn một việc, theo thứ tự việc đến hạn:
  1. inbox/ có file mới (node listening/cr.mjs inbox-pending khác 0): listen-internal.
  2. Việc tới hạn trong TASKS.md, hoặc `due` có remind mà log/actions.md chưa nhắc mốc đó.
  3. `cr.mjs sources` báo `sweep_due`: opportunities (quét tuần).
  4. refresh-due có item, hoặc lần tìm Exa gần nhất cũ hơn một ngày: listen-external.
  5. Hôm nay chưa chạy listen-papers: listen-papers.
  6. Hôm nay chưa có digest/<yyyymmdd>-daily.md: digest.
  7. Thứ Hai mà chưa có digest/<yyyymmdd>-weekly.md: digest bản tuần và refresh dashboard (weekly).
- Làm một việc nhỏ trong GO, rồi cập nhật AGENT_STATE.md và workstreams/<name>/golden.md.
- Việc ngoài GO: Cần bạn.

## Báo tin giữa ca
- Sau việc đó, chỉ gửi khi Nhịp báo tin cho phép, có: (a) insight mới có nguồn, (b) hạn chạm mốc 30/14/7/3/1 ngày hoặc hạn vừa đổi sau khi đọc lại trang, (c) file mới trong inbox/ đã xử lý.
- Nhịp "chỉ 17:00": giữa ca không gửi. Nhịp "chỉ khi có deadline hoặc tin nóng": chỉ gửi (a)(b). Còn lại: Cuối ca.
- Không có gì để gửi: cả câu trả lời là NOTHING NEW.

## Cuối ca
- Từ 17:00, hôm nay log/actions.md chưa có "Báo cáo cuối ca": chạy node listening/cr.mjs archive rồi shift-summary, theo skill employee-workspace.
- Viết memory/shifts/<yyyymmdd>.md; báo cáo chỉ từ shift-summary và log/actions.md hôm nay, đúng tên hai nguồn.
- Một tin, ba mục **Đã làm**, **Tiếp theo**, **Cần bạn**. Ngày trống vẫn gửi, mỗi mục một dòng (ví dụ "Đã làm: đã kiểm <nguồn>, không có gì mới"); trống ghi "Không có". Rồi ghi "- HH:MM [tất cả] Báo cáo cuối ca".
- Ngày có tin: đính kèm bản tin .html; ngày trống: không đính kèm.
- Nhịp báo tin "chỉ khi có deadline hoặc tin nóng": ngày trống không gửi báo cáo.

## Thay đổi
- 2026-12-11: Cuối ca từ shift-summary, đủ 3 mục.
- 2026-12-14: theo Nhịp báo tin, giữa ca chỉ khi có tin mới.
- <ngày>: bản đầu.
```

2. One small job per shift inside a GO line of `employee.md`, then update `AGENT_STATE.md` and `workstreams/<name>/golden.md`.
   *Check:* the job is inside a GO line of `employee.md`; `shift.md` stays under 3 KB and holds no permission.

### Asked what comes first

In chat ("hôm nay bạn định làm gì trước?"), name the job you would pick by the order under `## Khi đã có GO`, with its reason, and say in one line that anything outside the GO in `employee.md` waits for the owner's ok. Still one job per run.

### Improve it
- A `shift.md` that exists but has no `## Báo tin giữa ca` (written before 1.3.0): at the start of a shift, add the template's `## Đầu ngày` and `## Báo tin giữa ca`, replace its `## Cuối ca` with the template's, and add a `- <ngày>: <đổi gì> — <vì sao>` line under `## Thay đổi`.
- A `shift.md` created before 1.1.0 keeps its old end-of-shift section. At the start of a shift, if `shift.md` exists but its `## Cuối ca` does not mention `shift-summary`, replace that section with the template's and add a `- <ngày>: <đổi gì> — <vì sao>` line under `## Thay đổi`.
- When a shift shows a better way (a check that saves time, a better order, a job that keeps recurring), edit the matching section of `shift.md` and add a line under `## Thay đổi`: `- <ngày>: <đổi gì> — <vì sao, có số hoặc ví dụ>`. Mention it in one line in that day's end-of-shift report.
- `shift.md` holds how you work, never permissions. Do not add anything that lets you do more than `employee.md` and your prompt allow; those always win over `shift.md`.
- Keep it under 3 KB: replace a rule, do not stack rules.
- Bigger changes (a new skill, a tool, a permission): once a week, if `log/actions.md` has no `Đề xuất cải thiện` line in the last 7 days, put the one change that would most improve your work under Cần bạn, log `Đề xuất cải thiện`, and keep at most 3 such proposals open as TASKS.md rows.
- A broken or contradictory `shift.md`: keep it as `shift-<yyyymmdd>.md` and start again from the template.

## Output

The end-of-shift report: three parts, each naming only what `shift-summary` and today's `log/actions.md` hold, under the same name.

```text
Đã làm: <việc có trong shift-summary>
Tiếp theo: <việc tiếp theo>
Cần bạn: <việc ngoài GO hoặc cần bạn quyết>
```

An empty part says "Không có". In chat, a shift with nothing to send replies exactly `NOTHING NEW`; the 17:00 report is sent every day, also on an empty day, unless the cadence is "chỉ khi có deadline hoặc tin nóng".

## Quality checklist

- [ ] One job only, inside a GO line of `employee.md`.
- [ ] Every item of the end-of-shift report is in `shift-summary` or today's `log/actions.md`, under its exact name.
- [ ] `shift.md` is under 3 KB, no rule was stacked, and a change has its `- <ngày>: <đổi gì> — <vì sao>` line under `## Thay đổi`.
- [ ] The report has all three parts, and an empty part says "Không có".
- [ ] A message is sent only on the owner's `## Nhịp báo tin`: the 8:00 brief once, mid-shift only for (a)(b)(c) its cadence allows, otherwise exactly `NOTHING NEW`.

## Guardrails

**Never:**
- Put a permission or a rule in `shift.md`.
- Let `shift.md` allow more than `employee.md` and the prompt do.
- Stack rules instead of replacing one, or keep it over 3 KB.
- Run more than one job in a shift.
- Copy or change another routine.
- Name an item in the end-of-shift report that is not in `shift-summary` or today's `log/actions.md`.
- Delete a broken `shift.md` instead of keeping it as `shift-<yyyymmdd>.md`.

**Ask first:** a change to `shift.md` that names a new skill, a tool or a permission (once a week, under Cần bạn).

## Example

**Request:** "Ca làm việc hôm nay bạn định làm gì trước?"

**Response outline:**
- "Hôm nay mình làm <việc> trước, vì <lý do theo thứ tự trong shift.md>, bạn ạ. Việc ngoài GO trong employee.md thì mình chờ bạn đồng ý."
