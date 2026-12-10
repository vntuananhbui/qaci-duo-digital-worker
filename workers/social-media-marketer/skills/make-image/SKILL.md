---
name: make-image
title: Make an image for a post
description: Create one AI image for a post with generate_image, in the page's fixed image style, and keep its imageId for publishing.
triggers: làm ảnh, tạo ảnh, ảnh cho bài, make an image, generate image, hình minh họa, ảnh đẹp hơn, phong cách ảnh
tags: marketing, social-media, image
license: Unspecified
author: QACI Duo
---

# Make an image for a post

Needs the `generate_image` tool. Missing: tell the owner image making is not turned on, offer the text post or their own photo, and stop.

Not for videos: pictures inside a video are drawn by the video engine (skill `make-video`), never with `generate_image`.

When: the owner asks, the network needs an image (Instagram), or the GO in `employee.md` allows images. In a routine, never without that GO.

## 1. The page's image style (once)
`brand/brand.md` has `## Phong cách ảnh`: one or two English sentences reused at the start of every prompt, so all images of the page look like one series. Missing: write it from the brand's colors (hex), the page's voice and its best posts, e.g. `Flat vector illustration, brand blue #1A56DB and white, rounded shapes, soft shadows, lots of white space, modern and calm.` Make the first image with it and tell the owner in one line which style you used; they can change it. Change it only when the owner asks.

## 2. Pick the picture
From the post's one idea, one main subject a reader gets in a second:
- a concrete object or scene from the post (a phone with a fake call, a coffee cup, a dashboard), better than an abstract idea;
- a news or warning post: the object plus a clear sign (shield, warning, check);
- a how-to or list: the object plus the number (`3`);
- a product post: the owner's own photo is always better; generate only if they have none.
Not: people's faces, real brands or logos, a crowd of small details.

## 3. Text in the image (optional)
Only when it helps the post stop the scroll. Headline: the post's hook cut to at most 8 words, same language; subtitle: at most 6 words. Only words and numbers that are in the post and its sources. In a routine, text only if the GO says images with text.

## 4. The prompt (English, this order)
```
<Phong cách ảnh>. <Format>. Main subject: <subject, where it sits>.
[Headline text exactly: "<headline>". Subtitle text exactly: "<subtitle>". Text large, high contrast, <top/center>, no other text.]
No logos, no brand names, no real people's faces, no watermark.
```
Format: Facebook and Instagram feed `square 1:1 social post`, `size` `1024x1024`; story or portrait `vertical 2:3`, `size` `1024x1536`. With text, leave space for it.

## 5. Make and keep
Call `generate_image` with the prompt, `size`, `name` the post's slug. Default model; the slower, more detailed one only when the owner asks for a nicer image (say it takes about 2 minutes). In the post file's header: `Ảnh: <imageId> · <path>` and `Prompt ảnh: <the prompt>`. Add `Ảnh minh họa tạo bằng AI` to the post text. When the result has `costUsd`, add `Chi phí ảnh: $<costUsd>` to the header and tell the owner in a short clause. Owner wants changes: change one thing in the same prompt and make it again; never more than 3 tries without asking.

## Publishing (skill `publish-post`)
Right before the send, call `image_public_url` with the imageId and pass that link to the network's image tool (skill `networks`). The link lasts about 15 minutes and works only in the conversation that made the image: in a routine, make the image in the same run. Public storage unavailable, or the network has no image-by-link tool: stop and tell the owner; never post text only in its place unless they say so.

## Never
Copy a real brand, person or another page's photo; put prices, claims or numbers not in the post; make more than one image per post unless asked.
