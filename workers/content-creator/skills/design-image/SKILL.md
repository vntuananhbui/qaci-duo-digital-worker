---
name: design-image
title: Make the image assets of a package
description: Make posters, social graphics, thumbnails, quote cards and carousel slides in the brand's style with the generate_image tool, with exact text from the approved words, and check each one before review.
triggers: làm ảnh, thiết kế poster, làm thumbnail, làm carousel, quote card, ảnh cho bài, make an image, design a poster
tags: content, image, design
license: Unspecified
author: QACI Duo
---

# Make the image assets of a package

Needs the `generate_image` tool. Missing: say in one line that image making is not turned on, offer the text asset or the owner's own picture, and stop this asset.

## When to use
- Image rows of the asset list in `direction.md`, or the owner asks for an image.
- **Not for:** video (`generate-video`) or editing a published picture.

## Inputs
| Input | Required | Default |
|---|---|---|
| The asset row and its text | yes | — |
| `brand/brand.md` (`## Phong cách ảnh`, colors) | no | write the style once from colors and voice |
| Size | no | feed `1024x1024`; portrait `1024x1536` |

## Procedure
1. One main subject a reader gets in a second; the owner's own photo is better when they have one.
2. English prompt: `<Phong cách ảnh>. <format>. Main subject: <subject, where>.`; only when text helps: `Headline text exactly: "<≤8 words>". Subtitle text exactly: "<≤6 words>". No other text.`; always: `No logos, no brand names, no real people's faces, no watermark.`
   *Check:* every word or number on the image is in the approved text or `sources.md`.
3. Call `generate_image` with the prompt, `size`, `name` `<id>-<asset>`; keep `Ảnh: <imageId> · <path>` and the prompt in `content/<id>/<asset>-v<n>.md`.
4. A carousel is one image per slide with the same style line; a quote card uses only a quote from `sources.md` with its speaker.
5. Look at it: wrong or cut text, an invented logo, a face: change one thing and retry, at most 3 times, then ask.
6. Add `Ảnh minh họa tạo bằng AI`; run `node content/cc.mjs asset --brief <id> --asset <asset> --type image --version <n> --status draft --file <path>` and `log-usage --brief <id> --asset <asset> --tool generate_image --unit images --units 1`.
7. *Next:* open the `check-claims` skill (read its SKILL.md; the exact path is in your Imported skills list).

## Output
```
<asset> v<n> · <kích thước> · <imageId>
Chữ trên ảnh: "<…>" · Ảnh minh họa tạo bằng AI
**Verified:** chữ và số trên ảnh có trong bài đã duyệt / sources.md
**Needs your decision:** <chọn 1 trong 2 phương án, hoặc không>
```

## Quality checklist
- [ ] Exact, short text; one style line across the package.

## Guardrails
**Never:** copy a real brand, person or someone else's photo; put an unsourced number on an image.
**Ask first:** the slower detailed model, or more than 3 tries.

## Example
**Request:** "Làm poster cho hội thảo 15/1."
**Response outline:** one 1024x1536 poster with title and date as in the brief, AI label, v1.
