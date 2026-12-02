---
name: render-research-report-v2
title: Create illustrated research reports
description: Choose and create case-appropriate research visualizations, from workflows and sequences to evidence maps and quantitative charts, with polished reports, editable sources and provenance.
triggers: visual report, research report, chart, diagram, sơ đồ, biểu đồ
tags: research, survey
license: MIT
author: QACI Duo
---

# Create illustrated research reports

## When to use
Every substantial Surveyor v2 report, proposal and material revision.
**Not for:** decorative images that replace evidence or charts of invented results.

## Inputs
Topic folder, evidence ledger, synthesis, candidate ideas when applicable, report language and audience. Use existing report style if present.

## Procedure
1. **Choose the visual by the question.** Read the selection guide below. Write figures/plan.json before rendering: each figure has question, takeaway, audience, available_evidence, type, selection_reason, status, interaction_if_useful and export_format. Choose only figures that improve a research decision; diversity serves the content, not a quota. A field survey does not need an invented architecture, and two close numbers do not automatically need bars. Reject a visual when required data/relationships are unavailable; use a table or explain the gap. State qualitative judgments as such.
2. **Build actual editable assets.** Prefer standalone SVG for architecture, workflow and evidence matrices using shell/file tools; use XML escaping, a viewBox, generous label spacing and no external fonts or scripts. Diagrams show inputs, transformations, outputs and feedback, and visually distinguish existing components from the proposed contribution. For scientific charts use available Python plotting packages or an available JS plotting tool; save the exact CSV/JSON data and rendering script. If plotting packages are absent, a simple SVG plot generated from verified data is acceptable. For hand-written SVG, never place text at fixed coordinates without a fit check: estimate width as chars × 0.6 × font-size, wrap column/node labels into ≤2 lines that fit their cell, and enlarge the canvas rather than overlap. Keep the figure title band and panel titles in separate vertical zones. Every legend category gets a distinct color (no two categories share a fill); unknown vs. not-applicable must differ by more than shade. All text inside figures uses the report language. No package install is required for a diagram. Use image generation only if an explanatory illustration materially helps and an authorized image tool exists; generated pictures are not scientific evidence.
3. **Record provenance.** figures/manifest.json lists each figure id, kind, question, selection_reason, path, caption, status (published-data / derived-analysis / proposed / conceptual), source evidence IDs, exact locators, data file and rendering script when numeric. Each numeric row records metric, units, dataset/split, method and setting. Separate incomparable experiments into distinct panels or omit comparison. Do not draw empirical bars from qualitative novelty/feasibility scores.
4. **Assemble REPORT.html and REPORT.md.** HTML is standalone with inline SVG or embedded local raster assets, inline CSS, UTF-8, responsive layout, print styles, readable typography, numbered captions, accessible descriptions, references and version/date. Use a restrained design; figures should survive printing. Convert Markdown emphasis, links, lists and tables into actual HTML elements; visible raw ** markers or broken relative image links are rendering defects. Put narrow-screen tables in horizontally scrollable containers and keep figure text readable. Markdown links to the figure files. Include limitations next to conclusions and distinguish proposed architecture/targets from actual findings.
   **Write like a research advisor, not an agent log.** For idea discovery/proposals use this order:
   (1) **Reframe** — 2–3 sentences turning the owner's interest into one core research question and saying where the contribution must sit (e.g. the agent must change the method, not be a chat layer).
   (2) **Literature at a glance** — table: paper (linked) · year · focus · gap it leaves; then "Bài nên đọc trước" (2–3 closest papers), each with one line "Điều này có nghĩa là …" stating what it rules out.
   (3) **Ideas overview** — every candidate (typically 5–8) with novelty and feasibility on a 1–5 scale plus a one-line reason each. Scores must discriminate (not all high) and are labeled qualitative judgments.
   (4) **One section per idea** — proposed paper title; problem/gap naming the closest work; proposed mechanism; **one figure designed for that idea** (architecture, domain diagram, sequence, state machine, failure chain, trade-off sketch — chosen by its question, not one template for all); a concrete worked example (scenario or step table); RQ1–RQ3; novel contribution; "Điểm cần chú ý" (closest work and how to differ); verdict badge.
   (5) **Recommended project** — may merge compatible ideas into one; capability-comparison table vs closest prior work (✓ / — / partial, with a note that "—" means not found in the read sources, not proven absent); hypothesis; core mechanism or policy (formula or action-space table when it clarifies); strongest objection and how the first experiment tests it.
   (6) **Experiment plan** — datasets/resources with links and licences; baselines including a simple rule-based/non-agent one with the reason reviewers will ask; metric table by group; ablations; leakage-safe split.
   (7) **Execution** (when the owner wants to start) — tech stack table, 8–12 week roadmap (Gantt), target venues labeled "fit, not acceptance prediction".
   (8) **Certainty table** — verified vs. not yet verified; (9) **Conclusion card** — chosen project, title, one-paragraph gap and first step; (10) references, newest first with month/year, older-than-window marked "nền tảng".
   For a field survey or reference check, keep (1), (2), a synthesis, (8) and (10). Paragraphs max 3 sentences; explain terms at first use in the report language; English paper titles/technical names are fine. Conceptual figures and illustrative examples are labeled "minh họa"; never draw charts from invented data or present a hypothetical curve as a result. Every figure container must contain its rendered figure — an empty figure box is a defect. Never include: how the agent searched, sub-agents/reviewers, fetch methods, tool or renderer availability, quality checklists, state/file names, or status lines. Those belong in review.md.
