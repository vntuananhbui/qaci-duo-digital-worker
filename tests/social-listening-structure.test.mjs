import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

// REVIEW_CHECKLIST S-01 and P-01, in the shared skill layout Content Creator uses: every skill has a
// `## Guardrails` section holding a `**Never:**` list and a `**Ask first:**` list.
const dir = "workers/social-listening/skills";

// Lines inside a code fence become "(code)" so a heading in a template is not read as a section.
const outsideFences = (body) => {
  let fenced = false;
  return body.split("\n").map((line) => {
    if (/^\s*(```|~~~)/.test(line)) { fenced = !fenced; return "(code)"; }
    return fenced ? "(code)" : line;
  });
};

// The text of one labelled list, from its label to the next label (or the end of the section).
const list = (section, label, next) => {
  const start = section.indexOf(label);
  if (start === -1) return "";
  const end = next === undefined ? -1 : section.indexOf(next, start);
  return section.slice(start + label.length, end === -1 ? undefined : end).replace(/^\s*[-:]\s*/gm, "").trim();
};

for (const name of readdirSync(dir)) {
  test(`${name} has Guardrails with Never and Ask first`, () => {
    const body = readFileSync(join(dir, name, "SKILL.md"), "utf8").replace(/^---\n[\s\S]*?\n---\n/, "");
    const lines = outsideFences(body);
    const starts = lines.flatMap((line, i) => (line.trim() === "## Guardrails" ? [i] : []));
    assert.equal(starts.length, 1, `${name}: one "## Guardrails" heading outside code blocks`);
    const end = lines.findIndex((line, i) => i > starts[0] && /^#{1,2} /.test(line));
    const section = lines.slice(starts[0] + 1, end === -1 ? undefined : end).join("\n");
    assert.ok(list(section, "**Never:**", "**Ask first:**").length >= 20, `${name}: "## Guardrails" lists what the skill must never do`);
    assert.ok(list(section, "**Ask first:**").length >= 20, `${name}: "## Guardrails" lists what needs the owner's approval`);
  });
}
