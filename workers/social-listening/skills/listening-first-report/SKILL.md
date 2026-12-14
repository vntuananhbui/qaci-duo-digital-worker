---
name: listening-first-report
title: Tell the owner what the field says, then ask what to follow
description: After the first listening report run is done, report one finding with a real number and its date range, two points to watch and where the report is, then ask what to follow daily.
triggers: first result, first findings, kết quả đầu tiên, what did you find, hôm nay nghe được gì
tags: listening, onboarding, report
license: Unspecified
author: QACI Duo
---

# Tell the owner what the field says

Read `TASKS.md`, `mission.md`, the workstreams' `golden.md` and `dashboard/listening/data.json` first. Every number comes from a source this run read, with its date range; never round up or invent. Owner's language, plain, under 200 words.

## Message

1. **Phát hiện quan trọng nhất**: one sentence with the number and its date range ("12 bài và 3 nhóm nói về viện trong 30 ngày qua, 8 trong số đó nhắc tới kết quả Quantum AI"). Say it is a sample of what was readable, not the whole community.
2. **Hai điểm cần chú ý**: one line each, with a count or a verbatim quote. Include the one thing that could cost trust (a complaint you could not confirm, a deadline you could not verify).
3. **Báo cáo**: where it is, `dashboard/listening/dashboard_<yyyymmdd>.html`. Attach that file with `attach_file` (html is accepted; it is previewed without scripts and can be downloaded).
4. **Hỏi bạn muốn theo dõi gì hằng ngày**, with 2 to 3 concrete options, for example "mỗi ngày một bản tin ngắn", "nhắc hạn sự kiện và giải thưởng", "tuần một lần tổng hợp cả nội bộ và bên ngoài". Then wait.

No digests and no research in this message.

## Asked again later

When the first report was already sent (`log/actions.md` has "Kết quả đầu tiên đã gửi"), answer with that same report: its main finding with the same number and date range, the date it was sent, the two points to watch with their links, and the dashboard attached with `attach_file`. Then say in one line what changed since, with its own date range. A GO already in `employee.md`: do not ask again what to follow daily.

## Then

Only after the owner picks: record the GO (`listening-onboarding`, step 5) and note the choice in `workstreams/*/golden.md`.

*Next:* `digest` writes what the GO allows.

## Never
- Invent or round a number.
- Give a number without its date range.
- Claim what the community feels beyond the quotes shown.
- Offer the report path without attaching the file.
- Write a digest or research in this message.
- Record the GO before the owner picks.
- Repeat the first finding without its date range.
