---
name: content-direction
title: Set the direction of a package
description: Propose ideas, check by meaning that the picked ones repeat no earlier content, then set the message, two angles and the asset list.
triggers: đề xuất ý tưởng, lên ý tưởng, ý tưởng nội dung, góc kể, story angle, định hướng nội dung, chuyển thể, repurpose, trùng ý, trùng nội dung
tags: content, ideas, direction, repurpose
license: Unspecified
author: QACI Duo
---

# Set the direction of a package

## When to use
- After `source-notes`; the owner asks for ideas or about a repeat; a plan slot, series episode or insight needs a proposal.
- **Not for:** making the assets (`write-content`, `plan-image`).

## Inputs
| Input | Required | Default |
|---|---|---|
| `content/<id>/sources.md`, the brief | yes | ideas: topic, `plan.md`, `mission.md` |

## Procedure
1. **Ideas** (when asked): the soul's Ideas; `find-insights` news is one source.
2. **Repeat check** of the 3 picked ideas, or of a message: `node content/cc.mjs dedupe --channel <c> --topic <slug> --message "<one sentence>" --brief <id>` matches words; you judge what a reader learns, against `nearest`, `recent`, `ideas.md`:
   - **Trùng** (same point and readers, no new fact): stop; name the earlier text and date, offer an update or a new angle. Routine: Cần bạn.
   - **Gần trùng** (new fact, readers or question): go on, the new part first.
   - Never Trùng: one brief's variants, a reminder, a correction, a series episode, a wanted repeat. One event in several papers is one story.
   *Check:* the shared point fits one sentence, else not Trùng.
3. **Direction** `content/<id>/direction.md`: messages M1 (main), M2…, topic slug, reader value, two angles differing in substance, from `sources.md`, structure, picture idea, CTA.
4. **Asset list**: `| asset | kênh | ngôn ngữ | người đọc | đoạn nguồn | thông điệp (M) | đi kèm | bắt buộc / phương án |`. Social channels may add `chia-se` (2-3 lines staff edit and repost themselves) and `binh-luan` (a pinned comment, 3 answers from `sources.md`). An asset with the J1 action: `cc.mjs link --url <đích> --campaign <id> --source <kênh> --content <asset> --brief <id>`.
5. Run `node content/cc.mjs job --brief <id> --status producing`.
6. *Next:* open `write-content`, `plan-image` or `use-video-maker` (read each SKILL.md; paths in your Imported skills list).

## Output
```
Thông điệp: <một câu> · <Mới | Gần trùng | Trùng "<bài cũ>">
Góc A: <…> · Góc B: <…>
Asset: <n> bắt buộc, <n> phương án
Cần bạn: <chọn ý, hoặc xử lý ý trùng, nếu có>
```

## Quality checklist
- [ ] Repeat check done; angles differ; assets match the brief.

## Guardrails
**Never:** add a claim the sources lack; drop a requested job silently.
**Ask first:** an extra paid asset; a repost.

## Example
**Request:** "Lên ý tưởng tuần này về AI trong y tế."
**Response outline:** 11 ideas, 5 ways of thinking, each with its basis; 3 picked by role; one Trùng.
