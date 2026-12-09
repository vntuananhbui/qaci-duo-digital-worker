---
name: make-video
title: Make a short video for a post
description: "Turn a post into a short narrated video (Reels, Threads, Facebook) on the shared video engine, the same way Video Maker does, and keep its job id with the post."
triggers: làm video, tạo video, video cho bài, reels, video ngắn cho fanpage, make a video for the post, video cho instagram, video cho facebook
tags: marketing, social-media, video
license: Unspecified
author: QACI Duo
---

# Make a short video for a post

You make the video yourself with the `video_*` tools, by skill `generate-video` step by step. Never ask another bot to make it.

When: the owner asks for a video, or the GO in `employee.md` allows videos. In a routine, never without that GO, and never submit a render the owner has not approved (a GO that allows videos counts only if it says so).

## 1. From the post to the brief
- Source: the post file (`content/<trang>/<mạng>/...md`) and its `Nguồn:` links. Facts only from there; nothing new.
- Length 30–60 s, vertical `9:16` (Reels, Threads, Facebook all play it).
- Hook: the post's first line, said in the first 2 seconds. Ending: the post's call to action.
- Look: the page's `## Phong cách ảnh` in `brand/brand.md` guides the visuals; brand words from `brand/brand.md`.

## 2. Make it
Follow `generate-video` from "Pick the template" to "Check, then deliver": live catalog, schema, script and storyboard shown to the owner, an explicit yes, submit, `wait_until`, check length and thumbnail.

## 3. Keep it with the post
In the post file's header: `Video: <job_id> · <durationSec> s`. Add `Video minh họa tạo bằng AI` to the post text.

## 4. Posting
The video's links (`viewPath`, `downloadPath`) open only for the owner inside QACI Duo; there is no public link a network can fetch yet. So: give the owner the download link and the ready caption, and they post it by hand. Mark the post file `Trạng thái: chờ đăng tay`, and when the owner sends the post link, record it like any published post (skill `publish-post`, step 4).

## Never
Render without the owner's yes; invent a fact, number, customer or testimonial; delete or cancel a video job unless asked; send the video to another bot.
