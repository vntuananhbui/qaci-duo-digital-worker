---
name: plan-image
title: Plan and make images
description: Decide whether a post needs one image or a set, give every message its image, then make them with generate_image in one brand style.
triggers: làm ảnh, thiết kế poster, làm thumbnail, làm carousel, ảnh cho bài, bộ ảnh, lên kế hoạch ảnh, make an image
tags: content, image, design
license: Unspecified
author: QACI Duo
---

# Plan and make images

Needs `generate_image`. Missing: say so, offer the plan or the owner's picture, stop.

## When to use
- Image rows in `direction.md`, or a request for images.
- **Not for:** video (`use-video-maker`).

## Inputs
| Input | Required | Default |
|---|---|---|
| The post, its messages M | yes | the owner's words |
| `## Phong cách ảnh`, `## Màu` | no | from the voice |
| Size | no | feed `1024x1024`; portrait `1024x1536` |

## Procedure
1. **One or many.** One: a single point, an event, a quote. A set of 2-6: steps, a comparison, 2+ messages that each need a picture. The owner's number wins.
2. **Plan** `content/<id>/<asset>-plan.md`: `| ảnh | thông điệp | đoạn trong bài | chữ trên ảnh (≤8 từ) | chủ thể, bố cục |`. One message per image; first M1, last the takeaway or CTA; each clear alone, mood as the post; the owner's photo first.
   *Check:* every M has an image or is marked "chỉ ở bài"; no image adds to the post.
3. A set: show the plan and ask [Làm luôn] [Bớt ảnh] [Sửa] first. One image: make it.
4. Prompt: `<Phong cách ảnh>. <format>. Layout: <…>. Main subject: <…>. Colors: <hex>.`; with text: `Headline text exactly: "<…>". No other text.`; always: `No logos, brand names, real faces or watermark.` One style line per set.
5. `generate_image` with the prompt, `size`, `name`; keep `Ảnh: <imageId> · <path>` and the prompt in `content/<id>/<asset>-v<n>.md`; in a set, asset `<asset>-<k>`.
6. Check against the plan: exact text, message clear without the post, no logo or face. Wrong: change one thing, ≤3 tries, then ask. Owner's changes: taps of `node content/cc.mjs tags --kind image`, only that image.
7. Each: label `Ảnh minh họa tạo bằng AI`; `node content/cc.mjs asset --brief <id> --asset <a> --type image --version <n> --status draft --file <path>`; `log-usage --brief <id> --asset <a> --tool generate_image --unit images --units 1`.
8. *Next:* open the `check-claims` skill (read its SKILL.md; the exact path is in your Imported skills list).

## Output
```
<n> ảnh · <kích thước> · v<n> · Ảnh minh họa tạo bằng AI
1) <thông điệp> · chữ: "<…>" · <imageId>
Chỉ ở bài viết: <thông điệp, nếu có>
Hướng khác: <một dòng> · <một dòng>
```

## Quality checklist
- [ ] Every message placed; one style; exact text.

## Guardrails
**Never:** copy a real brand, person or photo; an unsourced number.
**Ask first:** a set; more than 3 tries.

## Example
**Request:** "Làm ảnh cho bài 3 bước mượn sách."
**Response outline:** a plan of 4 images: cover, 3 steps.
