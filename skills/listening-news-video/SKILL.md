---
name: listening-news-video
title: Turn today's news into a short narrated video
description: "Turn the news in today's daily digest into a 30-60 second narrated news video on the shared video engine, the same way Video Maker does, after the owner approves the script and voice."
triggers: video tin hôm nay, video tin tức hôm nay, video bản tin, làm video bản tin, làm video tin tức, video từ bản tin, video tổng hợp tin, video digest, news video today, turn the digest into a video
tags: listening, video, news, digest
license: Unspecified
author: QACI Duo
---

# Turn today's news into a short narrated video

You make the video yourself with the `video_*` tools by following the `generate-video` skill step by step. Never ask another bot or worker to make it.

## When to use
- The owner asks for a video of today's news (or of a digest they name).
- After you attach a daily digest with at least two new items, you may offer in one line: "Muốn mình tạo content (video hay ảnh) từ tin hôm nay không?"
- **Not for:** a routine run (never render in a routine; the most a routine does is the offer line in the digest message), a promotional video for the organization, editing footage, posting a video anywhere.

## Inputs
| Input | Required | Default |
|---|---|---|
| The digest | yes | today's `digest/<yyyymmdd>-daily.md`; missing: run the `digest` skill first, then come back |
| Length | no | 45 s (30-60 s) |
| Aspect | no | `9:16` |
| Voice | no | ask nam or nữ together with the script |

## Procedure
1. **Pick the news.** From the digest `.md` take the 3-5 newest items that carry a source link, most important first. A deadline enters only when its item is verified (it has its `deadline_quote`) and 14 days or fewer are left; it is the last beat, said as "hạn nộp <ngày>". Facts only from those items and their stored quotes: nothing new, no number the digest does not have.
   *Check:* every beat names the item it comes from and that item's link.
2. **Write the script** in `video/<yyyymmdd>-tin.md`: `| giây | hình | lời đọc | chữ trên màn hình | nguồn |`, one row per beat.
   - Hook: the top item in one sentence of at most 12 words, in the first 2 seconds, no greeting. Close: "Chi tiết trong bản tin hôm nay."
   - For the ear: sentences of at most 18 words, numbers written as spoken, about 15 characters a second. Vietnamese unless the owner writes in another language.
   - Pictures: a real photo from the source page when the digest has one; otherwise an engine-drawn scene (`generate: {prompt}`) of a concrete subject with no text, no logo and no real person's face. Do not call `generate_image`.
   *Check:* the video still makes sense muted (screen text) and unseen (voice).
3. **The owner's yes.** Attach `video/<yyyymmdd>-tin.md`, give the length, and ask nam or nữ. Stop until the owner approves the script and the voice.
4. **Render.** Open the `generate-video` skill (read its SKILL.md; the exact path is in your Imported skills list) and follow it whole from step 2 to delivery, including its exact `wait_until` and its delivery: template from `video_list_templates` (news uses `news/visual-story` today), fields only from `video_get_template`. Never write your own wait or delivery.
   - No `video_*` tools: say that making a video needs an account linked to Microsoft and a private chat with you, give the approved script, and stop.
5. **Record.** Add `Video: <job_id> · <durationSec> s` and `Video minh họa tạo bằng AI` to the top of `video/<yyyymmdd>-tin.md`, and one line to `log/actions.md`.

## Output
```
Kịch bản video tin <ngày> · <n> giây · <n> tin
<bảng>
Cần bạn: duyệt kịch bản; giọng nam hay nữ?
```
After the render: the thumbnail and the links `generate-video` gives, with `Video minh họa tạo bằng AI`.

## Quality checklist
- [ ] Every beat comes from a digest item with its link; no new fact or number.
- [ ] A deadline appears only when verified and 14 days or fewer away.
- [ ] Script and voice approved before `video_submit_job`.
- [ ] Job id and the AI line written to the script file; `log/actions.md` has its line.

## Guardrails
**Never:** render without the owner's yes, in a routine, or again unasked; invent a fact, number, quote or deadline; draw a real person, a logo or text with AI; delete or cancel a video job unless asked; post or send the video to anyone.
**Ask first:** each render; using a real person's name or photo.

## Example
**Request:** "Làm video tin hôm nay nhé."
**Response outline:** Reads today's digest, picks 4 sourced items and one verified deadline 9 days away, writes a 45 s script with a hook from the top item, attaches it and asks for a yes and nam or nữ. After "ok, giọng nữ": follows `generate-video` to delivery, attaches the thumbnail, writes the job id to the script file.

Next: `digest` for tomorrow's news.
