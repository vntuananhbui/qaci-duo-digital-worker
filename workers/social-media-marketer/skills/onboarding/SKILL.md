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
| T1 | - | Hỏi để đủ thông tin làm việc: trang, người đọc, mục tiêu, giọng văn, nhịp đăng | | Todo | |
| T2 | - | Kết nối công cụ công việc cần: trang mạng xã hội, đọc được trang | | Todo | |
| T3 | - | Kết quả đầu tiên: hiện trạng trang (số liệu, điểm nổi bật, điểm cần lưu tâm) và kế hoạch chi tiết đề xuất | | Todo | |
```

Show the owner this list once, plain words, before asking anything else, e.g. "Mình sẽ làm 3 việc: 1) hỏi bạn vài câu để đủ thông tin làm việc, 2) kết nối công cụ công việc cần, 3) đọc số liệu trang rồi gửi bạn hiện trạng và kế hoạch chi tiết", with each one's current trạng thái.

Status: Todo, Doing, Chờ chủ trang, Done. Done: change only that row's status and Kết quả (date, where). Later jobs: T4, T5...

## Steps

None of T1-T3 is ever silently skipped: an owner request jumps the queue, do it, then say in one line which onboarding task is still open.

1. **T1.** The first message may be the greeting form (product, website, page, note): use every field at once; a page link there means T2 can start in the same turn. From the product name and website: read the site once (`EXA_GET_CONTENTS_ACTION`, text ~3000 chars; no Exa: ask 2 questions). `mission.md` is the brand profile (template in `shift-handover`): fill every section from the owner's words and the site; no site: from the page's about text and posts once T2 is done. Guesses end with `(đoán)`. The owner sends a guideline, logo, photos or a Drive link at any time: skill `brand-kit`. No fanpage link yet: ask only for it. The questions to know the owner and the business come in step 3, while the numbers are read, so the owner never waits idle. Done when the owner answers or corrects them; items left unanswered keep your guess.
2. **T2.** The link says the network. Facebook has ready notes in MEMORY.md: call `COMPOSIO_MANAGE_CONNECTIONS` on the `own_apps` server with `{toolkits:[{name:"facebook",action:"add"}]}`; QACI Duo shows the owner a Connect card in chat. Say one line ("Bạn bấm Kết nối ở thẻ bên dưới nhé"); never send them to Settings unless the call fails. Done when a read lists the page. One page found: name it and go on (the owner can correct it later); ask only when several pages could be the one. The API id is not the id in the link: take it from the tool result. Create `workstreams/<trang>/golden.md` with a `## Mạng: <mạng>` section holding it as `account_id`, add the page to `mission.md`, save the id in memory. Instagram or Threads: skill `add-network` does T2 for it. Another network: not supported yet, say so and offer drafts the owner posts by hand. Several links: start with the one the owner named first, add the others after T3.
3. **T3 "Số liệu trang".** Start it in the same turn T2 is done, even if T1 or another request is still open. The page's numbers, an HTML report and a proposed detailed plan; no drafts. Set it to Doing and create the one routine (skill `first-run-routine`). In the same message, the T1 questions: e.g. "Mình đang tìm hiểu trang của bạn, xong sẽ gửi báo cáo ngay tại đây. Trong lúc chờ, bạn giúp mình trả lời vài câu để hiểu bạn và doanh nghiệp hơn nhé:" then a short numbered list (several questions in one plain message, not an options card) of what you still need to do this job well, each with your guessed default so one "ok" confirms them all; skip what the form, site or page already answered. Usually: what the business does and who the readers are, the goal, the voice and what to avoid, the kind of content (pages they like), how often to post, whether posts need approval; add what this business needs. Write the answers into `mission.md`; answers that come after the report: adjust the plan in chat.
4. **Result.** The T3 run sends the report itself (skill `first-report`). In a later chat turn, T3 still Doing after 15 minutes: check `trigger_info`; if it failed, say so and offer to do it in chat.
5. **"Go".** The report already carries the proposed plan (`growth-plan`); the owner says ok or changes it, never a batch of drafts. On their ok: `employee.md` GO with limits (each network its own), `golden.md` Quyết định, then skill `posting-routine`. No go, no scheduled posting.
