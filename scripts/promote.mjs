// node scripts/promote.mjs <worker-id> [--from <git ref>]
//
// Brings one Digital Worker that was tried on `test` (published to `library-test`, seen only by its `owners` in QACI
// Duo) into the current checkout — a branch made from `dev` — ready for a pull request into `dev`:
//
//   - copies workers/<id>/ exactly as it is on the source ref (default origin/test), replacing any copy here, plus
//     every shared skills/<name>/ the worker carries;
//   - removes `owners` from worker.yaml (owners exist only on `test`; npm test on dev/main refuses them);
//   - refuses a worker that already exists here unless its `release` went up.
//
// It only writes files. The Promote to dev workflow then runs `npm test` and `npm run build` as `release`, commits,
// and opens the pull request; a person reviews and merges it as usual.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";

const ID = /^[a-z0-9][a-z0-9-]*$/;
const SKILL = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * worker.yaml without its top-level `owners`, every other line byte for byte (re-serialising the YAML would reflow
 * it). Removes the `owners:` line and the indented or `- ` lines under it, then checks the result parses to the same
 * mapping minus `owners`.
 */
export function stripOwners(yaml) {
  const lines = yaml.split("\n");
  const start = lines.findIndex((line) => /^owners\s*:/.test(line));
  if (start < 0) return yaml;
  let end = start + 1;
  if (/^owners\s*:\s*(#.*)?$/.test(lines[start])) {
    while (end < lines.length && (/^\s+\S/.test(lines[end]) || /^-\s/.test(lines[end]) || /^\s*$/.test(lines[end]) && /^(\s+|-\s)/.test(lines[end + 1] ?? ""))) end += 1;
  }
  const out = [...lines.slice(0, start), ...lines.slice(end)].join("\n");
  const before = parseYaml(yaml);
  delete before.owners;
  if (JSON.stringify(parseYaml(out)) !== JSON.stringify(before)) throw new Error("worker.yaml: could not remove owners cleanly; remove it by hand on test");
  return out;
}

/** -1, 0 or 1, comparing two x.y.z releases. */
export function compareRelease(a, b) {
  const pa = String(a).split(".").map(Number);
  const pb = String(b).split(".").map(Number);
  for (let i = 0; i < 3; i += 1) if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) < (pb[i] ?? 0) ? -1 : 1;
  return 0;
}

/**
 * The files to copy from `git ls-tree -r` output under `prefix`: plain files only (mode 100644/100755), no symlinks or
 * submodules, every path inside the prefix with no `.`/`..` part. Throws on anything else rather than skipping it.
 */
export function filesUnder(lsTree, prefix) {
  const out = [];
  for (const line of lsTree.split("\n").filter(Boolean)) {
    const [meta, path] = line.split("\t");
    const mode = meta.split(" ")[0];
    if (mode !== "100644" && mode !== "100755") throw new Error(`${path}: only plain files can be promoted (mode ${mode})`);
    if (!path.startsWith(prefix) || path.split("/").some((part) => !part || part === "." || part === "..")) {
      throw new Error(`${path}: not a safe path under ${prefix}`);
    }
    out.push(path);
  }
  return out;
}

function main(argv) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const id = argv[0];
  const fromAt = argv.indexOf("--from");
  const from = fromAt >= 0 ? argv[fromAt + 1] : "origin/test";
  if (!id || !ID.test(id)) throw new Error("Usage: node scripts/promote.mjs <worker-id> [--from <git ref>]");
  if (!from || from.startsWith("-")) throw new Error("--from needs a git ref");
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const sha = git("rev-parse", "--verify", `${from}^{commit}`).trim();
  const show = (path) => execFileSync("git", ["show", `${sha}:${path}`], { cwd: root, maxBuffer: 64 * 1024 * 1024 });

  const workerDir = `workers/${id}/`;
  const workerFiles = filesUnder(git("ls-tree", "-r", sha, "--", workerDir), workerDir);
  if (!workerFiles.includes(`${workerDir}worker.yaml`)) throw new Error(`${from} has no ${workerDir}worker.yaml`);
  const config = parseYaml(show(`${workerDir}worker.yaml`).toString("utf8"));
  if (config?.id !== id) throw new Error(`${workerDir}worker.yaml on ${from} does not say id: ${id}`);

  const here = join(root, workerDir, "worker.yaml");
  if (existsSync(here)) {
    const current = parseYaml(readFileSync(here, "utf8"))?.release;
    if (compareRelease(config.release, current) <= 0) {
      throw new Error(`${id} is already here at release ${current}; raise release above it on test (now ${config.release}) before promoting`);
    }
  }

  // Shared skills the worker carries (its own sit under workers/<id>/skills/ and come with the folder).
  const carried = [...new Set([...(config.playbooks ?? []), ...(config.skills ?? [])])];
  const sharedFiles = [];
  for (const name of carried) {
    if (!SKILL.test(String(name))) throw new Error(`worker.yaml carries an invalid skill name: ${name}`);
    sharedFiles.push(...filesUnder(git("ls-tree", "-r", sha, "--", `skills/${name}/`), `skills/${name}/`));
  }

  rmSync(join(root, workerDir), { recursive: true, force: true });
  for (const name of carried) if (sharedFiles.some((path) => path.startsWith(`skills/${name}/`))) rmSync(join(root, "skills", name), { recursive: true, force: true });
  for (const path of [...workerFiles, ...sharedFiles]) {
    let content = show(path);
    if (path === `${workerDir}worker.yaml`) content = Buffer.from(stripOwners(content.toString("utf8")));
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  const owners = Array.isArray(config.owners) ? config.owners.join(", ") : "";
  console.log(JSON.stringify({ id, release: String(config.release), from, sha, owners, files: workerFiles.length + sharedFiles.length, sharedSkills: carried.filter((name) => sharedFiles.some((path) => path.startsWith(`skills/${name}/`))) }));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
