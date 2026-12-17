import { test, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync, readdirSync, existsSync } from "node:fs";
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
  assert.deepEqual(JSON.parse(cr("version").stdout), { version: "cr v10" });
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

// A fresh workspace per test below, so the stores they write do not mix with the tests above.
const fresh = () => {
  const dir = mkdtempSync(join(tmpdir(), "cr-test-"));
  after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, "listening"), { recursive: true });
  writeFileSync(join(dir, "listening/cr.mjs"), `${block[1]}\n`);
  const run = (...args) => spawnSync(process.execPath, ["listening/cr.mjs", ...args], { cwd: dir, encoding: "utf8" });
  const write = (name, value) => {
    mkdirSync(join(dir, name, ".."), { recursive: true });
    writeFileSync(join(dir, name), typeof value === "string" ? value : JSON.stringify(value));
    return name;
  };
  const read = (name) => readFileSync(join(dir, name), "utf8");
  return { dir, run, write, read };
};
const TZ_DAY = (offset) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(Date.now() + offset * 86_400_000));
const AGO = (days) => new Date(Date.now() - days * 86_400_000).toISOString();

test("archive moves old items out of the working files, never deletes, and is idempotent", () => {
  const { dir, run, write, read } = fresh();
  const opp = (id, date, status) => ({ opportunity_id: id, type: "conference", name: `Conf ${id}`, deadline_type: "event",
    event_date: date, registration_deadline: null, status, verified: false, changes: [], first_seen: TZ_DAY(-200), last_verified_at: AGO(60) });
  write("listening/opportunities.json", { opportunities: [
    opp("OPP-001", TZ_DAY(-40), "expired"),
    opp("OPP-002", TZ_DAY(-10), "expired"),
    opp("OPP-003", TZ_DAY(20), "open"),
  ] });
  const insight = (id, firstSeen) => JSON.stringify({ insight_id: id, title: `Insight ${id}`, summary: "s", source_type: "external",
    sentiment: "neutral", themes: [], status: "new", first_seen: firstSeen,
    evidence: [{ source_url: `https://example.org/${id}`, published_at: firstSeen, supporting_text: "t" }] });
  write("listening/insights.jsonl", `${insight("INS-001", TZ_DAY(-100))}\n${insight("INS-002", TZ_DAY(-5))}\n`);
  const oldDigest = `${TZ_DAY(-120).replaceAll("-", "")}-daily`;
  const newDigest = `${TZ_DAY(-1).replaceAll("-", "")}-daily`;
  write(`digest/${oldDigest}.md`, "# old\n");
  write(`digest/${oldDigest}.html`, "<!doctype html>\n");
  write(`digest/${newDigest}.md`, "# new\n");

  const first = ok(run("archive"));
  assert.equal(first.opportunities, 1, JSON.stringify(first));
  assert.equal(first.insights, 1, JSON.stringify(first));
  assert.equal(first.digests, 2, JSON.stringify(first));

  const left = JSON.parse(read("listening/opportunities.json")).opportunities.map((o) => o.opportunity_id);
  assert.deepEqual(left.sort(), ["OPP-002", "OPP-003"], "an item expired 10 days ago and an open one stay");
  assert.deepEqual(read("listening/insights.jsonl").trim().split("\n").map((line) => JSON.parse(line).insight_id), ["INS-002"]);
  const archived = readdirSync(join(dir, "listening/archive"));
  const all = archived.map((name) => read(join("listening/archive", name))).join("\n");
  assert.ok(all.includes("OPP-001") && all.includes("INS-001"), `archived items are kept: ${archived}`);
  assert.ok(!existsSync(join(dir, `digest/${oldDigest}.md`)), "the old digest left digest/");
  assert.ok(existsSync(join(dir, `digest/${newDigest}.md`)), "a recent digest stays");
  assert.equal(ok(run("last-report", "daily")).path, `digest/${newDigest}.md`);

  const second = ok(run("archive"));
  assert.deepEqual([second.opportunities, second.insights, second.digests], [0, 0, 0], "a second run moves nothing");
  const again = archived.map((name) => read(join("listening/archive", name))).join("\n");
  assert.equal(again.split('"opportunity_id": "OPP-001"').length + again.split('"opportunity_id":"OPP-001"').length - 2, 1, "OPP-001 is archived once, with its id");

  // An archived id is never handed out again: digests, rejected.json and the owner's words still name it.
  const reused = ok(run("add-insight", write("again.json", { title: "A fresh insight", summary: "s", source_type: "external", sentiment: "neutral", themes: [],
    evidence: [{ source_url: "https://example.org/fresh", published_at: TZ_DAY(0), supporting_text: "t" }] })));
  assert.notEqual(reused.insight_id, "INS-001", "INS-001 is archived, so a new insight gets another id");
  assert.notEqual(reused.insight_id, "INS-002");
  const newOpp = ok(run("upsert-opportunity", write("again-opp.json", { type: "award", name: "A fresh award", deadline_type: "registration",
    registration_deadline: TZ_DAY(40), official_source: "https://example.org/fresh-award" })));
  assert.ok(!["OPP-001", "OPP-002", "OPP-003"].includes(newOpp.opportunity_id), `a new opportunity gets an unused id, got ${newOpp.opportunity_id}`);
});

test("refresh-due lists open items whose official page should be read again", () => {
  const { run, write } = fresh();
  const opp = (id, deadline, verifiedAgo, over = {}) => ({ opportunity_id: id, type: "conference", name: `Conf ${id}`, deadline_type: "submission",
    registration_deadline: deadline, event_date: null, status: "open", verified: false, changes: [], first_seen: TZ_DAY(-30),
    official_source: `https://example.org/${id}`, last_verified_at: AGO(verifiedAgo), ...over });
  write("listening/opportunities.json", { opportunities: [
    opp("OPP-001", TZ_DAY(60), 8, { source_channels: ["https://example.org/news"] }),
    opp("OPP-002", TZ_DAY(60), 1),
    opp("OPP-003", TZ_DAY(10), 1),
    opp("OPP-004", TZ_DAY(10), 0),
    opp("OPP-005", TZ_DAY(60), 30, { status: "rejected" }),
  ] });
  const result = ok(run("refresh-due"));
  const ids = result.items.map((item) => item.opportunity_id).sort();
  assert.deepEqual(ids, ["OPP-001", "OPP-003"], JSON.stringify(result));
  const first = result.items.find((item) => item.opportunity_id === "OPP-001");
  assert.equal(first.official_source, "https://example.org/OPP-001");
  assert.deepEqual(first.source_channels, ["https://example.org/news"]);
});

