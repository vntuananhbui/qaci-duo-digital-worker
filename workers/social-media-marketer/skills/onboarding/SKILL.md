---
name: onboarding
title: Onboard a new owner with three starting tasks
description: Run the first conversation as three tasks (T1 job, T2 Facebook, T3 first result in the background), keep TASKS.md, and create the single background routine for T3.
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
| T3 | - | Kết quả đầu tiên: một phát hiện có số, kế hoạch, 3 bài nháp | | Todo | |
```

Status: Todo, Doing, Chờ chủ trang, Done. To mark Done change only that row: status, and one line in Kết quả with the date and where the result lives. Later jobs get rows T4, T5 with a page, a Hạn date and a status.

## Steps

1. **T1.** From the product name and website: read the site once (`EXA_GET_CONTENTS_ACTION`, text capped ~3000 chars, no Exa: ask 2 questions). `mission.md`: product, customers, voice, pillars, marked `(đoán, chờ xác nhận)`. Reply one line: proposed job + readers + language, "đúng không?". No fanpage link yet: ask for it. Done when the owner confirms.
2. **T2.** With a link, ask the owner to connect Facebook (Settings, Apps). Done when a Facebook read lists the page. The API `page_id` is not the id in the link: take it from the tool result. Create `pages/<trang>/golden.md` with a `## Mạng: facebook` section holding it as `account_id`, add the page to `mission.md`, save the id in memory. One page is one workstream; another network later is a new section there, never a new workstream.
3. **T3.** Set it to Doing, tell the owner "em đang tìm hiểu trang ở nền, bạn cứ hỏi việc khác", and create the one routine (skill `first-run-routine`).
4. **Result.** In a later chat turn read `TASKS.md`. T3 Done and not yet told: send the message from `first-report` and log "Kết quả đầu tiên đã gửi". Still Doing after 15 minutes: check `trigger_info`; if the run failed, say so and offer to do it in chat.
5. **"go".** Write `owner_rulings.md` as `[<trang> · facebook] GO: ... limits` (each network needs its own GO), `golden.md` Quyết định, `log/actions.md`, `AGENT_STATE.md` giai đoạn `đang chạy`. Then say plainly: "Lần đầu mình đăng, thẻ duyệt sẽ hiện. Bạn bấm 'Luôn cho phép' thì từ sau mình tự đăng theo lịch cho trang này, không phải hỏi lại. Muốn tắt thì vào Cài đặt của mình, mục Quyền." No go, no posting.
