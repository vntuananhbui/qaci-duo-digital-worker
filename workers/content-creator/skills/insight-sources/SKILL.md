---
name: insight-sources
title: Keep the watchlist of where new insights come from
description: Build and tune content/insights/watchlist.md, the origin sites, watched pages and queries in several languages for each content pillar, and each Monday swap weak queries and raise emerging terms.
triggers: nguồn theo dõi, watchlist, thêm nguồn, bỏ nguồn, insight sources, truy vấn insight
tags: content, insights, sources
license: Unspecified
author: QACI Duo
---

# Keep the watchlist of where new insights come from

## When to use
- Onboarding once `content/plan.md` has pillars; Monday before the first scan; the owner adds or drops a source.
- **Not for:** running a scan (`find-insights`) or changing pillars (`creator-brand`).

## Inputs
| Input | Required | Default |
|---|---|---|
| Pillars in `content/plan.md` (`Phạm vi`, `Không lấy`), `mission.md` | yes | — |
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
## Đối thủ và đối tác: <tên>
## Thay đổi
- <ngày>: bản đầu
```
   Per pillar: 5-15 domains where news first appears (regulators, journals, rivals' news pages, release pages), at most 5 watched pages, 2 Vietnamese and 2 English queries (another language when the field uses it), each with a word from the pillar's `Phạm vi`. A site the owner or `Không lấy` rules out goes under `Nguồn không lấy`.
   *Check:* each domain answered a search; nothing guessed.
2. Show it once: [Dùng luôn] [Sửa] [Bỏ qua]; record the answer as D6 (soul); no answer: `giả định`.
3. Monday: `node content/cc.mjs insight score` and `insight terms`.
   - Swap each `replace` query for a variant (other words, language, or an `emerging` term); at most 2.
   - A `quiet_hosts` domain 4 weeks running, or a `broken_hosts` one: drop or replace it.
   - `new_pillar_candidates`: propose a pillar in one line; the owner's yes: open the `creator-brand` skill (read its SKILL.md; the exact path is in your Imported skills list).
4. Each change: bump `Phiên bản`, a line under `## Thay đổi` (`<ngày>: <đổi gì> — <vì sao, có số>`).

## Output
```
Sổ nguồn v<n>: <n> mảng, <n> nguồn gốc, <n> trang theo dõi, <n> truy vấn
Đã đổi: <truy vấn hoặc nguồn — vì sao>
Cần bạn: <mảng mới đề xuất, nếu có>
```

## Quality checklist
- [ ] Every pillar has origins or queries; each change logged with its reason.

## Guardrails
**Never:** add or drop a pillar alone; add a private person's page.
**Ask first:** a new pillar; a source the owner dropped.

## Example
**Request:** "Thêm trang tin của Bộ KH&CN vào nguồn theo dõi."
**Response outline:** domain added to the pillar, version bumped, one line.
