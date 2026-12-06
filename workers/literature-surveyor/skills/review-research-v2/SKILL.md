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
1. **Run the review yourself, in one pass, no sub-agents.** Go through the fact checker, newcomer editor and visual QA checks below in order into one findings list (location, problem, fix), without editing anything yet; record reviewer=self. Skip visual QA and say so if you cannot view images.
2. **Fact checker** — inputs: REPORT.html, evidence.jsonl. Check every number, date and comparison against its source and locator; re-derive metric definitions; flag claims stronger than read depth allows, a lead idea whose closest work is unread, old papers used as proof of an open gap, and incompatible results shown as comparable. Two checks apply even when every number is correct: (a) a comparison must state both sides' numbers, not one side with the other implied; (b) a comparison between models differing in parameter count or architecture family, presented as if a discussed method caused the difference, is confounded by scale/architecture — flag it.
3. **Newcomer editor** — inputs: REPORT.html and brief.md (mode, constraints). Restate the mode's lead (mode table in `research-surveyor-v2`); if you cannot, that is the first finding. Then check both directions against the render skill's *Body voice*, by whether content earns its place, never by word or table count:
   - *Too thin:* an idea without its own figure, worked example, RQs, closest-work difference or refuting result; generic Input → Agent → Output diagrams; unexplained scores; a plan without data, baselines and metrics.
   - *Too dense or defensive:* padding (a table restating prose, a second table repeating the first, specification detail or pseudocode in the body instead of the appendix); a repeated caveat; paragraphs dominated by "chưa / không phải / không …"; untranslated jargon; process leakage (searches, sub-agents, tools, checklists, file names, status lines).
   A technical appendix must also describe the same method as the body, with estimates obtainable without hidden ground truth and pseudocode/figure/trace agreeing.
4. **Visual QA** — inputs: ideas.jsonl, figures/manifest.json, REPORT.html, figure PNGs and the render step's own screenshot (reuse it; take none new). Match every developed idea to its own embedded figure; check the domain-figure rule in render step 1 and that figures aren't one template repeated. Flag overlapping or clipped text, empty boxes, colors shared by two categories, unreadable sizes, wrong-language labels, offline dependencies, and illustrative charts missing "MINH HỌA" in the title band or outside idea sections. Missing screenshots are a gap, not a pass.
5. **Collect and fix once (~3 minutes total).** Apply every valid fix in ONE pass — one Python script replacing all findings together in REPORT.md (or figure JSON), never one Edit per finding — then rebuild REPORT.html once and spot-check only the changed parts. A finding that can't be fixed in that pass is noted in review.md and delivered anyway. A second round only if a fix changed the recommendation.
6. **Accept.** Complete only when no required section, example or embedded figure is missing, the body meets its budget, and visual inspection ran — otherwise fix it, or deliver labeled incomplete with the exact blocker in chat.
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
