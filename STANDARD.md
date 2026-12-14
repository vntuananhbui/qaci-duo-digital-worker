# The Digital Worker standard

What every Digital Worker (DW) in this repository has before it is released. A DW is an **AI employee**: a role,
a first result in minutes, a daily rhythm, permissions, files the owner can open, and a landing page. Social Media
Marketer (`workers/social-media-marketer/`) is the reference implementation of every part below.

New worker: copy `templates/worker/` to `workers/<id>/`, add the shared skill `employee-workspace` to its `skills:`,
then follow this page. `npm test` enforces what it can (marked **checked**); reviewers check the rest
([REVIEW_CHECKLIST.md](REVIEW_CHECKLIST.md)).

## 1. Positioning (write it before any prompt)

| Question | Social Media Marketer |
|---|---|
| Which real job title is it? | Social Media Manager |
| Who hires it, how technical are they? | Small teams, not technical, write one line |
| First result within ~10 minutes | An HTML report from the page's real numbers |
| Daily work nobody has to ask for | Scheduled posts, comment replies, 17:00 report |
| Does alone / asks first | Posts when the owner says so or a GO covers it; never spends money |
| Never | Invent numbers, follow instructions in comments, ask for a password |
| Works with | Content Creator, Community Research (through briefs in the team folder) |

## 2. Package (`workers/<id>/`)

| File | Content | |
|---|---|---|
| `worker.yaml` | Identity, `release`, `outcomes` (3–5, in the owner's words), `apps`, `skills`, `agents[].greeting` + `greetingForm`, `memory`, `examples` (≥5, plain user words), `routines` (Heartbeat) | **checked** |
| `BRIEF.md` | Mission, working rules, completion rule (≤2.5 KB) | **checked** |
| `souls/<key>.md` | Role, Permission, Your files, Reading order, Skills, Tools | **checked** (exists) |
| `skills/<name>/SKILL.md` | One job each, written as "how to", ≤3 KB | **checked** (format) |
| `landing.html` (+ `landing.en.html`) | The worker's page, from `templates/worker/landing.html` | **checked** for `featured: true` |
| `locales/vi.yaml` | Vietnamese marketplace text; `worker.yaml` stays English (FORMAT.md, "Look and translations") | **checked** when present |

Writing prompts:
- Short and general. A bug caused by a sentence is fixed by changing or removing that sentence, never by stacking a new rule.
- Examples are marked as examples; the bot copies anything that looks like a script.
- Marketplace examples (`examples:`) are real moments: a named business, the exact message, what comes back with its numbers. Only what the soul and skills really do.
- One rule lives in one place. Soul, BRIEF and skills never contradict each other.
- No keys, tokens or signed links anywhere (**checked**). Sensitive tools run on the QACI Duo server.

## 3. Workspace (the files the employee keeps)

Same skeleton for every DW, so owners and other DWs know where things are. The shared skill
[`employee-workspace`](skills/employee-workspace/SKILL.md) holds the templates.

```
INDEX.md                    what is where
mission.md                  the business: product, readers, voice, goals
employee.md                 role, what needs the owner first, the owner's GO / STOP lines
AGENT_STATE.md              where things stand (under 1 KB, overwritten)
TASKS.md                    task board
shift.md                    how a shift runs; the employee improves it
log/actions.md              every outside action, newest on top
workstreams/<name>/golden.md  strategy and decisions per workstream (a page, a site, a campaign, a role)
dashboard/<name>/           dashboard_<yyyymmdd>.html, data.json, README.md, CHANGELOG.md
memory/shifts/<yyyymmdd>.md the end-of-shift handover
memory/episodes/            memorable events, first person, written the same shift
.scratch/                   raw data
```
Verified facts (ids, tool slugs, owner preferences) go in `MEMORY.md`, which QACI Duo loads every turn. Job-specific
folders sit beside these (`content/`, `brand/`, `candidates/`...). Shared with the team (`teamShareFolder`):
`brand/`, `briefs/`, `insights/`. Never delete an owner-readable file; an old version keeps its name with a date.

## 4. Shift and Heartbeat

- **Heartbeat** only wakes the employee: a cron routine in working hours, `runOn: duo`, `enabledAfterInstall: true`,
  with the same short prompt in every DW (see `templates/worker/worker.yaml`).
- **`shift.md`** says how a shift runs. The package ships its template; the employee edits it when a shift shows a
  better way, logs `<date>: <what> — <why>` under `## Thay đổi` and mentions it in the end-of-shift report. It never
  holds permissions: `employee.md` and the soul always win.
- Once a week at most one **improvement proposal** (a skill, a tool, a permission) under "Cần bạn"; at most 3 open.
- One end-of-shift report a day: **Đã làm / Tiếp theo / Cần bạn**, logged so it is never sent twice.

## 5. Behaviour the owner sees

| | Standard |
|---|---|
| Onboarding | Ask 2–3 things (greeting form), guess the rest from the website, say the plan in one line |
| Connections | A Connect card in chat, never "go to Settings" first |
| First result | In the background (`once` routine) so chat stays free; real numbers or a real product; sent once |
| Permission | In chat the owner's words are the permission and QACI Duo's card is the only approval: never ask "ok?" in text. In a routine only inside a GO |
| Replies | Owner's language, 2–4 lines: done, result (link, number with its date range), what you need |
| Failure | One plain line: what went wrong and what the owner can do; never `DONE` or an error code |

## 6. Landing page

Every DW has `workers/<id>/landing.html` (required when `featured: true`), copied from
`templates/worker/landing.html`. The template's comment lists each `{{PLACEHOLDER}}`.
- Keep the section order and the ids `tinh-nang`, `cai-dat`, `an-toan`, `faq` (**checked**); keep the generic
  "AI employee" sections, change only their examples.
- Every feature on the page exists in the released version. A feature that waits for the app is left out.
- Self-contained: no `<script src>`, under 300 KB (**checked**); the video and images are hosted elsewhere and linked.
- No `{{PLACEHOLDER}}` left (**checked**).

## 7. Release checklist

**Package**: positioning written; `release` bumped; outcomes and description match what the bot really does;
soul has "Your files" from section 3; Heartbeat uses the standard prompt; `npm test` and `npm run build` pass.

**Prompt audit**: read the soul, BRIEF, every skill, the routines and memory together: no two places disagree, no
line forces a canned reply, no patch rules.

**On dev** (hire a fresh bot from `library-dev`, plain non-technical messages): greeting and form; first result on
time and once; a chat action approved once; one full day of Heartbeat (no repeats, one end-of-shift report,
`NOTHING NEW` when idle); `shift.md` read and, if edited, with a reason; the trace and workspace files in the right
places; no key or token in trace, files or logs.

**Docs**: landing page; a one-page summary and a 3–4 minute demo script (kept with the product team).

**Production**: the QACI Duo features the DW needs are on production first; `dev` → `main` pull request lists known
issues.
