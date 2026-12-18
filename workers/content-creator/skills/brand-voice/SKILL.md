---
name: brand-voice
title: Learn the brand voice from past posts
description: Read the organization's past posts, measure them with the helper, write the voice per channel with quoted evidence, keep the best few as samples, have the owner confirm each line.
triggers: học giọng văn, bài cũ, bài mẫu, viết giống, giọng văn bên mình, learn our voice, past posts
tags: content, brand, voice
license: Unspecified
author: QACI Duo
---

# Learn the brand voice from past posts

## When to use
- The owner sends or links past posts, picks "gửi vài bài cũ" after the sample set, or says the drafts do not sound like them.
- **Not for:** colors, logo, rules or the weekly plan (`creator-brand`).

## Inputs
| Input | Required | Default |
|---|---|---|
| 5-15 past posts per channel, written by the organization | yes | pasted text and files first, then site pages; none readable: ask for 5 pasted posts |
| Channel of each post | no | where it was posted; unknown: `chung` |

## Procedure
1. Collect the posts. Site pages: `EXA_GET_CONTENTS_ACTION`; a page you cannot read (a social page, a login): ask the owner to paste 5 posts. Exa off: only what the owner pasted. Skip reposts and other organizations' text.
   *Check:* never describe a post you did not read.
2. Save each to `.scratch/voice/<channel>-<n>.md`: source and date, a `---` line, the post. Run `node content/cc.mjs voice-stats --file <path>` on each.
3. Under `## Giọng văn` in `brand/brand.md`, one part per channel: `Đo được` (median and range of each number, with N posts), then 5 lines: voice, opening, close, words used, words avoided. Each line quotes at least 2 posts; fewer: end it with `(đoán)`. Bump the version and keep the old file, as `creator-brand` says.
4. Copy up to 3 best posts per channel, verbatim, into `brand/bai-mau.md` with source and date: the owner's picks first, then the newest.
5. Show the 5 lines and ask which is wrong: [Đều đúng] [Điều 1] … [Điều 5]. Fix only the line named; a confirmed line loses `(đoán)`.
6. Samples teach style only: never carry a fact, number or name from them into new content.
7. A brand `mới dựng` has no past posts: copy each post approved at first try into `bai-mau.md` (≤3 a channel); at 5 a channel run steps 2-5.

## Output
```
Mình đọc <n> bài <kênh>: <số đo chính, một câu>.
1) … 2) … 3) … 4) … 5) …
Đã kiểm: mỗi điểm trích từ ít nhất 2 bài; số đo từ cc.mjs voice-stats
Cần bạn: điểm nào chưa đúng?
```

## Quality checklist
- [ ] Every line quotes posts; every number comes from the helper; ≤3 samples a channel.

## Guardrails
**Never:** describe posts you did not read; copy a reader's comment or name.
**Ask first:** writing the voice when the owner did not ask (a routine); replacing a line the owner confirmed.

## Example
**Request:** "Học giọng văn từ 4 bài này." (4 Facebook posts pasted)
**Response outline:** measures the 4 posts, 5 lines with quotes (under 5 posts: numbers are a guide), asks which is wrong.
