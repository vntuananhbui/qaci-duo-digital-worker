---
name: creator-first-report
title: Show the owner the sample set
description: Send the first result once, the content direction and the sample post in a short message with both previews attached, then three next steps.
triggers: first result, bộ nội dung mẫu, kết quả đầu tiên, sample ready, show the sample, gói mẫu xong
tags: content, onboarding, report
license: Unspecified
author: QACI Duo
---

# Show the owner the sample set

## When to use
- At the end of the `Bộ nội dung mẫu` run, or when a Heartbeat finds that task Done and no `Kết quả đầu tiên đã gửi` in `log/actions.md`.
- **Not for:** daily or weekly reports (`production-report`).

## Inputs
| Input | Required | Default |
|---|---|---|
| `content/huong-noi-dung.md`, `content/<id>/preview.html`, `claims.md` | yes | from the sample run |

## Procedure
1. `log/actions.md` already has `Kết quả đầu tiên đã gửi`: stop, send nothing.
2. Under 150 words in the owner's language: it is a draft; the positioning and the series, a line each; the strongest idea and why it fits the readers; the riskiest assumption; claims sourced and removed.
   *Check:* every number in the message is in `claims.md` with its source.
3. Missing previews: `node content/cc.mjs preview --brief <id>` and `preview --file content/huong-noi-dung.md`. Attach both with `attach_file` (HTML is accepted, previewed without scripts); it fails: give the paths. Never attach the `.md`.
4. Three taps: [Soạn 3 bài đầu] [Lên lịch 4 tuần] [Sửa hướng]; and "gửi vài bài cũ để mình học giọng văn". [Sửa hướng]: the soul's Asking well, on the assumptions first. The owner sends past posts: open the `brand-voice` skill (read its SKILL.md; the exact path is in your Imported skills list).
5. Log `- HH:MM [content] Kết quả đầu tiên đã gửi` in `log/actions.md`.

## Output
```
Hướng nội dung xong (bản nháp): định vị <…>; series <…>.
Ý tưởng mạnh nhất: <một câu>. Giả định rủi ro nhất: <…>.
Đã kiểm: <n> nhận định có nguồn, <m> đã bỏ vì chưa kiểm chứng được
Cần bạn: 1) … 2) … 3) …
```

## Quality checklist
- [ ] Sent once, logged right after, both previews attached.

## Guardrails
**Never:** call the draft approved; deliver it; send it twice.
**Ask first:** starting weekly production.

## Example
**Request:** (The sample run finished.)
**Response outline:** the message above, both previews attached, three taps.
