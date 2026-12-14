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

First call `trigger_info`: if a routine named `Báo cáo Social Listening đầu tiên`, or the older `T3 lang-nghe`, exists in any state, do not create another. Then create exactly one:

`trigger({action:"create", when:"schedule", name:"Báo cáo Social Listening đầu tiên", schedule:{type:"once", at:"<the next whole minute at least 30 seconds from now (take the time from trigger_info), RFC3339 with offset, e.g. 2026-12-07T21:05:00+07:00; use the owner's time zone, default Asia/Ho_Chi_Minh>"}, instructions:"<below>"})`

The run cannot see this chat, so the instructions carry everything: "Báo cáo Social Listening đầu tiên cho <org>.\nWork in workerFilesFolder. Task 3 'Báo cáo Social Listening đầu tiên' in TASKS.md. Read mission.md and TASKS.md, run node listening/cr.mjs version (it must say cr v5; missing or another version: open the listening-helper skill and save its block again), then follow skill listen-external for mentions of <org>, the themes people discuss, and events, awards and calls for papers in the next 6 months, and skill listen-internal on every pending inbox file (node listening/cr.mjs inbox-pending). Confirm each deadline on the organizer's own page as listen-external step 4 says (fresh fetch, statuses checked) and copy the sentence into deadline_quote; otherwise store it with verified false. Record every insight with add-insight and every opportunity with upsert-opportunity, then write dashboard/listening/dashboard_<yyyymmdd>.html (self-contained, plain HTML and inline SVG, nothing rendered by JavaScript), data.json and README.md. ONLY listening: no send, no registration, no contact, no post. Exa is on the composio server: use the tool slugs in MEMORY.md directly with COMPOSIO_MULTI_EXECUTE_TOOL and sync_response_to_workbench false. NEVER use COMPOSIO_REMOTE_BASH_TOOL, COMPOSIO_REMOTE_WORKBENCH or COMPOSIO_PROXY_EXECUTE (they wait for an approval nobody gives): save raw results in .scratch/ and compute with local node. Then set that task to Done with the report path, log '- HH:MM [tất cả] Kết quả đầu tiên đã gửi' in log/actions.md so it is never sent twice, and write the handover with skill employee-workspace. Your reply is the first report (skill listening-first-report): one key finding with a real number and its date range, two points to watch, the report path attached with attach_file, and 2-3 options for what to follow daily. The owner is not technical: never reply DONE or an error code. On failure one plain line: what went wrong and what the owner can do (for example connect Exa in the card)."

Log it in `log/actions.md`. A finished `once` stays in the list; do not delete it.

*Next:* the reply is the first report; `listening-first-report` shapes it.

## Never
- Create more than one routine.
- Create a second routine when `Báo cáo Social Listening đầu tiên`, or the older `T3 lang-nghe`, already exists in any state.
- Copy or change another routine.
- Delete the finished `once` routine.
- Use `COMPOSIO_REMOTE_BASH_TOOL`, `COMPOSIO_REMOTE_WORKBENCH` or `COMPOSIO_PROXY_EXECUTE`.
- Send, register, contact anyone or post from the routine.
- Reply DONE or an error code to the owner.