test("due keeps an event whose submission deadline has passed as attend-only, never as a deadline still open", () => {
  const { run, write } = fresh();
  const opp = (id, over) => ({ opportunity_id: id, type: "conference", name: `Conf ${id}`, deadline_type: "submission",
    event_date: null, registration_deadline: null, status: "open", verified: true, deadline_quote: "x", changes: [],
    first_seen: TZ_DAY(-60), official_source: `https://example.org/${id}`, ...over });
  write("listening/opportunities.json", { opportunities: [
    opp("OPP-001", { registration_deadline: TZ_DAY(-150), event_date: TZ_DAY(30) }),
    opp("OPP-002", { registration_deadline: TZ_DAY(14), event_date: TZ_DAY(80) }),
    opp("OPP-003", { deadline_type: "event", event_date: TZ_DAY(7) }),
  ] });
  const result = ok(run("due", "--days", "90"));
  const by = Object.fromEntries(result.open.map((item) => [item.opportunity_id, item]));
  assert.equal(by["OPP-001"].can_submit, false, JSON.stringify(result));
  assert.equal(by["OPP-001"].stage, "attend_only");
  assert.equal(by["OPP-001"].due, TZ_DAY(30), "an attend-only item counts its days to the event");
  assert.equal(by["OPP-001"].submission_deadline, TZ_DAY(-150), "it still says when submission closed");
  assert.equal(by["OPP-002"].can_submit, true);
  assert.equal(by["OPP-002"].stage, "submit");
  assert.equal(by["OPP-002"].due, TZ_DAY(14));
  assert.equal(by["OPP-003"].stage, "event", "an event with no submission date is an event, not a deadline");
  assert.ok(!result.remind.some((item) => item.opportunity_id === "OPP-001"), "no deadline reminder for an event you can only attend");
  assert.ok(result.remind.some((item) => item.opportunity_id === "OPP-002"));
  assert.equal(result.open_to_submit, 1, "open_to_submit counts only deadlines still open");
});

test("due treats an attendance deadline as attend-only, never a submission reminder", () => {
  const { run, write } = fresh();
  const accepted = ok(run("upsert-opportunity", write("attend.json", { type: "conference", name: "QIP 2027 early bird", deadline_type: "attendance",
    registration_deadline: TZ_DAY(15), event_date: TZ_DAY(66), official_source: "https://example.org/qip-2027" })));
  assert.equal(accepted.created, true);
  const opp = (id, over) => ({ opportunity_id: id, type: "conference", name: `Conf ${id}`, deadline_type: "attendance",
    event_date: null, registration_deadline: null, status: "open", verified: false, changes: [], first_seen: TZ_DAY(-30),
    official_source: `https://example.org/${id}`, ...over });
  write("listening/opportunities.json", { opportunities: [
    opp("OPP-001", { registration_deadline: TZ_DAY(3), event_date: TZ_DAY(40) }),
    opp("OPP-002", { registration_deadline: TZ_DAY(-5), event_date: TZ_DAY(20) }),
  ] });
  const result = ok(run("due", "--days", "90"));
  const by = Object.fromEntries(result.open.map((item) => [item.opportunity_id, item]));
  assert.equal(by["OPP-001"].can_submit, false, JSON.stringify(result));
  assert.equal(by["OPP-001"].stage, "attend_only");
  assert.equal(by["OPP-001"].due, TZ_DAY(3));
  assert.equal(by["OPP-001"].days_left, 3);
  assert.equal(by["OPP-002"].can_submit, false);
  assert.equal(by["OPP-002"].stage, "attend_only");
  assert.equal(by["OPP-002"].due, TZ_DAY(20), "after the attendance date passes, due counts to the event");
  assert.equal(by["OPP-002"].days_left, 20);
  assert.equal(result.open_to_submit, 0, "attendance never counts as open to submit");
  assert.ok(!result.remind.some((item) => item.opportunity_id === "OPP-001"), "an attendance date 3 days out is not a deadline reminder");
});

test("source channels must be web links", () => {
  const { run, write } = fresh();
  const opp = (over) => write("opp.json", { type: "cfp", name: "Journal special issue", deadline_type: "submission",
    registration_deadline: TZ_DAY(50), official_source: "https://example.org/si", ...over });
  const badRun = run("upsert-opportunity", opp({ source_channels: ["example.org/news"] }));
  assert.equal(badRun.status, 1);
  assert.match(`${badRun.stdout}${badRun.stderr}`, /source_channels/);
  ok(run("upsert-opportunity", opp({ source_channels: ["https://example.org/news", "https://example.org/cfp"] })));
});

test("an item called little known carries the search that did not find it elsewhere", () => {
  const { run, write } = fresh();
  const check = { query: "quantum ai workshop 2027 call for papers", searched_at: TZ_DAY(0) };
  const insight = (over) => write("ins.json", { title: "Workshop announced only on the lab page", summary: "s", source_type: "external",
    sentiment: "neutral", themes: ["quantum ai"],
    evidence: [{ source_url: "https://example.org/lab/news", published_at: TZ_DAY(-1), supporting_text: "We announce a workshop." }], ...over });
  const noCheck = run("add-insight", insight({ little_known: true }));
  assert.equal(noCheck.status, 1);
  assert.match(`${noCheck.stdout}${noCheck.stderr}`, /little_known_check/);
  ok(run("add-insight", insight({ little_known: true, little_known_check: check })));

  const opp = (over) => write("opp.json", { type: "cfp", name: "Special issue on quantum ML", deadline_type: "submission",
    registration_deadline: TZ_DAY(50), official_source: "https://example.org/journal/si", ...over });
  const oppNoCheck = run("upsert-opportunity", opp({ little_known: true }));
  assert.equal(oppNoCheck.status, 1);
  assert.match(`${oppNoCheck.stdout}${oppNoCheck.stderr}`, /little_known_check/);
  ok(run("upsert-opportunity", opp({ little_known: true, little_known_check: check })));
});

