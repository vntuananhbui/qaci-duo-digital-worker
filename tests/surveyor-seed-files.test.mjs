import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

// Surveyor's scripts live once, as code blocks in its skills; the bot installs them into research/scripts/ with the
// install command in research-surveyor-v2. worker.yaml does not seed copies: two copies pushed the package past
// QACI Duo's 1 MB limit, and seeded files are never overwritten, so they only helped the very first thread.
const dir = "workers/literature-surveyor";
const NAMES = { rs: "rs.py", search: "search.py", fetch: "fetch.py", fig: "fig.py", build: "build_html.py", check: "check_report.py", fast: "fast.py", audit: "audit.py", edit: "edit.py", svlib: "svlib.py", quick: "quick.py" };

test("every Surveyor script ships exactly once, in a skill, and worker.yaml seeds no copy", () => {
  const found = {};
  for (const skill of readdirSync(join(dir, "skills"))) {
    let text;
    try { text = readFileSync(join(dir, "skills", skill, "SKILL.md"), "utf8"); } catch { continue; }
    for (const m of text.matchAll(/`{3}python\n# surveyor-script (\w+) v\d+/g)) if (NAMES[m[1]]) (found[m[1]] ??= []).push(skill);
  }
  for (const name of Object.keys(NAMES)) assert.equal(found[name]?.length, 1, `${name}: ${found[name]?.length ?? 0} copies in the skills`);
  const worker = parse(readFileSync(join(dir, "worker.yaml"), "utf8"));
  assert.ok(!(worker.files ?? []).some((f) => f.path.startsWith("research/scripts/")), "worker.yaml must not seed research/scripts/");
});
