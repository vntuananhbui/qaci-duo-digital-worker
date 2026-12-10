---
name: creator-first-run
title: Create the single background routine for the sample package
description: Create exactly one run-once routine that makes onboarding task T3, a sample content package, in the background, with complete instructions because the run cannot see the chat.
triggers: sample package, gói mẫu, chạy nền, run in the background, t3 routine, create the first routine
tags: content, onboarding, routine
license: Unspecified
author: QACI Duo
---

# Create the single background routine for the sample package

## When to use
- Onboarding task T3.
- **Not for:** any other routine; the only standing one is the Heartbeat in the package.

## Inputs
| Input | Required | Default |
|---|---|---|
| Organization, website, source | yes | `mission.md` and T1 |
| Readers, language | no | `mission.md`; Vietnamese |

## Procedure
1. Call `trigger_info`. `T3 gói mẫu` exists in any state: stop. No `trigger` tool: make the sample in this chat instead and say so.
2. Create one: `trigger({action:"create", when:"schedule", name:"T3 gói mẫu", schedule:{type:"once", at:"<next whole minute ≥30 s from now, RFC3339, owner's offset, default +07:00>"}, instructions:"<step 3>"})`.
3. The run cannot see this chat; the instructions carry everything: "Làm gói nội dung mẫu cho <tổ chức>.\nWork in workerFilesFolder. T3 for <tổ chức>, source <link or path>, readers <who>, language <lang>. Read mission.md, brand/brand.md, content/rules.md. Open the skills intake-brief, source-notes, content-direction, write-content, design-image (one image), check-claims and content-qa in turn (read each SKILL.md; the exact paths are in your Imported skills list): 3 ideas, 1 post with sources, 1 image, then content/<id>/preview.html (self-contained, no JavaScript). Deliver, publish and render nothing. Set T3 Done in TASKS.md with the preview path, open the creator-first-report skill, then log '- HH:MM [content] Kết quả đầu tiên đã gửi'. Reply in plain Vietnamese; on failure one line: what went wrong, what the owner can do."
   *Check:* source and folder are named; nothing sends, publishes or spends.
4. Log it in `log/actions.md`. A finished `once` routine stays; never delete it.

## Output
```
Mình đang làm gói mẫu ở nền, khoảng 10 phút nữa gửi bạn.
**Verified:** trigger_info: chưa có T3; đã tạo 1 routine once
**Needs your decision:** không
```

## Quality checklist
- [ ] Exactly one `T3 gói mẫu` exists.

## Guardrails
**Never:** create, copy or change another routine; put a secret into the instructions.
**Ask first:** a second attempt after a failed run.

## Example
**Request:** (T3 starts after the profile is confirmed.)
**Response outline:** the message above; one routine created and logged.
