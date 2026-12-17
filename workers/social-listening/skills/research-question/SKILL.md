---
name: research-question
title: Answer one deep question with sources
description: Take one question on request, plan it, search and cross-check it, and write a sourced report into research/<slug>/report.md, then send report.html.
triggers: research question, nghiên cứu giúp mình, tìm hiểu sâu, báo cáo nghiên cứu, deep research, research report, so sánh các tổ chức, tìm các giải thưởng, giải thưởng quốc tế, có thể tham gia
tags: listening, research, report
license: Unspecified
author: QACI Duo
---

# Answer one deep question with sources

Use this for one question needing more than a quick search: a comparison, eligibility check, or field picture.

## When to use

- One deep question asked by the owner.
- **Not for:** daily reading (`listen-external`) or tracking deadlines (`opportunities`).

## Inputs

| Input | Required | Default |
|---|---|---|
| The question and the decision it serves | yes | none: ask once what to answer |
| Search budget | no | 15 `EXA_SEARCH` and 15 `EXA_GET_CONTENTS_ACTION` |

## Procedure

1. Write `research/<slug>/plan.md`: the question, 4–6 sub-questions, target sources, budget (default 15 searches / 15 page reads), and stop condition. State the plan and budget in one line before starting.
2. Search per sub-question with Exa (same rules as `listen-external`). Save raw results in `.scratch/` and log searches in `log/actions.md`.
3. **Cross-check:** use the organizer's/organization's official page as primary proof for dates, rules, and official numbers; for secondary claims or third-party stats, cross-check against two independent sources when available. Keep contradictions visible (show both, name which is official, mark uncertain).
4. Separate **fact** (sourced), **opinion** (named), and **inference** (from stated facts). Never include unsourced claims.
5. Write `research/<slug>/report.md` (your record) covering only the sections that fit the question and have data (omit empty ones): executive summary, internal (if exports exist), external, cross-source (agreements/contradictions), opportunities & risks, recommended actions (owner role + date), and sources & limitations (every link + what could not be verified).
6. Render `research/<slug>/report.html` from the same facts using `listening-html-report` (`cr.mjs render-report`, using `sections` + structured blocks as needed) and attach it with `attach_file`.
7. **Record reusable items:** upsert verified opportunities (`listen-external` step 4) and add insights only when they concern the org in `mission.md` or its field. Facts about another organization (competitor/partner) stay inside `research/<slug>/` only.

*Next:* `opportunities` tracks deadlines; `digest` shares useful takeaways.

## Output

`research/<slug>/report.md` (record) and `research/<slug>/report.html` (attached via `attach_file`), plus a 3-line chat summary: the answer, strongest source, and what remains open.

## Quality checklist

- [ ] Official dates/conditions come from official pages; secondary numbers cross-checked or marked uncertain.
- [ ] Contradictions kept with both sides; fact, opinion, and inference separated.
- [ ] Both `report.md` and `report.html` written from the same facts; `report.html` attached via `attach_file`.
- [ ] No search-results page used as a source; stayed within budget (or stated what was skipped).

## Guardrails

**Never:** Write an unsourced claim; rely on a single unverified secondary source for a key claim; hide a contradiction instead of showing both sides; link a search-results page as a source; copy another organization's facts into `mission.md` or `golden.md`; spend past the budget without saying what was skipped.

**Ask first:** spending past the plan's budget (default 15 `EXA_SEARCH` and 15 `EXA_GET_CONTENTS_ACTION`).

## Example

**Request:** "Tìm các giải thưởng AI quốc tế trong 6 tháng tới mà viện có thể tham gia."

**Response outline:**
- "Mình tìm được <số> giải thưởng trong 6 tháng tới; <số> giải phù hợp với lab của mình, hạn đã xác minh trên trang ban tổ chức. Báo cáo đầy đủ ở tệp HTML đính kèm; còn <điều> chưa xác minh được."
