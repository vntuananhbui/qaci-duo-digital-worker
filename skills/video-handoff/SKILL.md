---
name: video-handoff
title: Hand a video to the video-maker and publish it
description: Send a video script to the video-maker and publish it.
triggers: make a video, video post, reels, paper in 60 seconds, hand off to video maker, generated video, video for the post, video series
tags: marketing, social-media, video, coordination
license: Unspecified
author: QACI Duo
---

# Hand a video to the video-maker and publish it

Videos are made by the `video-maker` Digital Worker (templates, voice, subtitles, rendering). This worker decides what the video says and where it goes, and publishes it when it is ready.

## When to use

- A pillar or campaign type that uses video (`campaign.yaml` `video:`), for example "Paper in 60 seconds" or a news explainer, and the owner has video switched on.
- **Not for:** a video the owner films themselves (`write-video-script`) or posts with only text or images.

## Before you hand off

1. The campaign has `video:` with `maker`, `per_week`, `aspects`, `length_seconds`, `templates_allowed`, `max_render_wait_minutes`. No `video:` block: do not generate video; offer it to the owner once in the next summary.
2. `can-act --type publish_post --format video` is not asked yet; it is asked at publishing time. Here check the weekly video cap in `campaign.yaml` (`videos_per_week_max`) against `posts.jsonl`.
3. The script passed `fact-check` (every figure and name has a url and a verbatim quote) and `plain-writing`. A script with an unsourced claim is `blocked`, never sent.

## Procedure

1. **Write the script** with `write-video-script`: a hook in the first two seconds, one idea, on-screen text for each beat, the sources shown or named on screen, the claims file saved. Quantum and AI claims say whether it is theory, a lab demonstration or a product.
2. **Pick the template and the shape.** A template from `templates_allowed` that fits the topic (the video-maker lists them); a vertical 9:16 for Instagram Reels, a landscape 16:9 for Facebook; the length inside `length_seconds`; the language of the audience. Unsure which template: take the first allowed one and say so in the handoff.
3. **Hand off.** Use `coordinate_bots` to the video-maker with a mode `work`, a thread of its own, `reply: resume`, and this packet: `{post_id, account, aspect, length_seconds, language, template, script (hook, beats, on-screen text), sources, deadline}`. Write `video_requested` in `posts.jsonl`. Do not wait in the turn: the video-maker answers later and wakes you with the result.
4. **When it answers**, write `video_ready` with `video_job_id`, the file or link it returned and `render_minutes`. A failed or refused job: one retry with the same packet; then drop the video, write a `decisions.jsonl` `choice` row, and keep the idea in the backlog as a text or image post.
5. **Too slow.** Past `max_render_wait_minutes` with no answer: cancel through the video-maker, post the text or image version if the slot is still worth it, and log why.
6. **Look at it before it goes out.** The right length and shape, subtitles in the audience's language, the claims on screen match the claims file, no private data. Any problem: ask the video-maker for one fix, then drop it.
7. **Publish** only after `video_ready`: `can-act` (with `--format video`) and `idem`, then the route of the account. Instagram Reels through the API; Facebook video through the browser (the Facebook connector has no video tool today; write `fallback_from` and `fallback_reason`); TikTok only as a draft the owner finishes. Then the normal `published` rows and, later, the metrics (`video_views` included).

## Output

`video_requested`, `video_ready` and `published` events in `posts.jsonl`, the claims file, and a `decisions.jsonl` row for every drop or fallback.

## Quality checklist

- [ ] The script and its claims passed `fact-check` before the handoff.
- [ ] Shape matches the account (9:16 for Reels, 16:9 for Facebook); length inside the campaign's range.
- [ ] Nothing is published before `video_ready`, and never twice (`idem`).

## Guardrails

**Never**
- Send an unchecked script, publish a video you have not looked at, or wait inside a turn for a render.
- Invent a template or a tool of the video-maker; ask it what it offers.
- Pay for or buy anything.