5. **Render and inspect.** Discover a renderer first (in order: headless Chrome/Chromium `--screenshot`, Playwright, `rsvg-convert`, `cairosvg`, `qlmanage` on macOS, matplotlib re-render). Use it to inspect the HTML at desktop width and a narrow width; inspect every final figure at readable resolution. Check overflow, clipped labels, line crossings, legends, source labels, units, contrast and missing glyphs in Vietnamese. If an available browser supports print-to-PDF, export REPORT.pdf and inspect representative pages and every figure; do not claim PDF export if unavailable. Fix defects and rerender. Record the renderer and inspected artifacts in review.md; when no renderer is available, regenerate figures with a layout-managing tool (matplotlib, graphviz) instead of hand-placed SVG, and record the gap in review.md. If an independent visual reviewer (fresh read-only sub-agent with image viewing) is available, give it only the rendered PNGs and ask for overlaps, clipping, ambiguous colors and unreadable text.
6. **Deliver.** Attach with the QACI Duo `attach_file` tool in the same turn as the reply (inspect its schema first): **REPORT.html first** (it is a supported, self-contained attachment and is the main deliverable), then REPORT.pdf if exported, then at most two key figure PNGs. Do not attach REPORT.md unless the owner asked for Markdown, and never attach QA screenshots, page chunks or intermediate renders. Never give a server path as the way the owner gets the report; the owner reads chat from another computer. Only if attach_file actually rejects a file, say so and attach the PDF or Markdown instead. The chat reply is a short recommendation (TL;DR, fallback, next step) in the report language; a text description of a chart is not delivery of the chart.

## Visualization selection guide

| What the reader needs to understand | Preferred visual | Required semantics and evidence |
|---|---|---|
| Order of work, branches, retries, approvals | Workflow / flowchart | Named steps, labeled branch conditions, success/failure exits; arrows mean control flow |
| Who owns each step, human-agent boundaries | Swimlane workflow | Explicit actors/roles and cross-lane handoffs, including HITL checkpoints |
| Calls/messages between agents, services and tools over time | Sequence diagram | Participants, time order, request/response, async/wait/failure where relevant; not just component boxes |
| Status transitions and recovery/cancellation | State machine | States, triggering events, guards and terminal states; separate transitions from data flow |
| Components, trust boundaries and deployment | Architecture diagram | Grouped responsibilities, component boundaries and typed connections; highlight the proposed contribution |
| Where evidence/data comes from and how it transforms | Dataflow / provenance diagram | Sources, artifacts, transformations and stores; distinguish control arrows from data movement |
| Families of methods and their relationships | Taxonomy tree / grouped field map | Sourced categories; cross-cutting methods may belong to multiple groups; no arbitrary spatial distance |
| What prior work covers and where evidence is thin | Evidence matrix / categorical heatmap | Explicit capability labels, unknown versus absent, and source IDs; no invented numeric novelty scale |
| Dependencies, citations, collaboration or verified relationships | Network graph | Actual typed edges; no force-directed decoration implying importance or causality; label unknown coverage |
| Evolution of work, versions or an implementation plan | Timeline / roadmap | Published dates separate from proposed milestones; no invented durations |
| Rank or compare compatible numeric results | Dot / bar / lollipop / dumbbell / slope chart | Same protocol or explicit facets; units, direct values, baseline and sources. Use dumbbell/slope for paired change |
| Variation, reliability, uncertainty and failure tails | Distribution / ECDF / box / violin / interval plot | Raw samples or adequate reported summaries; never synthesize distributions or CIs from a mean alone |
| Cost-quality or security-utility trade-offs | Scatter / Pareto / small multiples | Measured comparable coordinates and units; identify dominated settings only from available evidence. Hypothetical fronts are conceptual |
| Failure propagation, causality hypotheses or case mechanisms | Causal / failure-chain diagram | Label causal hypotheses versus demonstrated links, confounders and evidence; correlation does not establish causation |
| Frame/event-level errors and evidence inspection | Trace / event timeline / domain overlay | Real timestamps/coordinates or visibly illustrative examples; distinguish observed, imputed and proposed states |
| Flow quantities, nested composition or geographic patterns | Sankey / treemap / map only when justified | Real flow values, meaningful additive hierarchy or geographic coordinates; do not encode mere workflow arrows as volume |

