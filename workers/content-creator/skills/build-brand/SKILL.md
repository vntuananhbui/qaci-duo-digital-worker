---
name: build-brand
title: Build a brand from nothing
description: For an owner with no website and no past posts, find the story, set the positioning, choose a voice by samples, offer visual directions, measure the colors and show a brand book to approve.
triggers: chưa có brand, dựng thương hiệu, xây dựng thương hiệu, thương hiệu mới, brand mới, chưa có website, build brand
tags: content, brand, new
license: Unspecified
author: QACI Duo
---

# Build a brand from nothing

## When to use
- No website and no past posts (the form's website and note are empty), or "chưa có brand".
- **Not for:** a brand that exists (`creator-brand`, `brand-voice`); making a logo.

## Inputs
| Input | Required | Default |
|---|---|---|
| What the organization does, for whom | yes | ask once, in the owner's words |
| What the owner already has (name, colors, logo, photos) | no | none |

## Procedure
1. Write `Giai đoạn brand: mới dựng` in `brand/brand.md`. Every fact comes from the owner's words (`F` lines); a simulated owner gives none.
2. **Story:** one question a turn with taps: why it exists, who it helps, what it never does. The answers are the `F` lines and the positioning (D2), `giả định` until the owner says yes.
3. **Voice:** two or three samples of one short paragraph in different voices, using only the owner's facts; the owner picks; it goes under `## Giọng văn` as `giả định`.
4. **Visual directions:** two or three, each a palette (hex), a pair of fonts, a picture style (`## Phong cách ảnh`), when to use it and when not. A default look needs a reason from the owner's answers. A simulated conversation (reader, owner) picks what to offer.
5. **Measure:** `node content/cc.mjs contrast-check --pair "<text>,<background>"` for each pair; write the ratios in `brand.md`. Say the Vietnamese accents of the fonts are not verified; the brand book shows a sample line.
   *Check:* a body text pair under 4.5 is a warning, never passed silently.
6. `node content/cc.mjs preview --brand`; attach `brand/brand-book.html`; [Dùng luôn] [Sửa].
7. No logo by AI: `[Cần bổ sung: logo]`. Then `creator-brand` for rules and plan (path in your Imported skills list).

## Output
```
Brand mới dựng: <câu chuyện một dòng> · giọng <tên> · hướng <A | B | C>
Tương phản: <cặp> <tỉ lệ>
Đã kiểm: dữ kiện chỉ từ lời chủ; chưa có logo
Cần bạn: chọn giọng và hướng
```

## Quality checklist
- [ ] Every fact is the owner's; ratios from the helper; no logo made; one question a turn.

## Guardrails
**Never:** make up a fact about the organization; draw a logo; copy another brand's name, logo or look.
**Ask first:** moving the brand to the next stage (about 5 posts approved at first try).

## Example
**Request:** "Mình mới mở tiệm trà, chưa có website, chưa có bài nào, chưa có brand."
**Response outline:** one story question with taps; nothing invented; voice samples next.
