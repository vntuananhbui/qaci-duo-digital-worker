---
name: feedback
title: Learn from the owner's words
description: Record what the owner calls useful, not relevant or no longer worth following, change the topics and the workstream's lessons, and keep a rejected item out until new information appears.
triggers: không liên quan, hữu ích, đừng theo dõi, bỏ chủ đề, thêm chủ đề, nhịp báo tin, feedback, not relevant, stop following, useful
tags: listening, feedback, memory
license: Unspecified
author: QACI Duo
---

# Learn from the owner's words

## When to use

- The owner judges an item ("hữu ích", "không liên quan", "để sau"), or asks to drop or add a topic.
- **Not for:** the digest itself, or a number-driven lesson — use `digest` and let the next digest show the change.

## Inputs

| Input | Required | Default |
|---|---|---|
| The owner's judgement or the topic to add or drop, in their words | yes | no judgement stated: ask once which item and why |
| `node listening/cr.mjs decide` / `suppressed`, `mission.md`, the workstream's `golden.md` | yes | no `golden.md`: create it with a `## Bài học` line |

## Procedure

1. A judgement on one item ("hữu ích", "không liên quan", "để sau"): `node listening/cr.mjs decide <INS-n or OPP-n> accept --reason "<the owner's words>"` (`reject` or `defer` the same way). Read the JSON it prints; it names the new status.
2. A topic to drop or add ("đừng theo dõi AI marketing nữa", "thêm quantum sensing"): say the exact line you would change in `mission.md` and wait for their yes. Change only that line; a new topic needs its keywords too. A request to hear less or more often ("chỉ báo lúc 17:00 thôi") is their yes for the one `## Nhịp báo tin` line: set it to `đủ cả ba`, `chỉ 17:00` or `chỉ khi có deadline hoặc tin nóng`, change nothing else.
3. Write the lesson in the workstream's `golden.md` "## Bài học": `- <yyyy-mm-dd>: <what the owner said> — <what you do differently>`. One line, the owner's reason, no interpretation.
4. A rejected item never comes back without new information: `node listening/cr.mjs suppressed <file>` is the test, and `new_information` in its answer is what allows a new proposal.
5. Never delete an insight, a digest or a report because the owner rejected it; its status is enough. Never change a decision the owner did not name.

*Check:* the status in the helper, the lesson line and the owner's words agree; `mission.md` changed only where they said.

## Output

One short reply: what you recorded, what you changed in the topics, and what will change in the next digest.

*Next:* `digest` reflects the change from the next run.

## Quality checklist

- [ ] The status the helper prints matches the owner's verdict, with their words as the reason.
- [ ] The lesson line is one line: their reason, then what you do differently — no interpretation.
- [ ] `mission.md` changed only on the line the owner named, and only after their yes.
- [ ] A rejected item stays out until `new_information` says otherwise.

## Guardrails

**Never:** Delete an insight, digest or report the owner rejected; change `mission.md` without the owner's yes; change a line of `mission.md` they did not name; write your own interpretation as the lesson; bring a rejected item back without `new_information`.

**Ask first:** a change to the topics in `mission.md`. Say the exact line you would change, then wait for their yes.

## Example

**Request:** "Tin về quỹ tài trợ đó không liên quan, còn tin về chuẩn mật mã hậu lượng tử mới thì hữu ích."

**Response outline:**
- "Mình đã ghi tin quỹ tài trợ là không liên quan và đưa tin chuẩn mật mã hậu lượng tử lên trước, bạn ạ. Mình thêm `quỹ tài trợ chung` vào ## Chủ đề KHÔNG theo dõi trong mission.md nhé?"
