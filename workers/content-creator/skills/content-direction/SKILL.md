---
name: content-direction
title: Set the direction and the asset list of a package
description: Choose the message, at least two story angles, and the list of assets per channel, language and reader, separating what must be delivered from the options to choose from; also propose ideas when asked.
triggers: đề xuất ý tưởng, lên ý tưởng, ý tưởng nội dung, góc kể, story angle, creative direction, định hướng nội dung, chuyển thể, repurpose
tags: content, ideas, direction, repurpose
license: Unspecified
author: QACI Duo
---

# Set the direction and the asset list of a package

## When to use
- After `source-notes`; the owner asks for ideas; a plan slot or insight needs a proposal.
- **Not for:** writing the assets (`write-content`, `design-image`).

## Inputs
| Input | Required | Default |
|---|---|---|
| `content/<id>/sources.md`, the brief | yes | ideas only: the topic and `mission.md` |
| Readers, channels | no | the brief, then `mission.md` |

## Procedure
1. **Ideas** (when asked): at least 3, each with angle, hook, format, channel, reader, value, brand fit (cao, vừa, thấp, why) and main source. Drop any idea already in `content/ideas.md`; add the new ones there.
2. **Direction** `content/<id>/direction.md`: main message, value to the reader, at least two angles that differ in substance (one opening with a question, one with the result), structure (hook, body, close), picture idea, CTA when it fits.
   *Check:* each angle rests on points in `sources.md`.
3. **Asset list**: `| asset | kênh | ngôn ngữ | người đọc | đoạn nguồn | mục đích | đi kèm | bắt buộc / phương án |`, e.g. a video with subtitles and a thumbnail, a post with its caption.
4. Run `node content/cc.mjs job --brief <id> --status producing`.
5. *Next:* for text open the `write-content` skill, for images the `design-image` skill, for video the `generate-video` skill (read each SKILL.md; the exact paths are in your Imported skills list).

## Output
```
Thông điệp: <một câu>
Góc A: <…> · Góc B: <…>
Asset: <n> bắt buộc, <n> phương án
**Verified:** mỗi góc dựa trên ý <số> trong sources.md
**Needs your decision:** chọn góc A hoặc B, hoặc không
```

## Quality checklist
- [ ] Two angles really differ; required assets match the brief.

## Guardrails
**Never:** add a claim the sources do not hold; repeat an idea in `ideas.md`.
**Ask first:** an asset the brief did not ask for that costs money (video, many images).

## Example
**Request:** "Lên ý tưởng tuần này về AI trong y tế."
**Response outline:** 4 ideas with angle, hook, format, reader and source; asks which to make.
