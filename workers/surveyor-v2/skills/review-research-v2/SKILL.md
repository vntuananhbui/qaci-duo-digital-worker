---
name: review-research-v2
title: Independently review a research report
description: Run three independent read-only reviews of a finished research report — fact check, newcomer editor and visual QA — in parallel, then fix and record the findings.
triggers: review report, kiểm tra report, fact check, review research
tags: research, review
license: MIT
author: QACI Duo
---

# Independently review a research report

## When to use
Step 8 of `research-surveyor-v2`, before any report or material revision is delivered.
**Not for:** challenging candidate ideas (that is step 5) or reviewing code.

## Inputs
REPORT.html, brief.md, search_log.md, progress.json, evidence.jsonl, ideas.jsonl, figures/manifest.json, artifacts/manifest.json when required, rendered figure PNGs and the report language. Review the final deliverable, not just the existence of files.

## Procedure
1. **Discover and assign reviewers.** Read the engine-specific dispatch recipes in `research-surveyor-v2`: Claude Agent foreground/background results and Codex V2 mailbox completion are different. In Codex V2, wait notifications alone are not findings; retrieve the delivered final message and reconcile agent status. Follow its engine-neutral capability discovery; use the actual exposed delegation and wait/result schemas, not assumed Task/Agent names. On standard/deep non-scheduled work, launch the three review roles together within runtime limits and queue the rest. Give each only the inputs below, read-only access to report/evidence, and a findings list contract (location, problem, evidence, suggested fix). Request fresh/minimal context when supported; if the tool inherits prior reasoning, record that limitation and do not claim fully blind review. For quick/scheduled work, absent/forbidden delegation or failed reviewers, perform the same passes sequentially and record reviewer=self and the reason. Never enable features, run nested CLI agents or recruit another bot as a workaround. Reviewers without image viewing must not claim visual inspection; use your available image tools yourself and record that role separately.
2. **Fact checker** — inputs: REPORT.html, evidence.jsonl. Check every number, date and comparison against its source record and locator; re-derive metric definitions; flag claims stronger than read depth allows, a lead idea whose closest work is unread, old papers used as proof of an open gap, and incompatible results shown as comparable.
3. **Newcomer editor** — inputs: REPORT.html and the requested mode/constraints from brief.md. Restate the recommendation, fallback and first step in three sentences; list passages that are confusing, undefined terms, repeated caveats, mixed languages within a sentence, missing worked examples or RQs, and whether mechanisms trace inputs through decisions to outputs, examples demonstrate them, alternatives have reasoned trade-offs, and the first experiment names data, baselines, metrics and a refuting outcome. Flag jargon-only explanations, generic novelty claims, unexplained scores, and any process leakage (how the agent searched, sub-agents, tools, checklists, file names, status lines).
   **Technical depth pass:** For standard/deep proposals, check the contribution matrix, operational specification, baseline walkthrough, experiment matrix and resource/roadmap artifacts against the render skill's contract, including single-idea reports. Verify that signals and estimates can be obtained without hidden ground truth, formulas agree with pseudocode/diagrams, and the example follows the actual decision rule. Flag an unexplained heuristic, an unspecified estimator, dense prose replacing comparisons, disconnected artifacts, or a plan that names metrics without defining what is measured. An honest unresolved choice is acceptable only with concrete alternatives, limits on conclusions and a pilot to resolve it.
4. **Visual QA** — inputs: ideas.jsonl, figures/manifest.json, REPORT.html, figure PNGs and desktop/narrow screenshots. First match every developed idea to its own embedded figure and verify offline dependencies; excluded candidates do not require figures. A substantial survey needs a synthesis visual. Missing inputs or screenshots are a review gap, never a pass. Check whether each visual explains the actual mechanism, relationship or trade-off; flag repeated generic templates and decorative diagrams. List overlapping or clipped text, empty figure boxes, colors shared by two categories, unreadable sizes, wrong-language labels, and illustrative charts whose title band lacks "MINH HỌA", carry a source line, or sit outside idea sections.
5. **Collect, verify and fix.** Wait for every required role, inspect the actual returned findings or assigned output file, and record role, native task id when any, status and context/capability limits. A launch acknowledgement is not a review. Failed or incomplete roles need an explicit self-pass or remain an acceptance gap. Resolve disagreements against evidence; do not accept votes or summaries without checking material claims. Finish or cancel all delegated work before final delivery.  Apply valid findings, rerender the affected figures and report, and spot-check the fixes. Do not start a second full review round unless a fix changed a conclusion.
6. **Acceptance decision.** Confirm the requested deliverable was actually completed rather than replaced with an early search summary. For incomplete handoffs, require a concrete unresolved error/limit and recorded recovery attempts; unfinished work or weak novelty alone does not justify ending. Check search_log.md for actual Exa calls when connected/authorized or a specific discovery/error/budget reason; never infer use from citations alone.  Do not mark the report complete while a required section, explanatory example, supporting evidence qualification or embedded figure is missing, or visual inspection has not run. Fix the gap or identify delivery as incomplete with the exact blocker in chat. Record unresolved research uncertainty honestly; it does not require fabricating evidence or endless research.
7. **Record** in review.md: reviewer (sub-agent or self), each finding, the fix or the reason it was rejected. Nothing from the review goes into the report.

## Output
review.md with three findings lists and their resolution; corrected REPORT.html and figures.

## Quality checklist
- [ ] All three roles ran, in parallel when possible, on their limited inputs.
- [ ] Every finding is fixed or rejected with a reason; unresolved output gaps block completion.
- [ ] The reader can understand the mechanism, compare alternatives and start the proposed experiment; every developed idea maps to an inspected embedded figure.

## Guardrails
**Never:** let a reviewer see your reasoning, claim a review that did not run, or paste review notes into the report.
**Ask first:** nothing; this is local work inside the request.

## Example
The fact checker finds that a "contradiction" in a benchmark compares pass@8 with pass@1 (normal for pass@k); the editor reports that the TL;DR omits the fallback; visual QA finds a clipped column header. All three are fixed and logged in review.md.
