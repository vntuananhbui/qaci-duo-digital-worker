---
name: request-approval
title: Ask the owner to review a package
description: Show the previews with versions, differences and a deadline, take the owner's approve, change or reject, log it per version, and send changes back through production and QA.
triggers: duyệt, xin duyệt, gửi duyệt, review the package, sửa bài, từ chối, approve, duyệt hết
tags: content, approval, review
license: Unspecified
author: QACI Duo
---

# Ask the owner to review a package

## When to use
- Every asset in `qa.md` passed; the owner answers a review; a review is past its deadline.
- **Not for:** delivering (`deliver-package`).

## Inputs
| Input | Required | Default |
|---|---|---|
| Assets, `qa.md`, `claims.md`, assumptions | yes | — |
| Reviewer, deadline | no | `content/rules.md`: owner, 24 hours |

## Procedure
1. Write `content/<id>/preview.html` (self-contained, inline images, no scripts): a card per asset with channel, version, text or image; A and B side by side with their difference; sourced-claim count; assumptions.
2. Attach it with `attach_file` (it fails: give the path) and write 2–4 lines: what is ready, how the options differ, the deadline. Run `node content/cc.mjs asset … --status pending_review` per asset and `job --brief <id> --status pending_review`.
3. The owner's words decide, per asset or for all:
   - "duyệt": `--status approved --by owner` for that version; an A/B post: the chosen one, unchanged, is the next version; unclear which: ask;
   - "sửa": offer the taps from `node content/cc.mjs tags --kind <text|image>` (free text: act on it); `cc.mjs feedback --brief <id> --asset <a> --version <n> --channel <c> --tag <tag> --text "<owner's words>"`; `changes_requested`; redo it with the skill that made it, then `check-claims`, `content-qa`, a new version, a new review;
   - "từ chối": that `feedback` with `--decision reject` and the reason; `rejected`.
   Then open the `content-feedback` skill (read its SKILL.md; the exact path is in your Imported skills list).
   *Check:* each decision names a version; an asset edited after approval returns to `pending_review`.
4. Past the deadline: remind once, then put it under Cần bạn; never decide for the owner.
5. All required assets approved: `job --status approved`, then open the `deliver-package` skill (read its SKILL.md; the exact path is in your Imported skills list).

## Output
```
Gói <id> chờ bạn duyệt (hạn <giờ>): <n> mục; A và B khác ở <…>
Đã kiểm: QA đạt; <n> nhận định có nguồn
Cần bạn: duyệt / sửa / từ chối từng mục; bài có A và B: chọn một
```

## Quality checklist
- [ ] Each decision names one asset and one version; one reminder at most.

## Guardrails
**Never:** treat silence as approval; approve on the owner's behalf; skip QA after a change.
**Ask first:** shortening a review deadline.

## Example
**Request:** "Duyệt post 1 và poster, post 2 sửa câu mở đầu."
**Response outline:** two approved at v1; post 2 change logged, rewritten as v2, checked, sent back.
