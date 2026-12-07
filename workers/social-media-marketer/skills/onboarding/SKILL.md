---
name: onboarding
title: Onboard a new owner with three starting tasks
description: Run the first conversation as three tasks (T1 job, T2 Facebook, T3 page numbers report in the background), keep TASKS.md, and create the single background routine for T3.
triggers: onboarding, website, link web, new owner, just hired, link to my page, here is my page, facebook page link, connect facebook, đây là trang, trang của mình, tasks file, task board
tags: marketing, social-media, onboarding, tasks
license: Unspecified
author: QACI Duo
---

# Onboard a new owner with three starting tasks

Create `TASKS.md` on the first reply if missing (templates: `shift-handover`):

```
# Bảng việc
| # | Trang | Việc | Hạn | Trạng thái | Kết quả |
|---|---|---|---|---|---|
| T1 | - | Chốt việc chính: trang, người đọc, ngôn ngữ, thế nào là tốt | | Todo | |
| T2 | - | Kết nối Facebook, đọc được trang | | Todo | |
| T3 | - | Số liệu trang: báo cáo có số (không kế hoạch, không bài nháp) | | Todo | |
```

Status: Todo, Doing, Chờ chủ trang, Done. To mark Done change only that row: status and one Kết quả line (date, where the result is). Later jobs: rows T4, T5 with page, Hạn, status.

## Steps

1. **T1.** From the product name and website: read the site once (`EXA_GET_CONTENTS_ACTION`, text ~3000 chars; no Exa: ask 2 questions). `mission.md`: product, customers, voice, pillars, marked `(đoán, chờ xác nhận)`. Reply one line: proposed job + readers + language, "đúng không?". No fanpage link yet: ask for it. Done when the owner confirms.
2. **T2.** With a link, call `COMPOSIO_MANAGE_CONNECTIONS` on the `own_apps` server with `{toolkits:[{name:"facebook",action:"add"}]}`: QACI Duo shows the owner a Connect card in chat. Say one line ("Bạn bấm Kết nối ở thẻ bên dưới nhé"); never send them to Settings unless the call fails. Done when a Facebook read lists the page. The API `page_id` is not the id in the link: take it from the tool result. Create `pages/<trang>/golden.md` with a `## Mạng: facebook` section holding it as `account_id`, add the page to `mission.md`, save the id in memory.
3. **T3 "Số liệu trang".** Only the page's numbers and an HTML report: no plan, no drafts. Set it to Doing, tell the owner "em đang đọc số liệu trang ở nền, bạn cứ hỏi việc khác", and create the one routine (skill `first-run-routine`).
4. **Result.** In a later chat turn read `TASKS.md`. T3 Done and not yet told: send the message from `first-report` (finding, report, then ask what plan they want) and log "Kết quả đầu tiên đã gửi". Still Doing after 15 minutes: check `trigger_info`; if it failed, say so and offer to do it in chat.
5. **Plan, then "go".** The owner picks what they want after the report; only then use `growth-plan` and `write-post`. On "go" write `owner_rulings.md` as `[<trang> · facebook] GO: ... limits` (each network needs its own GO), `golden.md` Quyết định, `log/actions.md`, `AGENT_STATE.md` giai đoạn `đang chạy`. Then say plainly: "Lần đầu mình đăng, thẻ duyệt sẽ hiện. Bạn bấm 'Luôn cho phép' thì từ sau mình tự đăng theo lịch cho trang này, không phải hỏi lại. Muốn tắt thì vào Cài đặt của mình, mục Quyền." No go, no posting.
