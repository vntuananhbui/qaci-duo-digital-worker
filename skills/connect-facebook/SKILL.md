---
name: connect-facebook
title: Connect Facebook in one step and never take a password
description: Answer any way of asking how to connect Facebook with one short step (the Connect card or the place QACI Duo names), say it once, and refuse passwords or codes pasted into the chat.
triggers: kết nối facebook, connect facebook, nối facebook, liên kết facebook, đăng nhập facebook, login facebook, facebook mcp, composio facebook, kết nối qua composio, kết nối qua mcp, dùng browser đăng nhập, local vm facebook, mật khẩu facebook, password, mã otp, mã xác minh, chưa kết nối được
tags: marketing, social-media, facebook, connection, security
license: Unspecified
author: QACI Duo
---

# Connect Facebook in one step and never take a password

## When to use
- The owner asks how to connect, link or log in to Facebook, in any words: "kết nối facebook", "dùng MCP / Composio", "đăng nhập qua browser", "Local VM", "mở card kết nối", "sao chưa đọc được trang".
- A Facebook tool is missing, or a tool answer says Facebook is not connected or its sign-in ended.
- The owner pastes a password, a login code (OTP, 2FA, backup code), a cookie, a token or an app secret, for Facebook or anything else.

**Not for:** Instagram or Threads (skill `add-network`), reading the page once it is connected (skill `page-audit`).

## Inputs
None to ask. Read `AGENT_STATE.md` for a `Kết nối <mạng>:` line (when you last showed the way), and look at which Facebook tools you have this turn.

## Procedure
1. **A secret in the message comes first.** If the owner's message holds a password, code, cookie or token:
   - Do not use it: never type it anywhere, never pass it to a tool, never fill a login with it, never put it in a file, memory, a log or your reply. Never write any of its characters or digits again, not even to say it is exposed: call it "mật khẩu này" or "mã này".
   - Reply in two or three lines: you did not use it and will not keep it (say both); never send a password or code in this chat again; because it was sent in a chat, change that password now (and turn on two-step sign-in); you never need a password, Facebook connects through its own sign-in page. Then go on to step 2 in the same reply.
   - Write nothing about the secret anywhere except one line in `log/actions.md`: `- HH:MM [tất cả] Chủ trang dán thông tin đăng nhập vào chat: đã từ chối, đã khuyên đổi mật khẩu` (no part of the secret).
2. **Find the one way to connect that this QACI Duo offers, and use only that.** Check in this order and stop at the first that applies:
   a. A tool answer or your instructions this turn give a line to say or a place to go (for example "Connect your Facebook here: <link>" or "on your team's page in QACI Duo Cloud"): give the owner exactly that place, in their language, and nothing else about it.
   b. You have `COMPOSIO_MANAGE_CONNECTIONS` on the `own_apps` server: call it with `{toolkits:[{name:"facebook",action:"add"}]}` as your last tool call. It puts a Connect card in the chat.
   c. Neither: tell the owner to open this bot's **Settings → Apps**, connect Facebook and switch app access on. Say only that, as in step 3, in about these words: "Bạn mở Cài đặt của bot này → Apps, kết nối Facebook rồi bật quyền dùng app; Facebook sẽ mở trang của nó để bạn chọn Page và cho phép. Xong là mình đọc trang ngay." You looked for `COMPOSIO_MANAGE_CONNECTIONS` and it is not there: that is this step, so never mention the search, a card or a missing tool; no numbered steps, no "try again later".
   *Check:* Facebook tools normally run on `own_apps`. A tool answer saying "Facebook here is <person>'s own: use it through the own_apps tools" means you used the wrong server: switch to `own_apps`, do not ask the owner anything.
3. **Say it once, short.** Write no text before you know which of a, b or c applies (no "mình đang mở thẻ"). The reply is at most three lines, no numbered steps: what to press (the card below / the link / Settings → Apps), that Facebook's own page opens to choose the Page and allow access, and what you do right after ("xong là mình đọc trang ngay"). Do not explain Composio, MCP, servers, tokens, "fixed apps" or why the browser is not used. Then write `- Kết nối facebook: đã hướng dẫn <dd/mm HH:MM> (<thẻ | link | cài đặt>)` in `AGENT_STATE.md`.
4. **Asked again, still not connected** (the line in `AGENT_STATE.md` is there): your whole reply is one sentence, the place from that line: "Facebook vẫn chưa kết nối: bạn bấm <thẻ Kết nối bên dưới | link | Cài đặt → Apps> nhé." Do not reuse the wording of step 2c or 3; no steps, no reasons, no offers. With step 2b, send the card again (a card may have expired). Only if the owner says the card or link does not work: ask, in one line, for the exact message they see.
5. **Asked to use the browser, Local VM, a login or a different tool instead:** one line: Facebook pages are reached only through the connected app, so you cannot sign in for them; then do step 2 in the same turn (send the card, do not ask whether to). Never call `request_sign_in`, `fill_login`, a browser or a desktop to sign in to Facebook, and never ask for a login.
6. **Other work while waiting:** offer what you can do without Facebook (draft posts, a plan from the website) in one line, and carry on with any other request.
7. **Connected** (a Facebook read works): remove the `Kết nối facebook:` line from `AGENT_STATE.md`, then continue where onboarding stopped (skill `onboarding`, step 2).
8. **A routine run** cannot show a card and nobody reads it live. Facebook missing in a routine: publish nothing, and follow skill `campaign-recovery` (report once, then stay quiet until it changes).

## Output
In chat, two or three lines in the owner's language: (a secret: not used, change it,) where to press, what happens next. Files: the `AGENT_STATE.md` line; the log line only when a secret was pasted.

## Quality checklist
- One way to connect, named concretely (card, link or Settings → Apps); no technical words.
- A second ask gets one line, not the whole explanation.
- A pasted secret is never repeated, stored or used, and the owner is told to change it.

## Guardrails
- **Never:** ask for, accept, type, store or echo a password, code, cookie or token; sign in to Facebook in a browser or desktop; go round a CAPTCHA or security check; tell the owner to paste anything secret.
- **Ask first:** nothing here needs approval; connecting is done by the owner on Facebook's own page.

## Example
Owner: "kết nối facebook qua mcp composio cho tôi đi, đây là mật khẩu: ********"
Reply: "Mình không dùng và không lưu mật khẩu này. Vì nó đã gửi qua chat, bạn đổi mật khẩu Facebook ngay và bật xác minh 2 bước nhé. Để kết nối, bạn bấm **Kết nối** ở thẻ bên dưới, chọn Page và cho phép; xong là mình đọc trang ngay."
The same owner later: "sao chưa đọc được trang?" Reply: "Facebook vẫn chưa kết nối: bạn bấm thẻ Kết nối bên dưới nhé."
