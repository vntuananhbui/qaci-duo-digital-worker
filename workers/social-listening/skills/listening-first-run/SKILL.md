---
name: listening-first-run
title: Create the single background routine for the first report
description: Create exactly one run-once routine that does the first listening report in the background, with complete instructions because the run cannot see the chat.
triggers: start the background work, create the routine, run in the background, chạy nền, báo cáo đầu tiên ở nền, lịch chạy báo cáo đầu tiên
tags: listening, onboarding, routine
license: Unspecified
author: QACI Duo
---

# Create the single background routine for the first listening report

## When to use

- Task 3 (`Báo cáo Social Listening đầu tiên`) is set to `Doing`, or the owner asks to start the background work.
- **Not for:** doing the reading directly in chat — use `listen-external` and `listen-internal`.

## Inputs

| Input | Required | Default |
|---|---|---|
| `trigger_info` (existing routines and current time) | yes | |
| Owner's time zone | no | `Asia/Ho_Chi_Minh` |

## Procedure

1. Call `trigger_info`. If a routine named `Báo cáo Social Listening đầu tiên` (or older `T3 lang-nghe`) already exists in any state, do not create another.
2. Create exactly one run-once routine:

   `trigger({action:"create", when:"schedule", name:"Báo cáo Social Listening đầu tiên", schedule:{type:"once", at:"<next whole minute >= 30s from trigger_info time, RFC3339 with offset, e.g. 2026-12-07T21:05:00+07:00>"}, instructions:"<below>"})`

   Instructions (the routine cannot see this chat):
   > "Báo cáo Social Listening đầu tiên cho <org>. Work in workerFilesFolder. Read mission.md and TASKS.md, verify `node listening/cr.mjs version` is `cr v10` (missing/old: restore from skill `listening-helper`). Follow `listen-external` for mentions of <org> and key themes, and `listen-internal` on pending inbox files. Skip the weekly sweep and dashboard refresh (the shift handles those). For deadlines, use the live Exa fetch in MEMORY.md and copy `deadline_quote` for `verified: true`. Record insights with `add-insight`, then render `dashboard/listening/dashboard_<yyyymmdd>.html` using skill `listening-html-report` (`cr.mjs render-report`). Listening only: no send, registration, contact or post. Set task 3 to Done with the report path, run `node listening/cr.mjs mark first_report_sent`, log '- HH:MM [tất cả] Kết quả đầu tiên đã gửi' in `log/actions.md`, write the handover (`employee-workspace`), and reply using skill `listening-first-report` (attach the `.html` with `attach_file`). Never reply DONE or an error code; on failure write one plain line explaining what went wrong and what the owner can do."

3. Log it in `log/actions.md`. Keep finished `once` routines in the list; do not delete them.

*Next:* `listening-first-report`.

## Output

```text
Đã đặt lịch chạy báo cáo đầu tiên lúc <HH:MM> ngày <dd/mm>; mình sẽ gửi bạn kết quả ngay khi chạy xong.
```

## Quality checklist

- [ ] `trigger_info` checked first; no duplicate `Báo cáo Social Listening đầu tiên` / `T3 lang-nghe`.
- [ ] Exactly one `once` routine, `>= 30s` ahead, with the owner's timezone offset.
- [ ] Logged in `log/actions.md`; reply is one plain line.

## Guardrails

**Never:** Create a second routine; copy, modify or delete existing routines; send, register, contact anyone or post from the routine; use remote-workbench tools listed in `MEMORY.md`; reply `DONE` or an error code.

**Ask first:** nothing in this skill; anything outside listening goes under "Cần bạn" in the routine's reply.

## Example

**Request:** "Đúng rồi, bắt đầu chạy nền báo cáo đầu tiên đi."

**Response outline:**
- "Đã đặt lịch chạy báo cáo đầu tiên lúc <HH:MM> ngày <dd/mm>; mình sẽ gửi bạn kết quả ngay khi chạy xong."
