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
    assert.equal(JSON.parse(readFileSync(join(d, "state.json"), "utf8")).watch.enabled, false, "no heartbeat set up: the topic is not marked as watched");
    const left = files(d);
    for (const f of ["work/plan.json", "work/claims.jsonl", "work/question.txt", "work/prior_art.md", "work/mode.txt", "work/ideas.json", "work/evidence.jsonl",
      "CHANGELOG.md", "QA.md", "REPORT.md", "deep-20261208-x/REPORT.md", "deep-20261208-x/work/plan.json"]) assert.ok(left.includes(f), `${f} was pruned`);
    for (const f of ["work/junk.tmp", "work/fulltext/a.txt", "scratch.txt", "deep-20261208-x/work/fulltext/a.txt"]) assert.ok(!left.includes(f), `${f} was kept`);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("rs.py run starts fast.py detached and waits; wait picks it up again; close refuses while it runs; edit.py goes the same way", { timeout: 60_000 }, () => {
  const root = mkdtempSync(join(tmpdir(), "surveyor-run-"));
  try {
    const scripts = join(root, "research", "scripts"), d = join(root, "research", "demo-topic");
    mkdirSync(scripts, { recursive: true }); mkdirSync(join(d, "work"), { recursive: true });
    writeFileSync(join(scripts, "rs.py"), script("rs"));
    writeFileSync(join(scripts, "fast.py"), `import sys, time
print("[   1.0s $0.01] plan", flush=True); print("ESTIMATE scope=broad", flush=True); time.sleep(3)
if "crash" in sys.argv[2]: raise TypeError("'list' object is not callable")
open(sys.argv[1] + "/work/reply.md", "w").write("Câu trả lời.\\nBáo cáo đầy đủ ở tệp đính kèm.\\n")
print("BUILD_OK x\\nREPORT_CHECK OK\\nFAST_DONE 3s cost=$0.01 window=" + (sys.argv[3] if len(sys.argv) > 3 else "-"), flush=True)
`);
    writeFileSync(join(scripts, "edit.py"), `print("EDIT_ANSWER\\nCâu trả lời.\\nEDIT_DONE 1s kind=answer")\n`);
    const rs = (args, env = {}) => spawnSync("python3", ["research/scripts/rs.py", ...args], { cwd: root, encoding: "utf8", timeout: 30_000, env: { ...process.env, ...env } }).stdout;
    const first = rs(["run", d, "câu hỏi", "2025-01-01"], { SURVEYOR_WAIT: "1" });
    assert.match(first, /^JOB_RUNNING last step: \[   1\.0s \$0\.01\] plan/m, first);
    assert.match(first, /^PROGRESS Đã lập kế hoạch, đang tìm nguồn\.$/m, "a plain progress line for the owner");
    assert.match(rs(["close", "demo-topic", "--thread", "t"]), /^BUSY demo-topic: a survey job is still running/m);
    const second = rs(["run", d, "câu hỏi", "2025-01-01"]);
    assert.match(second, /^JOB_ALREADY_RUNNING/m, "a second run never starts while one is going");
    assert.match(second, /^FAST_DONE 3s cost=\$0\.01 window=2025-01-01$/m);
    assert.match(second, /^JOB_EXIT 0$/m);
    assert.match(second, /^OWNER_REPLY \(send exactly these lines[^\n]*\nCâu trả lời\.\nBáo cáo đầy đủ ở tệp đính kèm\.\nOWNER_REPLY_END$/m, "the reply the bot sends verbatim");
    assert.match(rs(["wait", d]), /^JOB_EXIT 0$/m, "wait after the end prints the result again");
    const crash = rs(["run", d, "crash"]);
    assert.match(crash, /TypeError: 'list' object is not callable/);
    assert.match(crash, /^JOB_EXIT 1$/m);
    assert.match(rs(["edit", d, "giải thích hướng 2"]), /EDIT_ANSWER\nCâu trả lời\.\nEDIT_DONE 1s kind=answer\nJOB_EXIT 0/);
    assert.match(readFileSync(join(d, "work", "job.log"), "utf8"), /#### run .*\n\[   1\.0s/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a run stopped by the owner leaves a lock that the next open takes over instead of answering BUSY", { timeout: 30_000 }, () => {
  const root = mkdtempSync(join(tmpdir(), "surveyor-stale-"));
  try {
    mkdirSync(join(root, "research", "scripts"), { recursive: true });
    writeFileSync(join(root, "research", "scripts", "rs.py"), script("rs"));
    const rs = (...args) => spawnSync("python3", ["research/scripts/rs.py", ...args], { cwd: root, encoding: "utf8" }).stdout;
    assert.match(rs("open", "demo-topic", "--thread", "t1", "--question", "q"), /TOPIC_DIR/);
    const w = join(root, "research", "demo-topic", "work");
    writeFileSync(join(w, "job.pid"), "999999");  // the job was killed: no exit code, no live process
    const out = rs("open", "demo-topic", "--thread", "t2", "--question", "q");
    assert.match(out, /^STALE_LOCK demo-topic/m);
    assert.match(out, /TOPIC_DIR/);
    rmSync(join(w, "job.pid"));
    assert.match(rs("open", "demo-topic", "--thread", "t3", "--question", "q"), /^BUSY demo-topic/m, "a live lock with no job still answers BUSY");
  } finally { rmSync(root, { recursive: true, force: true }); }
});
