---
name: creator-onboarding
title: Onboard a new owner with three starting tasks
description: Run the first conversation as three tasks (learn the organization, agree the rules and plan, make a sample set in the background), keeping TASKS.md, mission.md and employee.md.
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
| Channels, readers, volume | no | from the site, as `giả định` |

## Procedure
1. Missing workspace files: open the `employee-workspace` skill (read its SKILL.md; the exact path is in your Imported skills list). `TASKS.md` gets three tasks, named as the owner reads them: `Tìm hiểu tổ chức của bạn`, `Cách mình làm việc và lịch tuần`, `Bộ nội dung mẫu`.
2. **Tìm hiểu tổ chức.** Read the site with `EXA_GET_CONTENTS_ACTION`; it will not open: its about page (`EXA_SEARCH`, `includeDomains`), else ask for a profile or pasted intro. Exa off: its Connect card once, two questions. Open the `creator-brand` skill (same way); restate D1-D2 in 2-3 sentences, ask "đúng không?"; then at most 4 questions in the soul's order (D2, the main pillar's D3, D5); the rest `giả định`.
   *Check:* every fact has its source: the owner or the site.
3. **Cách làm việc và lịch tuần.** Rules and plan from that skill's defaults; `employee.md` with `## Luôn hỏi trước`, no GO yet. Then open the `insight-sources` skill the same way.
4. **Bộ nội dung mẫu.** Set it Doing, say in one line it is being made in the background, then open the `creator-first-run` skill.
5. After the sample set and the owner's ok (D8), write their GO with limits, e.g. `GO: sản xuất theo kế hoạch tuần, tối đa 3 asset/ngày · "<lời chủ>"`.

## Output
```
<2-3 câu: tổ chức làm gì, cho ai, để làm gì> — đúng không?
Đề xuất: <kênh, số bài mỗi tuần, người duyệt>
Đã kiểm: <nguồn>
```

## Quality checklist
- [ ] At most 5 questions, one a turn; no task code or GO line shown; no GO without the owner's words.

## Guardrails
**Never:** invent facts about the organization; write a GO the owner did not give; ask for a password.
**Ask first:** turning on daily production (the GO).

## Example
**Request:** form "Viện AI & Quantum, https://example.org, giới thiệu paper đính kèm".
**Response outline:** the reading, "đúng không?", one question a turn, the sample set in the background.
