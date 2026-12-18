---
name: creator-helper
title: Install the content helper (cc.mjs)
description: The exact source of content/cc.mjs, which logs jobs, assets, cost, feedback and insights, computes reports, plans scans, makes previews, templates, tracking links and packages; save it whole when missing or not cc v7.
triggers: cc.mjs missing, install cc.mjs, content helper, helper script, cc version, save cc.mjs
tags: helper, scripts, content
license: Unspecified
author: QACI Duo
---

# Install the content helper (cc.mjs)

Every run that logs or reports starts with `node content/cc.mjs version`. When the file is missing, or the version is not `cc v7`, nothing is logged or reported until the script is back.

## When to use
- `content/cc.mjs` is missing, or `version` does not print `{"version":"cc v7"}` (an older `cc v1` to `cc v6` included). Only this skill names the version; others point here.
- **Not for:** reading or changing the logs by hand.

## Inputs
| Input | Required | Default |
|---|---|---|
| None | | |

## Procedure
1. Save the block under *Script* exactly as written to `content/cc.mjs` (create the folder), over any older copy; the logs stay as they are. Do not reformat or edit it.
2. Run `node content/cc.mjs version` in the foreground with a 60-second limit; expect `{"version":"cc v7"}`.
   *Check:* any other answer: save the block again once; still wrong: tell the owner in one line and stop logging.
3. An older `shift.md` is brought up to date by the `creator-shift` skill, not here.
4. Commands (one per call, in the foreground with a 60-second limit; a call moved to the background: wait for it before replying; each prints one JSON line; a bad call prints `{"error": "..."}` and exits 1):
   - `job --brief <id> --status <backlog|researching|producing|qa|pending_review|changes_requested|approved|handed_off|feedback|closed|rejected|cancelled|paused|failed> [--deadline YYYY-MM-DD] [--note "<why>"] [--series <slug>] [--campaign <id>]`: `--series` and `--campaign` stay on the job once set; `--note` is required for `paused`, `cancelled`, `failed`, `rejected`; a `cancelled` or `closed` job changes only with `--reopen` (the owner reopened it). `job --brief <id> --resume` puts a paused job back to its status before the pause.
   - `asset --brief <id> --asset <slug> --type <text|image|video|audio> --version <n> --status <draft|pending_review|approved|changes_requested|rejected|delivered> [--file <path>] [--by <who>] [--channel <slug>] [--topic <slug>] [--message "<main message>"] [--angle "<angle>"] [--reader "<who>"] [--expert "<who>"] [--form <chu|chuoi-chu|anh-cap|anh-cap-binh-luan|nhieu-anh|video-cap>] [--structure "<text>"] [--intent "<text>"]`; a text draft carries `--channel` to `--reader`, its meaning for `dedupe`; `--expert` (with `approved` only) names who checked the expert content; `--form`, `--structure`, `--intent` are stored when given, and an existing `--file` also stores its `sha256`, so `format-mix` finds one file on two channels.
   - `dedupe --channel <slug> --topic <slug> --message "<main message>" [--brief <own id>] [--days 180]`, or `dedupe --brief <id> --asset <slug> [--part A|B]` for a saved draft: `nearest`, earlier texts closest in words; `recent`, the channel's 5 newest with opening and closing lines; for a draft also `copied`. Words only: whether the meaning repeats is yours to judge (skill `content-direction`).
   - `log-usage --brief <id> [--asset <slug>] --tool <name> --unit <tokens|images|video_seconds|characters|calls> --units <n> [--cost <USD>] [--rework]`
   - `tags [--kind text|image|video]`: the fixed change taps, each a `tag` and the `label` the owner sees.
   - `feedback --brief <id> --asset <slug> --version <n> --channel <slug> --tag <tag> [--decision change|reject] [--text "<owner's words>"]`: one change request or rejection; `khac` for free text that fits no tap.
   - `feedback-summary [--days 90]`: change requests by channel and tag; `repeated` lists those seen in 3 or more jobs.
   - `format-mix [--last <n>] [--channel <slug>]` (default last 10): per channel from `log/assets.jsonl` (newest version of each asset, rejected left out; no channel counts as `chung`): `counts` by form (`khong-ro` when none), `last` (forms, newest first), `max_streak`; `repeat_form` when more than `limit` of a channel's 5 newest posts with a form share one (`limit` from `Đa dạng hình thức: tối đa <n> trong 5 bài gần nhất của một kênh` in `content/rules.md`, else 3); `same_file` when one `sha256` is on 2 or more channels; `flags` names the ones that fired.
   - `voice-stats --file <path> [--part A|B] [--max-chars <n>] [--against brand/bai-mau.md] [--ignore "<phrase>|<phrase>"]`: words, `chars` (Unicode characters of the post text), with `--max-chars` also `max_chars`, `over_limit`, `over_by`; sentence length, emoji per 100 words, hashtags (a `#` word with a letter, after a space or `( [ { " ' . , ; : ! ?`; `top #1` and headings are not), opening (question, number, other), forms of address; with `--against`, runs of 8 or more words copied from the samples (`--ignore`: names and slogans). A header ending in a `---` line and the source list are not measured.
   - `status [--brief <id> | --campaign <id>]`: `open` (jobs to move on) and `paused` (never move them on); `--campaign`: each step's job, `done`, `open`.
   - `report [--day YYYY-MM-DD | --week YYYY-Www | --month YYYY-MM] [--budget-day <USD>] [--budget-month <USD>]`: also `review` with `first_time_approval`, `avg_change_rounds` and `top_change_tags`; `jobs.paused`; `insights` (found by type 1-4, `suppressed`, scans, proposed, accepted, `proposals`: at most 3 ranked new type 1-2, `fyi`, `failed` pages); `format_mix` (what `format-mix` prints); `decisions` from `## Quyết định thiết kế` in `workstreams/content/golden.md` (`ledger`, `material`, counts, `reopen`, `next`: the one to ask today; a missing `D6.chat-lieu` line, or one older than 30 days, comes up as `next` when nothing ranks before it).
   - `insight next [--max-scans <n>] [--max-calls <n>]`: this run's scan unit from `content/insights/watchlist.md` (`origin:<mảng>`, `lang:<mảng>`, `watch`, `seed`, `own` weekly from `## Tác giả của tổ chức`, `peers` monthly from `## Tổ chức tương tự: <tên>` with a `note` and a `write` file, or `none`), its `since` date, the day's `budget` (limits from `content/rules.md`) and `do`: the tool calls to make, arguments filled in. A watched page that failed twice in a row is skipped until it opens.
   - `insight add --url <u> --title "<t>" --loai <1-4> [--pillar "<mảng>"] [--unit <u>] [--query <Qnn>] [--topic <slug>] [--terms "<a>|<b>"] [--published YYYY-MM-DD] [--file <path>] [--source cc|social-listening]`: a same URL returns `duplicate`; a type 1-2 like one the owner rejected (same topic for `lech-mang`, `nguoi-doc`; same site for `doi-thu`, `nguon-kem`; 60 days) or from a `Nguồn không lấy` site returns `suppressed` and is never proposed. `insight set --id <id> --status <proposed|accepted|later|rejected|expired>` (`rejected` needs `--reason`, from `insight reasons`) or `--expanded`. `insight list [--status <s,s>] [--loai <n,n>] [--pillar "<mảng>"] [--since YYYY-MM-DD] [--rank] [--limit <n>]`. `insight done --unit <u> --found <n>` ends a scan. `insight fail --url <u> --reason <403|404|login|paywall|captcha|empty|timeout|other>` logs a page that would not open.
   - `insight score`: per query and source host over 4 weeks, `replace` (queries to swap), `quiet_hosts`, `broken_hosts`, `new_pillar_candidates`, `reopen` (a pillar rejected twice for one reason in 30 days). `insight terms`: `emerging` terms of the last 14 days.
   - `snapshot --url <u> --file <page text>`: stores the page without dates, times and counts; returns `first`, `changed`, `added`, `removed` lines. Text that came back empty or cut returns `compared: false` and keeps the old snapshot.
   - `preview --brief <id> [--asset <slug>] [--approved]`: writes `content/<id>/preview.html` (with `--approved`: `package.html`, approved versions only), one card per asset, images inline, `## A` and `## B` side by side, blocks changed since the last version marked, sentences `kiến thức nền` in `claims.md` tinted (drafts only), claim counts and the brief's assumptions; with `--approved`, the `## Phân phối` of `package.md` too (it lists each asset's `form`, `structure` and `intent` when logged); no JavaScript. `preview --file <path.md> [--out <path.html>]`: one text. `preview --brand`: writes `brand/brand-book.html` from `brand/brand.md` (voice, terms, colour swatches with contrast on white and black, fonts with a Vietnamese sample, logo, image style, confirmed facts; a missing section reads "Chưa có"); no JavaScript. Returns `file` and `images.linked` (images not inlined: attach them too).
   - `series next [--date YYYY-MM-DD]`: from `## Series:` in `content/plan.md` (cadence `<n>/tuần` or `<n>/tháng`), the series furthest behind this week or month, counted from jobs logged with `--series`, with its first `Tập tới` and a `recipe` (`[{channel, form}]`) from its block in `content/chien-thuat-dang-bai.md`, else its `Hình thức theo kênh` line in `content/plan.md`, else `[]`; `series: none` with `reason` when there is no series or all are on cadence.
   - `template <plan|rules|brief|campaign|chat-lieu|interview|quy-uoc-kenh|chien-thuat-dang-bai>`: the file's template as `text`; write it, then fill it in.
   - `contrast-check --pair "<fg>,<bg>" [--pair "<fg>,<bg>" …]` (or `--pairs "<fg>,<bg>;<fg>,<bg>"`): colours `#RGB` or `#RRGGBB`; per pair `ratio` (WCAG 2.2), `aa_text` (4.5), `aa_large` (3), `aaa_text` (7).
   - `link --url <https://…> --campaign <id> --source <channel> --content <asset> [--medium <m>] [--brief <id>]`: the link with UTM tags, other parameters kept; with `--brief` it is logged for `package`.
   - `package --brief <id> [--note "<rights, AI label, video job>"]`: writes `content/<id>/package.md` from the approved assets (list, messages, claims, `## Phân phối` with readers, versions, tracking links, the posting time from `content/rules.md`, else "theo lịch của Marketer", and per asset the channel, form, structure and intent when logged). Refuses when the brief names an expert reviewer and a text asset has no `--expert`.
5. Logs are `log/jobs.jsonl`, `log/assets.jsonl`, `log/usage.jsonl`, `log/feedback.jsonl`, `log/insights.jsonl`, `log/links.jsonl`, add only; snapshots in `content/insights/snapshots/`; `log/actions.md` stays the owner-readable log.

## Output
```
content/cc.mjs đã lưu, phiên bản cc v7
Đã kiểm: node content/cc.mjs version trả {"version":"cc v7"}
```

## Quality checklist
- [ ] The saved file prints `cc v7`.

## Guardrails
**Never:** edit the script, the jsonl logs by hand, or run a copy that fails the version check.
**Ask first:** nothing; the script only reads and appends local files.

## Example
**Request:** (`node content/cc.mjs version` prints `{"version":"cc v6"}`.)
**Response outline:** saves the block over the old file, version prints `cc v7`, the run continues.