test("papers-rank merges arXiv, Hugging Face and GitHub, drops what is off-topic or already seen, and ranks", () => {
  const { run, write } = fresh();
  const entry = (id, title, summary) => `<entry><id>http://arxiv.org/abs/${id}v1</id><published>${TZ_DAY(-2)}T10:00:00Z</published>
<title>${title}</title><summary>${summary}</summary><author><name>An Author</name></author><author><name>Second Author</name></author>
<link href="http://arxiv.org/abs/${id}v1" rel="alternate" type="text/html"/></entry>`;
  write("raw/arxiv-1.xml", `<?xml version="1.0" encoding="UTF-8"?><feed xmlns="http://www.w3.org/2005/Atom">
${entry("2612.00001", "Quantum Machine Learning for Drug Discovery", "We study quantum machine learning on molecules.")}
${entry("2612.00002", "A Survey of Bird Migration", "Birds fly south.")}
${entry("2612.00003", "Seen Before: Quantum Machine Learning Kernels", "Quantum machine learning kernels.")}
${entry("2612.00004", "Tutoring Agents with Large Language Models", "A large language model tutor.")}
${entry("2606.00009", "An Old Large Language Model Paper", "A large language model from months ago.").replace(`${TZ_DAY(-2)}T10:00:00Z`, `${TZ_DAY(-40)}T10:00:00Z`)}
</feed>`);
  write("raw/hf-1.json", [
    { paper: { id: "2612.00001", title: "Quantum Machine Learning for Drug Discovery", summary: "We study quantum machine learning on molecules.",
      upvotes: 12, githubRepo: "https://github.com/qlab/qml-drug", githubStars: 40, authors: [{ name: "An Author" }], publishedAt: `${TZ_DAY(-2)}T10:00:00Z` } },
  ]);
  write("raw/github-1.json", { total_count: 3, items: [
    { full_name: "HKUDS/AgentTutor", html_url: "https://github.com/HKUDS/AgentTutor", owner: { login: "HKUDS" },
      description: "Code for arXiv 2612.00004: tutoring with a large language model", stargazers_count: 9, created_at: `${TZ_DAY(-3)}T00:00:00Z`, homepage: "" },
    { full_name: "someone/llm-toy", html_url: "https://github.com/someone/llm-toy", owner: { login: "someone" },
      description: "A large language model toy", stargazers_count: 500, created_at: `${TZ_DAY(-3)}T00:00:00Z`, homepage: "" },
    { full_name: "crypto/quantum-wallet", html_url: "https://github.com/crypto/quantum-wallet", owner: { login: "crypto" },
      description: "A wallet", stargazers_count: 1300, created_at: `${TZ_DAY(-3)}T00:00:00Z`, homepage: "" },
  ] });
  write("listening/insights.jsonl", `${JSON.stringify({ insight_id: "INS-001", title: "Seen paper", summary: "s", source_type: "external", sentiment: "neutral", themes: [],
    status: "new", first_seen: TZ_DAY(-1), evidence: [{ source_url: "https://arxiv.org/abs/2612.00003", published_at: TZ_DAY(-2), supporting_text: "t" }] })}\n`);

  const result = ok(run("papers-rank", "raw", "--topics", "quantum machine learning,large language model", "--labs", "HKUDS", "--limit", "3"));
  const ids = result.items.map((item) => item.arxiv_id ?? item.github_repo);
  assert.ok(!ids.includes("2606.00009"), "a paper published before the window (default 7 days) is not news");
  assert.equal(result.items.length, 3, JSON.stringify(result));
  assert.ok(!ids.includes("2612.00002"), "an off-topic paper is dropped");
  assert.ok(!ids.includes("2612.00003"), "a paper already in insights is dropped");
  assert.equal(result.skipped_seen, 1);
  assert.ok(!result.items.some((item) => item.github_repo === "https://github.com/crypto/quantum-wallet"), "a repo matching no topic phrase is dropped, whatever its stars");

  const qml = result.items.find((item) => item.arxiv_id === "2612.00001");
  assert.ok(qml, "the quantum paper is kept");
  assert.equal(qml.github_repo, "https://github.com/qlab/qml-drug", "Hugging Face's repo link is merged into the arXiv paper");
  assert.equal(qml.github_stars, 40);
  assert.equal(qml.hf_upvotes, 12);
  assert.deepEqual([...qml.sources].sort(), ["arxiv", "hf"]);
  assert.equal(qml.url, "https://arxiv.org/abs/2612.00001");

  const tutor = result.items.find((item) => item.arxiv_id === "2612.00004");
  assert.ok(tutor, "the tutoring paper is kept");
  assert.equal(tutor.github_repo, "https://github.com/HKUDS/AgentTutor", "a repo that names the arXiv id is merged into that paper");
  assert.ok(tutor.lab, "a followed lab is marked");
  assert.equal(result.items[0].arxiv_id, "2612.00004", "same topic count: the followed lab ranks above more stars");
  const toy = result.items.find((item) => item.github_repo === "https://github.com/someone/llm-toy");
  assert.ok(toy && !toy.arxiv_id, "an on-topic repo with no paper is kept as a repo item");
  assert.deepEqual(toy.sources, ["github"], "a repo item names its source");
  assert.deepEqual(qml.topic_hits, ["quantum machine learning"], "topic_hits lists the phrases found");
  assert.deepEqual(tutor.topic_hits, ["large language model"]);
  assert.ok(result.items.indexOf(toy) < result.items.indexOf(qml), "same topic count, no lab: more stars and votes rank higher (500 > 40 + 12)");
});

test("papers-rank and papers-fetch refuse bad input", () => {
  const { run } = fresh();
  const missing = run("papers-rank", "no-such-dir", "--topics", "quantum");
  assert.equal(missing.status, 1);
  const noTopics = run("papers-fetch", "--since", TZ_DAY(-7));
  assert.equal(noTopics.status, 1);
  assert.match(`${noTopics.stdout}${noTopics.stderr}`, /topics/);
});

test("papers-rank keeps arXiv's comment and journal line, and saves its answer as rank.json", () => {
  const { run, write, read } = fresh();
  write("raw/arxiv-1.xml", `<?xml version="1.0" encoding="UTF-8"?><feed xmlns="http://www.w3.org/2005/Atom" xmlns:arxiv="http://arxiv.org/schemas/atom">
<entry><id>http://arxiv.org/abs/2612.00011v1</id><published>${TZ_DAY(-1)}T10:00:00Z</published>
<title>Scoring Papers with Large Language Models</title><summary>A large language model scores papers.</summary><author><name>A. Author</name></author>
<arxiv:comment>Accepted at NeurIPS 2026. Code: https://github.com/zlab/PaperScorer</arxiv:comment><arxiv:journal_ref>NeurIPS 2026</arxiv:journal_ref></entry>
</feed>`);
  const result = ok(run("papers-rank", "raw", "--topics", "large language model"));
  assert.match(result.items[0].arxiv_comment, /Accepted at NeurIPS 2026/);
  assert.equal(result.items[0].journal_ref, "NeurIPS 2026");
  assert.deepEqual(JSON.parse(read("raw/rank.json")), result, "papers-rank writes rank.json next to the raw files");
  assert.equal(result.items[0].github_repo, "https://github.com/zlab/PaperScorer", "a paper with no repo takes the GitHub link from its arXiv comment");
});

