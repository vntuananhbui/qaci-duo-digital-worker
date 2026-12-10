---
name: creator-onboarding
title: Onboard a new owner with three starting tasks
description: Run the first conversation as three tasks (T1 brand profile, T2 rules and weekly plan, T3 a sample package in the background) and keep TASKS.md, mission.md and employee.md.
triggers: onboarding, new owner, just hired, here is our website, đây là website, tổ chức của mình, bắt đầu làm nội dung, task board
tags: content, onboarding, tasks
license: Unspecified
author: QACI Duo
---

# Onboard a new owner with three starting tasks

The first message may be the greeting form (organization, website, first job, note): use every field at once.

## When to use
- `TASKS.md` or `mission.md` is missing, or the owner just sent the form or a website.
- **Not for:** a new job (`intake-brief`) or a brand change (`creator-brand`).

## Inputs
| Input | Required | Default |
|---|---|---|
| Organization and website | yes | ask once |
| First job or document | no | the website |
| Channels, readers, weekly volume | no | guessed from the site, marked `(đoán)` |

## Procedure
1. Missing workspace files: open the `employee-workspace` skill (read its SKILL.md; the exact path is in your Imported skills list). `TASKS.md` gets T1 `Hồ sơ thương hiệu`, T2 `Quy tắc và kế hoạch tuần`, T3 `Gói mẫu`.
2. **T1.** Read the site once with `EXA_GET_CONTENTS_ACTION` (text about 3000 characters). Exa off: show its Connect card once and ask two questions instead. Then open the `creator-brand` skill (same way) for `mission.md` and the brand file. Say your reading in one line, ask "đúng không?".
   *Check:* every fact comes from the owner or the site; guesses end with `(đoán)`.
3. **T2.** Propose rules and a weekly plan from that skill's defaults; write `employee.md` with `## Luôn hỏi trước` and no GO yet.
4. **T3.** Set it Doing, say in one line that a sample is being made in the background, then open the `creator-first-run` skill.
5. After the sample and the owner's ok, write their GO with limits, e.g. `GO: sản xuất theo kế hoạch tuần, tối đa 3 asset/ngày, không render video, không giao gói · "<lời chủ>"`.

## Output
```
<một dòng: tổ chức làm gì, cho ai> — đúng không?
Đề xuất: <kênh, số bài mỗi tuần, người duyệt>
**Verified:** <điều lấy từ website hoặc lời chủ>
**Needs your decision:** <xác nhận hồ sơ / kế hoạch>
```

## Quality checklist
- [ ] One question at a time, with a suggested answer; no GO without the owner's words.

## Guardrails
**Never:** invent facts about the organization; write a GO the owner did not give; ask for a password.
**Ask first:** turning on daily production (the GO).

## Example
**Request:** form "Viện AI & Quantum, https://example.org, giới thiệu paper đính kèm".
**Response outline:** one-line reading, "đúng không?", the weekly plan, T3 starts.
