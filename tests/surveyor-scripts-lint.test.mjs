import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Every script the Surveyor skills ship compiles, and no module-level name is bound twice in a way that hides a function or an
// import: 3.13.0's fast.py defined names() for author lists and later assigned names = [...], so the next call crashed the run.
const dir = "workers/literature-surveyor";
const CHECK = String.raw`
import ast, sys, json
out = []
for path in sys.argv[1:]:
    src = open(path, encoding="utf-8").read()
    try: tree = ast.parse(src)
    except SyntaxError as e: out.append(f"{path}: {e}"); continue
    compile(src, path, "exec")
    seen = {}
    for n in tree.body:
        if isinstance(n, (ast.Import, ast.ImportFrom)):
            for a in n.names: seen[(a.asname or a.name).split(".")[0]] = ("import", n.lineno)
            continue
        if isinstance(n, (ast.FunctionDef, ast.ClassDef)):
            if n.name in seen and seen[n.name][0] in ("def", "import"): out.append(f"{path}:{n.lineno} {n.name} redefines the {seen[n.name][0]} of line {seen[n.name][1]}")
            seen[n.name] = ("def", n.lineno); continue
        for t in ast.walk(n):
            if isinstance(t, ast.Name) and isinstance(t.ctx, ast.Store) and seen.get(t.id, ("",))[0] in ("def", "import"):
                out.append(f"{path}:{getattr(t, 'lineno', n.lineno)} assigns {t.id}, hiding the {seen[t.id][0]} of line {seen[t.id][1]}")
print(json.dumps(out))
`;

test("Surveyor scripts compile and never rebind a module-level function or import", { timeout: 60_000 }, () => {
  const tmp = mkdtempSync(join(tmpdir(), "surveyor-lint-"));
  try {
    const files = [];
    for (const skill of readdirSync(join(dir, "skills"))) {
      let text;
      try { text = readFileSync(join(dir, "skills", skill, "SKILL.md"), "utf8"); } catch { continue; }
      for (const m of text.matchAll(/`{3}python\n(# surveyor-script (\w+) v\d+[\s\S]*?)\n`{3}/g)) { const f = join(tmp, `${m[2]}.py`); writeFileSync(f, `${m[1]}\n`); files.push(f); }
      for (const m of text.matchAll(/`{3}python path=([\w./-]+)\n([\s\S]*?)\n`{3}/g)) { const f = join(tmp, m[1].replace(/\W/g, "_")); writeFileSync(f, `${m[2]}\n`); files.push(f); }
    }
    assert.ok(files.length >= 11, `found ${files.length} scripts`);
    writeFileSync(join(tmp, "check.py"), CHECK);
    const run = spawnSync("python3", [join(tmp, "check.py"), ...files], { encoding: "utf8" });
    assert.equal(run.status, 0, run.stderr);
    assert.deepEqual(JSON.parse(run.stdout), []);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});

test("rs.py doctor expects exactly the version each script block carries on its line 1", () => {
  const blocks = {};
  for (const skill of readdirSync(join(dir, "skills"))) {
    let text;
    try { text = readFileSync(join(dir, "skills", skill, "SKILL.md"), "utf8"); } catch { continue; }
    for (const m of text.matchAll(/`{3}python\n# surveyor-script (\w+) (v\d+)/g)) blocks[m[1]] = `${m[1]} ${m[2]}`;
  }
  const rs = readFileSync(join(dir, "skills", "surveyor-scripts-v2", "SKILL.md"), "utf8");
  const expected = JSON.parse(rs.match(/^EXPECTED = (\{.*\})$/m)[1]);
  const FILE = { search: "search.py", fetch: "fetch.py", fig: "fig.py", build: "build_html.py", check: "check_report.py", fast: "fast.py", edit: "edit.py", audit: "audit.py", svlib: "svlib.py", quick: "quick.py" };
  for (const [name, file] of Object.entries(FILE)) assert.equal(expected[file], blocks[name], `${file}: doctor expects ${expected[file]}, the skill ships ${blocks[name]}`);
  const main = readFileSync(join(dir, "skills", "research-surveyor-v2", "SKILL.md"), "utf8");
  for (const m of main.matchAll(/`# surveyor-script rs (v\d+)`/g)) assert.equal(`rs ${m[1]}`, blocks.rs, "research-surveyor-v2 checks rs.py's line 1 against the shipped version");
});
