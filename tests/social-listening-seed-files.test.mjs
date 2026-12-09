import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

// Social Listening ships its helper twice: as the code block in listening-helper (the source the bot can reinstall
// from) and as the seed file copied into each member's files folder on first use. Keep the two byte-identical.
const dir = "workers/social-listening";

test("Social Listening helper seed matches the listening-helper block", () => {
  const worker = parse(readFileSync(join(dir, "worker.yaml"), "utf8"));
  const seeded = Object.fromEntries((worker.files ?? []).map((file) => [file.path, file.content]));
  const skill = readFileSync(join(dir, "skills/listening-helper/SKILL.md"), "utf8");
  const block = skill.match(/`{3}js\n(\/\/ social-listening-script cr v\d+[\s\S]*?)\n`{3}/);
  assert.ok(block, "listening-helper holds the cr.mjs block");
  assert.equal(seeded["community/scripts/cr.mjs"], `${block[1]}\n`, "community/scripts/cr.mjs differs from its skill block: regenerate worker.yaml files");
});
