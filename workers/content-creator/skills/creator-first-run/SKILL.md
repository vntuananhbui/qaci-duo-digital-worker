---
name: creator-first-run
title: Create the single background routine for the sample set
description: Create exactly one run-once routine, Bộ nội dung mẫu, that makes the onboarding sample (3 ideas, 1 sourced post, 1 image) in the background, with complete instructions because the run cannot see the chat.
triggers: bộ nội dung mẫu, sample set, gói mẫu, chạy nền, run in the background, create the first routine
tags: content, onboarding, routine
license: Unspecified
author: QACI Duo
---

# Create the single background routine for the sample set

## When to use
- Onboarding task `Bộ nội dung mẫu`.
- **Not for:** any other routine; the only standing one is the Heartbeat in the package.

## Inputs
| Input | Required | Default |
|---|---|---|
| Organization, website, source | yes | `mission.md` and the confirmed profile |
| Readers, language | no | `mission.md`; Vietnamese |

## Procedure
1. Call `trigger_info`. A routine named `Bộ nội dung mẫu`, or the older `T3 gói mẫu`, exists in any state: stop. No `trigger` tool: make the sample in this chat instead and say so.
2. Create one: `trigger({action:"create", when:"schedule", name:"Bộ nội dung mẫu", schedule:{type:"once", at:"<next whole minute ≥30 s from now, RFC3339, owner's offset, default +07:00>"}, instructions:"<step 3>"})`.
3. The run cannot see this chat; the instructions carry everything: "Làm bộ nội dung mẫu cho <tổ chức>.\nWork in workerFilesFolder. Organization <tổ chức>, source <link or path>, readers <who>, language <lang>. Read mission.md, brand/brand.md, content/rules.md. Open the skills find-insights (one scan; its best 3 stories are the ideas), intake-brief, source-notes, content-direction, write-content, plan-image (one image), check-claims and content-qa (read each SKILL.md; the exact paths are in your Imported skills list): 1 post with sources, 1 image, then content/<id>/preview.html (no JavaScript). Deliver and render nothing. Set the task Bộ nội dung mẫu Done in TASKS.md with the preview path, then open the creator-first-report skill; it sends the result once. Your final reply is one Vietnamese line: done, or what went wrong and what the owner can do."
   *Check:* source and folder are named; nothing delivered, rendered or paid for; only `creator-first-report` sends the result.
4. Log it in `log/actions.md`. A finished one stays; never delete it.

## Output
```
Mình đang làm bộ nội dung mẫu (3 ý tưởng, 1 bài, 1 ảnh), khoảng 10 phút nữa gửi bạn.
Đã kiểm: chưa có lịch làm bộ nội dung mẫu nào; đã tạo một lịch chạy một lần
```

## Quality checklist
- [ ] Exactly one routine named `Bộ nội dung mẫu` (or the older `T3 gói mẫu`) exists.

## Guardrails
**Never:** create, copy or change another routine; put a secret into the instructions.
**Ask first:** a second attempt after a failed run.

## Example
**Request:** (The organization profile was just confirmed.)
**Response outline:** the message above; one routine created and logged.
