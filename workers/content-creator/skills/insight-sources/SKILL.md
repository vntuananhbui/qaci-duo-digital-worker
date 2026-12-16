---
name: insight-sources
title: Keep the watchlist of where new insights come from
description: Build and tune content/insights/watchlist.md (origin sites, watched pages, queries per pillar, the organization's authors, similar organizations) and each Monday swap weak queries.
triggers: nguồn theo dõi, watchlist, thêm nguồn, bỏ nguồn, insight sources, truy vấn insight
tags: content, insights, sources
license: Unspecified
author: QACI Duo
---

# Keep the watchlist of where new insights come from

## When to use
- Onboarding once `content/plan.md` has pillars; Monday before the first scan; the owner adds or drops a source.
- **Not for:** a scan (`find-insights`); pillars (`creator-brand`).

## Inputs
| Input | Required | Default |
|---|---|---|
| Pillars in `content/plan.md`, `mission.md` | yes | — |
| Owner's sources, website | no | one `EXA_SEARCH` per pillar |

## Procedure
1. Create `content/insights/watchlist.md` once:
```
# Sổ nguồn · Phiên bản 1 · <ngày>
## Mảng: <tên mảng>
- Nguồn gốc: <domain>, <domain>
- Trang theo dõi: <url> · <vì sao> · ngày|tuần
- Truy vấn: Q01 vi "<…>" · Q02 en "<…>"
- Nguồn không lấy: <domain>
## Tác giả của tổ chức
- Tác giả: <tên>, <tên>
- Tổ chức: <tên>
## Tổ chức tương tự: <tên>
- Trang tin: <https://…>
## Thay đổi
- <ngày>: bản đầu
```
   Per pillar: 5-15 domains where news first appears (regulators, journals, rivals', releases), ≤5 watched pages, 2 Vietnamese and 2 English queries, each with a word from `Phạm vi`. Sites the owner or `Không lấy` rule out: `Nguồn không lấy`.
   Authors: the owner's or the site's staff page. 3-5 similar organizations: the owner's, else `giả định`. Old `## Đối thủ và đối tác`: move it there.
   *Check:* each domain answered a search; nothing guessed.
2. Show it once: [Dùng luôn] [Sửa] [Bỏ qua]; record the answer as D6 (soul); no answer: `giả định`.
3. Monday: `node content/cc.mjs insight score` and `insight terms`.
   - Swap each `replace` query for a variant (words, language, an `emerging` term); ≤2.
   - `quiet_hosts` 4 weeks running or `broken_hosts`: drop or replace.
   - `new_pillar_candidates`: propose a pillar in one line; the owner's yes: the `creator-brand` skill (read its SKILL.md; path in your Imported skills list).
4. Each change: bump `Phiên bản`, a `## Thay đổi` line (`<ngày>: <đổi gì> — <vì sao, có số>`).

## Output
```
Sổ nguồn v<n>: <n> mảng, <n> nguồn gốc, <n> trang theo dõi, <n> truy vấn
Đã đổi: <truy vấn hoặc nguồn — vì sao>
Cần bạn: <mảng mới đề xuất, nếu có>
```

## Quality checklist
- [ ] Each pillar has origins or queries; each change logged with its reason.

## Guardrails
**Never:** add or drop a pillar alone; add a private person's page.
**Ask first:** a new pillar; a source the owner dropped.

## Example
**Request:** "Thêm trang tin của Bộ KH&CN vào nguồn theo dõi."
**Response outline:** domain added, version bumped, one line.
