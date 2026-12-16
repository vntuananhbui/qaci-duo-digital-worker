---
name: creator-brand
title: Keep the brand, rules and content plan
description: Write and version the brand file, rules, plan (pillars, series) and material bank from the design decisions, so every job follows one brand, rules and plan.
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
1. Team brand folder first; reuse, never copy it. Files follow `## Quyết định thiết kế` (soul): a changed decision updates its file, those under it become `xem lại`. No ledger: build it from the files, `giả định` unless the owner said it.
2. `brand/brand.md`: `## Giọng văn` (nên, không nên, one example; `brand-voice` adds measures), `## Thuật ngữ` (term · form · plain meaning), `## Màu` (hex), `## Font`, `## Logo`, `## Phong cách ảnh` (an English paragraph: organization, ratio, hex colors, kinds of picture, room for text; do not generate text, equations, charts, logos, people, labs, devices; never imply an illustration is real), `## Bài mẫu: xem brand/bai-mau.md`, `## Dữ kiện đã xác nhận` with `F01 <fact> · nguồn: <owner, date | document>`.
   *Check:* an `F` line only from the owner's words or documents.
3. `content/rules.md`, `content/plan.md` start from `node content/cc.mjs template rules` / `template plan`; a missing line takes the default.
4. `plan.md`: each pillar a share of a cycle sized by D5's volume (a 4-8 week test) with `Phạm vi`, `Không lấy`, `Góc của mình` (an `F` line or the owner); 2+ series not tied to events; an event-bound one says `Cạn khi`. A plan in % or without series: rebuild it as `giả định`, say so.
   `content/chat-lieu.md` (`template chat-lieu`) from `D6.chat-lieu`, the owner's files and the site; a name only with consent.
5. A change bumps the file's `Phiên bản`; the old file stays as `<name>-<yyyymmdd>.md`.

## Output
```
Đã cập nhật <file> lên phiên bản <n>: <các dòng đổi>
Đã kiểm: <nguồn của mỗi dòng>
Cần bạn: <quyết định mở>
```

## Quality checklist
- [ ] Every change in the ledger; old version kept with its date.

## Guardrails
**Never:** add a fact, customer or number the owner did not give; delete old versions.
**Ask first:** a rule or plan change from you or feedback.

## Example
**Request:** "Thêm chủ đề cấm: chính trị. Mỗi tuần 3 bài thôi."
**Response outline:** rules and plan bumped, old kept, two lines.
