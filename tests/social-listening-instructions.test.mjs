import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

const dir = "workers/social-listening";
const read = (...parts) => readFileSync(join(dir, ...parts), "utf8");

test("Social Listening instructions carry the 1.1.0 rules", () => {
  const worker = parse(read("worker.yaml"));
  assert.equal(worker.release, "1.1.0");
  const heartbeat = worker.routines.find((routine) => routine.key === "heartbeat");
  for (const phrase of ["shift-summary", "Đã làm", "Tiếp theo", "Cần bạn"]) {
    assert.ok(heartbeat.prompt.includes(phrase), `the heartbeat prompt must say ${phrase}`);
  }

  const shift = read("skills/listening-shift/SKILL.md");
  const template = shift.match(/## Template `shift\.md`\n```\n([\s\S]*?)\n```/);
  assert.ok(template, "listening-shift holds the shift.md template");
  const endOfShift = template[1].split(/^## /m).find((part) => part.startsWith("Cuối ca"));
  assert.ok(endOfShift, "the template has a ## Cuối ca section");
  assert.ok(endOfShift.includes("shift-summary"), "## Cuối ca must run shift-summary");

  const external = read("skills/listen-external/SKILL.md");
  for (const phrase of ["maxAgeHours: 0", "statuses", "deadline_quote"]) {
    assert.ok(external.includes(phrase), `listen-external must say ${phrase}`);
  }

  assert.ok(read("BRIEF.md").includes("researcher visibility"));
});

test("Social Listening names no stale helper version", () => {
  const paths = (path) => readdirSync(join(dir, path), { withFileTypes: true })
    .flatMap((entry) => (entry.isDirectory() ? paths(join(path, entry.name)) : [join(path, entry.name)]));
  for (const file of paths("")) {
    assert.ok(!readFileSync(join(dir, file), "utf8").includes("cr v4"), `${file} still says cr v4`);
  }
});
