---
name: posting-routine
title: Create the posting routine after the owner says go
description: After the owner agrees the plan and gives a GO, queue the first post and create one recurring routine per page and network that publishes on the plan's rhythm, instead of asking the owner to approve a batch of drafts.
triggers: go, đồng ý kế hoạch, chốt kế hoạch, bắt đầu đăng, tự đăng, posting routine, lịch đăng, routine đăng bài
tags: marketing, social-media, routine, publishing
license: Unspecified
author: QACI Duo
---

# Create the posting routine after "go"

Needs: plan.md `đã chốt`, `[<trang> · <mạng>] GO: ... limits` in `owner_rulings.md`, the page id in golden.md.

**Why publish first:** 'Luôn cho phép' still asks when the same run read something before the send (any Composio read, Exa, the page's posts), when the post has a link to a site the owner did not list, or copies outside text. So a run publishes a post prepared earlier BEFORE any Composio call, puts no link in the post, and researches the next post only after.

## Steps
1. Queue the next post (also after every publish, so the queue is never empty): research and write it now (`research-topic`, `write-post`) into `content/<trang>/<mạng>/queue/<yyyymmdd>-<slug>.md`, `Trạng thái: sẵn sàng`. Text in your own words; the post ends `Nguồn: <name>, <date>` without URL; the URL stays in the file.
2. `trigger_info`: a routine `Đăng bài <trang> · <mạng>` exists: create nothing. Else:
   `trigger({action:"create", when:"schedule", name:"Đăng bài <trang> · <mạng>", schedule:{type:"cron", expression:"<slots from plan.md, e.g. 0 20 * * *>", timeZone:"<owner's, default Asia/Ho_Chi_Minh>"}, instructions:"<below>"})`
3. Log it, TASKS.md row `Đăng bài theo lịch` Doing, AGENT_STATE `đang chạy`.
4. Tell the owner two lines: the rhythm, and "Lần đầu thẻ duyệt sẽ hiện trong chat, bạn bấm 'Luôn cho phép' là các lần sau mình tự đăng."

## Routine instructions (the run cannot see the chat)
"Đăng bài theo lịch cho trang <name> trên <mạng>.
Work in workerFilesFolder; page_id <id>, folder pages/<trang>. Order matters:
1. Read only files: owner_rulings.md (no `[<trang> · <mạng>] GO`, or today's count in log/actions.md at its limit: publish nothing, reply one line why), golden.md, the oldest file in content/<trang>/<mạng>/queue/ with Trạng thái sẵn sàng (none: skip to 3). Duplicate check from log/actions.md only.
2. Publish it unchanged as your FIRST Composio call (skill publish-post, slug from MEMORY.md, sync_response_to_workbench false). Log at once '- HH:MM [<trang> · <mạng>] Đăng <tên> — <post id>', set the file đã đăng. Held for approval: do not retry.
3. Then prepare the next post for the next slot (skills research-topic, write-post) into queue/, same rules: own words, no URL in the post text.
Never COMPOSIO_REMOTE_BASH_TOOL, COMPOSIO_REMOTE_WORKBENCH, COMPOSIO_PROXY_EXECUTE. Reply in short plain Vietnamese: what was posted with its link and source link, or why not (held: ask the owner to press 'Luôn cho phép'), and the next post's topic. Never DONE."

## Never
A routine without a GO for that page and network; two for the same one; more posts than the GO allows.
