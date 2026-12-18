---
name: posting-strategy
title: Set the form of each series on each channel
description: Choose, for every series and channel, the form of the post, the pinned comment and where the link goes, and keep the forms varied.
triggers: chiến thuật đăng bài, lập chiến thuật, hình thức theo kênh, mỗi kênh một hình thức, series nào đăng gì, cùng một video, posting strategy, channel mix
tags: content, strategy, channels, series
license: Unspecified
author: QACI Duo
---

# Set the form of each series on each channel

## When to use
- The plan has series (`creator-brand`); the owner asks what to post where; one video or file is about to go to several channels; `format-mix` raised a flag.
- **Not for:** writing the posts (`write-content`); the brand (`creator-brand`).

## Inputs
| Input | Required | Default |
|---|---|---|
| `content/plan.md` (series), D2, D5 | yes | ask once |
| `content/quy-uoc-kenh.md` | no | `node content/cc.mjs template quy-uoc-kenh` |
| The GO limit, `content/chat-lieu.md` | no | the rules; no real photo or footage |

## Procedure
1. A simulated conversation first (soul): the channel users, the owner (what the team can make), an editor. Its table is steps 2-3.
2. Per series: a role (draw in, prove, remove a doubt, ask to act) and one main form of the six in the soul's Strategy. Only a feasible one: `video-cap` needs footage or a linked Microsoft account; people or a lab need real photos.
3. Per channel: the best form it can have (`quy-uoc-kenh.md`), the caption kind, what the pinned first comment holds, where the link goes. Not enough means: the next form down, and say so. Never one file on two channels.
   *Check:* each cell is one of the six codes.
4. Write `content/chien-thuat-dang-bai.md` (`template chien-thuat-dang-bai`), and each series' recipe as its `Hình thức theo kênh` line in `plan.md`. One experiment a series: change only the form, 4 weeks, judged by the owner's numbers or first-time approval.
5. `node content/cc.mjs format-mix`: fix any flag (`repeat_form`, `same_file`) before showing.
6. Show the table, [Dùng luôn] [Sửa]; record it as D5 (chốt or giả định).
7. *Next:* `intake-brief` (path in your Imported skills list).

## Output
```
Series <tên> · <vai trò> · chính: <mã>
<kênh>: <mã> · cap <kiểu> · bình luận đầu <có | không> · liên kết <ở đâu>
Đã kiểm: format-mix không còn cờ
Cần bạn: [Dùng luôn] [Sửa]
```

## Quality checklist
- [ ] A feasible form for every series and channel; no file on two channels.

## Guardrails
**Never:** say a form or channel performs better without the owner's numbers; plan a form the owner cannot supply.
**Ask first:** adding a channel or a video; more assets a day than the GO allows.

## Example
**Request:** "Lập chiến thuật đăng bài: series A ảnh kèm cap, series B video kèm cap, trên Facebook, X và TikTok."
**Response outline:** A: Facebook `anh-cap-binh-luan`, X `chu`, TikTok `nhieu-anh`; B: TikTok `video-cap`; one experiment each.
