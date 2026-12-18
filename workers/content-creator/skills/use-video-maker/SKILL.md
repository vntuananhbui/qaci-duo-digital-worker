---
name: use-video-maker
title: Make a video the way Video Maker does
description: Turn a package's messages into a video script or a shot list the owner films; after the yes, render with generate-video and log it.
triggers: kịch bản video, viết kịch bản, làm video cho bài, video cho gói, biến bài thành video, video script
tags: content, video, script
license: Unspecified
author: QACI Duo
---

# Make a video the way Video Maker does

You make it with `generate-video`; never send the owner to the Video Maker worker.

## When to use
- Video rows in `direction.md`; a script or video asked for.
- **Not for:** images, voice-over alone, editing footage, posting.

## Inputs
| Input | Required | Default |
|---|---|---|
| Messages M, `sources.md` | yes | a topic only: `source-notes`, `content-direction` first |
| Length, shape | no | 30-60 s, 9:16 |
| Voice | no | ask nam/nữ |

## Procedure
1. **Messages.** M1 is the hook and spine; a beat per other M, ~3 in 60 s. More: ≤120 s, a 2nd video, or "chỉ ở bài". Each channel its own cut (`quy-uoc-kenh.md`: ratio, length).
2. **Script** `content/<id>/<asset>-v<n>.md`: `| giây | hình | nguồn hình | lời đọc | trên màn hình | thông điệp | nguồn |`; nguồn hình: quay thật, ghi màn hình, đồ hoạ, AI (soul: Pictures).
   - Hook ≤12 words in 3 s, no greeting; last beat the CTA. For the ear: sentences ≤18 words, numbers as spoken, ~15 characters/s.
   - People or what the organization can do, no real footage: a **shot list for the owner to film** (what, angle, seconds, line); no render.
   - AI scenes: one style paragraph word for word in each prompt; one moving subject; text from the template, never drawn by AI.
   *Check:* table `câu trong bài · lời · chữ · hình`: each condition in voice, screen or caption; works muted and unseen.
3. `cc.mjs asset --brief <id> --asset <a> --type video --version <n> --status draft --file <path> --form video-cap`; then `check-claims`, `content-qa` on the script.
4. **The owner's yes** to script and voice before any render. A script only, a shot list or a routine: stop here.
5. **Render:** the `generate-video` skill (path in your Imported skills list), step 2 to delivery; its `plan-video` is steps 1-2 here. No `video_*` tools: give the script; rendering needs a linked Microsoft account, private chat.
6. `cc.mjs log-usage --brief <id> --asset <a> --tool video_submit_job --unit video_seconds --units <n> [--cost <USD>]`; add `Video: <job_id> · <n> s`, `Video minh họa tạo bằng AI` to the file.

## Output
```
Kịch bản <asset> v<n> · <n> giây
<bảng>
Chỉ ở bài: <thông điệp>
Cần bạn: duyệt; giọng nam hay nữ?
```

## Quality checklist
- [ ] Each message placed; approved; cost logged.

## Guardrails
**Never:** render without the yes or again unasked; invent a customer or quote.
**Ask first:** each render; a real person's name or image.

## Example
**Request:** "Làm video 45 giây."
**Response outline:** 5 beats with picture sources, checked; asks yes and voice.
