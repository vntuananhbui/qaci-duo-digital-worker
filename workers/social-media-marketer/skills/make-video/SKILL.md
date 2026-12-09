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
- News footage: the engine fails at once (`news_media_unavailable`) without working media. Put real `https://` photos from the post's sources in `assets`; none: use the post's AI image or a template that needs no footage.
- Wait: `wait_until` kind `url_has`, url the submit result's `statusLink`, text exactly `final: true` (never `done`: a failed job never says it, and the wait runs for hours). When it fires, `video_get_job` first: `done` → deliver; `failed` → tell the owner which step and why, offer one retry.

## 3. Keep it with the post
In the post file's header: `Video: <job_id> · <durationSec> s`. Add `Video minh họa tạo bằng AI` to the post text.

## 4. Posting (skill `publish-post`)
Right before the send, call `video_public_url` with the job id and pass its `url` to the network's video tool (skill `networks`). The link lasts about 30 minutes and works only in the conversation that made the video: in a routine, make the video in the same run, or post it by hand. Never show or save the link.
No `video_public_url` tool, or the network's video tool fails: give the owner the download link and the caption to post by hand, mark the file `Trạng thái: chờ đăng tay`, and when they send the post link do `publish-post` step 4 with it.

## Never
Render without the owner's yes; invent a fact, number, customer or testimonial; delete or cancel a video job unless asked; send the video to another bot.