Select the simplest encoding that expresses the claim. Tables remain appropriate for exact lookup. Do not default to pie/radar/3D charts or force a network graph because the topic mentions agents. Simulation, animation, zoom or interactive filtering is optional when it helps inspect scenarios; include a meaningful static SVG/PNG fallback and labeled controls, with no hover-only facts. Unknown evidence is a visible category, not a zero.

## Visual direction and rendering

- Before drawing, choose a coherent editorial direction for the report: typography hierarchy, restrained semantic colors, whitespace and consistent annotation/caption placement. A figure title states the actual takeaway; a subtitle explains protocol or scope. Use direct labels and one focused callout rather than a detached legend full of unexplained colors.
- Diagrams use a clear reading direction, grouped stages, short node text, labeled arrows and visibly distinct proposed components. Move explanatory paragraphs to captions; do not cram them into nodes. A workflow, sequence and architecture answer different questions and must not be cosmetic variants of one box diagram.
- Quantitative plots keep axes and grids quiet while emphasizing the relevant data and uncertainty. Bar axes start at zero; dot/interval plots may use a clearly labeled restricted range when appropriate. For close values, annotate absolute difference and its unit without exaggeration. Qualitative rankings must not masquerade as measured performance.
- Use available D3 or declarative plotting for custom annotations/interactions, standard plotting packages for statistical figures, and a diagram layout engine when available. Available packages/tools are discovered at run time; standalone SVG is the portable fallback. Do not assume host-installed Codex skills or paths exist on a QACI Duo server. No external skill or paid tool is mandatory. Preserve editable input and an offline static export.
- Design mobile labels and panel arrangement rather than only shrinking desktop SVG. Inspect the actual viewport and all final images. Review both semantic fit (does this visual answer its stated question?) and craft (balance, hierarchy, routing, label collisions, contrast and legibility). Revise the figure with a specific defect, not an instruction to add arbitrary decoration.

## Output
REPORT.md, standalone REPORT.html, optional verified REPORT.pdf, figures/plan.json, figures/*.svg (and PNG when rendered), figures/manifest.json, numeric source data and rendering scripts, visual-QA notes in review.md. Store earlier versions before material updates.

## Quality checklist
- [ ] figures/plan.json explains the question and choice of encoding; figures fit their semantics and evidence.
- [ ] Substantial reports include useful rendered visual assets, not just Mermaid text.
- [ ] Figure labels and captions match report language and conclusions.
- [ ] Quantitative figures have data, units, protocol and source locators.
- [ ] Proposed and conceptual figures cannot be mistaken for measured results.
- [ ] Actual visual inspection is recorded in review.md (not in the report).
- [ ] Idea reports follow the advisor order: reframed question, literature-gap table, must-read papers, idea overview, one section per idea with its own figure, example and RQs, recommended project with capability table, experiment plan, conclusion card.
- [ ] Idea scores discriminate and carry reasons; no figure is empty; no chart uses invented data.
- [ ] REPORT contains no process/self-assessment content; a newcomer can restate the TL;DR after one read.

## Guardrails
**Never:** fabricate measurements, use a generated image as experimental evidence, hide a missing renderer or present incompatible study results as a leaderboard.
**Ask first:** external publication or paid image/render services not already authorized.

## Example
A badminton idea report includes an evidence matrix of tracking and active-perception work and an SVG showing uncertainty → tool selection → evidence verification → event log. A cost-quality chart is added only if compatible measured results exist; a proposed trade-off is labeled conceptual without invented experimental points.
