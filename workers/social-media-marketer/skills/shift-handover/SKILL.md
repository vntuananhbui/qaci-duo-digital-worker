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
- `mission.md` (brand profile, every section filled; a guess ends with `(đoán)` until the owner confirms): `# Hồ sơ thương hiệu: <tên>`, `## Làm gì` (product, what makes it different), `## Người đọc` (who, what they care about), `## Đối thủ và khoảng trống`, `## Giọng văn` (3 to 5 nên / không nên, 2 sample lines from the best posts, words to avoid), `## Mục tiêu`, `## Ưu tiên hiện tại`, `## Các trang` (`- <trang> · <mạng>: <mã> · pages/<trang>/golden.md`).
- `AGENT_STATE.md` (under 1 KB): `# Tình hình · <ngày giờ>`, `- Giai đoạn: onboarding | chờ go | đang chạy`, a line per page, `## Đang chờ chủ trang`, `## Việc nhịp sau`.
- `pages/<trang>/golden.md`: `# <trang> · golden`, `## Chiến lược` (chung), then per network `## Mạng: <mạng>` (`account_id`, định dạng hiệu quả, khung giờ, `Số liệu gốc (<ngày>)`), `## Chủ đề đã đăng`, `## Quyết định`, `## Bài học`.
- `pages/<trang>/handovers/NNNN-YYYYMMDD.md` (NNNN = latest + 1): `# Bàn giao NNNN · dd/mm/yyyy · <trang>`, `## Đã làm`, `## Đang dở`, `## Bước tiếp theo`.
- `owner_rulings.md`: `# Quyết định và quyền`, lines `- <yyyy-mm-dd> [<trang> · <mạng>] GO: <allowed, with limits> · "<owner's words>"`; `STOP: ...` takes back.
- `log/actions.md`: `# Nhật ký việc ra ngoài`, `## <yyyy-mm-dd>` (newest day first), lines `- HH:MM [<trang> · <mạng>] <việc> — <mã>`, newest on top.
- `content/<trang>/plan.md`: table `| Ngày | Giờ | Mạng | Nội dung | Trạng thái |`.
- Posts: `content/<trang>/master/<id>/` original; `content/<trang>/<mạng>/` adapted version (caption, hashtags, length) and posted id.
- `brand/`: `brand.md`, `assets/`, `sources/` (skill `brand-kit`).
- Others when needed: `content/research/`, `episodes/`, `.scratch/`; `dashboard/<trang>/` (dashboard_<yyyymmdd>.html, data.json, README.md).

## Update rules
Overwrite whole: `AGENT_STATE.md`. Add only: `log/actions.md`, `handovers/`, `episodes/`, `content/research/`. Others: change only what changed.

| When | Write to |
|---|---|
| Post, comment, schedule, routine made | `log/actions.md`, right away |
| Owner decides for a page | `golden.md` Quyết định |
| Goal or priorities change | `mission.md` |
| Permission given or taken back | `owner_rulings.md` |
| Lasting technical fact | MEMORY.md |
| Repeatable way of working | a skill (`skill_manage`) |
| Big event | `episodes/` |

## End of shift (after 17:00 or on stop)
Per page worked: `golden.md`, handover, MEMORY if needed, then overwrite `AGENT_STATE.md`. Then report: **Đã làm**, **Tiếp theo**, **Cần bạn**; add the counts line only if `owner_rulings.md` has `Báo cáo có số`.
