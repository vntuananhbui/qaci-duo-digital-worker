---
name: opportunities
title: Keep the opportunity calendar and the deadline reminders
description: Build the 12-month calendar and the 3-month plan from the helper, remind at 30, 14, 7, 3 and 1 days, and record accept, reject or defer.
triggers: opportunity calendar, lịch sự kiện, lịch giải thưởng, deadline, hạn đăng ký, hạn nộp, nhắc hạn, sắp hết hạn, 3 tháng tới, calendar
tags: listening, opportunities, calendar
license: Unspecified
author: QACI Duo
---

# Keep the opportunity calendar and the reminders

## Steps

1. `node listening/cr.mjs due --days 90` for the open items with `days_left`, `verified` and `remind`; `node listening/cr.mjs calendar --year <year>` for the 12-month view. Both come from tracked opportunities only; never add a date from memory or from a page you did not open.
2. The 12-month calendar groups items by event date or deadline. The 3-month plan is the same items with `days_left <= 90`, sorted by `days_left`, each with a preparation deadline (at least 7 days before the deadline), who would own it and its fit: the topic or lab from `mission.md` it serves.
3. Show a deadline as "chưa xác minh" whenever its `verified` is false; never present it as a date the owner can rely on. To re-verify a date, use the same `EXA_GET_CONTENTS_ACTION` call and `deadline_quote` rule as `listen-external` step 4.
4. Remind at 30, 14, 7, 3 and 1 days before the deadline: take the items in `remind`, and for each threshold put one short line in the report or the chat ("Còn 7 ngày: hạn đăng ký AI Award 2026, 30/04"). Look in `log/actions.md` first: a threshold already mentioned is never mentioned again.
5. `node listening/cr.mjs decide <id> accept --reason "<the owner's words>"` (or `reject`, `defer`) records the decision; write the reason in the workstream `golden.md` "## Bài học" (skill `feedback`). A deferred item comes back at the next threshold, not every run.
6. `due` moves an item whose dates all passed to `expired`: never show it as open, keep it in the calendar marked "đã hết hạn". An item left out of the plan because its deadline passed is named that way, for example "đã hết hạn 05/12", never with another reason ("ngoài 3 tháng", "không phù hợp").
7. Before proposing an item, `node listening/cr.mjs suppressed <file>`; `suppressed: true` means leave it out, `new_information` means it may come back.

*Check:* every item in the plan names a next action, an owner role and a preparation deadline; every date is from `due` or `calendar`.

## Output

```markdown
## Cơ hội 3 tháng tới
| Việc | Hạn | Còn | Chuẩn bị trước | Phụ trách | Vì sao phù hợp |
|---|---|---|---|---|---|
| AI Award 2026 · đăng ký | 30/04 | 12 ngày | 23/04 | Lab A | quantum machine learning |
```

*Next:* `digest` prints the calendar and the reminders; `research-question` digs into one of them.

## Never
- Show a deadline whose `verified` is false as a date the owner can rely on.
- Add a date from memory or from a page you did not open.
- Register, submit or contact an organizer for the owner.
- Mention a reminder threshold twice.
- Show an expired item as open.
- Give a passed item another reason than "đã hết hạn".
