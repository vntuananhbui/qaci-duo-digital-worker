---
name: sentiment-themes
title: Label sentiment and name themes
description: Give every insight one sentiment and up to five short themes behind a verbatim quote, and build the theme block a digest uses from the helper's counts.
triggers: sentiment, cảm xúc, thái độ, chủ đề nổi bật, mọi người quan tâm gì, mọi người nghĩ gì, themes, what people care about, bàn gì về, người ta nói gì
tags: listening, sentiment, themes
license: Unspecified
author: QACI Duo
---

# Label sentiment and name themes

## When to use

- Every insight being written needs its sentiment and its themes, or the owner asks what people care about this week.
- **Not for:** counting and digesting the block — use `digest`; reading the exports themselves — `listen-internal`.

## Inputs

| Input | Required | Default |
|---|---|---|
| The insight and the evidence quote behind it | yes | no quote: no label and no theme |
| `node listening/cr.mjs themes --days 30` (to reuse a theme) and `--days 7 --compare` (to count) | yes | too few insights for a window: say the reading is too thin to speak of a mood |

## Procedure

1. One sentiment per insight, from these four only: `positive`, `negative`, `mixed`, `neutral`. Always with a verbatim quote from this run's evidence that shows it. Example: a queue complaint quoted as "ba tuần rồi vẫn chưa được cấp máy" is negative; a thank-you note quoted as "cảm ơn anh chị đã hỗ trợ" is positive.
2. A theme is a short subject, lowercase, 2-4 words, never a feeling: `compute access`, `quantum seminar`, `cfp deadline`, `hiring`. Reuse a theme from `node listening/cr.mjs themes --days 30` before inventing one; at most five on one insight.
3. Concepts, not words: "máy chủ" and "cluster" in the same story share one theme. Do not open a new theme for the same subject in a second run.
4. Never count by hand. Every number in a report comes from `node listening/cr.mjs themes --days 7 --compare`: `themes` is the current window, `previous` the window before, `rising` and `falling` the names that grew or shrank. The window counts an insight by the date its evidence was published, not by the date you recorded it; the date range you write next to a count is that same window.
5. The block a digest uses (top five themes), in the owner's language:

```markdown
### Mọi người quan tâm gì
| Chủ đề | Số lần | Câu trích |
|---|---|---|
| compute access | 5 | "ba tuần rồi vẫn chưa được cấp máy" |

**Họ thích:** …  **Họ khó chịu:** …
**Đang lên:** …  **Đang lắng:** …   (chỉ khi `previous` có dữ liệu)
```

6. Say it once, in the block's last line: "Đây là mẫu từ các bản export và kết quả tìm được, không phải toàn bộ cộng đồng."

*Check:* every label has its verbatim quote; every number comes from `themes`, never from a hand count; a theme is reused before a new one is opened.

## Output

One sentiment from the four and up to five themes on every insight, then the block under step 5: the top five themes, each with its count from the helper and one verbatim quote, `Họ thích` / `Họ khó chịu`, `Đang lên` / `Đang lắng` only when `previous` has data, and the sample line last.

*Next:* `digest` uses the block; `feedback` changes what counts as a topic.

## Quality checklist

- [ ] Every sentiment is one of the four, and a verbatim quote from this run's evidence sits behind it.
- [ ] Every theme is a short lowercase subject, not a feeling, and at most five sit on one insight.
- [ ] Every count comes from `themes --days 7 --compare`, with the window's date range beside it.
- [ ] `Đang lên` / `Đang lắng` appear only when `previous` has data.
- [ ] The block ends with the sample line, and no theme is named after a person or a private group.

## Guardrails

**Never:** Label a statement you cannot quote; name a theme after a person or a private group; turn a count from `previous` into a trend when that window has no data.

**Ask first:** quoting a document marked confidential outside the private section of the owner's own report.

## Example

**Request:** "Tuần này mọi người quan tâm gì?"

**Response outline:**
- The block under step 5 with the top five themes and one quote each, then one line from the helper: "Đang lên: compute access" (`rising`), with the counts of `themes` and `previous` beside it.
- "Tuần này <số> chủ đề nổi nhất là <chủ đề>, bạn ạ, mỗi cái mình kèm một câu trích và số lần từ <khoảng ngày>. Đây là mẫu từ các bản export và kết quả tìm được, không phải toàn bộ cộng đồng."
