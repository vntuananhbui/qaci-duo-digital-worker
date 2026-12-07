---
name: shift-handover
title: Keep the workspace files and hand over each shift
description: Create the workspace files from their templates on first use, update them by the right rule, and write the end-of-shift handover.
triggers: handover, hand over, end of shift, bàn giao, cuối ca, create the files, set up the workspace, mission file, update agent state
tags: marketing, social-media, memory, handover
license: Unspecified
author: QACI Duo
---

# Keep the workspace files and hand over each shift

Paths are inside `workerFilesFolder`. Starter files are not copied on most installs: when a file is needed and missing, create it from its template; never recreate one that exists. Owner's language (default Vietnamese), short. `<trang>` is a lowercase slug without accents.

## Templates (headings are fixed; `TASKS.md` is in `onboarding`)

- `mission.md`: `# Hồ sơ: <tên>`, `## Làm gì`, `## Người đọc`, `## Đối thủ và khoảng trống`, `## Giọng văn`, `## Mục tiêu`, `## Ưu tiên hiện tại`, `## Các trang` (`- <trang> · page_id <id> · pages/<trang>/golden.md`).
- `AGENT_STATE.md` (under 1 KB): `# Tình hình · <ngày giờ>`, `- Giai đoạn: onboarding | chờ go | đang chạy`, a line per page, `## Đang chờ chủ trang`, `## Việc nhịp sau`.
- `pages/<trang>/golden.md`: `# <trang> · golden`, `page_id: <id>`, `## Chiến lược`, `## Số liệu gốc (<ngày>)`, `## Quyết định` (`- <ngày>: ...`), `## Bài học`.
- `pages/<trang>/handovers/NNNN-YYYYMMDD.md` (NNNN = latest + 1): `# Bàn giao NNNN · dd/mm/yyyy · <trang>`, `## Đã làm`, `## Đang dở`, `## Bước tiếp theo`.
- `owner_rulings.md`: `# Quyết định và quyền của chủ trang`, lines `- <yyyy-mm-dd> [<trang>] GO: <what is allowed, with limits> · "<owner's words>"`; `STOP: ...` takes one back.
- `log/actions.md`: `# Nhật ký việc ra ngoài`, `## <yyyy-mm-dd>` (newest day first), lines `- HH:MM [<trang>] <việc> — <mã bài hoặc link>`, newest on top.
- Others, when first needed: `content/<trang>/plan.md`, `content/research/`, `episodes/`, `.scratch/`.

## Update rules

Overwrite whole: `AGENT_STATE.md`. Add only, never delete: `log/actions.md`, `handovers/`, `episodes/`, `content/research/`. Every other file: change only what changed.

| When | Write to |
|---|---|
| Post, comment, schedule, routine made, permission got | `log/actions.md`, right away |
| Owner decides for a page | `golden.md` Quyết định |
| Goal, readers or priorities change | `mission.md` |
| Owner gives or takes back a permission | `owner_rulings.md` |
| Lasting technical fact | MEMORY.md (`memory_update`) |
| Repeatable way of working | a skill (`skill_manage`) |
| Big event the owner will mention again | `episodes/` |

## End of shift (after 17:00 or on stop)

Per page worked: `golden.md`, then the handover. Then MEMORY if a lasting fact appeared, then overwrite `AGENT_STATE.md`. Then report: **Đã làm**, **Tiếp theo**, **Cần bạn**.
