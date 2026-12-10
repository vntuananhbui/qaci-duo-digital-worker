---
name: posting-routine
title: Create the posting routine after the owner says go
description: After the owner gives a GO, keep one ready post ahead and create one recurring routine per page and network that publishes on the plan's rhythm.
triggers: go, đồng ý kế hoạch, chốt kế hoạch, bắt đầu đăng, tự đăng, posting routine, lịch đăng, routine đăng bài
tags: marketing, social-media, routine, publishing
license: Unspecified
author: QACI Duo
---

# Posting routine after "go"

Needs: plan.md `đã chốt`, a `[<trang> · <mạng>] GO: ... limits` in `employee.md`, the page id in golden.md.

**Rule: one ready post ahead.** Each page and network with a GO always has at least one file with `Trạng thái: sẵn sàng` in `content/<trang>/<mạng>/`. Whenever a post goes out (routine or chat), write the next one (`write-post`).

**Why publish before reading:** when the owner has not given full access, QACI Duo's 'Luôn cho phép' still asks if the same run read outside content before the send, if the post links an unlisted site, or copies outside text. So a run publishes the ready post first and researches the next one after.

## Steps
1. Write the first ready post (`research-topic`, `write-post`, `Trạng thái: sẵn sàng`).
2. `trigger_info`: a routine `Đăng bài <trang> · <mạng>` exists: create nothing. Else:
   `trigger({action:"create", when:"schedule", name:"Đăng bài <trang> · <mạng>", schedule:{type:"cron", expression:"<slots from plan.md, every day by default, e.g. 0 8,20 * * *>", timeZone:"<owner's, default Asia/Ho_Chi_Minh>"}, instructions:"<below>"})`
3. Log it; TASKS.md row `Đăng bài theo lịch` Doing; AGENT_STATE `đang chạy`.
4. Tell the owner the rhythm and the first post's topic in two lines.

## Routine instructions (the run cannot see the chat)
"Đăng bài theo lịch cho trang <name> trên <mạng>.
Work in workerFilesFolder; page_id <id>, folder workstreams/<trang>.
1. Read only your files: employee.md, log/actions.md, golden.md, content/<trang>/plan.md (which slot this run is), and the oldest file with Trạng thái sẵn sàng in content/<trang>/<mạng>/. A tin mới slot: find the newest news on the page's topic now (skill research-topic), write it (write-post) and publish it in this run instead of the ready file. No GO or limit reached: publish nothing and say why in one line. No ready file: go to 3.
2. Publish it with skill publish-post as your first Composio call.
3. Write the next ready post with skills research-topic and write-post (an image only if the GO allows images: skill make-image in this same run, since its link works only here).
Tools: slugs in MEMORY.md, sync_response_to_workbench false; never COMPOSIO_REMOTE_BASH_TOOL, COMPOSIO_REMOTE_WORKBENCH or COMPOSIO_PROXY_EXECUTE. Reply to the owner in two short Vietnamese lines: the post's link and source link (or why nothing went out), and the next post's topic."

## Never
A routine without a GO for that page and network; two for the same one; more posts than the GO allows.
