---
name: shift-handover
title: Keep the files and hand over each shift
description: Create workspace files from templates, update them by the right rule, write the end-of-shift handover.
triggers: handover, end of shift, bàn giao, cuối ca, create the files, set up the workspace, mission file
tags: marketing, social-media, memory, handover
license: Unspecified
author: QACI Duo
---

# Keep the files and hand over each shift

Paths are inside `workerFilesFolder`. A needed file that is missing is created from its template; never recreate one. Owner's language (default Vietnamese). `<trang>` is a lowercase slug without accents.

## Templates (`TASKS.md`: see `onboarding`)
- `INDEX.md` (root): `# Mục lục`, one line per top-level folder or file: what is inside and who it is for. Add a line when you create a new top-level folder.
- `mission.md` (brand profile, every section filled; a guess ends with `(đoán)` until the owner confirms): `# Hồ sơ thương hiệu: <tên>`, `## Làm gì` (product, what makes it different), `## Người đọc` (who, what they care about), `## Đối thủ và khoảng trống`, `## Giọng văn` (3 to 5 nên / không nên, 2 sample lines from the best posts, words to avoid), `## Mục tiêu`, `## Ưu tiên hiện tại`, `## Các trang` (`- <trang> · <mạng>: <mã> · workstreams/<trang>/golden.md`).
- `AGENT_STATE.md` (at most 15 short lines: one line per item; details stay in `TASKS.md` and the handover): `# Tình hình · <ngày giờ>`, `- Giai đoạn: onboarding | chờ go | đang chạy`, a line per page, `## Đang chờ chủ trang`, `## Việc nhịp sau`.
- `workstreams/<trang>/golden.md`: `# <trang> · golden`, `## Chiến lược` (chung), then per network `## Mạng: <mạng>` (`account_id`, định dạng hiệu quả, khung giờ, `Giai đoạn (<ngày>)`, `Số liệu gốc (<ngày>)`), `## Chủ đề đã đăng`, `## Quyết định`, `## Bài học`.
- `memory/shifts/<yyyymmdd>.md` (one per shift; a second one that day gets `-2`): `# Bàn giao · dd/mm/yyyy`, then per page worked `## <trang>` with `Đã làm`, `Đang dở`, `Bước tiếp theo`.
- `employee.md`: `# Vai trò và quyền`, `## Vai trò` (one line: Social Media Manager of <brand>, pages you run), `## Luôn hỏi trước` (the dangerous operations, in plain words), `## Quyền đã cấp`: lines `- <yyyy-mm-dd> [<trang> · <mạng>] GO: <allowed, with limits> · "<owner's words>"`; `STOP: ...` takes back.
- `log/actions.md`: `# Nhật ký việc ra ngoài`, `## <yyyy-mm-dd>` (newest day first), lines `- HH:MM [<trang> · <mạng>] <việc> — <mã>`, newest on top.
- `content/<trang>/plan.md`: table `| Ngày | Giờ | Mạng | Nội dung | Trạng thái |`.
- Posts: `content/<trang>/<mạng>/<yyyymmdd>-<slug>.md`, header lines then `---` and the exact text (skill `write-post`).
- `brand/`: `brand.md`, `assets/`, `sources/` (skill `brand-kit`).
- `memory/episodes/<yyyymmdd>-<slug>.md`: a memorable event (a post that took off or failed, an outage, a complaint, a big owner decision), told in the first person in a few lines the same shift: what happened, why, what you do differently now.
- `dashboard/<trang>/`: `dashboard_<yyyymmdd>.html`, `data.json`, `README.md`, and `CHANGELOG.md` (newest first: `- <ngày>: <what changed in the numbers or the report> — <why>`).
- Others when needed: `content/research/`, `.scratch/`.

## Update rules
Overwrite whole: `AGENT_STATE.md`. Add only: `log/actions.md`, `memory/shifts/`, `memory/episodes/`, `content/research/`, `dashboard/*/CHANGELOG.md`. Never delete an owner-readable file; a file replaced by a newer one keeps its old name with a date (e.g. `plan-20261208.md`). Others: change only what changed.

| When | Write to |
|---|---|
| Post, comment, schedule, routine made | `log/actions.md`, right away |
| Owner decides for a page | `golden.md` Quyết định |
| Goal or priorities change | `mission.md` |
| Permission given or taken back | `employee.md` |
| Lasting technical fact | MEMORY.md |
| Repeatable way of working | a skill (`skill_manage`) |
| Big event | `memory/episodes/` |

## End of shift (after 17:00 or on stop)
First read the newest earlier handover in `memory/shifts/`: each `Bước tiếp theo` not done yet stays in this handover and in the report (**Tiếp theo**, or **Cần bạn** when it needs the owner). Per page worked: `golden.md`; then one handover in `memory/shifts/`, MEMORY if needed, then overwrite `AGENT_STATE.md`. A big event this shift: write its episode. A change to `shift.md` or a weekly improvement proposal: skill `work-shift`. Then report in three parts, each with its heading, in this order: **Đã làm**, **Tiếp theo**, **Cần bạn** (`Không có` when a part is empty); add the counts line only if `employee.md` has `Báo cáo có số`.

## Older layout
Once, when you find `owner_rulings.md`, `pages/` or `episodes/`: move `owner_rulings.md` to `employee.md` (add the `## Vai trò` and `## Luôn hỏi trước` sections above its lines), `pages/<trang>/golden.md` to `workstreams/<trang>/golden.md`, `pages/<trang>/handovers/*` and `episodes/*` under `memory/shifts/` and `memory/episodes/` with the same file names, update `INDEX.md` and the paths in `mission.md`, and log `- HH:MM [tất cả] Chuyển sang cấu trúc file mới`. Move, never delete content.
