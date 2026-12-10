---
name: write-content
title: Write the text assets of a package
description: Write and edit posts, captions, blogs, internal news, research introductions, video scripts and headlines in Vietnamese or English, in the brand's voice and within each channel's limits.
triggers: viết bài, viết post, viết caption, viết blog, viết kịch bản, viết tin nội bộ, write a post, write the blog, bản tiếng Anh
tags: content, writing, text
license: Unspecified
author: QACI Duo
---

# Write the text assets of a package

## When to use
- Text rows of the asset list in `direction.md`, or a quick text from the owner ("viết giúp 1 caption": answer at once).
- **Not for:** images (`design-image`) or rendering video (`generate-video`).

## Inputs
| Input | Required | Default |
|---|---|---|
| `direction.md`, `sources.md`, `brand/brand.md` | yes for a package | quick text: the owner's words |
| Channel limits | no | Facebook 80–200 words, LinkedIn 150–250, blog 600–1000, video 60 s about 130 words |

## Procedure
1. Read the brand voice (nên, không nên, sample posts) and the asset row.
2. Write in the asset's language; an English version is written for its readers, not translated word for word.
3. Hook in the first line, one idea per asset, plain words, no hype; explain expert terms.
4. Every claim, number or quote comes from `sources.md` or an `F` line; mark it `[n]` and list the sources at the end.
   *Check:* no fact appears that is not in the notes.
5. A video script is a table `| giây | lời đọc | trên màn hình | nguồn |`.
6. Save `content/<id>/<asset>-v<n>.md` with a header `Asset · Kênh · Ngôn ngữ · Phiên bản`; a change makes the next version and keeps the old one. Add the AI label the rules ask for.
7. Run `node content/cc.mjs asset --brief <id> --asset <asset> --type text --version <n> --status draft --file <path>`.
8. *Next:* open the `check-claims` skill (read its SKILL.md; the exact path is in your Imported skills list).

## Output
```
<asset> v<n> · <kênh> · <ngôn ngữ> · <số chữ>
<nội dung>
Nguồn: [1] … [2] …
**Verified:** mọi [n] trỏ tới sources.md
**Needs your decision:** <giọng hoặc độ dài cần chọn, hoặc không>
```

## Quality checklist
- [ ] Within the channel's length; every `[n]` has a source.

## Guardrails
**Never:** invent a quote, customer, number or "a reader asked"; promise prices or results.
**Ask first:** a tone or topic outside `brand/brand.md` and `content/rules.md`.

## Example
**Request:** "Viết 2 post Facebook từ paper này."
**Response outline:** two posts with different hooks, under 200 words each, sources listed, saved as v1.
