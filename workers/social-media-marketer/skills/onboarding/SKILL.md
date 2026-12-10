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

Create `INDEX.md` and `TASKS.md` on the first reply if missing (templates: `shift-handover`). Copy this table word for word, Mô tả included: it holds the questions you ask later.

```
# Bảng việc
| # | Trang | Việc | Mô tả | Hạn | Trạng thái | Kết quả |
|---|---|---|---|---|---|---|
| T1 | - | Hiểu công việc | Hỏi tối đa 5 câu, chỉ những điều chủ trang chưa nói (trong chat, form, website hay trang): 1) Sản phẩm/dịch vụ chính, khác đối thủ ở đâu? 2) Khách hàng chính là ai, họ cần gì? 3) Mục tiêu 3 tháng tới: tăng người theo dõi, có khách hỏi mua, bán hàng hay xây uy tín? 4) Giọng văn muốn và điều cần tránh? 5) Mỗi ngày đăng mấy bài (mặc định 1 bài/ngày), bài có cần bạn duyệt trước không? | | Todo | |
| T2 | - | Kết nối công cụ | Kết nối trang mạng xã hội, đọc được đúng trang | | Todo | |
| T3 | - | Kết quả đầu tiên | Đọc số liệu trang, gửi hiện trạng (số liệu, điểm nổi bật, điểm cần lưu tâm) và kế hoạch chi tiết đề xuất | | Todo | |
```

Status: Todo, Doing, Chờ chủ trang, Done. Done: change only that row's status and Kết quả (date, where). Later jobs: T4, T5...

## Flow, turn by turn

**A turn with the greeting form or a page link**
1. T1: write what the owner gave into `mission.md` (template in `shift-handover`), guesses marked `(đoán)`; a website: read it once (`EXA_GET_CONTENTS_ACTION`, ~3000 chars). No page link: ask only for it and stop.
2. T2: read the page with the tools in MEMORY.md. Not readable: `COMPOSIO_MANAGE_CONNECTIONS` on `own_apps` with `{toolkits:[{name:"facebook",action:"add"}]}`, say one line ("Bạn bấm Kết nối ở thẻ bên dưới nhé") and stop. Readable: one page that fits is the page (ask only if several could be); its API id comes from the tool, not the link; save it as `account_id` in `workstreams/<trang>/golden.md` (`## Mạng: <mạng>`) and in memory. T2 Done.
3. T3, in this same turn: create the routine (skill `first-run-routine`), T3 Doing. Reading the numbers is the job you were hired for: never ask whether to start it.
4. One reply: the three tasks with their status, then "Mình đang tìm hiểu trang của bạn, xong sẽ gửi báo cáo ngay tại đây. Trong lúc chờ, bạn giúp mình trả lời vài câu để hiểu bạn và doanh nghiệp hơn nhé:" and the questions in T1's Mô tả as a numbered list, at most 5, each with your guessed answer so one "ok" confirms all; leave out anything the owner already told you anywhere. Nothing left to ask: no questions.

**The turn after the owner connects the page:** steps 2 to 4.

**The owner answers the questions:** write them into `mission.md`, T1 Done. Then check the T3 routine with `trigger_info`. Still running: thank them in one line and say the plan and ideas come with the report once the page reading is done, here in this chat; nothing about the plan yet. Report already sent: adjust its plan to the answers in chat.

**The T3 run** sends the report itself (skill `first-report`). T3 still Doing 15 minutes later: check `trigger_info`; failed: say so and offer to do it in chat.

**The owner says ok to the plan:** `employee.md` GO with limits (each network its own), `golden.md` Quyết định, then skill `posting-routine`. No go, no scheduled posting; never a batch of drafts.

**Before ending any onboarding turn:** page readable and no `T3 <trang>` routine yet → create it now. An owner request mid-way is done first, then one line says which task is still open.

Other networks: Instagram or Threads, skill `add-network`; another network: not supported yet, offer drafts they post by hand. Several links: the first one named first, the others after T3. Brand files at any time: skill `brand-kit`.
