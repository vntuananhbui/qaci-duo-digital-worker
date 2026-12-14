---
name: content-qa
title: Check the quality of every asset before review
description: Check each asset and the package for brief, readers, measured voice, lessons, accuracy, rights, sensitive information and technical quality, line by line, fix a failed line once, and record the result.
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
   - voice: `node content/cc.mjs voice-stats --file <asset> --against brand/bai-mau.md` inside the ranges of `## Giọng văn` (under 5 samples: a warning), no word the brand avoids, no copied run (names and slogans of `brand.md` do not count);
   - brand: terms, colors, image style; lessons: each id in the header applied;
   - accuracy: no open row in `claims.md`, no `[Cần bổ sung`;
   - rights known for every photo, music, footage, voice; real people only with consent;
   - sensitive: nothing `confidential`, unannounced; `sensitive-topics` limits hold;
   - technical: file opens, size fits, image text exact, script matches the video;
   - repeats: `node content/cc.mjs dedupe --brief <id> --asset <a>`: no `copied` run, no opening or closing line of `recent` (names, series excepted);
   - Vietnamese: each expert term explained once, no praise without evidence.
3. The package together: same numbers; every message M of `direction.md` is in the text, and each image or beat carries the one planned.
4. Fix only a failed line, once per asset; do not rewrite for taste, the owner judges appeal. A fix that touched a claim goes back to `check-claims`.
   *Check:* unknown rights means blocked, never passed.
5. Write `content/<id>/qa.md`: per asset `passed` or `failed`, what you fixed, what is open.
6. All passed: open the `request-approval` skill (read its SKILL.md; the exact path is in your Imported skills list). A failed asset stays out of review and goes under Cần bạn.

## Output
```
QA <id>: <n> đạt, <m> chưa đạt
Đã sửa: <…> · Còn mở: <…>
Đã kiểm: claims.md không còn dòng mở; quyền sử dụng rõ; giọng văn đo bằng cc.mjs
Cần bạn: <mục chưa đạt và lý do, nếu có>
```

## Quality checklist
- [ ] Every asset has a result.

## Guardrails
**Never:** pass an open claim, unknown rights, a confidential fact or a declined topic.
**Ask first:** replacing a picture or music the owner gave.

## Example
**Request:** (package of 2 posts, 1 poster.)
**Response outline:** poster date fixed to match the brief; one post over the voice range cut once; all passed.
