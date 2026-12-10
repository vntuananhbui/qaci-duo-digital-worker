---
name: creator-first-report
title: Show the owner the sample package
description: Send the first result once, a short message with the sample package's preview attached, and ask what to do next.
triggers: first result, gói mẫu xong, kết quả đầu tiên, sample ready, show the sample
tags: content, onboarding, report
license: Unspecified
author: QACI Duo
---

# Show the owner the sample package

## When to use
- At the end of the `T3 gói mẫu` run, or when a Heartbeat finds T3 Done and no `Kết quả đầu tiên đã gửi` in `log/actions.md`.
- **Not for:** daily or weekly reports (`production-report`).

## Inputs
| Input | Required | Default |
|---|---|---|
| `content/<id>/preview.html`, `claims.md`, the ideas | yes | from the T3 run |

## Procedure
1. `log/actions.md` already has `Kết quả đầu tiên đã gửi`: stop, send nothing.
2. Under 150 words in the owner's language: what you made and that it is a draft; the strongest idea and why it fits the readers; how many claims are sourced and how many were removed.
   *Check:* every number in the message is in `claims.md` with its source.
3. Attach `content/<id>/preview.html` with `attach_file` (HTML is accepted, previewed without scripts). The tool fails: give the file path instead.
4. Offer 2 or 3 next steps, e.g. "duyệt kế hoạch tuần và bắt đầu", "chỉnh giọng văn", "làm gói từ tài liệu khác".
5. Log `- HH:MM [content] Kết quả đầu tiên đã gửi` in `log/actions.md`.

## Output
```
Mình đã làm xong gói mẫu: 3 ý tưởng, 1 bài, 1 ảnh (bản nháp).
Ý tưởng mạnh nhất: <một câu>.
**Verified:** <n> nhận định có nguồn, <m> đã bỏ vì chưa kiểm chứng được
**Needs your decision:** 1) … 2) … 3) …
```

## Quality checklist
- [ ] Sent once, logged right after, preview attached.

## Guardrails
**Never:** call the draft approved; deliver it; send it twice.
**Ask first:** starting weekly production.

## Example
**Request:** (T3 run finished.)
**Response outline:** the message above with the preview attached.
