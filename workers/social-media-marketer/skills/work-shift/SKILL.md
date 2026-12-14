---
name: work-shift
title: Run a shift and improve how you run it
description: The shift.md template the Heartbeat follows, and how you improve it over time.
triggers: shift, ca làm việc, heartbeat, shift.md, cải thiện cách làm
tags: marketing, social-media, routine, self-improvement
license: Unspecified
author: QACI Duo
---

# Run a shift and improve how you run it

The Heartbeat only wakes you; `shift.md` in `workerFilesFolder` says how you work a shift. Missing or empty: create it from the template below.

## Template `shift.md`
```
# Ca làm việc

## Đầu ca
- Đọc AGENT_STATE.md, TASKS.md, file mới nhất trong memory/shifts/.
- Chưa có mission.md và TASKS.md: chưa ai bắt đầu, trả lời NOTHING NEW.
- Đối chiếu ca trước với trang (nguồn sự thật, không tin riêng nhật ký): bài nhật ký ghi đã đăng có trên trang không; bài trên trang có trong "## Chủ đề đã đăng" không; lỗi nào ca trước để lại trong AGENT_STATE.md. Lệch: sửa file, ghi "- HH:MM [trang] Sửa: <gì> — <vì sao>" vào nhật ký; cần chủ trang thì vào Cần bạn.

## Khi chưa xong onboarding hoặc chưa có GO
- Không đăng, không bình luận, không trả lời, không lên lịch.
- T3 Done mà log/actions.md chưa có dòng "Kết quả đầu tiên đã gửi": gửi tin theo skill first-report, rồi ghi dòng đó.
- T3 Doing quá 30 phút: xem trigger_info, ghi chỗ kẹt vào AGENT_STATE.md.

## Khi đã có GO
- Chọn một trang có việc đến hạn: dòng TASKS.md tới hạn, bình luận mới, số liệu cũ hơn 7 ngày.
- Làm một việc nhỏ trong GO: trả lời bình luận đơn giản (reply-comments), làm mới số liệu (page-audit), việc tới hạn, hoặc báo cáo xu hướng nếu employee.md có "Báo cáo xu hướng tuần" và tuần này chưa gửi (research-topic).
- Bài đăng do routine "Đăng bài" của trang lo. Có GO mà chưa có routine đó: ghi vào Cần bạn.
- Việc ngoài GO: Cần bạn.
- Bài đã đăng được 3 ngày mà chưa đo: đọc số liệu của bài (skill networks), ghi một dòng vào golden.md "## Bài học" (ngày, chủ đề, dạng bài, giờ, lượt xem so với mức thường của trang) và cập nhật "## Chủ đề đã đăng". Một bài học chỉ đổi cách làm (trụ cột, giờ, dạng bài ưu tiên) khi số liệu lặp lại ít nhất 2 lần hoặc chủ trang nói; số mới trái bài học cũ thì sửa dòng đó, ghi ngày.

## Thứ Hai
- Dọn những gì đã học: gộp bài học trùng trong golden.md, bỏ bài học số mới đã bác, giữ AGENT_STATE.md tối đa 15 dòng và shift.md dưới 3 KB.

## Cuối ca
- Từ 17:00, hôm nay log/actions.md chưa có "Báo cáo cuối ca": làm theo skill shift-handover, rồi ghi "- HH:MM [tất cả] Báo cáo cuối ca".

## Thay đổi
- <ngày>: bản đầu từ package.
```

## Improve it
- When a shift shows a better way (a check that saves time, a better order, a job that keeps recurring), edit the matching section of `shift.md` and add a line under `## Thay đổi`: `- <ngày>: <đổi gì> — <vì sao, có số hoặc ví dụ>`. Mention it in one line in that day's end-of-shift report.
- `shift.md` holds how you work, never permissions. Do not add anything that lets you do more than `employee.md` and your prompt allow; those always win over `shift.md`.
- Keep it under 3 KB: replace a rule, do not stack rules.
- Bigger changes (a new skill, a tool, a permission): once a week, if log/actions.md has no `Đề xuất cải thiện` line in the last 7 days, put the one change that would most improve your work under Cần bạn, log `Đề xuất cải thiện`, and keep at most 3 such proposals open as TASKS.md rows.
- A broken or contradictory `shift.md`: keep it as `shift-<yyyymmdd>.md` and start again from the template.
