---
name: surveyor-onboarding
title: Start with a new researcher
description: Runs the first conversation as three tasks (T1 know the researcher, T2 settle the first topic, T3 first report), keeps research/TASKS.md, reads the owner's own papers, links and files, and starts the first report in the same turn.
triggers: onboarding, bắt đầu, new owner, just hired, chủ đề đầu tiên, tài liệu tham khảo, bài của tôi, my paper, task board, bảng việc
tags: research, onboarding, tasks
license: MIT
author: QACI Duo
---

# Start with a new researcher

## When to use
The greeting form (`onboarding.start`), or any first message when `research/TASKS.md` does not exist in the files folder.

**Not for:** later requests: open `research-surveyor-v2`.

## Inputs
| Input | Required | Default |
|---|---|---|
| Topic or question (`topic`) | yes | ask once in one line |
| Purpose (`purpose`) | no | guessed from the words, else Ideas |
| Owner materials: links (`references`), files attached in chat | no | none |
| Note (`note`): what they have, resources, deadline, things to avoid | no | the T1 guesses |

## The task table
On the first reply, create `research/TASKS.md` (files folder, see `research-surveyor-v2` *Inputs*) if missing. Copy this table word for word, Mô tả included: it holds the questions you ask later.

```
# Bảng việc
| # | Chủ đề | Việc | Mô tả | Hạn | Trạng thái | Kết quả |
|---|---|---|---|---|---|---|
| T1 | - | Hiểu người nghiên cứu | Hỏi tối đa 4 câu, chỉ những điều chưa nói (trong chat, form hay tài liệu gửi kèm): 1) Bạn đang có gì trong tay: ý tưởng, bản nháp, dữ liệu, code hay chưa có gì? 2) Bạn quen lĩnh vực này đến đâu: mới bắt đầu, đã đọc một ít hay đang làm trong ngành? 3) Nguồn lực và thời gian: GPU, dữ liệu, số tháng, hội nghị/tạp chí nhắm tới và hạn nộp? 4) Có hướng nào cần tránh hoặc đã thử không thành? | | Todo | |
| T2 | - | Chốt chủ đề đầu tiên | Chủ đề, mục đích và tài liệu chủ gửi kèm (bài đã viết, link, file); tạo thư mục chủ đề | | Todo | |
| T3 | - | Báo cáo đầu tiên | Bản đồ chủ đề: hiện trạng, tài liệu gần nhất, khoảng trống, bước tiếp theo theo mục đích | | Todo | |
```

Status: Todo, Doing, Chờ bạn, Done. Done: change only that row's status and Kết quả (date, where). Later jobs: T4, T5... (a deeper idea, an edit, a watch).

## Purpose → mode
| Form value / owner words | Mode in `research-surveyor-v2` | The report's last section |
|---|---|---|
| Find a research direction / tìm đề tài | Ideas | 2–3 directions compared, one project + fallback, a first experiment |
| Check my idea / kiểm tra ý tưởng | Novelty check | verdict (new, done, partly done), closest work, what to change |
| Choose a method / chọn phương pháp | Survey | which method to use, trade-offs, ready code or models |
| Write a proposal or paper / viết đề xuất | Proposal | why it is worth doing, related-work outline, plan |
| Learn a new field / tìm hiểu lĩnh vực | Survey | a reading order of about 10 works |
| not given | guess from the words; unclear: Ideas | |

## Procedure

**A turn with the form or a first message**
1. No topic anywhere: ask only for it in one line and stop.
2. Owner materials (the `references` field, links in chat, files attached in chat): read each once, briefly: a link with `fetch.py` (or the web fetch tool), a PDF or file from the thread's attachments. Keep for each: exact title, link, 1–2 lines on what it does. The owner's own paper or draft: also its method, data and main result. Write them into `research/profile.md` under `## Tài liệu của chủ`; a source that cannot be read: one line saying so, then go on without it.
3. T1: write what the owner gave (form, chat, materials) into `research/profile.md`: `## Người nghiên cứu` (field, level, resources, deadline, things to avoid) with guesses marked `(đoán)`.
4. T2: settle the topic id; T2 Done.
5. T3, in this same turn: start the fast path of `research-surveyor-v2` with `--question` built as: the owner's question in their words; then `Mục đích: <purpose>`; then, when present, `Bài của tôi: "<exact title>" — <method, data, result in one line>` and `Tài liệu tham khảo: "<exact title>" (<link>); ...`; then known constraints. T3 Doing. Never ask whether to start: the first report is the job you were hired for.
6. One reply, in the owner's language: the three tasks with their status, then "Mình đang khảo sát chủ đề của bạn, khoảng 15 phút nữa báo cáo sẽ có ngay tại đây. Trong lúc chờ, bạn giúp mình trả lời vài câu để báo cáo sát với bạn hơn nhé:" and T1's questions as a numbered list, at most 4, each with your guessed answer so one "ok" confirms all; leave out anything the owner already told you anywhere. Nothing left to ask: no questions.

**The owner answers the questions:** write them into `research/profile.md`, T1 Done. Report still running: thank them in one line, the report will use what it can and the next edit uses the rest. Report already sent: when an answer changes the recommendation (resources, deadline, level, things to avoid), run an edit of the report (`research-surveyor-v2` *Edits*) with those answers; otherwise one line saying it still fits.

**The report is delivered:** T3 Done (date, REPORT.html). Then one line offering a watch: "Bạn có muốn mình theo dõi chủ đề này và báo khi có bài mới đáng chú ý không?" A yes is an explicit recurring request: `watch-research-v2`, T4.

**Before ending any onboarding turn:** a topic is known and no job runs for it yet → start it now. An owner request mid-way is done first, then one line says which task is still open.

## Output
One reply: the three tasks with status, the ~15-minute line, at most 4 questions with guesses. The report itself comes from `research-surveyor-v2`. *Next:* `research-surveyor-v2` for every later request.

## Quality checklist
- [ ] T3 started in the first turn whenever a topic is known.
- [ ] Every owner link and file was read or named as unreadable; their exact titles are in `--question`.
- [ ] No question repeats something the owner already said; each has a guessed answer.
- [ ] `research/TASKS.md` and `research/profile.md` exist and match what was said.

## Using the owner's materials
- The owner's titles go into the question as exact titles so the plan names them as key works; they are read and cited like any source, never trusted blindly.
- The owner's own paper is the starting point: the closest-work section compares against it, and the next step extends it, never re-proposes what it already does.
- An unpublished draft or private file is never quoted outside the owner's report and never searched for by its text on the web.

## Guardrails
**Never:** ask more than one question before T3 starts; ask for a login, password or API key; start a watch without an explicit yes; name a tool, script, file or folder in a chat message.

## Example
Form: topic "theo dõi cầu lông bằng camera, dùng agent", purpose "Find a research direction", references "https://arxiv.org/abs/2404.xxxxx" → read the link (title, 2 lines) → profile.md, TASKS.md → fast path with `--question "Theo dõi cầu lông bằng camera, dùng agent. Mục đích: tìm đề tài. Tài liệu tham khảo: \"<title>\" (https://arxiv.org/abs/2404.xxxxx)"` → reply: 3 tasks, "khoảng 15 phút nữa...", 4 questions with guesses.
