---
name: digest
title: Write the digest, refresh the dashboard, share the insights
description: Write the daily, weekly and monthly digest from what is new as one HTML file, refresh the listening dashboard, and share each useful insight with the team folder insights/.
triggers: bản tin, digest, tin hằng ngày, tổng hợp tuần, báo cáo tháng, hôm nay có gì mới, what is new, weekly summary, dashboard
tags: listening, digest, dashboard
license: Unspecified
author: QACI Duo
---

# Write the digest, refresh the dashboard, share the insights

Three kinds in `digest/`: `<yyyymmdd>-daily.md`, `<yyyymmdd>-weekly.md` (Monday), `<yyyy-mm>-monthly.md` (one per period). Keep the `.md` record for the helper (`last-report`, `new-since`), and attach the matching `.html` rendered with `listening-html-report`.

## When to use

- A daily, weekly, or monthly digest is due, or the owner asks for a digest / what is new.
- **Not for:** a quick status question (*"hôm nay có gì mới?"*) when today's digest already exists — answer directly from existing files without regenerating unless asked; deep questions use `research-question`.

## Inputs

| Input | Required | Default |
|---|---|---|
| Kind and period | yes | today's daily; weekly on Monday; monthly if missing for current month |
| `last-report`, `new-since`, `due --days 30`, `calendar --year`, `mission.md` | yes | no previous digest: everything is new |

## Procedure

1. **Only what is new:** run `node listening/cr.mjs last-report daily` (or `weekly`/`monthly`), then `node listening/cr.mjs new-since <path>` (returns new IDs plus `little_known` items). If there is no previous digest, answer with what fits within the spending cap and note the full sweep comes with the shift.
2. **Choose sections & order** (put what matters most first; omit any empty section):
   - **Điều ít người biết:** `little_known: true` items with title, full link, and check query (`Đã tìm trên Exa: “<query>”, không thấy ở nơi khác`).
   - **Paper mới:** up to 5 kept items from `listen-papers` (title, full link, repo + stars if any, trust label `tin được` or `chưa rõ` + reason, one line why it matters).
   - **Demo / Tin viral:** standout items from `listen-social` with author handle, full link, and verification label (`xác nhận chính thức`, `nhiều người tái lập`, `1 nguồn (chưa kiểm chứng)`, or `bị bác bỏ / gây hiểu nhầm`).
   - **Daily:** 5–10 concise items grouped by workstream (`mission.md` order) with source and sentiment, plus `due --days 30` reminders (count only `can_submit: true` via `open_to_submit`; mark `attend_only` as `"<name>, chỉ còn tham dự"`) and items waiting on the owner. Nothing new: one line, never repeat.
   - **Weekly:** add the `sentiment-themes` block, simple helper counts, and the 3-month plan (`due --days 90`).
   - **Monthly:** research-question style summary with the yearly calendar (`calendar --year`).
3. **Dashboard (weekly or on request only):** render `dashboard/listening/dashboard_<yyyymmdd>.html` via `listening-html-report` from `data.json` and helper counts (update `CHANGELOG.md`/`README.md` only if helpful).
4. **Team share:** for insights useful to other Digital Workers (content ideas, verified facts, notable events), write/update one short file in `insights/<slug>.md` (`teamShareFolder` if configured, else local `insights/`). Never copy internal QACI KB details (unpublished projects, `effort_percent`, `rejected_resubmit`) into `insights/`.
5. **Write, render & attach:** save the `.md` record in `digest/`, log one line in `log/actions.md`, render the matching `.html` via `listening-html-report` (`cr.mjs render-report`), attach `.html` once with `attach_file` (never `.md`), and send a 2–3 line chat summary.

*Next:* the end-of-shift report links the digest; `feedback` updates priorities.

## Output

`digest/<yyyymmdd>-daily.md` (helper record) + `digest/<yyyymmdd>-daily.html` (attached with `attach_file`), and same pattern for weekly/monthly. Include `dashboard_<yyyymmdd>.html` only when refreshed.

```markdown
# Bản tin ngày 08/12/2026
## Điều ít người biết
- Workshop lượng tử (INS-009) · https://… · Đã tìm trên Exa: "...", không thấy ở nơi khác
## Paper mới
- <Tên paper> · https://arxiv.org/abs/2612.16002 · code: https://github.com/<org>/<repo> (128★) — tin được — <vì sao>
## Nội bộ / Bên ngoài / Cơ hội / Cần bạn
- ...
```

## Quality checklist

- [ ] No item repeated from the previous digest; every item has a source.
- [ ] Every count comes from the helper with its date range; empty sections omitted.
- [ ] `.md` record saved, `.html` rendered via `listening-html-report` and attached once with `attach_file`, logged in `log/actions.md`.

## Guardrails

**Never:** Send a digest to anyone but the owner; invent/round numbers instead of using the helper; repeat items from the previous digest; include an unsourced item; attach `.md` instead of `.html`.

**Ask first:** adding or changing a report recipient in `mission.md`.

## Example

**Request:** "Gửi bản tin hôm nay cho mình."

**Response outline:**
- "Bản tin hôm nay đây ạ (tệp đính kèm). Có <số> tin mới; đáng chú ý nhất là <tin> · <nguồn>. Còn <số> ngày tới hạn <cơ hội>."
