---
name: creator-brand
title: Keep the brand profile, the rules and the content plan
description: Write and update the brand file, content/rules.md and content/plan.md from the owner's words and documents, with versions, so every job follows the same brand, rules and weekly plan.
triggers: brand profile, quy chuẩn thương hiệu, giọng văn, logo, màu thương hiệu, content rules, quy tắc nội dung, kế hoạch nội dung, content plan, chủ đề cấm
tags: content, brand, rules, plan
license: Unspecified
author: QACI Duo
---

# Keep the brand profile, the rules and the content plan

## When to use
- Onboarding (the organization profile, the rules and weekly plan), or the owner changes the brand, a rule or the plan.
- **Not for:** writing content (`write-content`).

## Inputs
| Input | Required | Default |
|---|---|---|
| Owner's words, brand guide, logo, sample posts | no | the website, marked `(đoán)` |
| Team brand folder | no | `teamShareFolder/brand/<tên>/`; none: own `brand/` |

## Procedure
1. Read the team brand folder first; reuse it, never copy it.
2. `brand/brand.md`: `## Giọng văn` (nên, không nên, one example; the `brand-voice` skill adds measures and quotes), `## Thuật ngữ` (term · form to use · plain meaning), `## Màu` (hex), `## Font`, `## Logo` (light, dark), `## Phong cách ảnh` (one English sentence), `## Bài mẫu: xem brand/bai-mau.md`, `## Dữ kiện đã xác nhận` with `F01 <fact> · nguồn: <owner, date | document>`.
   *Check:* an `F` line only for what the owner said or a document they gave.
3. `content/rules.md` defaults: chủ đề cấm trống; người duyệt: chủ; hạn duyệt 24 giờ, nhắc 1 lần; chi phí: hỏi trước việc tốn phí, hạn mức ngày và tháng chưa đặt; `confidential` không gửi ra dịch vụ ngoài; nhãn AI cho nội dung do AI tạo; không dùng ảnh, giọng người thật; nhận việc từ: chủ; giao gói cho: chủ; chia sẻ báo cáo với Social Media Marketer: không; báo cáo 17:00, tuần thứ Hai; tìm insight: tối đa 6 lượt quét, 30 lượt gọi Exa mỗi ngày.
4. `content/plan.md`: pillars and share, channels and formats, weekly volume (e.g. 5 bài, 3 ảnh, 2 video), days.
5. Each file starts with `Phiên bản: <n> · <ngày> · <ai đổi>`; a change bumps it and keeps the old file as `<name>-<yyyymmdd>.md`.

## Output
```
Đã cập nhật <file> lên phiên bản <n>: <các dòng đổi>
Đã kiểm: <lấy từ lời chủ / tài liệu nào>
Cần bạn: <điều còn đoán, nếu có>
```

## Quality checklist
- [ ] Guesses marked; the old version kept with its date.

## Guardrails
**Never:** add a fact, customer or number the owner did not give; delete an old version.
**Ask first:** a rule or plan change proposed by you or by feedback.

## Example
**Request:** "Thêm chủ đề cấm: chính trị. Mỗi tuần 3 bài thôi."
**Response outline:** rules and plan bumped, old ones kept, two changed lines reported.
