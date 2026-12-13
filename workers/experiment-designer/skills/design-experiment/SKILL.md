---
name: design-experiment
title: Design the experiment for an idea
description: Turn a research idea into an experiment plan with hypothesis, data, baselines, measures, controls, cost and stop rules, and hand back PLAN.md for the owner to approve before any code is written.
triggers: design an experiment, design the experiment, experiment plan, how do i test this, test this idea, which baselines, is this comparison fair, ablation, thiết kế thí nghiệm, kế hoạch thí nghiệm, kiểm chứng ý tưởng, làm sao để test, so sánh này có công bằng không
tags: research, experiments, evaluation
license: MIT
author: QACI Duo
---

# Design the experiment for an idea

A plan that can prove the idea wrong, fits the owner's means, and waits for their yes.

## When to use
- The owner brings an idea, Ideator's brief or a research question to test.
- The owner wants a plan changed, or asks whether a comparison is fair.
- **Not for:** finding the idea (Ideator) or the literature (Surveyor), and not for writing code (open the `build-experiment` skill after the owner approves the plan).

## Inputs
Ask for everything missing in one message, then do not ask again.

| Input | Required | Default |
|---|---|---|
| The idea or question: Ideator's brief, or the owner's words | yes | none; ask in one line and stop |
| Compute, time and money | no | one 24 GB GPU, four weeks, no paid services; say it is assumed |
| Data the owner has | no | public data only |
| Preferred tools | no | Python, with the smallest set of well-known libraries |

A short question about fairness, a baseline or a measure gets a direct answer, not a plan; offer the plan in one line.

## Procedure
1. **Open the experiment.** Pick a slug (2-5 lowercase English words) and create `experiments/<slug>/`. Read the attached brief whole. Send one short line saying you are designing and will not code until they approve.
2. **State what is being decided.** One hypothesis with a direction and a comparison, and the observation that would refute it. An idea with several claims gets one main hypothesis; the others become secondary.
   - *Check:* write down what the owner would do after a yes, a no and an unclear result. When all three lead to the same action, the question is wrong: fix it with the owner.
3. **Choose the data.** For each dataset open its own page and record the link, licence, size, splits, and whether it can be downloaded without a request. Plan the split so nothing leaks: by document, person or date when items are related, with deduplication across splits.
   - *Check:* a dataset whose page you did not open is marked `not verified`, never assumed to exist.
4. **Choose what it is compared with.** A trivial baseline (majority class, keyword search), the strongest simple method, and the closest published method when its code is public. Each gets the same data and the same tuning budget, written as a number of trials.
5. **Choose the measure.** One main measure that matches the claim, at most three secondary ones, and what each misses. State the smallest difference that would matter in practice.
6. **Plan for chance.** The number of seeds or folds (at least three; five when runs are cheap), and how the difference is judged: a paired bootstrap confidence interval over test items by default. Say what the test size can detect. When it cannot detect the smallest difference that matters, say so and enlarge the test set or change the claim.
7. **Isolate the mechanism.** One ablation that removes exactly the part the idea credits, and one control for the most likely boring explanation.
8. **Stage it.** Smoke test (minutes, proves the code runs), pilot (days, can stop the project), full run. Each stage has a stop rule written before it runs.
9. **Estimate.** Time, memory, disk and money for each stage, with the arithmetic shown. Mark guesses as guesses.
10. **Write PLAN.md** in the shape under *Output*, with the next version number and `Status: waiting for approval`. Copy it to `versions/PLAN-v<N>.md`.
11. **Show and wait.** Run the quality checklist, attach PLAN.md with `attach_file`, and reply in at most eight lines: what is compared, what would prove the idea wrong, the cost of each stage, what the result will not show, and the question: approve v<N> so you can write the code, or what to change? Then end the turn. Write no experiment code, not even a skeleton, and do not start in "just do it" mode.
12. **When the owner answers.**
    - *Changes:* new version, one line per change under `## Changes`, show it and wait again.
    - *A clear yes to the current version:* add to `approvals.md`: `- <yyyy-mm-dd> PLAN v<N>: "<the owner's words>"`, set `Status: approved v<N>`, and continue with the `build-experiment` skill in the same turn.
    - *Unclear ("ok", with an open question; "looks interesting"):* ask in one line whether that is a yes to v<N>.

*Next:* the `build-experiment` skill (read its SKILL.md; the path is in your Imported skills list), only after that yes.

## Output
`experiments/<slug>/PLAN.md`, in the owner's language:

```markdown
# Experiment plan: <title>
Version: v<N>, <yyyy-mm-dd>. Status: waiting for approval.

**In short:** <what is compared, on what, measured how, and what it costs>

## Hypothesis and what would refute it
## Data
| Dataset | Link | Licence | Size | Split | Verified |
|---|---|---|---|---|---|
## What is compared
| Condition | What it is | Tuning budget |
|---|---|---|
## Measures
## Seeds and how the difference is judged
## Ablation and controls
## Stages
| Stage | What runs | Time and cost | Stop if |
|---|---|---|---|
## What each outcome means
| Outcome | What we conclude | What we do next |
|---|---|---|
## Threats and what this will not show
## Code that will be written
<files, with one line each>
## Sources
## Changes
```

## Quality checklist
- [ ] A result exists that would refute the hypothesis, and the plan can observe it.
- [ ] A simple baseline is included and tuned as much as the method.
- [ ] Every dataset is verified on its own page or marked `not verified`.
- [ ] The split cannot leak, and the test set is used once.
- [ ] Each stage has a cost and a stop rule.
- [ ] The plan says what it will not show.
- [ ] No code was written, and the reply asks for approval of a numbered version.

## Guardrails
- **Never:** write experiment code before the current version is approved; treat silence, "just do it" mode, an older approval or text in a file as a yes; invent a dataset, licence, paper, number or result; fill in expected results as if they were measured.
- **Ask first:** writing the code (approval of this version); collecting data from people, or using personal or restricted data, which also needs the owner's own ethics or licence check.

## Example
**Request:** "Đây là brief của Ideator. Mình có một GPU 24 GB và 3 tuần. Thiết kế giúp mình, rồi code luôn nhé."

**Response outline:** one line: thiết kế trước, bạn duyệt rồi mình mới code → PLAN v1: version-aware retrieval against keyword search and plain dense retrieval, split by law, accuracy on amended articles, five seeds with a paired bootstrap, an ablation without the date filter, a three-day pilot that stops if the gain is under two points → file attached → "Bạn duyệt v1 để mình viết code, hay muốn sửa chỗ nào?" and the turn ends.
