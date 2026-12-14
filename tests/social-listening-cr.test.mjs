import { test, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";

// The listening helper's real behaviour: run the block shipped in listening-helper as the bot would run it.
const skill = readFileSync("workers/social-listening/skills/listening-helper/SKILL.md", "utf8");
const block = skill.match(/`{3}js\n(\/\/ social-listening-script cr v\d+[\s\S]*?)\n`{3}/);
assert.ok(block, "listening-helper holds the cr.mjs block");

const root = mkdtempSync(join(tmpdir(), "cr-test-"));
after(() => rmSync(root, { recursive: true, force: true }));
mkdirSync(join(root, "listening"), { recursive: true });
writeFileSync(join(root, "listening/cr.mjs"), `${block[1]}\n`);

const cr = (...args) => spawnSync(process.execPath, ["listening/cr.mjs", ...args], { cwd: root, encoding: "utf8" });
const ok = (result, ...args) => {
  assert.equal(result.status, 0, `${args.join(" ")}: ${result.stdout}${result.stderr}`);
  return JSON.parse(result.stdout);
};
const fixture = (name, value) => {
  writeFileSync(join(root, name), JSON.stringify(value));
  return name;
};

test("version", () => {
  assert.deepEqual(JSON.parse(cr("version").stdout), { version: "cr v5" });
});

test("selftest", () => {
  const result = cr("selftest");
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /selftest ok/);
});

test("a verified deadline needs the sentence it was verified from", () => {
  const opportunity = (over = {}) => ({
    type: "award", name: "AI Award 2027", deadline_type: "registration", registration_deadline: "2027-01-30",
    official_source: "https://example.org/award", verified: true, ...over,
  });
  const missing = cr("upsert-opportunity", fixture("opp-no-quote.json", opportunity()));
  assert.equal(missing.status, 1);
  assert.match(`${missing.stdout}${missing.stderr}`, /deadline_quote/);
  ok(cr("upsert-opportunity", fixture("opp-quoted.json", opportunity({ deadline_quote: "Registration closes on 30 January 2027." }))));
});

test("shift-summary names the item that was decided", () => {
  const insight = (title, url) => fixture(`insight-${url.split("/").at(-1)}.json`, {
    title, summary: "Quoted from a group export.", source_type: "internal", sentiment: "neutral", themes: ["quantum ai"],
    evidence: [{ source_url: url, published_at: "2026-12-10", supporting_text: `Text of ${title}.` }],
  });
  const first = ok(cr("add-insight", insight("Lab B met", "https://example.org/one")));
  const second = ok(cr("add-insight", insight("Simons Foundation grant", "https://example.org/two")));
  ok(cr("decide", second.insight_id, "reject", "--reason", "không liên quan"));

  const summary = ok(cr("shift-summary"));
  assert.equal(summary.decisions.length, 1);
  assert.equal(summary.decisions[0].id, second.insight_id);
  assert.equal(summary.decisions[0].title, "Simons Foundation grant");
  assert.equal(summary.decisions[0].reason, "không liên quan");
  assert.deepEqual(summary.insights_added.map((row) => row.insight_id).sort(), [first.insight_id, second.insight_id].sort());
});
