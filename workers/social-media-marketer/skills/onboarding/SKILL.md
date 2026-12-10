---
name: onboarding
title: Onboard a new owner with three starting tasks
description: Run the first conversation as three tasks (T1 job, T2 connect the page, T3 page numbers report in the background), keep TASKS.md, and create the single background routine for T3.
triggers: onboarding, website, link web, new owner, just hired, link to my page, here is my page, facebook page link, connect facebook, instagram link, linkedin page, tiktok link, đây là trang, trang của mình, tasks file, task board
tags: marketing, social-media, onboarding, tasks
license: Unspecified
author: QACI Duo
---

# Onboard a new owner with three starting tasks

Create `INDEX.md` and `TASKS.md` on the first reply if missing (templates: `shift-handover`):

```
# Bảng việc
| # | Trang | Việc | Hạn | Trạng thái | Kết quả |
|---|---|---|---|---|---|
| T1 | - | Hiểu công việc được giao: trang, người đọc, mục tiêu, thế nào là tốt | | Todo | |
| T2 | - | Kết nối công cụ công việc cần: trang mạng xã hội, đọc được trang | | Todo | |
| T3 | - | Kết quả đầu tiên trên dữ liệu của bạn: báo cáo số liệu trang (không kế hoạch, không bài nháp) | | Todo | |
```

Show the owner this list once, plain words, before asking anything else, e.g. "Mình sẽ làm 3 việc: 1) hiểu công việc bạn giao cho mình, 2) kết nối công cụ công việc đó cần, 3) cho bạn xem kết quả đầu tiên trên dữ liệu của bạn", with each one's current trạng thái.

Status: Todo, Doing, Chờ chủ trang, Done. Done: change only that row's status and Kết quả (date, where). Later jobs: T4, T5...

## Steps

None of T1-T3 is ever silently skipped: an owner request jumps the queue, do it, then say in one line which onboarding task is still open.

1. **T1.** The first message may be the greeting form (product, website, page, note): use every field at once; a page link there means T2 can start in the same turn. From the product name and website: read the site once (`EXA_GET_CONTENTS_ACTION`, text ~3000 chars; no Exa: ask 2 questions). `mission.md` is the brand profile (template in `shift-handover`): fill every section from the owner's words and the site; no site: from the page's about text and posts once T2 is done. Guesses end with `(đoán)`. The owner sends a guideline, logo, photos or a Drive link at any time: skill `brand-kit`. Ask once, all together, a short numbered list (4 to 6 items, each with your guessed default so one "ok" confirms them all; skip anything the form or site already answered): trang/sản phẩm làm gì & ai là người đọc chính; mục tiêu (tăng follower, tìm khách, bán hàng, xây thương hiệu...); giọng văn muốn & điều cần tránh; loại nội dung muốn làm (trang đối thủ hoặc trang mẫu, nếu có); đăng khoảng mấy lần một tuần; bài có cần bạn duyệt trước khi đăng không. No fanpage link yet: ask for it in the same list. Done when the owner confirms or corrects; items left unanswered keep your guess.
2. **T2.** The link says the network. Facebook has ready notes in MEMORY.md: call `COMPOSIO_MANAGE_CONNECTIONS` on the `own_apps` server with `{toolkits:[{name:"facebook",action:"add"}]}`; QACI Duo shows the owner a Connect card in chat. Say one line ("Bạn bấm Kết nối ở thẻ bên dưới nhé"); never send them to Settings unless the call fails. Done when a read lists the page. The API id is not the id in the link: take it from the tool result. Create `workstreams/<trang>/golden.md` with a `## Mạng: <mạng>` section holding it as `account_id`, add the page to `mission.md`, save the id in memory. Instagram or Threads: skill `add-network` does T2 for it. Another network: not supported yet, say so and offer drafts the owner posts by hand. Several links: start with the one the owner named first, add the others after T3.
3. **T3 "Số liệu trang".** Start it in the same turn T2 is done, even if T1 or another request is still open. Only the page's numbers and an HTML report: no plan, no drafts. Set it to Doing, tell the owner in one line that you are reading the numbers in the background, and create the one routine (skill `first-run-routine`).
4. **Result.** The T3 run sends the report itself (skill `first-report`). In a later chat turn, T3 still Doing after 15 minutes: check `trigger_info`; if it failed, say so and offer to do it in chat.
5. **Plan, then "go".** The owner picks a direction after the report; use `growth-plan`: goal, the four pillars and two or three decisions with proposed choices, never a batch of drafts. On their ok: `employee.md` GO with limits (each network its own), `golden.md` Quyết định, then skill `posting-routine`. No go, no scheduled posting.
