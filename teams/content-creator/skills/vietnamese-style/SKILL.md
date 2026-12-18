---
name: vietnamese-style
title: Write natural Vietnamese
description: Make a Vietnamese text read as if written in Vietnamese, with terms kept, translated or explained for its readers and no hype, and hand it back with the term choices.
triggers: văn phong tự nhiên, viết tự nhiên hơn, văn dịch, thuật ngữ, khó hiểu quá, bớt học thuật, natural Vietnamese
tags: content, writing, vietnamese
license: Unspecified
author: QACI Duo
---

# Write natural Vietnamese

## When to use
- `write-content` writes Vietnamese; the owner finds a text stiff, translated or hard.
- **Not for:** the organization's own voice (`brand-voice`); English text.

## Inputs
| Input | Required | Default |
|---|---|---|
| `sources.md` or the text | yes | — |
| Readers | no | the brief, `mission.md` |
| `## Giọng văn`, `## Thuật ngữ` in `brand/brand.md` | no | the rules below |

The brand's own voice wins over steps 2 and 5, never over steps 3 and 4.

## Procedure
1. Note 3-5 points in Vietnamese as if telling a colleague; write from them, not from the source's sentences.
2. Say who does what; one form of address; one name per concept. Examples (avoid → write):
   - "một cách hiệu quả", "đóng vai trò quan trọng" → the actual effect
   - "không chỉ… mà còn", "bên cạnh đó" again and again → short sentences
   - "việc thực hiện quá trình chuẩn bị" → "chuẩn bị"; a passive with no reason → who does it
   - three slogans in a row ("… thật, … thật, … thật") → three concrete things; "sở hữu tư duy" → plain words
3. Each expert term, by what the readers need:
   - not needed: drop it; only the idea: say what it does;
   - the name too: plain words first, the term in brackets once;
   - names, models, acronyms, English field words (token, prompt): keep, explain once.
   No usual Vietnamese word: keep the original, never coin one. New terms per short post: public 1, students 3.
   *Check:* plain words keep the meaning and the conditions ("trong mô phỏng"); "AUC 0,92" is not "đúng 92%". Unsure: keep the term and ask.
4. Praise ("đột phá", "vượt trội", "hàng đầu") needs evidence beside it, else cut it; "nhất", "số một": only with proof.
5. Open on a fact or scene, not "Trong thời đại 4.0"; close on something to do, not a slogan. Write 27,4%, 1.000, 20/1/2027; titles in sentence case.
6. Read it as speech; rewrite once any sentence you would have to explain.

## Output
```
<bài đã viết>
Thuật ngữ: giữ <…> · giải thích <…>
Cần bạn: <từ chưa chắc cách nói, nếu có>
```

## Quality checklist
- [ ] Each term explained once, same name throughout; no praise without evidence.

## Guardrails
**Never:** drop a condition or change a number to make a sentence easier.
**Ask first:** changing a term fixed in `## Thuật ngữ`.

## Example
**Request:** "Đoạn này khó hiểu quá, viết cho phụ huynh đọc được."
**Response outline:** the passage in plain words, one term explained, conditions kept.
