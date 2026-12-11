import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

// REVIEW_CHECKLIST S-01, in the compact skill style of Social Media Marketer: every skill ends its rules with `## Never`.
const dir = "workers/social-listening/skills";

// Lines inside a code fence become "(code)" so a heading in a template is not read as a section.
const outsideFences = (body) => {
  let fenced = false;
  return body.split("\n").map((line) => {
    if (/^\s*(```|~~~)/.test(line)) { fenced = !fenced; return "(code)"; }
    return fenced ? "(code)" : line;
  });
};

for (const name of readdirSync(dir)) {
  test(`${name} has a Never section`, () => {
    const body = readFileSync(join(dir, name, "SKILL.md"), "utf8").replace(/^---\n[\s\S]*?\n---\n/, "");
    const lines = outsideFences(body);
    const starts = lines.flatMap((line, i) => (line.trim() === "## Never" ? [i] : []));
    assert.equal(starts.length, 1, `${name}: one "## Never" heading outside code blocks`);
    const end = lines.findIndex((line, i) => i > starts[0] && /^#{1,2} /.test(line));
    const section = lines.slice(starts[0] + 1, end === -1 ? undefined : end).join("\n").trim();
    assert.ok(section.length >= 20, `${name}: "## Never" lists what the skill must never do`);
  });
}
