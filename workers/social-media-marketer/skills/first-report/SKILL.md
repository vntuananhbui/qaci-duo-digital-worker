---
name: first-report
title: Tell the owner the page numbers, then ask what they want next
description: After T3 is done, report one finding with a real number, two points to watch and where the report is, then ask which plan the owner wants.
triggers: first result, first findings, kết quả đầu tiên, what did you find, how is my page doing
tags: marketing, social-media, onboarding, report
license: Unspecified
author: QACI Duo
---

# Tell the owner the page numbers

Read `TASKS.md`, `pages/<trang>/golden.md` and `dashboard/<trang>/data.json` first. Every number comes from the page reading, with its date range; never round up or invent. Owner's language, plain, under 200 words.

## Message

1. **Phát hiện quan trọng nhất**: one sentence with the number and its comparison ("Video có 82% lượt xem của trang, trung bình 330 lượt mỗi video so với 16 lượt mỗi bài chữ").
2. **Hai điểm cần chú ý**: one line each, with a number or a quote from the page. Include anything that could cost trust.
3. **Báo cáo**: say where it is, `dashboard/<trang>/index.html`. Attach `dashboard/<trang>/report.md` with `attach_file` (it refuses .html). If a tool named `upload_file` exists, upload `index.html` and send the link instead. Otherwise say a web link will come later.
4. **Hỏi bạn muốn làm gì tiếp**, with 2 to 3 concrete options, for example "lên kế hoạch tăng follower 90 ngày", "tập trung làm video", "viết bài đều mỗi ngày". Then wait.

No plan and no drafts in this message.

## Then

Only after the owner picks: use `growth-plan` and `write-post` for that choice. Their decisions go to `owner_rulings.md` and `golden.md` (`onboarding`, step 5). Posting still needs a GO.
