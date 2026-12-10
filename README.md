# QACI Duo Digital Workers

The library of **Digital Workers** and **playbooks** that QACI Duo installs from, maintained by pull request.

- A **Digital Worker** is one bot in QACI Duo (or a small team of bots), with a role, a standing system prompt
  (`soul`), working rules and a set of capabilities.
- A **playbook** is one capability: a concrete procedure written as a standard `SKILL.md`. The same file can be
  carried by a worker as a trigger-injected *playbook*, as an embedded *skill*, or both — see
  [FORMAT.md](FORMAT.md#playbook-vs-skill-the-same-skillmd-file-two-ways-to-carry-it).

```
workers/<id>/ (worker.yaml, BRIEF.md, souls/, skills/) ─┐
skills/<name>/  (shared skills) ─────────────────────────┴─► PR into dev ─► CI (validate + benchmark) + code-owner review
   ─► dev (`library-dev`, QACI Duo dev) ─► benchmark on dev ─► PR dev → main ─► main (`library`, production)

Optional, before dev: PR into test with `owners` ─► `library-test` (QACI Duo Templates → Test, only you)
   ─► Actions → Promote to dev (removes `owners`, opens the PR into dev)
```

## Available today

| Digital Worker | What it does | Agents | Carries | Apps |
|---|---|---|---|---|
| **Surveyor** (`workers/literature-surveyor/`) | Surveys recent literature, develops and challenges research ideas, checks novelty and writes proposals as illustrated advisor-style reports, with durable topic memory and optional six-hour watches | `literature-surveyor` | playbook `research-surveyor-v2` + 5 skills | Public sources; Exa optional |
| **Social Media Marketer** (`workers/social-media-marketer/`) | Plans a month of posts, writes a daily post from fresh news, drafts replies and a weekly report; a human approves anything that goes public | `marketer` | 7 job playbooks + 15 skills | Facebook, Instagram (comments and insights only), LinkedIn, Exa, Google Analytics, Google Sheets; Threads optional |
| **Video Maker** (`workers/video-maker/`) | The whole video team: offers angles, researches with sources, writes and self-checks a script (to film or render), then renders a short narrated video with animated visual scenes; approves the script before it ever renders | `producer` | playbooks `plan-video`, `generate-video` + 2 skills | Exa optional (video tools provisioned per member, like `qaci-data`) |
| **Social Listening** (`workers/social-listening/`) | An AI employee for an institute or company: reads the group exports the owner drops in `inbox/` and listens to the field with Exa, labels sentiment and themes with quotes, keeps an HTML dashboard and an event and award calendar with verified deadlines, writes daily, weekly and monthly digests and sourced research, shares what other DWs can use in `insights/`, and reports at 17:00; it never sends, registers or contacts anyone | `listener` | 12 job skills + `employee-workspace` | Exa optional |
| **Content Creator** (`workers/content-creator/`) | An AI employee that turns ideas, papers and insights into content packages in the brand's voice: source notes, story angles, posts, blogs, images and Vietnamese video scripts, every claim checked against an opened source, reviewed per version by the owner, and only approved versions delivered (to the owner or to the Social Media Marketer through the team folder); a 17:00 report with production and cost, a weekly report on Monday | `creator` | 17 skills + `employee-workspace`, `generate-video`, `qaci-kb-search` | Exa optional (website, extra sources, claim checks) |

The Surveyor is standalone: it does not hand work to another bot, and the owner decides what to do with
its report next. The current release of each worker is its `release` field, also
published in the library's `catalog.json` so QACI Duo can offer an in-place update.

## Use them in QACI Duo

- **Install a whole worker:** open the Templates screen (**QACI Digital Worker**), pick the worker and add it. QACI
  Duo shows a preview first; connected apps stay off until you turn them on in the bot's **Settings → Apps**.
- **Install from a file:** use `packages/<id>.json` on the `library` branch. It is the shape the app imports;
  `packages/<id>.md` is this repository's own catalog format.
- **Add one playbook to a worker you already have:** open its `SKILL.md` on the
  [`library` branch](https://github.com/vntuananhbui/qaci-duo-digital-worker/tree/library/skills) (choose
  **Raw**), copy it, and paste it into **Settings → Skills → Import a skill** (Settings shows *Skills* in **Advanced
  mode**). An imported skill arrives switched off: read it, switch it on, then **Assign** it to the worker.
- **Try a worker before it is merged, visible only to you:** put it on the `test` branch with your email in
  `owners` and add it from **Templates → Test**; see [CONTRIBUTING.md](CONTRIBUTING.md#try-a-worker-on-the-test-branch).

## Contribute

Every Digital Worker follows [STANDARD.md](STANDARD.md): positioning, package, the standard employee workspace,
shift and Heartbeat, behaviour, a landing page from `templates/worker/landing.html`, and the release checklist.


Add a skill, improve one, or propose a new worker: start with [CONTRIBUTING.md](CONTRIBUTING.md); the file format
is in [FORMAT.md](FORMAT.md). Coding agents working in this repository should read [AGENTS.md](AGENTS.md). Have an
idea but no time to write it? Open an **Idea** issue.

Three branches hold the sources and three are generated from them by the `Publish library` workflow (never edit those
by hand):

| Source branch | Generated branch | Read by |
|---|---|---|
| `dev`: every pull request targets it | `library-dev` | the dev QACI Duo |
| `main`: a code owner promotes `dev` into it | `library` | production QACI Duo |
| `test`: workers being tried, each with `owners` | `library-test` | QACI Duo's **Test** tab, each worker shown only to its owners |

A change reaches users only after review, a merge to `dev`, a benchmark on dev, and promotion to `main`.

## Browse

`npm run site:dev` runs a small Next.js site that lists the Digital Workers and playbooks in this repository and
lets you read or copy any of them. CI does not run it: CI runs only `npm test` and `npm run build`.
