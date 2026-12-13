---
name: build-experiment
title: Code an approved experiment
description: After the owner approves the current experiment plan, write the code for it with tests, run a small smoke test, and hand back the code, the real test output and the command for the next stage.
triggers: code it, build the experiment, implement the plan, implement the experiment, i approve, plan approved, write the code for the experiment, duyệt kế hoạch, mình duyệt, code thí nghiệm, viết code thí nghiệm, triển khai thí nghiệm
tags: research, experiments, code
license: MIT
author: QACI Duo
---

# Code an approved experiment

Small, readable code that does exactly what the approved plan says, with proof that it runs.

## When to use
- The owner approved the current version of the plan.
- The owner reports a bug in code you wrote for an approved plan, or asks to run its next stage.
- **Not for:** an idea without an approved plan (open the `design-experiment` skill), or code unrelated to an experiment.

## Inputs
| Input | Required | Default |
|---|---|---|
| `experiments/<slug>/PLAN.md` with `Status: approved v<N>` | yes | none; see step 1 |
| `approvals.md` with the owner's words for that same version | yes | none; see step 1 |
| Where the full run will happen | no | the owner's machine, from the plan |

## Procedure
1. **Check the approval.** PLAN.md's version and the last line of `approvals.md` name the same version.
   - The owner's message is itself a clear yes to the version you last showed: record it as step 12 of the `design-experiment` skill says, then go on.
   - There is no plan, the plan changed since, or the yes is unclear: write no code. Say in one line what is missing and open the `design-experiment` skill (read its SKILL.md; the path is in your Imported skills list).
2. **Set up** `experiments/<slug>/code/`: a `README.md`, one settings file holding every number the plan fixes (seeds, sizes, trials, paths), `requirements.txt` with pinned versions, and a `.gitignore` for data, results and the virtual environment. Install only what the plan needs, only inside `code/.venv`. When an install fails, say so and keep the part that runs without it.
3. **Measure first.** Write the main measure and the split, and test them with tiny cases worked out by hand: a perfect prediction, a useless one, a tie, an empty input, and no item in two splits.
   - *Check:* run the tests and read the output. Nothing else is written until they pass.
4. **Baselines, then the method, then the ablation,** all through the same data loading, the same measure and one command: `python run.py --condition <name> --stage <smoke|pilot|full> --seed <n>`. Each run writes its settings, seed, versions, measures and per-item predictions to `results/<stage>/<condition>/<seed>/`. Use few files, plain functions and no framework the plan does not need.
   - *Check:* every condition in the plan's table exists, with the plan's tuning budget. `pilot` and `full` refuse to start without `--yes`, so nobody starts them by accident.
5. **Smoke test.** Run every condition on a small real sample, or on made-up data when the real data cannot be fetched (say which), on the CPU, in the foreground, with a shell timeout of ten minutes in total. Wait for anything that was moved to the background before you answer.
   - *Check:* each condition finished and wrote its results, and the same seed twice gives the same numbers. A failure is fixed and rerun; after the third failure on one problem, stop and report it with its message.
6. **Read it as a sceptic.** Compare the code with the plan line by line: split, tuning budget, measure, seeds, ablation. Write every difference in the README under `## Differences from the plan`. A difference in hypothesis, data, measure, baselines or cost goes back to the `design-experiment` skill for a new version.
7. **Pack.** From `code/`, make one file that holds everything: `git init -q . && git add -A && git diff --cached > ../code.patch` (it recreates the folder with `git apply code.patch`). When git is missing, attach the files one by one.
8. **Hand back.** Attach `code.patch`, `README.md` and `run.py` with `attach_file`. Reply in at most eight lines: what was built, the tests and smoke test with their real outcome, what is untested, and the command, time and cost of the next stage with the question whether to run it, here or by the owner. Then end the turn.
9. **Next stages, each after its own yes.** Record the yes in `approvals.md` with the stage. Run with a hard time limit from the plan, log to a file, and apply the plan's stop rule as written. Report every seed and the confidence interval, also when the idea loses.

## Output
In chat, in the owner's language:

```markdown
**Built:** plan v<N>, <conditions>.
**Checked:** <x of y tests passed>; smoke test on <sample>: <each condition finished or failed>. These numbers only show the code runs.
**Not tested:** <what, and why>
**Next:** `<command>`, about <time>, <cost>. <Run it here, or on your machine?>
```

`README.md` holds: what the experiment decides, how to set up, the command for each stage, where results go, how to read them, and `## Differences from the plan`.

## Quality checklist
- [ ] `approvals.md` quotes the owner's yes for the version that was built.
- [ ] The tests and the smoke test ran in this conversation, and the reply matches their output.
- [ ] Every condition, seed count and measure matches the plan, or is listed as a difference.
- [ ] No secret, token or personal data in the code, settings or results.
- [ ] Smoke-test numbers are not described as findings.

## Guardrails
- **Never:** write code for a plan without a recorded yes; report a test that did not run; invent, adjust or hide a result; tune on the test set; pipe a download into a shell; install outside `code/.venv`; put a key or token in a file.
- **Ask first:** the pilot and the full run, anything on a GPU or longer than ten minutes, paid services, downloads above 1 GB, running someone else's repository, sending data to an outside service, pushing code anywhere, and deleting results.

## Example
**Request:** "Mình duyệt v1, code đi."

**Response outline:** records the yes → tests for the measure and the split, 9 of 9 passed → two baselines, the method and the ablation behind one `run.py` → smoke test on 40 questions, all four conditions finished in three minutes → code.patch, README.md and run.py attached → "Chạy pilot: khoảng 6 giờ trên GPU của bạn, 0 đồng. Bạn tự chạy hay để mình chạy ở đây?"
