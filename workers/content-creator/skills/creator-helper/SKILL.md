---
name: creator-helper
title: Install the content helper (cc.mjs)
description: The exact source of content/cc.mjs, which logs jobs, assets and cost and computes the reports; read it only when the script is missing or its version is not cc v1, save the block whole, and never edit it by hand.
triggers: cc.mjs missing, install cc.mjs, content helper, helper script, cc version, save cc.mjs
tags: helper, scripts, content
license: Unspecified
author: QACI Duo
---

# Install the content helper (cc.mjs)

Every run that logs or reports starts with `node content/cc.mjs version`. When the file is missing, or the version is not `cc v1`, nothing is logged or reported until the script is back.

## When to use
- `content/cc.mjs` is missing, or `version` does not print `{"version":"cc v1"}`.
- **Not for:** reading or changing the logs by hand.

## Inputs
| Input | Required | Default |
|---|---|---|
| None | | |

## Procedure
1. Save the block under *Script* exactly as written to `content/cc.mjs` (create the folder). Do not reformat or edit it.
2. Run `node content/cc.mjs version` in the foreground with a 60-second limit; expect `{"version":"cc v1"}`.
   *Check:* any other answer: save the block again once; still wrong: tell the owner in one line and stop logging.
3. Commands (one per call, each prints one JSON line; a bad call prints `{"error": "..."}` and exits 1):
   - `job --brief <id> --status <backlog|researching|producing|qa|pending_review|changes_requested|approved|handed_off|feedback|closed|rejected|cancelled|paused|failed> [--deadline YYYY-MM-DD] [--note "<why>"]`
   - `asset --brief <id> --asset <slug> --type <text|image|video|audio> --version <n> --status <draft|pending_review|approved|changes_requested|rejected|delivered> [--file <path>] [--by <who>]`
   - `log-usage --brief <id> [--asset <slug>] --tool <name> --unit <tokens|images|video_seconds|characters|calls> --units <n> [--cost <USD>] [--rework]`
   - `status [--brief <id>]`
   - `report [--day YYYY-MM-DD | --week YYYY-Www | --month YYYY-MM] [--budget-day <USD>] [--budget-month <USD>]`
4. Logs are `log/jobs.jsonl`, `log/assets.jsonl`, `log/usage.jsonl`, add only; `log/actions.md` stays the owner-readable log.

## Output
```
content/cc.mjs đã lưu, phiên bản cc v1
**Verified:** node content/cc.mjs version trả {"version":"cc v1"}
**Needs your decision:** không (lỗi lần hai: báo chủ một dòng)
```

## Quality checklist
- [ ] The saved file prints `cc v1`.

## Guardrails
**Never:** edit the script, the jsonl logs by hand, or run a copy that fails the version check.
**Ask first:** nothing; the script only reads and appends local files.

## Example
**Request:** (`node content/cc.mjs version` fails: file not found.)
**Response outline:** saves the block, version prints `cc v1`, the run continues.

## Script

```js
// content-creator-script cc v1 - helper for the Content Creator's job, asset and cost logs, and its reports.
// Run from workerFilesFolder: node content/cc.mjs <command> [--flag value ...]. Prints one JSON object and exits 0;
// on bad input prints {"error": "..."} and exits 1. Node built-ins only; it never touches the network.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";

const VERSION = "cc v1";
const TZ = "Asia/Ho_Chi_Minh";
const LOG = { jobs: "log/jobs.jsonl", assets: "log/assets.jsonl", usage: "log/usage.jsonl" };
const JOB = ["backlog", "researching", "producing", "qa", "pending_review", "changes_requested", "approved", "handed_off", "feedback", "closed", "rejected", "cancelled", "paused", "failed"];
const OPEN = new Set(["backlog", "researching", "producing", "qa", "pending_review", "changes_requested", "paused"]);
const ASSET = ["draft", "pending_review", "approved", "changes_requested", "rejected", "delivered"];
const UNITS = ["tokens", "images", "video_seconds", "characters", "calls"];

class Bad extends Error {}
const bad = (m) => { throw new Bad(m); };
const day = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
const slug = (v, name) => (/^[a-z0-9][a-z0-9-]{0,63}$/.test(v ?? "") ? v : bad(`--${name} must be a lowercase slug`));

function args(list) {
  const out = {};
  for (let i = 0; i < list.length; i++) {
    if (!list[i].startsWith("--")) bad(`unexpected ${list[i]}`);
    const key = list[i].slice(2);
    out[key] = list[i + 1] === undefined || list[i + 1].startsWith("--") ? true : list[++i];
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
    return { label: a.month, from: `${a.month}-01`, to: `${a.month}-31` };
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

function report(a) {
  const p = period(a);
  const jobs = read(LOG.jobs), assets = read(LOG.assets), usage = read(LOG.usage);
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
    cost_usd: {
      period: total(spent), month_to_date: total(month), rows_without_cost: unknownCost,
      by_brief: sum(spent, (r) => r.brief), by_tool: sum(spent, (r) => r.tool), by_asset_type: sum(spent, (r) => assetType.get(`${r.brief}/${r.asset}`)),
      budget_day: budget("budget-day", total(usage.filter((r) => day(new Date(r.ts)) === p.to))), budget_month: budget("budget-month", total(month)),
    },
    asset_list: listed,
    missing_files: listed.filter((r) => !r.file_exists).map((r) => `${r.brief}/${r.asset}`),
  };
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
      return { logged: add(LOG.assets, { brief: slug(a.brief, "brief"), asset: slug(a.asset, "asset"), type: a.type ?? "unknown", version: +a.version, status: a.status, file: a.file, by: a.by }) };
    }
    case "log-usage": {
      if (!UNITS.includes(a.unit)) bad(`--unit is one of ${UNITS.join(", ")}`);
      const units = Number(a.units);
      if (!(units >= 0)) bad("--units is a number");
      const cost = a.cost === undefined ? undefined : Number(a.cost);
      if (cost !== undefined && !(cost >= 0)) bad("--cost is a number in USD");
      return { logged: add(LOG.usage, { brief: slug(a.brief, "brief"), asset: a.asset, tool: a.tool ?? bad("--tool is required"), unit: a.unit, units, cost_usd: cost, rework: a.rework === true }) };
    }
    case "status": {
      const jobs = latest(read(LOG.jobs), (r) => r.brief);
      if (a.brief) return { job: jobs.get(a.brief) ?? null, assets: [...latest(read(LOG.assets).filter((r) => r.brief === a.brief), (r) => r.asset).values()] };
      return { open: [...jobs.values()].filter((r) => OPEN.has(r.status)) };
    }
    case "report": return report(a);
    default: bad("command is one of version, job, asset, log-usage, status, report");
  }
}

try {
  process.stdout.write(`${JSON.stringify(run(process.argv.slice(2)))}\n`);
} catch (error) {
  process.stdout.write(`${JSON.stringify({ error: error instanceof Bad ? error.message : String(error) })}\n`);
  process.exit(1);
}
```
