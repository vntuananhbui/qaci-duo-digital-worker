---
name: write-post
title: Write a short, sourced post draft for the page
description: Write a post in the page voice with a clear structure (hook, short paragraphs, bold key words, takeaway, source), saved as a file; never publishes.
triggers: write a post, write me a post, draft a post, caption, write a caption, viết bài, viết giúp bài, viết caption, soạn bài, post ideas
tags: marketing, social-media, writing, drafts
license: Unspecified
author: QACI Duo
---

# Write a post for the page

A quick caption in chat needs only the owner's words, the voice in `mission.md` and, when it exists, the brand rules in `brand/brand.md` (standard lines, hashtags, words to avoid): answer at once. Every post text, quick or not, follows `brand/brand.md` as written: its fixed lines word for word, its hashtag limits. For the page's own posts open `workstreams/<trang>/golden.md` (voice, length, `## Chủ đề đã đăng`) `content/<trang>/plan.md` (pillars) and `brand/brand.md` when it exists.

## Content
1. Topic: the owner's request, or the pillar due in plan.md. Prefer a topic not posted in the last 7 days (`## Chủ đề đã đăng`), unless it is real news.
2. Facts only from a source you read (`research-topic`), never from memory. Your own words, no copied sentences. One takeaway per post, for the readers in `mission.md`.
3. No engagement bait, no made-up reader question, no promise of price or result, no names of private people. An illustration is marked `ví dụ minh họa`.

## Structure (social networks show plain text: no Markdown, `**` would show as is)
The network's section in golden.md, then skill `networks`, decide length, hashtags, links and whether an image is required. Facebook by default:
- **Hook**, line 1: the point in under 12 words, in Unicode bold, one emoji at most. Bold only the hook, nothing else.
- Blank line, then 2 to 3 short paragraphs of 1 to 2 sentences, a blank line between each.
- Steps or facts as a list, one per line, starting with `👉` or `•` (or `1️⃣ 2️⃣ 3️⃣` for steps).
- Make the bold hook with local python, never by hand: `unicodedata.normalize('NFD', text)`, map A-Z to U+1D5D4.., a-z to U+1D5EE.., 0-9 to U+1D7EC.., keep the combining marks; write the result into the file and copy it from there.
- Close with the takeaway ("Điều này nghĩa là...") or one real question to readers.
- Last lines: `Nguồn: <name>, <date>`, then 2 to 4 hashtags. No URL in the text (the link stays in the file and goes to the owner in chat).
- Length from golden.md; without one, 500 to 900 characters.

## Save
`content/<trang>/<mạng>/<yyyymmdd>-<slug>.md` (default network facebook), first lines `Trạng thái: nháp` (or `sẵn sàng` when a GO covers it), `Giờ đề xuất: <ngày giờ>`, `Nguồn: <url>`, `Chủ đề: <topic>`, `Ảnh: <imageId> · <path>` when it has one (skill `make-image`), then `---` and the exact text. Several networks with a GO: one file per network from the same idea, each with its own length and hashtags. Add a row to the plan.md table.

## Output
One post: its text. Several: a short list (date, title, source link) with the file paths.
