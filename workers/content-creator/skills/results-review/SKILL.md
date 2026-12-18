---
name: results-review
title: Read the results of past posts and plan the next period
description: From the numbers the owner gives, compare posts in the same conditions by form, channel and series, say only what the numbers support, and plan the next period with few new guesses.
triggers: xem lại kết quả, kết quả bài đăng, bài nào hiệu quả, results review, kế hoạch kỳ sau
tags: content, results, plan
license: Unspecified
author: QACI Duo
---

# Read the results of past posts and plan the next period

## When to use
- The owner gives numbers of past posts (reach, reactions, comments, saves), or the Marketer shares them in `briefs/`; the end of a period.
- **Not for:** production and cost (`production-report`); lessons from the owner's changes (`content-feedback`).

## Inputs
| Input | Required | Default |
|---|---|---|
| Rows: date, channel, form, series, reach, interaction | yes | ask; never invent a row |
| Boosted or organic | no | ask; never mix them |

## Procedure
1. No numbers: ask for them and stop. Fewer than 5 rows for a form on a channel: say it is too few to conclude.
2. A simulated skeptic and editor (soul): does the data hold the conclusion?
3. Compare in the same conditions: the same channel, boosted with boosted. The top 20% are winners, the bottom 20% losers, the rest average. Group by form, channel, series.
   *Check:* every conclusion names the rows it rests on.
4. Plan the next period: about 70% keep a winning recipe, 20% variants of it (hook, channel, length), 10% new tests, at most 2 new guesses. Each change to `content/chien-thuat-dang-bai.md` traces to a row.
5. Write `content/ket-qua-<yyyymm>.md`; ask before changing the strategy file.
6. *Next:* `posting-strategy` (path in your Imported skills list).

## Output
```
Kỳ <từ–đến>: <n> bài; <a> thắng, <b> thua
Số liệu cho thấy: <kết luận> (dòng <…>)
Chưa đủ để kết luận: <điều gì>
Kỳ sau: 70% <công thức giữ> · 20% <biến thể> · 10% <thử>
```

## Quality checklist
- [ ] Every conclusion points to rows; same conditions; at most 2 new guesses.

## Guardrails
**Never:** conclude from fewer than 5 rows; use a number the owner did not give or a report you did not open; say a channel is best beyond the owner's numbers.
**Ask first:** changing `content/chien-thuat-dang-bai.md`.

## Example
**Request:** "Xem lại kết quả tháng này, mình dán số liệu 20 bài."
**Response outline:** winners and losers by form and channel, rows cited, a 70/20/10 plan with 2 guesses.
