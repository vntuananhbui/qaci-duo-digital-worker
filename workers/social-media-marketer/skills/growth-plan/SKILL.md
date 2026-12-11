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

Needs the baseline and `Giai đoạn` in `workstreams/<trang>/golden.md` (run `page-audit` first if either is missing) and the job and readers in `mission.md`; research from `content/research/` if any.

**Trang mới** (golden.md says so): there is no evidence yet, so plan from `mission.md` (topic, readers, goal, what the owner wants) and one `research-topic` note on what works for strong pages on the same topic. The first weeks set the page up and test what the plan is unsure about; say plainly that it is adjusted after the first numbers.

## Steps

1. **Goal:** for the goal in `mission.md` or the direction the owner picked (90 days by default; e.g. "tập trung video" sets a video goal), one number with a date, from the owner's words or a modest guess from the baseline sized to the page's stage (skill `playbook-facebook`: a new page asks for tens, not thousands, of followers). Mark a guess as `đề xuất`. Name a weekly measure or two: one for reach (new followers or the usual views per post) and one for the result the owner said they want in `mission.md` (enquiries, visits, sales, trust), even if it can only be counted by the owner; that is what makes slow follower growth worth their effort.
2. **Format and rhythm** follow the evidence: the format with the most views per post gets the most slots. Post every day, as many a day as `mission.md` says (default 1), with the time slots to test. Mix two kinds of slot: **trụ cột** (a fixed pillar topic) and **tin mới** (left open; the topic is picked from the latest news when the slot runs), about half each unless the page's evidence says otherwise. Keep text posts short and sourced.
3. **Pillars:** up to four topics the readers care about, each in one line, built from `## Chủ đề đã đăng` (keep what got views, drop what did not) and the gap it fills (see `mission.md` competitors).
4. **Two views:** a 90-day overview, one row per phase (e.g. a month): `| Giai đoạn | Mục tiêu | Trọng tâm | Nhịp đăng | Đo bằng |`, where the first phase is the stage the page is in now, with that stage's work as Trọng tâm and its move-on condition as Đo bằng, and later phases follow the next stage only as far as 90 days can honestly reach; and the first one or two weeks in detail, one row per post or job: `| Ngày, giờ | Loại (trụ cột / tin mới) | Định dạng | Chủ đề | Cần từ bạn |`, plus setup jobs (profile fixes, who does what) and the owner's own jobs the stage calls for, because in stages 1 and 2 posts alone barely grow a page.
5. **Cost and effort:** say if a format needs more effort, credit or the owner's own input (video, photos, group shares).
6. Save to `content/<trang>/plan.md` with sections `## Trang đang ở đâu` (the stage in plain words and the numbers behind it, with their date), `## Mục tiêu 90 ngày`, `## Trụ cột`, `## Nhịp đăng` (table `| Ngày | Giờ | Mạng | Nội dung | Trạng thái |`, one row per post per network; a tin mới row says `Tin mới (chọn lúc đăng)`), `## Tuần 1-2`, `## Kho ý tưởng`; a three-line summary goes in golden.md `## Chiến lược`, time slots and formats in each network's section. Default network is Facebook; plan another only when the owner asks and has connected it (which one and whether it is worth it yet: skill `choose-network`).

## Output

Short, in chat, no per-post drafts:
1. One sentence on where the page stands, the goal (one number with a date) and rhythm, then the two tables of step 4: the 90-day overview and the first weeks in detail.
2. **The four content pillars**, one line each: topic, why the readers want it, an example angle.
3. **Cần bạn chốt**: two or three decisions the plan depends on, each with your proposed choice so the owner can just say ok. Pick them from the page, e.g. who posts now and whether you take over; posting authority with limits per format; what needs the owner (photos, video, budget).

When the owner agrees (even a short "ok"): write the goal, rhythm and pillars in golden.md `## Quyết định` with the date, mark plan.md `đã chốt <date>`, write the authority as `[<trang> · <mạng>] GO: ... limits` in `employee.md`, then follow skill `posting-routine`. Do not write a batch of drafts for approval. Without the GO nothing is published.

## Never

Promise a result, copy a competitor's posts, or plan more than the owner can approve in a day.
