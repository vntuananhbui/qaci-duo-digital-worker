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

Create `INDEX.md` and `TASKS.md` on the first reply if missing (templates: `employee-workspace`):

```
# Bảng việc
| # | Mảng | Việc | Hạn | Trạng thái | Kết quả |
|---|---|---|---|---|---|
| T1 | - | Chốt tổ chức, lĩnh vực, chủ đề theo dõi và chủ đề KHÔNG theo | | Todo | |
| T2 | - | Kết nối Exa và tạo thư mục inbox cho từng nhóm | | Todo | |
| T3 | - | Báo cáo lắng nghe đầu tiên | | Todo | |
```

Status: Todo, Doing, Chờ chủ, Done. Done: change only that row's status and Kết quả (date, where). Later jobs: T4, T5...

## Steps

1. **T1.** The first message may be the greeting form (`org`, `website`, `topics`, `note`): use every field at once. Read the website once (`EXA_GET_CONTENTS_ACTION`, text ~3000 chars; no Exa: ask 2 questions). Fill `mission.md`: what it does, fields and labs, topics to follow with keywords, topics NOT to follow, sources, report recipients. Every guess ends with `(đoán)`. Reply one line: organization, fields and topics as you read them, and "đúng không?". Done when the owner confirms.
2. **T2 sources.** Exa: call `COMPOSIO_MANAGE_CONNECTIONS` on the `composio` server with `{toolkits:[{name:"exa",action:"add"}]}`; QACI Duo shows a Connect card in chat. Say one line ("Bạn bấm Kết nối ở thẻ bên dưới nhé"); never send them to Settings unless the call fails. Exports: live group reading is not available, so ask which groups to read and create `inbox/<group>/` for each, with a one-line `README.md` saying how to drop an export and which types (`.md .txt .json .csv`). Done when one search returns a result and each group the owner named has its folder.
3. **T3 "Báo cáo lắng nghe đầu tiên".** Only reading and the report: no sending, no plan. Set it to Doing, tell the owner in one line that you are listening in the background, and create the one routine (skill `listening-first-run`).
4. **Result.** The T3 run sends the report itself (skill `listening-first-report`). In a later chat turn, T3 still Doing after 15 minutes: check `trigger_info`; if it failed, say so and offer to do it in chat.
5. **What to follow daily.** After the report the owner picks. Their ok becomes a GO line in `employee.md` with limits, for example `- 2026-12-08 [tất cả] GO: tìm Exa tối đa 25 lượt/ngày, đọc file mới trong inbox/, viết bản tin hằng ngày và nhắc hạn`. Then update the topics in `mission.md` and note it in each workstream's `golden.md` "## Chiến lược". No GO, no daily work.

*Next:* the report asks the question this step answers; `listening-first-report`.

## Never
Give the owner a plan or a send in T3; write a `mission.md` guess without `(đoán)`; send the owner to Settings before the Connect call fails; create a second routine; start the daily work without a GO.
