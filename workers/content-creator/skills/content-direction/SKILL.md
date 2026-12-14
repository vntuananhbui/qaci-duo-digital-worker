---
name: content-direction
title: Set the direction of a package
description: Propose ideas, check by meaning that they repeat no earlier content, then set the message, two angles and the asset list.
triggers: đề xuất ý tưởng, lên ý tưởng, ý tưởng nội dung, góc kể, story angle, định hướng nội dung, chuyển thể, repurpose, trùng ý, trùng nội dung
tags: content, ideas, direction, repurpose
license: Unspecified
author: QACI Duo
---

# Set the direction of a package

## When to use
- After `source-notes`; the owner asks for ideas or whether something repeats; a plan slot or insight needs a proposal.
- **Not for:** making the assets (`write-content`, `plan-image`).

## Inputs
| Input | Required | Default |
|---|---|---|
| `content/<id>/sources.md`, the brief | yes | ideas: topic, plan pillars, `mission.md` |

## Procedure
1. **Ideas** (when asked): stories by step 4 of the `source-notes` skill. At least 3, each with angle, hook, format, channel, reader, value, brand fit (cao, vừa, thấp, why), source with link and date. Keep those that pass step 2 in `content/ideas.md`.
2. **Repeat check** of an idea or message: `node content/cc.mjs dedupe --channel <c> --topic <slug> --message "<one sentence>" --brief <id>`. It matches words; you judge what a reader would learn or do, against `nearest`, `recent` and `ideas.md`:
   - **Trùng** (same point and readers, no new fact, whatever the wording or channel): stop; name the earlier text and date, offer an update, a repost or a new angle. Routine: Cần bạn.
   - **Gần trùng** (a new fact, other readers, another question): go on, the new part first.
   - Never Trùng: one brief's variants, a dated reminder, a correction, a set series, a repeat the owner wants. One event in several papers is one story.
   *Check:* the shared point fits one sentence; else not Trùng.
3. **Direction** `content/<id>/direction.md`: messages M1 (main), M2…, topic slug, value to the reader, two angles that differ in substance and rest on `sources.md`, structure, picture idea, CTA.
4. **Asset list**: `| asset | kênh | ngôn ngữ | người đọc | đoạn nguồn | thông điệp (M) | đi kèm | bắt buộc / phương án |`.
5. Run `node content/cc.mjs job --brief <id> --status producing`.
6. *Next:* open `write-content` for text, `plan-image` for images, `use-video-maker` for video (read each SKILL.md; the exact paths are in your Imported skills list).

## Output
```
Thông điệp: <một câu> · <Mới | Gần trùng | Trùng "<bài cũ>", ngày>
Góc A: <…> · Góc B: <…>
Asset: <n> bắt buộc, <n> phương án
Cần bạn: <chọn ý, hoặc xử lý ý trùng, nếu có>
```

## Quality checklist
- [ ] Repeat check done; angles differ; assets match the brief.

## Guardrails
**Never:** add a claim the sources do not hold; drop a requested job silently.
**Ask first:** an extra paid asset; a repost.

## Example
**Request:** "Lên ý tưởng tuần này về AI trong y tế."
**Response outline:** 4 ideas with link and date; one is Trùng.
