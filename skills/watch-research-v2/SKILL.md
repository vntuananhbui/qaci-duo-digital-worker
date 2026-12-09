---
name: watch-research-v2
title: Research heartbeat - keep every report getting better on its own
description: One heartbeat per bot, a few beats a day. Code decides what is due (stalled runs, deadlines, scoops, one improvement, a weekly scan); the model only acts on WORK and stays silent otherwise.
triggers: heartbeat, research heartbeat, watch research, follow this topic, keep improving, theo dõi, mỗi ngày, mỗi 6 giờ, nhắc hạn, deadline
tags: research, survey, automation
license: MIT
author: QACI Duo
---

# Research heartbeat - keep every report getting better on its own

The owner should never have to ask "is it better yet?". After a report is delivered, the heartbeat keeps working on it: it finishes runs that died, warns when someone publishes or ships the recommended idea, reminds deadlines, works through the report's own improvement backlog one item at a time, and folds in new papers, code, datasets, products and challenges every week. Code (`rs.py tick`) decides what is due; the model only acts when the tick prints `WORK`.

## When to use
Every heartbeat beat; when a report is delivered (backlog and queries are seeded by `research-surveyor-v2`); when the owner says stop, pause, focus on something, change hours, or gives a date to remember.
**Not for:** rerunning a whole survey on a schedule, training models, or messages outside the owner's chat.

## Files
- `research/heartbeat.md` — the settings and the owner's checklist (template in `rs.py`, created by `rs.py heartbeat init`). Settings live in the YAML header; the owner's own recurring checks and dates are lines under `## The owner's checklist`. Change it only on the owner's words; `rs.py heartbeat show` prints what is in force and any problem.
- `research/.heartbeat-state.json` — when each check last ran and model runs per day (written by rs.py only).
- Per topic: `work/backlog.jsonl` (improvements), `work/idea_queries.txt` (scoop queries for the recommended idea), `work/queries.txt` (weekly scan), `state.json.quality` (measured score and history).

**What may become a checklist line** — all three must hold, otherwise it is not a heartbeat job: (1) it repeats; (2) it can be checked from facts without asking the owner; (3) missing it by hours costs something. A one-off task is just done; a vague wish ("think of more ideas") becomes a backlog item, not a checklist line.

## Set up once per bot
1. Only after the owner asked for a recurring watch: `python3 research/scripts/rs.py heartbeat init --watch` (no-op when the file exists).
2. Discover the native QACI Duo `trigger_info` and `trigger` tools, call `trigger_info` action=list, and reuse an existing "research heartbeat" trigger — never create a second. Otherwise create one: when=schedule, name "research heartbeat", a cron schedule from `schedule` in heartbeat.md (default `0 */2 * * *`) in the owner's timezone, run_on=maus, timeout_minutes=15, overlap=skip, continuity=false (state lives in files), adapting only to the returned schema. Instructions, verbatim with the absolute path filled in: "Run `python3 <absolute research folder>/scripts/rs.py tick` as your only first action — do not read skills, memory or files before it. If it prints NOTHING NEW, reply exactly NOTHING NEW. If it prints SLOW_DOWN or SPEED_UP, update this trigger's schedule to the cron it names (trigger action=update) and then handle any other line. If a WORK line comes with a HOW block, follow it exactly and read nothing else. For any other WORK line, read watch-research-v2 and follow *Each beat*." Read it back with `trigger_info`, then run `python3 research/scripts/rs.py heartbeat armed` (topics count as watched only from then on). No trigger tools is a setup blocker: say so, never write scheduler files by hand. Once armed, a delivered topic is on the heartbeat; tell the owner once ("Mình sẽ tiếp tục cải thiện báo cáo này và báo khi có thay đổi đáng kể; nói 'dừng theo dõi' để tắt").

## Cost
The weekly scan also asks OpenAlex once or twice which new papers cite the report's core papers (no model tokens). Every beat is one AI turn of ~40k tokens even when it only prints NOTHING NEW, because QACI Duo has no zero-AI check for local scripts. So: few beats (cron, daytime only), automatic slow-down to once a day after quiet days, a beat prompt that runs the tick before reading anything, one bounded job per WORK beat (≤15 tool calls), at most 2 WORK beats a day across all topics, improvement once a day, and the skill read only when there is work.