## Script

```js
// content-creator-script cc v7 - helper for the Content Creator's logs (jobs, assets, cost, owner feedback, insights),
// its reports, the fixed change taps, a voice measure, the insight scan plan, page snapshots, the HTML preview,
// the series due and its recipe, file templates, the format mix, colour contrast, tracking links and the package file.
// Run from workerFilesFolder: node content/cc.mjs <command> [--flag value ...]. Prints one JSON object and exits 0;
// on bad input prints {"error": "..."} and exits 1. Node built-ins only; it never touches the network.
import { appendFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

const VERSION = "cc v7";
const TZ = "Asia/Ho_Chi_Minh";
const LOG = { jobs: "log/jobs.jsonl", assets: "log/assets.jsonl", usage: "log/usage.jsonl", feedback: "log/feedback.jsonl", insights: "log/insights.jsonl", links: "log/links.jsonl" };
const JOB = ["backlog", "researching", "producing", "qa", "pending_review", "changes_requested", "approved", "handed_off", "feedback", "closed", "rejected", "cancelled", "paused", "failed"];
const OPEN = new Set(["backlog", "researching", "producing", "qa", "pending_review", "changes_requested"]);
const NEEDS_NOTE = new Set(["paused", "cancelled", "failed", "rejected"]);
const FINAL = new Set(["cancelled", "closed"]);
const PICKS = ["proposed", "accepted", "later", "rejected", "expired"];
const ASSET = ["draft", "pending_review", "approved", "changes_requested", "rejected", "delivered"];
const UNITS = ["tokens", "images", "video_seconds", "characters", "calls"];
const TAGS = {
  text: { "mo-bai": "Đổi mở bài", ngan: "Ngắn hơn", dai: "Dài và sâu hơn", "de-doc": "Dễ đọc hơn", giong: "Đổi giọng", "vi-du": "Thêm ví dụ", y: "Sai hoặc thiếu ý" },
  image: { "bo-cuc": "Đổi bố cục", mau: "Đổi màu", "chu-anh": "Sửa chữ trên ảnh", "chu-the": "Đổi chủ thể", huong: "Hướng khác", "chu-kho-doc": "Chữ khó đọc", "khong-hop": "Hình không hợp ý bài" },
  video: { "mo-dau": "Mở đầu yếu", nhip: "Chậm, dài", "bang-chung": "Thiếu bằng chứng", loi: "Lời đọc khó nghe", chu: "Chữ trên màn hình" },
};
const LABEL = { ...TAGS.text, ...TAGS.image, ...TAGS.video, khac: "Khác" };
const SWITCHES = new Set(["rework", "resume", "reopen", "expanded", "approved", "rank", "brand"]);
const FORMS = ["chu", "chuoi-chu", "anh-cap", "anh-cap-binh-luan", "nhieu-anh", "video-cap"];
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
    const value = flag ? true : list[++i];
    if (key === "pair") (out.pair ??= []).push(value);
    else out[key] = value;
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
  const paused = [...lastJob.values()].filter((r) => r.status === "paused").map((r) => ({ brief: r.brief, since: day(new Date(r.ts)), deadline: r.deadline, note: r.note }));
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
    jobs: { total: lastJob.size, by_status: byStatus, at_risk: atRisk, failures, paused },
    insights: insightCounts(p),
    decisions: decisions(),
    format_mix: formatMix({}),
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

/** A hashtag starts the text or follows a space or an opening or sentence mark; its word has a letter (so "top #1" is not one). */
const hashtagCount = (t) => [...t.matchAll(/(?<=^|[\s(\[{"'“‘.,;:!?—–])#([\p{L}\p{N}_]+)/gmu)].filter((m) => /\p{L}/u.test(m[1])).length;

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
    chars: [...text].length,
    hashtags: hashtagCount(text),
    exclamations: (text.match(/!/g) ?? []).length,
    opening, address,
  };
  if (a["max-chars"] !== undefined) {
    if (!/^[1-9]\d*$/.test(a["max-chars"])) bad("--max-chars is a whole number from 1");
    const max = Number(a["max-chars"]);
    Object.assign(out, { max_chars: max, over_limit: out.chars > max, over_by: Math.max(out.chars - max, 0) });
  }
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

/* ---------- Insights: the watchlist, the scan plan, the insight log and page snapshots ---------- */
const WATCHLIST = "content/insights/watchlist.md";
const SNAPS = "content/insights/snapshots";
const DAYS = (n) => day(new Date(Date.now() - n * 864e5));
const REASONS = { "lech-mang": "Lệch mảng", "nguoi-doc": "Người đọc không cần", giong: "Không hợp giọng brand", "nguon-kem": "Nguồn kém", "doi-thu": "Đối thủ hoặc quảng cáo", cu: "Đã cũ" };
const FAILS = ["403", "404", "login", "paywall", "captcha", "empty", "timeout", "other"];

/** Pillars of content/insights/watchlist.md: `## Mảng: <name>` with origin domains, watched pages, queries and excluded sources. */
function watchlist() {
  if (!existsSync(WATCHLIST)) bad(`no ${WATCHLIST}; open skill insight-sources first`);
  const pillars = [];
  let cur;
  for (const raw of readFileSync(WATCHLIST, "utf8").split("\n")) {
    const line = raw.trim();
    const head = /^##\s+(?:Mảng|Pillar)\s*:\s*(.+)$/i.exec(line);
    if (head) { cur = { name: head[1].trim(), domains: [], pages: [], queries: [], excluded: [] }; pillars.push(cur); continue; }
    if (/^##\s/.test(line)) { cur = undefined; continue; }
    if (!cur) continue;
    const item = /^-\s*([^:]+):\s*(.+)$/.exec(line);
    if (!item) continue;
    const key = item[1].trim().toLowerCase(), value = item[2].trim();
    const hosts = () => value.split(",").map((d) => d.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "")).filter(Boolean);
    if (/^(nguồn gốc|origins?)$/.test(key)) cur.domains.push(...hosts());
    else if (/^(nguồn không lấy|excluded sources?)$/.test(key)) cur.excluded.push(...hosts());
    else if (/^(trang theo dõi|watch(ed)? pages?)$/.test(key)) {
      const [url, why = "", every = "tuần"] = value.split("·").map((x) => x.trim());
      if (/^https?:\/\//.test(url)) cur.pages.push({ url, why, every: /ngày|day/i.test(every) ? 1 : 7 });
    } else if (/^(truy vấn|quer(y|ies))$/.test(key)) {
      for (const m of value.matchAll(/(Q\d+)\s+([a-z]{2})\s+"([^"]+)"/g)) cur.queries.push({ id: m[1], lang: m[2], text: m[3] });
    }
  }
  if (!pillars.length) bad(`${WATCHLIST} has no "## Mảng: <name>" section`);
  return pillars;
}
/** `## Tác giả của tổ chức` (`- Tác giả: a, b`, `- Tổ chức: x`) and `## Tổ chức tương tự: <name>` (`- Trang tin: <url>`). */
function watchExtras() {
  const out = { authors: [], org: undefined, peers: [] };
  let sec;
  for (const raw of readFileSync(WATCHLIST, "utf8").split("\n")) {
    const line = raw.trim();
    if (/^##\s/.test(line)) {
      const peer = /^##\s+Tổ chức tương tự\s*:\s*(.+)$/i.exec(line);
      sec = /^##\s+Tác giả của tổ chức/i.test(line) ? "own" : peer ? "peer" : undefined;
      if (peer) out.peers.push({ name: peer[1].trim(), pages: [] });
      continue;
    }
    const item = sec && /^-\s*([^:]+):\s*(.+)$/.exec(line);
    if (!item) continue;
    const key = item[1].trim().toLowerCase(), value = item[2].trim();
    if (sec === "own" && key === "tác giả") out.authors.push(...value.split(",").map((x) => x.trim()).filter(Boolean));
    else if (sec === "own" && key === "tổ chức") out.org = value;
    else if (sec === "peer" && key === "trang tin" && /^https:\/\//.test(value)) out.peers.at(-1).pages.push(value);
  }
  return out;
}
const excludedHosts = () => (existsSync(WATCHLIST) ? new Set(watchlist().flatMap((p) => p.excluded)) : new Set());

/** Daily limits from content/rules.md: "Tìm insight: tối đa <n> lượt quét, <m> lượt gọi Exa mỗi ngày". */
function limits(a) {
  const rules = existsSync("content/rules.md") ? readFileSync("content/rules.md", "utf8") : "";
  const m = /Tìm insight[^\n]*?(\d+)\s*lượt quét[^\n]*?(\d+)\s*lượt gọi Exa/i.exec(rules);
  return { scans: Number(a["max-scans"] ?? m?.[1] ?? 6), calls: Number(a["max-calls"] ?? m?.[2] ?? 30) };
}

const cleanUrl = (u) => {
  let x;
  try { x = new URL(u); } catch { bad(`--url is not a URL: ${u}`); }
  x.hash = "";
  for (const k of [...x.searchParams.keys()]) if (/^(utm_|fbclid|gclid)/.test(k)) x.searchParams.delete(k);
  return `${x.protocol}//${x.host.toLowerCase().replace(/^www\./, "")}${x.pathname.replace(/\/+$/, "")}${x.search}`;
};
const idOf = (u) => createHash("sha1").update(cleanUrl(u)).digest("hex").slice(0, 10);
const hostOf = (u) => { try { return new URL(u).host.toLowerCase().replace(/^www\./, ""); } catch { return undefined; } };

/** Every insight with its newest state (kind "insight" rows merged with later "set" rows). */
function insights() {
  const all = new Map();
  for (const r of read(LOG.insights)) {
    if (r.kind === "insight") all.set(r.id, { ...r, picks: [] });
    else if (r.kind === "set" && all.has(r.id)) {
      const x = all.get(r.id);
      if (r.status) { x.status = r.status; x.picks.push(r.status); x.updated = r.ts; x.reason = r.reason; }
      if (r.expanded) x.expanded = true;
    }
  }
  return [...all.values()];
}

/** The newest events of a watched page: a stored snapshot is a success; a fail row or an uncompared snapshot is a failure. */
function pageFailing(rows, url) {
  const events = rows.filter((r) => (r.kind === "snapshot" || r.kind === "fail") && r.url && cleanUrl(r.url) === cleanUrl(url)).slice(-2);
  return events.length === 2 && events.every((r) => r.kind === "fail" || r.compared === false);
}

/** Picks the scan unit for this run, least recently run first, within the day's limits; `do` holds the calls to make. */
function next(a) {
  const pillars = watchlist(), lim = limits(a), today = day();
  const rows = read(LOG.insights);
  const scans = rows.filter((r) => r.kind === "scan");
  const scansToday = scans.filter((r) => day(new Date(r.ts)) === today).length;
  const callsToday = read(LOG.usage).filter((r) => /^EXA_/.test(r.tool ?? "") && day(new Date(r.ts)) === today).reduce((s, r) => s + (Number(r.units) || 0), 0);
  const budget = { scans_left: Math.max(lim.scans - scansToday, 0), calls_left: Math.max(lim.calls - callsToday, 0) };
  if (budget.scans_left === 0 || budget.calls_left < 3) return { unit: "none", reason: "daily limit reached", budget };
  const lastRun = (unit) => scans.filter((r) => r.unit === unit).at(-1)?.ts ?? "";
  const since = (unit) => { const t = lastRun(unit); return t ? day(new Date(t)) : DAYS(7); };
  const snapAt = new Map(rows.filter((r) => r.kind === "snapshot" && r.compared !== false).map((r) => [cleanUrl(r.url), r.ts]));
  const stats = scoreRows(28).queries;
  const search = (query, extra) => ({ tool: "EXA_SEARCH", args: { query, numResults: 5, ...extra } });
  const units = [];
  for (const p of pillars) {
    const vi = p.queries.filter((q) => q.lang === "vi"), other = p.queries.filter((q) => q.lang !== "vi");
    if (p.domains.length) {
      const u = `origin:${p.name}`, from = since(u);
      const qs = [vi[0], other[0]].filter(Boolean);
      units.push({ unit: u, pillar: p.name, since: from, domains: p.domains,
        do: (qs.length ? qs.map((q) => q.text) : [p.name]).map((q) => search(q, { includeDomains: p.domains, startPublishedDate: from, category: "news" })) });
    }
    if (other.length) {
      const u = `lang:${p.name}`, from = since(u);
      const rate = (q) => stats[q.id]?.rate ?? 0.5;
      const used = (q) => stats[q.id]?.kept ?? 0;
      const best = [...other].sort((x, y) => rate(y) - rate(x))[0];
      const explore = scans.length % 5 === 4 ? [...other].filter((q) => q !== best).sort((x, y) => used(x) - used(y))[0] : undefined;
      const queries = [best, explore].filter(Boolean), check = vi.slice(0, 1);
      units.push({ unit: u, pillar: p.name, since: from, queries, vietnamese_check: check,
        do: [...queries.map((q) => search(q.text, { startPublishedDate: from })), ...check.map((q) => ({ ...search(q.text, { startPublishedDate: from }), vietnamese_check: true }))] });
    }
  }
  const due = pillars.flatMap((p) => p.pages.map((g) => ({ ...g, pillar: p.name })))
    .filter((g) => !pageFailing(rows, g.url))
    .filter((g) => { const t = snapAt.get(cleanUrl(g.url)); return !t || Date.now() - Date.parse(t) >= g.every * 864e5 - 36e5; }).slice(0, 3);
  if (due.length) units.push({ unit: "watch", pages: due, do: due.map((g) => ({ tool: "EXA_GET_CONTENTS_ACTION", args: { urls: [g.url], text: { maxCharacters: 3000 } }, then: `snapshot --url ${g.url}` })) });
  const ex = watchExtras();
  const ago = (unit) => { const t = lastRun(unit); return t ? (Date.now() - Date.parse(t)) / 864e5 : Infinity; };
  if (ex.authors.length && ago("own") >= 7 - 1 / 24) {
    const from = since("own");
    units.push({ unit: "own", since: from, authors: ex.authors,
      do: [search(`papers by ${ex.authors.slice(0, 6).join(", ")}${ex.org ? ` (${ex.org})` : ""}`, { category: "research paper", startPublishedDate: from })] });
  }
  const peers = ex.peers.filter((p) => p.pages.length).slice(0, 5);
  if (peers.length && ago("peers") >= 28 && budget.calls_left >= peers.length) {
    const from = DAYS(30), file = `content/insights/peers-${today.slice(0, 7).replace("-", "")}.md`;
    units.push({ unit: "peers", since: from, peers: peers.map((p) => p.name), write: file,
      note: `No insight add. Write ${file}: the sample size, then one line per post (format, topic, link, date). Never judge how well a post did: there are no reach or engagement numbers.`,
      do: peers.map((p) => search(p.name, { includeDomains: [hostOf(p.pages[0])], startPublishedDate: from })) });
  }
  const seed = insights().filter((r) => r.status === "accepted" && !r.expanded && day(new Date(r.ts)) >= DAYS(14)).at(-1);
  if (seed) {
    const from = day(new Date(seed.ts));
    units.push({ unit: "seed", pillar: seed.pillar, seed: { id: seed.id, url: seed.url, title: seed.title, date: from }, do: [search(seed.title, { startPublishedDate: from })] });
  }
  if (!units.length) return { unit: "none", reason: "watchlist has no domains, queries in another language, due pages or seeds", budget };
  units.sort((x, y) => (lastRun(x.unit) < lastRun(y.unit) ? -1 : lastRun(x.unit) > lastRun(y.unit) ? 1 : 0));
  return { ...units[0], budget };
}

/** Per query and per source host over `days`: kept (type 1-3), proposed, accepted and the rate. */
function scoreRows(days) {
  const since = DAYS(days), list = insights().filter((r) => day(new Date(r.ts)) >= since);
  const tally = (key) => {
    const out = {};
    for (const r of list) {
      const k = key(r);
      if (!k) continue;
      const t = out[k] ?? (out[k] = { kept: 0, proposed: 0, accepted: 0 });
      if (r.loai <= 3) t.kept += 1;
      if (r.picks.some((s) => ["proposed", "accepted", "later", "rejected"].includes(s))) t.proposed += 1;
      if (r.picks.includes("accepted")) t.accepted += 1;
    }
    for (const t of Object.values(out)) t.rate = t.proposed ? round(t.accepted / t.proposed) : null;
    return out;
  };
  return { since, list, queries: tally((r) => r.query), hosts: tally((r) => hostOf(r.url)) };
}

/** Same pillar rejected twice for the same reason in 30 days: the pillar's scope should be asked again. */
function reopen() {
  const since = DAYS(30), groups = new Map();
  for (const r of insights()) {
    if (r.status !== "rejected" || !r.updated || day(new Date(r.updated)) < since || !["lech-mang", "nguoi-doc", "giong", "doi-thu"].includes(r.reason)) continue;
    const k = `${r.pillar ?? "?"}|${r.reason}`;
    groups.set(k, (groups.get(k) ?? 0) + 1);
  }
  return [...groups].filter(([, n]) => n >= 2).map(([k, n]) => {
    const [pillar, reason] = k.split("|");
    return { pillar, reason, label: REASONS[reason], count: n, ask: `Thêm vào "Không lấy" của mảng ${pillar}?` };
  });
}

function score() {
  const s = scoreRows(28);
  const replace = Object.entries(s.queries).filter(([q, t]) => /^Q\d+$/.test(q) && t.proposed >= 5 && t.accepted === 0).map(([q]) => q);
  const quietHosts = Object.entries(s.hosts).filter(([, t]) => t.kept === 0).map(([h]) => h);
  const recent = s.list.filter((r) => day(new Date(r.ts)) >= DAYS(21) && r.loai >= 3 && r.topic);
  const topics = {};
  for (const r of recent) topics[r.topic] = (topics[r.topic] ?? 0) + 1;
  const picked = s.list.filter((r) => r.loai === 3 && r.picks.includes("accepted") && r.topic).map((r) => r.topic);
  const newPillar = [...new Set([...Object.entries(topics).filter(([, n]) => n >= 3).map(([t]) => t), ...picked])];
  const fails = {};
  for (const r of read(LOG.insights).filter((x) => x.kind === "fail" && day(new Date(x.ts)) >= DAYS(14))) fails[r.host] = (fails[r.host] ?? 0) + 1;
  const brokenHosts = Object.entries(fails).filter(([, n]) => n >= 3).map(([host, n]) => ({ host, fails: n }));
  return { since: s.since, queries: s.queries, hosts: s.hosts, replace: replace.slice(0, 2), quiet_hosts: quietHosts, broken_hosts: brokenHosts, new_pillar_candidates: newPillar, reopen: reopen() };
}

/** Terms first seen in the last 14 days, on 2 or more days, at least 3 times, not falling week on week. */
function terms() {
  const seen = new Map();
  for (const r of insights()) {
    for (const t of r.terms ?? []) {
      const x = seen.get(t) ?? { term: t, first: day(new Date(r.ts)), days: new Set(), last7: 0, prev7: 0, count: 0 };
      const d = day(new Date(r.ts));
      if (d < x.first) x.first = d;
      x.days.add(d); x.count += 1;
      if (d >= DAYS(7)) x.last7 += 1; else if (d >= DAYS(14)) x.prev7 += 1;
      seen.set(t, x);
    }
  }
  const emerging = [...seen.values()].filter((x) => x.first >= DAYS(14) && x.days.size >= 2 && x.count >= 3 && x.last7 >= x.prev7)
    .sort((x, y) => y.count - x.count).slice(0, 10).map((x) => ({ term: x.term, first: x.first, count: x.count, last7: x.last7, prev7: x.prev7 }));
  return { since: DAYS(14), emerging };
}

/** Proposals first: type 1 before 2, then the source host's pick rate, then the newest source date. */
function rank(list) {
  const hosts = scoreRows(28).hosts;
  const rate = (r) => hosts[hostOf(r.url)]?.rate ?? 0.5;
  return [...list].sort((x, y) => x.loai - y.loai || rate(y) - rate(x) || String(y.published ?? "").localeCompare(String(x.published ?? "")) || String(y.ts).localeCompare(String(x.ts)));
}
const shown = ({ picks, kind, ...r }) => r;

function insightCounts(p) {
  const all = insights(), list = all.filter((r) => inside(r, p));
  const byLoai = { 1: 0, 2: 0, 3: 0, 4: 0 };
  for (const r of list) byLoai[r.loai] += 1;
  const picked = all.filter((r) => r.updated && inside({ ts: r.updated }, p));
  const proposed = picked.filter((r) => r.picks.some((s) => ["proposed", "accepted", "later", "rejected"].includes(s))).length;
  const accepted = picked.filter((r) => r.picks.includes("accepted")).length;
  const fails = read(LOG.insights).filter((r) => r.kind === "fail" && inside(r, p));
  return {
    found: list.length, by_type: byLoai, suppressed: list.filter((r) => r.status === "suppressed").length,
    scans: read(LOG.insights).filter((r) => r.kind === "scan" && inside(r, p)).length, proposed, accepted, accept_rate: proposed ? round(accepted / proposed) : null,
    proposals: rank(all.filter((r) => r.status === "new" && r.loai <= 2)).slice(0, 3).map(shown),
    fyi: list.filter((r) => r.loai === 3 && r.status === "fyi").slice(-2).map(shown),
    failed: { pages: fails.length, hosts: [...new Set(fails.map((r) => r.host).filter(Boolean))] },
  };
}

/** `## Quyết định thiết kế` in workstreams/content/golden.md, one line each: `- D<id> · <decision> · <status> · <source>`. */
const GOLDEN = "workstreams/content/golden.md";
const STATES = ["chốt", "giả định", "mở", "xem lại"];
/** Days since a ledger source that ends in dd/mm or dd/mm/yy(yy); a dd/mm later than today is last year. */
const ageDays = (src) => {
  const m = /(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\s*$/.exec(src ?? "");
  if (!m) return undefined;
  const now = Date.parse(day()), y = m[3] ? (m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])) : new Date(now).getUTCFullYear();
  let d = Date.UTC(y, Number(m[2]) - 1, Number(m[1]));
  if (!m[3] && d > now) d = Date.UTC(y - 1, Number(m[2]) - 1, Number(m[1]));
  return (now - d) / 864e5;
};
function decisions() {
  const rows = [];
  let inSection = false, found = false;
  for (const line of existsSync(GOLDEN) ? readFileSync(GOLDEN, "utf8").split("\n") : []) {
    if (/^##\s/.test(line)) { inSection = /^##\s+Quyết định thiết kế\s*$/i.test(line.trim()); found ||= inSection; continue; }
    if (!inSection) continue;
    const m = /^-\s*(D\d+(?:\.[^\s·]+)?)\s*·\s*(.+?)\s*·\s*(chốt|giả định|mở|xem lại)\s*·\s*(.*)$/.exec(line.trim());
    if (m) rows.push({ id: m[1], decision: m[2], status: m[3], source: m[4] });
  }
  const material = rows.find((r) => r.id === "D6.chat-lieu");
  const extra = !found ? []
    : !material ? [{ id: "D6.chat-lieu", decision: "chất liệu riêng chưa hỏi", status: "mở", source: "", missing: true }]
    : !["mở", "xem lại"].includes(material.status) && (ageDays(material.source) ?? 0) > 30 ? [{ ...material, status: "xem lại", stale: true }] : [];
  const pool = [...rows.filter((r) => !(extra[0]?.stale && r === material)), ...extra];
  const order = (r) => [STATES.indexOf(r.status) === 3 ? 0 : r.status === "mở" ? 1 : 2, Number(/^D(\d+)/.exec(r.id)[1])];
  const waiting = pool.filter((r) => r.status !== "chốt").sort((x, y) => { const a = order(x), b = order(y); return a[0] - b[0] || a[1] - b[1]; });
  const re = existsSync(LOG.insights) ? reopen() : [];
  return {
    ledger: found, material: extra[0] ? (extra[0].missing ? "missing" : "stale") : material ? "fresh" : undefined, settled: rows.filter((r) => r.status === "chốt").length, open: rows.filter((r) => r.status === "mở").length,
    assumed: rows.filter((r) => r.status === "giả định").length, review: rows.filter((r) => r.status === "xem lại").length,
    reopen: re, next: re[0] ? { reopen: re[0] } : waiting[0] ?? null,
  };
}

function insight(sub, a) {
  switch (sub) {
    case "next": return next(a);
    case "add": {
      if (typeof a.url !== "string" || typeof a.title !== "string") bad("--url and --title are required");
      const loai = Number(a.loai);
      if (![1, 2, 3, 4].includes(loai)) bad("--loai is 1, 2, 3 or 4");
      const id = idOf(a.url);
      const all = insights();
      const old = all.find((r) => r.id === id);
      if (old) return { duplicate: true, insight: shown(old) };
      const topic = a.topic === undefined ? undefined : slug(a.topic, "topic");
      if (a.published !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(a.published)) bad("--published is YYYY-MM-DD");
      const host = hostOf(a.url);
      let by;
      if (loai <= 2) {
        if (excludedHosts().has(host)) by = { by: "watchlist", reason: "nguon-khong-lay" };
        const since = DAYS(60);
        const hit = all.filter((r) => r.status === "rejected" && r.updated && day(new Date(r.updated)) >= since).find((r) =>
          (["lech-mang", "nguoi-doc"].includes(r.reason) && topic && r.topic === topic) || (["doi-thu", "nguon-kem"].includes(r.reason) && hostOf(r.url) === host));
        if (!by && hit) by = { by: hit.id, reason: hit.reason };
      }
      const row = { kind: "insight", id, url: cleanUrl(a.url), title: a.title, loai, status: by ? "suppressed" : loai === 4 ? "off-brand" : loai === 3 ? "fyi" : "new",
        pillar: a.pillar, unit: a.unit, query: a.query, source: a.source ?? "cc", topic, published: a.published, file: a.file,
        suppressed_by: by?.by, suppressed_reason: by?.reason,
        terms: typeof a.terms === "string" ? a.terms.split("|").map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 5) : [] };
      const logged = add(LOG.insights, row);
      return by ? { logged, suppressed: true, suppressed_by: by.by, reason: by.reason } : { logged };
    }
    case "set": {
      const old = insights().find((r) => r.id === a.id) ?? bad(`no insight ${a.id}`);
      if (a.status !== undefined && !PICKS.includes(a.status)) bad(`--status is one of ${PICKS.join(", ")}`);
      if (a.status === undefined && a.expanded !== true) bad("give --status or --expanded");
      if (a.status === "rejected" && !REASONS[a.reason]) bad(`--reason is required for rejected: one of ${Object.keys(REASONS).join(", ")}`);
      return { logged: add(LOG.insights, { kind: "set", id: old.id, status: a.status, reason: a.status === "rejected" ? a.reason : undefined, expanded: a.expanded === true ? true : undefined }) };
    }
    case "reasons": return { taps: Object.entries(REASONS).map(([reason, label]) => ({ reason, label })) };
    case "list": {
      let list = insights();
      if (a.status !== undefined) list = list.filter((r) => String(a.status).split(",").includes(r.status));
      if (a.loai !== undefined) list = list.filter((r) => String(a.loai).split(",").map(Number).includes(r.loai));
      if (a.pillar !== undefined) list = list.filter((r) => r.pillar === a.pillar);
      if (a.since !== undefined) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(a.since)) bad("--since is YYYY-MM-DD");
        list = list.filter((r) => day(new Date(r.ts)) >= a.since);
      }
      if (a.rank === true) list = rank(list);
      if (a.limit !== undefined) {
        if (!/^[1-9]\d*$/.test(a.limit)) bad("--limit is a whole number from 1");
        list = list.slice(0, Number(a.limit));
      }
      return { insights: list.map(shown) };
    }
    case "done": {
      if (typeof a.unit !== "string") bad("--unit is required");
      const found = a.found === undefined ? 0 : Number(a.found);
      if (!(found >= 0)) bad("--found is a number");
      return { logged: add(LOG.insights, { kind: "scan", unit: a.unit, found }) };
    }
    case "fail": {
      if (typeof a.url !== "string") bad("--url is required");
      if (!FAILS.includes(a.reason)) bad(`--reason is one of ${FAILS.join(", ")}`);
      return { logged: add(LOG.insights, { kind: "fail", url: cleanUrl(a.url), host: hostOf(a.url), reason: a.reason }) };
    }
    case "score": return score();
    case "terms": return terms();
    default: bad("insight command is one of next, add, set, reasons, list, done, fail, score, terms");
  }
}

