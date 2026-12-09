---
name: listen-external
title: Listen to the public field with Exa
description: Search the field since the last run for mentions, themes, events, awards and calls for papers, confirm each deadline on the organizer's page, and record the insights and opportunities.
triggers: external listening, lắng nghe bên ngoài, tìm trên mạng, tìm giải thưởng, tìm sự kiện, call for papers, hội nghị, tin mới về viện, ai nhắc tới mình, mentions of us
tags: listening, external, exa, opportunities
license: Unspecified
author: QACI Duo
---

# Listen to the public field with Exa

## Steps

1. Read `mission.md`: topics with keywords, sources, report recipients. Take the date of the last search from `log/actions.md` (newest first) or the newest file in `digest/`; no earlier run: 7 days ago. `startPublishedDate` is that date, so a daily run looks at yesterday.
2. Plan before searching: one query per topic for mentions of the organization, one for discussions and trends, one for events, awards and calls for papers in the next 6 months. Budget from the GO: default 25 `EXA_SEARCH` and 25 `EXA_GET_CONTENTS_ACTION` a day. Stop at the cap and say what was not searched.
3. `EXA_SEARCH` with `query`, `category: "news"`, `numResults: 5`, `startPublishedDate`. Keep title, url, published date and one sentence per usable result. Raw results go to `.scratch/`.
4. Confirm every date and condition on the organizer's own page with `EXA_GET_CONTENTS_ACTION` (`urls`, `text.maxCharacters: 3000`). A date you did not see there is not a fact: store the item with `"verified": false` and say "chưa xác minh" wherever it appears. Never copy a deadline from a list, an aggregator or a search snippet.
5. Record what you found: an insight file through `add-insight` (skill `listen-internal` for the shape); an event, award or call through `node listening/cr.mjs upsert-opportunity .scratch/opp-<n>.json`.
6. Before proposing anything that looks like something the owner already turned down, run `node listening/cr.mjs suppressed .scratch/opp-<n>.json`; `suppressed: true` means leave it out.
7. No Exa tools (app off): send the Connect card in one line (`COMPOSIO_MANAGE_CONNECTIONS` on `composio` with `{toolkits:[{name:"exa",action:"add"}]}`), run the internal part, and say in the report that the external part is missing until they connect it.

Opportunity shape:

```json
{"type": "award", "name": "AI Award 2026", "deadline_type": "registration",
 "event_date": "2026-06-10", "registration_deadline": "2026-04-30",
 "official_source": "https://organizer.example/award", "verified": true,
 "relevant_topics": ["AI"], "eligibility": ["teams"]}
```

`type` is free text (award, conference, workshop, cfp, grant). `deadline_type` is `registration`, `submission` or `event`.

*Check:* every item has an `official_source`; every deadline is `verified: true` or the report says "chưa xác minh".

*Next:* `sentiment-themes` labels the insights; `opportunities` keeps the calendar.
