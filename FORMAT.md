# File format

## Repository layout

```
workers/
  <id>/
    worker.yaml                the Digital Worker's configuration (below)
    BRIEF.md                   instructions every agent of the worker receives (below)
    souls/<key>.md             an agent's own standing system prompt (below)
    locales/vi.yaml            optional Vietnamese text for the marketplace (below)
    skills/
      <name>/                  a skill only this worker carries
        SKILL.md
        benchmark.yml          its benchmark cases (CONTRIBUTING.md "Benchmark a skill")
        runs/local.json        what a QACI Duo answered on them
        runs/dev.json
skills/
  <name>/                      a skill two or more workers carry, or none yet; same files as above
assets/
  mascots/<name>/              a shared mascot set any worker can name (below)
    avatar.webp                required (or avatar.png): square, 256-512 px, at most 64 KB
    cover.webp                 optional (or .png/.jpg): 4:1, at most 200 KB
    idle.webp, working.webp, thinking.webp, success.webp, waiting.webp
                               optional state images: square, 256-512 px, at most 400 KB each, one loop at most 4 s
    mascot.yaml                name, color, author (not published)
```

- A skill lives in the folder of the **only** worker that carries it. When a second worker needs it, move the folder
  to `skills/<name>/` (CI refuses a worker that carries another worker's own skill).
- Skill names are unique across `workers/*/skills/` and `skills/`, because QACI Duo installs a skill by name.
- A worker refers to a skill by name only (`playbooks:` / `skills:`); where the folder sits does not change the
  generated library, which stays flat (`packages/<id>.json`, `skills/<name>/SKILL.md`).

## Skill — `workers/<id>/skills/<name>/SKILL.md` or `skills/<name>/SKILL.md`

A standard [SKILL.md](https://agentskills.io) with a few extra fields. QACI Duo's Skills library reads each
frontmatter field from **one line**, so do not use YAML lists or multi-line values: separate list items with commas,
and put a value that contains `": "` in double quotes.

| Field | Required | Meaning |
|---|---|---|
| `name` | yes | Equal to the folder name; lowercase letters, digits and single hyphens, at most 64 characters |
| `title` | yes | Display name in QACI Duo, at most 100 characters |
| `description` | yes | One sentence: what the worker achieves and hands back. At most 300 characters |
| `triggers` | yes | 1–30 comma-separated phrases a user would say when they need this playbook. QACI Duo injects a `playbooks:` entry only when the message contains a trigger as a whole phrase (case and punctuation ignored), at most 3 per message |
| `tags` | no | Up to 8 lowercase comma-separated words |
| `license` | yes | For example `MIT` |
| `author` | yes | Person or team that wrote it |
| `compatibility` | no | Environment notes |

The body is the procedure, at most 24,000 characters, with these sections:

| Section | Purpose |
|---|---|
| `# <Title>` and a short intro | The outcome and who it is for |
| `## When to use` | Situations that call for it, and a **Not for:** line pointing to other playbooks |
| `## Inputs` | A table of what to ask before starting, required or not, and defaults |
| `## Procedure` | Numbered steps, each concrete, with a *Check:* line where it matters |
| `## Output` | The exact shape of the result, usually as a Markdown template |
| `## Quality checklist` | Checkboxes the worker runs before handing back |
| `## Guardrails` | **Never** and **Ask first** lists |
| `## Example` | One realistic request and an outline of the response |

CI refuses unknown fields, long base64-like strings, `curl … | sh`, invisible Unicode characters, and anything that
looks like a secret.

## Digital Worker — `workers/<id>/`

A worker is three kinds of file. What reaches the bots is exactly what is in them:

| File | What it is | Where it goes in QACI Duo |
|---|---|---|
| `worker.yaml` | Configuration: the fields below. Never `soul` or `teamBrief` (CI refuses them here) | The package |
| `BRIEF.md` | Instructions **every agent of the worker** follows, under 24,000 bytes. Required sections: `## Mission`, `## Working rules` (including which skill to use when) and `## Completion rule`; anything above them (for example the approval points) is part of the brief too | The package's `team.brief`, which QACI Duo saves as the department's context and adds to the system prompt of every bot in it. A library update replaces it unless the owner edited it (QACI Duo with department-brief updates) |
| `souls/<key>.md` | One agent's own standing system prompt, under 24,000 bytes. `souls/<id>.md` is the worker's own agent; `souls/<agent key>.md` an extra agent's. Optional | That agent's `soul` |

If the bot must follow a rule, write it in `BRIEF.md` (all agents), a soul (one agent) or the skill it concerns. Nothing
else in the folder reaches a bot: `worker.yaml` fields such as `description` and `outcomes` describe the worker to
people.

#### `worker.yaml`

| Field | Required | Meaning |
|---|---|---|
| `id` | yes | Equal to the folder name `workers/<id>/` |
| `release` | yes | Semantic version such as `1.0.0`; bump it whenever the worker or one of its playbooks or skills changes. Published in `catalog.json`; QACI Duo offers an installed copy the update when this is higher |
| `name`, `title` | yes | Worker name and role |
| `tagline` | yes | One sentence, at most 160 characters; shown on the Templates card |
| `description` | yes | What the worker does and never does, at most 2,000 characters; becomes the bot's description |
| `category`, `license`, `author.name` | yes | |
| `color` | yes | `green`, `blue`, `red`, `orange`, `purple`, `cyan`, `pink`, `yellow`, `teal` or `coral` |
| `outcomes` | yes | 1–12 results the user gets |
| `playbooks` | one of `playbooks`/`skills` | 1–30 skill names (the worker's own `workers/<id>/skills/<name>/` or a shared `skills/<name>/`), carried as lightweight trigger+instructions |
| `skills` | one of `playbooks`/`skills` | 1–30 skill names (own or shared, as above), each embedded whole as a real, importable skill — see below |
| `capabilities` | no | What the worker needs from the AI that runs it, any of `shell`, `files`, `subagents`, `network`, `python3` (no repeats). Published as `requirements.capabilities`; QACI Duo's capability gate stops a turn, with a notice offering a suitable AI, when the bot's AI lacks one. List only what the worker cannot do without (a skill with a single-context fallback for sub-agents does not need `subagents`) |
| `apps` | no | Composio apps the worker can use: `slug` (the exact Composio toolkit slug, lowercase, such as `exa` or `deepwiki_mcp` — see [AGENTS.md](AGENTS.md#declaring-apps-and-mcp-connections) for how to check it), `label`, `reason`, `optional`. Declared only, never with credentials. **Add an app only after its slug, every tool name the playbook uses, and one real call have been verified** ([AGENTS.md](AGENTS.md#required-verify-before-you-add-an-app-or-a-connection)) |
| `owners` | only on `test` | 1–20 email addresses of the people trying the worker. Only on the `test` branch: `library-test` publishes the workers that have it, and QACI Duo shows each one only to these people. `npm test` refuses it on `dev` and `main`; `scripts/promote.mjs` removes it ([CONTRIBUTING.md](CONTRIBUTING.md#3-try-it-in-qaci-duo)) |
| `tags`, `featured`, `setupMinutes` | no | `featured: true` lists the worker first |
| `connections` | no | Up to 20 declared MCP slots, available to be handed to a specific agent (see below): `key`, `label`, `reason`, `mcp: {transport: http\|sse, url, valueNames}`. A slot never carries a secret value — only the address and the names of the header values an installer supplies |
| `examples` | no | Up to 12 suggested questions, shown on the worker's page: `title` (≤120 chars), `input` (a realistic request, ≤4,000 chars), `output` (an outline of the response, ≤8,000 chars) |
| `greeting` | no | This worker's own agent's first message — on install, and in every brand-new thread after it — in its own words, at most 2,000 characters, no per-language variants. Falls back to QACI Duo's built-in default greeting when omitted |
| `greetingForm` | no | A form card QACI Duo shows right under the greeting so the owner fills in boxes instead of typing: a show_widget tree with a Card root holding one Form (onSubmitAction {type}), its fields (Input, Textarea, Select...) and a submit Button. No password fields; under 8,000 bytes. Pressing submit sends the values to the bot as the owner's first message. QACI Duo versions without form support ignore it, so the greeting must still work alone. Per agent: `agents[].greetingForm`. |

A worker needs at least one `playbooks` or `skills` entry (or both); a playbook folder may be used as either, or both,
across different workers.

### Playbook vs. skill: the same `SKILL.md` file, two ways to carry it

A `playbooks:` entry becomes a lightweight trigger + instructions pair in the generated package
(`package.playbooks[]`) — enough for most capabilities. A `skills:` entry embeds the **whole SKILL.md file**
verbatim into the generated package (`package.skills.entries[]`), matching QACI Duo's own Skills library format
exactly; use this when the capability needs to also stand on its own as an importable skill, or when porting a
real skill file rather than writing a new lightweight playbook. A worker may use only `playbooks`, only `skills`,
or both.

### Optional: more than one agent, a shared room, paused routines

A worker is always its own agent (`id`/`name`/`title`/`description`/`color` above, and `souls/<id>.md`). These fields let it
carry a whole small team instead of a single bot. **All of them are optional and purely additive** — a worker file
with none of them behaves exactly as it did before this extension.

| Field | Required | Meaning |
|---|---|---|
| `agents` | no | Up to 49 extra teammates (50 agents total): `key`, `name`, `title`, `description`, `color`, an optional soul in `souls/<key>.md` (standing system prompt, under 24,000 bytes), an optional `playbooks` subset of this worker's own `playbooks` (defaults to all of them), an optional `skills` subset of this worker's own `skills` (defaults to all of them), and an optional `connections` subset of this worker's own `connections` (defaults to **none** — unlike playbooks/skills, a connection is never handed to an agent unless that agent explicitly lists it), an optional `model` (a model id such as `claude-sonnet-5-5`, used when the installer's engine offers it, otherwise the installer's default; needs QACI Duo with package model support), and an optional `greeting` (that agent's own first-thread message, at most 2,000 characters; falls back to QACI Duo's default greeting when omitted, not to the worker's own top-level `greeting`) |
| `chiefOfStaff` | no | The lead agent's key — this worker's own `id`, or one of `agents[].key`. Defaults to this worker's `id`; becomes the generated package's `team.leader` |
| `rooms` | no | Up to 30 shared chat rooms between agents: `key`, `name`, `bulletin`, `members` (agent keys), `defaultResponder` (`{kind: agent, agent: <key>}`, `{kind: everyone}` or `{kind: mentions}`) |
| `routines` | no | Up to 50 scheduled automations: `key`, `name`, `agent`, `prompt`, `runOn` (`duo`: where the bot already runs — on a research Team Cloud, the team server; written as the app's `maus` in `packages/<id>.json`. `cloud`: a separate cloud computer, only where the server has cloud computers configured. Use `duo` unless you know cloud computers exist), `durationMinutes` (5-240), `schedule` (`{type: daily, time: "HH:MM", weekdays: [0-6]}`, `{type: cron, expression: "0 8 * * 1-5", timeZone: Asia/Ho_Chi_Minh}` — five fields, minute hour day-of-month month weekday, no seconds or `@` macros, and a named IANA time zone — or `{type: once, at: <epoch ms>}`), and `enabledAfterInstall`: a routine installs paused (`false`) unless the installer is its own (a member installing this worker for themselves, nobody else assigned), in which case `true` installs it already switched on, bound to that member — the app, not this repository, applies that condition; a team or admin install always installs paused regardless of this field |

`standingOutboundRequests` (optional, at most 20) is a list of `{tool, reason?}` the owner is taken to have
pre-approved to send without a card each time — `tool` a connector tool slug exactly like `FACEBOOK_CREATE_POST`
(never a generic dispatcher such as `COMPOSIO_MULTI_EXECUTE_TOOL`, which arbitrary code can call with any
underlying action, so no standing approval could cover what it actually does), `reason` an optional sentence
(≤240) shown to the owner. Mirrors the real app's `shared/package-format.ts` (`standingOutboundRequestSchema`) and
`shared/outbound-standing.ts` (`standingCoversSlug`). The app grants it **only** when a member installs the worker
for themselves (`assignTo: "me"`, no admin assignment); an admin or team install ignores this field entirely.

`files` (optional) is a list of `{path, content}` starter files (up to 20, each at most 256 KB, 1 MB in all; relative paths of plain names, at most 8 folders deep, no `..`, no leading `/`, no backslash, no name starting with a dot, never under `from-threads/`, no duplicates). They become the lead agent's `seed.files` in the generated package. QACI Duo copies them into each member's `workerFilesFolder` on Team Personal the first time that member opens a thread; it never overwrites a file already there, and a file the member deletes stays deleted.

`memory` (optional) is a list of `{path, content}` starter notes for the lead agent's memory (up to 20, each at most 256 KB, 1 MB in all; `path` is `MEMORY.md` or `memory/<topic>.md`, no duplicates). They become the lead agent's `seed.memory` in the generated package, which QACI Duo loads on every kind of install (unlike `files`). QACI Duo loads `MEMORY.md` into every turn (200 lines / 24 KB), so keep it to short durable facts, not rules or procedures.

### Optional: look and translations

```yaml
color: pink                     # still required; the fallback for everything below
appearance:
  mascot: duo-blue              # a set in assets/mascots/; the lead agent gets its avatar on install
  accent: "#ec4899"             # card and button colour
  cover: ["#ec4899", "#7c3aed"] # card cover gradient
cardOutcome: One line the marketplace card shows   # else the first of `outcomes`
```

A worker never carries its own images: add a set to `assets/mascots/` and name it. CI checks each image by its
bytes (WebP, PNG, JPEG), its size and that it is square, and that every set has an avatar.

`worker.yaml` is written in English. `locales/vi.yaml` holds the Vietnamese text people read in the marketplace,
with the same shape: `name`, `title`, `tagline`, `description`, `cardOutcome`, `outcomes` (same count and order),
`tags`, `greeting`, `examples` (same count and order), `agents.<key>.{name,title,description,greeting}`,
`routines.<key>.name`, `apps.<slug>.reason`. A missing field falls back to English. Souls, skills and routine prompts
are not translated; the language a bot replies in is still set by its soul.

Examples are what a person reads before hiring the worker: write each one as a real moment (a named business, the
exact message, what comes back with its numbers), and only describe what the soul and skills really do.

An example may also carry `reply` (the worker's first line back, at most 240 characters) and `deliverables` (1-6 of
`report`, `dashboard`, `chart`, `insight`, `plan`, `post`, `image`, `video`, `topic-map`, `ideas`, `reading-list`,
`verdict`, `comparison`, `alert`). QACI Duo plays such an example on the store's "watch it work" stage: the question
is typed, the reply appears, and a card for each deliverable is drawn in. List only what the answer really hands
over. `locales/vi.yaml` may translate `reply`; `deliverables` is set once, in `worker.yaml`.

See [`templates/worker/`](templates/worker/) for a commented example and
[`schema/worker.schema.json`](schema/worker.schema.json) for the declarative shape.

## Declarative schema

[`schema/worker.schema.json`](schema/worker.schema.json), [`schema/playbook.schema.json`](schema/playbook.schema.json)
and [`schema/package.schema.json`](schema/package.schema.json) describe the shapes above as JSON Schema, for editors
and other tooling. They document the hand-written validators in `scripts/lib.mjs`; that file remains the source of
truth and the only gate CI actually enforces, so treat a difference between the two as a bug in the schema.

## The `library` branch (generated)

After each merge the workflow builds, for every worker, a QACI Duo package v2 file (`packages/<id>.md`, YAML
frontmatter `format: qaci-duo.package` / `version: 2`) whose agents are the worker's own agent plus any `agents` it
declares, carrying the worker's playbooks and skills, with any `connections`, `rooms` and `routines` it declares,
under a `team: {name, leader, brief}` object. It also writes the `catalog.json` (`format: qaci-duo.catalog`) that
QACI Duo reads (each entry names its `package`, `packages/<id>.json`, and its `release`), each worker's team manifest (`teams/<id>/team.mausteam.json`, `format: qaci-duo.team`), and a copy
of every skill's `SKILL.md` at `skills/<name>/SKILL.md` (wherever it sits in this repository) for individual import.

It also writes `packages/<id>.json` — the **same content**, wrapped as the real QACI Duo app actually reads it
today: `{format: "openmaus.package", version: 2, package: {...}}`. This is the file to use for the app's
Templates-style JSON import (and is what `docs/playbooks/*.json` in `qaci-duo` itself are); confirmed by
importing one into a real, unmodified QACI Duo server. `packages/<id>.md`, by contrast, is this repository's own
catalog/team-library shape — the real app's Markdown import path does not currently read it.

A worker with `appearance` or `locales/vi.yaml` adds to its `catalog.json` entry `outcome`, `appearance` (`color`,
`accent`, `cover`), `assets` (paths of its mascot set's avatar, cover and state images, copied once each to
`assets/mascots/<name>/`) and `i18n.vi` (`name`, `summary` from the tagline, `outcome`). Its JSON package gets
`locales.vi` (description as `summary`, no `cardOutcome`) and the lead agent's `appearance.avatar`.