test("papers-vet sorts ranked items into tin được, chưa rõ and đáng ngờ, with a reason for each", () => {
  const { run, write } = fresh();
  const item = (over) => ({ kind: "paper", title: "t", url: "https://arxiv.org/abs/x", published: TZ_DAY(-1), authors: [], github_repo: null,
    github_stars: null, hf_upvotes: null, topic_hits: ["large language model"], lab: null, sources: ["arxiv"], arxiv_comment: "", journal_ref: "", ...over });
  const items = [
    item({ arxiv_id: "2612.00011", url: "https://arxiv.org/abs/2612.00011", title: "Accepted paper with org code", arxiv_comment: "Accepted at NeurIPS 2026",
      github_repo: "https://github.com/zlab/PaperScorer", github_stars: 46 }),
    item({ arxiv_id: "2612.00012", url: "https://arxiv.org/abs/2612.00012", title: "Withdrawn paper", arxiv_comment: "This paper has been withdrawn by the authors." }),
    item({ arxiv_id: "2612.00013", url: "https://arxiv.org/abs/2612.00013", title: "Hugging Face only", hf_upvotes: 6, sources: ["hf"] }),
    item({ arxiv_id: "2612.00015", url: "https://arxiv.org/abs/2612.00015", title: "Accepted, no code", arxiv_comment: "8 pages. Accepted to AAAI 2027 (Main Technical Track)" }),
    item({ arxiv_id: "2612.00014", url: "https://arxiv.org/abs/2612.00014", title: "Hugging Face only, followed lab", hf_upvotes: 6, sources: ["hf"], lab: "HKUDS" }),
    item({ kind: "repo", url: "https://github.com/moon/llm-airdrop", title: "moon/llm-airdrop", github_repo: "https://github.com/moon/llm-airdrop", github_stars: 30, sources: ["github"] }),
    item({ kind: "repo", url: "https://github.com/fresh/llm-rocket", title: "fresh/llm-rocket", github_repo: "https://github.com/fresh/llm-rocket", github_stars: 900, sources: ["github"] }),
  ];
  write("raw/rank.json", { as_of: TZ_DAY(0), items, total: items.length, skipped_seen: 0 });
  // Cached GitHub answers: papers-vet reads gh-repo-<owner>__<repo>.json and gh-owner-<owner>.json and calls the API only for a missing file.
  write("raw/gh-repo-zlab__PaperScorer.json", { full_name: "zlab/PaperScorer", description: "Official code for arXiv 2612.00011", homepage: "",
    license: { spdx_id: "MIT" }, stargazers_count: 46, created_at: AGO(60), owner: { login: "zlab", type: "Organization" }, topics: [] });
  write("raw/gh-owner-zlab.json", { login: "zlab", type: "Organization", created_at: AGO(2000), public_repos: 22 });
  write("raw/gh-repo-moon__llm-airdrop.json", { full_name: "moon/llm-airdrop", description: "Large language model agent. Claim your token airdrop, connect wallet!",
    homepage: "", license: null, stargazers_count: 30, created_at: AGO(5), owner: { login: "moon", type: "User" }, topics: ["crypto"] });
  write("raw/gh-owner-moon.json", { login: "moon", type: "User", created_at: AGO(900), public_repos: 4 });
  write("raw/gh-repo-fresh__llm-rocket.json", { full_name: "fresh/llm-rocket", description: "Large language model rocket", homepage: "",
    license: { spdx_id: "MIT" }, stargazers_count: 900, created_at: AGO(3), owner: { login: "fresh", type: "User" }, topics: [] });
  write("raw/gh-owner-fresh.json", { login: "fresh", type: "User", created_at: AGO(10), public_repos: 1 });

  const result = ok(run("papers-vet", "raw"));
  const all = [...result.items, ...result.dropped];
  const by = (url) => all.find((row) => row.url === url);
  for (const row of all) {
    assert.ok(["tin được", "chưa rõ", "đáng ngờ"].includes(row.trust), `${row.url} has a trust level`);
    assert.ok(Array.isArray(row.trust_reasons) && row.trust_reasons.length > 0, `${row.url} says why`);
  }
  assert.equal(by("https://arxiv.org/abs/2612.00011").trust, "tin được", "accepted at a venue, code from an organization with a license");
  assert.equal(by("https://arxiv.org/abs/2612.00011").report, true);
  assert.equal(by("https://arxiv.org/abs/2612.00012").trust, "đáng ngờ", "a withdrawn paper");
  assert.equal(by("https://github.com/moon/llm-airdrop").trust, "đáng ngờ", "crypto, wallet or airdrop words");
  assert.equal(by("https://github.com/fresh/llm-rocket").trust, "chưa rõ", "a days-old account with a star spike is a caution, not a drop");
  assert.match(by("https://github.com/fresh/llm-rocket").trust_reasons.join(" "), /tài khoản mới/);
  assert.ok(result.items.some((row) => row.url === "https://github.com/fresh/llm-rocket"), "the star-spike repo is not dropped");
  assert.equal(by("https://arxiv.org/abs/2612.00015").trust, "tin được", "accepted at a venue is enough on its own; the bot confirms it on the abstract page");
  assert.equal(by("https://arxiv.org/abs/2612.00015").report, true);
  assert.equal(by("https://arxiv.org/abs/2612.00013").trust, "chưa rõ");
  assert.equal(by("https://arxiv.org/abs/2612.00013").report, true, "chưa rõ is kept and reported with its label");
  assert.equal(by("https://arxiv.org/abs/2612.00014").trust, "chưa rõ");
  assert.equal(by("https://arxiv.org/abs/2612.00014").report, true, "chưa rõ from a followed lab is reported, with its label");
  assert.deepEqual(result.dropped.map((row) => row.url).sort(),
    ["https://arxiv.org/abs/2612.00012", "https://github.com/moon/llm-airdrop"], "only đáng ngờ is dropped");
  assert.deepEqual(result.errors, [], "every GitHub answer came from the cache: no network call, no error");
});

