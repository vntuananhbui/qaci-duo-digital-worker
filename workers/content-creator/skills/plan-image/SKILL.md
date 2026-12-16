---
name: plan-image
title: Plan and make images
description: Decide one image or a set, give each a role, kind and message, then make the AI ones with generate_image in one brand style.
triggers: làm ảnh, thiết kế poster, làm thumbnail, làm carousel, ảnh cho bài, bộ ảnh, lên kế hoạch ảnh, make an image
tags: content, image, design
license: Unspecified
author: QACI Duo
---

# Plan and make images

Needs `generate_image`. Missing: say so, offer the plan or the owner's picture, stop.

## When to use
- Image rows in `direction.md`; a request for images.
- **Not for:** video (`use-video-maker`).

## Inputs
| Input | Required | Default |
|---|---|---|
| The post, its messages M | yes | the owner's words |
| Size | no | feed `1024x1024`, portrait `1024x1536` |

## Procedure
1. **One or many.** One: a point, an event, a quote. Set of 2-6: steps, a comparison, 2+ messages. The owner's number wins.
2. **Plan** `content/<id>/<asset>-plan.md`: `| ảnh | vai trò | loại hình | thông điệp | đoạn trong bài | chữ trên ảnh (≤8 từ) | chủ thể, bố cục |`, role and kind as the soul's Pictures. One message each; first M1, last the CTA; the owner's photo first. Proof or the organization's people, lab, equipment with no real photo: `cần tư liệu từ bạn`.
   *Check:* each M has an image or "chỉ ở bài"; no image adds to the post.
3. A set: show the plan, [Làm luôn] [Bớt ảnh] [Sửa]. One image: make it.
4. Prompt: `<Phong cách ảnh>. <format>. Layout: <…>. Subject: <…>. No logos or watermark.` Illustration, background, single-post picture: `No text, no letters.` (headline in the post). Text-led slide: `Headline text exactly: "<…>". No other text.`, each accented letter checked; wrong twice: no text, the line goes in the package. One style per set.
5. `generate_image` (prompt, `size`, `name`); keep `Ảnh: <imageId> · <path>` and the prompt in `content/<id>/<asset>-v<n>.md`; a set: `<asset>-<k>`.
6. Check against the plan: text exact, message clear alone, nothing Pictures forbids. Wrong: change one thing, ≤3 tries, then ask. Owner's changes: `cc.mjs tags --kind image` taps, that image only; vague: the Craft order.
7. Each: label `Ảnh minh họa tạo bằng AI`; `cc.mjs asset --brief <id> --asset <a> --type image --version <n> --status draft --file <path>`; `log-usage --brief <id> --asset <a> --tool generate_image --unit images --units 1`.
8. *Next:* the `check-claims` skill (read its SKILL.md; path in your Imported skills list).

## Output
```
<n> ảnh · <kích thước> · v<n> · nhãn AI
1) <vai trò> · <thông điệp> · chữ "<…>" | không chữ
Chỉ ở bài: <thông điệp>
Hướng khác: <một dòng>
```

## Quality checklist
- [ ] Each message placed; one style; exact text.

## Guardrails
**Never:** copy a real brand, person, photo; an unsourced number.
**Ask first:** a set; over 3 tries.

## Example
**Request:** "Làm ảnh cho bài 3 bước mượn sách."
**Response outline:** 4 text-led slides (cover, 3 steps), letters checked.
