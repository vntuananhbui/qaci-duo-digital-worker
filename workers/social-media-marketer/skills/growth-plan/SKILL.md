---
name: growth-plan
title: Turn the page numbers into a 90-day plan
description: From the baseline and the owner's goal, write a 90-day plan with a goal, up to four content pillars, a posting rhythm and the work for weeks 1 and 2.
triggers: growth plan, plan for my page, 90 day plan, content plan, posting plan, lên kế hoạch, kế hoạch phát triển trang, kế hoạch đăng bài
tags: marketing, social-media, planning, strategy
license: Unspecified
author: QACI Duo
---

# Turn the page numbers into a 90-day plan

Needs the baseline in `pages/<trang>/golden.md` (run `page-audit` first if it is missing) and the job and readers in `mission.md`; research from `content/research/` if any.

## Steps

1. **Goal:** one number with a date, from the owner's words or a modest guess from the baseline (a new page asks for tens, not thousands, of followers). Mark a guess as `đề xuất`. Name a weekly measure or two (new followers, average views per post).
2. **Format and rhythm** follow the evidence: the format with the most views per post gets the most slots. State how many posts a week and the time slots to test. Keep text posts short and sourced.
3. **Pillars:** up to four topics the readers care about, each in one line, with the gap it fills (see `mission.md` competitors).
4. **Weeks 1 and 2:** five to eight concrete jobs (profile fixes, first posts, which topics, who does what).
5. **Cost and effort:** say if a format needs more effort, credit or the owner's own input (video, photos, group shares).
6. Save to `content/<trang>/plan.md` with sections `## Mục tiêu 90 ngày`, `## Trụ cột`, `## Nhịp đăng` (table `| Ngày | Giờ | Mạng | Nội dung | Trạng thái |`, one row per post per network), `## Tuần 1-2`, `## Kho ý tưởng`; a three-line summary goes in golden.md `## Chiến lược`, time slots and formats in each network's section. Default network is Facebook; plan another only when the owner asks and has connected it.

## Output

Short, in chat, no per-post drafts:
1. Goal (one number with a date) and rhythm (posts a week per format, time slots).
2. **The four content pillars**, one line each: topic, why the readers want it, an example angle.
3. **Cần bạn chốt**: two or three decisions the plan depends on, each with your proposed choice so the owner can just say ok. Pick them from what you saw on the page, for example who writes the posts now (an owner, another tool) and whether you take over; the posting authority with limits (how many posts a day or week per format, what you never do alone); anything that needs the owner (photos, video, budget).

When the owner agrees (even a short "ok"): write the goal, rhythm and pillars in golden.md `## Quyết định` with the date, mark plan.md `đã chốt <date>`, write the authority as `[<trang> · <mạng>] GO: ... limits` in `owner_rulings.md`, then follow skill `posting-routine`. Do not write a batch of drafts for approval. Plans are proposals until then: nothing is posted, and nothing is allowed without the GO.

## Never

Promise a result, copy a competitor's posts, or plan more than the owner can approve in a day.
