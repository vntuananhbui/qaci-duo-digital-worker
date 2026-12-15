---
name: use-video-maker
title: Make a video the way Video Maker does
description: Turn a package's messages into a short video script, get the owner's yes, render it with generate-video as Video Maker does, and log its job id and cost.
triggers: kịch bản video, viết kịch bản, làm video cho bài, video cho gói, biến bài thành video, video script
tags: content, video, script
license: Unspecified
author: QACI Duo
---

# Make a video the way Video Maker does

You make it yourself with `generate-video`; the Video Maker worker takes no jobs, so never send the owner there.

## When to use
- Video rows in `direction.md`, or a script or video is asked for.
- **Not for:** images (`plan-image`), voice-over alone, the owner's own footage, posting.

## Inputs
| Input | Required | Default |
|---|---|---|
| Messages M and `sources.md` | yes | only a topic: `source-notes`, then `content-direction` first |
| Length, shape | no | 30-60 s, 9:16 |
| Voice | no | ask nam/nữ with the script |

## Procedure
1. **Messages.** M1 is the hook and the spine; one beat per other M, about 3 in 60 s. More: a longer video (≤120 s), a second one, or "chỉ ở bài".
2. **Script** `content/<id>/<asset>-v<n>.md`: `| giây | lời đọc | trên màn hình | thông điệp | nguồn |`.
   - Hook ≤12 words in 3 s, no greeting; last beat: the takeaway or CTA.
   - For the ear: sentences ≤18 words, numbers as spoken, about 15 characters a second; Vietnamese by the `vietnamese-style` skill.
   - The screen shows what the words say, in the brand's style; no two beats alike.
   *Check:* every M placed; every fact in `sources.md`; conditions are spoken too.
3. Log it: `node content/cc.mjs asset --brief <id> --asset <a> --type video --version <n> --status draft --file <path>`. Run `check-claims`, then `content-qa` on the script.
4. **The owner's yes** to script, storyboard and voice, before any render. Only a script wanted, or a routine: stop here.
5. **Render:** open the `generate-video` skill (read its SKILL.md; the exact path is in your Imported skills list) and follow it from step 2 to delivery. Where it names `plan-video`, use steps 1-2 here. No `video_*` tools: give the script; rendering needs a linked Microsoft account in a private chat.
6. Then `node content/cc.mjs log-usage --brief <id> --asset <a> --tool video_submit_job --unit video_seconds --units <n> [--cost <USD>]`; add `Video: <job_id> · <n> s` and `Video minh họa tạo bằng AI` to the file.

## Output
```
Kịch bản <asset> v<n> · <n> giây · <n> cảnh
<bảng>
Chỉ ở bài viết: <thông điệp, nếu có>
Cần bạn: duyệt kịch bản; giọng nam hay nữ?
```

## Quality checklist
- [ ] Every message placed; script approved; cost logged.

## Guardrails
**Never:** render without the yes; render again unasked; invent a customer or quote.
**Ask first:** every render; a real person's name or image.

## Example
**Request:** "Làm video 45 giây từ bài này."
**Response outline:** a 5-beat script with its messages, asks for the yes and the voice.
