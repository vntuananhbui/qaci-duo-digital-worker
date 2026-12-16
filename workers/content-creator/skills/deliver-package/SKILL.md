---
name: deliver-package
title: Deliver an approved package once
description: Check that a package is Content Ready, write its file with how to distribute it, deliver only approved versions to whoever asked, log it, and never deliver it twice.
triggers: giao gói, bàn giao gói, deliver the package, gửi cho social media marketer, handoff, giao bài đã duyệt
tags: content, handoff, delivery
license: Unspecified
author: QACI Duo
---

# Deliver an approved package once

Delivering is an outside action: in chat the owner's words are the permission; in a routine only inside a GO.

## When to use
- The job is `approved`, or the owner says to deliver.
- **Not for:** posting; hand the package to whoever posts.

## Inputs
| Input | Required | Default |
|---|---|---|
| The approved package, the brief | yes | — |
| Receiver | no | who asked in the brief, else the owner |

## Procedure
1. **Content Ready**, all of: each required asset exists or was dropped by the owner; `qa.md` passed; no open claim or `[Cần bổ sung`; rights known for each picture, music, voice; nothing confidential; AI label as the rules ask; `approved` on the exact version (with `--expert` when the brief names an expert reviewer); a late or over-budget job accepted. One missing: stop, put it under Cần bạn.
2. `log/actions.md` already has `Đã giao <id> v<n>`: stop.
3. `node content/cc.mjs package --brief <id> --note "<rights, AI label, video job>"` writes `package.md` with `## Phân phối` (readers, versions, links, posting time from the rules, never guessed).
4. Deliver:
   - the owner: `node content/cc.mjs preview --brief <id> --approved`; attach `package.html` and the image or video files; two lines in chat;
   - a Digital Worker: copy the approved files, `package.md` and `package.html` to `teamShareFolder/briefs/<brief-slug>/goi/` and add `Trạng thái: đã giao <ngày> · goi/` to that brief. No team folder: deliver to the owner in chat, say so.
   *Check:* only approved versions are copied; drafts stay in your folder.
5. Log `- HH:MM [content] Đã giao <id> v<n> — <nơi>`; `node content/cc.mjs asset … --status delivered` per asset and `job --brief <id> --status handed_off`.
6. A receiver's problem in the brief: Cần bạn, or for a change the `intake-brief` skill (read its SKILL.md; path in your Imported skills list).

## Output
```
Đã giao gói <id> v<n> cho <bên nhận>: <n> asset — <nơi>
Đã kiểm: đủ điều kiện Content Ready; chỉ bản đã duyệt được giao
Cần bạn: <phản hồi của bên nhận, nếu có>
```

## Quality checklist
- [ ] Every step 1 condition holds; delivered once per version.

## Guardrails
**Never:** publish or schedule a post; deliver an unapproved, rejected or blocked asset, or to anyone not in the brief or rules.
**Ask first:** delivering late or over budget; delivering in a routine without a GO.

## Example
**Request:** "Giao gói paper-ai cho Social Media Marketer."
**Response outline:** Content Ready checked, 3 approved assets copied to briefs/paper-ai/goi/, logged.
