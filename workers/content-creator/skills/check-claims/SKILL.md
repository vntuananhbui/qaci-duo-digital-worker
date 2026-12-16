---
name: check-claims
title: Check every claim of a draft against its source
description: Sort the drafts' sentences by source level and give every name, date, number, quote and research result a source opened in this job, a brand fact or a document place, or correct or remove it.
triggers: kiểm chứng, fact check, check the claims, kiểm tra nguồn, nguồn ở đâu, verify this post
tags: content, sources, fact-check
license: Unspecified
author: QACI Duo
---

# Check every claim of a draft against its source

## When to use
- Every draft before QA and review; again after any edit.
- **Not for:** grammar, tone, format (`content-qa`).

## Inputs
| Input | Required | Default |
|---|---|---|
| Drafts of the package, `sources.md` | yes | — |
| `F` lines in `brand/brand.md` | no | none: no claim about the organization |

## Procedure
1. Sort each sentence by the soul's four source levels. List levels 2 and 4: names of products or projects, dates, numbers, amounts, quotes, people, laws, research results, a field's present state; numbers in examples too. Level 3: a row with `kiến thức nền` as source and status. Level 1: none.
   *Check:* no level 3 sentence holds a number, date, ranking or a present-tense word ("hiện nay", "chưa", "mới nhất"); a sensitive topic has no level 3.
2. Source each one:
   - about the organization: an `F` line;
   - from a document: the file and its page, section or minute;
   - from the web: open the page with `EXA_GET_CONTENTS_ACTION`, copy the supporting sentence verbatim. A page that won't open: the soul's steps (Tools); still nothing or Exa off: remove it, or `[Cần bổ sung]` if about the organization.
   *Check:* the quote is found character for character in what you opened.
3. Mark each `sourced`, `corrected` (change the draft to match) or `removed` (delete it; never soften it into "nhiều", "khoảng").
4. Research: say theory, lab result or product; "faster than" or "breakthrough" needs the problem, conditions and source, else remove it. A number keeps the qualifier that changes its meaning (in simulation, in one country).
5. A gap about the organization: `[Cần bổ sung: <what>]`; it blocks delivery.
6. Write `content/<id>/claims.md`: `| asset | nhận định | nguồn | trích nguyên văn | trạng thái | ngày kiểm |`.
7. *Next:* the `content-qa` skill (read its SKILL.md; path in your Imported skills list).

## Output
```
<n> nhận định: <a> có nguồn, <b> đã sửa, <c> đã bỏ
Đã kiểm: claims.md, mỗi dòng mức 2, 4 có nguồn và câu trích
Cần bạn: <[Cần bổ sung: …], nếu có>
```

## Quality checklist
- [ ] Each claim has a row; removed ones are gone from the draft.

## Guardrails
**Never:** a link or quote from memory; cite a page you did not open; a quote without its speaker.
**Ask first:** publishing the words of a real person (they must have agreed).

## Example
**Request:** (draft says "giảm 40% lỗi" from the paper.)
**Response outline:** finds 38% on page 6, corrects it, notes "thí nghiệm, 49 qubit".
