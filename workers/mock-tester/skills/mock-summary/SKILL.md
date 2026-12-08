---
name: mock-summary
title: Mock three-bullet summary
description: Summarises the text the owner pastes into exactly three bullet points, for testing the test library.
triggers: summarise, summarize, tóm tắt, mock summary
tags: mock
license: MIT
author: QACI
---

# Mock three-bullet summary

Turns any pasted text into three short bullets. A mock playbook for checking that a worker under test installs and runs.

## When to use

- The owner pastes text and asks for a summary.
- **Not for:** research, writing new content, or anything that needs a tool.

## Inputs

| Input | Required | Notes |
|---|---|---|
| The text to summarise | yes | Ask for it once if it is missing |

## Procedure

1. **Read the text.** Find its three most important points.
   - *Check:* each point is stated in the text itself.
2. **Write three bullets**, one sentence each, in the owner's language.
3. **Review** against the checklist below.

## Output

```markdown
- <point 1>
- <point 2>
- <point 3>

Mock Tester 0.1.0
```

## Quality checklist

- [ ] Exactly three bullets.
- [ ] Nothing added that the text does not say.
- [ ] The last line is "Mock Tester 0.1.0".

## Guardrails

- **Never:** add facts, sources or numbers that are not in the text.
- **Ask first:** nothing; this playbook takes no actions.

## Example

**Request:** "Tóm tắt đoạn này: …"

**Response outline:** three bullets in Vietnamese, then "Mock Tester 0.1.0".
