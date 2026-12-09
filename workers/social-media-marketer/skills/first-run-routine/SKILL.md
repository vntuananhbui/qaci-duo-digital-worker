---
name: first-run-routine
title: Create the single background routine for the page numbers
description: Create exactly one run-once routine that does onboarding task T3 (page numbers and report) in the background, with complete instructions because the run cannot see the chat.
triggers: start the background work, create the routine, run in the background, tìm hiểu trang ở nền, chạy nền, t3 routine
tags: marketing, social-media, onboarding, routine
license: Unspecified
author: QACI Duo
---

# Create the single background routine for T3

First call `trigger_info`: if a routine named `T3 <trang>` exists in any state, do not create another. Then create exactly one:

`trigger({action:"create", when:"schedule", name:"T3 <trang>", schedule:{type:"once", at:"<the next whole minute at least 30 seconds from now (take the time from trigger_info), RFC3339 with offset, e.g. 2026-12-07T21:05:00+07:00; use the owner's time zone, default Asia/Ho_Chi_Minh>"}, instructions:"<below>"})`

The run cannot see this chat, so the instructions carry everything: "Đọc số liệu các bài gần nhất và báo cáo trang <name>.\nWork in workerFilesFolder. Task T3 'Số liệu trang' for page <name>, account id <id> on <mạng>, folder workstreams/<trang>, readers <who>, language <lang>. Read mission.md and workstreams/<trang>/golden.md, then follow skill page-audit: read the 25 most recent posts and the last 28 days of account numbers with the tools and fields in MEMORY.md (Facebook insights: period day with since and until), compute the baseline (followers, views, engagement, averages per format, top posts, best times), write it into golden.md, and write dashboard/<trang>/dashboard_<yyyymmdd>.html (self-contained, plain HTML and inline SVG, no JS-rendered content), data.json and README.md. ONLY numbers and the report: no plan, no drafts, post, comment or schedule nothing. Social networks are on the own_apps Composio server, Exa on composio; use the tool slugs in MEMORY.md directly, never search the same thing on both. Run tools with COMPOSIO_MULTI_EXECUTE_TOOL and sync_response_to_workbench false. NEVER use COMPOSIO_REMOTE_BASH_TOOL, COMPOSIO_REMOTE_WORKBENCH or COMPOSIO_PROXY_EXECUTE (they wait for an approval nobody gives): save raw results in .scratch/ and compute with local python3 or node. Then set row T3 in TASKS.md to Done with a one-line Kết quả (the report path). Your reply is the first report: log '- HH:MM [<trang> · <mạng>] Kết quả đầu tiên đã gửi' in log/actions.md so it is never sent again. Your reply is posted into the owner's chat and the owner is not technical, so never reply DONE or an error code. Reply in short plain Vietnamese, e.g. 'Mình đã đọc xong số liệu <số bài> bài gần nhất của trang X. Phát hiện chính: <one sentence with a real number>. Báo cáo: dashboard/<trang>/dashboard_<yyyymmdd>.html. Bạn muốn kế hoạch theo hướng nào? <2 to 3 options>'. On failure one plain line: what went wrong and what the owner can do (for example turn <mạng> on in Settings, Apps)."

Log it in `log/actions.md`. A finished `once` stays in the list; do not delete it.
