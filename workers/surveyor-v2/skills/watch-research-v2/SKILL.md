---
name: watch-research-v2
title: Maintain a topic with bounded research watches
description: Create a topic-bound research watch and incrementally update evidence, ideas and visual reports, notifying the owner only when new evidence materially changes a decision.
triggers: watch research, research update, follow this topic, mỗi 6 giờ, theo dõi
tags: research, survey
license: MIT
author: QACI Duo
---

# Maintain a topic with bounded research watches

## When to use
Explicit recurring research requests and subsequent scheduled topic updates.
**Not for:** creating schedules from a casual interest, rewriting a complete survey every six hours, or model fine-tuning.

## Inputs
Persistent absolute topic folder with brief.md and state.json, owner's cadence and notification intent. Default cadence for an explicitly requested watch without a specified cadence: six hours; default active-work timeout: 15 minutes; public reading and local report updates only. Create the initial topic bundle before scheduling. Do not put credentials in instructions.

## Procedure
Scheduled ticks run directly in this worker. Do not use coordinate_bots, recruit another installed bot, spawn a reviewer or ask for intake again during a tick. Acquire the topic lock before source work; if the budget is insufficient, preserve pending items for the next tick.

1. **Inspect capabilities and existing watches.** Discover the native QACI Duo `trigger_info` and `trigger` tools using the runtime's tool discovery, read their schemas, and call `trigger_info` action=list. Reuse the watch ID in state.json or match the same absolute topic path and purpose; inspect instructions if the preview is truncated. An already-correct watch is left unchanged. The absence of trigger tools is a setup blocker, not permission to write scheduler files by hand.
2. **Create or update once.** For an authorized six-hour watch use `trigger` with action=create, when=schedule, a descriptive name, schedule={type:interval,every_minutes:360}, run_on=maus, timeout_minutes=15, overlap=skip and continuity=true, adapting only to the actual returned schema. For a calendar-time request use cron with the owner's timezone. Instructions must name the absolute persistent topic folder and this procedure, require reading brief.md/state.json first, limit reading to 3-5 new relevant papers per tick, retain source-specific cursors, update versioned report/figures only on material changes, and end in NOTHING NEW when there is no material update. No training, paid experiments, new schedules, scope expansion, cross-bot delegation or external messages during scheduled runs. Read back via `trigger_info`; persist the exact ID and next run only after success. Report failures honestly. Existing authorization to watch does not need another confirmation. The bot's current computer must reach the persistent folder; warn if the scheduler is not always running.
3. **Scheduled update transaction.** Acquire a topic-scoped lock using an exclusive local file; include run ID/time and release it in finally. If another run owns it, do not concurrently modify state. Recover a stale lock only after verifying its process/run is no longer active. Read the current brief, state, evidence, ideas, decisions and report. Search with `find-evidence-v2` (no sub-agents) from each source's last successful scan minus a seven-day overlap to catch indexing delays; also inspect version changes to the few decisive papers/repos even when their original publication date is older. Bound queries and reading by this tick's timeout; do not rerun the whole survey. Deduplicate by DOI/arXiv/version or canonical URL, then content hash for revisions. A failed query is logged as failure and never treated as no news; keep that source cursor unchanged.
4. **Assess consequences.** For each relevant new item record what it adds and whether it strengthens, weakens, duplicates or invalidates an active idea, baseline or practical plan. Reopen the research skill's challenge/revise steps only for affected decisions. Discovery of a retraction or correction updates old evidence too. No material change: save successful scan state and logs, then reply NOTHING NEW. This still uses a model turn: generic research feeds are not built-in zero-model mail/calendar checks.
5. **Commit and notify.** On material change, preserve the prior report/figures, add evidence, log before/after decisions, and use `render-research-report-v2` for affected figures and the report. Preserve the report's reading structure and depth; explain how the new evidence changes the comparison, recommendation or experiment, and update affected examples, method specifications, comparison/experiment/resource artifacts and embedded figures. Preserve unchanged artifacts; keep their manifest anchors and sources consistent. Run `review-research-v2` yourself without sub-agents on the changed content and affected visuals. If content or visual acceptance fails, keep the prior complete report current and preserve the candidate as an incomplete draft with the blocker. Write candidate files first, validate references and embedded figures, then atomically replace the current state pointer after the complete new version is durable. Keep pending work in state if the tick runs out of time; do not lose unprocessed papers by marking them all reviewed. Notify in the routine's existing owner chat: what changed, supporting sources, impact on novelty/feasibility/evaluation, recommended action and report/version link. Avoid duplicate notices by storing the notification's evidence/decision signature. A transient error is not NOTHING NEW; report a useful concise blocker without a successful-scan claim.
6. **Learn from corrections.** Store owner preferences in brief.md when explicitly given; log corrections to evidence with sources and preserve superseded claims. Process lessons are provisional local notes, not automatic edits of system prompts, skills or a guarantee of improved model capability. A watch never creates another watch; cadence or scope changes require the owner's instruction.

## Output
One verified topic-bound automation; persistent watch ID, per-source scan state, evidence/version deduplication, pending items and notification signatures; updated visual reports only when justified; quiet results otherwise.

## Quality checklist
- [ ] Watch is explicitly authorized and tied to an existing persistent topic.
- [ ] Schedule and next run were read back; no duplicate automation was created.
- [ ] The fresh session reads durable topic state rather than relying on continuity.
- [ ] Failed sources retain cursors; delayed indexing and revised papers are considered.
- [ ] Report, figures and decisions change together; notices explain impact, not just titles.

## Guardrails
**Never:** schedule by editing QACI Duo's internal files, create recursive schedules, claim new knowledge without sources, advance a failed source cursor, hide errors as quiet success, or expand budget on your own.
**Ask first:** changing the owner's cadence/scope/budget, paid tools, experiments, or distribution outside the existing owner chat. Do not ask again to perform the recurring work already requested.

## Example
“Follow this badminton tracking direction every six hours.” → save the initial topic → inspect triggers → create one interval=360 watch → verify its next run. A later paper overlaps tool selection: revise the novelty comparison and method diagram and send an impact note. A later tick finds only already-seen work: update scan state and return NOTHING NEW.