test("papers-vet weighs Hugging Face votes and a followed lab, caps a star spike, and still drops a dead repo", () => {
  const { run, write } = fresh();
  const item = (over) => ({ kind: "paper", title: "t", url: "https://arxiv.org/abs/x", published: TZ_DAY(-1), authors: [], github_repo: null,
    github_stars: null, hf_upvotes: null, topic_hits: ["world model"], lab: null, sources: ["arxiv"], arxiv_comment: "", journal_ref: "", ...over });
  const items = [
    item({ arxiv_id: "2612.40001", url: "https://arxiv.org/abs/2612.40001", title: "Twenty votes and a lab", hf_upvotes: 20, lab: "HKUDS", sources: ["hf"] }),
    item({ arxiv_id: "2612.40002", url: "https://arxiv.org/abs/2612.40002", title: "Nineteen votes and a lab", hf_upvotes: 19, lab: "HKUDS", sources: ["hf"] }),
    item({ arxiv_id: "2612.40003", url: "https://arxiv.org/abs/2612.40003", title: "Five votes", hf_upvotes: 5, sources: ["hf"] }),
    item({ arxiv_id: "2612.40004", url: "https://arxiv.org/abs/2612.40004", title: "Lab only", lab: "HKUDS" }),
    item({ kind: "repo", url: "https://github.com/dead/repo", title: "dead/repo", github_repo: "https://github.com/dead/repo", github_stars: 10, sources: ["github"] }),
  ];
  write("raw/rank.json", { as_of: TZ_DAY(0), items, total: items.length, skipped_seen: 0 });
  write("raw/gh-repo-dead__repo.json", { missing: true });
  write("raw/gh-owner-dead.json", { login: "dead", type: "User", created_at: AGO(800), public_repos: 3 });
  const result = ok(run("papers-vet", "raw"));
  const all = [...result.items, ...result.dropped];
  const by = (url) => all.find((row) => row.url === url);
  const top = by("https://arxiv.org/abs/2612.40001");
  assert.equal(top.trust, "tin được", "20 votes give 2 points and the followed lab gives 1");
  assert.match(top.trust_reasons.join(" "), /Hugging Face có 20 lượt thích/);
  assert.match(top.trust_reasons.join(" "), /HKUDS/);
  assert.equal(top.report, true);
  const nineteen = by("https://arxiv.org/abs/2612.40002");
  assert.equal(nineteen.trust, "chưa rõ", "19 votes give 1 point, plus the lab is 2, below 3");
  assert.match(nineteen.trust_reasons.join(" "), /Hugging Face có 19 lượt thích/);
  assert.equal(nineteen.report, true);
  const five = by("https://arxiv.org/abs/2612.40003");
  assert.equal(five.trust, "chưa rõ");
  assert.match(five.trust_reasons.join(" "), /Hugging Face có 5 lượt thích/);
  assert.equal(five.report, true);
  const labOnly = by("https://arxiv.org/abs/2612.40004");
  assert.equal(labOnly.trust, "chưa rõ");
  assert.match(labOnly.trust_reasons.join(" "), /HKUDS/);
  assert.equal(labOnly.report, true);
  assert.equal(by("https://github.com/dead/repo").trust, "đáng ngờ", "a repo that answers 404 is dropped");
  assert.ok(result.dropped.some((row) => row.url === "https://github.com/dead/repo"));
  assert.deepEqual(result.errors, []);
});

test("papers-rank and papers-fetch take --areas as area keywords, alone or joined with --topics", () => {
  const { run, write } = fresh();
  const entry = (id, title, summary) => `<entry><id>http://arxiv.org/abs/${id}v1</id><published>${TZ_DAY(-2)}T10:00:00Z</published>
<title>${title}</title><summary>${summary}</summary><author><name>An Author</name></author>
<link href="http://arxiv.org/abs/${id}v1" rel="alternate" type="text/html"/></entry>`;
  write("raw/arxiv-1.xml", `<?xml version="1.0" encoding="UTF-8"?><feed xmlns="http://www.w3.org/2005/Atom">
${entry("2612.30001", "A Humanoid World Model for Manipulation", "We train a world model for a humanoid robot.")}
${entry("2612.30002", "Quantum Computing with Qubits", "A quantum computing experiment.")}
</feed>`);
  const viaAreas = ok(run("papers-rank", "raw", "--areas", "physical-ai"));
  const physical = viaAreas.items.find((item) => item.arxiv_id === "2612.30001");
  assert.ok(physical, `area keywords find the paper: ${JSON.stringify(viaAreas)}`);
  assert.ok(physical.topic_hits.some((hit) => /humanoid|world model/i.test(hit)), "topic_hits come from the area keywords");
  assert.ok(!viaAreas.items.some((item) => item.arxiv_id === "2612.30002"), "a paper matching no area keyword is left out");

  const union = ok(run("papers-rank", "raw", "--areas", "physical-ai", "--topics", "quantum computing"));
  assert.ok(union.items.some((item) => item.arxiv_id === "2612.30001"), "area keywords still apply beside --topics");
  const quantum = union.items.find((item) => item.arxiv_id === "2612.30002");
  assert.ok(quantum, "explicit topics apply beside --areas");
  assert.deepEqual(quantum.topic_hits, ["quantum computing"]);

  for (const [command, args] of [
    ["papers-rank", ["raw", "--areas", "biology"]],
    ["papers-fetch", ["--areas", "biology"]],
  ]) {
    const wrong = run(command, ...args);
    assert.equal(wrong.status, 1, `${command} refuses an unknown area`);
    assert.match(JSON.parse(wrong.stdout).error, /biology/);
  }
  for (const [command, args] of [
    ["papers-rank", ["raw"]],
    ["papers-fetch", ["--since", TZ_DAY(-7)]],
  ]) {
    const none = run(command, ...args);
    assert.equal(none.status, 1, `${command} needs --topics or --areas`);
    assert.match(`${none.stdout}${none.stderr}`, /--topics/);
    assert.match(`${none.stdout}${none.stderr}`, /--areas/);
  }
});

test("papers-vet refuses a folder without rank.json", () => {
  const { run, write } = fresh();
  write("raw/arxiv-1.xml", "<feed></feed>");
  const noRank = run("papers-vet", "raw");
  assert.equal(noRank.status, 1);
  assert.match(`${noRank.stdout}${noRank.stderr}`, /rank\.json/);
  assert.equal(run("papers-vet", "no-such-dir").status, 1);
});

// 1.3.0 sources map: a default map of labs, conferences and aggregators for five areas, plus the user's own additions.
const json = (result, ...args) => {
  assert.equal(result.status, 0, `${args.join(" ")}: ${result.stdout}${result.stderr}`);
  return JSON.parse(result.stdout);
};

