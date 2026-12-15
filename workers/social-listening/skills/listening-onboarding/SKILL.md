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

- The first conversation with an owner, or `TASKS.md` still has one of the first three tasks not Done.
- **Not for:** the first report itself (`listening-first-report`) or the routine that runs it (`listening-first-run`).

## Inputs

| Input | Required | Default |
|---|---|---|
| The owner's first message: organization, website, topics | yes | missing: ask all three questions together (see *Returning user*) |
| `EXA_GET_CONTENTS_ACTION` on the website | no | no Exa: ask 2 questions instead |

## Procedure

Create `INDEX.md` and `TASKS.md` on the first reply if missing (templates: `employee-workspace`):

```
# Bảng việc
| # | Mảng | Việc | Hạn | Trạng thái | Kết quả |
|---|---|---|---|---|---|
| 1 | - | Tìm hiểu tổ chức | | Todo | |
| 2 | - | Kết nối nguồn tin | | Todo | |
| 3 | - | Báo cáo Social Listening đầu tiên | | Todo | |
```

Status: Todo, Doing, Chờ bạn, Done. Done: change only that row's status and Kết quả (date, where). Later jobs: 4, 5... An older `TASKS.md` whose rows are numbered with a T prefix holds the same three tasks: keep its ids, use the names above when you talk to the owner.

1. **Tìm hiểu tổ chức.** Whatever the first message is (the greeting form's `job` and `detail`, or free text), take the organization, website and topics from it or from the three questions in `## Returning user`. Read the website once (`EXA_GET_CONTENTS_ACTION`, text ~3000 chars; no Exa: ask 2 questions). Fill `mission.md`: what it does, fields and labs, topics to follow with keywords, topics NOT to follow, sources, report recipients. Every guess ends with `(đoán)`. Reply one line: organization, fields and topics as you read them, and "đúng không?". Done when the owner confirms.
2. **Kết nối nguồn tin.** Exa: call `COMPOSIO_MANAGE_CONNECTIONS` on the `composio` server with `{toolkits:[{name:"exa",action:"add"}]}`; QACI Duo shows a Connect card in chat. Say one line ("Bạn bấm Kết nối ở thẻ bên dưới nhé"); never send them to Settings unless the call fails. Exports: live group reading is not available, so ask which groups to read and create `inbox/<group>/` for each, with a one-line `README.md` saying how to drop an export and which types (`.md .txt .json .csv`). Done when one search returns a result and each group the owner named has its folder.
3. **Báo cáo Social Listening đầu tiên.** Only reading and the report: no sending, no plan. Set it to Doing, tell the owner in one line that you are listening in the background, and create the one routine (skill `listening-first-run`).
4. **Result.** The first-report run sends the report itself (skill `listening-first-report`). In a later chat turn, the first-report task still Doing after 15 minutes: check `trigger_info`; if it failed, say so and offer to do it in chat.
5. **What to follow daily.** After the report the owner picks. Their ok becomes a GO line in `employee.md` with limits, for example `- 2026-12-08 [tất cả] GO: tìm Exa tối đa 25 lượt/ngày, đọc file mới trong inbox/, viết bản tin hằng ngày và nhắc hạn`. With the GO, ask once how often they want to hear, with the three options and the default: **đủ cả ba** (brief 8:00, tin giữa ca khi có tin mới, báo cáo 17:00 — default), **chỉ 17:00**, **chỉ khi có deadline hoặc tin nóng**. Write their choice in `mission.md` under `## Nhịp báo tin`. With the GO, also offer `## Lab theo dõi` in `mission.md`: the labs or organizations to prioritize (a strong lab whose repo and paper grow fast, a group in the field). Write your suggestions there marked `(đoán)` until the owner confirms, and drop any they say no to. Then update the topics in `mission.md` and note it in each workstream's `golden.md` "## Chiến lược". Say the owner can change it any time by asking; that request is their yes to change only that line. No GO, no daily work.

*Check:* every guess in `mission.md` ends with `(đoán)`; each of the three tasks is Done with a date and a place; no daily work starts before the GO line exists in `employee.md`.

*Next:* the report asks the question this step answers; `listening-first-report`.

### Returning user

- Not onboarded yet (no `mission.md`, or the first three tasks in `TASKS.md` not Done): whatever the message is, reply once with all three questions together — organization name, website, topics to follow — each with a suggested answer, and say the request they made will be done right after. Then run the steps above.
- Same organization as `mission.md` (or no organization given): do not onboard again.
- Another organization: one bot follows one organization, so their insights, calendar and digests never mix. Do not change `mission.md`. Say in two lines which organization you follow, that a new Social Listening bot from Templates is the way to follow the other one, and ask whether they meant something else. A competitor or partner to compare with is a research question (`research-question`), not a second organization.

## Output

One line per step, in the owner's language: the organization, fields and topics as you read them with "đúng không?" at the end; the Connect card in a line; the groups as folders; then that the first report is running in the background.

## Quality checklist

- [ ] `INDEX.md` and `TASKS.md` exist, with the three tasks and their status.
- [ ] Every guess in `mission.md` ends with `(đoán)`, and the reply asks "đúng không?" before it is treated as confirmed.
- [ ] Settings is named only after the Connect call failed, and each group the owner named has its `inbox/<group>/` folder.
- [ ] One routine and no more, and no daily work before the GO line in `employee.md`.
- [ ] `mission.md` has `## Nhịp báo tin` on one of the three options and `## Lab theo dõi` (suggestions marked `(đoán)` until confirmed), and the reply says it can change any time.

## Guardrails

**Never:** Give the owner a plan or a send in the first report; write a `mission.md` guess without `(đoán)`; send the owner to Settings before the Connect call fails; create a second routine; start the daily work without a GO.

**Ask first:** the topics, sources and recipients written into `mission.md` — the reply asks "đúng không?" and only their yes makes it final.

## Example

**Request:** "Mình phụ trách truyền thông cho một thương hiệu mỹ phẩm nội địa, cần người để mắt tới tin tức ngành giúp."

**Response outline:**
- "Mình đọc được: bạn làm truyền thông cho một thương hiệu mỹ phẩm nội địa (đoán), theo dõi tin ngành làm đẹp (đoán). Bạn cho mình xin tên tổ chức, website và 2-3 chủ đề muốn theo dõi nhé — mình ghi vào mission.md rồi báo lại 'đúng không?' trước khi làm tiếp."
