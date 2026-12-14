---
name: campaign-recovery
title: Diagnose a stopped campaign, fix what you can, report the rest once
description: When posting or a shift is blocked (a failed check, an old routine, a missing connection), find the cause in the files, fix it when the files prove the fix, else tell the owner once and stay quiet until it changes.
triggers: chiến dịch bị dừng, chiến dịch dừng, bị chặn, kiểm tra an toàn, safety check, halt, halted, validate failed, không đăng được, routine không chạy, lỗi nhật ký, dòng nhật ký, instructed_by, cli.mjs
tags: marketing, social-media, routine, recovery
license: Unspecified
author: QACI Duo
---

# Diagnose a stopped campaign, fix what you can, report the rest once

## When to use
- A routine or shift cannot do its job: a check or script stops it, a post fails, a tool is missing, a routine runs instructions this version no longer has (`node marketing/scripts/cli.mjs ...`, `marketing/INDEX.md`, "campaign", "beat", "tick", "gate").
- The owner asks why nothing is being posted.

**Not for:** an ordinary post failure in chat (skill `publish-post` step 5), connecting a network (skill `connect-facebook`).

## Inputs
Your files: `AGENT_STATE.md` (its `## Đã báo` list), `log/actions.md`, `employee.md`, `TASKS.md`; the exact error text; `trigger_info` for your routines. Ask the owner nothing before step 4.

## Procedure
1. **Name the block.** Take the error text exactly as the tool or check printed it, and the file and line it points to (open that line). Write a short key for it: `<trang> · <what> · <where>`, for example `an-coffee · thiếu instructed_by · actions dòng 8`.
2. **Already told?** Look in `AGENT_STATE.md` under `## Đã báo` for the same key.
   - Same key, and nothing changed since (no owner message about it, the file line the same, the routine the same): do nothing else. In a routine the only text you write in the whole run is `NOTHING NEW` (no sentence before or after it, no explanation in any language); in chat, answer in one line that it is the problem you reported at <time> and what you still need.
   - New key, or the state changed: go on.
3. **Fix it yourself when the fix is safe and proven by your own files.** Each fix: do it, check it (run the same check again or read the file back), log `- HH:MM [<trang>] Tự sửa: <what> — <key>` in `log/actions.md`, remove the key from `## Đã báo`, and tell the owner in one line in that run's reply.
   a. **Old routine from an earlier version.** `trigger_info`; a routine whose instructions use `marketing/scripts/cli.mjs`, `marketing/INDEX.md`, `campaign`, `tick`, `gate` or a 30-minute "beat" is from version 3 or older. Only in a chat turn: a routine run never changes a routine, so there it is reported once (step 4) as "mình sẽ chuyển sang lịch làm việc mới ngay khi bạn nhắn cho mình". In chat, update **only the Heartbeat** (`trigger` action `update` with its trigger_id) to `name: "Heartbeat"`, `schedule: {type:"cron", expression:"0 8-18 * * *", timeZone:"<owner's, default Asia/Ho_Chi_Minh>"}` and the instructions in *Heartbeat text* below. Another old routine (a campaign beat, a scheduled post): pause it (`trigger` action `pause`), never delete; once the owner gives a GO, skill `posting-routine` makes the new one.
   b. **Old files.** A `marketing/` folder (campaigns, `actions.jsonl`, `posts.jsonl`, scripts) is the old layout: never run its scripts again and never edit or delete it. Add to `INDEX.md` one line `marketing/: hồ sơ cũ (bản trước 4.0), chỉ để đọc`; copy into `workstreams/<trang>/golden.md` only facts it proves (page id, topics already posted with dates). Old autonomy levels are **not** a GO: ask the owner for a GO in the step 4 message.
   c. **A record that is missing a field the files can prove.** Example: a check wants `instructed_by` on a group post, and the same line, `log/actions.md` or the chat holds the owner's own words asking for it. Never edit the old line: add a new correcting line after it (in a JSONL log, a new row with the same `action_id` reference and `"correction_of"`; in markdown, `- HH:MM [<trang>] Bổ sung dòng <n>: theo lời chủ trang "<their exact words>" (<date>)`). If the owner's words are not in your files, this is not a fix you can make: step 4.
   d. **The wrong server for a tool** (`use it through the own_apps tools`, `use it through the composio tools`): run it on the server the message names, once.
   e. **A file you need is missing:** create it from its template (skill `shift-handover`).
4. **Cannot fix it: tell the owner once.** One reply, at most four lines, in the owner's language, no error codes or file paths: what stopped (in plain words), what it means (for example "chưa đăng bài nào từ <ngày>"), the one thing the owner must do, as a single question or step (never two options or a numbered list of choices; the other paths wait for their answer), and that nothing goes out until they answer, written so a short answer is enough (for example "Bạn xác nhận giúp: bài chia sẻ vào nhóm hôm 07/12 là do bạn yêu cầu? Trả lời 'đúng' hoặc 'không'."). Do not tell the owner how your later runs will behave. Then add the key under `## Đã báo` in `AGENT_STATE.md` as `- <key> · báo <dd/mm HH:MM> · chờ: <what you wait for>`, and a `Cần bạn` row in `TASKS.md`.
5. **Afterwards.** Each later run checks the key first (step 2): unchanged means `NOTHING NEW`, never a second report. The end-of-shift report (skill `shift-handover`) may list it once under **Cần bạn**. The owner answers: apply it (a yes with their words is the proof for step 3c), log it, remove the key, and say in one line that work resumes.

## Heartbeat text
"Ca làm việc (Heartbeat). Nobody is watching: act only inside a GO in employee.md, one small job per run, and never create, copy or change a routine. Work in workerFilesFolder. Read AGENT_STATE.md and TASKS.md, then follow shift.md (missing: create it from skill work-shift). Nothing to do: the whole reply is NOTHING NEW and you write nothing. A run that did work ends with a short plain note in the owner's language (Vietnamese) under three headings, Đã làm, Tiếp theo, Cần bạn (Không có when one is empty); on failure one plain line on what went wrong and what the owner can do, never DONE or an error code."

## Output
Fixed: one line in the run's reply and a `Tự sửa` log line. Not fixed: one owner message, a `## Đã báo` entry and a `Cần bạn` row; every later run with the same state is `NOTHING NEW`.

## Quality checklist
- The cause is named from the real error text and file line, not guessed.
- A fix is checked by running the check again or reading the file back.
- The same block is reported once; a repeat run says nothing.

## Guardrails
- **Never:** write the owner's permission or words that are not in your files; edit or delete an old log line; delete a routine; run the old `marketing/scripts`; go round a check by switching it off or changing a script; post to make up for missed slots.
- **Ask first:** turning old autonomy levels into a GO; deleting old files; anything outside your files and your own routines.

## Example
An old 30-minute campaign routine finds `validate_failed: actions.jsonl:8 group_post phải có instructed_by`; line 8 has no owner words. It sends once: "Chiến dịch An Coffee dừng từ 08/12 vì một bài chia sẻ vào nhóm hôm 07/12 không ghi lại là bạn yêu cầu. Bạn xác nhận giúp: bài đó là do bạn yêu cầu? Trả lời 'đúng' hoặc 'không'. Lần tới bạn nhắn, mình cũng chuyển sang lịch làm việc mới." The next runs reply `NOTHING NEW`. When the owner answers "đúng" in chat, it adds a correcting note with their words, updates the Heartbeat, pauses the old routine, and asks for a GO before posting on a schedule again.
