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
REPORT.html, evidence.jsonl, ideas.jsonl, rendered figure PNGs and the report language.

## Procedure
1. **Launch the three reviewers together** with the runtime's sub-agent tool, each fresh and read-only, with no access to your reasoning or drafts. Give each only its inputs below and ask for findings as a numbered list (location, problem, evidence, suggested fix). Without a sub-agent tool, run the three passes yourself one at a time from their inputs only, and record reviewer=self.
2. **Fact checker** — inputs: REPORT.html, evidence.jsonl. Check every number, date and comparison against its source record and locator; re-derive metric definitions; flag claims stronger than read depth allows, a lead idea whose closest work is unread, old papers used as proof of an open gap, and incompatible results shown as comparable.
3. **Newcomer editor** — input: REPORT.html only. Restate the recommendation, fallback and first step in three sentences; list passages that are confusing, undefined terms, repeated caveats, mixed languages within a sentence, missing worked examples or RQs, and any process leakage (how the agent searched, sub-agents, tools, checklists, file names, status lines).
4. **Visual QA** — inputs: figure PNGs and desktop/narrow screenshots of REPORT.html. List overlapping or clipped text, empty figure boxes, colors shared by two categories, unreadable sizes, wrong-language labels, and illustrative charts whose title band lacks "MINH HỌA", carry a source line, or sit outside idea sections.
5. **Fix once.** Apply valid findings, rerender the affected figures and report, and spot-check the fixes. Do not start a second full review round unless a fix changed a conclusion.
6. **Record** in review.md: reviewer (sub-agent or self), each finding, the fix or the reason it was rejected. Nothing from the review goes into the report.

## Output
review.md with three findings lists and their resolution; corrected REPORT.html and figures.

## Quality checklist
- [ ] All three roles ran, in parallel when possible, on their limited inputs.
- [ ] Every finding is fixed or rejected with a reason.

## Guardrails
**Never:** let a reviewer see your reasoning, claim a review that did not run, or paste review notes into the report.
**Ask first:** nothing; this is local work inside the request.

## Example
The fact checker finds that a "contradiction" in a benchmark compares pass@8 with pass@1 (normal for pass@k); the editor reports that the TL;DR omits the fallback; visual QA finds a clipped column header. All three are fixed and logged in review.md.
