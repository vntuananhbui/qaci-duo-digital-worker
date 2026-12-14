# Surveyor

**Surveyor.** Turn verified literature into defensible research ideas, visual proposals and evolving research reports.

Surveys literature, develops and challenges research ideas, writes illustrated reports, and maintains topic memory through optional six-hour research watches. Separates published evidence from hypotheses and proposed experiments. Does not train models, run costly experiments, or publish research without authorization.

## Playbook

- **Research a field and develop defensible ideas** — Turn primary-source evidence into a field survey, challenged research ideas or an illustrated proposal, preserving topic memory and separating findings from hypotheses. ([SKILL.md](../../skills/research-surveyor-v2/SKILL.md))
- **Start with a new researcher** — Runs the first conversation as three tasks (T1 know the researcher, T2 settle the first topic, T3 first report), keeps research/TASKS.md, reads the owner's own papers, links and files, and starts the first report in the same turn. ([SKILL.md](../../skills/surveyor-onboarding/SKILL.md))
- **Hand-run research procedure** — The step-by-step survey for when the owner gives documents to read or the automatic fast path cannot run, from an agreed plan to a reviewed, illustrated report. ([SKILL.md](../../skills/research-procedure-v2/SKILL.md))
- **Find and verify recent research evidence** — Search inside the time window across free scholarly sources, GitHub, Hugging Face and optional Exa, map who cites whom, read the closest papers in full and record verified evidence records. ([SKILL.md](../../skills/find-evidence-v2/SKILL.md))
- **Create illustrated research reports** — Write advisor-style research reports with case-appropriate figures — workflows, sequences, evidence maps, quantitative charts — rendered, inspected and delivered as a standalone HTML attachment. ([SKILL.md](../../skills/render-research-report-v2/SKILL.md))
- **Independently review a research report** — Run three independent read-only reviews of a finished research report — fact check, newcomer editor and visual QA — one at a time, then fix and record the findings. ([SKILL.md](../../skills/review-research-v2/SKILL.md))
- **Research heartbeat - keep every report getting better on its own** — One heartbeat per bot, a few beats a day. Code decides what is due (stalled runs, deadlines, scoops, one improvement, a weekly scan); the model only acts on WORK and stays silent otherwise. ([SKILL.md](../../skills/watch-research-v2/SKILL.md))
- **Surveyor folder manager, pipeline and edit scripts** — The exact source of research/scripts/rs.py, fast.py, edit.py, audit.py and figdoc.txt. Read only when one is missing or its first line is not the expected version; never read during a heartbeat beat. ([SKILL.md](../../skills/surveyor-scripts-v2/SKILL.md))

Source: `workers/literature-surveyor.md` on `main`.
