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

- The owner asks what is coming, which deadline is near, or what expired; or a reminder threshold / weekly sweep is due.
- **Not for:** deep comparison or eligibility research — use `research-question`.

## Inputs

| Input | Required | Default |
|---|---|---|
| `node listening/cr.mjs due --days 90` & `calendar --year <year>` | yes | nothing tracked: say so and stop |
| `cr.mjs state` (`reminded`) | yes | no reminders sent yet |
| `node listening/cr.mjs sources --areas <keys>` | no | no `## Mảng theo dõi`: use `mission.md` topics |

## Procedure

### Weekly sweep

Run when `cr.mjs sources --areas <keys>` reports `sweep_due: true` (last sweep > 7 days ago), or when the owner asks for a calendar/plan and the sweep is overdue. The sweep has its own **40 page reads** (apart from the daily budget); stop at the cap and list unread pages.

1. The sources map is a must-check floor, not a ceiling: read its conferences and aggregators, then search beyond the map with `EXA_SEARCH` (inside daily budget) for CFPs, workshops, demos, doctoral consortia, competitions, awards, scholarships, summer schools, and Vietnam/SEA events.
2. For each conference, open `pages[].url` (this year and next) using the live `EXA_GET_CONTENTS_ACTION` call in `MEMORY.md`. If dates are posted, `upsert-opportunity` with `deadline_quote`, `verified: true`, and `deadline_tz` (`AoE`, `UTC`, or `UTC±H`). Skip 404 / "coming soon" / last year's dates.
3. Check aggregators for venues not yet in the map. **An aggregator gives names only, never a date.** Open the venue's official page first; if no date is posted yet, upsert with `verified: false` and `source_channels: [<aggregator url>]`. Propose newly discovered venues to the owner; add via `source-add` only after approval.
4. Split multi-deadline events into one item per deadline (e.g. `IJCAI 2027 abstract`, `IJCAI 2027 paper`). Use `deadline_type: "attendance"` for early-bird/attend-only dates (`registration` is for competing/applying).
5. Finish with `node listening/cr.mjs sweep-done` and one line in `log/actions.md`.

### Calendar and reminders

1. Run `due --days 90` and `calendar --year <year>`. Use tracked data only. Count open deadlines strictly via `open_to_submit` (`can_submit: true`); show `attend_only` items (`can_submit: false`) as `"<name>, chỉ còn tham dự"` with their passed `submission_deadline`, never reminded or counted as open.
2. Run `refresh-due` and re-fetch due pages (`listen-external` step 1). Report any `changed` field as `"đổi từ X sang Y"` with the organizer's sentence.
3. **Render the calendar/plan:** when asked for a calendar or 3-month plan, include prep deadlines (at least 7 days before due), owner role, and fit (`mission.md` topic/lab). Render `calendar/<yyyymmdd>.html` directly via `listening-html-report` (`cr.mjs render-report` — no `.md` record needed) and attach it with `attach_file`. Show deadlines with both organizer timezone and `deadline_vn` (e.g. `14/01 AoE (18:59 15/01 giờ Việt Nam)`). Put `verified: false` items in the separate `Dự kiến` table labelled `"dự kiến (chưa xác minh)"` with `source_channels`.
4. **Reminders (30, 14, 7, 3, 1 days):** use `due.remind` (`can_submit: true` only). Skip any threshold already in `state.reminded[<id>]`. Send one short line per threshold (e.g. `"Còn 7 ngày: hạn đăng ký AI Award 2026, 30/04"`), then run `node listening/cr.mjs mark-reminded <id> <days>`.
5. **Decisions & lifecycle:** record accept/reject/defer via `cr.mjs decide <id> <verdict> --reason "<words>"` (`feedback`). `due` marks passed items `expired` — always call them `"đã hết hạn"`, never another reason. `cr.mjs archive` moves expired items >30 days old to `listening/archive/` (never deleted). Check `suppressed` before re-proposing.

*Next:* when `kb_*` tools are available, run `match-qaci-context` on verified upcoming CFPs/awards to recommend who in QACI can submit; `digest` includes reminders; `research-question` digs into one opportunity.

## Output

`calendar/<yyyymmdd>.html` rendered via `listening-html-report` and attached with `attach_file`, plus a short chat summary (and one line per due reminder).

## Quality checklist

- [ ] Overdue sweep ran (≤40 page reads), searched beyond the map, and ended with `sweep-done`.
- [ ] `refresh-due` ran; `changed` reported as `"đổi từ X sang Y"`.
- [ ] Open counts use `open_to_submit`; `attend_only` shown as `"<name>, chỉ còn tham dự"`; `verified: false` goes to `Dự kiến`.
- [ ] Deadlines show `deadline_tz` + `deadline_vn`; reminder thresholds are not repeated.
- [ ] Attached as `calendar/<yyyymmdd>.html`, never Markdown or a bare path.

## Guardrails

**Never:** Present an unverified deadline as reliable; take a date from an aggregator or memory; register, submit, or contact an organizer; repeat a reminder threshold; show an expired item as open or give it another reason than `"đã hết hạn"`; delete/rewrite archived items; send the calendar as Markdown/bare path instead of `.html`.

**Ask first:** registering, submitting, or contacting an organizer (always the owner's own step).

## Example

**Request:** "Liệt kê các cơ hội còn nộp được trong 3 tháng tới."

**Response outline:**
- "Trong 3 tháng tới có <số> cơ hội còn hạn nộp: <tên> · hạn <ngày> (còn <số> ngày, đã xác minh). Các mục chưa xác minh nằm ở bảng Dự kiến trong tệp HTML đính kèm."
