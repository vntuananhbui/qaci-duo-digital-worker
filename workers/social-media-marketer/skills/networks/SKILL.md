---
name: networks
title: Tools for each social network
description: "The Composio tools for Facebook, Instagram, Threads, LinkedIn, X, TikTok and YouTube: connect, account id, post, image, numbers, comments."
triggers: instagram, threads, linkedin, twitter, tiktok, youtube, mạng xã hội khác, đăng lên instagram, đăng lên linkedin
tags: marketing, social-media, tools
license: Unspecified
author: QACI Duo
---

# Tools for each social network

All run on the `own_apps` server with `COMPOSIO_MULTI_EXECUTE_TOOL`. Connect: `COMPOSIO_MANAGE_CONNECTIONS` with the toolkit name and `action: "add"` (a Connect card). Take the account id from the first read, never from the link. Facebook is tested; the others come from Composio's docs: the first time, prove one read (skill `add-network`), then save what worked with `memory_update`. A tool that is missing or fails: say so, offer a draft the owner posts by hand.

| Network (toolkit) | Account id | Text post | Image post (public link) | Numbers | Comments |
|---|---|---|---|---|---|
| Facebook (`facebook`) | `FACEBOOK_LIST_MANAGED_PAGES` | `FACEBOOK_CREATE_POST` page_id, message | `FACEBOOK_CREATE_PHOTO_POST` page_id, url, message | page: MEMORY.md; one post: `FACEBOOK_GET_POST_INSIGHTS` post_id `<pageId>_<postId>`, metrics `post_media_view` | MEMORY.md |
| Instagram (`instagram`) | `INSTAGRAM_GET_USER_INFO` | none: every post needs an image | `INSTAGRAM_POST_IG_USER_MEDIA` ig_user_id, image_url, caption, then `INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH` ig_user_id, creation_id | `INSTAGRAM_GET_USER_INSIGHTS`; one post `INSTAGRAM_GET_IG_MEDIA_INSIGHTS` ig_media_id, metric `["reach","saved"]` | `INSTAGRAM_GET_IG_MEDIA_COMMENTS`, `INSTAGRAM_POST_IG_COMMENT_REPLIES` message, ig_comment_id |
| Threads (`threads`) | `THREADS_GET_MY_PROFILE` | `THREADS_CREATE_POST` media_type `TEXT`, text | `THREADS_CREATE_POST` media_type `IMAGE`, image_url, text | `THREADS_GET_PROFILE_INSIGHTS` metrics; one post `THREADS_GET_POST_INSIGHTS` | `THREADS_LIST_POST_REPLIES`, `THREADS_CREATE_REPLY` |
| LinkedIn (`linkedin`) | `LINKEDIN_GET_MY_INFO` (author `urn:li:person:<id>`) | `LINKEDIN_CREATE_LINKED_IN_POST` author, commentary | needs a file upload: not yet | company page only: `LINKEDIN_GET_SHARE_STATS` | `LINKEDIN_CREATE_COMMENT_ON_POST` (no read tool) |
| X (`twitter`) | the authenticated-user tool | `TWITTER_CREATION_OF_A_POST` text (280 characters) | needs a file upload: not yet | `TWITTER_POST_LOOKUP_BY_POST_ID` id, tweet_fields `public_metrics` | `TWITTER_RECENT_SEARCH` query `to:<username>` (7 days) |
| TikTok (`tiktok`) | `TIKTOK_GET_USER_STATS` | none: photo or video only | `TIKTOK_POST_PHOTO` photo_images, photo_cover_index (privacy from `TIKTOK_QUERY_CREATOR_INFO`) | `TIKTOK_GET_USER_STATS`, `TIKTOK_LIST_VIDEOS` | none |
| YouTube (`youtube`) | `YOUTUBE_LIST_CHANNELS` mine | none | none (video upload only, from a file the owner gives) | `YOUTUBE_GET_VIDEO_DETAILS_BATCH` id | `YOUTUBE_LIST_COMMENT_THREADS2`, `YOUTUBE_CREATE_COMMENT_REPLY` parentId, textOriginal |

Notes:
- Instagram and TikTok need a Business or Creator account. An Instagram container expires in about 24 hours: publish it in the same run.
- A LinkedIn company page needs extra permission (`w_organization_social`); without it post as the person.
- X analytics need a paid plan; use the post lookup above.
- Writing per network: X under 280 characters; LinkedIn longer and more formal, a link is fine; Instagram and TikTok short caption, hashtags at the end; Threads short, conversational.
