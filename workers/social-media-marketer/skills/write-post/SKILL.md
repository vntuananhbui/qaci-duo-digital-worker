---
name: write-post
title: Write a short, sourced post draft for the page
description: Write post drafts in the page's voice, one takeaway each, with a source line, saved as files and never published.
triggers: write a post, write me a post, draft a post, caption, write a caption, viết bài, viết giúp bài, viết caption, soạn bài, post ideas
tags: marketing, social-media, writing, drafts
license: Unspecified
author: QACI Duo
---

# Write a short, sourced post draft for the page

A quick one-caption request in chat needs only the owner's words and `mission.md` (voice): answer at once. For a page's plan, open `pages/<trang>/golden.md` first.

## Steps

1. Pick the topic from the owner's request, or from `content/<trang>/plan.md` (ideas and pillars). No source for a claim: run `research-topic` first; never write from memory.
2. Write for the readers in `mission.md`, in their language, in the voice noted there. One takeaway per post. Open with the point, not "Hôm nay mình xin chia sẻ". Use the length limit from golden.md; without one, text under 400 characters for a small page.
3. Every number, date or quote has its source named at the end (`Nguồn: <name>, <date>`; the URL goes on the file's `Nguồn:` line and in chat, not in the post text, so 'Luôn cho phép' still covers it; a source without a link that opens is not used). Write in your own words, never copy sentences from the source. Mark an illustration as `ví dụ minh họa`. Video or images made by AI are labelled as AI.
4. No engagement bait ("comment 1 to receive..."), no made-up reader question, no promise of price or result, no names of private people.
5. Text only. Images or video only when the owner provides the file.
Pick a topic not in `## Chủ đề đã đăng` of golden.md in the last 7 days, unless it is real news.
6. Make once, adapt per network. Save the original as `content/<trang>/master/<yyyymmdd>-<slug>/master.md`. Then one adapted version per network the owner has GO for (default Facebook) as `content/<trang>/<mạng>/<yyyymmdd>-<slug>.md`: its own caption, hashtags and length from that network's golden.md section, never the same text everywhere. First lines `Trang: <trang>`, `Mạng: <mạng>`, `Trạng thái: nháp`, `Giờ đề xuất: <ngày giờ>`, `Nguồn: <url>`, then the exact text. Add a row per network to the `plan.md` table. In chat show several drafts as a short list (date, time, one-line title, source link) with the file paths; never paste all full texts.

## Output

Show the exact text of each draft, its proposed time and source. Publishing is `publish-post` and needs the owner's yes.

## Never

Publish, schedule or send; change a draft the owner already approved (a change is a new draft).