test("sources lists five areas, labs, conferences with this year's and next year's dates page, and aggregators", () => {
  const { run } = fresh();
  const all = json(run("sources", "--year", "2027"), "sources");
  assert.deepEqual(all.areas.map((area) => area.key).sort(), ["agentic-ai", "ai", "cyber", "physical-ai", "quantum"]);
  assert.ok(all.labs.length >= 50, "the default map carries the big labs");
  const icml = all.conferences.find((item) => item.id === "icml");
  assert.deepEqual(icml.pages, [
    { year: 2027, url: "https://icml.cc/Conferences/2027/Dates" },
    { year: 2028, url: "https://icml.cc/Conferences/2028/Dates" },
  ]);
  assert.equal(all.conferences.find((item) => item.id === "aaai").pages[0].url, "https://aaai.org/conference/aaai/aaai-27/");
  const ids = [...all.labs, ...all.conferences, ...all.aggregators].map((item) => item.id);
  assert.equal(new Set(ids).size, ids.length, "ids are unique");
  for (const item of [...all.labs, ...all.aggregators]) assert.match(item.url, /^https:\/\//, `${item.id} has an https url`);
  for (const item of all.conferences) for (const page of item.pages) assert.match(page.url, /^https:\/\/[^{}]+$/, `${item.id} resolves its dates page`);
  for (const lab of all.labs) assert.ok(["industry", "university", "institute", "government"].includes(lab.kind), `${lab.id} has a kind`);
});

test("sources filters by area and refuses an unknown area", () => {
  const { run } = fresh();
  const quantum = json(run("sources", "--areas", "quantum"), "sources --areas quantum");
  assert.ok(quantum.labs.length > 0 && quantum.labs.every((lab) => lab.areas.includes("quantum")));
  assert.ok(quantum.labs.some((lab) => lab.id === "quandela"));
  assert.ok(!quantum.labs.some((lab) => lab.id === "unitree"));
  assert.ok(quantum.conferences.every((item) => item.areas.includes("quantum")));
  const two = json(run("sources", "--areas", "quantum,cyber"), "sources --areas quantum,cyber");
  assert.ok(two.labs.some((lab) => lab.id === "google-project-zero") && two.labs.some((lab) => lab.id === "quandela"));
  const wrong = run("sources", "--areas", "biology");
  assert.equal(wrong.status, 1);
  assert.match(`${wrong.stdout}${wrong.stderr}`, /biology/);
});

test("source-add keeps the user's lab in listening/sources.json, validates it, and updates by id", () => {
  const { run, write, read } = fresh();
  const lab = { type: "lab", id: "hku-ping-luo", name: "Ping Luo group", org: "The University of Hong Kong", kind: "university", areas: ["physical-ai"], url: "https://example.org/ping-luo" };
  const added = json(run("source-add", write("lab.json", lab)), "source-add");
  assert.equal(added.id, "hku-ping-luo");
  assert.equal(added.created, true);
  const listed = json(run("sources", "--areas", "physical-ai"), "sources").labs.find((item) => item.id === "hku-ping-luo");
  assert.equal(listed.origin, "local");
  assert.equal(json(run("sources"), "sources").labs.find((item) => item.id === "google-deepmind").origin, "default");
  assert.ok(read("listening/sources.json").includes("hku-ping-luo"));

  const again = json(run("source-add", write("lab2.json", { ...lab, name: "Ping Luo lab" })), "source-add again");
  assert.equal(again.created, false);
  const labs = json(run("sources"), "sources").labs.filter((item) => item.id === "hku-ping-luo");
  assert.equal(labs.length, 1);
  assert.equal(labs[0].name, "Ping Luo lab");

  const conference = { type: "conference", id: "humanoids", name: "IEEE-RAS Humanoids", areas: ["physical-ai"], dates_url: "https://example.org/humanoids{Y}/" };
  json(run("source-add", write("conf.json", conference)), "source-add conference");
  assert.equal(json(run("sources", "--year", "2027"), "sources").conferences.find((item) => item.id === "humanoids").pages[0].url, "https://example.org/humanoids2027/");

  for (const [name, bad, pattern] of [
    ["http.json", { ...lab, id: "x1", url: "http://example.org" }, /https/],
    ["area.json", { ...lab, id: "x2", areas: ["biology"] }, /biology/],
    ["noname.json", { ...lab, id: "x3", name: "" }, /name/],
    ["kind.json", { ...lab, id: "x4", kind: "startup" }, /kind/],
    ["type.json", { ...lab, id: "x5", type: "person" }, /type/],
  ]) {
    const result = run("source-add", write(name, bad));
    assert.equal(result.status, 1, `${name} must be refused`);
    assert.match(`${result.stdout}${result.stderr}`, pattern);
  }
});

test("the weekly sweep is due until sweep-done records it", () => {
  const { run } = fresh();
  const before = json(run("sources"), "sources");
  assert.equal(before.sweep_due, true);
  assert.equal(before.last_sweep, null);
  const done = json(run("sweep-done"), "sweep-done");
  assert.match(done.last_sweep, /^\d{4}-\d{2}-\d{2}$/);
  const after = json(run("sources"), "sources");
  assert.equal(after.sweep_due, false);
  assert.equal(after.last_sweep, done.last_sweep);
});

test("due gives an AoE or UTC deadline in Vietnam time and keeps where an unverified item was found", () => {
  const { run, write } = fresh();
  const day = (offset) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
  const next = (date) => new Date(Date.parse(`${date}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  const deadline = day(20);
  const opportunity = (name, over) => ({ type: "cfp", name, deadline_type: "submission", registration_deadline: deadline, official_source: `https://example.org/${name}`, verified: false, ...over });
  json(run("upsert-opportunity", write("aoe.json", opportunity("aoe-conf", { deadline_tz: "AoE" }))), "upsert AoE");
  json(run("upsert-opportunity", write("utc.json", opportunity("utc-conf", { deadline_tz: "UTC" }))), "upsert UTC");
  json(run("upsert-opportunity", write("vn.json", opportunity("vn-conf", { deadline_tz: "UTC+7" }))), "upsert UTC+7");
  json(run("upsert-opportunity", write("none.json", opportunity("plain-conf", { source_channels: ["https://sec-deadlines.github.io/"] }))), "upsert plain");
  const bad = run("upsert-opportunity", write("pst.json", opportunity("pst-conf", { deadline_tz: "PST" })));
  assert.equal(bad.status, 1);
  assert.match(`${bad.stdout}${bad.stderr}`, /deadline_tz/);

  const open = json(run("due", "--days", "90"), "due").open;
  const by = (name) => open.find((item) => item.name === name);
  assert.equal(by("aoe-conf").deadline_vn, `${next(deadline)} 18:59`, "23:59 AoE is 18:59 the next day in Vietnam");
  assert.equal(by("utc-conf").deadline_vn, `${next(deadline)} 06:59`);
  assert.equal(by("vn-conf").deadline_vn, `${deadline} 23:59`);
  assert.equal(by("plain-conf").deadline_vn, null, "no timezone, no conversion");
  assert.deepEqual(by("plain-conf").source_channels, ["https://sec-deadlines.github.io/"]);
});

test("render-report builds self-contained HTML, computes SVG ring and deadline_vn, escapes HTML, and omits empty sections", () => {
  const { dir, run, write } = fresh();
  const spec = write("report.json", {
    title: "Bản tin <script>alert(1)</script>",
    org: "Viện AI",
    period: "16–17/12/2026",
    order: ["deadlines", "drafts", "mix", "sections", "sources"],
    deadlines: [
      { name: "IJCAI 2027 paper", url: "https://ijcai.org/2027", date: "2027-01-14", tz: "AoE", days_left: 20, quote: "Due Jan 14", can_submit: true },
      { name: "NeurIPS 2026", url: "https://neurips.cc/2026", event_date: "2027-02-01", date: "2026-11-01", days_left: 60, can_submit: false, stage: "attend_only" },
    ],
    drafts: [{ name: "Workshop B", source_url: "https://agg.example/ws" }],
    mix: { areas: [{ label: "AI", count: 3 }, { label: "Quantum", count: 1 }] },
    sections: [{ heading: "Tóm tắt", paragraphs: ["Ý chính"], bullets: ["Mục 1"], table: { headers: ["Cột"], rows: [[{ text: "Link", url: "javascript:alert(1)" }]] } }],
    sources: [{ title: "IJCAI", url: "https://ijcai.org/2027", date: "2026-12-16" }],
  });
  const res = json(run("render-report", spec, "--out", "digest/20261217-daily.html"), "render-report");
  assert.deepEqual(res.sections, ["deadlines", "drafts", "mix", "sections", "sources"]);
  const html = readFileSync(join(dir, "digest/20261217-daily.html"), "utf8");
  assert.match(html, /^<!doctype html>/i);
  assert.ok(!/<script/i.test(html), "script tags are escaped");
  assert.ok(!/javascript:/i.test(html), "unsafe hrefs are stripped");
  assert.ok(html.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
  assert.ok(html.includes("2027-01-15 18:59 giờ Việt Nam"), "AoE converted to Vietnam time");
  assert.ok(html.includes('class="row near"'), "<= 30 days highlighted");
  assert.ok(html.includes('class="row past"') && html.includes("chỉ còn tham dự"), "attend-only rendered as past");
  assert.ok(html.includes("dự kiến (chưa xác minh)"));
  assert.ok(html.includes('stroke-dasharray="282.8 377"'), "3/4 * 377 = 282.8");
  assert.ok(html.includes('stroke-dashoffset="-282.8"'), "offset accumulated");
  assert.ok(!html.includes("Điều ít người biết"), "empty section omitted");
  assert.ok(!html.includes("Paper mới"), "empty section omitted");
  assert.ok(html.indexOf("Lịch hạn") < html.indexOf("Theo mảng"), "respects custom order");

  assert.equal(run("render-report", spec).status, 1, "missing --out fails");
  assert.equal(run("render-report", write("bad.json", {}), "--out", "x.html").status, 1, "missing title fails");
});

test("add-insights and upsert-opportunities accept JSON arrays and report partial errors", () => {
  const { run, write } = fresh();
  const insFile = write("batch-ins.json", [
    { title: "Insight one", summary: "Summary one", source_type: "external", evidence: [{ source_url: "https://a.example/1", published_at: "2026-12-16", supporting_text: "Quote 1" }], sentiment: "positive", themes: ["ai"] },
    { title: "Bad insight", summary: "Missing evidence" },
    { title: "Insight two", summary: "Summary two", source_type: "external", evidence: [{ source_url: "https://a.example/2", published_at: "2026-12-16", supporting_text: "Quote 2" }], sentiment: "neutral", themes: ["quantum"] },
  ]);
  const insRes = json(run("add-insights", insFile), "add-insights");
  assert.equal(insRes.count, 2);
  assert.equal(insRes.errors.length, 1);
  assert.equal(insRes.errors[0].index, 1);

  const oppFile = write("batch-opp.json", [
    { type: "cfp", name: "Conf A 2027", deadline_type: "submission", registration_deadline: "2027-03-01", official_source: "https://conf-a.example", verified: true, deadline_quote: "Due Mar 1" },
    { type: "cfp", name: "Conf B bad", deadline_type: "submission", verified: true },
  ]);
  const oppRes = json(run("upsert-opportunities", oppFile), "upsert-opportunities");
  assert.equal(oppRes.count, 1);
  assert.equal(oppRes.errors.length, 1);
  assert.equal(oppRes.errors[0].index, 1);

  assert.equal(run("add-insights", write("obj.json", {})).status, 1, "non-array rejected");
  assert.equal(run("upsert-opportunities", write("obj2.json", {})).status, 1, "non-array rejected");
});

test("state, mark and mark-reminded persist idempotency flags and last_search", () => {
  const { run } = fresh();
  const initial = json(run("state"), "state");
  assert.deepEqual(initial.today, {});
  assert.deepEqual(initial.flags, {});
  assert.equal(initial.last_search, null);

  json(run("mark", "asked_go"), "mark asked_go");
  json(run("mark", "brief_sent", "--daily"), "mark brief_sent");
  json(run("mark", "--last-search", "2026-12-16"), "mark last-search");
  json(run("mark-reminded", "OPP-001", "14"), "mark-reminded 14");
  json(run("mark-reminded", "OPP-001", "7"), "mark-reminded 7");
  json(run("mark-reminded", "OPP-001", "14"), "mark-reminded 14 dup");

  const after = json(run("state"), "state");
  assert.ok(after.flags.asked_go);
  assert.ok(after.today.brief_sent);
  assert.equal(after.last_search, "2026-12-16");
  assert.deepEqual(after.reminded["OPP-001"], [14, 7]);

  assert.equal(run("mark").status, 1, "mark needs key or --last-search");
  assert.equal(run("mark-reminded", "OPP-001").status, 1, "mark-reminded needs days");
});

test("render-card builds 9:16 Swiss Tech Dossier HTML with FPT Orange default, escapes HTML, and handles fallback", () => {
  const { dir, run, write } = fresh();
  const spec = write("card.json", {
    headline: "FPT RA MẮT VIỆN QACI <script>x</script>",
    data: [{ label: "CAM KẾT", value: "100 triệu USD", bar_pct: 100 }],
    tags: ["AI", "QUANTUM"],
    quote: "Bước tiến chiến lược vào công nghệ lõi.",
    body: "Tập đoàn FPT thành lập Viện Nghiên cứu AI Lượng tử và An ninh mạng QACI với cam kết đầu tư 100 triệu USD.",
    next: "HỘI NGHỊ ICML 2027",
    page: "P. 01 / 04",
    date: "17.12.2026",
    image_credit: "FPT",
    source: "fpt.com",
  });
  const res = json(run("render-card", spec, "--out", "content/card.html"), "render-card");
  assert.equal(res.format, "html");
  const html = readFileSync(join(dir, "content/card.html"), "utf8");
  assert.ok(html.includes("--accent:#F37021"), "defaults to official FPT Orange");
  assert.ok(html.includes("[01 // BRIEFING]") && html.includes("[02 // DỮ LIỆU]") && html.includes("[03 // TÓM TẮT]"));
  assert.ok(html.includes("QACI") && html.includes("FPT CORPORATION"));
  assert.ok(html.includes("width:1080px;height:1920px"), "9:16 canvas");
  assert.ok(html.includes("aspect-ratio:16/9"), "16:9 media frame");
  assert.ok(html.includes("FIG.01"), "figure label");
  assert.ok(!/<script/i.test(html), "script tags escaped");
  assert.ok(html.includes("TIẾP THEO → HỘI NGHỊ ICML 2027") && html.includes("P. 01 / 04"));
  assert.ok(html.includes("100 triệu USD") && html.includes("NGUỒN: fpt.com"));

  assert.equal(run("render-card", spec).status, 1, "missing --out fails");
  assert.equal(run("render-card", write("bad-card.json", {}), "--out", "x.html").status, 1, "missing headline fails");
});

test("sources includes social_accounts watchlist and source-add accepts type social", () => {
  const { run, write } = fresh();
  const map = json(run("sources"), "sources");
  assert.ok(Array.isArray(map.social_accounts) && map.social_accounts.length >= 25, "default watchlist populated");
  const handles = new Set(map.social_accounts.map((a) => a.handle));
  for (const h of ["sama", "elonmusk", "thsottiaux", "poteto", "karpathy", "emollick", "simonw"]) {
    assert.ok(handles.has(h), `watchlist includes @${h}`);
  }
  const qMap = json(run("sources", "--areas", "quantum"), "sources quantum");
  assert.ok(qMap.social_accounts.some((a) => a.handle === "preskill") && !qMap.social_accounts.some((a) => a.handle === "sama"));

  const added = json(run("source-add", write("soc.json", {
    type: "social", id: "x-tibo-maker", name: "Tibo Maker", handle: "@tibo_maker", areas: ["ai"],
  })), "source-add social");
  assert.equal(added.created, true);
  const after = json(run("sources"), "sources after");
  const found = after.social_accounts.find((a) => a.id === "x-tibo-maker");
  assert.equal(found.handle, "tibo_maker", "leading @ stripped");
  assert.equal(found.url, "https://x.com/tibo_maker", "default x.com URL populated");

  assert.equal(run("source-add", write("bad-soc.json", { type: "social", id: "x-bad", name: "Bad", handle: "bad handle", areas: ["ai"] })).status, 1);
});

test("upsert-opportunities keeps multi-deadline events on the same official_source separate", () => {
  const { run, write } = fresh();
  const res = json(run("upsert-opportunities", write("multi.json", [
    { type: "conference", name: "IJCAI 2027 abstract", deadline_type: "submission", registration_deadline: "2027-01-04", official_source: "https://2027.ijcai.org/", verified: false },
    { type: "conference", name: "IJCAI 2027 paper", deadline_type: "submission", registration_deadline: "2027-01-11", official_source: "https://2027.ijcai.org/", verified: false },
  ])), "upsert multi");
  assert.equal(res.count, 2);
  assert.equal(res.results[0].created, true);
  assert.equal(res.results[1].created, true);
  assert.notEqual(res.results[0].opportunity_id, res.results[1].opportunity_id, "abstract and paper stay distinct items");
});

test("papers-rank drops noisy low-star repos and ranks high-upvote HF papers above low-star repos", () => {
  const { run, write } = fresh();
  write("raw/hf-1.json", [
    { paper: { id: "2612.22573", title: "360-JEPA: Latent Prediction", summary: "A machine learning world model.", upvotes: 244, publishedAt: `${TZ_DAY(-1)}T10:00:00Z` } },
  ]);
  write("raw/github-1.json", { items: [
    { full_name: "student/tiny-repo", html_url: "https://github.com/student/tiny-repo", owner: { login: "student" }, description: "machine learning computer vision project", stargazers_count: 2, created_at: `${TZ_DAY(-1)}T00:00:00Z` },
    { full_name: "dev/small-repo", html_url: "https://github.com/dev/small-repo", owner: { login: "dev" }, description: "machine learning computer vision demo", stargazers_count: 8, created_at: `${TZ_DAY(-1)}T00:00:00Z` },
  ] });
  const res = ok(run("papers-rank", "raw", "--topics", "machine learning,computer vision", "--limit", "5"));
  assert.ok(!res.items.some((i) => i.title === "student/tiny-repo"), "standalone repo < 5 stars dropped");
  assert.equal(res.items[0].arxiv_id, "2612.22573", "244-upvote HF paper ranks above 8-star repo with 2 topic hits");
});

test("render-report embeds cards strip as pure CSS with zero scripts and no external image URLs", () => {
  const { dir, run, write } = fresh();
  const spec = write("rep-cards.json", {
    title: "Dashboard with Cards",
    cards: [
      { kicker: "[01 // BRIEFING]", headline: "TIN NỔI BẬT", image: "https://external.example/pic.jpg", data: [{ label: "MỐC", value: "2027" }], quote: "Câu chốt.", body: "Nội dung ngắn.", source: "fpt.com" },
    ],
  });
  const res = json(run("render-report", spec, "--out", "digest/dash.html"), "render-report cards");
  assert.ok(res.sections.includes("cards"));
  const html = readFileSync(join(dir, "digest/dash.html"), "utf8");
  assert.ok(html.includes('class="nc-strip"') && html.includes("TIN NỔI BẬT"));
  assert.ok(!/<script|src="http/i.test(html), "stays offline and script-free");
});
