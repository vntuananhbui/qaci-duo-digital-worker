---
name: check-claims
title: Check every claim of a draft against its source
description: List every name, date, number, quote and research result in the drafts of a package and give each one a source opened in this job, a brand fact id or a place in a document, or correct it, or remove it.
triggers: kiểm chứng, fact check, check the claims, kiểm tra nguồn, nguồn ở đâu, verify this post
tags: content, sources, fact-check
license: Unspecified
author: QACI Duo
---

# Check every claim of a draft against its source

## When to use
- Every draft before QA and review; again after any edit.
- **Not for:** grammar, tone and format (`content-qa`).

## Inputs
| Input | Required | Default |
|---|---|---|
| Drafts of the package, `sources.md` | yes | — |
| `F` lines of `brand/brand.md` | no | none: no claim about the organization |

## Procedure
1. List the claims: names of products or projects, dates, numbers, amounts, quotes, people, laws, research results; numbers inside examples too.
2. Source each one:
   - about the organization: an `F` line;
   - from a document: the file and its page, section or minute;
   - from the web: open the page with `EXA_GET_CONTENTS_ACTION` and copy the supporting sentence verbatim. A page that will not open: the soul's steps (Tools); still nothing, or Exa off: the claim cannot be checked; remove it, or `[Cần bổ sung]` when it is about the organization.
   *Check:* the quote is found character for character in what you opened.
3. Mark each `sourced`, `corrected` (change the draft to match) or `removed` (delete it; never soften it into "nhiều", "khoảng").
4. Research: say theory, lab result or product; a "faster than" or "breakthrough" claim needs the problem, conditions and source, else remove it. A number keeps the qualifier that changes its meaning (only in simulation, still the largest, in one country).
5. A gap about the organization becomes `[Cần bổ sung: <what>]` and blocks delivery.
6. Write `content/<id>/claims.md`: `| asset | nhận định | nguồn | trích nguyên văn | trạng thái | ngày kiểm |`.
7. *Next:* open the `content-qa` skill (read its SKILL.md; the exact path is in your Imported skills list).

## Output
```
<n> nhận định: <a> có nguồn, <b> đã sửa, <c> đã bỏ
Đã kiểm: claims.md, mỗi dòng có link hoặc vị trí và câu trích nguyên văn
Cần bạn: <[Cần bổ sung: …], nếu có>
```

## Quality checklist
- [ ] Every claim has a row; removed claims are gone from the draft.

## Guardrails
**Never:** type a link or quote from memory; cite a page you did not open; keep a quote without its speaker.
**Ask first:** publishing the words of a real person (they must have agreed).

## Example
**Request:** (draft says "giảm 40% lỗi" from the paper.)
**Response outline:** finds 38% on page 6, corrects it, notes "thí nghiệm, 49 qubit".
