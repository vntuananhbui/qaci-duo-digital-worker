import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

// Surveyor ships its scripts twice: as code blocks in the skills (the source the bot can reinstall from) and as
// starter files in worker.yaml (copied into each member's files folder on first use). Keep the two identical.
// Two block conventions, both found in any skill's SKILL.md:
//   ```python\n# surveyor-script <name> v<N>\n...\n```           a script this project wrote itself; NAMES maps
//                                                                 <name> to its path under research/scripts/.
//   ```<lang> path=<relpath>\n...\n```                           any other starter file (not python, or vendored
//                                                                 from elsewhere, such as figdoc.txt or arc/*);
//                                                                 <relpath> is its path under research/scripts/.
const dir = "workers/literature-surveyor";
const NAMES = { rs: "rs.py", search: "search.py", fetch: "fetch.py", fig: "fig.py", build: "build_html.py", check: "check_report.py", fast: "fast.py", audit: "audit.py", edit: "edit.py", svlib: "svlib.py", quick: "quick.py" };

test("Surveyor starter scripts match the script blocks in its skills", () => {
  const fromSkills = {};
  for (const skill of readdirSync(join(dir, "skills"))) {
    let text;
    try { text = readFileSync(join(dir, "skills", skill, "SKILL.md"), "utf8"); } catch { continue; }
    for (const m of text.matchAll(/`{3}python\n(# surveyor-script (\w+) v\d+[\s\S]*?)\n`{3}/g)) {
      if (NAMES[m[2]]) fromSkills[`research/scripts/${NAMES[m[2]]}`] = `${m[1]}\n`;
    }
    for (const m of text.matchAll(/`{3}\w+ path=([\w./-]+)\n([\s\S]*?)\n`{3}/g)) {
      fromSkills[`research/scripts/${m[1]}`] = `${m[2]}\n`;
    }
  }
  const worker = parse(readFileSync(join(dir, "worker.yaml"), "utf8"));
  const seeded = Object.fromEntries((worker.files ?? []).map((f) => [f.path, f.content]));
  assert.deepEqual(Object.keys(seeded).sort(), Object.keys(fromSkills).sort());
  for (const [path, content] of Object.entries(fromSkills)) assert.equal(seeded[path], content, `${path} differs from its skill block: regenerate worker.yaml files`);
});
