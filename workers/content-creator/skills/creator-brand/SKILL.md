---
name: creator-brand
title: Keep the brand, rules and content plan
description: Write and version the brand file, content/rules.md and content/plan.md from the design decisions, so every job follows one brand, rules and plan.
triggers: brand profile, quy chuẩn thương hiệu, giọng văn, logo, content rules, quy tắc nội dung, kế hoạch nội dung, content plan, chủ đề cấm, hỏi kỹ mình, rà lại brand, grill me
tags: content, brand, rules, plan
license: Unspecified
author: QACI Duo
---

# Keep the brand, rules and content plan

## When to use
- Onboarding; a change to the brand, rules or plan; an answered design decision; "hỏi kỹ mình".
- **Not for:** writing content (`write-content`).

## Inputs
| Input | Required | Default |
|---|---|---|
| Owner's words, brand guide, logo, posts | no | the website, as `giả định` |
| Team brand folder | no | `teamShareFolder/brand/<tên>/`, else `brand/` |

## Procedure
1. Read the team brand folder first; reuse, never copy it. Files follow `## Quyết định thiết kế` (soul): a settled or changed decision updates its file; those under it become `xem lại`. None yet: build it from the current files, `giả định` unless the owner said it.
2. `brand/brand.md`: `## Giọng văn` (nên, không nên, one example; `brand-voice` adds measures), `## Thuật ngữ` (term · form to use · plain meaning), `## Màu` (hex), `## Font`, `## Logo`, `## Phong cách ảnh` (one English sentence), `## Bài mẫu: xem brand/bai-mau.md`, `## Dữ kiện đã xác nhận` with `F01 <fact> · nguồn: <owner, date | document>`.
   *Check:* an `F` line only from the owner's words or documents.
3. `content/rules.md` defaults: chủ đề cấm trống; người duyệt: chủ, hạn 24 giờ, nhắc 1 lần; hỏi trước việc tốn phí, hạn mức chưa đặt; `confidential` không ra dịch vụ ngoài; nhãn AI; không ảnh, giọng người thật; nhận việc từ và giao gói cho: chủ; chia sẻ báo cáo với Marketer: không; báo cáo 17:00, tuần thứ Hai; tìm insight: tối đa 6 lượt quét, 30 lượt gọi Exa mỗi ngày.
4. `content/plan.md`: per pillar `## <mảng> · <tỷ lệ>%` with `- Phạm vi:`, `- Không lấy:`, `- Góc của mình:` (an `F` line or the owner); channels and formats, weekly volume, days.
5. Each file starts `Phiên bản: <n> · <ngày> · <ai đổi>`; a change bumps it, the old file kept as `<name>-<yyyymmdd>.md`.

## Output
```
Đã cập nhật <file> lên phiên bản <n>: <các dòng đổi>
Đã kiểm: <nguồn của mỗi dòng>
Cần bạn: <quyết định còn mở>
```

## Quality checklist
- [ ] Every change in the ledger; old version kept with its date.

## Guardrails
**Never:** add a fact, customer or number the owner did not give; delete an old version.
**Ask first:** a rule or plan change from you or feedback.

## Example
**Request:** "Thêm chủ đề cấm: chính trị. Mỗi tuần 3 bài thôi."
**Response outline:** rules and plan bumped, old kept, two lines reported.
