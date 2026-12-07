---
name: publish-post
title: Publish a post the owner approved, once and logged
description: Publish or schedule an approved draft on the right page, check page id and duplicates first, log at once, and stop and report if anything fails.
triggers: publish the post, post it, post it now, publish this, schedule the post, schedule a post, đăng bài, đăng bài số, đăng lên trang, lên lịch đăng, post on facebook
tags: marketing, social-media, facebook, publishing
license: Unspecified
author: QACI Duo
---

# Publish a post the owner approved, once and logged

Publishing is a dangerous operation. Work from one draft file in `content/<trang>/posts/`.

## Who may say go

- **Chat:** show the exact text, the page name and page_id, the time, then wait for the approval card or a clear yes. A change to the text is a new draft and a new yes.
- **Routine:** only if `owner_rulings.md` has a GO for this page that covers it, and today's count in `log/actions.md` is under its limit. Otherwise do not post; add it to "Cần bạn".

## Steps

1. Open only this page's folder. The `page_id` in the call must equal the one in `pages/<trang>/golden.md` and the page folder the draft sits in. Any mismatch: stop and report.
2. Duplicates: read `log/actions.md` (today and this draft's name) and the page's latest 5 posts (`FACEBOOK_GET_PAGE_POSTS`, `limit` 5, fields `id,message,created_time`). Same draft already logged, or the same text already on the page: do not post; say where it is.
3. Call `COMPOSIO_SEARCH_TOOLS` once per session; run through `COMPOSIO_MULTI_EXECUTE_TOOL`. Post text with `FACEBOOK_CREATE_POST`; scheduling uses the time field in that tool's schema. Post the approved text unchanged.
4. Log right after, before anything else: `- HH:MM [<trang>] Đăng <tên bản nháp> — <post id hoặc link>` at the top of today's section of `log/actions.md`. Set the draft to `Trạng thái: đã đăng` with the link; update `plan.md`.
5. A failure: log the exact error. Read the latest posts to see if it went out; if not, retry once at most. Then tell the owner.
6. An image post only when the owner gave the image. If the image fails, stop and report. Never turn it into a text-only post, and never use `publish_page` to host images.
7. A CAPTCHA, security check or lost sign-in: stop for that page, tell the owner, never retry.

## Output

The link, the page, the time, and "đã ghi nhật ký".

## Never

Post in chat without the owner's yes; post twice; post to a page other than the draft's; post an unsourced claim; spend ad money.
