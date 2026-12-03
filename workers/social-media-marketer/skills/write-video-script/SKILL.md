---
name: write-video-script
title: Write a short-video script (TikTok, Reels)
description: A short video script with a 2-second hook.
triggers: tiktok script, reels script, video script, short video, write a script, next week s tiktok, script for reels, short-form video
tags: marketing, social-media, video, tiktok
license: Unspecified
author: QACI Duo
---

# Write a short-video script (TikTok, Reels)

One script per slot that a person can film with a phone in under 30 minutes, or that `video-handoff` can turn into a
generated video. One idea, said fast, with sources behind every number.

## When to use

- "Write next week's TikTok script", or a video slot in `posts.jsonl` (`format: video`).
- The owner supplies the filmed file: attach it to the post and publish (below).
- **Not for:** filming, editing or generating the video itself (`video-handoff`).

## Inputs

| Input | Required | Default |
|---|---|---|
| Topic or slot | no | the pillar most behind its target share |
| Length | no | `video.length_seconds` in `campaign.yaml`, else 30-45 seconds |
| Who films and where | no | one person at a desk, phone camera |
| Route | no | `campaign.yaml` `video` section enabled: generated; else human-filmed |

## Procedure

1. **Pick the idea.** One topic from `expert-knowledge` (or an idea in `backlog.jsonl`); facts from `brand-facts`;
   claims through `fact-check`. Use only `learn-from-feedback` lessons that are still valid and `confidence >= medium`,
   and list them in `applied_learnings`.
2. **Write the script** (layout below):
   - **Hook in the first 2 seconds:** a line and a visual that make the viewer stay (a surprising sourced fact, a
     visible mistake, a question as text). No greeting, no logo first.
   - The 5-step depth recipe, compressed: analogy, how it works, a scene, one thing to try, the misconception.
   - **On-screen text** for every beat (most people watch muted), max 7 words per card.
   - Shots a phone can do; no music track named unless the owner has the rights.
   - **Caption** (up to 150 characters) and 3-5 hashtags.
3. **Run `plain-writing`** on the spoken lines (short sentences, no machine voice).
4. **Save** to `campaigns/<id>/drafts/<post-id>.md` and append `drafted` to `posts.jsonl` (`format: video`,
   `scheduled_for` inside a `posting-times` slot). Approval follows the tier in `publish-social-post`.
5. **Route.**
   - **Generated video enabled:** hand the finished script to the `video-handoff` skill; it requests the video and
     writes `video_requested` and `video_ready`. Do not publish before `video_ready`.
   - **Human-filmed:** when the file arrives, save it to `videos/`, check it matches the script's caption and claims,
     and hand it to `publish-social-post`.
6. **Where it goes.** Instagram Reels through the API; Facebook video through the browser (`browser-posting`); TikTok
   by app uploads to drafts only (`TIKTOK_UPLOAD_VIDEO` with `publish: false`, never `true`), and the owner publishes
   from the TikTok app. Every publish passes `can-act --format video` and `idem` first.

## Output

```markdown
# Video script <week>: <idea>
Length: 35 s | Channel: Reels, Facebook | Pillar: ... | Topic: ... | Route: generated | filmed
| Time | Shot | Spoken line | On-screen text |
|---|---|---|---|
| 0-2 s | close-up of ... | "..." | "..." |
Caption: ...  Hashtags: ...
Claims: claims/<post-id>.json | Facts used: ...
```

## Quality checklist

- [ ] Hook lands in the first 2 seconds; one idea only.
- [ ] On-screen text on every beat; caption up to 150 characters.
- [ ] Every number sourced; no invented customer.
- [ ] A video post is published only after `video_ready` (generated) or the owner's file (filmed).

## Guardrails

**Never**
- Publish a video, caption or file outside the tier's approval, or before `video_ready` for a generated video.
- Script a customer testimonial the owner has not provided.
- Use music, footage or a person's likeness without the owner confirming the rights or consent.

**Ask first**
- Publishing at A1, and featuring an identifiable customer.

## Example

**Request:** "Write next week's TikTok script." Pillar "explain" is behind target. A 35-second script: hook "A qubit is
not a faster bit" over a coin spinning, five beats with on-screen text, caption and 4 hashtags, one sourced claim. The
campaign enables generated video, so the script goes to `video-handoff` and the post waits for `video_ready`.
