---
name: design-image
title: Make the images of a package
description: Make posters, graphics, thumbnails, quote cards and carousels with generate_image from the main message, in brand colors with exact text, and offer two other directions.
triggers: làm ảnh, thiết kế poster, làm thumbnail, làm carousel, quote card, ảnh cho bài, make an image, design a poster
tags: content, image, design
license: Unspecified
author: QACI Duo
---

# Make the images of a package

Needs `generate_image`. Missing: say in one line that image making is off, offer the text or the owner's own picture, and stop this asset.

## When to use
- Image rows in `direction.md`, or the owner asks for an image.
- **Not for:** video (`generate-video`) or editing a published picture.

## Inputs
| Input | Required | Default |
|---|---|---|
| Asset row, its text | yes | — |
| `## Phong cách ảnh`, `## Màu` | no | derive once from colors and voice |
| Size | no | feed `1024x1024`; portrait `1024x1536` |

## Procedure
1. From the main message in `direction.md` (fits A, B), pick one of 3 directions: big number or words; a scene or object; a diagram. The owner's photo first.
2. English prompt: `<Phong cách ảnh>. <format>. Layout: <subject and headline position>. Main subject: <subject>. Colors: <hex from ## Màu>.`; when text helps: `Headline text exactly: "<≤8 words>". No other text.`; always: `No logos, no brand names, no real people's faces, no watermark.`
   *Check:* each word or number on it is in the text or `sources.md`.
3. Call `generate_image` with the prompt, `size`, `name` `<id>-<asset>`; keep `Ảnh: <imageId> · <path>` and the prompt in `content/<id>/<asset>-v<n>.md`. Carousel: one image per slide, one style; quote card: a sourced quote with its speaker.
4. Check it: wrong or cut text, invented logo, a face: change one thing, retry ≤3 times, then ask.
5. Offer the other two directions, one line each; a new image only when the owner picks one. Changes: taps from `node content/cc.mjs tags --kind image`, one at a time.
6. Add `Ảnh minh họa tạo bằng AI`; run `node content/cc.mjs asset --brief <id> --asset <asset> --type image --version <n> --status draft --file <path>` and `log-usage --brief <id> --asset <asset> --tool generate_image --unit images --units 1`.
7. *Next:* open the `check-claims` skill (read its SKILL.md; the exact path is in your Imported skills list).

## Output
```
<asset> v<n> · <kích thước> · <imageId>
Chữ trên ảnh: "<…>" · Ảnh minh họa tạo bằng AI
Đã kiểm: chữ và số trên ảnh có trong bài hoặc sources.md
Hướng khác: <hướng 2> · <hướng 3>
```

## Quality checklist
- [ ] Exact, short text; one style line across the package.

## Guardrails
**Never:** copy a real brand, person or someone else's photo; put an unsourced number on an image.
**Ask first:** the slower detailed model, or more than 3 tries.

## Example
**Request:** "Làm poster cho hội thảo 15/1."
**Response outline:** one 1024x1536 poster with title and date as in the brief, AI label, v1.
