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

- The first-report task is set to Doing, or the owner says to start the background work.
- **Not for:** doing the reading in this chat — use `listen-external` and `listen-internal`.

## Inputs

| Input | Required | Default |
|---|---|---|
| `trigger_info` (existing routines, the current time) | yes | |
| The owner's time zone | no | `Asia/Ho_Chi_Minh` |

## Procedure

1. First call `trigger_info`: if a routine named `Báo cáo Social Listening đầu tiên`, or the older `T3 lang-nghe`, exists in any state, do not create another. Then create exactly one:

`trigger({action:"create", when:"schedule", name:"Báo cáo Social Listening đầu tiên", schedule:{type:"once", at:"<the next whole minute at least 30 seconds from now (take the time from trigger_info), RFC3339 with offset, e.g. 2026-12-07T21:05:00+07:00; use the owner's time zone, default Asia/Ho_Chi_Minh>"}, instructions:"<below>"})`

2. The run cannot see this chat, so the instructions carry everything: "Báo cáo Social Listening đầu tiên cho <org>.\nWork in workerFilesFolder. Task 3 'Báo cáo Social Listening đầu tiên' in TASKS.md. Read mission.md and TASKS.md, run node listening/cr.mjs version (it must say cr v9; missing or another version: open the listening-helper skill and save its block again), then follow skill listen-external for mentions of <org> and the themes people discuss, and skill listen-internal on every pending inbox file (node listening/cr.mjs inbox-pending). The opportunities sweep and the dashboard refresh come with the next shift: do not run them now. Any deadline you do record: confirm it on the organizer's own page as listen-external step 4 says (fresh fetch, statuses checked) and copy the sentence into deadline_quote; otherwise store it with verified false. Record every insight with add-insight, then write the one first report HTML dashboard/listening/dashboard_<yyyymmdd>.html (self-contained, plain HTML and inline SVG, nothing rendered by JavaScript), data.json and README.md. ONLY listening: no send, no registration, no contact, no post. Exa is on the composio server: use the tool slugs in MEMORY.md directly with COMPOSIO_MULTI_EXECUTE_TOOL and sync_response_to_workbench false. NEVER use COMPOSIO_REMOTE_BASH_TOOL, COMPOSIO_REMOTE_WORKBENCH or COMPOSIO_PROXY_EXECUTE (they wait for an approval nobody gives): save raw results in .scratch/ and compute with local node. Then set that task to Done with the report path, log '- HH:MM [tất cả] Kết quả đầu tiên đã gửi' in log/actions.md so it is never sent twice, and write the handover with skill employee-workspace. Your reply is the first report (skill listening-first-report), the main result first: one key finding with a real number and its date range, then two points to watch, the report path attached with attach_file, and 2-3 options for what to follow daily. The owner is not technical: never reply DONE or an error code. On failure one plain line: what went wrong and what the owner can do (for example connect Exa in the card)."

3. Log it in `log/actions.md`. A finished `once` stays in the list; do not delete it.

*Check:* `trigger_info` shows exactly one routine of that name; its `schedule.at` is at least 30 seconds ahead and carries the owner's offset; the instructions name every skill and file the run needs.

*Next:* the reply is the first report; `listening-first-report` shapes it.

## Output

One routine named `Báo cáo Social Listening đầu tiên` and one line in `log/actions.md`. The reply to the owner is one plain line:

```text
Đã đặt lịch chạy báo cáo đầu tiên lúc <HH:MM> ngày <dd/mm>; mình sẽ gửi bạn kết quả ngay khi chạy xong.
```

## Quality checklist

- [ ] `trigger_info` was called first and showed no routine named `Báo cáo Social Listening đầu tiên` or `T3 lang-nghe`.
- [ ] Exactly one routine was created, `schedule:{type:"once"}`, at least 30 seconds ahead, with the owner's offset.
- [ ] The instructions carry every skill, file and limit the run needs, and none of the remote-workbench tools.
- [ ] `log/actions.md` has its line, and no finished `once` was deleted.
- [ ] The reply to the owner is one plain line, never DONE or an error code.

## Guardrails

**Never:**
- Create more than one routine.
- Create a second routine when `Báo cáo Social Listening đầu tiên`, or the older `T3 lang-nghe`, already exists in any state.
- Copy or change another routine.
- Delete the finished `once` routine.
- Use `COMPOSIO_REMOTE_BASH_TOOL`, `COMPOSIO_REMOTE_WORKBENCH` or `COMPOSIO_PROXY_EXECUTE`.
- Send, register, contact anyone or post from the routine.
- Reply DONE or an error code to the owner.

**Ask first:** nothing in this skill; anything the routine cannot do inside listening goes under "Cần bạn" in its reply.

## Example

**Request:** "Đúng rồi, bắt đầu chạy nền báo cáo đầu tiên đi."

**Response outline:**
- "Đã đặt lịch chạy báo cáo đầu tiên lúc <HH:MM> ngày <dd/mm>, bạn ạ; mình sẽ gửi bạn kết quả ngay khi chạy xong."
