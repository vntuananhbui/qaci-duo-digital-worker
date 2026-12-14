---
name: research-question
title: Answer one deep question with sources
description: Take one question on request, plan it, search and cross-check it, and write a seven-part sourced report into research/<slug>/report.md.
triggers: research question, nghiên cứu giúp mình, tìm hiểu sâu, báo cáo nghiên cứu, deep research, research report, so sánh các tổ chức, tìm các giải thưởng, giải thưởng quốc tế, có thể tham gia
tags: listening, research, report
license: Unspecified
author: QACI Duo
---

# Answer one deep question with sources

Use this for one question that needs more than a search: a comparison, an eligibility check, a market or field picture. For the daily reading use `listen-external`.

## Steps

1. `research/<slug>/plan.md` holds the question in the owner's words, 4-6 sub-questions, which sources should answer each, the budget (default 15 `EXA_SEARCH` and 15 `EXA_GET_CONTENTS_ACTION`), and what would make you stop. Say the plan and the budget in one line to the owner before starting.
2. Search per sub-question with Exa, same rules as `listen-external`. Save raw results in `.scratch/` and record each search in `log/actions.md`.
3. Cross-check: two independent sources for every number, date or condition; the organizer's or the organization's own page for anything official. Keep a contradiction instead of choosing: write both, say which is official and mark the item uncertain.
4. Separate what a source says (fact), what someone judged (opinion, named) and what you conclude (inference, from facts you name). A claim with no source is not written.
5. `research/<slug>/report.md` in the seven parts: 1 executive summary (5 lines), 2 internal (what the owner's own exports say), 3 external (what the field says), 4 cross-source (agreements, contradictions), 5 opportunities and risks, 6 recommended actions with an owner role and a date, 7 sources and limitations (every link, what you could not verify).
6. Record what you found: opportunities through `upsert-opportunity`, verified and recorded exactly as `listen-external` step 4 says (`deadline_quote` required for `verified: true`); insights through `add-insight`, so later digests reuse them. Record only what concerns the organization in `mission.md` or its field. When the question is about another organization, keep its facts in this report: never `add-insight` them as the owner's organization, never copy them into `mission.md` or a `golden.md`.
7. Gaps: name what you could not verify and what you need from the owner to close it.

*Check:* every number appears in a page you opened; every date is on the organizer's own page or marked "chưa xác minh"; no link is only a search-results page.

## Output

`research/<slug>/report.md` (every source and limitation in part 7) attached with `attach_file`, together with a 3-line chat summary: the answer, the strongest source, what is still open.

## Example

Request: "Tìm các giải thưởng AI quốc tế trong 6 tháng tới mà viện có thể tham gia." Plan four sub-questions (which awards exist, eligibility, deadlines, fit with the labs), search, open each organizer page, record the awards, then report the ones worth entering with their verified deadlines and the ones that do not fit.

*Next:* `opportunities` tracks the deadlines; `digest` shares the useful part.

## Never
Write a claim with no source; trust one source for a number, date or condition; resolve a contradiction instead of keeping both; link a search-results page as a source; spend past the plan's budget without saying what was not searched.
