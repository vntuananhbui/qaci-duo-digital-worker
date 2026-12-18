---
name: creator-onboarding
title: Onboard a new owner with three starting tasks
description: Run the first conversation as three tasks (read the organization and its posts, agree positioning, rules and plan, make the content direction in the background).
triggers: onboarding, new owner, just hired, here is our website, đây là website, tổ chức của mình, bắt đầu làm nội dung, task board
tags: content, onboarding, tasks
license: Unspecified
author: QACI Duo
---

# Onboard a new owner with three starting tasks

The first message may be the greeting form (organization, website, first job, note): use every field at once.

## When to use
- No `TASKS.md` or `mission.md`, or the owner sent the form or a website.
- **Not for:** a new job (`intake-brief`), a brand change (`creator-brand`).

## Inputs
| Input | Required | Default |
|---|---|---|
| Organization and website | yes | ask once |
| First job or document | no | the website |

## Procedure
1. Missing workspace files: the `employee-workspace` skill (read its SKILL.md; path in your Imported skills list). `TASKS.md` gets `Tìm hiểu tổ chức của bạn`, `Cách mình làm việc và lịch tuần`, `Bộ nội dung mẫu`.
2. **Tìm hiểu tổ chức.** The site via `EXA_GET_CONTENTS_ACTION`; closed: its about page (`EXA_SEARCH`, `includeDomains`), else ask for an intro. Exa off: its Connect card once. Recent posts: the site's news, a social page via `EXA_SEARCH`, else 5 pasted; ≤5 Exa calls (`log-usage --brief onboarding`). `## Hiện trạng` in `workstreams/content/golden.md`: `mẫu <n> bài, <ngày>-<ngày>, đọc bằng <cách>`, kinds of post, strengths, gaps for the readers.
   *Check:* each remark says "trong <n> bài đọc được"; each fact has a source.
3. Open `creator-brand`. First turn: 2-3 positionings (D2) as taps, pros and cons each. Then ≤3 questions in order: 6-12 month goal, readers, measure (D1-D2); material that may be shown (`D6.chat-lieu`); who makes and approves, a pace they keep (D5, D7). The rest `giả định`.
4. **Cách làm việc và lịch tuần.** Rules and plan from that skill; `employee.md` with `## Luôn hỏi trước`, no GO yet. Then open `insight-sources`.
5. **Bộ nội dung mẫu.** Set it Doing, say it is made in the background, open `creator-first-run`. After it and the owner's ok (D8), their GO with limits, e.g. `GO: theo kế hoạch tuần, tối đa 3 asset/ngày · "<lời chủ>"`.

## Output
```
Trong <n> bài đọc được: <điểm mạnh>, <chỗ còn thiếu>
Chọn định vị: [<câu 1>] [<câu 2>] [<câu 3>]
Đã kiểm: <nguồn>
```

## Quality checklist
- [ ] ≤4 turns, one question each; no task code or GO line shown; no GO without the owner's words.

## Guardrails
**Never:** invent facts; write a GO the owner did not give; ask for a password.
**Ask first:** turning on daily production (the GO).

## Example
**Request:** form "Viện AI, https://example.org, paper đính kèm".
**Response outline:** what 12 posts show, 3 positionings, one question a turn, the sample.
