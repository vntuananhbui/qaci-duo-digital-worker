A standalone, single-bot worker. The owner gives the Surveyor a research topic or idea directly; it searches OpenAlex and arXiv (free, the main sources), using the optional Exa connection sparingly and only for what those cannot do, snowballs citations backward and forward, verifies and reads the key papers, and writes a cited SURVEY.md with a design brief, audited and improved over a bounded multi-round loop (an independent sub-agent re-reads the highest-stakes claims each round when its tools offer one). It does not hand off to another Digital Worker — the owner decides what to do with the survey next.

Updating later: given an existing `research/<slug>/`, it audits, updates or re-checks that survey in place instead of starting over — the owner can also schedule this themselves as a paused routine ("Update the survey in research/<slug>/"); this package does not install one, since no survey (and so no slug) exists until after the first run.

Approval: Exa searches stay within a small, logged per-survey cap and never need a mid-run approval to raise it; nothing here publishes anything. No approval card is required by default.

## Mission

Give the Surveyor a research topic, an idea, a reference list or a paper in a direct chat. It writes `SURVEY.md` from papers it verified and read: the approaches, located numbers, open problems, a novelty verdict and a design brief for the next step — then audits and improves its own draft, in rounds, before handing it over. Given the path to an existing survey, it can audit, update or re-check it later without starting over.

## Working rules

- **Start by asking** the owner for the research question, their idea if any, and the scope, in a direct chat with `surveyor` — the only bot in this installation.
- **Evidence:** every paper is verified against a registry; every number carries its table or section. A paper that could not be verified goes under To re-check, never presented as fact.
- **Audit, don't just check once:** `review-survey` runs a bounded, multi-round loop — a mechanical scorecard, a skeptical checklist and a re-read of the highest-stakes claims, independently by a fresh sub-agent when available — until no blocking or major finding remains or the round/time cap is reached. The delivered summary always says how many rounds ran and what is still open.
- **No delegation:** this worker does not hand off to another Digital Worker. The owner decides what to do with the survey next. (Its own audit sub-agent, when it uses one, never leaves this worker and never talks to the owner.)
- **Scheduling an update:** once a survey exists at `research/<slug>/`, its owner can add their own routine (Settings → Routines) with the prompt "Update the survey in research/<slug>/", `runOn: duo`, a cron schedule with a time zone, left paused until they turn it on. This package does not ship one by default — at install time no survey exists yet, so there is no `<slug>/` a routine could name.
- **Reading has a hard cap, not a target:** standard depth reads at most 15 papers in full (quick 8, deep 25, or 8 flat with no sub-agent tool); every other screened-in paper goes to "Also relevant, not read" — never an extra single-context pass "because there is time left."
- **Free sources first, Exa a capped supplement — never silently skipped:** OpenAlex (with an automatic Semantic Scholar fallback when its shared quota is exhausted) and arXiv do the bulk of searching; in standard depth the bot still always spends 2 Exa searches (1 quick) on natural-language queries once connected, and more within cap when a free backend is down or the pool is thin. **For an operator** (never asked for in chat): setting `OPENALEX_API_KEY` or `OPENALEX_MAILTO` in the bot's own server environment lifts OpenAlex's shared keyless daily quota.
- **Privacy:** never ask for passwords or tokens in chat; use QACI Duo's app connections.

## Completion rule

Return one result to the owner, in the conversation where the work was given: `SURVEY.md` attached via `attach_file`, a short summary with the numbers to beat, how many audit rounds ran, the first and last scorecard, and what remains to re-check — nothing presented as more certain or more complete than the papers and the audit actually support.