/** Page text without what changes on every visit: blank lines, spacing, dates, times and view or like counts. */
const pageLines = (t) => t.replace(/\r/g, "").split("\n")
  .map((l) => l.replace(/\b\d{1,2}[:h]\d{2}(:\d{2})?\b/g, "").replace(/\b\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}\b/g, "").replace(/\s+/g, " ").trim())
  .filter((l) => l && !/\b\d[\d.,]*\s*(k\s*)?(views?|lượt xem|likes?|lượt thích|comments?|bình luận|shares?|chia sẻ)\b/i.test(l));

/** Stores a watched page and returns what changed; a page that came back empty or cut is not compared and not stored. */
function snapshot(a) {
  if (typeof a.url !== "string" || typeof a.file !== "string") bad("--url and --file are required");
  if (!existsSync(a.file)) bad(`no file ${a.file}`);
  const id = idOf(a.url), path = `${SNAPS}/${id}.txt`;
  const now = pageLines(readFileSync(a.file, "utf8"));
  const first = !existsSync(path);
  const before = first ? [] : readFileSync(path, "utf8").split("\n").filter(Boolean);
  const had = new Set(before), has = new Set(now);
  const added = first ? [] : now.filter((l) => !had.has(l));
  const removed = first ? [] : before.filter((l) => !has.has(l));
  const short = now.join(" ").length < 200, cut = before.length > 0 && removed.length / before.length > 0.7;
  if (short || cut) {
    const reason = short ? "page text under 200 characters" : `${removed.length} of ${before.length} lines missing`;
    add(LOG.insights, { kind: "snapshot", url: cleanUrl(a.url), id, compared: false, reason });
    return { url: cleanUrl(a.url), first, compared: false, reason, changed: false, added: [], removed: [] };
  }
  mkdirSync(SNAPS, { recursive: true });
  writeFileSync(path, `${now.join("\n")}\n`);
  add(LOG.insights, { kind: "snapshot", url: cleanUrl(a.url), id, added: added.length, removed: removed.length });
  return { url: cleanUrl(a.url), first, compared: true, changed: added.length + removed.length > 0, added: added.slice(0, 20), removed: removed.slice(0, 20) };
}

