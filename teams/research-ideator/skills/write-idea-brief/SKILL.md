---
name: write-idea-brief
title: Write the idea brief for an experiment
description: Turn the idea the researcher chose into a one-page brief with hypothesis, mechanism, baseline, refuting result and sources, and hand back a file Experiment Designer can work from.
triggers: idea brief, go with idea, take this idea further, hand it to experiment designer, prepare it for experiment designer, chọn ý tưởng này, làm ý tưởng này, chuyển cho experiment designer, bản tóm tắt ý tưởng
tags: research, ideas, handoff
license: MIT
author: QACI Duo
---

# Write the idea brief for an experiment

One page that lets someone who never saw this conversation design the right experiment.

## When to use
- The owner chose an idea, or asks to hand one over.
- **Not for:** comparing or changing ideas (open the `generate-research-ideas` skill), or designing the experiment itself (Experiment Designer does that).

## Inputs
| Input | Required | Default |
|---|---|---|
| Which idea | yes | the one the owner named; when unclear, ask which one and stop |
| `IDEAS.md` of the topic, or the idea in the owner's words | yes | the newest `ideas/*/IDEAS.md` that holds the idea |
| Constraints: time, data, compute, budget | no | those in the topic's `intake.md`, marked assumed when they were |

## Procedure
1. **Read** the topic's `intake.md`, `IDEAS.md` and `overlap.md`. When the idea was never checked for overlap, or its mechanism changed since, open the `check-idea-overlap` skill (read its SKILL.md; the path is in your Imported skills list) and do that first.
2. **Sharpen the hypothesis** to one sentence with a direction and a comparison: "<mechanism> improves <measure> over <baseline> on <setting>, because <reason>."
   - *Check:* someone can name a result that would make the sentence false. If not, rewrite it.
3. **Write the brief** in the shape under *Output*, one page. Candidate datasets are only ones a source names, with its link; write "not found yet" instead of guessing.
4. **List what is still open**, so the experiment settles it instead of assuming it.
5. **Hand back.** Save `briefs/<idea-slug>.md`, attach it with `attach_file`, and tell the owner in two or three lines what it says and that they can attach the same file in a chat with Experiment Designer. When they do not have that Digital Worker, say it can be added from the QACI Digital Worker library.

*Next:* the owner attaches the brief in Experiment Designer, whose `design-experiment` skill starts from it.

## Output
`ideas/<topic-slug>/briefs/<idea-slug>.md`, in the owner's language, keeping these headings in English so Experiment Designer finds them:

```markdown
# Idea brief: <title>
Date: <yyyy-mm-dd>. Evidence: <full survey | quick scan, provisional>.

## Hypothesis
## Mechanism
## Baseline to beat
## What would refute it
## Candidate data
## Constraints
## Closest work
## Open questions
## Sources
```

## Quality checklist
- [ ] The hypothesis is one sentence, names its comparison and can be wrong.
- [ ] The refuting result is something an experiment can observe.
- [ ] Every dataset and paper has a link from the survey or this run, or says "not found yet".
- [ ] A reader without this conversation could start from the page.

## Guardrails
- **Never:** invent a dataset, licence, paper or number; hide that the evidence is a quick scan; design or run the experiment here.
- **Ask first:** sending the brief to anyone other than the owner.

## Example
**Request:** "Chốt ý 1 nhé, chuẩn bị để mình đưa cho Experiment Designer."

**Response outline:** brief with the hypothesis "Retrieving by the version of a law in force on the question's date improves answer accuracy over plain dense retrieval on questions about amended articles, because plain retrieval mixes versions" → baseline, refuting result, two linked datasets and one "not found yet" → file attached, three lines in chat.
