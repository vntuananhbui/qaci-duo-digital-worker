---
name: image-card
title: Image card - a clean image for a post
description: Render a branded image card (title, key points, source) to PNG and publish it with the post.
triggers: image, picture, photo post, image card, infographic, visual, ảnh, thumbnail
tags: marketing, social-media, image, design
license: Unspecified
author: QACI Duo
---

# Image card - a clean image for a post

Posts with an image usually reach more people than plain text. This skill turns a post's key message into a square card and publishes the post with it.

## When to use
- Every `explainer`, `hands-on`, `landscape` or `practitioner` post: `post-formats` calls this skill by default for
  these formats, unless the owner turned cards off (`campaign.yaml` `image_cards: false`).
- `growth-check` picked the image lever for a format not in that default list.
- **Not for** news photos or real people: never draw a real person, a company logo you do not own, or a fake screenshot.

## Make the card
1. Write `drafts/<post id>.card.html` (1080×1080): the page name, a short title (at most 8 words), 2 to 4 key points (at most 12 words each), the source in small type. Colors and font from `brand/BRIEF.md` (`colors`, `font`); none there: dark navy background `#0b1d3a`, white text, one accent `#38bdf8`, system sans-serif. Large type (title 72px, points 40px), wide margins, no clutter. Vietnamese text as UTF-8 with `<meta charset="utf-8">`.
2. Render to PNG with a headless Chrome, first one that exists: the `$AGENT_BROWSER_EXECUTABLE_PATH` environment
   variable (the Chrome this worker's own host already has for its browsing tools, when running on one), then
   `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"`, `chromium`, `chromium-browser`, `google-chrome`:
   `"<chrome>" --headless=new --disable-gpu --hide-scrollbars --window-size=1080,1080 --screenshot="$PWD/drafts/<post id>.png" "file://$PWD/drafts/<post id>.card.html"`
   No Chrome found by any of these: post text only, write a `decisions.jsonl` row `image_card_unavailable` once, and
   tell the owner once.
3. Look at the PNG yourself (read the image): text cut off, overflow or wrong characters means fix the HTML and render again (at most 2 tries).

## Publish with the card
- The card is part of the approved post: copy it next to the text in `approved/` and say "with image" when asking for approval at A1.
- Facebook Page through Composio: look up the photo tool's schema (`FACEBOOK_CREATE_PHOTO_POST` or the one Composio lists) and send the image as the schema asks (a file upload or a public URL) with the post text as the caption. If the tool only takes a URL and you have none, post text only and note it.
- Record as for any post (`publish-social-post`), with `format` and a note `image: card`. `format-rotation` counts card posts so the experiment "card vs text" can be read later.

## Never
- Put text on the card that is not in the approved post, or a claim without its source.
- Use stock or web images you did not make.
