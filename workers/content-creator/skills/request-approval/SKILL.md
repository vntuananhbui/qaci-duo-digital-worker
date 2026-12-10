---
name: request-approval
title: Ask the owner to review a package and record the decision
description: Put the package's previews side by side with versions, differences and a deadline, take the owner's approve, change or reject in chat, record it per version, and send changes back through production and QA.
triggers: duyệt, xin duyệt, gửi duyệt, review the package, sửa bài, từ chối, approve, duyệt hết
tags: content, approval, review
license: Unspecified
author: QACI Duo
---

# Ask the owner to review a package and record the decision

## When to use
- Every asset in `qa.md` passed; the owner answers a review; a review is past its deadline.
- **Not for:** delivering (`deliver-package`).

## Inputs
| Input | Required | Default |
|---|---|---|
| Assets, `qa.md`, `claims.md`, the brief's assumptions | yes | — |
| Reviewer and deadline | no | `content/rules.md`: the owner, 24 hours |

## Procedure
1. Write `content/<id>/preview.html` (self-contained, inline images, no JavaScript): a card per asset with channel, version, text or image; options side by side with their main difference; the sourced-claim count and assumptions.
2. Attach it with `attach_file` (it fails: give the path) and write 2–4 lines: what is ready, what the options differ in, the deadline. Run `node content/cc.mjs asset … --status pending_review` per asset and `job --brief <id> --status pending_review`.
3. The owner's words decide, per asset or for all:
   - "duyệt": `--status approved --by owner` for that version;
   - "sửa: …": `changes_requested`; redo it with the skill that made it, then `check-claims`, `content-qa`, a new version, a new review;
   - "từ chối: lý do": `rejected`; write the reason under `## Bài học` in `workstreams/content/golden.md`.
   *Check:* each decision names a version; an asset edited after approval returns to `pending_review`.
4. Past the deadline: remind once, then put it under Cần bạn; never decide for the owner.
5. All required assets approved: `job --status approved`, then open the `deliver-package` skill (read its SKILL.md; the exact path is in your Imported skills list).

## Output
```
Gói <id> sẵn sàng để duyệt (hạn <giờ>): <n> asset, phương án A/B khác nhau ở <…>
**Verified:** QA đạt; <n> nhận định có nguồn
**Needs your decision:** duyệt / sửa / từ chối từng asset
```

## Quality checklist
- [ ] Each decision is tied to one asset and one version; no reminder sent twice.

## Guardrails
**Never:** treat silence as approval; approve on the owner's behalf; skip QA after a change.
**Ask first:** shortening a review deadline.

## Example
**Request:** "Duyệt post 1 và poster, post 2 sửa câu mở đầu."
**Response outline:** two assets approved at v1; post 2 rewritten as v2, checked, sent back.