/* ---------- Preview: the owner's HTML view of a package, made from the .md assets ---------- */
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inline = (s) => esc(s)
  .replace(/`([^`]+)`/g, "<code>$1</code>")
  .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
  .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>")
  .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2">$1</a>');

/** A small Markdown subset: headings, paragraphs, lists, tables, quotes, rules, bold, italic, code, http links. */
function mdToHtml(text) {
  const lines = text.replace(/\r/g, "").split("\n"), out = [];
  for (let i = 0; i < lines.length;) {
    const l = lines[i];
    if (!l.trim()) { i += 1; continue; }
    const h = /^(#{1,6})\s+(.*)$/.exec(l);
    if (h) { const n = Math.min(h[1].length + 2, 6); out.push(`<h${n}>${inline(h[2])}</h${n}>`); i += 1; continue; }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) { out.push("<hr>"); i += 1; continue; }
    if (/^\s*\|/.test(l)) {
      const rows = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = (r) => r.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const body = rows.filter((r) => !/^\s*\|[\s:|-]+\|\s*$/.test(r)).map(cells);
      out.push(`<table>${body.map((r, k) => `<tr>${r.map((c) => (k === 0 ? `<th>${inline(c)}</th>` : `<td>${inline(c)}</td>`)).join("")}</tr>`).join("")}</table>`);
      continue;
    }
    if (/^\s*([-*+]|\d+[.)])\s+/.test(l)) {
      const ordered = /^\s*\d/.test(l), items = [];
      while (i < lines.length && /^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*([-*+]|\d+[.)])\s+/, ""));
      out.push(`<${ordered ? "ol" : "ul"}>${items.map((x) => `<li>${inline(x)}</li>`).join("")}</${ordered ? "ol" : "ul"}>`);
      continue;
    }
    if (/^\s*>/.test(l)) {
      const q = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) q.push(lines[i++].replace(/^\s*>\s?/, ""));
      out.push(`<blockquote>${q.map(inline).join("<br>")}</blockquote>`);
      continue;
    }
    const p = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|\s*\||\s*([-*+]|\d+[.)])\s|\s*>|\s*-{3,}\s*$)/.test(lines[i])) p.push(lines[i++]);
    out.push(`<p>${p.map(inline).join("<br>")}</p>`);
  }
  return out.join("\n");
}

/** Header line (`Asset · Kênh · …`) and own text of an asset file; the header ends at a `---` line in the first 8 lines. */
function splitAsset(path) {
  const lines = readFileSync(path, "utf8").replace(/\r/g, "").split("\n");
  const rule = lines.slice(0, 8).findIndex((l) => l.trim() === "---");
  return rule >= 0 ? { header: lines.slice(0, rule).join(" ").trim(), text: lines.slice(rule + 1).join("\n").trim() } : { header: "", text: lines.join("\n").trim() };
}
const blocks = (t) => t.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
const flat = (b) => b.replace(/\s+/g, " ").trim();

const MIME = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif" };
function imageTag(path, linked) {
  const ext = (/\.([a-z0-9]+)$/i.exec(path)?.[1] ?? "").toLowerCase();
  if (!MIME[ext] || !existsSync(path)) { linked.push(path); return `<p class="miss">Không tìm thấy ảnh ${esc(path)}</p>`; }
  if (statSync(path).size > 3 * 1024 * 1024) { linked.push(path); return `<p class="miss">Ảnh ${esc(path)} lớn, xem file đính kèm</p>`; }
  return `<img alt="${esc(path)}" src="data:${MIME[ext]};base64,${readFileSync(path).toString("base64")}">`;
}

/** claims.md rows: status counts and the sentences marked `kiến thức nền` (written without opening a page). */
function claimRows(brief) {
  const file = `content/${brief}/claims.md`, counts = {}, known = [];
  if (!existsSync(file)) return { counts, known };
  for (const l of readFileSync(file, "utf8").split("\n")) {
    if (!/^\s*\|/.test(l) || /^\s*\|[\s:|-]+\|\s*$/.test(l)) continue;
    const cells = l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
    const s = ["sourced", "corrected", "removed", "kiến thức nền"].includes(cells[4]) ? cells[4] : cells.find((c) => ["sourced", "corrected", "removed"].includes(c));
    if (!s) continue;
    counts[s] = (counts[s] ?? 0) + 1;
    if (s === "kiến thức nền" && cells[1] && cells[1].length >= 10) known.push(cells[1]);
  }
  return { counts, known };
}
const markKnown = (html, known) => known.reduce((h, c) => h.split(esc(c)).join(`<mark class="kn" title="kiến thức nền, chưa mở nguồn">${esc(c)}</mark>`), html);

/** Text with `## A` and `## B` side by side; blocks not in the previous version are marked. */
function textHtml(text, prev) {
  const noAB = (t) => t.replace(/^##\s+[AB]\s*$/gm, "\n");
  const old = new Set(prev ? blocks(noAB(prev)).map(flat) : []);
  let changed = 0;
  const render = (t) => blocks(t).map((b) => {
    const mark = prev !== undefined && !old.has(flat(b)) && !/^#{1,6}\s+[AB]\s*$/.test(b);
    if (mark) changed += 1;
    return mark ? `<div class="chg">${mdToHtml(b)}</div>` : mdToHtml(b);
  }).join("\n");
  const parts = /^##\s+A\s*$/m.test(text) && /^##\s+B\s*$/m.test(text) ? text.split(/^##\s+([AB])\s*$/m) : null;
  if (!parts) return { html: render(text), changed };
  const [lead, , a, , b] = parts;
  return { html: `${render(lead ?? "")}<div class="ab"><div><h4>Bản A</h4>${render(a ?? "")}</div><div><h4>Bản B</h4>${render(b ?? "")}</div></div>`, changed };
}

const PAGE = (title, accent, badge, body, foot) => `<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
body{font-family:-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#1f2328;background:#f6f7f9;margin:0;padding:24px;line-height:1.55}
main{max-width:960px;margin:0 auto}header{border-left:6px solid ${accent};padding:4px 16px;margin-bottom:20px}
h1{font-size:22px;margin:0}.badge{display:inline-block;margin-top:6px;padding:2px 10px;border-radius:12px;background:${accent};color:#fff;font-size:13px}
.card{background:#fff;border:1px solid #d8dde3;border-radius:10px;padding:16px 20px;margin-bottom:18px}
.meta{font-size:13px;color:#57606a;border-bottom:1px solid #eef0f2;padding-bottom:8px;margin-bottom:10px}
.ab{display:grid;grid-template-columns:1fr 1fr;gap:16px}.ab>div{border:1px solid #eef0f2;border-radius:8px;padding:8px 12px}
.chg{background:#fff6d6;border-left:3px solid #e3b341;padding:2px 8px;margin:6px 0}.note{font-size:13px;color:#9a6700}
img{max-width:100%;border-radius:8px;display:block;margin:8px 0}table{border-collapse:collapse;width:100%;font-size:14px}
th,td{border:1px solid #d8dde3;padding:6px 8px;text-align:left;vertical-align:top}th{background:#f6f7f9}
.swatches{display:flex;flex-wrap:wrap;gap:12px;margin-top:10px}.sw{width:150px;font-size:13px}.chip{height:56px;border:1px solid #d8dde3;border-radius:8px;margin-bottom:4px}.font p{font-size:20px;margin:4px 0 12px}
.miss{color:#cf222e}mark.kn{background:#e8f0fe;border-bottom:2px dotted #1d4ed8}footer{font-size:13px;color:#57606a}code{background:#f0f2f4;padding:0 4px;border-radius:4px}
</style></head><body><main><header><h1>${esc(title)}</h1><span class="badge">${esc(badge)}</span></header>
${body}
<footer>${foot}</footer></main></body></html>
`;

const accentOf = () => {
  const brand = existsSync("brand/brand.md") ? readFileSync("brand/brand.md", "utf8") : "";
  return /##\s*Màu[\s\S]*?(#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3})\b/.exec(brand)?.[1] ?? "#3b5bdb";
};

const SAMPLE = "Việt Nam — nghiên cứu, ứng dụng, đổi mới sáng tạo. Ế ơ ầ ỗ ữ ặ";
const NONE = '<p class="note">Chưa có</p>';

/** brand/brand-book.html from brand/brand.md: voice, terms, colour swatches with contrast, fonts with a Vietnamese sample, logo, image style, confirmed facts. */
function brandBook() {
  const file = "brand/brand.md";
  if (!existsSync(file)) bad(`no ${file}; save the brand file first`);
  const text = readFileSync(file, "utf8").replace(/\r/g, "");
  const parts = text.split(/^##\s+/m), sections = parts.slice(1).map((p) => ({ title: p.split("\n", 1)[0].trim(), body: p.slice(p.indexOf("\n") + 1).trim() }));
  const find = (name) => sections.find((x) => x.title.toLowerCase().startsWith(name.toLowerCase()));
  const prose = (name) => { const x = find(name); return x?.body ? mdToHtml(x.body) : NONE; };
  const card = (title, inner) => `<section class="card"><div class="meta">${esc(title)}</div>${inner}</section>`;
  const colours = [];
  for (const line of (find("Màu")?.body ?? "").split("\n")) {
    for (const m of line.matchAll(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z])/g)) {
      const hex = hex6(m[0]);
      if (!colours.some((c) => c.hex === hex)) colours.push({ hex, note: line.replace(/^\s*[-*+]\s*/, "").replace(m[0], "").replace(/[*`]/g, "").replace(/^[\s:·—–-]+|[\s:·—–-]+$/g, "").slice(0, 60) });
    }
  }
  const swatches = colours.map((c) => `<div class="sw"><div class="chip" style="background:${c.hex}"></div><code>${c.hex}</code>${c.note ? `<div class="note">${esc(c.note)}</div>` : ""}<div>Trên trắng: ${round(contrast(c.hex, "#ffffff"))}</div><div>Trên đen: ${round(contrast(c.hex, "#000000"))}</div></div>`).join("");
  const fonts = [];
  for (const line of (find("Font")?.body ?? "").split("\n")) {
    const m = /^\s*(?:[-*+]|\d+[.)])\s+(.+)$/.exec(line);
    const name = m?.[1].replace(/[*`]/g, "").split(/\s*(?::|—|–|·|\()/)[0].trim();
    if (name && /^[\p{L}\p{N} .+_-]{1,60}$/u.test(name) && !fonts.includes(name)) fonts.push(name);
  }
  const fontHtml = fonts.length ? fonts.map((n) => `<div class="font"><div class="meta">${esc(n)}</div><p style="font-family: &quot;${esc(n)}&quot;, sans-serif">${SAMPLE}</p></div>`).join("") : NONE;
  const title = /^#\s+(.+)$/m.exec(text)?.[1].trim() ?? "Sổ tay thương hiệu";
  const body = [
    card("Giọng văn", prose("Giọng văn")), card("Thuật ngữ", prose("Thuật ngữ")),
    card("Màu", (find("Màu")?.body ? mdToHtml(find("Màu").body) : "") + (swatches ? `<div class="swatches">${swatches}</div>` : NONE)),
    card("Font", fontHtml), card("Logo", prose("Logo")), card("Phong cách ảnh", prose("Phong cách ảnh")), card("Dữ kiện đã xác nhận", prose("Dữ kiện đã xác nhận")),
  ].join("\n");
  const html = PAGE(title, accentOf(), "Sổ tay thương hiệu", body, `Tạo từ brand/brand.md lúc ${esc(new Date().toISOString())}`);
  const out = "brand/brand-book.html";
  writeFileSync(out, html);
  return { file: out, sections: sections.map((x) => x.title), colours: colours.length, fonts: fonts.length, bytes: Buffer.byteLength(html) };
}

function preview(a) {
  if (a.brand === true) return brandBook();
  const linked = [];
  if (typeof a.file === "string") {
    if (!existsSync(a.file)) bad(`no file ${a.file}`);
    const { header, text } = splitAsset(a.file);
    const out = typeof a.out === "string" ? a.out : a.file.replace(/\.md$/i, "") + ".html";
    const html = PAGE(header || a.file, accentOf(), "Bản nháp", `<section class="card">${header ? `<div class="meta">${esc(header)}</div>` : ""}${textHtml(text).html}</section>`, `Tạo lúc ${esc(new Date().toISOString())}`);
    writeFileSync(out, html);
    return { file: out, assets: 1, images: { inlined: 0, linked }, bytes: Buffer.byteLength(html) };
  }
  const brief = slug(a.brief, "brief");
  const rows = read(LOG.assets).filter((r) => r.brief === brief);
  if (!rows.length) bad(`no asset logged for ${brief}`);
  const fileOf = new Map();
  for (const r of rows) if (r.file) fileOf.set(`${r.asset}/${r.version}`, r.file);
  const approved = a.approved === true;
  const pick = new Map();
  for (const r of rows) {
    if (a.asset !== undefined && r.asset !== a.asset) continue;
    if (approved ? ["approved", "delivered"].includes(r.status) : true) pick.set(r.asset, r);
  }
  for (const [k, r] of pick) if (!approved && r.status === "rejected") pick.delete(k);
  if (!pick.size) bad(approved ? `no approved asset for ${brief}` : `no asset to show for ${brief}`);
  const changed = {}, cards = [];
  const known = approved ? [] : claimRows(brief).known;
  let inlined = 0;
  for (const r of pick.values()) {
    const file = fileOf.get(`${r.asset}/${r.version}`);
    let inner = "";
    if (!file || !existsSync(file)) inner = `<p class="miss">Không tìm thấy file của ${esc(r.asset)} v${r.version}</p>`;
    else if (MIME[(/\.([a-z0-9]+)$/i.exec(file)?.[1] ?? "").toLowerCase()]) { const before = linked.length; inner = imageTag(file, linked); if (linked.length === before) inlined += 1; }
    else {
      const { header, text } = splitAsset(file);
      if (r.type === "image") {
        const pics = [...text.matchAll(/^\s*Ảnh\s*:\s*[^·\n]*·\s*(\S+)/gm)].map((m) => m[1]);
        const label = text.split("\n").find((l) => /tạo bằng AI/i.test(l));
        inner = pics.map((p) => { const before = linked.length; const t = imageTag(p, linked); if (linked.length === before) inlined += 1; return t; }).join("") + (label ? `<p>${inline(label.trim())}</p>` : "");
      } else {
        const prevFile = r.version > 1 ? fileOf.get(`${r.asset}/${r.version - 1}`) : undefined;
        const prev = prevFile && existsSync(prevFile) ? splitAsset(prevFile).text : undefined;
        const t = textHtml(text, prev);
        if (prev !== undefined) changed[r.asset] = t.changed;
        inner = (prev !== undefined ? `<p class="note">Đã đổi ${t.changed} đoạn so với v${r.version - 1}</p>` : "") + markKnown(t.html, known);
      }
      if (header) inner = `<div class="meta">${esc(header)}</div>${inner}`;
    }
    cards.push(`<section class="card"><div class="meta">${esc(r.asset)} · v${r.version} · ${esc(r.type ?? "")}${r.channel ? ` · ${esc(r.channel)}` : ""}</div>${inner}</section>`);
  }
  const pkg = `content/${brief}/package.md`;
  const dist = approved && existsSync(pkg) ? /^## Phân phối\s*$([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(readFileSync(pkg, "utf8"))?.[1] : undefined;
  if (dist?.trim()) cards.push(`<section class="card"><div class="meta">Phân phối</div>${mdToHtml(dist)}</section>`);
  const briefFile = `content/briefs/${brief}.md`;
  const briefText = existsSync(briefFile) ? readFileSync(briefFile, "utf8") : "";
  const title = (briefText.split("\n").find((l) => l.trim()) ?? brief).replace(/^#+\s*/, "").replace(/^title\s*:\s*/i, "").trim() || brief;
  const assumed = briefText.split("\n").filter((l) => /giả định/i.test(l) && !/^#/.test(l.trim())).map((l) => `<li>${inline(l.replace(/^\s*[-*]\s*/, ""))}</li>`);
  const { counts: claims } = claimRows(brief);
  const nKnown = claims["kiến thức nền"] ?? 0;
  const foot = [
    Object.keys(claims).length ? `Nhận định: ${claims.sourced ?? 0} có nguồn, ${claims.corrected ?? 0} đã sửa, ${claims.removed ?? 0} đã bỏ${nKnown ? `, ${nKnown} câu kiến thức nền${approved ? "" : " (tô xanh: chưa mở nguồn)"}` : ""}.` : "",
    assumed.length ? `Giả định:<ul>${assumed.join("")}</ul>` : "",
    `Tạo lúc ${esc(new Date().toISOString())}`,
  ].filter(Boolean).join("<br>");
  const out = `content/${brief}/${approved ? "package" : "preview"}.html`;
  mkdirSync(`content/${brief}`, { recursive: true });
  const html = PAGE(title, accentOf(), approved ? "Đã duyệt" : "Bản nháp, chưa duyệt", cards.join("\n"), foot);
  writeFileSync(out, html);
  return { file: out, assets: pick.size, images: { inlined, linked }, changed, bytes: Buffer.byteLength(html) };
}

/* ---------- Plan: the series due, file templates, tracking links and the package file ---------- */
const PLAN = "content/plan.md";
const slugOf = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 64);

/** `## Series: <name> · <format> · <n>/tuần|tháng · mảng: <pillar>` blocks of content/plan.md, with `- Tập tới: a; b; c`. */
function planSeries() {
  if (!existsSync(PLAN)) return [];
  const list = [];
  let cur;
  for (const raw of readFileSync(PLAN, "utf8").split("\n")) {
    const line = raw.trim();
    const head = /^##\s+Series\s*:\s*(.+)$/i.exec(line);
    if (head) {
      const parts = head[1].split("·").map((x) => x.trim());
      const cad = /(\d+)\s*(?:tập|bài)?\s*(?:\/|mỗi|một|per)\s*(tuần|tháng|week|month)/i.exec(head[1]);
      cur = { name: parts[0], slug: slugOf(parts[0]), format: parts[1] ?? "", per: cad ? Number(cad[1]) : 1, every: cad && /tháng|month/i.test(cad[2]) ? "month" : "week",
        pillar: /mảng\s*:\s*([^·]+)/i.exec(head[1])?.[1].trim(), next: [], recipe: [] };
      list.push(cur);
      continue;
    }
    if (/^##\s/.test(line)) { cur = undefined; continue; }
    const ep = cur && /^-\s*Tập tới\s*:\s*(.+)$/i.exec(line);
    if (ep) cur.next = ep[1].split(/[;|]/).map((x) => x.trim()).filter(Boolean);
    const mix = cur && /^-\s*Hình thức theo kênh\s*:\s*(.+)$/i.exec(line);
    if (mix) cur.recipe = mix[1].split(";").map((x) => /^\s*([^:]+?)\s*:\s*([a-z-]+)\s*$/.exec(x)).filter((m) => m && FORMS.includes(m[2])).map((m) => ({ channel: slugOf(m[1]), form: m[2] }));
  }
  return list;
}

const STRATEGY = "content/chien-thuat-dang-bai.md";
/** `- <Kênh>: <mã> · …` lines of the `## Series <name> ·` block of content/chien-thuat-dang-bai.md, as [{channel, form}]. */
function strategyRecipe(name) {
  if (!existsSync(STRATEGY)) return [];
  const out = [];
  let inside = false;
  for (const raw of readFileSync(STRATEGY, "utf8").split("\n")) {
    const line = raw.trim();
    const head = /^##\s+Series\s*:?\s*(.+?)\s*(?:·.*)?$/i.exec(line);
    if (/^##\s/.test(line)) { inside = !!head && slugOf(head[1]) === slugOf(name); continue; }
    const m = inside && /^-\s*([^:·]+?)\s*:\s*([a-z-]+)\b/.exec(line);
    if (m && FORMS.includes(m[2]) && !/^(hình thức chính|thử nghiệm)$/i.test(m[1])) out.push({ channel: slugOf(m[1]), form: m[2] });
  }
  return out;
}

/** The series furthest behind its cadence this week or month, counted from jobs logged with --series. */
function seriesNext(a) {
  const list = planSeries();
  if (!list.length) return { series: "none", reason: "no series", file: PLAN };
  const d = a.date === undefined ? day() : /^\d{4}-\d{2}-\d{2}$/.test(a.date) ? a.date : bad("--date is YYYY-MM-DD");
  const x = new Date(`${d}T00:00:00Z`);
  x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
  const monday = x.toISOString().slice(0, 10);
  const first = new Map();
  for (const r of read(LOG.jobs)) if (r.series && !first.has(r.brief)) first.set(r.brief, { series: r.series, day: day(new Date(r.ts)) });
  const all = list.map((s) => {
    const from = s.every === "month" ? `${d.slice(0, 7)}-01` : monday;
    const done = [...first.values()].filter((j) => j.series === s.slug && j.day >= from && j.day <= d).length;
    return { series: s.slug, name: s.name, format: s.format, pillar: s.pillar, cadence: `${s.per}/${s.every === "month" ? "tháng" : "tuần"}`, per: s.per, done, since: from, episode: s.next[0] ?? null };
  });
  const due = all.filter((s) => s.done < s.per).sort((p, q) => p.done / p.per - q.done / q.per);
  if (!due.length) return { series: "none", reason: "every series is on its cadence", all };
  const chosen = list.find((s) => s.slug === due[0].series);
  const recipe = strategyRecipe(chosen.name);
  return { ...due[0], note: due[0].episode ? undefined : "Tập tới is empty: propose the next episode (soul Ideas) before the brief", all, recipe: recipe.length ? recipe : chosen.recipe };
}

const TEMPLATES = {
  plan: `# Kế hoạch nội dung · Phiên bản 1 · <ngày> · <ai đổi>
Chu kỳ: <m> bài (<n> bài/tuần × <k> tuần) · giả thuyết, thử 4-8 tuần

## <mảng> · <n> bài mỗi chu kỳ <m> bài
- Phạm vi: <chủ đề thuộc mảng>
- Không lấy: <chủ đề không bao giờ đăng>
- Góc của mình: <góc riêng của tổ chức> (nguồn: F<n> | chủ)

## Series: <tên> · <định dạng, độ dài> · <n>/tuần|tháng · mảng: <mảng>
- Chất liệu: <lấy từ đâu> · Cạn khi: <điều gì làm hết chất liệu>
- Khung: <phần 1> → <phần 2> → <phần 3>
- Dấu hiệu hình: <nhãn, màu nhấn, loại hình>
- Tập tới: <tập 1>; <tập 2>; <tập 3>
- Hình thức theo kênh: <kênh>: <mã>; <kênh>: <mã>

## Kênh
- <kênh> · người đọc chính: <…> · định dạng: <…> · <n> bài/tuần · ngày: <…>
`,
  rules: `# Quy tắc · Phiên bản 1 · <ngày> · <ai đổi>
- Chủ đề cấm: chưa có
- Người duyệt: chủ · hạn 24 giờ · nhắc 1 lần
- Hỏi trước: việc tốn phí · hạn mức chi phí: chưa đặt
- confidential: không đưa ra dịch vụ ngoài
- Nhãn AI: "Ảnh minh họa tạo bằng AI", "Video minh họa tạo bằng AI"
- Ảnh, giọng người thật: không, trừ khi có đồng ý
- Nhận việc từ: chủ
- Giao gói cho: chủ
- Chia sẻ báo cáo với Marketer: không
- Báo cáo: 17:00 mỗi ngày · báo cáo tuần thứ Hai
- Tìm insight: tối đa 6 lượt quét, 30 lượt gọi Exa mỗi ngày
- Duyệt chuyên môn: bài từ nghiên cứu của tổ chức
- Giờ đăng: chưa đặt (theo lịch của Marketer)
- Đa dạng hình thức: tối đa 3 trong 5 bài gần nhất của một kênh
- Hội thoại mô phỏng: bật
  (giá trị: bật | tắt | chỉ ý tưởng; chú thích nhanh không bao giờ dùng hội thoại mô phỏng)
`,
  "quy-uoc-kenh": `# Quy ước kênh · Phiên bản 1 · <ngày>
Ưu tiên: chủ > đã đo > mặc định. Dòng ghi "mặc định" là giả định: thay khi chủ nói hoặc khi đã đo bài của mình.
Mã hình thức: chu, chuoi-chu, anh-cap, anh-cap-binh-luan, nhieu-anh, video-cap.

## Facebook
- Cách mở: <…>
- Giọng: <…>
- Cấu trúc: bối cảnh → nội dung → hành động (mặc định)
- Hành vi mong muốn: bình luận, chia sẻ (mặc định)
- Độ dài và giới hạn ký tự: <…>
- Hashtag: <…>
- Emoji: <…>
- Liên kết đặt ở: <…>
- Hình thức hay dùng: anh-cap-binh-luan, anh-cap, video-cap (mặc định)
- Nguồn của dòng: mặc định
- Kiểm lại ngày: <dd/mm>

## X
- Cách mở: nêu điều vừa xảy ra (mặc định)
- Giọng: <…>
- Cấu trúc: thông tin → bình luận (mặc định)
- Hành vi mong muốn: repost, quote (mặc định)
- Độ dài và giới hạn ký tự: 280 ký tự (mặc định; tài khoản trả phí được dài hơn)
- Hashtag: <…>
- Emoji: <…>
- Liên kết đặt ở: <…>
- Hình thức hay dùng: chu, chuoi-chu (mặc định)
- Nguồn của dòng: mặc định
- Kiểm lại ngày: <dd/mm>

## Threads
- Cách mở: <…>
- Giọng: <…>
- Cấu trúc: trải nghiệm → vấn đề → thảo luận (mặc định)
- Hành vi mong muốn: trả lời (mặc định)
- Độ dài và giới hạn ký tự: 500 ký tự (mặc định)
- Hashtag: <…>
- Emoji: <…>
- Liên kết đặt ở: <…>
- Hình thức hay dùng: chu, anh-cap (mặc định)
- Nguồn của dòng: mặc định
- Kiểm lại ngày: <dd/mm>

## TikTok
- Cách mở: <…>
- Giọng: <…>
- Cấu trúc: mở cảnh → diễn biến → kết quả (mặc định)
- Hành vi mong muốn: xem, chia sẻ, làm theo (mặc định)
- Độ dài và giới hạn ký tự: <…>
- Hashtag: <…>
- Emoji: <…>
- Liên kết đặt ở: <…>
- Hình thức hay dùng: video-cap, nhieu-anh (mặc định)
- Nguồn của dòng: mặc định
- Kiểm lại ngày: <dd/mm>

## <kênh khác>
- Cách mở: <…>
- Giọng: <…>
- Cấu trúc: <…>
- Hành vi mong muốn: <…>
- Độ dài và giới hạn ký tự: <…>
- Hashtag: <…>
- Emoji: <…>
- Liên kết đặt ở: <…>
- Hình thức hay dùng: <mã theo thứ tự ưa dùng>
- Nguồn của dòng: <mặc định | đã đo N bài, dd/mm | chủ chốt>
- Kiểm lại ngày: <dd/mm>
`,
  "chien-thuat-dang-bai": `# Chiến thuật đăng bài · Phiên bản 1 · <ngày>
## Mục tiêu và năng lực
- Mục tiêu (D2): …
- Kênh đang dùng (D5): …
- Trần asset mỗi ngày (GO): …
- Video: chủ quay | generate-video | không có
## Series <tên> · vai trò: <kéo người đọc | chứng minh | gỡ nghi ngờ | mời hành động>
- Hình thức chính: <mã>
- Facebook: <mã> · cap: <kiểu> · bình luận đầu: <có/không, chứa gì> · liên kết: <ở đâu>
- X: <mã> · cap: <kiểu> · bình luận đầu: không · liên kết: <ở đâu>
- Thử nghiệm: đổi hình thức (một biến), 4 tuần, đo bằng số của chủ hoặc tỉ lệ duyệt ngay
## Quy tắc chung
- Một nguồn không đi cùng một file trên hai kênh; giữ bản gốc sạch (không watermark); trong 5 bài gần nhất của một kênh không quá 3 bài cùng hình thức
## Lịch tuần
| ô | series | kênh | hình thức |
`,
  brief: `# <tiêu đề>
- Người yêu cầu: <chủ | worker>
- Insight: <id | không>
- Series: <slug | không>
- Chiến dịch: <id | không>
- J1 Mục tiêu: <…> · hành động: <…> · đo bằng: <…> · link đích: <https://… | [Cần bổ sung: link đích]> · <chốt | giả định (nguồn)>
- J2 Người đọc: <…> · <chốt | giả định (nguồn)>
- J3 Kênh và asset: <…> · <chốt | giả định (nguồn)>
- J4 Hạn và hạn mức: <…> · <chốt | giả định (nguồn)>
- Ngôn ngữ: <…>
- Nhạy cảm: <public | internal | confidential>
- Người duyệt chuyên môn: <vai trò hoặc tên trong chat-lieu.md | không cần>
- Nguồn: <danh sách | không có dữ kiện bên ngoài>
- Phiên bản: brand v<n>, rules v<n>
`,
  campaign: `# Chiến dịch: <tên> · hạn: <yyyy-mm-dd>
- J1 Mục tiêu: <…> · hành động: <…> · đo bằng: <…> · link đích: <https://… | [Cần bổ sung: link đích]>
- J2 Người đọc: <…>
- Duyệt chuỗi: <chờ chủ | chốt dd/mm>

## Chuỗi
| Bước | Vai trò | Ngày làm | Ngày đăng | Brief con | Trạng thái |
|---|---|---|---|---|---|
| 1 | gây chú ý | <…> | <…> | <id>-1 | chờ |
| 2 | giới thiệu | <…> | <…> | <id>-2 | chờ |
| 3 | chứng minh | <…> | <…> | <id>-3 | chờ |
| 4 | gỡ băn khoăn | <…> | <…> | <id>-4 | chờ |
| 5 | nhắc hạn | <…> | <…> | <id>-5 | chờ |
| 6 | tổng kết | <…> | <…> | <id>-6 | chờ |
`,
  "chat-lieu": `# Chất liệu · Phiên bản 1 · <ngày>
## Dự án công bố được
- <tên> · <một câu> · nguồn: <chủ | link>, <dd/mm>
## Người sẵn sàng xuất hiện
- <vai trò> · <tên, chỉ khi đã đồng ý> · đồng ý: <dd/mm, phạm vi>
## Tư liệu có sẵn
- <video | ảnh | demo | slide> · <ở đâu> · quyền: <…>
## Sự kiện sắp tới
- <dd/mm> · <sự kiện>
## Không được nói
- <điều> · <ai nói, dd/mm>
`,
  interview: `# Bộ câu hỏi phỏng vấn · <người được hỏi: vai trò>
Gửi qua chủ; Content Creator không tự liên hệ. Khoảng 30 phút.

Đồng ý: "Tôi đồng ý để <tổ chức> dùng câu trả lời, tên, vai trò và ảnh của tôi trong bài đăng; tôi được xem bài trước khi đăng." (ghi rõ phần không đồng ý)

1. Bạn đang giải bài toán gì, nói cho người ngoài ngành hiểu?
2. Vì sao bài toán đó quan trọng, với ai?
3. Lúc khó nhất trong công việc này là khi nào?
4. Một ngày làm việc của bạn thường gồm những gì?
5. Kết quả đến giờ là gì, và nó chưa chứng minh được điều gì?
6. Lời khuyên cho người mới muốn vào hướng này?
7. Bạn muốn hỏi cộng đồng câu gì?
8. Điều gì trong câu trả lời trên chưa được nói ra ngoài?

Từ một buổi: 1 bài chân dung (câu 1-3), 1 trích dẫn (câu 2 hoặc 6), 1 hỏi đáp (câu 5-6), 1 hậu trường (câu 4).
`,
};

/** A link with utm_source (channel), utm_medium, utm_campaign and utm_content (asset); other parameters stay. */
function link(a) {
  let u;
  try { u = new URL(a.url); } catch { bad("--url is not a URL"); }
  if (u.protocol !== "https:") bad("--url must start with https://");
  u.searchParams.set("utm_source", slug(a.source, "source"));
  u.searchParams.set("utm_medium", a.medium === undefined ? "social" : slug(a.medium, "medium"));
  u.searchParams.set("utm_campaign", slug(a.campaign, "campaign"));
  u.searchParams.set("utm_content", slug(a.content, "content"));
  const brief = a.brief === undefined ? undefined : slug(a.brief, "brief");
  if (brief) add(LOG.links, { brief, asset: a.content, url: u.toString() });
  return { url: u.toString(), logged: Boolean(brief) };
}

/** content/<id>/package.md from the approved assets: the list, the main messages, claims and `## Phân phối`. */
function packageMd(a) {
  const brief = slug(a.brief, "brief");
  const rows = read(LOG.assets).filter((r) => r.brief === brief);
  const ok = new Map();
  for (const r of rows) if (["approved", "delivered"].includes(r.status)) ok.set(r.asset, r);
  if (!ok.size) bad(`no approved asset for ${brief}`);
  const briefText = existsSync(`content/briefs/${brief}.md`) ? readFileSync(`content/briefs/${brief}.md`, "utf8") : "";
  const reviewer = /^\s*-?\s*Người duyệt chuyên môn\s*:\s*(.+)$/im.exec(briefText)?.[1].trim();
  const expertOf = (r) => r.expert ?? rows.find((x) => x.asset === r.asset && x.version === r.version && x.expert)?.expert;
  if (reviewer && !/^(không|không cần|none|-|—)$/i.test(reviewer)) {
    const missing = [...ok.values()].filter((r) => r.type === "text" && !expertOf(r)).map((r) => r.asset);
    if (missing.length) bad(`expert review missing for ${missing.join(", ")} (${reviewer})`);
  }
  const links = latest(read(LOG.links).filter((r) => r.brief === brief), (r) => r.asset);
  const rules = existsSync("content/rules.md") ? readFileSync("content/rules.md", "utf8") : "";
  const hourLine = /Giờ đăng\s*:\s*([^\n]+)/i.exec(rules)?.[1] ?? "";
  const hour = /\d{1,2}\s*[:h]\s*\d{0,2}/.test(hourLine) && !/chưa/i.test(hourLine) ? hourLine.trim() : "theo lịch của Marketer";
  const { counts } = claimRows(brief);
  const list = [...ok.values()];
  const kindOf = (r) => (/^chia-se/.test(r.asset) ? "Bản chia sẻ" : /^binh-luan/.test(r.asset) ? "Bình luận ghim" : r.channel ?? "");
  const fieldOf = (r, k) => rows.filter((x) => x.asset === r.asset && x[k]).at(-1)?.[k];
  const shape = list.map((r) => ({ r, parts: [["kênh", r.channel], ["hình thức", fieldOf(r, "form")], ["cấu trúc", fieldOf(r, "structure")], ["ý đồ", fieldOf(r, "intent")]].filter(([, v]) => v) }))
    .filter((x) => x.parts.some(([k]) => k !== "kênh"));
  const lines = [
    `# Gói ${brief}`, `Tạo: ${day()}`, "",
    "| Asset | Phiên bản | Loại | Kênh | File | Duyệt chuyên môn |", "|---|---|---|---|---|---|",
    ...list.map((r) => `| ${r.asset} | v${r.version} | ${r.type ?? ""} | ${r.channel ?? ""} | ${r.file ?? ""} | ${expertOf(r) ?? ""} |`), "",
    ...[...new Set(list.map((r) => rows.filter((x) => x.asset === r.asset && x.message).at(-1)?.message).filter(Boolean))].map((m) => `- Thông điệp: ${m}`),
    Object.keys(counts).length ? `- Nhận định: ${counts.sourced ?? 0} có nguồn, ${counts.corrected ?? 0} đã sửa, ${counts.removed ?? 0} đã bỏ, ${counts["kiến thức nền"] ?? 0} kiến thức nền` : "", "",
    "## Phân phối",
    "| Kênh | Người đọc | Bản | Link theo dõi | Giờ đăng |", "|---|---|---|---|---|",
    ...list.filter((r) => r.channel || /^(chia-se|binh-luan)/.test(r.asset)).map((r) => `| ${kindOf(r)} | ${r.reader ?? ""} | ${r.asset}-v${r.version} | ${links.get(r.asset)?.url ?? ""} | ${/^binh-luan/.test(r.asset) ? "" : hour} |`),
    ...(shape.length ? ["", ...shape.map(({ r, parts }) => `- ${r.asset}-v${r.version} · ${parts.map(([k, v]) => `${k}: ${String(v).replace(/\s+/g, " ").trim()}`).join(" · ")}`)] : []),
    "",
    ...(typeof a.note === "string" ? ["## Ghi chú", a.note, ""] : []),
  ];
  mkdirSync(`content/${brief}`, { recursive: true });
  const file = `content/${brief}/package.md`;
  writeFileSync(file, lines.join("\n"));
  return { file, assets: list.length, hour, links: links.size };
}

/** Most posts of one form allowed among a channel's 5 newest: `Đa dạng hình thức: tối đa <n> trong 5 bài gần nhất của một kênh` in content/rules.md, else 3. */
function formLimit() {
  const rules = existsSync("content/rules.md") ? readFileSync("content/rules.md", "utf8") : "";
  const m = /Đa dạng hình thức\s*:\s*tối đa\s*(\d+)\s*trong\s*5\s*bài gần nhất/i.exec(rules);
  return m ? Number(m[1]) : 3;
}

/** Each asset once (its newest version, fields of older rows kept when the newer row has none), newest first; rejected ones left out. */
function mixAssets() {
  const groups = new Map();
  read(LOG.assets).forEach((r, idx) => {
    const key = `${r.brief}/${r.asset}`, g = groups.get(key) ?? { key, first: r.ts, idx, rows: [] };
    g.rows.push(r);
    groups.set(key, g);
  });
  return [...groups.values()].map((g) => {
    const merged = {};
    for (const r of g.rows.map((row, i) => [row, i]).sort((x, y) => (x[0].version ?? 0) - (y[0].version ?? 0) || x[1] - y[1]).map(([row]) => row)) {
      for (const [k, v] of Object.entries(r)) if (v !== undefined && v !== null && v !== "unknown") merged[k] = v;
    }
    return { key: g.key, ts: g.first, idx: g.idx, status: g.rows.at(-1).status, channel: merged.channel ?? "chung", form: FORMS.includes(merged.form) ? merged.form : undefined, sha256: merged.sha256 };
  }).filter((r) => r.status !== "rejected").sort((x, y) => (x.ts < y.ts ? 1 : x.ts > y.ts ? -1 : y.idx - x.idx));
}

/** The forms of each channel's newest posts, a form repeated too often, and one file used on two channels. */
function formatMix(a) {
  if (a.last !== undefined && !/^[1-9]\d*$/.test(a.last)) bad("--last is a whole number from 1");
  const last = a.last === undefined ? 10 : Number(a.last), limit = formLimit();
  const only = a.channel === undefined ? undefined : slug(a.channel, "channel");
  const all = mixAssets();
  const channels = {}, repeat = [];
  for (const ch of [...new Set(all.map((r) => r.channel))].sort()) {
    if (only && ch !== only) continue;
    const list = all.filter((r) => r.channel === ch), window = list.slice(0, last), counts = {};
    let streak = 0, max = 0, prev;
    for (const r of window) {
      counts[r.form ?? "khong-ro"] = (counts[r.form ?? "khong-ro"] ?? 0) + 1;
      streak = r.form && r.form === prev ? streak + 1 : r.form ? 1 : 0;
      prev = r.form;
      max = Math.max(max, streak);
    }
    channels[ch] = { counts, last: window.map((r) => r.form ?? "khong-ro"), max_streak: max };
    const recent = {};
    for (const r of list.filter((x) => x.form).slice(0, 5)) recent[r.form] = (recent[r.form] ?? 0) + 1;
    for (const [form, count] of Object.entries(recent)) if (count > limit) repeat.push({ channel: ch, form, count });
  }
  const byFile = new Map();
  for (const r of all.filter((x) => x.sha256)) byFile.set(r.sha256, [...(byFile.get(r.sha256) ?? []), r]);
  const same = [...byFile].map(([sha, list]) => ({ sha256: sha.slice(0, 12), channels: [...new Set(list.map((r) => r.channel))].sort(), assets: list.map((r) => r.key) }))
    .filter((g) => g.channels.length >= 2 && (!only || g.channels.includes(only)));
  return { limit, channels, flags: [...(repeat.length ? ["repeat_form"] : []), ...(same.length ? ["same_file"] : [])], repeat_form: repeat, same_file: same };
}

/* ---------- Colour contrast (WCAG 2.2 relative luminance) ---------- */
const rgb = (c) => {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c).trim()) ?? bad(`not a colour: ${c} (use #RGB or #RRGGBB)`);
  const h = m[1].length === 3 ? [...m[1]].map((x) => x + x).join("") : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const hex6 = (c) => `#${rgb(c).map((v) => v.toString(16).padStart(2, "0")).join("")}`;
const luminance = (c) => {
  const [r, g, b] = rgb(c).map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (fg, bg) => {
  const x = luminance(fg), y = luminance(bg);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

function contrastCheck(a) {
  const given = [...(Array.isArray(a.pair) ? a.pair : []), ...(typeof a.pairs === "string" ? a.pairs.split(";").filter((x) => x.trim()) : [])];
  if (!given.length) bad('--pair "<fg>,<bg>" is required (repeat it, or give --pairs "<fg>,<bg>;<fg>,<bg>")');
  return {
    pairs: given.map((p) => {
      const parts = String(p).split(",");
      if (parts.length !== 2) bad(`--pair is "<fg>,<bg>": ${p}`);
      const ratio = contrast(parts[0], parts[1]);
      return { fg: hex6(parts[0]), bg: hex6(parts[1]), ratio: round(ratio), aa_text: ratio >= 4.5, aa_large: ratio >= 3, aaa_text: ratio >= 7 };
    }),
  };
}

function run([command, ...rest]) {
  const sub = ["insight", "template", "series"].includes(command) ? rest.shift() : undefined;
  const a = args(rest);
  switch (command) {
    case "version": return { version: VERSION };
    case "job": {
      const brief = slug(a.brief, "brief");
      const rows = read(LOG.jobs).filter((r) => r.brief === brief);
      const prev = rows.at(-1);
      if (a.deadline !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(a.deadline)) bad("--deadline is YYYY-MM-DD");
      if (a.resume === true) {
        if (prev?.status !== "paused") bad(`${a.brief} is not paused`);
        const before = rows.filter((r) => r.status !== "paused").at(-1) ?? bad(`no status before the pause of ${a.brief}`);
        return { logged: add(LOG.jobs, { brief: a.brief, status: before.status, deadline: a.deadline ?? prev.deadline, note: typeof a.note === "string" ? a.note : "resumed", series: prev.series, campaign: prev.campaign }) };
      }
      if (!JOB.includes(a.status)) bad(`--status is one of ${JOB.join(", ")}`);
      if (FINAL.has(prev?.status) && a.reopen !== true) bad(`${a.brief} is ${prev.status}; add --reopen only when the owner reopens it`);
      if (NEEDS_NOTE.has(a.status) && typeof a.note !== "string") bad(`--note "<why>" is required for ${a.status}`);
      const series = a.series === undefined ? prev?.series : slug(a.series, "series");
      const campaign = a.campaign === undefined ? prev?.campaign : slug(a.campaign, "campaign");
      return { logged: add(LOG.jobs, { brief: a.brief, status: a.status, deadline: a.deadline ?? prev?.deadline, note: a.note, series, campaign }) };
    }
    case "asset": {
      if (!ASSET.includes(a.status)) bad(`--status is one of ${ASSET.join(", ")}`);
      if (!/^[1-9]\d*$/.test(a.version ?? "")) bad("--version is a whole number from 1");
      if (a.expert !== undefined && a.status !== "approved") bad("--expert goes with --status approved");
      if (a.form !== undefined && !FORMS.includes(a.form)) bad(`--form is one of ${FORMS.join(", ")}`);
      const hash = typeof a.file === "string" && existsSync(a.file) && statSync(a.file).isFile() ? createHash("sha256").update(readFileSync(a.file)).digest("hex") : undefined;
      return { logged: add(LOG.assets, { brief: slug(a.brief, "brief"), asset: slug(a.asset, "asset"), type: a.type ?? "unknown", version: +a.version, status: a.status, file: a.file, by: a.by,
        channel: a.channel === undefined ? undefined : slug(a.channel, "channel"), topic: a.topic === undefined ? undefined : slug(a.topic, "topic"), message: a.message, angle: a.angle, reader: a.reader,
        expert: typeof a.expert === "string" ? a.expert : undefined, form: a.form, structure: typeof a.structure === "string" ? a.structure : undefined,
        intent: typeof a.intent === "string" ? a.intent : undefined, sha256: hash }) };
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
      if (a.kind !== undefined && !TAGS[a.kind]) bad("--kind is text, image or video");
      const kinds = a.kind === undefined ? Object.keys(TAGS) : [a.kind];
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
      if (a.campaign !== undefined) {
        const id = slug(a.campaign, "campaign");
        const list = [...jobs.values()].filter((r) => r.campaign === id).map((r) => ({ brief: r.brief, status: r.status, deadline: r.deadline }));
        return { campaign: id, jobs: list, done: list.filter((r) => ["handed_off", "feedback", "closed"].includes(r.status)).length, open: list.filter((r) => OPEN.has(r.status)).length };
      }
      if (a.brief) return { job: jobs.get(a.brief) ?? null, assets: [...latest(read(LOG.assets).filter((r) => r.brief === a.brief), (r) => r.asset).values()] };
      return { open: [...jobs.values()].filter((r) => OPEN.has(r.status)), paused: [...jobs.values()].filter((r) => r.status === "paused").map((r) => ({ brief: r.brief, since: day(new Date(r.ts)), deadline: r.deadline, note: r.note })) };
    }
    case "report": return report(a);
    case "format-mix": return formatMix(a);
    case "contrast-check": return contrastCheck(a);
    case "insight": return insight(sub, a);
    case "snapshot": return snapshot(a);
    case "preview": return preview(a);
    case "series": {
      if (sub !== "next") bad("series: the command is series next");
      return seriesNext(a);
    }
    case "template": {
      if (!TEMPLATES[sub]) bad(`template is one of ${Object.keys(TEMPLATES).join(", ")}`);
      return { template: sub, text: TEMPLATES[sub].replace(/<ngày>/g, day()) };
    }
    case "link": return link(a);
    case "package": return packageMd(a);
    default: bad("command is one of version, job, asset, log-usage, tags, feedback, feedback-summary, voice-stats, dedupe, format-mix, status, report, insight, snapshot, preview, series, template, contrast-check, link, package");
  }
}

try {
  process.stdout.write(`${JSON.stringify(run(process.argv.slice(2)))}\n`);
} catch (error) {
  process.stdout.write(`${JSON.stringify({ error: error instanceof Bad ? error.message : String(error) })}\n`);
  process.exit(1);
}
```
