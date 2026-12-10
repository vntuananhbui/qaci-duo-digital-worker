---
name: deliver-package
title: Deliver an approved package once
description: Check that a package is Content Ready, then deliver only its approved versions to whoever asked, in chat or in the team folder for another Digital Worker, log it, and never deliver it twice.
triggers: giao gói, bàn giao gói, deliver the package, gửi cho social media marketer, handoff, giao bài đã duyệt
tags: content, handoff, delivery
license: Unspecified
author: QACI Duo
---

# Deliver an approved package once

Delivering is an outside action: in chat the owner's words are the permission; in a routine only inside a GO.

## When to use
- The job is `approved`, or the owner says to deliver.
- **Not for:** publishing; the Social Media Marketer publishes.

## Inputs
| Input | Required | Default |
|---|---|---|
| The approved package, the brief | yes | — |
| Receiver | no | who asked in the brief; the owner by default |

## Procedure
1. **Content Ready**, all of: every required asset exists or the owner dropped it; `qa.md` passed; no open claim, no `[Cần bổ sung`; rights known for every picture, music, voice; nothing confidential; AI label where the rules ask; `approved` on the exact version delivered; a late or over-budget job accepted by the owner. One missing: stop, put it under Cần bạn.
2. `log/actions.md` already has `Đã giao <id> v<n>`: stop.
3. Write `content/<id>/package.md`: assets with version, channel, language, file; main message; claim count and `claims.md`; rights; AI label; the video job id when there is a video.
4. Deliver:
   - the owner: attach the files with `attach_file`, two lines in chat;
   - a Digital Worker: copy the approved files and `package.md` to `teamShareFolder/briefs/<brief-slug>/goi/` and add `Trạng thái: đã giao <ngày> · goi/` to that brief. No team folder in your instructions: deliver to the owner in chat and say so.
   *Check:* only approved versions are copied; drafts stay in your folder.
5. Log `- HH:MM [content] Đã giao <id> v<n> — <nơi>`; run `node content/cc.mjs asset … --status delivered` per asset and `job --brief <id> --status handed_off`.
6. A receiver's problem written in the brief: put it under Cần bạn, or open the `intake-brief` skill (read its SKILL.md; the exact path is in your Imported skills list) for a change.

## Output
```
Đã giao gói <id> v<n> cho <bên nhận>: <n> asset — <nơi>
**Verified:** đủ điều kiện Content Ready; chỉ bản đã duyệt được giao
**Needs your decision:** <phản hồi của bên nhận, hoặc không>
```

## Quality checklist
- [ ] Every condition of step 1 holds; delivered once per version.

## Guardrails
**Never:** publish or schedule a post; deliver an unapproved, rejected or blocked asset; deliver to anyone not in the brief or the rules.
**Ask first:** delivering late or over budget; delivering in a routine without a GO.

## Example
**Request:** "Giao gói paper-ai cho Social Media Marketer."
**Response outline:** checks Content Ready, copies 3 approved assets to briefs/paper-ai/goi/, logs it.
