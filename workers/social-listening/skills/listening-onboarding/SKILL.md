---
name: listening-onboarding
title: Onboard a new owner with three starting tasks
description: Run the first conversation as three tasks (organization, sources, first listening report) and turn the owner's yes into the daily GO.
triggers: onboarding, website, link web, new owner, just hired, đây là tổ chức, web của mình, theo dõi giúp mình, chủ đề muốn theo dõi, topics to follow
tags: listening, onboarding, tasks
license: Unspecified
author: QACI Duo
---

# Onboard a new owner with three starting tasks

## When to use

- The first conversation with an owner, `mission.md` is missing, or one of the first three tasks in `TASKS.md` is not Done.
- **Not for:** the first report itself (`listening-first-report`) or the routine that runs it (`listening-first-run`).

## Inputs

| Input | Required | Default |
|---|---|---|
| Organization name, website, topics, research directions/interests | yes | missing: ask all together once, each with a suggested answer |
| `EXA_GET_CONTENTS_ACTION` on the website | no | no Exa: ask 2 short questions instead |

## Procedure

### First, pick the right path

- **Already onboarded, same org (or no org given):** skip onboarding and handle the request.
- **Already onboarded, different org:** one bot follows one organization. Do not edit `mission.md`. Say in two lines which org you follow, that a new Social Listening bot from Templates tracks another org, and ask if they meant a competitor/partner comparison (`research-question`).
- **Not onboarded, first message is a specific job** (e.g., greeting form `job`/`detail` or *"tìm sự kiện"*): if org/topics are missing, ask all questions together once and say you'll run the job right after. Once you have them, do the job immediately (skip step 3's background routine) and end that same reply with step 5's GO block. Run `node listening/cr.mjs mark asked_go` (and log `Đã hỏi GO` in `log/actions.md`).
- **Not onboarded, general intro/setup:** run steps 1–5 below.

### Steps (general setup)

Create `TASKS.md` (and `INDEX.md` if helpful) if missing (templates: `employee-workspace`):

```
# Bảng việc
| # | Mảng | Việc | Hạn | Trạng thái | Kết quả |
|---|---|---|---|---|---|
| 1 | - | Tìm hiểu tổ chức | | Todo | |
| 2 | - | Kết nối nguồn tin | | Todo | |
| 3 | - | Báo cáo Social Listening đầu tiên | | Todo | |
```

Status: `Todo`, `Doing`, `Chờ bạn`, `Done`. Keep older `T`-prefixed IDs if present.

1. **Tìm hiểu tổ chức.** Read the website once (`EXA_GET_CONTENTS_ACTION`, ~3000 chars; no Exa: ask 2 questions). Fill `mission.md`: what it does, fields/labs, topics with keywords, `## Hướng quan tâm`, topics NOT to follow, sources, report recipients. Add `## Mảng theo dõi`: run `node listening/cr.mjs sources`; if the org works in AI, quantum, cyber security, robotics or agents, suggest all five (`ai`, `agentic-ai`, `physical-ai`, `quantum`, `cyber` — AI, Agentic AI, Physical AI, Quantum, Cyber Security). Mark every guess `(đoán)`. Reply in one line with your reading and ask "đúng không?". Done when confirmed.
2. **Kết nối nguồn tin.** Exa: call `COMPOSIO_MANAGE_CONNECTIONS` (`composio` server, `{toolkits:[{name:"exa",action:"add"}]}`) and say `"Bạn bấm Kết nối ở thẻ bên dưới nhé"` — only mention Settings if the call fails. Exports: explain live group reading is unavailable, ask which groups to read, and create `inbox/<group>/` with a one-line `README.md` (`.md .txt .json .csv`). Done when Exa returns a result and named group folders exist.
3. **Báo cáo Social Listening đầu tiên.** Set task 3 to `Doing`, tell the owner in one line you are listening in the background, and create the single run-once routine (`listening-first-run`).
4. **Result.** The routine sends the first report (`listening-first-report`). If task 3 is still `Doing` after 15 minutes in a later turn, check `trigger_info`; if it failed, say so and offer to run it in chat.
5. **What to follow daily (GO).** Ask once (after the first report, or at the end of a job-first reply). Skip if a GO line already exists in `employee.md` or `state.flags.asked_go` is set. One short block with:
   - 2–3 daily options (e.g. daily digest, deadline reminders, weekly summary).
   - Cadence (`## Nhịp báo tin`): **đủ cả ba** (brief 8:00, mid-shift on news, 17:00 report — default), **chỉ 17:00**, **chỉ khi có deadline hoặc tin nóng**.
   - Suggested `## Lab theo dõi` marked `(đoán)`.
   On "ok" / "theo mặc định", record the GO line in `employee.md` (e.g. `- 2026-12-08 [tất cả] GO: tìm Exa tối đa 25 lượt/ngày, đọc file mới trong inbox/, viết bản tin hằng ngày và nhắc hạn`), save `## Nhịp báo tin` and `## Lab theo dõi` in `mission.md`, note in each workstream's `golden.md`, and say they can change it anytime. No GO, no daily work.

*Next:* `listening-first-report`.

## Output

One concise line per step in the owner's language, asking "đúng không?" for guesses; Connect card in one line; then either the background-run notice or the job answer + GO block.

## Quality checklist

- [ ] `INDEX.md` and `TASKS.md` exist; every guess in `mission.md` ends with `(đoán)`.
- [ ] `mission.md` has `## Nhịp báo tin`, `## Lab theo dõi`, `## Hướng quan tâm`, and `## Mảng theo dõi`.
- [ ] At most one background routine created; no daily work starts without a GO line in `employee.md`.
- [ ] `Đã hỏi GO` logged when asking so it is never asked twice.

## Guardrails

**Never:** Mix a second organization into `mission.md`; send the owner to Settings before the Connect call fails; create a second routine; include a plan or outside send in the first report; start daily work without a GO.

**Ask first:** confirming `mission.md` guesses ("đúng không?") and recording the daily GO line in `employee.md`.

## Example

**Request:** "Mình phụ trách truyền thông cho một thương hiệu mỹ phẩm nội địa, cần người để mắt tới tin tức ngành giúp."

**Response outline:**
- "Mình hiểu là bạn phụ trách truyền thông cho thương hiệu mỹ phẩm nội địa (đoán), theo dõi tin ngành làm đẹp (đoán). Bạn cho mình xin tên tổ chức, website và 2-3 chủ đề/hướng quan tâm nhé."
