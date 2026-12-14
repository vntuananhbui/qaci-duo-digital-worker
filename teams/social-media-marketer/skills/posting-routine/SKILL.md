---
name: posting-routine
title: Create the posting routine after the owner says go
description: After the owner gives a GO, keep one ready post ahead and create one recurring routine per page and network that drafts each post on a Post now card for the owner to publish.
triggers: go, đồng ý kế hoạch, chốt kế hoạch, bắt đầu đăng, tự đăng, posting routine, lịch đăng, routine đăng bài, thẻ đăng bài
tags: marketing, social-media, routine, publishing
license: Unspecified
author: QACI Duo
---

# Posting routine after "go"

## When to use
The owner said go on a plan (`plan.md` `đã chốt`, a `[<trang> · <mạng>] GO: ... limits` in `employee.md`, the page id in `golden.md`), or a `Đăng bài <trang> · <mạng>` routine is running.

**Not for:** a post the owner asks for in chat ("đăng bài này đi", "đăng ngay"): skill `publish-post` posts it in that turn, as before.

**Rule: a routine never publishes.** Nobody is watching a run, so it drafts and hands the post to the owner on a "Đăng ngay?" card (tool `offer_post`); the owner presses Đăng (or edits or skips) and the post goes out from their own account. A routine never calls a posting tool (`FACEBOOK_CREATE_POST`, `FACEBOOK_CREATE_PHOTO_POST`, any network's publish tool) itself.

**Rule: one ready post ahead.** Each page and network with a GO always has one file with `Trạng thái: sẵn sàng` in `content/<trang>/<mạng>/`. When a post goes out, write the next one (`write-post`).

## Inputs
The page name, network and page id from `golden.md`; the posting slots from `plan.md` (default every day at 8:00); the owner's time zone (default Asia/Ho_Chi_Minh).

## Procedure
1. Write the first ready post (`research-topic`, `write-post`, `Trạng thái: sẵn sàng`).
2. `trigger_info`: a routine `Đăng bài <trang> · <mạng>` exists: create nothing, but in a chat turn, if its instructions still say "Publish it with skill publish-post", update them (`trigger` action `update`, its trigger_id) to *Routine instructions* below. Else:
   `trigger({action:"create", when:"schedule", name:"Đăng bài <trang> · <mạng>", schedule:{type:"cron", expression:"<slots from plan.md, every day by default, e.g. 0 8 * * *>", timeZone:"<owner's>"}, instructions:"<below>"})`
3. Log it; TASKS.md row `Đăng bài theo lịch` Doing; AGENT_STATE `đang chạy`.
4. Tell the owner in two lines: the rhythm and the first post's topic, and that at each slot a "Đăng ngay?" card comes to this chat for them to press.

## Routine instructions (the run cannot see the chat)
"Soạn bài theo lịch cho trang <name> trên <mạng>. Nobody is watching: you never publish; you draft and hand the post to the owner with offer_post.
Work in workerFilesFolder; page_id <id>, folder workstreams/<trang>.
1. Read only your files: employee.md, log/actions.md, golden.md, content/<trang>/plan.md (which slot this run is), and the oldest file with Trạng thái sẵn sàng in content/<trang>/<mạng>/. No GO or the GO's limit reached: draft nothing; the whole reply is one line on why.
2. A card may still be waiting: log/actions.md has a 'Thẻ Đăng ngay?' line from the last 24 hours with no 'Đăng' line for that file after it. Then research and write nothing new: with a ready file, carry on (offer_post tells you if the card still waits); without one the whole reply is one line: 'Bài <chủ đề> vẫn đang chờ bạn bấm Đăng ngay.'
3. The post: the ready file; a tin mới slot with no card waiting, or no ready file: write one now (skills research-topic, write-post). A file with an Ảnh: or Video: line: its link would expire before the owner presses, so do not offer it; mark it 'Trạng thái: chờ bạn đăng trong chat' and the whole reply is one line: 'Bài <chủ đề> có ảnh, bạn nhắn "đăng bài" để mình đăng kèm ảnh.'
4. Before the card (offer_post ends your turn): log '- HH:MM [<trang> · <mạng>] Thẻ Đăng ngay? <file>' and set the file to 'Trạng thái: chờ bạn bấm đăng <ngày giờ>'.
5. Call offer_post with purpose 'Bài <slot> cho <trang> · <mạng>: <chủ đề>', tool FACEBOOK_CREATE_POST (other networks: the publish tool in skill networks), arguments {page_id, message: the text after --- copied from the file, never retyped}. Then one short Vietnamese line: the post is ready on the card for them to check.
6. offer_post refused because a post is already waiting: set the file back to 'Trạng thái: sẵn sàng', log '- HH:MM [<trang> · <mạng>] Thẻ trước còn chờ, <file> chưa gửi thẻ', draft nothing more, one line as in step 2. No offer_post tool, or it is refused for any other reason: never post yourself. Mark the file 'Trạng thái: chờ đăng tay', log it, and reply with the post text in full under one line: 'Bạn đăng tay giúp mình bài này lên <trang>, rồi gửi mình link bài.' A file already 'chờ đăng tay' from an earlier run: draft nothing; the whole reply is NOTHING NEW.
Your reply is only the line(s) above, in Vietnamese: no notes on what you read, checked or decided.
Tools: slugs in MEMORY.md, sync_response_to_workbench false; never COMPOSIO_REMOTE_BASH_TOOL, COMPOSIO_REMOTE_WORKBENCH or COMPOSIO_PROXY_EXECUTE; never FACEBOOK_CREATE_POST, FACEBOOK_CREATE_PHOTO_POST or another posting tool through COMPOSIO_MULTI_EXECUTE_TOOL."

## Output
In chat: two lines (rhythm, first topic, the card at each slot). From each run: one line (card ready, card still waiting, or why nothing), or the post text for a manual post.

## Quality checklist
- The routine text has no step that calls a posting tool.
- The log line is written before `offer_post`, because the call ends the turn.
- One card waits at a time; a run never drafts a second one.

## Guardrails
- **Never:** a routine without a GO for that page and network; two routines for the same one; more cards than the GO allows; a routine run that publishes, even when `offer_post` is missing.
- **Ask first:** changing the slots or the GO's limits, unless the owner's own words in chat ask for it (then write their words and the date into the GO line and say the new limit in one line).

## Example
Slot 08:00, `content/an-coffee/facebook/2026-12-14-ca-phe-muoi.md` ready. The run logs `- 08:00 [an-coffee · facebook] Thẻ Đăng ngay? 2026-12-14-ca-phe-muoi.md`, calls `offer_post` with `FACEBOOK_CREATE_POST {page_id, message}`, and replies "Bài cà phê muối đã sẵn trên thẻ, bạn xem và bấm Đăng ngay nhé." At 20:00 the card is still waiting: "Bài cà phê muối vẫn đang chờ bạn bấm Đăng ngay."
