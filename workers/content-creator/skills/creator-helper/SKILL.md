---
name: creator-helper
title: Install the content helper (cc.mjs)
description: The exact source of content/cc.mjs, which logs jobs, assets, cost and the owner's change requests, computes the reports, prints the fixed change taps and measures a text's voice; save the block whole when the script is missing or not cc v3.
triggers: cc.mjs missing, install cc.mjs, content helper, helper script, cc version, save cc.mjs
tags: helper, scripts, content
license: Unspecified
author: QACI Duo
---

# Install the content helper (cc.mjs)

Every run that logs or reports starts with `node content/cc.mjs version`. When the file is missing, or the version is not `cc v3`, nothing is logged or reported until the script is back.

## When to use
- `content/cc.mjs` is missing, or `version` does not print `{"version":"cc v3"}` (an older `cc v1` or `cc v2` included).
- **Not for:** reading or changing the logs by hand.

## Inputs
| Input | Required | Default |
|---|---|---|
| None | | |

## Procedure
1. Save the block under *Script* exactly as written to `content/cc.mjs` (create the folder), over any older copy; the logs stay as they are. Do not reformat or edit it.
2. Run `node content/cc.mjs version` in the foreground with a 60-second limit; expect `{"version":"cc v3"}`.
   *Check:* any other answer: save the block again once; still wrong: tell the owner in one line and stop logging.
3. A line in `shift.md` that names an older version: change it to `cc v3`.
4. Commands (one per call, in the foreground with a 60-second limit; a call moved to the background: wait for it before replying; each prints one JSON line; a bad call prints `{"error": "..."}` and exits 1):
   - `job --brief <id> --status <backlog|researching|producing|qa|pending_review|changes_requested|approved|handed_off|feedback|closed|rejected|cancelled|paused|failed> [--deadline YYYY-MM-DD] [--note "<why>"]`
   - `asset --brief <id> --asset <slug> --type <text|image|video|audio> --version <n> --status <draft|pending_review|approved|changes_requested|rejected|delivered> [--file <path>] [--by <who>] [--channel <slug>] [--topic <slug>] [--message "<main message>"] [--angle "<angle>"] [--reader "<who>"]`; a text draft carries the last five, its meaning for `dedupe`.
   - `dedupe --channel <slug> --topic <slug> --message "<main message>" [--brief <own id>] [--days 180]`, or `dedupe --brief <id> --asset <slug> [--part A|B]` for a saved draft: `nearest`, earlier texts closest in words; `recent`, the channel's 5 newest with opening and closing lines; for a draft also `copied`. Words only: whether the meaning repeats is yours to judge (skill `content-direction`).
   - `log-usage --brief <id> [--asset <slug>] --tool <name> --unit <tokens|images|video_seconds|characters|calls> --units <n> [--cost <USD>] [--rework]`
   - `tags [--kind text|image]`: the fixed change taps, each a `tag` and the `label` the owner sees.
   - `feedback --brief <id> --asset <slug> --version <n> --channel <slug> --tag <tag> [--decision change|reject] [--text "<owner's words>"]`: one change request or rejection; `khac` for free text that fits no tap.
   - `feedback-summary [--days 90]`: change requests by channel and tag; `repeated` lists those seen in 3 or more jobs.
   - `voice-stats --file <path> [--part A|B] [--against brand/bai-mau.md] [--ignore "<phrase>|<phrase>"]`: words, sentence length, emoji per 100 words, hashtags, opening (question, number, other), forms of address; with `--against`, runs of 8 or more words copied from the samples (`--ignore`: names and slogans). A header ending in a `---` line and the source list are not measured.
   - `status [--brief <id>]`
   - `report [--day YYYY-MM-DD | --week YYYY-Www | --month YYYY-MM] [--budget-day <USD>] [--budget-month <USD>]`: also `review` with `first_time_approval`, `avg_change_rounds` and `top_change_tags`.
