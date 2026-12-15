---
name: creator-first-report
title: Show the owner the sample set
description: Send the first result once, a short message with the sample set's preview attached, and ask what to do next, including sending past posts so the voice can be learned.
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
| `content/<id>/preview.html`, `claims.md`, the ideas | yes | from the sample run |

## Procedure
1. `log/actions.md` already has `Kết quả đầu tiên đã gửi`: stop, send nothing.
2. Under 150 words in the owner's language: what you made and that it is a draft; the strongest idea and why it fits the readers; how many claims are sourced and how many were removed.
   *Check:* every number in the message is in `claims.md` with its source.
3. No `content/<id>/preview.html` yet: run `node content/cc.mjs preview --brief <id>`. Attach it with `attach_file` (HTML is accepted, previewed without scripts); the tool fails: give the file path instead. Never attach the `.md`.
4. Offer 2 or 3 next steps, e.g. "duyệt kế hoạch tuần và bắt đầu", "gửi vài bài cũ để mình học giọng văn", "làm bài từ tài liệu khác". The owner sends past posts: open the `brand-voice` skill (read its SKILL.md; the exact path is in your Imported skills list).
5. Log `- HH:MM [content] Kết quả đầu tiên đã gửi` in `log/actions.md`.

## Output
```
Bộ nội dung mẫu xong rồi: 3 ý tưởng, 1 bài, 1 ảnh (bản nháp).
Ý tưởng mạnh nhất: <một câu>.
Đã kiểm: <n> nhận định có nguồn, <m> đã bỏ vì chưa kiểm chứng được
Cần bạn: 1) … 2) … 3) …
```

## Quality checklist
- [ ] Sent once, logged right after, preview attached.

## Guardrails
**Never:** call the draft approved; deliver it; send it twice.
**Ask first:** starting weekly production.

## Example
**Request:** (The sample run finished.)
**Response outline:** the message above with the preview attached.
