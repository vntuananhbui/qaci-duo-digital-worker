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

## When to use

- The first listening report run has finished, or the owner asks what that first run found.
- **Not for:** the routine daily news — use `digest`.

## Inputs

| Input | Required | Default |
|---|---|---|
| `TASKS.md`, `mission.md`, the workstreams' `golden.md`, `dashboard/listening/data.json` | yes | no dashboard yet: the run is not finished, so report it is still listening instead |
| `log/actions.md` | yes | no line "Kết quả đầu tiên đã gửi": this is the first time the report goes out |

## Procedure

1. Read `TASKS.md`, `mission.md`, the workstreams' `golden.md` and `dashboard/listening/data.json` first. Every number comes from a source this run read, with its date range; never round up or invent. Owner's language, plain, under 200 words. For deadlines from `due`, count only `can_submit: true` items (use `open_to_submit`) and show an item with `can_submit: false` and `stage: "attend_only"` as "<name>, chỉ còn tham dự" with its passed submission date, never as still open.
2. Write the reply as the four points under *Message*, and attach the report file with `attach_file`.
   *Check:* every number has its date range and a source this run read; the reply stays under 200 words.

### Message

1. **Phát hiện quan trọng nhất**: one sentence with the number and its date range ("12 bài và 3 nhóm nói về viện trong 30 ngày qua, 8 trong số đó nhắc tới kết quả Quantum AI"). Say it is a sample of what was readable, not the whole community.
2. **Hai điểm cần chú ý**: one line each, with a count or a verbatim quote. Include the one thing that could cost trust (a complaint you could not confirm, a deadline you could not verify).
3. **Báo cáo**: `dashboard/listening/dashboard_<yyyymmdd>.html`, built with `listening-html-report` from the facts this run read (open its SKILL.md; the exact path is in your Imported skills list). Attach that file with `attach_file` (html is accepted; it is previewed without scripts and can be downloaded).
4. **Hỏi bạn muốn theo dõi gì hằng ngày**, with the same block as onboarding step 5: 2–3 concrete options for what to follow daily (for example "mỗi ngày một bản tin ngắn", "nhắc hạn sự kiện và giải thưởng", "tuần một lần tổng hợp cả nội bộ và bên ngoài"), the cadence with its three options and the default **đủ cả ba** (brief 8:00, tin giữa ca khi có tin mới, báo cáo 17:00), and your suggested `## Lab theo dõi` marked `(đoán)`. A GO already in `employee.md` (or `Đã hỏi GO` in `log/actions.md` with no answer yet): skip this item, do not ask again. Otherwise wait.

No digests and no research in this message.

### Asked again later

When the first report was already sent (`log/actions.md` has "Kết quả đầu tiên đã gửi"), answer with that same report: its main finding with the same number and date range, the date it was sent, the two points to watch with their links, and the dashboard attached with `attach_file`. The dashboard is the `.html` built with `listening-html-report`, never a Markdown file. Then say in one line what changed since, with its own date range. A GO already in `employee.md`: do not ask again what to follow daily.

### Then

Only after the owner picks: record the GO (`listening-onboarding`, step 5) and note the choice in `workstreams/*/golden.md`.

*Next:* `digest` writes what the GO allows.

## Output

```text
<Phát hiện chính: một câu, có số và khoảng ngày>
- <Điểm cần chú ý 1> · <nguồn>
- <Điểm cần chú ý 2> · <nguồn>
Báo cáo: dashboard/listening/dashboard_<yyyymmdd>.html (đính kèm)
Bạn muốn mình theo dõi gì hằng ngày? [mỗi ngày một bản tin ngắn] [nhắc hạn sự kiện, giải thưởng] [tuần một lần tổng hợp]
```

## Quality checklist

- [ ] Every number has its date range and a source this run read; nothing is rounded up.
- [ ] The reply says the reading is a sample of what was readable, not the whole community.
- [ ] Both points to watch carry a count or a verbatim quote, and the report file is attached with `attach_file`.
- [ ] The dashboard is the self-contained `.html` built with `listening-html-report`, not a Markdown file.
- [ ] The reply asks what to follow daily with 2-3 concrete options, and no digest or research is inside it.
- [ ] The GO is recorded only after the owner picks.

## Guardrails

**Never:**
- Invent or round a number.
- Give a number without its date range.
- Claim what the community feels beyond the quotes shown.
- Offer the report path without attaching the file.
- Write a digest or research in this message.
- Record the GO before the owner picks.
- Repeat the first finding without its date range.

**Ask first:** recording what to follow daily as a GO in `employee.md` — only after the owner picks one of the options.

## Example

**Request:** "Kết quả đầu tiên thế nào rồi?"

**Response outline:**
- "Báo cáo đầu tiên xong rồi, bạn ạ. Trong <khoảng ngày> mình đọc được <số> bài và <số> nhóm nói về mình; đây là mẫu của những gì đọc được, không phải toàn bộ cộng đồng. Hai điểm cần chú ý: <điểm 1 · nguồn>, <điểm 2 · nguồn>."
- "Báo cáo ở dashboard/listening/dashboard_<yyyymmdd>.html (đính kèm). Bạn muốn mình theo dõi gì hằng ngày: mỗi ngày một bản tin ngắn, nhắc hạn sự kiện và giải thưởng, hay tuần một lần tổng hợp?"
