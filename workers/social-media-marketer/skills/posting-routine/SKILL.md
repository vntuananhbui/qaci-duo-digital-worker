---
name: posting-routine
title: Create the posting routine after the owner says go
description: After the owner agrees the plan and gives a GO, create one recurring routine per page and network that writes and publishes posts on the plan's rhythm, instead of asking the owner to approve a batch of drafts.
triggers: go, đồng ý kế hoạch, chốt kế hoạch, bắt đầu đăng, tự đăng, posting routine, lịch đăng, routine đăng bài
tags: marketing, social-media, routine, publishing
license: Unspecified
author: QACI Duo
---

# Create the posting routine after "go"

Needs: the agreed plan in `content/<trang>/plan.md` (`đã chốt`), the GO line in `owner_rulings.md` (`[<trang> · <mạng>] GO: ... limits`), and the page id in golden.md.

## Steps

1. **First post in chat.** Write the first post of the plan (skills `research-topic`, `write-post`), show its full text, and publish it here with `publish-post`: the approval card appears while the owner is watching. Tell them once: "Bạn bấm 'Luôn cho phép' thì các bài sau mình tự đăng theo lịch, không hỏi lại. Muốn dừng thì nói mình hoặc tắt routine."
2. **Check.** Call `trigger_info`. A routine named `Đăng bài <trang> · <mạng>` already exists in any state: change nothing, tell the owner it is already there.
3. **Create one routine per page and network** with a GO:
   `trigger({action:"create", when:"schedule", name:"Đăng bài <trang> · <mạng>", schedule:{type:"cron", expression:"<minute hour list from plan.md slots, e.g. 0 8,20 * * *>", timeZone:"<owner's, default Asia/Ho_Chi_Minh>"}, instructions:"<below>"})`
4. Log it in `log/actions.md`, add a TASKS.md row (`Đăng bài theo lịch`, Doing), set `AGENT_STATE.md` giai đoạn `đang chạy`.
5. Tell the owner in two lines: the rhythm (e.g. "1 bài chữ mỗi ngày lúc 20:00, 3 Reels mỗi tuần") and that each post's link comes to the chat after it is published.

## Instructions for the routine (the run cannot see the chat)

"Đăng bài theo lịch cho trang <name> trên <mạng>.
Work in workerFilesFolder. Page <name>, page_id <id>, folder pages/<trang>. Read owner_rulings.md: no `[<trang> · <mạng>] GO` line, or today's count in log/actions.md already at its limit: publish nothing, reply one plain line why. Otherwise read pages/<trang>/golden.md and content/<trang>/plan.md, pick the pillar and format due at this time, find one fresh sourced item (skill research-topic; a source is a link that opens), write the post (skill write-post) and publish it (skill publish-post), checking the page id against golden.md and log/actions.md for duplicates. Log at once '- HH:MM [<trang> · <mạng>] đăng bài — <post id>'. Tools: slugs in MEMORY.md directly, sync_response_to_workbench false, never COMPOSIO_REMOTE_BASH_TOOL, COMPOSIO_REMOTE_WORKBENCH or COMPOSIO_PROXY_EXECUTE. Publish blocked waiting for approval: do not retry; reply that the owner should press 'Luôn cho phép'. Reply in short plain Vietnamese: what was posted, the link, one line on the pillar. Never DONE or an error code."

## Never

Create a routine without a GO for that page and network; create a second one for the same page and network; post more than the GO limits.
