---
name: publish-post
title: Publish a post the owner approved, once and logged
description: In chat, publish one post file the owner asked for (or pressed Đăng on) on the right page and network, check page id and duplicates first, log at once; never in a routine.
triggers: post this now from my own account, publish the post, post it, post it now, publish this, schedule the post, schedule a post, đăng bài, đăng bài số, đăng lên trang, lên lịch đăng, post on facebook
tags: marketing, social-media, publishing
license: Unspecified
author: QACI Duo
---

# Publish a post, once and logged

Allowed by the owner's instruction in chat ("đăng bài này đi", "đăng ngay": post it in this turn), or by the owner pressing Đăng on a "Đăng ngay?" card. Work from one file in `content/<trang>/<mạng>/`.

**In a routine run, never publish:** open skill `posting-routine` and follow its *Routine instructions* (draft, then `offer_post`; no `offer_post`: the text for the owner to post by hand). This holds even when an older routine's text says to publish with this skill.

**The owner pressed Đăng on a card:** their message says "Post this now from my own account: call <TOOL> once with exactly these arguments" with a JSON block. Make that one call, with exactly those arguments (the owner may have edited the text: keep theirs), skip step 3's own text, then step 4 on the file marked `chờ bạn bấm đăng`, with the text as posted, and write the next ready post (`write-post`).

## Steps
1. The page, network and account id of the call match that network's section in `workstreams/<trang>/golden.md` and the file's folder. Mismatch: stop and report.
2. Duplicates: `log/actions.md` (today's count against the GO limit, and this file's name). Already posted: do not post; say where it is.
3. `COMPOSIO_MULTI_EXECUTE_TOOL` on `own_apps` with that network's tool (skill `networks`; Facebook text: `FACEBOOK_CREATE_POST`, page_id, message): the text after `---`, copied from the file, never retyped. A file with an `Ảnh:` line: `image_public_url` with its imageId first, then the network's image tool with that link (skill `make-image`).
   *Check:* right after, read the post back (Facebook: `FACEBOOK_GET_POST`, fields message) and compare its first line with the file. Different: tell the owner with the link.
4. Right after: log `- HH:MM [<trang> · <mạng>] Đăng <file> — <post id>`; in the file `Trạng thái: đã đăng <ngày giờ> · <post id>`; plan.md row `đã đăng`; golden.md `## Chủ đề đã đăng` line for its topic (count, lần cuối).
5. Failure: log the exact error, check the page's latest posts, retry once at most, then tell the owner.
6. A file with a `Video:` line: `video_public_url` with its job id first, then the network's video tool with that link (skill `make-video`); it cannot: the owner posts by hand from the download link, then step 4 with their post link.
7. An image fails, or the network cannot take one by link: stop and report, never go text-only unless the owner says so. CAPTCHA, security check or lost sign-in: stop and tell the owner.

## Output
The post link, page, network and time.

## Never
Post twice; post to another page, network or account than the file's; post unsourced claims; spend ad money.