## Each beat
Read only research/INDEX.md, the line's topic SUMMARY.md and the file the line names. Claim the topic with `rs.py open <topic> --thread heartbeat` (BUSY: skip; the next beat retries) and always finish with `rs.py close <topic> --thread heartbeat`. One line, one bounded job: **≤15 tool calls and ≤10 minutes per beat** (a beat that rebuilt and re-reviewed the whole report cost 47 calls, ~$1.5 — that is a full delivery, not a beat):

| WORK line | Do | Tell the owner |
|---|---|---|
| `STALLED` | resume from the named phase with the normal skills and finish; if it cannot finish, say why | the finished report, or one line on the blocker |
| `DEADLINE` | nothing else | one reminder line with the date and what is due |
| `SOURCES_DOWN` | note it in work/search_log.md | one line, once a day |
| `SCOOP_CHECK` | read the abstracts/READMEs in work/new_items.jsonl against the recommended idea's mechanism; for a real overlap read it in full and update novelty, closest work and the recommendation | only a real overlap: what it does, how much it overlaps, what changes |
| `AUDIT` | run the command the line gives, nothing else (it checks the report against its checklist and fixes small things in place) | only its MATERIAL lines, in 1–3 lines, with the updated REPORT.html attached; otherwise nothing |
| `IMPROVE` | tick prints a HOW block (claim, the matching REPORT.md/evidence lines, done/close commands): follow it, do not read this skill. Otherwise: do exactly that backlog item (read the paper in full, verify the number, find the code/dataset, fix the figure...), then `rs.py backlog <topic> done <id> --result "..." --improved yes|no`; when the item changes report content, patch only the affected sentences/rows of REPORT.md with one Python script (never rewrite or re-read the whole report), then build and check_report once each, bump `minor` in state.json — no screenshots, no review pass, no figure redraw unless the item is a figure | only when a conclusion, recommendation or number the owner may use changed |
| `WEEKLY` | screen work/new_items.jsonl (papers, code, datasets, products, challenges) by abstract/README; add worthwhile follow-ups with `rs.py backlog <topic> add`; update the report only for material changes. Items with `cites_core` are papers that cite the report's core papers (found from the evidence graph; already added to it as new nodes and edges, nothing else changed): run `build_html.py <topic dir>` once so the graph shows them | one digest: 3-5 items worth knowing, each with its source type and link, and whether anything changed; the `cites_core` items first, as "bài mới trích các bài lõi: <paper> trích <core papers>" |
| `CHECK` | the owner's checklist line, as written | per its `notify` |

After any job, add the weaknesses you noticed but did not fix as backlog items (type, gain 1-5, cost in minutes, concrete note). The topic goes quiet by itself when its backlog is empty or the last improvements changed nothing (`stop_after_flat`), and wakes again on new information.

## Owner controls (plain words)
"dừng theo dõi X" → `rs.py watch X off`; "theo dõi lại" → `on`; "tạm dừng hết" → `enabled: false` in heartbeat.md; "tập trung vào ..." → add backlog items with gain 5 and drop unrelated open ones (mark done with result "owner refocused"); "nhắc tôi hạn ... ngày ..." → a `deadline:` line; new quiet hours or cadence → edit the YAML header. Confirm in one line what changed.

## Quality checklist
- [ ] One heartbeat trigger per bot, read back; NOTHING NEW beats read nothing and write nothing.
- [ ] Every WORK job ended with `rs.py close`; backlog updated with result and `improved`.
- [ ] Messages to the owner only for real changes, deadlines, blockers and the weekly digest.
- [ ] Claims from code, product, news or blog sources are labeled by type and never stand in for paper evidence of a research gap.

## Guardrails
**Never:** create a second heartbeat or a schedule per topic, edit QACI Duo's internal files, rerun a whole survey from a beat, spend paid tools beyond the run caps, message anyone but the owner, or treat a failed search as "nothing new".
**Ask first:** changing the owner's cadence, quiet hours or scope on your own initiative, paid tools, experiments.
