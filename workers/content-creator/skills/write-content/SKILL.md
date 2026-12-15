---
name: write-content
title: Write the texts of a package
description: Write posts, captions, blogs and internal news in Vietnamese or English, in the brand's voice, unlike recent posts; long pieces start with an outline.
triggers: viết bài, viết post, viết caption, viết blog, viết tin nội bộ, write a post, bản tiếng Anh
tags: content, writing, text
license: Unspecified
author: QACI Duo
---

# Write the texts of a package

## When to use
- Text rows in `direction.md`, or a quick text (at once, one version).
- **Not for:** images (`plan-image`), a video script (`use-video-maker`).

## Inputs
| Input | Required | Default |
|---|---|---|
| `direction.md`, `sources.md`, `brand/brand.md` | package | quick text: owner's words |
| Samples | no | none: skip |
| Length | no | Facebook 80–200 words, LinkedIn 150–250, blog 600–1000 |

## Procedure
1. Read `## Giọng văn` in `brand/brand.md`, ≤3 posts of this channel in `brand/bai-mau.md` (style only, never their facts), its `standing` lessons in `workstreams/content/golden.md` (≤6, newest first). Vietnamese: open the `vietnamese-style` skill (as in step 8).
2. Package text: read `recent` in `cc.mjs dedupe --channel <c> --message "<…>" --brief <id>`. Keep the voice, reuse no opening or closing line, change 2+ of: opening type, structure, example, call to action. Names, slogans, a set series may repeat; a `standing` lesson wins.
3. Blog, long news, newsletter: send a 3-5 line outline, ask [Viết luôn] [Đổi hướng], write after the answer (routine: write, say so).
4. Every message M of `direction.md` marked for this text is in it. Hook first, one idea, plain words, no hype; English: for its readers. Short post in a package: `## A` and `## B` in one file, one per angle, same facts; suggest one.
5. Claims, numbers and quotes come from `sources.md` or an `F` line; mark `[n]`, sources last.
   *Check:* no fact outside the notes.
6. Save `content/<id>/<asset>-v<n>.md`: `Asset · Kênh · Ngôn ngữ · Phiên bản · Bài học: <ids>`, a `---` line, the text with its AI label. A change is a new version.
7. Run `node content/cc.mjs asset --brief <id> --asset <asset> --type text --version <n> --status draft --file <path> --channel <c> --topic <slug> --message "<main message>" --angle … --reader …`.
8. *Next:* open the `check-claims` skill (read its SKILL.md; the exact path is in your Imported skills list).

## Output
```
<asset> v<n> · <kênh> · <ngôn ngữ> · <số chữ>
<nội dung>
Nguồn: [1] … [2] …
Khác bài gần đây: <cách mở, cấu trúc…>
Cần bạn: <chọn A hoặc B, nếu có>
```

## Quality checklist
- [ ] Right length; each `[n]` sourced; differs from recent texts.

## Guardrails
**Never:** invent a quote, customer or number; promise a price or result.
**Ask first:** a tone or topic outside the brand and rules.

## Example
**Request:** "Viết blog giới thiệu paper này."
**Response outline:** an outline with both taps; then the blog.
