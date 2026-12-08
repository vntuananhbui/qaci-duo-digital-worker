import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";

// `rs.py close` prunes a delivered topic, but must keep what a follow-up reads back: edit.py (plan, claims, question),
// a deep dive (its own folder), check_report.py (prior_art.md, mode.txt) and the edit/quick-answer logs.
const dir = "workers/literature-surveyor";

function script(name) {
  for (const skill of readdirSync(join(dir, "skills"))) {
    let text;
    try { text = readFileSync(join(dir, "skills", skill, "SKILL.md"), "utf8"); } catch { continue; }
    const m = text.match(new RegExp("`{3}python\\n(# surveyor-script " + name + " v\\d+[\\s\\S]*?)\\n`{3}"));
    if (m) return `${m[1]}\n`;
  }
  throw new Error(`no ${name} script block`);
}

function files(root) {
  const out = [];
  const walk = (d) => { for (const e of readdirSync(d, { withFileTypes: true })) e.isDirectory() ? walk(join(d, e.name)) : out.push(relative(root, join(d, e.name))); };
  walk(root);
  return out.sort();
}

test("rs.py close keeps the files edit.py, a deep dive and the report check read back, and prunes the rest", { timeout: 60_000 }, () => {
  const root = mkdtempSync(join(tmpdir(), "surveyor-close-"));
  try {
    mkdirSync(join(root, "research", "scripts"), { recursive: true });
    writeFileSync(join(root, "research", "scripts", "rs.py"), script("rs"));
    const rs = (...args) => spawnSync("python3", ["research/scripts/rs.py", ...args], { cwd: root, encoding: "utf8", timeout: 30_000 });
    assert.match(rs("open", "demo-topic", "--thread", "t1", "--question", "q").stdout, /TOPIC_DIR/);
    const d = join(root, "research", "demo-topic");
    const put = (p, t = "{}") => { mkdirSync(join(d, p, ".."), { recursive: true }); writeFileSync(join(d, p), t); };
    for (const f of ["plan.json", "claims.jsonl", "question.txt", "prior_art.md", "mode.txt", "ideas.json", "evidence.jsonl", "junk.tmp", "fulltext/a.txt"]) put(`work/${f}`);
    for (const f of ["REPORT.md", "CHANGELOG.md", "QA.md", "scratch.txt", "deep-20261208-x/REPORT.md", "deep-20261208-x/work/plan.json", "deep-20261208-x/work/fulltext/a.txt"]) put(f, "x");
    const run = rs("close", "demo-topic", "--thread", "t1");
    assert.match(run.stdout, /CLOSED demo-topic/, run.stderr);
    const left = files(d);
    for (const f of ["work/plan.json", "work/claims.jsonl", "work/question.txt", "work/prior_art.md", "work/mode.txt", "work/ideas.json", "work/evidence.jsonl",
      "CHANGELOG.md", "QA.md", "REPORT.md", "deep-20261208-x/REPORT.md", "deep-20261208-x/work/plan.json"]) assert.ok(left.includes(f), `${f} was pruned`);
    for (const f of ["work/junk.tmp", "work/fulltext/a.txt", "scratch.txt", "deep-20261208-x/work/fulltext/a.txt"]) assert.ok(!left.includes(f), `${f} was kept`);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
