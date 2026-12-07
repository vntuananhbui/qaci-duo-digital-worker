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
- Every post format except `video` (which gets a real clip through `video-handoff` instead): `post-formats` calls
  this skill by default, unless the owner turned cards off (`campaign.yaml` `image_cards: false`).
- **Not for** news photos or real people: never draw a real person, a company logo you do not own, or a fake screenshot.

## Make the card
1. Write `drafts/<post id>.card.html` (1080×1080): the page name, a short title (at most 8 words), 2 to 4 key points (at most 12 words each), the source in small type. Colors and font from `brand/BRIEF.md` (`colors`, `font`); none there: dark navy background `#0b1d3a`, white text, one accent `#38bdf8`, system sans-serif. Large type (title 72px, points 40px), wide margins, no clutter. Vietnamese text as UTF-8 with `<meta charset="utf-8">`.
2. **Discover and render in this turn's shell**, including heartbeat turns. A previous decision saying Chrome
   was unavailable is not a probe. Check executable files in this order: `$AGENT_BROWSER_EXECUTABLE_PATH`,
   `/opt/openmausbot-browser/chrome` (QACI Duo's bundled Chrome, often absent from PATH),
   `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`, then resolve `chromium`, `chromium-browser`,
   `google-chrome`, `google-chrome-stable`, `chrome` with `command -v`. Use `test -x` on each resolved path;
   never conclude Chrome is missing from PATH names alone.
   For each available candidate, run a foreground render with a hard 30-second deadline, a fresh temporary
   user-data directory, and a fresh output path (never accept a stale PNG):
   `"<chrome>" --headless=new --disable-gpu --hide-scrollbars --no-first-run --user-data-dir="<temporary profile>" --window-size=1080,1080 --screenshot="<fresh absolute PNG path>" "file://<absolute card HTML path>"`
   Capture the executable path, exit code and stderr. A sandbox error means Chrome exists but cannot launch;
   it is not "Chrome missing". On the QACI Duo Linux container, if stderr explicitly reports an unavailable
   Chrome sandbox, retry once with `--no-sandbox` for this local, self-authored card only. Do not apply that
   flag to ordinary web browsing. Try the next candidate after a launch failure; stop after the first success.
   Success requires exit 0 and a new readable PNG with the expected 1080×1080 dimensions; move it to
   `drafts/<post id>.png`. Clean up temporary profiles only after their renderer exits. Wait for any command
   moved to the background before continuing or replying.
   All candidates absent or failed: keep this post pending; do not publish it text-only. Use the campaign's
   decision CLI to record `image_card_unavailable`, with post id, paths checked, actual commands, exit codes
   and stderr (or "not executable"). Distinguish discovery, launch and rendering failures. Tell the owner the
   concrete blocker in a short text reply. Re-probe on the next eligible attempt; do not reuse an old failure
   as proof that the current environment lacks Chrome.
3. Check the PNG **without opening it**: never `Read` the PNG or print its base64 (it adds 100k+ characters to the context). Check with the file size (`stat`, must be more than a few KB), the dimensions (`file <png>` or the PNG header: 1080×1080) and the renderer's exit code and stderr. Check the text instead in the HTML you wrote: the title at most 8 words, each point at most 12 words, no unescaped characters, `<meta charset="utf-8">`. A blank-looking file (tiny size) or wrong dimensions means fix the HTML and render again (at most 2 tries).

## Publish with the card
- The card is part of the approved post: copy it next to the text in `approved/` and say "with image" when asking for approval at A1.
- Facebook Page through Composio: look up the photo tool's schema (`FACEBOOK_CREATE_PHOTO_POST` or the one Composio lists) and upload the PNG as `publish-social-post` says ("Posting an image": Composio upload to get an `s3key`, or `COMPOSIO_REMOTE_WORKBENCH`; never a local path in `photo`, never `publish_page` as a host) and send it with the post text as the caption. If you cannot upload it, keep the post pending and report the blocker; do not silently switch to a text post.
- Record as for any post (`publish-social-post`), with `format` and a note `image: card`. `format-rotation` counts card posts so the experiment "card vs text" can be read later.

## Never
- Drop the image from a card-enabled post unless the owner explicitly approves text-only for that post, or sets `image_cards: false`. Record that exception; existing approval of the text alone is not permission to drop its required image.
- Put text on the card that is not in the approved post, or a claim without its source.
- Use stock or web images you did not make.
