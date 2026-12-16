---
name: write-content
title: Write the texts of a package
description: Write posts, captions, blogs and internal news in the brand's voice, unlike recent posts; long pieces start with an outline.
triggers: viết bài, viết post, viết caption, viết blog, viết tin nội bộ, write a post, bản tiếng Anh
tags: content, writing, text
license: Unspecified
author: QACI Duo
---

# Write the texts of a package

## When to use
- Text rows in `direction.md`, or a quick text (one version).
- **Not for:** images (`plan-image`), a video script (`use-video-maker`).

## Inputs
| Input | Required | Default |
|---|---|---|
| `direction.md`, `sources.md`, `brand/brand.md` | package | quick text: owner's words |
| Length | no | Facebook 80–200 words, LinkedIn 150–250, blog 600–1000 |

## Procedure
1. Read `## Giọng văn` (`brand/brand.md`), ≤3 posts of this channel in `brand/bai-mau.md` (style, never facts), its lessons in `workstreams/content/golden.md` (≤6, newest). Vietnamese: the `vietnamese-style` skill.
2. Package text: `recent` of `cc.mjs dedupe --channel <c> --message "<…>" --brief <id>`. Keep the voice, reuse no opening or closing line; vary so a reader sees a new post (angle, format, evidence, person, closing). A series keeps its frame, label, voice: vary inside. A `standing` lesson wins.
3. Blog, long news, newsletter: a 3-5 line outline, [Viết luôn] [Đổi hướng], then write (routine: write).
4. Each message M marked for this text is in it. Hook first, one idea, plain words, no hype; English for its readers. Try hooks of different kinds (question, misconception, contrast, the reader's doubt, checklist); drop misreadable or clickbait ones. Short post: `## A`, `## B` in one file, angle and hook kind differ, same facts; name the kinds, suggest one. Then the soul's Craft check.
5. Facts (source levels 2, 4) from `sources.md` or an `F` line, marked `[n]`. Show sources only when the post uses outside ones: at the end of a blog, in the first comment of a short post.
   *Check:* no fact outside the notes.
6. Save `content/<id>/<asset>-v<n>.md`: `Asset · Kênh · Ngôn ngữ · Phiên bản · Bài học: <ids>`, `---`, the text, its AI label. A change is a new version.
7. `node content/cc.mjs asset --brief <id> --asset <a> --type text --version <n> --status draft --file <path> --channel <c> --topic <slug> --message "<M1>" --angle … --reader …`.
8. *Next:* open the `check-claims` skill (read its SKILL.md; path in your Imported skills list).

## Output
```
<asset> v<n> · <kênh> · <ngôn ngữ> · <số chữ>
<nội dung>
Nguồn: [1] … (nếu có nguồn ngoài)
Khác bài gần đây: <góc, kiểu hook>
Cần bạn: <chọn A hoặc B>
```

## Quality checklist
- [ ] Right length; each `[n]` sourced; unlike recent texts.

## Guardrails
**Never:** invent a quote, customer or number; promise a price, result.
**Ask first:** a tone or topic outside brand and rules.

## Example
**Request:** "Viết blog giới thiệu paper này."
**Response outline:** an outline with taps, then the blog.
