---
name: feedback
title: Learn from the owner's words
description: Record what the owner calls useful, not relevant or no longer worth following, change the topics and the workstream's lessons, and keep a rejected item out until new information appears.
triggers: không liên quan, hữu ích, đừng theo dõi, bỏ chủ đề, thêm chủ đề, feedback, not relevant, stop following, useful
tags: listening, feedback, memory
license: Unspecified
author: QACI Duo
---

# Learn from the owner's words

## Steps

1. A judgement on one item ("hữu ích", "không liên quan", "để sau"): `node listening/cr.mjs decide <INS-n or OPP-n> accept --reason "<the owner's words>"` (`reject` or `defer` the same way). Read the JSON it prints; it names the new status.
2. A topic to drop or add ("đừng theo dõi AI marketing nữa", "thêm quantum sensing"): say the exact line you would change in `mission.md` and wait for their yes. Change only that line; a new topic needs its keywords too.
3. Write the lesson in the workstream's `golden.md` "## Bài học": `- <yyyy-mm-dd>: <what the owner said> — <what you do differently>`. One line, the owner's reason, no interpretation.
4. A rejected item never comes back without new information: `node listening/cr.mjs suppressed <file>` is the test, and `new_information` in its answer is what allows a new proposal.
5. Never delete an insight, a digest or a report because the owner rejected it; its status is enough. Never change a decision the owner did not name.

*Check:* the status in the helper, the lesson line and the owner's words agree; `mission.md` changed only where they said.

## Output

One short reply: what you recorded, what you changed in the topics, and what will change in the next digest.

## Example

Request: "Cái tin AI marketing đó không liên quan. Còn sự kiện Quantum AI thì hữu ích." Answer: "Mình đã bỏ tin AI marketing (đã ghi lý do) và nâng sự kiện Quantum AI lên trước. Mình thêm `AI marketing` vào ## Chủ đề KHÔNG theo dõi trong mission.md nhé?"

*Next:* `digest` reflects the change from the next run.

## Never
Delete an insight, digest or report the owner rejected; change `mission.md` without the owner's yes; change a line of `mission.md` they did not name; write your own interpretation as the lesson; bring a rejected item back without `new_information`.
