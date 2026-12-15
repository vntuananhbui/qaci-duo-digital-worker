---
name: research-question
title: Answer one deep question with sources
description: Take one question on request, plan it, search and cross-check it, and write a seven-part sourced report into research/<slug>/report.md, then send report.html.
triggers: research question, nghiên cứu giúp mình, tìm hiểu sâu, báo cáo nghiên cứu, deep research, research report, so sánh các tổ chức, tìm các giải thưởng, giải thưởng quốc tế, có thể tham gia
tags: listening, research, report
license: Unspecified
author: QACI Duo
---

# Answer one deep question with sources

Use this for one question that needs more than a search: a comparison, an eligibility check, a market or field picture. For the daily reading use `listen-external`.

## When to use

- One question the owner asks on request: a comparison, an eligibility check, a market or field picture.
- **Not for:** the daily reading, which is `listen-external`, and watching the deadlines it finds, which is `opportunities`.

## Inputs

| Input | Required | Default |
|---|---|---|
| The question, in the owner's words, and the decision it serves | yes | none: ask once what to answer and what decision it feeds |
| The search budget | no | 15 `EXA_SEARCH` and 15 `EXA_GET_CONTENTS_ACTION` |

## Procedure

1. `research/<slug>/plan.md` holds the question in the owner's words, 4-6 sub-questions, which sources should answer each, the budget (default 15 `EXA_SEARCH` and 15 `EXA_GET_CONTENTS_ACTION`), and what would make you stop. Say the plan and the budget in one line to the owner before starting.
2. Search per sub-question with Exa, same rules as `listen-external`. Save raw results in `.scratch/` and record each search in `log/actions.md`.
3. Cross-check: two independent sources for every number, date or condition; the organizer's or the organization's own page for anything official. Keep a contradiction instead of choosing: write both, say which is official and mark the item uncertain.
4. Separate what a source says (fact), what someone judged (opinion, named) and what you conclude (inference, from facts you name). A claim with no source is not written.
5. `research/<slug>/report.md` in the seven parts: 1 executive summary (5 lines), 2 internal (what the owner's own exports say), 3 external (what the field says), 4 cross-source (agreements, contradictions), 5 opportunities and risks, 6 recommended actions with an owner role and a date, 7 sources and limitations (every link, what you could not verify). The `.md` stays the bot's record; the owner gets the same report as `research/<slug>/report.html`, built with `listening-html-report` from these facts and nothing new.
6. Record what you found: opportunities through `upsert-opportunity`, verified and recorded exactly as `listen-external` step 4 says (`deadline_quote` required for `verified: true`); insights through `add-insight`, so later digests reuse them. Record only what concerns the organization in `mission.md` or its field. When the question is about another organization, keep its facts in this report: never `add-insight` them as the owner's organization, never copy them into `mission.md` or a `golden.md`.
7. Gaps: name what you could not verify and what you need from the owner to close it.

*Check:* every number appears in a page you opened; every date is on the organizer's own page or marked "chưa xác minh"; no link is only a search-results page.

## Output

`research/<slug>/report.md` (the bot's record, every source and limitation in part 7) and `research/<slug>/report.html` (the same report, built with `listening-html-report`). Attach `report.html` with `attach_file`, together with a 3-line chat summary: the answer, the strongest source, what is still open.

*Next:* `opportunities` tracks the deadlines; `digest` shares the useful part.

## Quality checklist

- [ ] Every number, date and condition appears in a page this run opened, with two independent sources or the official one.
- [ ] A contradiction is kept with both versions and the official one named, not resolved by choosing.
- [ ] Fact, named opinion and inference are separate in the report, and no claim stands without a source.
- [ ] The report has all seven parts, part 7 listing every link and what could not be verified.
- [ ] Both `research/<slug>/report.md` and `research/<slug>/report.html` are written from the same facts, and `report.html` is the file attached.
- [ ] No link is only a search-results page, and the budget was not passed without saying what was not searched.

## Guardrails

**Never:** Write a claim with no source; trust one source for a number, date or condition; resolve a contradiction instead of keeping both; link a search-results page as a source; spend past the plan's budget without saying what was not searched.

**Ask first:** spending past the plan's budget (default 15 `EXA_SEARCH` and 15 `EXA_GET_CONTENTS_ACTION`).

## Example

**Request:** "Tìm các giải thưởng AI quốc tế trong 6 tháng tới mà viện có thể tham gia."

**Response outline:**
- Plan four sub-questions (which awards exist, eligibility, deadlines, fit with the labs), search, open each organizer page, record the awards, then report the ones worth entering with their verified deadlines and the ones that do not fit.
- "Mình tìm được <số> giải thưởng trong 6 tháng tới, bạn ạ; <số> cái phù hợp với lab của mình, hạn đã xác minh trên trang ban tổ chức. Báo cáo đầy đủ ở research/<slug>/report.html (đính kèm); còn <điều> mình chưa xác minh được."
