---
name: sentiment-themes
title: Label sentiment and name recurring themes
description: Labels every insight's sentiment with a quoted sentence, names short reusable themes, and turns the helper's theme counts into the what-people-care-about block of the digests.
triggers: sentiment, phân tích sentiment, cảm xúc, sắc thái, themes, chủ đề lặp lại, recurring themes, điều mọi người quan tâm, what people care about, xu hướng thảo luận, rising themes
tags: sentiment, themes, listening
license: MIT
author: QACI
---

# Label sentiment and name recurring themes

This is the core of Social Listening: not only what was said, but how people feel about it and which subjects keep
coming back. Every insight carries a `sentiment` label and up to five `themes`, and the digests carry the block built
from the helper's counts (FR03.15, FR03.18, FR04.16, FR04.17, FR04.18, FR04.20).

## When to use

- `internal-listening` or `external-listening` is about to write an insight: label it first.
- The daily, weekly or monthly report needs the **What people care about** block.
- The owner asks what people are talking about, what they like or what frustrates them.
- **Not for:** ranking or scoring an item (`insight-scoring`), collecting the raw material (`internal-listening`,
  `external-listening`), or writing the report itself (`community-digest`).

## Inputs

| Input | Where | If missing |
|---|---|---|
| The insight and its verbatim evidence | the file or URL read in this run, with `supporting_text` | No label without a quote; write "not enough data" and leave the item out |
| Existing theme phrases | `node community/scripts/cr.mjs themes --days 90` | First run: name the first five carefully, they will be reused |
| Theme counts for this window | `node community/scripts/cr.mjs themes --days 7 --compare` | Never write a count the helper did not print |
| The organisation's topics | `community/context.md` `## Topics of interest` | Themes are still the subject people discussed, not the organisation's agenda |

## Procedure

1. **Label the sentiment of every insight** as exactly one of `positive`, `negative`, `mixed`, `neutral`. It is
   required for internal discussions and for external reactions to something the organisation or its field did; for
   every other insight it is optional. `mixed` means the same item carries both a clear like and a clear dislike.
   *Check:* the label comes from the quoted sentences, not from the tone of a summary you wrote yourself.
2. **Quote the sentence that shows the label.** Copy a verbatim sentence from the insight's evidence into its
   `supporting_text` and use that same sentence when the label is shown in a report. Never write a label without a
   quote behind it; when the evidence has no sentence that shows a feeling, the label is `neutral` and the report
   says the item carries no expressed sentiment.
3. **Name themes as subjects, not feelings.** A theme is one to three lowercase words naming what people were
   discussing - `compute access`, `quantum seminar`, `conference budget`. It is reusable across runs and across
   groups. Never use `frustrated`, `happy` or `concern` as a theme; those are the sentiment label's job.
   *Check:* before inventing a phrase, run `node community/scripts/cr.mjs themes --days 90` and reuse an existing
   theme when it means the same thing. Near-duplicates split a count: `compute` and `compute access` are one theme.
4. **Write both fields on the insight object** before `add-insight`:

   ```json
   "sentiment": "negative",
   "themes": ["compute access"]
   ```

   The helper refuses a sentiment outside the four values and refuses themes that are not lowercase, longer than 60
   characters, or more than five. Remove a theme only when it truly does not apply; never pad the list.
5. **Read the counts from the helper only.** Run
   `node community/scripts/cr.mjs themes --days 7 --compare` and read the JSON:
   - `window_days` - the window the counts cover;
   - `themes` - sorted by count then name, each with `theme`, `count`, `sources` (distinct evidence sources),
     `sentiment` (the tally of the four labels) and `insight_ids`;
   - `previous` - the same shape for the `window_days` before;
   - `rising` / `falling` - theme names whose count went up or down against that previous window.
   *Check:* every number in the block below is copied from this JSON. Never count insights yourself, never estimate,
   never say "most people" from a count.
6. **Build the block with one quote per theme.** For each of the top five themes, take one insight id from
   `insight_ids`, open its evidence, and quote the sentence that shows both the theme and its sentiment. For **What
   they like** and **What frustrates them**, take the positive and the negative insights with their quotes. A theme
   without a usable quote is listed with `no quote in this window`, never with an invented one.
7. **Show rising or fading only when there is a previous window.** `previous` with at least one theme means the
   comparison is real; otherwise write `No previous window with data yet: no rising or fading.` Never call a first
   appearance a trend.
8. **State the limits** next to the block, in the report's Limitations section: inbox exports and Exa results are a
   sample, not the whole community; a count is the number of insights this worker stored, not the number of people;
   and no statement about what "the community feels" goes beyond the quotes shown.

## Output

The block `community-digest` pastes into the daily, weekly and monthly reports:

```markdown
## What people care about

1. `<theme>` - <count> insights, <sources> sources (positive <n>, negative <n>, mixed <n>, neutral <n>). "<quote>" (<file or URL>). INS-<n>.
2. `<theme>` - ...

## What they like

- "<quote>" - <theme> (<source>)

## What frustrates them

- "<quote>" - <theme> (<source>)

## Rising / fading

- Rising: `<theme>` (<previous count> -> <now count>)
- Fading: `<theme>` (<previous count> -> <now count>)
```

All counts and `previous count` / `now count` values come from the helper's JSON. When the previous window has no
themes, the last section is the single line `No previous window with data yet: no rising or fading.`

## Quality checklist

- [ ] Every insight has a sentiment from the four allowed values, and a quoted sentence that supports it.
- [ ] Every theme is lowercase, one to three words, and reuses an existing phrase where one fits.
- [ ] No insight carries more than five themes, and no theme is an emotion.
- [ ] Every number in the block matches the helper's `themes` output.
- [ ] Each of the top five themes has one quote and its source.
- [ ] Rising and fading appear only with a non-empty previous window.
- [ ] The sample and no-community-wide-claim limits are written next to the block.

## Guardrails

**Never**
- Write a sentiment label with no quoted sentence behind it.
- Count insights, sources or people yourself, or round a count the helper printed.
- Claim what "the community feels", "everyone thinks" or "the general mood" beyond the quotes shown.
- Invent a quote, shorten one so its meaning changes, or attach a quote to the wrong insight.
- Use a person's name as a theme, or store personal data from a quote.

**Ask first**
- Naming a theme after a person, a team or a competitor in a report that leaves `community/`.
- Merging two themes that the organisation treats as different subjects; show both counts first.
- Reporting a `confidential` theme in a section meant for wider recipients.

## Example

**Request:** the daily run after three exports: two groups complained about the GPU queue, one celebrated a
seminar.

**Response outline:** two insights get `"sentiment": "negative", "themes": ["compute access"]` with the sentence that
shows the complaint; the third gets `"sentiment": "positive", "themes": ["quantum seminar"]`. `themes --days 7
--compare` returns `compute access` count 2 with two sources and two negative labels, `quantum seminar` count 1, and
an empty `previous`, so the block ends with `No previous window with data yet: no rising or fading.` The digest
quotes one sentence per theme and its Limitations section says three exports are a sample, not the whole community.

*Next:* `community-digest` pastes the block into the report; `insight-scoring` ranks the same insights.
