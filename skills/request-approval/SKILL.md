---
name: request-approval
title: Ask the owner to review a package
description: Show the preview with versions, differences and a deadline, take the owner's approve, change or reject per version, and send changes back through production and QA.
triggers: duyệt, xin duyệt, gửi duyệt, review the package, sửa bài, từ chối, approve, duyệt hết
tags: content, approval, review
license: Unspecified
author: QACI Duo
---

# Ask the owner to review a package

## When to use
- `qa.md` all passed; the owner answers a review; a review is overdue.
- **Not for:** delivering (`deliver-package`).

## Inputs
| Input | Required | Default |
|---|---|---|
| Assets, `qa.md`, `claims.md` | yes | — |
| Reviewer, deadline | no | `content/rules.md`: owner, 24 hours |

## Procedure
1. `node content/cc.mjs preview --brief <id>`: a card per asset, A and B side by side, changes marked.
2. Attach `preview.html` and any `images.linked` with `attach_file` (it fails: give the path); 2–4 lines: what is ready, how options differ, the deadline. A brief with an expert reviewer: ask the owner to pass it on for the technical part (never send it yourself); taps [Duyệt · đã qua chuyên môn] [Sửa] [Từ chối]. Log `asset … --status pending_review` per asset, `job --brief <id> --status pending_review`.
3. The owner's words decide, per asset or for all:
   - "duyệt": `--status approved --by owner` for that version (`--expert "<who>"` once the expert saw it); A/B: the chosen one, unchanged, is the next version; unclear which: ask;
   - "sửa": a tap from `node content/cc.mjs tags --kind <text|image|video>` or clear words: act on them; vague ("hay hơn", "chán"): the soul's Craft order, no question; which asset or part is unclear: one question, your reading first; `cc.mjs feedback --brief <id> --asset <a> --version <n> --channel <c> --tag <tag> --text "<owner's words>"`; `changes_requested`; redo with its skill, `check-claims`, `content-qa`, a new version and review;
   - "từ chối": that `feedback` with `--decision reject` and the reason; `rejected`.
   Then open the `content-feedback` skill (read its SKILL.md; path in your Imported skills list).
   *Check:* each decision names a version; an edit after approval returns to `pending_review`.
4. Overdue: remind once, then Cần bạn; never decide for the owner.
5. All required assets approved: `job --status approved`, then open the `deliver-package` skill (same way).

## Output
```
Gói <id> chờ duyệt (hạn <giờ>): <n> mục; A và B khác ở <…>
Đã kiểm: QA đạt; <n> nhận định có nguồn
Cần bạn: duyệt / sửa / từ chối từng mục; A hay B
```

## Quality checklist
- [ ] Each decision names one asset and version; ≤1 reminder.

## Guardrails
**Never:** take silence as approval; approve for the owner; skip QA after a change.
**Ask first:** shortening a deadline.

## Example
**Request:** "Duyệt post 1 và poster, post 2 sửa câu mở đầu."
**Response outline:** two approved at v1; post 2's change logged, v2 checked and sent back.
