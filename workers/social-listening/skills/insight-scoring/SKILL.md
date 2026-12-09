---
name: insight-scoring
title: Score, rank and explain insights
description: Scores each insight for relevance, importance, urgency and confidence with written anchors, ranks them, explains why each matters, and gives one next action with an owner role and a due date.
triggers: insight scoring, chấm điểm insight, xếp hạng insight, prioritise insights, đánh giá mức độ quan trọng, which is most important, tại sao quan trọng, score this insight
tags: insights, scoring, prioritisation
license: MIT
author: QACI
---

# Score, rank and explain insights

Every insight gets four scores between 0 and 1, a rank, one sentence on why it matters, and one next action. The
scores are estimates to order the work, not probabilities, and the write-up says so (FR06.01 to FR06.12, FR07.01 to
FR07.12).

## When to use

- The daily run reaches step 7, after internal and external listening.
- A digest needs the items ordered, or the owner asks which item matters most and why.
- **Not for:** collecting the raw material (`internal-listening`, `external-listening`), or writing the report
  (`community-digest`, `autonomous-research`).

## Inputs

| Input | Where | If missing |
|---|---|---|
| New insights | `community/insights.jsonl` (written by `add-insight`) | Nothing to score; say so |
| Organization topics, labs, goals | `community/context.md` | Relevance is `unknown`; ask for the topic once |
| Earlier rejections | `community/rejected.json` via `suppressed` | None |
| Weights | `context.md` `## Reporting` `scoring_weights`, default 0.35 / 0.30 / 0.20 / 0.15 | The default |

## Procedure

1. **Take the new insights** written since the last report (`last-report` plus `new-since`), and every open item a
   digest will show. Score each one; do not add an insight here.
2. **Score relevance** - how much it touches what the organization works on:
   - 0.2: a neighbouring field, no topic and no lab matches.
   - 0.5: one topic of interest, no lab or goal behind it.
   - 0.8: a high-priority topic and a lab or department that works on it.
   - 0 / 1: nothing in common / the core of a current goal.
3. **Score importance** - the consequence if it is true:
   - 0.2: interesting to one person, no decision changes.
   - 0.5: useful to one team; no deadline and no public consequence.
   - 0.8: changes a decision, a public statement, or opens a deadline the organization could miss.
   - 0 / 1: no consequence / a decision the leadership must make now.
4. **Score urgency** - the time window, taken from the item's own dates:
   - 0.2: more than 6 months away, or no date at all.
   - 0.5: inside 3 months.
   - 0.8: inside 30 days.
   - 1.0: inside 7 days, or a date that already passed and still needs an answer.
5. **Score confidence** - how well the evidence supports it:
   - 0.2: one secondary source, no readable date.
   - 0.5: one credible source, or two that may copy each other.
   - 0.8: the official or primary source opened in this run, plus an independent second.
   - 1.0: the official document states it and an independent source confirms it.
6. **Rank** by priority = `0.35 x relevance + 0.30 x importance + 0.20 x urgency + 0.15 x confidence`, highest
   first. When two items are within 0.05, the earlier deadline ranks first.
   *Check:* every score has an anchor sentence from steps 2 to 5 behind it; a score with no anchor is set back to
   0.5 and the report says so.
7. **Explain why it matters in one sentence** that names the topic, the lab or the goal it touches. "Important" is
   not an explanation.
8. **Combine internal and external signals (FR06.10, FR06.11).** When an internal item and an external item point
   at the same thing, write a new `cross_source` insight whose evidence has at least one internal file and one
   external URL, and whose `reasoning_summary` says what the combination shows that neither part does. Example: a
   lab's accepted paper plus an open call for papers on the same subject means a submission is possible now.
   `source_type` is `cross_source`; the evidence stays verbatim, one entry per source.
9. **Recommend one next action** per insight (FR06.12): the verb, the owner role from `context.md` (a role, never a
   person's name unless the owner named them), and a due date as an ISO date, earlier than any deadline it
   protects. Put it in `recommended_actions` as
   `<action> - owner: <role> - due: <YYYY-MM-DD> - why: <one sentence>`.
10. **Check suppression before proposing (FR07.12).** Write the candidate to `community/tmp/candidate.json` and run
    `node community/scripts/cr.mjs suppressed community/tmp/candidate.json`. On `{"suppressed": true}`, drop the
    item silently from proposals; on `suppressed: false` with `new_information`, propose it again and say what is
    new. Run the helper in the foreground; if it is moved to the background, wait for its JSON before continuing.
11. **Tell the truth about the scores.** Text that shows scores says "scores are the worker's estimates, not
    probabilities"; never present a score as a measured likelihood or a benchmark result.

## Output

The ranking the digest pastes, and the values written into each insight:

```markdown
| Rank | Insight | Rel | Imp | Urg | Conf | Priority | Why it matters | Next action (owner, due) |
|---|---|---|---|---|---|---|---|---|
| 1 | INS-004 <title> | 0.8 | 0.8 | 0.8 | 0.8 | 0.80 | <one sentence> | <action> (<role>, <date>) |

Scores are estimates, not probabilities. Weights: relevance 0.35, importance 0.30, urgency 0.20, confidence 0.15.
```

## Quality checklist

- [ ] Four scores per item, each with an anchor that fits the item.
- [ ] The priority order matches the formula, and ties were broken by deadline.
- [ ] Every "why it matters" names a topic, a lab or a goal.
- [ ] Every cross-source insight has at least one internal and one external evidence entry.
- [ ] Every recommended action has an owner role and a due date before the deadline.
- [ ] Every proposeable item passed the `suppressed` check.
- [ ] The text says the scores are estimates.

## Guardrails

**Never**
- Present a score as a probability, a measured fact, or a benchmark the worker has not run.
- Raise confidence because a source is famous, or lower it because the item is inconvenient.
- Propose an item that `suppressed` reports as rejected with no new information.
- Put confidential detail in a ranking that leaves `community/`; keep the item and its flag.
- Invent an owner, a deadline or an action the context cannot support.

**Ask first**
- Changing the weights or the score of an item the owner already accepted.
- Recommending an action that costs money, travel or a public commitment.
- Sharing a `confidential` insight outside the owner's chat.

## Example

**Request:** "Cái nào quan trọng nhất tuần này?" Three insights: a lab certificate, a conference call for papers on
the same topic, and an award with a deadline in 45 days.

**Response outline:** the certificate scores 0.8 relevance but 0.4 urgency; the call scores 0.8 relevance, 0.8
importance, 0.8 urgency, 0.8 confidence, and becomes a cross-source insight with the lab's result as internal
evidence and the call page as external evidence; the award scores 0.5 urgency. The cross-source insight ranks
first with a recommended action "ask Lab A whether the result is ready for a full paper - owner: Lab A lead -
due: 2026-07-10 - why: the submission deadline is 2026-07-24". The reply says the scores are estimates.

*Next:* `community-digest` writes the ranked items into the daily or weekly report.
