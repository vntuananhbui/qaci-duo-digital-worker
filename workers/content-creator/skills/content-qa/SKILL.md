---
name: content-qa
title: Check the quality of every asset before review
description: Check each asset and the package as a whole for brief, readers, brand, accuracy, appeal, rights, sensitive information and technical quality, fix small faults, and record the result.
triggers: kiểm tra chất lượng, content qa, qa gói, rà soát bài, check before review
tags: content, quality, qa
license: Unspecified
author: QACI Duo
---

# Check the quality of every asset before review

## When to use
- After `check-claims`, and after every edit.
- **Not for:** finding sources (`check-claims`).

## Inputs
| Input | Required | Default |
|---|---|---|
| Assets, `claims.md`, the brief, `brand/brand.md`, `content/rules.md` | yes | — |

## Procedure
1. Run `node content/cc.mjs job --brief <id> --status qa`.
2. Check each asset:
   - brief: asset, channel, language, length;
   - readers: words and depth fit them;
   - brand: voice, terms, colors, image style;
   - accuracy: no open row in `claims.md`, no `[Cần bổ sung`;
   - appeal: a hook in the first line or two;
   - rights: known right to use every photo, music, footage, voice; real people only with consent in the rules;
   - sensitive: nothing `confidential` or not yet announced;
   - technical: file opens, size and ratio fit the channel, text on images exact, script matches the video;
   - repeats: not the same as an earlier asset in `content/`.
3. The package together: same message and numbers across assets.
4. Fix what you can, at most twice per asset; a fix that touched a claim goes back to `check-claims`.
   *Check:* unknown rights means blocked, never passed.
5. Write `content/<id>/qa.md`: per asset `passed` or `failed`, what you fixed, what is open.
6. All passed: open the `request-approval` skill (read its SKILL.md; the exact path is in your Imported skills list). A failed asset stays out of review and goes under Cần bạn.

## Output
```
QA <id>: <n> đạt, <m> chưa đạt
Đã sửa: <…> · Còn mở: <…>
**Verified:** claims.md không còn dòng mở; quyền sử dụng rõ cho mọi media
**Needs your decision:** <asset chưa đạt và lý do, hoặc không>
```

## Quality checklist
- [ ] Every asset has a result.

## Guardrails
**Never:** pass an asset with an open claim, unknown rights or a confidential fact.
**Ask first:** replacing a picture or music the owner gave.

## Example
**Request:** (package of 2 posts, 1 poster.)
**Response outline:** poster date fixed to match the brief, one post cut to 180 words, all passed.
