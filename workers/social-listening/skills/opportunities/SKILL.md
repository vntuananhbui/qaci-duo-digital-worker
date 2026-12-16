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

## When to use

- The owner asks what is coming, which deadline is near or what has expired; or a reminder threshold falls due.
- **Not for:** finding new events or awards — use `listen-external`; answering one deep question about them — `research-question`.

## Inputs

| Input | Required | Default |
|---|---|---|
| `node listening/cr.mjs due --days 90` and `calendar --year <year>` | yes | nothing tracked: say no opportunity is recorded yet and stop |
| `log/actions.md` | yes | no reminder in it yet: every threshold is still due |
| `node listening/cr.mjs sources --areas <keys>` | no | no `## Mảng theo dõi` yet: use the areas in `mission.md` topics |

## Procedure

### Weekly sweep

Run the sweep when `node listening/cr.mjs sources --areas <keys from mission.md "## Mảng theo dõi">` says `sweep_due: true` (last sweep older than 7 days), or when the owner asks for a calendar or plan and the last sweep is older than 7 days. The sweep has its own 40 page reads, apart from the daily budget; stop at the cap and list the pages not read.

1. `node listening/cr.mjs sources --areas <keys>` lists the labs, conferences and aggregators of those areas. The map is a must-check floor, not a ceiling: read its conferences and aggregators, then search beyond the map with `EXA_SEARCH` (inside the GO's daily budget) for the owner's areas: calls for papers, workshops, demos and doctoral consortia, competitions, awards, scholarships and summer schools, and events in Vietnam and Southeast Asia. For every conference, open each `pages[].url` (this year and next) with the same `EXA_GET_CONTENTS_ACTION` live call as `listen-external` step 4 (`maxAgeHours: 0`, `livecrawlTimeout: 15000`, `text: {maxCharacters: 10000}`, `highlights`, `statuses[]`). A page that states the dates: `node listening/cr.mjs upsert-opportunity .scratch/opp-<n>.json` with `deadline_quote` copied from the page, `verified: true`, and `deadline_tz` (`AoE` when the page says Anywhere on Earth or UTC-12; otherwise `UTC` or `UTC±H`). A page not published yet (404, "coming soon", last year's dates): record nothing.
2. Then read the aggregators for venues in those areas that are not in the list yet. Remember: an aggregator gives names only, never a date. Open the venue's own page before writing any date, with its `deadline_tz`. If the venue's own page does not give the date yet, upsert it with `verified: false` and `source_channels: [<aggregator url>]`. A venue found outside the map is proposed to the owner; on their yes it is added with `node listening/cr.mjs source-add <file>`.
3. One event can have several deadlines: store each as its own item named by its kind, e.g. `IJCAI 2027 abstract`, `IJCAI 2027 paper`, `AAMAS 2027 demo`. An early-bird or attendance registration date uses `deadline_type: "attendance"` (the helper never counts it as a deadline you can submit to); `registration` stays for registering to compete or apply.
4. End with `node listening/cr.mjs sweep-done` and one line in `log/actions.md`.

### Calendar and reminders

1. `node listening/cr.mjs due --days 90` for the open items with `days_left`, `verified`, `stage`, `can_submit`, `submission_deadline` and `remind`, and the count `open_to_submit`; `node listening/cr.mjs calendar --year <year>` for the 12-month view. Both come from tracked opportunities only; never add a date from memory or from a page you did not open. An item with `can_submit: false` and `stage: "attend_only"` is shown as "<name>, chỉ còn tham dự" with its passed `submission_deadline`; it never goes in the count of deadlines still open (use `open_to_submit`), never gets a deadline reminder, and is never presented as something the owner can still submit to.
2. `node listening/cr.mjs refresh-due` says which open items' pages are due to be read again: every week, and every day when 14 days or fewer are left. Read `official_source` and each `source_channels` page as `listen-external` step 1 says, upsert the reading, and a non-empty `changed` is news for the owner: "đổi từ X sang Y", with the organizer's sentence. Record what changed in `log/actions.md`; a threshold already announced is not news again.
3. The 12-month calendar groups items by event date or deadline. The 3-month plan is the same items with `days_left <= 90`, sorted by `days_left`, each with a preparation deadline (at least 7 days before the deadline), who would own it and its fit: the topic or lab from `mission.md` it serves. When the owner asks for the calendar or the plan, write it as `calendar/<yyyymmdd>.html` with `listening-html-report` (open its SKILL.md; the exact path is in your Imported skills list) from these facts and nothing new, then attach it with `attach_file`. The chat keeps the summary.
4. Show a deadline as "dự kiến (chưa xác minh)" whenever its `verified` is false, in the separate table `Dự kiến` with where it was found (`source_channels`); never present it as a date the owner can rely on. To re-verify a date, use the same `EXA_GET_CONTENTS_ACTION` call and `deadline_quote` rule as `listen-external` step 4.
5. Remind at 30, 14, 7, 3 and 1 days before the deadline: take the items in `remind` (only `can_submit: true`), and for each threshold put one short line in the report or the chat ("Còn 7 ngày: hạn đăng ký AI Award 2026, 30/04"); a reminder in chat is one line, never a file. Look in `log/actions.md` first: a threshold already mentioned is never mentioned again.
6. `node listening/cr.mjs decide <id> accept --reason "<the owner's words>"` (or `reject`, `defer`) records the decision; write the reason in the workstream `golden.md` "## Bài học" (skill `feedback`). A deferred item comes back at the next threshold, not every run.
7. `due` moves an item whose dates all passed to `expired`: never show it as open, keep it in the calendar marked "đã hết hạn". An item left out of the plan because its deadline passed is named that way, for example "đã hết hạn 05/12", never with another reason ("ngoài 3 tháng", "không phù hợp").
8. `node listening/cr.mjs archive` moves an `expired` item whose latest date is more than 30 days ago to `listening/archive/` (by year): it stays readable there, it is never deleted. The owner asking about an older item: look in the archive, not in the calendar.
9. Before proposing an item, `node listening/cr.mjs suppressed <file>`; `suppressed: true` means leave it out, `new_information` means it may come back.

*Check:* every item in the plan names a next action, an owner role and a preparation deadline; every date is from `due` or `calendar`; no `refresh-due` item is left with its page unread.

## Output

The calendar or 3-month plan as `calendar/<yyyymmdd>.html`, built with `listening-html-report` and attached with `attach_file`; chat gets the summary and one line per reminder. Each item shows its stage (nộp bài / đăng ký / chỉ còn tham dự) and, when the deadline has a time zone, both: for example "14/01 AoE (18:59 15/01 giờ Việt Nam)" from `deadline_tz` and `deadline_vn`. Items with `verified: false` go in a separate table `## Dự kiến` with where they were found (`source_channels`), labelled "dự kiến (chưa xác minh)", and are never presented as a date the owner can rely on. The file carries this content:

```markdown
## Cơ hội 3 tháng tới
| Việc | Hạn | Còn | Chuẩn bị trước | Phụ trách | Vì sao phù hợp |
|---|---|---|---|---|---|
| AI Award 2026 · đăng ký | 30/04 | 12 ngày | 23/04 | Lab A | quantum machine learning |
| Hội nghị B · nộp bài | 14/01 AoE (18:59 15/01 giờ Việt Nam) | 12 ngày | 07/01 | Lab A | agentic AI |

## Dự kiến
| Việc | Hạn dự kiến | Nguồn tìm thấy |
|---|---|---|
| Workshop B · đăng ký | dự kiến (chưa xác minh) | https://aggregator.example/venues |
```

*Next:* `digest` prints the calendar and the reminders; `research-question` digs into one of them.

## Quality checklist

- [ ] Every date in the plan comes from `due`, `calendar` or the weekly sweep, and every item names an owner role, a preparation deadline and a next action.
- [ ] The sweep read the map's conferences and aggregators and searched beyond the map (calls for papers, workshops, demos and doctoral consortia, competitions, awards, scholarships and summer schools, events in Vietnam and Southeast Asia); a venue outside the map was proposed and added only with `source-add` on the owner's yes.
- [ ] Each deadline of a multi-deadline event is its own item named by kind, and an early-bird or attendance date uses `deadline_type: "attendance"`.
- [ ] A due sweep ran before building the calendar or plan, spent at most 40 page reads, listed the pages not read, and ended with `sweep-done` and a `log/actions.md` line.
- [ ] Any deadline whose `verified` is false is shown as "dự kiến (chưa xác minh)" in the separate `Dự kiến` table with its `source_channels`, and any `verified: true` one quotes the organizer's sentence.
- [ ] A deadline with a time zone shows both, for example "14/01 AoE (18:59 15/01 giờ Việt Nam)" from `deadline_vn`, and each item shows its stage.
- [ ] Each reminder threshold appears once; `log/actions.md` was checked before writing it.
- [ ] `refresh-due` items were read again and a `changed` field was told to the owner as "đổi từ X sang Y" with the organizer's sentence.
- [ ] An expired item older than 30 days is in `listening/archive/` and still readable there, never deleted.
- [ ] An expired item is marked "đã hết hạn", never shown as open and never given another reason.
- [ ] `suppressed` was run before proposing an item, and the decision's reason reached the workstream `golden.md`.
- [ ] The calendar or plan the owner reads is attached as `calendar/<yyyymmdd>.html`, built with `listening-html-report`; chat reminders stay one line each.
- [ ] An item with `can_submit: false` and `stage: "attend_only"` is shown as "<name>, chỉ còn tham dự" with its passed submission date, never counted in `open_to_submit`, never reminded, and never presented as open to submit.

## Guardrails

**Never:**
- Show a deadline whose `verified` is false as a date the owner can rely on.
- Take a date from an aggregator; an aggregator gives names only, never a date.
- Add a date from memory or from a page you did not open.
- Register, submit or contact an organizer for the owner.
- Mention a reminder threshold twice.
- Show an expired item as open.
- Give a passed item another reason than "đã hết hạn".
- Delete or rewrite an archived item instead of adding to the archive.
- Offer the calendar as a Markdown table or a bare path instead of attaching the `.html` file.

**Ask first:** nothing outward — registering, submitting and contacting an organizer stay the owner's own step, so say what you would do and stop there.

## Example

**Request:** "Liệt kê giúp mình các cơ hội (sự kiện, giải thưởng, CFP) còn đăng ký hoặc nộp được trong 3 tháng tới."

**Response outline:**
- "Trong 3 tháng tới có <số> cơ hội còn hạn, bạn ạ: <tên> · hạn <ngày> (còn <số> ngày, đã xác minh trên trang ban tổ chức), <tên> · hạn <ngày> (chưa xác minh — trang không mở được)."
- "Mỗi mục mình ghi kèm việc chuẩn bị trước và người phụ trách; lịch đầy đủ ở tệp HTML đính kèm; bạn muốn đăng ký mục nào thì báo mình, mình không tự đăng ký."
