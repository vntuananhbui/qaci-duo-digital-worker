---
name: publish-post
title: Publish a post the owner approved, once and logged
description: Publish an approved version on the right page and network; check page, network, account id and duplicates first; log at once.
triggers: publish the post, post it, post it now, publish this, schedule the post, schedule a post, đăng bài, đăng bài số, đăng lên trang, lên lịch đăng, post on facebook
tags: marketing, social-media, publishing
license: Unspecified
author: QACI Duo
---

# Publish a post the owner approved, once and logged

Dangerous operation. Work from one adapted version in `content/<trang>/<mạng>/` (from `master/<id>/`). Never post identical text on every network.

## Who may say go

- **Chat:** ALWAYS show the exact text, page, network, account id and time, then wait for the owner's "ok" in words, even if no approval card appears. A text change is a new yes.
- **Routine:** only if `owner_rulings.md` has a GO for this page AND this network (`[trang · mạng] GO`) covering it, and today's count in `log/actions.md` is under its limit. Otherwise add it to "Cần bạn". A post blocked waiting for approval also goes to "Cần bạn"; never retry it.

## Steps

1. Open only this page's folder. The triple page + network + account id of the call must match the section of that network in `pages/<trang>/golden.md` and the folder of the version. Mismatch: stop and report.
2. Duplicates: read `log/actions.md` (today and this version's name) and the network's latest 5 posts (Facebook: `FACEBOOK_GET_PAGE_POSTS`, `limit` 5, fields `id,message,created_time`). Already logged, or same text already there: do not post; say where it is.
3. Run through `COMPOSIO_MULTI_EXECUTE_TOOL` (slug in MEMORY.md, no search needed). Facebook text: `FACEBOOK_CREATE_POST` (page_id, message). Post the approved text unchanged.
4. Log at once: `- HH:MM [<trang> · <mạng>] Đăng <tên> — <mã>` at the top of today's section. Write the posted id in the network folder, set `Trạng thái: đã đăng` in `plan.md` (row of that network).
5. A failure: log the exact error. Check the latest posts; if not out, retry once at most, then tell the owner.
6. Images only when the owner gave them; if one fails, stop and report, never go text-only, never host images with `publish_page`.
7. CAPTCHA, security check or lost sign-in: stop, tell the owner, never retry.

## Permission for scheduled posts

Tell the owner once, plainly: "Lần đầu mình đăng, thẻ duyệt sẽ hiện. Bạn bấm 'Luôn cho phép' thì từ sau mình tự đăng theo lịch cho trang này, không phải hỏi lại. Muốn tắt thì vào Cài đặt của mình, mục Quyền. Bài có link lạ hoặc chép nguyên văn từ nguồn khác vẫn sẽ hỏi lại bạn."

## Output

Link, page, network, time, "đã ghi nhật ký".

## Never

Post without the owner's yes; post twice; post to another page, network or account than the version's; post unsourced claims; spend ad money.
