---
name: creator-first-run
title: Create the single background routine for the sample set
description: Create one run-once routine, Bộ nội dung mẫu, that makes the content direction, 1 sourced post and 1 image in the background.
triggers: bộ nội dung mẫu, sample set, gói mẫu, chạy nền, run in the background, create the first routine
tags: content, onboarding, routine
license: Unspecified
author: QACI Duo
---

# Create the single background routine for the sample set

## When to use
- Onboarding task `Bộ nội dung mẫu`.
- **Not for:** any other routine; the only standing one is the Heartbeat.

## Inputs
| Input | Required | Default |
|---|---|---|
| Organization, website, source | yes | `mission.md`, the profile |
| Readers, language | no | `mission.md`; Vietnamese |

## Procedure
1. Call `trigger_info`. A routine `Bộ nội dung mẫu` or the older `T3 gói mẫu` exists in any state: stop. No `trigger` tool: make it in this chat and say so.
2. Create one: `trigger({action:"create", when:"schedule", name:"Bộ nội dung mẫu", schedule:{type:"once", at:"<next whole minute ≥30 s from now, RFC3339, owner's offset, default +07:00>"}, instructions:"<step 3>"})`.
3. The run cannot see this chat; the instructions carry everything: "Làm Hướng nội dung cho <tổ chức>.\nWork in workerFilesFolder. Organization <tổ chức>, source <link|path>, readers <who>, language <lang>. Read mission.md, brand/brand.md, content/rules.md, content/plan.md, golden.md ## Hiện trạng. Write content/huong-noi-dung.md, every line giả định: hiện trạng (sample size), a positioning, pillars and 3-4 series (skill creator-brand), 10-12 ideas the soul's way, 3 picked, a 4-week pace, assumptions riskiest first. Then 1 sourced post, 1 image from the best idea via skills intake-brief, source-notes, content-direction, write-content, plan-image, check-claims, content-qa (read each SKILL.md; paths in your Imported skills list); node content/cc.mjs preview --brief <id> and preview --file content/huong-noi-dung.md. Deliver and render nothing. Set task Bộ nội dung mẫu Done in TASKS.md with both preview paths; open the creator-first-report skill, which sends it once. Final reply: one Vietnamese line, done or what went wrong and what the owner can do."
   *Check:* source and folder named; nothing delivered, rendered or paid; only `creator-first-report` sends the result.
4. Log it in `log/actions.md`. A finished one stays.

## Output
```
Mình đang làm hướng nội dung, 1 bài và 1 ảnh, khoảng 10 phút nữa gửi bạn.
Đã kiểm: chưa có lịch bộ nội dung mẫu; đã tạo một lịch chạy một lần
```

## Quality checklist
- [ ] Exactly one routine `Bộ nội dung mẫu` (or `T3 gói mẫu`) exists.

## Guardrails
**Never:** create, copy or change another routine; put a secret in the instructions.
**Ask first:** a retry after a failed run.

## Example
**Request:** (The profile was just confirmed.)
**Response outline:** the message above; one routine created, logged.
