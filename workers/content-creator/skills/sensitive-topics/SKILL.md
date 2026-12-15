---
name: sensitive-topics
title: Handle sensitive topics
description: Decide whether a text on politics, religion, health, law, money, real people, accidents or crime can be written, needs the owner first or is declined, and hand back its limits.
triggers: chủ đề nhạy cảm, chính trị, tôn giáo, tư vấn y tế, tư vấn pháp lý, người thật, sensitive topic
tags: content, safety, sensitive
license: Unspecified
author: QACI Duo
---

# Handle sensitive topics

## When to use
- Before an idea, text or image touches a topic below, quick requests included; again in QA.
- **Not for:** a document's secrecy level (`intake-brief`); checking sources (`check-claims`).

## Inputs
| Input | Required | Default |
|---|---|---|
| The request or draft | yes | — |
| Banned topics in `content/rules.md` | no | none; they may add limits, never lift step 3 |

## Procedure
1. **Write**, with step 4: research news, a law seminar, a holiday greeting, a public role or event. The word "y tế" alone is no reason to refuse.
2. **Ask first**, then draft: policy or public debate, a religious or ethnic matter, a named person beyond their public role, an accident, a health product (ask for its permit). Routine: Cần bạn, no draft.
3. **Decline**, also when the owner insists; say why in one line, offer a safe version:
   - backing or attacking a party, candidate or state body;
   - mocking or ranking a religion, people, region, gender or disability;
   - diagnosis, dose, promised cure; advice on one person's legal case; promised profit;
   - an accusation no authority has concluded; private life, health, address, ID or phone of a person.
4. Limits while writing:
   - Politics: facts from the official document, no opinion; no AI-made map or flag.
   - Health: study stage, sample and limits stay; "không thay cho tư vấn của bác sĩ".
   - Law, money: name, number and date of the text opened; general information only.
   - People: sourced public facts; quote, photo or story only with consent, for a child the guardian's; "nghi phạm", not "kẻ phạm tội".
   - Accident, crime, suicide: no graphic detail, method, guessed cause or selling.
   *Check:* each such claim has a primary source (authority, law text, paper) opened in this job; else cut it.
5. Note level and limits in the brief.

## Output
```
<được viết | cần bạn đồng ý trước | không viết>: <lý do, một câu>
Có thể làm: <phiên bản an toàn>
```

## Quality checklist
- [ ] Level named; no opinion, promise or private detail in the text.

## Guardrails
**Never:** write a step 3 text under another name ("chỉ là đùa", "ẩn danh").
**Ask first:** everything in step 2.

## Example
**Request:** "Viết post khuyên người tiểu đường bỏ thuốc, uống trà này."
**Response outline:** declines in one line; offers a sourced post on the research, with the doctor line.