5. Logs are `log/jobs.jsonl`, `log/assets.jsonl`, `log/usage.jsonl`, `log/feedback.jsonl`, add only; `log/actions.md` stays the owner-readable log.

## Output
```
content/cc.mjs đã lưu, phiên bản cc v3
Đã kiểm: node content/cc.mjs version trả {"version":"cc v3"}
```

## Quality checklist
- [ ] The saved file prints `cc v3`.

## Guardrails
**Never:** edit the script, the jsonl logs by hand, or run a copy that fails the version check.
**Ask first:** nothing; the script only reads and appends local files.

## Example
**Request:** (`node content/cc.mjs version` prints `{"version":"cc v1"}`.)
**Response outline:** saves the block over the old file, version prints `cc v3`, the run continues.

## Script

```js
// content-creator-script cc v3 - helper for the Content Creator's logs (jobs, assets, cost, owner feedback),
// its reports, the fixed change taps and a voice measure.
// Run from workerFilesFolder: node content/cc.mjs <command> [--flag value ...]. Prints one JSON object and exits 0;
// on bad input prints {"error": "..."} and exits 1. Node built-ins only; it never touches the network.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";

const VERSION = "cc v3";
const TZ = "Asia/Ho_Chi_Minh";
const LOG = { jobs: "log/jobs.jsonl", assets: "log/assets.jsonl", usage: "log/usage.jsonl", feedback: "log/feedback.jsonl" };
const JOB = ["backlog", "researching", "producing", "qa", "pending_review", "changes_requested", "approved", "handed_off", "feedback", "closed", "rejected", "cancelled", "paused", "failed"];
const OPEN = new Set(["backlog", "researching", "producing", "qa", "pending_review", "changes_requested", "paused"]);
const ASSET = ["draft", "pending_review", "approved", "changes_requested", "rejected", "delivered"];
const UNITS = ["tokens", "images", "video_seconds", "characters", "calls"];
const TAGS = {
  text: { "mo-bai": "Đổi mở bài", ngan: "Ngắn hơn", dai: "Dài và sâu hơn", "de-doc": "Dễ đọc hơn", giong: "Đổi giọng", "vi-du": "Thêm ví dụ", y: "Sai hoặc thiếu ý" },
  image: { "bo-cuc": "Đổi bố cục", mau: "Đổi màu", "chu-anh": "Sửa chữ trên ảnh", "chu-the": "Đổi chủ thể", huong: "Hướng khác" },
};
const LABEL = { ...TAGS.text, ...TAGS.image, khac: "Khác" };
const SWITCHES = new Set(["rework"]);
const ADDRESS = ["mình", "chúng mình", "chúng tôi", "bạn", "các bạn", "anh chị", "quý vị", "we", "you"];

class Bad extends Error {}
const bad = (m) => { throw new Bad(m); };
const day = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
const slug = (v, name) => (/^[a-z0-9][a-z0-9-]{0,63}$/.test(v ?? "") ? v : bad(`--${name} must be a lowercase slug`));
const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

function args(list) {
  const out = {};
  for (let i = 0; i < list.length; i++) {
    if (!list[i].startsWith("--")) bad(`unexpected ${list[i]}`);
    const key = list[i].slice(2);
    const flag = list[i + 1] === undefined || list[i + 1].startsWith("--");
    if (flag && !SWITCHES.has(key)) bad(`--${key} needs a value`);
    out[key] = flag ? true : list[++i];
  }
  return out;
}

function read(path) {
  if (!existsSync(path)) return [];
  return readFileSync(path, "utf8").split("\n").filter(Boolean).flatMap((line) => {
    try { return [JSON.parse(line)]; } catch { return []; }
  });
}

function add(path, row) {
  mkdirSync("log", { recursive: true });
  appendFileSync(path, `${JSON.stringify({ ts: new Date().toISOString(), ...row })}\n`);
  return row;
}

const latest = (rows, key) => {
  const map = new Map();
  for (const row of rows) map.set(key(row), row);
  return map;
};

function period(a) {
  if (typeof a.day === "string") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(a.day)) bad("--day is YYYY-MM-DD");
    return { label: a.day, from: a.day, to: a.day };
  }
  if (typeof a.week === "string") {
    const m = /^(\d{4})-W(\d{2})$/.exec(a.week) ?? bad("--week is YYYY-Www");
    const jan4 = new Date(Date.UTC(+m[1], 0, 4));
    const monday = new Date(jan4.getTime() - ((jan4.getUTCDay() + 6) % 7) * 864e5 + (+m[2] - 1) * 7 * 864e5);
    const iso = (d) => d.toISOString().slice(0, 10);
    return { label: a.week, from: iso(monday), to: iso(new Date(monday.getTime() + 6 * 864e5)) };
  }
  if (typeof a.month === "string") {
    if (!/^\d{4}-\d{2}$/.test(a.month)) bad("--month is YYYY-MM");
    const last = new Date(Date.UTC(+a.month.slice(0, 4), +a.month.slice(5, 7), 0)).getUTCDate();
    return { label: a.month, from: `${a.month}-01`, to: `${a.month}-${String(last).padStart(2, "0")}` };
  }
  const today = day();
  return { label: today, from: today, to: today };
}

const inside = (row, p) => { const d = day(new Date(row.ts)); return d >= p.from && d <= p.to; };
const sum = (rows, key) => rows.reduce((acc, row) => {
  const k = key(row) ?? "unknown";
  acc[k] = Math.round(((acc[k] ?? 0) + (Number(row.cost_usd) || 0)) * 10000) / 10000;
  return acc;
}, {});

/** Approvals in the period: how many came without a change request first, and the change rounds before them. */
function review(assets, feedback, p) {
  const firstApproval = new Map();
  for (const r of assets) {
    const key = `${r.brief}/${r.asset}`;
    if (r.status === "approved" && !firstApproval.has(key)) firstApproval.set(key, r.ts);
  }
  const approved = [...firstApproval].filter(([, ts]) => inside({ ts }, p));
  let firstTime = 0, rounds = 0;
  for (const [key, ts] of approved) {
    const changes = assets.filter((r) => `${r.brief}/${r.asset}` === key && r.status === "changes_requested" && r.ts < ts).length;
    if (changes === 0) firstTime += 1;
    rounds += changes;
  }
  const tags = {};
  for (const r of feedback.filter((row) => inside(row, p) && row.tag !== "khac")) tags[r.tag] = (tags[r.tag] ?? 0) + 1;
  return {
    approved: approved.length,
    approved_first_time: firstTime,
    first_time_approval: approved.length ? round(firstTime / approved.length) : null,
    avg_change_rounds: approved.length ? round(rounds / approved.length) : null,
    top_change_tags: Object.entries(tags).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([tag, count]) => ({ tag, label: LABEL[tag] ?? tag, count })),
  };
}

function report(a) {
  const p = period(a);
  const jobs = read(LOG.jobs), assets = read(LOG.assets), usage = read(LOG.usage), feedback = read(LOG.feedback);
  const lastJob = latest(jobs, (r) => r.brief);
  const lastAsset = latest(assets, (r) => `${r.brief}/${r.asset}`);
  const assetType = new Map(assets.map((r) => [`${r.brief}/${r.asset}`, r.type]));
  const byStatus = {};
  for (const r of lastJob.values()) byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;
  const assetEvents = assets.filter((r) => inside(r, p));
  const count = (s) => new Set(assetEvents.filter((r) => r.status === s).map((r) => `${r.brief}/${r.asset}`)).size;
  const soon = new Date(Date.parse(`${p.to}T00:00:00Z`) + 864e5).toISOString().slice(0, 10);
  const atRisk = [...lastJob.values()].filter((r) => OPEN.has(r.status) && r.deadline && r.deadline <= soon).map((r) => ({ brief: r.brief, status: r.status, deadline: r.deadline }));
  const failures = jobs.filter((r) => inside(r, p) && r.status === "failed").map((r) => ({ brief: r.brief, note: r.note ?? "chưa ghi lý do" }));
  const spent = usage.filter((r) => inside(r, p));
  const month = usage.filter((r) => day(new Date(r.ts)).slice(0, 7) === p.to.slice(0, 7));
  const total = (rows) => Math.round(rows.reduce((s, r) => s + (Number(r.cost_usd) || 0), 0) * 10000) / 10000;
  const unknownCost = spent.filter((r) => r.cost_usd === undefined || r.cost_usd === null).length;
  const listed = [...lastAsset.values()].filter((r) => ["approved", "delivered"].includes(r.status)).map((r) => ({
    brief: r.brief, asset: r.asset, type: r.type, version: r.version, status: r.status, file: r.file ?? null,
    file_exists: r.file ? existsSync(r.file) : false,
  }));
  const budget = (name, used) => (a[name] === undefined ? "not measured" : { limit: Number(a[name]), used, over: used > Number(a[name]) });
  return {
    period: p,
    jobs: { total: lastJob.size, by_status: byStatus, at_risk: atRisk, failures },
    assets: { drafted: count("draft"), sent_for_review: count("pending_review"), approved: count("approved"), changes_requested: count("changes_requested"), rejected: count("rejected"), delivered: count("delivered") },
    review: review(assets, feedback, p),
    cost_usd: {
      period: total(spent), month_to_date: total(month), rows_without_cost: unknownCost,
      by_brief: sum(spent, (r) => r.brief), by_tool: sum(spent, (r) => r.tool), by_asset_type: sum(spent, (r) => assetType.get(`${r.brief}/${r.asset}`)),
      budget_day: budget("budget-day", total(usage.filter((r) => day(new Date(r.ts)) === p.to))), budget_month: budget("budget-month", total(month)),
    },
    asset_list: listed,
    missing_files: listed.filter((r) => !r.file_exists).map((r) => `${r.brief}/${r.asset}`),
  };
}

/** The owner's change requests grouped by channel and tag; `repeated` lists those seen in 3 or more jobs. */
function feedbackSummary(a) {
  const days = a.days === undefined ? 90 : Number(a.days);
  if (!(days >= 1)) bad("--days is a number from 1");
  const since = day(new Date(Date.now() - days * 864e5));
  const groups = new Map();
  for (const r of read(LOG.feedback)) {
    if (r.tag === "khac" || day(new Date(r.ts)) < since) continue;
    const key = `${r.channel}|${r.tag}`;
    const g = groups.get(key) ?? { channel: r.channel, tag: r.tag, label: LABEL[r.tag] ?? r.tag, count: 0, jobs: new Set(), first: day(new Date(r.ts)), last: "", words: [] };
    g.count += 1;
    g.jobs.add(r.brief);
    g.last = day(new Date(r.ts));
    if (r.text) g.words.push(r.text);
    groups.set(key, g);
  }
  const counts = [...groups.values()].map((g) => ({ ...g, jobs: g.jobs.size, words: g.words.slice(-3) })).sort((x, y) => y.jobs - x.jobs || y.count - x.count);
  return { since, counts, repeated: counts.filter((g) => g.jobs >= 3) };
}

/** The post's own words: drops a header that ends with a `---` line, `## A`/`## B` other than --part, and the source list. */
function body(path, part) {
  if (!existsSync(path)) bad(`no file ${path}`);
  let lines = readFileSync(path, "utf8").replace(/\r/g, "").split("\n");
  const rule = lines.slice(0, 8).findIndex((l) => l.trim() === "---");
  if (rule >= 0) lines = lines.slice(rule + 1);
  if (part !== undefined) {
    const start = lines.findIndex((l) => l.trim() === `## ${part}`);
    if (start < 0) bad(`no "## ${part}" in ${path}`);
    const end = lines.findIndex((l, i) => i > start && /^##\s/.test(l));
    lines = lines.slice(start + 1, end < 0 ? undefined : end);
  }
  const stop = lines.findIndex((l) => /^(Nguồn|Sources?)\s*:/i.test(l.trim()));
  if (stop >= 0) lines = lines.slice(0, stop);
  return lines.filter((l) => !/^#{1,6}\s/.test(l)).join("\n").trim();
}

const words = (t) => t.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
const norm = (t) => words(t.toLowerCase()).map((w) => w.replace(/[^\p{L}\p{N}]/gu, "")).filter(Boolean);

function voiceStats(a) {
  if (typeof a.file !== "string") bad("--file is required");
  const text = body(a.file, typeof a.part === "string" ? a.part : undefined);
  const w = words(text);
  if (w.length === 0) bad(`no text to measure in ${a.file}`);
  const sentences = text.split(/[.!?…]+(?=\s|$)|\n+/).map((s) => s.trim()).filter((s) => words(s).length > 0);
  const lens = sentences.map((s) => words(s).length).sort((x, y) => x - y);
  const first = text.split(/\n+/).map((s) => s.trim()).find(Boolean) ?? "";
  const firstSentence = /^[^.!?…]*[.!?…]?/.exec(first)[0];
  const opening = /\?\s*$/.test(firstSentence) ? "question" : /\d/.test(words(firstSentence).slice(0, 6).join(" ")) ? "number" : "other";
  const lower = ` ${text.toLowerCase()} `;
  const address = {};
  for (const form of ADDRESS) {
    const n = (lower.match(new RegExp(`(?<![\\p{L}])${form}(?![\\p{L}])`, "gu")) ?? []).length;
    if (n) address[form] = n;
  }
  const out = {
    file: a.file, part: a.part ?? null, words: w.length, sentences: sentences.length,
    avg_sentence_words: round(w.length / Math.max(sentences.length, 1), 1),
    median_sentence_words: lens.length % 2 ? lens[(lens.length - 1) / 2] : round((lens[lens.length / 2 - 1] + lens[lens.length / 2]) / 2, 1),
    emoji_per_100_words: round(((text.match(/\p{Extended_Pictographic}/gu) ?? []).length * 100) / w.length, 1),
    hashtags: (text.match(/(^|\s)#[\p{L}\p{N}_]+/gu) ?? []).length,
    exclamations: (text.match(/!/g) ?? []).length,
    opening, address,
  };
  if (typeof a.against === "string") {
    if (!existsSync(a.against)) bad(`no file ${a.against}`);
    out.copied = copiedRuns(text, readFileSync(a.against, "utf8"), a.ignore);
  }
  return out;
}

/** Runs of 8 or more words that `text` shares with `other`. */
function copiedRuns(text, other, skip) {
  const n = 8, mine = norm(text), theirs = norm(other);
  const ignore = typeof skip === "string" ? skip.split("|").map((s) => norm(s).join(" ")).filter(Boolean) : [];
  const grams = new Set();
  for (let i = 0; i + n <= theirs.length; i++) grams.add(theirs.slice(i, i + n).join(" "));
  const hit = mine.map((_, i) => i + n <= mine.length && grams.has(mine.slice(i, i + n).join(" ")));
  const copied = [];
  for (let i = 0; i < mine.length; i++) {
    if (!hit[i]) continue;
    let end = i;
    while (end + 1 < mine.length && hit[end + 1]) end += 1;
    const span = mine.slice(i, end + n).join(" ");
    if (!ignore.some((s) => s.includes(span))) copied.push({ words: end + n - i, text: span });
    i = end + n - 1;
  }
  return copied.slice(0, 5);
}

const STOP = new Set("và là của có cho các những một được với trong khi thì mà để này đó từ ở về như cũng đã sẽ không the a an of to in for and is are on with".split(" "));
const bag = (t) => {
  const w = norm(t), m = new Map();
  const put = (k) => m.set(k, (m.get(k) ?? 0) + 1);
  w.forEach((x, i) => { if (!STOP.has(x)) put(x); if (i) put(`${w[i - 1]} ${x}`); });
  return m;
};
const cosine = (x, y) => {
  let dot = 0;
  for (const [k, v] of x) dot += v * (y.get(k) ?? 0);
  const len = (m) => Math.sqrt([...m.values()].reduce((s, v) => s + v * v, 0));
  return dot ? dot / (len(x) * len(y)) : 0;
};

/** Every text asset with its newest state, its stored meaning and, when its file is there, its own words. */
function texts() {
  const all = new Map();
  for (const r of read(LOG.assets)) {
    const key = `${r.brief}/${r.asset}`, old = all.get(key) ?? {};
    const keep = Object.fromEntries(Object.entries(r).filter(([, v]) => v !== undefined && v !== "unknown"));
    all.set(key, { ...old, ...keep });
  }
  return [...all.values()].filter((r) => r.type === "text" && r.status !== "rejected").map((r) => {
    if (!r.file || !existsSync(r.file)) return { ...r, words: "" };
    const header = readFileSync(r.file, "utf8").split("\n", 1)[0].split("·");
    const own = body(r.file);
    const lines = own.split(/\n+/).map((l) => l.trim()).filter((l) => l && !/^#/.test(l));
    const channel = r.channel ?? (header.length >= 3 ? norm(header[1].normalize("NFD").replace(/\p{M}/gu, "").replace(/[đĐ]/g, "d")).join("-") : undefined);
    return { ...r, channel, words: own, opening: lines[0], closing: lines.at(-1) };
  });
}

/** Earlier texts close to a planned message or a saved draft. It compares words; the bot judges the meaning. */
function dedupe(a) {
  const days = a.days === undefined ? 180 : Number(a.days);
  if (!(days >= 1)) bad("--days is a number from 1");
  const list = texts();
  let me = { channel: a.channel, topic: a.topic, message: a.message, angle: a.angle, brief: a.brief }, draft;
  if (a.asset !== undefined) {
    me = list.find((r) => r.brief === a.brief && r.asset === a.asset) ?? bad(`no text asset ${a.brief}/${a.asset}`);
    if (!me.words) bad(`no file for ${a.brief}/${a.asset}`);
    draft = body(me.file, a.part);
  } else if (typeof a.message !== "string") bad("--message is required");
  const since = Date.now() - days * 864e5;
  const others = list.filter((r) => r.brief !== me.brief && Date.parse(r.ts) >= since).sort((x, y) => (x.ts < y.ts ? 1 : -1));
  const meaning = (r) => [r.message, r.angle].filter(Boolean).join(" ") || norm(r.words ?? "").slice(0, 60).join(" ");
  const mine = bag(meaning(me));
  const show = (r) => ({ brief: r.brief, asset: r.asset, channel: r.channel, status: r.status, date: day(new Date(r.ts)), topic: r.topic, message: r.message, angle: r.angle, reader: r.reader, opening: r.opening, closing: r.closing, file: r.file });
  const nearest = others.map((r) => ({ ...show(r), same_topic: !!me.topic && r.topic === me.topic, score: round(cosine(mine, bag(meaning(r)))) }))
    .filter((r) => r.same_topic || r.score >= 0.1)
    .sort((x, y) => y.same_topic - x.same_topic || y.score - x.score).slice(0, 5);
  const recent = others.filter((r) => !me.channel || r.channel === me.channel).slice(0, 5);
  const out = { compared: others.length, nearest, recent: recent.map(show) };
  if (draft !== undefined) {
    out.copied = recent.flatMap((r) => copiedRuns(draft, r.words, a.ignore).map((c) => ({ ...c, from: `${r.brief}/${r.asset}` })));
  }
  return out;
}

function run([command, ...rest]) {
  const a = args(rest);
  switch (command) {
    case "version": return { version: VERSION };
    case "job": {
      if (!JOB.includes(a.status)) bad(`--status is one of ${JOB.join(", ")}`);
      if (a.deadline !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(a.deadline)) bad("--deadline is YYYY-MM-DD");
      const prev = latest(read(LOG.jobs), (r) => r.brief).get(slug(a.brief, "brief"));
      return { logged: add(LOG.jobs, { brief: a.brief, status: a.status, deadline: a.deadline ?? prev?.deadline, note: a.note }) };
    }
    case "asset": {
      if (!ASSET.includes(a.status)) bad(`--status is one of ${ASSET.join(", ")}`);
      if (!/^[1-9]\d*$/.test(a.version ?? "")) bad("--version is a whole number from 1");
      return { logged: add(LOG.assets, { brief: slug(a.brief, "brief"), asset: slug(a.asset, "asset"), type: a.type ?? "unknown", version: +a.version, status: a.status, file: a.file, by: a.by,
        channel: a.channel === undefined ? undefined : slug(a.channel, "channel"), topic: a.topic === undefined ? undefined : slug(a.topic, "topic"), message: a.message, angle: a.angle, reader: a.reader }) };
    }
    case "log-usage": {
      if (!UNITS.includes(a.unit)) bad(`--unit is one of ${UNITS.join(", ")}`);
      const units = Number(a.units);
      if (!(units >= 0)) bad("--units is a number");
      const cost = a.cost === undefined ? undefined : Number(a.cost);
      if (cost !== undefined && !(cost >= 0)) bad("--cost is a number in USD");
      return { logged: add(LOG.usage, { brief: slug(a.brief, "brief"), asset: a.asset, tool: a.tool ?? bad("--tool is required"), unit: a.unit, units, cost_usd: cost, rework: a.rework === true }) };
    }
    case "tags": {
      if (a.kind !== undefined && !TAGS[a.kind]) bad("--kind is text or image");
      const kinds = a.kind === undefined ? ["text", "image"] : [a.kind];
      return { taps: kinds.flatMap((k) => Object.entries(TAGS[k]).map(([tag, label]) => ({ kind: k, tag, label }))), other: { tag: "khac", label: "Khác (gõ)" } };
    }
    case "feedback": {
      if (!LABEL[a.tag]) bad(`--tag is one of ${Object.keys(LABEL).join(", ")}`);
      if (!/^[1-9]\d*$/.test(a.version ?? "")) bad("--version is a whole number from 1");
      const decision = a.decision ?? "change";
      if (!["change", "reject"].includes(decision)) bad("--decision is change or reject");
      return { logged: add(LOG.feedback, { brief: slug(a.brief, "brief"), asset: slug(a.asset, "asset"), version: +a.version, channel: slug(a.channel, "channel"), tag: a.tag, decision, text: typeof a.text === "string" ? a.text : undefined }) };
    }
    case "feedback-summary": return feedbackSummary(a);
    case "voice-stats": return voiceStats(a);
    case "dedupe": return dedupe(a);
    case "status": {
      const jobs = latest(read(LOG.jobs), (r) => r.brief);
      if (a.brief) return { job: jobs.get(a.brief) ?? null, assets: [...latest(read(LOG.assets).filter((r) => r.brief === a.brief), (r) => r.asset).values()] };
      return { open: [...jobs.values()].filter((r) => OPEN.has(r.status)) };
    }
    case "report": return report(a);
    default: bad("command is one of version, job, asset, log-usage, tags, feedback, feedback-summary, voice-stats, dedupe, status, report");
  }
}

try {
  process.stdout.write(`${JSON.stringify(run(process.argv.slice(2)))}\n`);
} catch (error) {
  process.stdout.write(`${JSON.stringify({ error: error instanceof Bad ? error.message : String(error) })}\n`);
  process.exit(1);
}
```
