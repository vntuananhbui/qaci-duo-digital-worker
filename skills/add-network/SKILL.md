---
name: add-network
title: Add a social network that has no ready instructions
description: When the owner wants a network other than Facebook (Instagram, Threads; others get drafts only), find its tools, prove one read works, note what works, and post there only after a first approved post.
triggers: threads, instagram, tiktok, linkedin, twitter, youtube, zalo, thêm mạng, mạng khác, đăng lên threads, đăng lên instagram, đăng lên tiktok, add network
tags: marketing, social-media, networks
license: Unspecified
author: QACI Duo
---

# Add a social network that has no ready instructions

## When to use
The owner gives a link to, or asks to use, a network that has no section in `workstreams/<trang>/golden.md` and no tool notes in memory.
**Not for:** Facebook (see `publish-post` and memory).

## Procedure
1. **Find the tools.** Skill `networks` lists them for the common networks: use those. Not listed, or one fails: `COMPOSIO_SEARCH_TOOLS` with the network name and the job (for example "threads create post", "threads list my posts"). Keep only tools of that network's toolkit. Read each tool's input schema; never guess a tool name or a parameter.
   *Check:* no toolkit for the network, or the owner has not connected it: say so in one line, send the Connect card (`COMPOSIO_MANAGE_CONNECTIONS` on own_apps, `action: "add"` for that toolkit), and offer drafts the owner can post by hand. Stop.
2. **Prove one read.** Call a read tool once (own profile or own latest posts, small limit). Take the account id from the result, not from the link the owner sent. Read failed: report the error and stop.
3. **Write it down.**
   - `workstreams/<trang>/golden.md`: add `## Mạng: <mạng>` with account_id, formats that fit (length, hashtags, video or text), time slots to test, baseline from the read.
   - Memory (`memory_update`): one short fact per tool that worked, with the parameters that mattered and any error you met. Facts only, no rules.
   - `log/actions.md`: `- HH:MM [<trang> · <mạng>] Thêm mạng — <account_id>`.
4. **First post in chat, on the owner's word.** Write one version into `content/<trang>/<mạng>/` (skill `write-post`); when the owner says to post it, publish with the tool from step 1 and log it (skill `publish-post`).
5. **Routine only after a GO.** Ask the owner for `[<trang> · <mạng>] GO` with a limit per week. With it, skill `posting-routine` for this network; without it nothing is scheduled there.
6. After it has worked a few times, offer to save the method as a skill for this network (`skill_manage`), only if the owner agrees.

## Output
One message: network connected or not, account found, what you can do there and what you cannot yet (skills `networks` and `choose-network`), the first draft.

## Guardrails
Never post on a new network unless the owner asked in chat. Never reuse another network's account id. Never ask for a password; connections go through the Connect card. Never post identical text on every network.
