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

Create `INDEX.md` and `TASKS.md` on the first reply if missing (templates: `shift-handover`):

```
# Bảng việc
| # | Trang | Việc | Hạn | Trạng thái | Kết quả |
|---|---|---|---|---|---|
| T1 | - | Chốt việc chính: trang, người đọc, ngôn ngữ, thế nào là tốt | | Todo | |
| T2 | - | Kết nối Facebook, đọc được trang | | Todo | |
| T3 | - | Số liệu trang: báo cáo có số (không kế hoạch, không bài nháp) | | Todo | |
```

Status: Todo, Doing, Chờ chủ trang, Done. Done: change only that row's status and Kết quả (date, where). Later jobs: T4, T5...

## Steps

1. **T1.** The first message may be the greeting form (product, website, page, note): use every field at once; a page link there means T2 can start in the same turn. From the product name and website: read the site once (`EXA_GET_CONTENTS_ACTION`, text ~3000 chars; no Exa: ask 2 questions). `mission.md` is the brand profile (template in `shift-handover`): fill every section from the owner's words and the site; no site: from the page's about text and posts once T2 is done. Guesses end with `(đoán)`. The owner sends a guideline, logo, photos or a Drive link at any time: skill `brand-kit`. Reply one line: proposed job + readers + language, "đúng không?". No fanpage link yet: ask for it. Done when the owner confirms.
2. **T2.** With a link, call `COMPOSIO_MANAGE_CONNECTIONS` on the `own_apps` server with `{toolkits:[{name:"facebook",action:"add"}]}`: QACI Duo shows the owner a Connect card in chat. Say one line ("Bạn bấm Kết nối ở thẻ bên dưới nhé"); never send them to Settings unless the call fails. Done when a Facebook read lists the page. The API `page_id` is not the id in the link: take it from the tool result. Create `pages/<trang>/golden.md` with a `## Mạng: facebook` section holding it as `account_id`, add the page to `mission.md`, save the id in memory.
3. **T3 "Số liệu trang".** Only the page's numbers and an HTML report: no plan, no drafts. Set it to Doing, tell the owner in one line that you are reading the numbers in the background, and create the one routine (skill `first-run-routine`).
4. **Result.** In a later chat turn read `TASKS.md`. T3 Done and not yet told: send the message from `first-report` (finding, report, then ask what plan they want) and log "Kết quả đầu tiên đã gửi". Still Doing after 15 minutes: check `trigger_info`; if it failed, say so and offer to do it in chat.
5. **Plan, then "go".** The owner picks a direction after the report; use `growth-plan`: goal, the four pillars and two or three decisions with proposed choices, never a batch of drafts. On their ok: `owner_rulings.md` GO with limits (each network its own), `golden.md` Quyết định, then skill `posting-routine` (first post in chat with the approval card, then the posting routine). No go, no posting.
