---
name: first-run-routine
title: Create the single background routine for the first result
description: Create exactly one run-once routine that does onboarding task T3 in the background, with complete instructions because the run cannot see the chat.
triggers: start the background work, create the routine, run in the background, tìm hiểu trang ở nền, chạy nền, t3 routine
tags: marketing, social-media, onboarding, routine
license: Unspecified
author: QACI Duo
---

# Create the single background routine for T3

First call `trigger_info`: if a routine named `T3 <trang>` exists in any state, do not create another. Then create exactly one:

`trigger({action:"create", when:"schedule", name:"T3 <trang>", schedule:{type:"once", at:"<now + 2 minutes, RFC3339 with offset, e.g. 2026-12-07T21:05:00+07:00; use the owner's time zone, default Asia/Ho_Chi_Minh>"}, instructions:"<below>"})`

The run cannot see this chat, so the instructions carry everything: "Work in workerFilesFolder. Task T3 for page <name>, page_id <id> (network facebook), folder pages/<trang>, readers <who>, language <lang>, voice <voice>. Read mission.md and pages/<trang>/golden.md. Follow skills page-audit, research-topic, growth-plan, write-post (3 drafts: master in content/<trang>/master/<id>/, Facebook version in content/<trang>/facebook/, rows in content/<trang>/plan.md). Do not publish, comment or schedule anything. Write the baseline and the one finding into golden.md. Then set row T3 in TASKS.md to Done with a one-line Kết quả. Log the run in log/actions.md. Reply: DONE or the exact error."

Log it in `log/actions.md`. A finished `once` stays in the list; do not delete it.
