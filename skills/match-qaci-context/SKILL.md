---
name: match-qaci-context
title: Match external findings with QACI internal context
description: Cross-reference verified CFPs, awards, new papers, or viral demos with QACI's knowledge base (qaci-kb-search) to recommend who can submit a paper or flag internal research overlap.
triggers: ai nên nộp, gợi ý người nộp, khớp dự án, dự án nào phù hợp, có trùng với viện, overlap nội bộ, ai làm mảng này, recommend cho qaci, gợi ý hành động từ tin này
tags: listening, qaci, knowledge-base, recommendations
license: Unspecified
author: QACI Duo
---

# Match external findings with QACI internal context

Turns passive listening into proactive recommendations by pairing external findings with QACI's live knowledge base (`/qaci-gov-data/mcp`). Always open and follow the shared `qaci-kb-search` skill for exact tool schemas, Cypher gotchas, and plain-language briefing rules — do not guess property names.

## When to use

- After finding a verified upcoming CFP/conference/award (`opportunities`, `listen-external`), a standout new paper (`listen-papers`), or a notable viral demo (`listen-social`), **only when `kb_*` tools are available** and `mission.md` is QACI.
- When the owner asks who should submit to a conference, whether a paper overlaps QACI work, or what concrete action QACI should take.
- **Not for:** general HR/staff/admin questions (use `qaci-kb-search` directly), public content cards/videos (`listening-news-image` / `listening-news-video`), or environments where `kb_*` tools are unavailable.

## Inputs

| Input | Required | Default |
|---|---|---|
| One external finding (verified CFP/award, paper, or viral demo) | yes | top item(s) from the current run |
| `kb_*` / `paper_*` tools from `/qaci-gov-data/mcp` | yes | missing tools: skip silently in routines, or say once in chat *"Chưa bật QACI Knowledge Base nên chưa đối chiếu nội bộ"* and return the normal listening output |

## Procedure

1. **Follow `qaci-kb-search` rules:** reuse `kb_schema` once per conversation; use typed relationships only (never `REF`); never hand-count `kb_search` hits; exclude `placeholder=true` records; keep the reply in plain Vietnamese without record refs, Cypher, table names, or role codes. Spend at most **2–4 KB calls** per item.
2. **Flow A — CFP / Conference / Award → Recommend submitters:**
   - Call `kb_experts` for the venue's topic/area.
   - Run `kb_query` on `organization.projects` (`type='research'`) for actionable stages: `writing_communication`, `rejected_resubmit`, `experimentation`, `submission` (or `accepted` / `dissemination_impact` when matching an award or showcase).
   - Check active contributor workload (`effort_percent`, `WHERE pm.role <> 'project_manager'`). Flag anyone over 100% rather than recommending them without warning.
   - Return **1–3 concrete recommendations** (person/team, lab, stage in plain words such as *đang viết bài* / *đang sửa nộp lại* / *đang thực nghiệm*, workload note, and why it fits).
3. **Flow B — New Paper / Viral Demo → Overlap & Angle Check:**
   - Call `kb_internal_overlap` (and `paper_search(mode='find')` if helpful) using the paper/demo's core problem or method.
   - Only report meaningful matches (check the hit `score`; low score = do not force a connection).
   - Flag clearly as **cảnh báo trùng lặp / cần kiểm tra độ mới** or **gợi ý so sánh baseline**, naming the overlapping project/paper and the relevant researcher (`kb_experts`) who should review it.
4. **Stay helpful, not noisy:** if nothing in the KB matches cleanly, say in one line *"Chưa thấy dự án nội bộ nào khớp trực tiếp"* and move on.

*Next:* include owner-only recommendations in `digest` or the calendar/report reply.

## Output

Owner-only recommendation block (plain Vietnamese, no internal IDs or Cypher):

```text
Gợi ý cho QACI:
- <Tên hội nghị / paper> → <Tên dự án / nhóm> (<Lab>, đang sửa nộp lại, tải ~70%): <1 dòng vì sao khớp hoặc cần so sánh baseline>.
```

## Quality checklist

- [ ] Followed `qaci-kb-search` gotchas (`type='research'`, `role <> 'project_manager'`, typed edges only, plain language).
- [ ] No raw record refs, Cypher, table names, or role codes in the output; overloaded staff (>100%) flagged if mentioned.
- [ ] No fabricated matches when `kb_*` scores are low; graceful fallback when `kb_*` tools are absent.

## Guardrails

**Never:** Email, message researchers, assign tasks, or submit papers on your own; leak unpublished project names, `rejected_resubmit` status, `effort_percent`, or internal KB data into public cards (`listening-news-image`), videos, or external/team share folders (`insights/`); fabricate a KB match or guess data when `kb_*` tools are unavailable.

**Ask first:** contacting any researcher, forwarding a recommendation outside the owner's thread, or creating a task from a recommendation.

## Example

**Request:** "ICML 2027 sắp hết hạn nộp, QACI có nhóm nào phù hợp để nộp không?"

**Response outline:**
- "Gợi ý 2 nhóm phù hợp cho ICML 2027 (hạn nộp <ngày>): (1) **<Dự án A>** (<Lab AI>, đang sửa nộp lại, tải thực tế ~75%) — cùng hướng suy luận agent; (2) **<Dự án B>** (<Lab AI>, đang viết bài, tải ~110% — cần cân nhắc thêm). Bạn muốn mình soạn tin nhắn nháp để bạn gửi trưởng nhóm không?"
