---
name: review-research-v2
title: Independently review a research report
description: Run three independent read-only reviews of a finished research report — fact check, newcomer editor and visual QA — one at a time, then fix and record the findings.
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
REPORT.html, brief.md, evidence.jsonl, ideas.jsonl, figures/manifest.json, artifacts/manifest.json when required, rendered figure PNGs and the report language. Review the final deliverable, not just the existence of files.

## Procedure
1. **Run the review yourself, in one pass.** Never spawn sub-agents for it. Go through the fact checker, newcomer editor and visual QA checks below in order, writing every finding into one list (location, problem, fix) without editing anything yet; record reviewer=self. If you cannot view images, skip visual QA and say so rather than claiming it ran.
2. **Fact checker** — inputs: REPORT.html, evidence.jsonl. Check every number, date and comparison against its source and locator; re-derive metric definitions; flag claims stronger than read depth allows, a lead idea whose closest work is unread, old papers used as proof of an open gap, and incompatible results shown as comparable. Two comparison checks apply even when every individual number is correct: (a) a comparison must state both sides' numbers, not one side with the other implied or omitted; (b) a comparison between models that differ in parameter count or architecture family, presented as if a discussed method caused the difference, must be flagged as confounded by scale/architecture.
3. **Newcomer editor** — inputs: REPORT.html and brief.md (mode, constraints). Restate the mode's lead (mode table in `research-surveyor-v2`) in a few sentences; if you cannot, that is the first finding. Then check both directions against the render skill's *Body voice* — never by word or table count, only by whether the content earns its place:
   - *Too thin:* an idea without its own figure, worked example, RQs, closest-work difference or refuting result; generic Input → Agent → Output diagrams; unexplained scores; a plan without data, baselines and metrics.
   - *Too dense or defensive:* padding (a table restating prose, a second table repeating the first, specification detail or pseudocode in the body instead of the appendix); the same caveat repeated; paragraphs dominated by "chưa / không phải / không …"; untranslated jargon; process leakage (searches, sub-agents, tools, checklists, file names, status lines).
   For a report with a technical appendix, also check that it describes the same method as the body, signals and estimates are obtainable without hidden ground truth, and pseudocode, figure and trace agree.
4. **Visual QA** — inputs: ideas.jsonl, figures/manifest.json, REPORT.html, figure PNGs and the two screenshots the render step already took (reuse them; take no new screenshots here). Match every developed idea to its own embedded figure; check the domain-figure rule in render step 1 and that figures are not one template repeated. Flag overlapping or clipped text, empty boxes, colors shared by two categories, unreadable sizes, wrong-language labels, offline dependencies, and illustrative charts without "MINH HỌA" in the title band or outside idea sections. Missing screenshots are a gap, not a pass.
5. **Collect and fix once — budget ~3 minutes for the whole review.** Then apply every valid fix in ONE pass: run one Python script that applies every replacement to REPORT.md (or the figure JSON) for all findings together — not one Edit call per finding — then rebuild REPORT.html once and spot-check only the changed parts. Never fix finding by finding with a re-read and a rebuild after each one. A finding that cannot be fixed in that pass is noted in review.md and the report is delivered. A second round only if a fix changed the recommendation.
6. **Accept.** The report is complete only when no required section, example or embedded figure is missing, the body meets its budget, and visual inspection ran. Otherwise fix it, or deliver it labeled incomplete with the exact blocker in chat.
7. **Record** in review.md: reviewer (sub-agent or self), findings, fixes or reasons for rejection. Nothing from the review goes into the report.

## Output
review.md with three findings lists and their resolution; corrected REPORT.html and figures.

## Quality checklist
- [ ] All three roles ran, each against only its own limited inputs, one at a time.
- [ ] Every finding is fixed or rejected with a reason; unresolved output gaps block completion.
- [ ] Both directions checked: nothing essential missing, nothing padded, repetitive or defensive; every developed idea maps to an inspected embedded figure.

## Guardrails
**Never:** let a reviewer see your reasoning, claim a review that did not run, or paste review notes into the report.
**Ask first:** nothing; this is local work inside the request.

## Example
The fact checker finds that a "contradiction" in a benchmark compares pass@8 with pass@1 (normal for pass@k); the editor reports that the TL;DR omits the fallback; visual QA finds a clipped column header. All three are fixed and logged in review.md.
