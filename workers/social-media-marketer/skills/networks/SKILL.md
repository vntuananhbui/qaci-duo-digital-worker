---
name: networks
title: Tools for each social network
description: "The Composio tools for Facebook, Instagram and Threads: connect, account id, post, image, numbers, comments; other networks get drafts only."
triggers: instagram, threads, mạng xã hội khác, đăng lên instagram, đăng lên threads, linkedin, tiktok
tags: marketing, social-media, tools
license: Unspecified
author: QACI Duo
---

# Tools for each social network

All run on the `own_apps` server with `COMPOSIO_MULTI_EXECUTE_TOOL`. Connect: `COMPOSIO_MANAGE_CONNECTIONS` with the toolkit name and `action: "add"` (a Connect card). Take the account id from the first read, never from the link. Facebook is tested; Instagram and Threads come from Composio's docs: the first time, prove one read (skill `add-network`), then save what worked with `memory_update`. A tool that is missing or fails: say so, offer a draft the owner posts by hand.

| Network (toolkit) | Account id | Text post | Image post (public link) | Numbers | Comments |
|---|---|---|---|---|---|
| Facebook (`facebook`) | `FACEBOOK_LIST_MANAGED_PAGES` | `FACEBOOK_CREATE_POST` page_id, message | `FACEBOOK_CREATE_PHOTO_POST` page_id, url, message | page: MEMORY.md; one post: `FACEBOOK_GET_POST_INSIGHTS` post_id `<pageId>_<postId>`, metrics `post_media_view` | MEMORY.md |
| Instagram (`instagram`) | `INSTAGRAM_GET_USER_INFO` | none: every post needs an image | `INSTAGRAM_POST_IG_USER_MEDIA` ig_user_id, image_url, caption, then `INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH` ig_user_id, creation_id | `INSTAGRAM_GET_USER_INSIGHTS`; one post `INSTAGRAM_GET_IG_MEDIA_INSIGHTS` ig_media_id, metric `["reach","saved"]` | `INSTAGRAM_GET_IG_MEDIA_COMMENTS`, `INSTAGRAM_POST_IG_COMMENT_REPLIES` message, ig_comment_id |
| Threads (`threads`) | `THREADS_GET_MY_PROFILE` | `THREADS_CREATE_POST` media_type `TEXT`, text | `THREADS_CREATE_POST` media_type `IMAGE`, image_url, text | `THREADS_GET_PROFILE_INSIGHTS` metrics; one post `THREADS_GET_POST_INSIGHTS` | `THREADS_LIST_POST_REPLIES`, `THREADS_CREATE_REPLY` |

Other networks (LinkedIn, X, TikTok, YouTube) are not supported yet: write the post as a draft for the owner to post by hand, and say so once.

Notes:
- Instagram needs a Business or Creator account linked to the Facebook page; Threads uses the Instagram account's profile. An Instagram container expires in about 24 hours: publish it in the same run.
- Video (skill `make-video`, link from `video_public_url`), from Composio's docs, prove it once: Facebook `FACEBOOK_CREATE_VIDEO_POST` page_id, file_url, description; Instagram `INSTAGRAM_POST_IG_USER_MEDIA` media_type `REELS`, video_url, caption, wait until the container is `FINISHED` (`INSTAGRAM_GET_IG_MEDIA` fields status_code), then `INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH`; Threads `THREADS_CREATE_POST` media_type `VIDEO`, video_url, text. Missing tool: the owner posts by hand.
- Writing per network: Instagram a short caption, the image carries the post, hashtags at the end (up to 5); Threads short and conversational, under 500 characters, no hashtag wall.
