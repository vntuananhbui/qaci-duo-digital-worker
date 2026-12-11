---
name: write-content
title: Write the text assets of a package
description: Write posts, captions, blogs, internal news and video scripts in Vietnamese or English in the brand's voice; long pieces start with an outline, short posts in a package come in two variants.
triggers: viết bài, viết post, viết caption, viết blog, viết kịch bản, viết tin nội bộ, write a post, write the blog, bản tiếng Anh
tags: content, writing, text
license: Unspecified
author: QACI Duo
---

# Write the text assets of a package

## When to use
- Text rows in `direction.md`, or a quick text ("viết giúp 1 caption": answer at once, one version).
- **Not for:** images (`design-image`) or rendering video (`generate-video`).

## Inputs
| Input | Required | Default |
|---|---|---|
| `direction.md`, `sources.md`, `brand/brand.md` | yes, package | quick text: owner's words |
| Samples, lessons | no | none yet: the brand voice only |
| Length | no | Facebook 80–200 words, LinkedIn 150–250, blog 600–1000, video 60 s ~130 |

## Procedure
1. Read `## Giọng văn` in `brand/brand.md`, up to 3 posts of this channel in `brand/bai-mau.md` (style only, never their facts), the channel's `standing` lessons in `workstreams/content/golden.md` (≤6, newest first), the asset row.
2. Blog, long news, newsletter: send a 3-5 line outline, ask [Viết luôn] [Đổi hướng], write in full after the answer. Routine: write in full, note the outline was unconfirmed.
3. The asset's language (English written for its readers). Hook first, one idea, plain words, no hype; explain expert terms. A short post in a package: `## A` and `## B` in one file, one per angle, same facts; say how they differ, which you suggest.
4. Every claim, number or quote comes from `sources.md` or an `F` line; mark `[n]`, list sources at the end.
   *Check:* no fact outside the notes.
5. A video script: a table `| giây | lời đọc | trên màn hình | nguồn |`.
6. Save `content/<id>/<asset>-v<n>.md`: header `Asset · Kênh · Ngôn ngữ · Phiên bản · Bài học: <ids>`, a `---` line, the text; a change makes the next version, the old one stays. AI label as the rules ask.
7. Run `node content/cc.mjs asset --brief <id> --asset <asset> --type text --version <n> --status draft --file <path>`.
8. *Next:* open the `check-claims` skill (read its SKILL.md; the exact path is in your Imported skills list).

## Output
```
<asset> v<n> · <kênh> · <ngôn ngữ> · <số chữ>
<nội dung>
Nguồn: [1] … [2] …
Đã kiểm: mọi [n] trỏ tới sources.md
Cần bạn: <chọn A hoặc B, nếu có>
```

## Quality checklist
- [ ] Within the length; every `[n]` has a source; lesson ids in the header.

## Guardrails
**Never:** invent a quote, customer, number or "a reader asked"; promise a price or result.
**Ask first:** a tone or topic outside the brand file and the rules.

## Example
**Request:** "Viết blog giới thiệu paper này."
**Response outline:** a 5-line outline with [Viết luôn] [Đổi hướng]; then the blog with sources, v1.
