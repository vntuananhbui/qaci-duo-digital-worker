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

`trigger({action:"create", when:"schedule", name:"T3 <trang>", schedule:{type:"once", at:"<now + 2 minutes, RFC3339 with offset, e.g. 2026-12-07T21:05:00+07:00; use the owner's time zone, default Asia/Ho_Chi_Minh>"}, instructions:"<below>"})`

The run cannot see this chat, so the instructions carry everything: "Work in workerFilesFolder. Task T3 'Số liệu trang' for page <name>, page_id <id> (network facebook), folder pages/<trang>, readers <who>, language <lang>. Read mission.md and pages/<trang>/golden.md, then follow skill page-audit: read posts and insights, compute the baseline (followers, views, engagement, averages per format, top posts, best times), write it into golden.md, and write dashboard/<trang>/index.html, data.json, README.md and report.md. ONLY numbers and the report: no plan, no drafts, post, comment or schedule nothing. Facebook is on the own_apps Composio server, Exa on composio; never search the same thing on both. Run tools with COMPOSIO_MULTI_EXECUTE_TOOL and sync_response_to_workbench false. NEVER use COMPOSIO_REMOTE_BASH_TOOL, COMPOSIO_REMOTE_WORKBENCH or COMPOSIO_PROXY_EXECUTE (they wait for an approval nobody gives): save raw results in .scratch/ and compute with local python3 or node. Then set row T3 in TASKS.md to Done with a one-line Kết quả (the report path). Log the run in log/actions.md. Reply: DONE or the exact error."

Log it in `log/actions.md`. A finished `once` stays in the list; do not delete it.
