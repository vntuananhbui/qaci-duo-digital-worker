---
name: make-image
title: Make an image for a post
description: Create one AI image for a post with generate_image, in the brand's look, and keep its imageId for publishing.
triggers: làm ảnh, tạo ảnh, ảnh cho bài, make an image, generate image, hình minh họa, ảnh đẹp hơn
tags: marketing, social-media, image
license: Unspecified
author: QACI Duo
---

# Make an image for a post

Needs the `generate_image` tool. Missing: tell the owner image making is not turned on, offer the text post or their own photo, and stop.

## Steps
1. When: the owner asks, or the network needs an image (Instagram) or the GO in `employee.md` allows images. In a routine, never without that GO.
2. Prompt, in English, from the post's one idea: a simple scene or object, the brand's main colors and style from `brand/brand.md`, the format. Text in the image is fine when it helps: a headline of at most 8 words and an optional subtitle, in the post's language, given in quotes with `exactly:` (e.g. `headline text exactly: "Cảnh giác lừa đảo deepfake"`), and "no other text". Only words and numbers that are in the post and its sources. Always add "no logos, no real people's faces".
3. Call `generate_image` with the prompt, `size` `1024x1024` (Instagram and Facebook) or `1024x1536` (stories), `name` the post's slug. Default model; the slower, more detailed one only when the owner asks for a nicer image, and say it takes about 2 minutes.
4. Write into the post file's header `Ảnh: <imageId> · <path>`. The image already shows in chat. In a routine, put text in an image only if the GO says images with text.
5. Label it in the post text: `Ảnh minh họa tạo bằng AI`.

## Publishing (skill `publish-post`)
Right before the send, call `image_public_url` with the imageId and pass that link to the network's image tool (skill `networks`). The link lasts about 15 minutes and works only in the conversation that made the image: in a routine, make the image in the same run. Public storage unavailable, or the network has no image-by-link tool: stop and tell the owner; never post text only in its place unless they say so.

## Never
Copy a real brand, person or another page's photo; put prices or claims in the image; make more than one image per post unless asked.
