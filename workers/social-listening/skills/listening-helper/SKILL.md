---
name: listening-helper
title: Install the community helper (cr.mjs)
description: The exact source of community/scripts/cr.mjs; read it only when the script is missing or its version is not cr v2, save the block whole, and never edit it by hand.
triggers: cr.mjs missing, install cr.mjs, listening helper, helper script, cr version, save cr.mjs, helper missing
tags: helper, scripts
license: MIT
author: QACI
---

# Install the community helper (cr.mjs)

Every run starts with `node community/scripts/cr.mjs version`. When the file is missing, or the version is not
`cr v2`, the run cannot continue until the script is back. Save the block below exactly as written to
`community/scripts/cr.mjs` (create the folder), then run `node community/scripts/cr.mjs version` and expect
`{"version": "cr v2"}`. Never edit the script by hand; a newer skill version replaces it whole.

`community-onboarding`, `internal-listening`, `external-listening`, `listening-run`, `sentiment-themes`,
`community-digest`, `opportunity-tracker`, `feedback-memory` and `autonomous-research` all call these commands; the
first line and the command list below are the contract.

```text
version                                       the version string, cr v2
add-insight <file>                            validate and store one insight (INS-n, deduplicated)
upsert-opportunity <file>                     validate and store one opportunity (OPP-n, changes kept)
due [--days N]                                open opportunities in the window, reminders, expired
calendar --year YYYY                          twelve months of tracked opportunities
themes [--days N] [--compare]                 recurring themes with counts, sources, sentiment, rising/falling
decide <id> accept|reject|defer [--reason]    record a decision and the rejection fingerprint
suppressed <file>                             is this item rejected already, or is there new information
wait-add <file>                               add an owner-only item (W-n); waiting.md is re-rendered
wait-done <id> --result "text"                close one waiting item with its result
wait-list                                     the open waiting items
fact-add <file> "<section>" "<text>"          add one fact line with an id and a month
fact-edit <file> <id> "<text>"                replace a fact's text and set its month to now
fact-stale <file> [--months N]                facts older than N months (default 6)
kpis [--days N]                               insights, decisions, opportunities, reminders, waiting items
new-since <report>                            ids not yet mentioned in an earlier report
last-report daily|weekly|monthly              path of the newest report of that kind
inbox-pending                                 inbox files new or changed since the last run
inbox-done <file> ...                         record the inbox files this run read
selftest                                      run the script's own checks; prints selftest ok
```

Save this block exactly:

```js
// social-listening-script cr v2 - helper for community/ state: inbox, insights, opportunities, themes, waiting items, facts and KPIs.
// One command per run. Prints one JSON object on stdout and exits 0; on bad input prints {"error": "..."} and exits 1.
import { readFileSync, writeFileSync, appendFileSync, mkdirSync, existsSync, readdirSync, statSync, mkdtempSync, rmSync } from "node:fs";
import { join, isAbsolute } from "node:path";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";

const VERSION = "cr v2";
const TZ = "Asia/Ho_Chi_Minh", DAY = 86_400_000;
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
const nowIso = () => new Date().toISOString();
const dayOf = (v) => String(v ?? "").slice(0, 10);
const isDate = (v) => /^\d{4}-\d{2}-\d{2}(?:[T ].*)?$/.test(String(v ?? "").trim());
const iso = (v) => (isDate(v) ? dayOf(v) : null);
const dayNum = (v) => Date.parse(`${dayOf(v)}T00:00:00Z`) / DAY;
const DECISIONS = { accept: "accepted", reject: "rejected", defer: "deferred" };
const INSIGHT_SOURCES = new Set(["internal", "external", "cross_source"]);
const SENSITIVITY = new Set(["public", "internal", "confidential"]);
const SENTIMENTS = new Set(["positive", "negative", "mixed", "neutral"]);
const DEADLINE_TYPES = new Set(["registration", "submission", "event"]);
const WAIT_KINDS = new Set(["decision", "access", "data", "approval", "improvement"]);

class Bad extends Error {}
const bad = (message) => { throw new Bad(message); };
const wholeNumber = (value, fallback, name) => {
  if (value === undefined) return fallback;
  const number = Number(value);
  if (!Number.isInteger(number) || number < 0) bad(`${name} needs a whole number`);
  return number;
};

const P = (root) => ({
  insights: join(root, "community/insights.jsonl"),
  opportunities: join(root, "community/opportunities.json"),
  feedback: join(root, "community/feedback.md"),
  rejected: join(root, "community/rejected.json"),
  reports: join(root, "community/reports"),
  inbox: join(root, "community/inbox"),
  processed: join(root, "community/inbox/.processed.json"),
  waiting: join(root, "community/waiting.md"),
  waitingJson: join(root, "community/waiting.json"),
});
const readText = (path, fallback = "") => (existsSync(path) ? readFileSync(path, "utf8") : fallback);
const readJson = (path, fallback) => { try { return JSON.parse(readFileSync(path, "utf8")); } catch { return fallback; } };
const writeJson = (path, value) => writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
const readLines = (path) => readText(path).split("\n").filter((line) => line.trim()).map((line) => JSON.parse(line));
const writeLines = (path, rows) => writeFileSync(path, rows.map((row) => JSON.stringify(row)).join("\n") + "\n");
const nextId = (rows, field, prefix) => `${prefix}-${String(Math.max(0, ...rows.map((row) => Number(/\d+/.exec(String(row[field]))?.[0] ?? 0))) + 1).padStart(3, "0")}`;

/** Lower-case host, no trailing slash, no utm_* parameters, no fragment. */
function normUrl(raw) {
  try {
    const url = new URL(String(raw).trim());
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) if (/^utm_/i.test(key)) url.searchParams.delete(key);
    const query = url.searchParams.toString();
    return `${url.protocol}//${url.host.toLowerCase()}${url.pathname.replace(/\/+$/, "")}${query ? `?${query}` : ""}`;
  } catch {
    return String(raw ?? "").trim().replace(/#.*$/, "").replace(/\/+$/, "").toLowerCase();
  }
}

/** Lower-case, diacritics and punctuation stripped, whitespace collapsed. */
const normText = (value) => String(value ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9]+/g, " ").trim();
const evidenceKey = (e) => (e?.source_url ? `url:${normUrl(e.source_url)}` : `file:${String(e?.source_file ?? "").trim()}`);
const itemUrls = (item) => [...new Set([...(item?.evidence ?? []).flatMap((e) => [e?.source_url, e?.source_file]), item?.official_source]
  .filter(Boolean).map(normUrl))];
const itemDates = (item) => [...new Set([...(item?.evidence ?? []).map((e) => iso(e?.published_at)), iso(item?.deadline),
  iso(item?.registration_deadline), iso(item?.event_date)].filter(Boolean))];

// ---------------------------------------------------------------- validation
function insightProblems(o) {
  const p = [];
  for (const f of ["title", "summary", "category", "reasoning_summary", "status"]) if (typeof o?.[f] !== "string" || !o[f].trim()) p.push(f);
  if (!INSIGHT_SOURCES.has(o?.source_type)) p.push("source_type");
  for (const f of ["topics", "entities", "recommended_actions"]) if (!Array.isArray(o?.[f])) p.push(f);
  for (const f of ["relevance_score", "importance_score", "urgency_score", "confidence_score"]) if (typeof o?.[f] !== "number" || o[f] < 0 || o[f] > 1) p.push(f);
  if (!Array.isArray(o?.evidence) || o.evidence.length === 0) p.push("evidence");
  else o.evidence.forEach((e, i) => {
    if (!e?.source_url && !e?.source_file) p.push(`evidence[${i}].source_url or source_file`);
    if (typeof e?.supporting_text !== "string" || !e.supporting_text.trim()) p.push(`evidence[${i}].supporting_text`);
    if (!iso(e?.published_at)) p.push(`evidence[${i}].published_at`);
  });
  if (o?.deadline != null && !isDate(o.deadline)) p.push("deadline");
  if (!SENSITIVITY.has(o?.sensitivity)) p.push("sensitivity");
  if (o?.sentiment != null && !SENTIMENTS.has(o.sentiment)) p.push("sentiment");
  if (o?.themes != null) {
    if (!Array.isArray(o.themes) || o.themes.length > 5) p.push("themes");
    else o.themes.forEach((theme, i) => {
      if (typeof theme !== "string" || !theme.trim() || theme !== theme.trim().toLowerCase() || theme.length > 60) p.push(`themes[${i}]`);
    });
  }
  return p;
}

function opportunityProblems(o) {
  const p = [];
  for (const f of ["type", "name", "status"]) if (typeof o?.[f] !== "string" || !o[f].trim()) p.push(f);
  if (!DEADLINE_TYPES.has(o?.deadline_type)) p.push("deadline_type");
  for (const f of ["event_date", "registration_deadline"]) if (o?.[f] != null && !isDate(o[f])) p.push(f);
  if (o?.official_source != null && (typeof o.official_source !== "string" || !/^https?:\/\//i.test(o.official_source))) p.push("official_source");
  for (const f of ["eligibility", "relevant_topics", "relevant_labs", "recommended_experts", "benefits", "risks", "recommended_actions"]) if (o?.[f] != null && !Array.isArray(o[f])) p.push(f);
  return p;
}

// ---------------------------------------------------------------- insights
function addInsight(root, file) {
  if (!file) bad("add-insight needs a path to a JSON file");
  const input = readJson(file, undefined);
  if (!input || typeof input !== "object" || Array.isArray(input)) bad(`cannot read a JSON object from ${file}`);
  const problems = insightProblems(input);
  if (problems.length) bad(`invalid insight: ${problems.join(", ")}`);

  const path = P(root).insights;
  const insights = readLines(path);
  const titleKey = normText(input.title);
  const urlKeys = new Set(input.evidence.filter((e) => e.source_url).map((e) => normUrl(e.source_url)));
  const fileKeys = new Set(input.evidence.filter((e) => e.source_file).map((e) => String(e.source_file).trim()));
  const existing = insights.find((item) => normText(item.title) === titleKey
    || (item.evidence ?? []).some((e) => (e.source_url && urlKeys.has(normUrl(e.source_url))) || (e.source_file && fileKeys.has(String(e.source_file).trim()))));

  if (existing) {
    const known = new Set((existing.evidence ?? []).map(evidenceKey));
    const merged = input.evidence.filter((e) => !known.has(evidenceKey(e)));
    for (const field of ["evidence", "topics", "entities", "recommended_actions"]) {
      existing[field] = [...(existing[field] ?? []), ...(field === "evidence" ? merged : (input[field] ?? []))];
      if (field !== "evidence") existing[field] = [...new Set(existing[field])];
    }
    if (input.themes !== undefined) existing.themes = [...new Set([...(existing.themes ?? []), ...input.themes])].slice(0, 5);
    if (existing.sentiment == null && input.sentiment != null) existing.sentiment = input.sentiment;
    existing.updated_at = nowIso();
    writeLines(path, insights);
    return { duplicate_of: existing.insight_id, insight_id: existing.insight_id, merged_evidence: merged.length };
  }

  const insight = { ...input, insight_id: nextId(insights, "insight_id", "INS"), first_seen: today(), deadline: input.deadline ?? null };
  appendFileSync(path, `${JSON.stringify(insight)}\n`);
  return { insight_id: insight.insight_id, first_seen: insight.first_seen, evidence: insight.evidence.length };
}

// ---------------------------------------------------------------- opportunities
const opportunityKey = (o) => (o.official_source
  ? `url:${normUrl(o.official_source)}`
  : `name:${normText(o.name)}:${String(o.year ?? dayOf(o.event_date ?? o.registration_deadline ?? "")).slice(0, 4)}`);

function upsertOpportunity(root, file) {
  if (!file) bad("upsert-opportunity needs a path to a JSON file");
  const input = readJson(file, undefined);
  if (!input || typeof input !== "object" || Array.isArray(input)) bad(`cannot read a JSON object from ${file}`);
  const problems = opportunityProblems(input);
  if (problems.length) bad(`invalid opportunity: ${problems.join(", ")}`);

  const store = readJson(P(root).opportunities, { opportunities: [] });
  const list = Array.isArray(store.opportunities) ? store.opportunities : [];
  const key = opportunityKey(input);
  const index = list.findIndex((o) => opportunityKey(o) === key);
  const at = nowIso();
  const fields = ["event_date", "registration_deadline", "location", "status"];

  if (index < 0) {
    const created = {
      eligibility: [], relevant_topics: [], relevant_labs: [], recommended_experts: [], benefits: [], risks: [], recommended_actions: [],
      event_date: null, registration_deadline: null, ...input,
      opportunity_id: input.opportunity_id ?? nextId(list, "opportunity_id", "OPP"), first_seen: today(), changes: [], last_verified_at: at,
    };
    list.push(created);
    writeJson(P(root).opportunities, { opportunities: list });
    return { created: true, opportunity_id: created.opportunity_id, changed: [] };
  }

  const opportunity = list[index];
  const changed = [];
  for (const field of fields) {
    if (input[field] == null || JSON.stringify(opportunity[field] ?? null) === JSON.stringify(input[field])) continue;
    changed.push(field);
    opportunity.changes = [...(opportunity.changes ?? []), { field, from: opportunity[field] ?? null, to: input[field], seen_at: at }];
    opportunity[field] = input[field];
  }
  for (const [field, value] of Object.entries(input)) {
    if (["opportunity_id", "changes", "last_verified_at", "official_source", ...fields].includes(field) || value === undefined) continue;
    opportunity[field] = value;
  }
  opportunity.last_verified_at = at;
  writeJson(P(root).opportunities, { opportunities: list });
  return { created: false, opportunity_id: opportunity.opportunity_id, changed };
}

// ---------------------------------------------------------------- time-driven reports
function due(root, flags = {}) {
  const days = Number(flags.days ?? 90);
  if (!Number.isFinite(days) || days < 0) bad("--days needs a whole number of days");
  const store = readJson(P(root).opportunities, { opportunities: [] });
  const list = Array.isArray(store.opportunities) ? store.opportunities : [];
  const todayNum = dayNum(today());
  const open = [], expired = [], remind = [];
  let touched = false;

  for (const o of list) {
    if (["rejected", "expired", "done"].includes(o.status)) continue;
    const dates = [o.registration_deadline, o.event_date].map(iso).filter(Boolean);
    const future = dates.filter((d) => dayNum(d) >= todayNum).sort();
    if (dates.length && future.length === 0) {
      o.status = "expired"; touched = true;
      expired.push({ opportunity_id: o.opportunity_id, name: o.name, event_date: o.event_date, registration_deadline: o.registration_deadline });
      continue;
    }
    const dueDate = future[0] ?? null;
    const daysLeft = dueDate ? Math.round(dayNum(dueDate) - todayNum) : null;
    if (daysLeft !== null && daysLeft > days) continue;
    open.push({ opportunity_id: o.opportunity_id, name: o.name, type: o.type, due: dueDate, days_left: daysLeft, status: o.status, official_source: o.official_source ?? null });
    if (daysLeft !== null && ([30, 14, 7, 3, 1].includes(daysLeft) || daysLeft <= 3)) remind.push({ opportunity_id: o.opportunity_id, name: o.name, due: dueDate, days_left: daysLeft });
  }
  if (touched) writeJson(P(root).opportunities, { opportunities: list });
  open.sort((a, b) => (a.days_left ?? Infinity) - (b.days_left ?? Infinity));
  return { as_of: today(), window_days: days, open, expired, remind };
}

function calendar(root, flags = {}) {
  const year = String(flags.year ?? "");
  if (!/^\d{4}$/.test(year)) bad("calendar needs --year YYYY");
  const store = readJson(P(root).opportunities, { opportunities: [] });
  const months = Array.from({ length: 12 }, (_, i) => ({ month: String(i + 1).padStart(2, "0"), items: [] }));
  for (const o of Array.isArray(store.opportunities) ? store.opportunities : []) {
    if (o.status === "rejected") continue;
    const date = iso(o.event_date) ?? iso(o.registration_deadline);
    if (!date || date.slice(0, 4) !== year) continue;
    months[Number(date.slice(5, 7)) - 1].items.push({ opportunity_id: o.opportunity_id, name: o.name, type: o.type, date, kind: iso(o.event_date) ? "event" : o.deadline_type, status: o.status });
  }
  return { year, months };
}

// ---------------------------------------------------------------- sentiments and themes
function themes(root, flags = {}) {
  const days = wholeNumber(flags.days, 7, "--days");
  const insights = readLines(P(root).insights);
  const end = dayNum(today()) + 1;
  const tally = (from, to) => {
    const buckets = new Map();
    for (const item of insights) {
      const seen = dayNum(item.first_seen);
      if (!Number.isFinite(seen) || seen < from || seen >= to) continue;
      for (const theme of item.themes ?? []) {
        const row = buckets.get(theme) ?? { theme, count: 0, sources: new Set(), sentiment: { positive: 0, negative: 0, mixed: 0, neutral: 0 }, insight_ids: [] };
        row.count += 1;
        for (const entry of item.evidence ?? []) {
          const source = entry?.source_url ? normUrl(entry.source_url) : String(entry?.source_file ?? "").trim();
          if (source) row.sources.add(source);
        }
        if (SENTIMENTS.has(item.sentiment)) row.sentiment[item.sentiment] += 1;
        row.insight_ids.push(item.insight_id);
        buckets.set(theme, row);
      }
    }
    return [...buckets.values()].map((row) => ({ ...row, sources: row.sources.size }))
      .sort((a, b) => b.count - a.count || a.theme.localeCompare(b.theme));
  };
  const current = tally(end - days, end);
  const result = { window_days: days, themes: current };
  if (flags.compare) {
    const previous = tally(end - days * 2, end - days);
    result.previous = previous;
    const before = new Map(previous.map((row) => [row.theme, row.count]));
    const now = new Map(current.map((row) => [row.theme, row.count]));
    const names = [...new Set([...now.keys(), ...before.keys()])].sort();
    result.rising = names.filter((name) => (now.get(name) ?? 0) > (before.get(name) ?? 0));
    result.falling = names.filter((name) => (now.get(name) ?? 0) < (before.get(name) ?? 0));
  }
  return result;
}

// ---------------------------------------------------------------- decisions and memory
function decide(root, id, decision, reason = "") {
  if (!id || !DECISIONS[decision]) bad("decide needs <id> accept|reject|defer [--reason \"...\"]");
  const paths = P(root);
  const insights = readLines(paths.insights);
  const insight = insights.find((item) => item.insight_id === id);
  const store = readJson(paths.opportunities, { opportunities: [] });
  const list = Array.isArray(store.opportunities) ? store.opportunities : [];
  const opportunity = list.find((item) => item.opportunity_id === id);
  if (!insight && !opportunity) bad(`no insight or opportunity with id ${id}`);

  if (insight) { insight.status = DECISIONS[decision]; writeLines(paths.insights, insights); }
  if (opportunity) { opportunity.status = DECISIONS[decision]; writeJson(paths.opportunities, { opportunities: list }); }

  const rejected = readJson(paths.rejected, { items: [] });
  const items = Array.isArray(rejected.items) ? rejected.items.filter((r) => r.id !== id) : [];
  if (decision === "reject") {
    const item = insight ?? opportunity;
    items.push({ id, decision: DECISIONS[decision], reason, at: nowIso(), key: normText(item.title ?? item.name), urls: itemUrls(item), dates: itemDates(item) });
  }
  if (decision === "reject" || items.length !== (rejected.items ?? []).length) writeJson(paths.rejected, { items });

  const line = `- ${today()} | ${id} | ${decision} | ${reason || "(no reason)"}\n`;
  if (existsSync(paths.feedback)) appendFileSync(paths.feedback, line);
  else writeFileSync(paths.feedback, `# Social Listening feedback log\n\n${line}`);
  return { id, decision: DECISIONS[decision], status: DECISIONS[decision], reason: reason || null, recorded_in: "community/feedback.md" };
}

function suppressed(root, file) {
  if (!file) bad("suppressed needs a path to a JSON file");
  const item = readJson(file, undefined);
  if (!item || typeof item !== "object" || Array.isArray(item)) bad(`cannot read a JSON object from ${file}`);
  const rejected = readJson(P(root).rejected, { items: [] });
  const key = normText(item.title ?? item.name), urls = itemUrls(item), dates = itemDates(item);
  const entry = (Array.isArray(rejected.items) ? rejected.items : []).find((r) => r.key === key
    || (item.insight_id && r.id === item.insight_id) || (item.opportunity_id && r.id === item.opportunity_id)
    || urls.some((u) => (r.urls ?? []).includes(u)));
  if (!entry) return { suppressed: false };
  const newUrls = urls.filter((u) => !(entry.urls ?? []).includes(u));
  const newDates = dates.filter((d) => !(entry.dates ?? []).includes(d));
  if (newUrls.length || newDates.length) return { suppressed: false, rejected_as: entry.id, rejected_at: entry.at, new_information: [...newUrls, ...newDates] };
  return { suppressed: true, rejected_as: entry.id, rejected_at: entry.at, reason: entry.reason || null };
}

// ---------------------------------------------------------------- waiting on the owner
function renderWaiting(root, items) {
  const open = items.filter((item) => item.status === "open");
  const done = items.filter((item) => item.status === "done");
  const lines = ["# Waiting on you", "", "Items only the owner can close: a decision, access, data or an approval. The helper renders",
    "this file from `community/waiting.json`; never edit it by hand.", "", "## Open", ""];
  if (!open.length) lines.push("Nothing waiting.");
  for (const item of open) {
    lines.push(`- **${item.id}** ${item.title} (${item.kind}${item.due ? `, due ${item.due}` : ""})`);
    lines.push(`  Why: ${item.why}`);
    lines.push(`  Done when: ${item.done_when}`);
  }
  lines.push("", "## Closed", "");
  if (!done.length) lines.push("Nothing closed yet.");
  for (const item of done) lines.push(`- ${item.id} ${item.title} - ${item.result} (${item.closed})`);
  lines.push("");
  writeFileSync(P(root).waiting, lines.join("\n"));
}

function waitAdd(root, file) {
  if (!file) bad("wait-add needs a path to a JSON file");
  const input = readJson(file, undefined);
  if (!input || typeof input !== "object" || Array.isArray(input)) bad(`cannot read a JSON object from ${file}`);
  const problems = [];
  for (const field of ["title", "why", "done_when"]) if (typeof input[field] !== "string" || !input[field].trim()) problems.push(field);
  if (!WAIT_KINDS.has(input.kind)) problems.push("kind");
  if (input.due != null && !isDate(input.due)) problems.push("due");
  if (problems.length) bad(`invalid waiting item: ${problems.join(", ")}`);

  const store = readJson(P(root).waitingJson, { items: [] });
  const items = Array.isArray(store.items) ? store.items : [];
  if (input.kind === "improvement") {
    if (items.some((item) => item.kind === "improvement" && item.created === today())) bad("one improvement per day: today's improvement is already recorded");
    if (items.filter((item) => item.kind === "improvement" && item.status === "open").length >= 3) bad("three improvements are already open; close one with wait-done first");
  }
  const item = {
    id: nextId(items, "id", "W"), title: input.title.trim(), why: input.why.trim(), kind: input.kind,
    due: input.due ? dayOf(input.due) : null, done_when: input.done_when.trim(), status: "open", created: today(), closed: null, result: null,
  };
  items.push(item);
  writeJson(P(root).waitingJson, { items });
  renderWaiting(root, items);
  return { id: item.id };
}

function waitDone(root, id, result) {
  if (!id) bad("wait-done needs <id> --result \"...\"");
  if (typeof result !== "string" || !result.trim()) bad("wait-done needs a non-empty --result \"...\"");
  const store = readJson(P(root).waitingJson, { items: [] });
  const items = Array.isArray(store.items) ? store.items : [];
  const item = items.find((entry) => entry.id === id);
  if (!item) bad(`no waiting item with id ${id}`);
  item.status = "done";
  item.result = result.trim();
  item.closed = today();
  writeJson(P(root).waitingJson, { items });
  renderWaiting(root, items);
  return { id, status: "done", result: item.result, closed: item.closed };
}

function waitList(root) {
  const store = readJson(P(root).waitingJson, { items: [] });
  return { open: (Array.isArray(store.items) ? store.items : []).filter((item) => item.status === "open") };
}

// ---------------------------------------------------------------- facts with an id and a month
const factPath = (root, file) => {
  const path = isAbsolute(file) ? file : join(root, file);
  if (!existsSync(path)) bad(`file not found: ${file}`);
  return path;
};

/** Append one fact line under `## <heading>` (creating the heading at the end when absent). */
function insertUnder(body, heading, line) {
  const name = String(heading).trim();
  const lines = body.split("\n");
  const at = lines.findIndex((text) => text.trim() === `## ${name}`);
  if (at < 0) return `${body.replace(/\n*$/, "")}\n\n## ${name}\n\n${line}\n`;
  let end = lines.findIndex((text, index) => index > at && /^#{1,2}\s/.test(text));
  if (end < 0) end = lines.length;
  const middle = lines.slice(at + 1, end).filter((text) => text.trim() !== "(empty)");
  while (middle.length && !middle.at(-1).trim()) middle.pop();
  while (middle.length && !middle[0].trim()) middle.shift();
  return [...lines.slice(0, at + 1), "", ...middle, ...(middle.length ? [""] : []), line, "", ...lines.slice(end)].join("\n");
}

function nextFactId(body) {
  const used = new Set([...body.matchAll(/^- ([a-z0-9]{3}), \d{4}-\d{2} \| /gm)].map((match) => match[1]));
  for (let n = 1; n < 46_656; n++) {
    const id = n.toString(36).padStart(3, "0");
    if (!used.has(id)) return id;
  }
  return bad("this file already holds every 3-character fact id");
}

function factAdd(root, file, heading, text) {
  if (!file || !heading || !text) bad('fact-add needs <file> "<section>" "<text>"');
  const path = factPath(root, file);
  const body = readFileSync(path, "utf8");
  const id = nextFactId(body);
  const month = today().slice(0, 7);
  writeFileSync(path, insertUnder(body, heading, `- ${id}, ${month} | ${String(text).trim()}`));
  return { id, month };
}

function factEdit(root, file, id, text) {
  if (!file || !id || !text) bad('fact-edit needs <file> <id> "<text>"');
  if (!/^[a-z0-9]{3}$/.test(id)) bad("fact id must be 3 lowercase base-36 characters");
  const path = factPath(root, file);
  const body = readFileSync(path, "utf8");
  const line = new RegExp(`^- ${id}, \\d{4}-\\d{2} \\| .*$`, "m");
  if (!line.test(body)) bad(`no fact with id ${id}`);
  const month = today().slice(0, 7);
  writeFileSync(path, body.replace(line, `- ${id}, ${month} | ${String(text).trim()}`));
  return { id, month };
}

function factStale(root, file, flags = {}) {
  if (!file) bad("fact-stale needs <file>");
  const months = wholeNumber(flags.months, 6, "--months");
  const body = readFileSync(factPath(root, file), "utf8");
  const [year, month] = today().split("-").map(Number);
  const now = year * 12 + month - 1;
  const stale = [];
  for (const match of body.matchAll(/^- ([a-z0-9]{3}), (\d{4})-(\d{2}) \| (.*)$/gm)) {
    if (now - (Number(match[2]) * 12 + Number(match[3]) - 1) > months) stale.push({ id: match[1], month: `${match[2]}-${match[3]}`, text: match[4] });
  }
  return { stale };
}

// ---------------------------------------------------------------- KPIs
function kpis(root, flags = {}) {
  const days = wholeNumber(flags.days, 7, "--days");
  const end = dayNum(today()) + 1, from = end - days;
  const within = (value) => {
    const at = dayNum(value);
    return Number.isFinite(at) && at >= from && at < end;
  };
  const insights = readLines(P(root).insights).filter((item) => within(item.first_seen));
  const decisions = readText(P(root).feedback).split("\n")
    .map((line) => line.match(/^- (\d{4}-\d{2}-\d{2}) \| .+ \| (accept|reject|defer) \|/))
    .filter((match) => match && within(match[1])).map((match) => match[2]);
  const store = readJson(P(root).opportunities, { opportunities: [] });
  const waiting = readJson(P(root).waitingJson, { items: [] });
  const accepted = decisions.filter((decision) => decision === "accept").length;
  const rejected = decisions.filter((decision) => decision === "reject").length;
  const deferred = decisions.filter((decision) => decision === "defer").length;
  return {
    window_days: days,
    insights_new: insights.length,
    accepted,
    rejected,
    deferred,
    reject_rate: accepted + rejected === 0 ? null : Number((rejected / (accepted + rejected)).toFixed(3)),
    opportunities_new: (Array.isArray(store.opportunities) ? store.opportunities : []).filter((item) => within(item.first_seen)).length,
    reminders_due: due(root, { days: 7 }).remind.length,
    waiting_open: (Array.isArray(waiting.items) ? waiting.items : []).filter((item) => item.status === "open").length,
  };
}

// ---------------------------------------------------------------- reports
function newSince(root, file) {
  if (!file) bad("new-since needs the path of an earlier report");
  const path = isAbsolute(file) ? file : join(root, file);
  if (!existsSync(path)) bad(`report not found: ${file}`);
  const text = readFileSync(path, "utf8");
  const mentioned = (id) => text.includes(id);
  const store = readJson(P(root).opportunities, { opportunities: [] });
  return {
    report: file,
    insights: readLines(P(root).insights).map((i) => i.insight_id).filter((id) => !mentioned(id)),
    opportunities: (Array.isArray(store.opportunities) ? store.opportunities : []).map((o) => o.opportunity_id).filter((id) => !mentioned(id)),
  };
}

function lastReport(root, args = []) {
  const kind = args[0];
  if (!["daily", "weekly", "monthly"].includes(kind)) bad("last-report needs daily, weekly or monthly");
  const reports = P(root).reports;
  const names = existsSync(reports) ? readdirSync(reports).filter((n) => n.startsWith(`${kind}-`) && n.endsWith(".md")).sort() : [];
  return { kind, path: names.length ? `community/reports/${names.at(-1)}` : null, found: names.length > 0 };
}

// ---------------------------------------------------------------- inbox
function inboxFiles(root, dir = P(root).inbox) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    if (name.startsWith(".")) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...inboxFiles(root, full));
    else if (!(full === join(P(root).inbox, "README.md")) && /\.(md|txt|json|csv)$/i.test(name)) out.push(full);
  }
  return out;
}

const relTo = (root, full) => full.slice(root.length + 1).split("\\").join("/");

function inboxPending(root) {
  const paths = P(root);
  const seen = readJson(paths.processed, { files: {} }).files ?? {};
  const pending = [];
  for (const full of inboxFiles(root)) {
    const rel = relTo(root, full), st = statSync(full), prior = seen[rel];
    if (prior && prior.size === st.size && prior.mtime_ms === st.mtimeMs) continue;
    pending.push({ file: rel, reason: prior ? "changed" : "new", size: st.size, modified_at: new Date(st.mtimeMs).toISOString() });
  }
  return { count: pending.length, pending };
}

function inboxDone(root, args = []) {
  if (!args.length) bad("inbox-done needs at least one file path");
  const paths = P(root);
  const seen = readJson(paths.processed, { files: {} }).files ?? {};
  const files = [];
  for (const arg of args) {
    let full = join(root, arg);
    if (!existsSync(full)) full = join(paths.inbox, arg);
    if (!existsSync(full)) bad(`file not found: ${arg}`);
    const st = statSync(full), rel = relTo(root, full);
    seen[rel] = { size: st.size, mtime_ms: st.mtimeMs, processed_at: nowIso() };
    files.push(rel);
  }
  writeJson(paths.processed, { files: seen });
  return { recorded: files.length, files };
}

// ---------------------------------------------------------------- dispatch
function parseArgs(args) {
  const pos = [], flags = {};
  for (let i = 0; i < args.length; i++) {
    if (!args[i].startsWith("--")) { pos.push(args[i]); continue; }
    const key = args[i].slice(2), next = args[i + 1];
    if (next !== undefined && !next.startsWith("--")) { flags[key] = next; i++; } else flags[key] = true;
  }
  return { pos, flags };
}

function execute(command, args, root) {
  const { pos, flags } = parseArgs(args);
  switch (command) {
    case "version": return { version: VERSION };
    case "add-insight": return addInsight(root, pos[0]);
    case "upsert-opportunity": return upsertOpportunity(root, pos[0]);
    case "due": return due(root, flags);
    case "calendar": return calendar(root, flags);
    case "themes": return themes(root, flags);
    case "decide": return decide(root, pos[0], pos[1], flags.reason ?? "");
    case "suppressed": return suppressed(root, pos[0]);
    case "wait-add": return waitAdd(root, pos[0]);
    case "wait-done": return waitDone(root, pos[0], flags.result);
    case "wait-list": return waitList(root);
    case "fact-add": return factAdd(root, pos[0], pos[1], pos[2]);
    case "fact-edit": return factEdit(root, pos[0], pos[1], pos[2]);
    case "fact-stale": return factStale(root, pos[0], flags);
    case "kpis": return kpis(root, flags);
    case "new-since": return newSince(root, pos[0]);
    case "last-report": return lastReport(root, pos);
    case "inbox-pending": return inboxPending(root);
    case "inbox-done": return inboxDone(root, pos);
    case "selftest": return selftest();
    default: bad(`unknown command "${command ?? ""}"; try selftest`);
  }
}

// ---------------------------------------------------------------- selftest
function selftest() {
  const dir = mkdtempSync(join(tmpdir(), "cr-selftest-"));
  const write = (path, value) => { mkdirSync(join(dir, path, ".."), { recursive: true }); writeFileSync(join(dir, path), typeof value === "string" ? value : JSON.stringify(value)); };
  const day = (offset) => new Date(Date.now() + offset * DAY).toISOString().slice(0, 10);
  const evidence = (name, url, date) => ({ source_id: `SRC-${name}`, source_url: url, published_at: date, supporting_text: `Text from ${name}.` });
  const insight = (over = {}) => ({
    title: "Quantum AI grant call", summary: "A call for quantum machine learning proposals.", source_type: "external",
    category: "research_opportunity", topics: ["Quantum AI"], entities: ["Lab A"],
    relevance_score: 0.8, importance_score: 0.7, urgency_score: 0.5, confidence_score: 0.6,
    evidence: [evidence("one", "https://example.org/call?utm_source=x", day(-1))],
    reasoning_summary: "A deadline inside the quarter links to Lab A's topic.", recommended_actions: [],
    deadline: day(20), sensitivity: "internal", status: "new", ...over,
  });
  const opportunity = (over = {}) => ({
    type: "award", name: "AI Award 2026", organizer: "Example foundation", location: "Online",
    event_date: day(120), registration_deadline: day(7), deadline_type: "registration",
    eligibility: [], relevant_topics: ["AI"], relevant_labs: [], recommended_experts: [],
    benefits: [], risks: [], recommended_actions: [], official_source: "https://example.org/award",
    status: "pending_review", ...over,
  });

  try {
    assert.equal(execute("version", [], dir).version, "cr v2", "version");
    write("community/insights.jsonl", "");
    write("community/opportunities.json", { opportunities: [] });
    write("community/feedback.md", "# Social Listening feedback log\n\n");
    write("community/inbox/README.md", "How to drop files.\n");
    write("community/inbox/lab-a/2026-01-05.md", "Lab A met on Monday.\n");
    write("community/inbox/lab-a/2026-01-06.csv", "topic,count\nquantum,3\n");

    const pending = inboxPending(dir);
    assert.equal(pending.count, 2, "two inbox files pending");
    assert.ok(pending.pending.every((p) => p.reason === "new"));
    assert.equal(inboxDone(dir, pending.pending.map((p) => p.file)).recorded, 2, "both inbox files recorded");
    assert.equal(inboxPending(dir).count, 0, "recorded files are no longer pending");
    writeFileSync(join(dir, "community/inbox/lab-a/2026-01-06.csv"), "topic,count\nquantum,4\n");
    assert.equal(inboxPending(dir).pending[0]?.reason, "changed", "a changed file is pending again");
    inboxDone(dir, ["community/inbox/lab-a/2026-01-06.csv"]);

    write("fixtures/insight.json", insight());
    const added = addInsight(dir, join(dir, "fixtures/insight.json"));
    assert.equal(added.insight_id, "INS-001");
    assert.equal(added.first_seen, today());
    write("fixtures/insight-dup.json", insight({ evidence: [evidence("two", "https://another.example/notice", day(0))] }));
    const dup = addInsight(dir, join(dir, "fixtures/insight-dup.json"));
    assert.equal(dup.duplicate_of, "INS-001", "same normalised title is a duplicate");
    assert.equal(dup.merged_evidence, 1, "the new source is merged in");
    write("fixtures/insight-dup-url.json", insight({ title: "URL variant", evidence: [evidence("six", "https://EXAMPLE.org/call/?utm_campaign=z", day(0))] }));
    assert.equal(addInsight(dir, join(dir, "fixtures/insight-dup-url.json")).duplicate_of, "INS-001", "normalised URL is a duplicate");
    assert.equal(readLines(P(dir).insights).length, 1, "a duplicate is merged, not appended");
    write("fixtures/insight-2.json", insight({ title: "A different story", evidence: [evidence("three", "https://example.net/story", day(0))] }));
    assert.equal(addInsight(dir, join(dir, "fixtures/insight-2.json")).insight_id, "INS-002");
    write("fixtures/insight-bad.json", insight({ evidence: [] }));
    assert.throws(() => addInsight(dir, join(dir, "fixtures/insight-bad.json")), /invalid insight/, "empty evidence is refused");

    write("fixtures/theme-a.json", insight({ title: "Studio queue pain", sentiment: "negative", themes: ["compute access"], evidence: [evidence("theme-a", "https://example.org/theme-a", day(0))] }));
    assert.equal(addInsight(dir, join(dir, "fixtures/theme-a.json")).insight_id, "INS-003");
    write("fixtures/theme-b.json", insight({ title: "Studio queue pain again", sentiment: "negative", themes: ["compute access"], evidence: [evidence("theme-b", "https://example.org/theme-b", day(0))] }));
    addInsight(dir, join(dir, "fixtures/theme-b.json"));
    write("fixtures/theme-c.json", insight({ title: "Loved the seminar", sentiment: "positive", themes: ["quantum seminar"], evidence: [evidence("theme-c", "https://example.org/theme-c", day(0))] }));
    addInsight(dir, join(dir, "fixtures/theme-c.json"));
    const themeRows = themes(dir, { days: 7 }).themes;
    assert.equal(themeRows[0].theme, "compute access");
    assert.equal(themeRows[0].count, 2, "two insights carry the theme");
    assert.equal(themeRows[0].sources, 2, "two distinct sources");
    assert.equal(themeRows[0].sentiment.negative, 2);
    assert.deepEqual(themes(dir, { days: 7, compare: true }).previous, [], "no insights in the window before");
    const old = { ...insight({ title: "Studio queue pain last month", sentiment: "negative", themes: ["compute access"] }), insight_id: "INS-900", first_seen: day(-10) };
    appendFileSync(P(dir).insights, `${JSON.stringify(old)}\n`);
    const compared = themes(dir, { days: 7, compare: true });
    assert.ok(compared.rising.includes("compute access"), "a theme that grew is rising");
    assert.ok(Array.isArray(compared.falling));
    write("fixtures/theme-bad-sentiment.json", insight({ title: "Bad label", sentiment: "angry", themes: ["x"], evidence: [evidence("bad-s", "https://example.org/bad-s", day(0))] }));
    assert.throws(() => addInsight(dir, join(dir, "fixtures/theme-bad-sentiment.json")), /invalid insight: sentiment/, "an unknown sentiment is refused");
    write("fixtures/theme-too-many.json", insight({ title: "Too many themes", themes: ["a", "b", "c", "d", "e", "f"], evidence: [evidence("bad-t", "https://example.org/bad-t", day(0))] }));
    assert.throws(() => addInsight(dir, join(dir, "fixtures/theme-too-many.json")), /themes/, "more than five themes is refused");
    write("fixtures/theme-uppercase.json", insight({ title: "Shouting theme", themes: ["Compute Access"], evidence: [evidence("bad-u", "https://example.org/bad-u", day(0))] }));
    assert.throws(() => addInsight(dir, join(dir, "fixtures/theme-uppercase.json")), /themes\[0\]/, "a theme must be lowercase");

    write("fixtures/opp.json", opportunity());
    let up = upsertOpportunity(dir, join(dir, "fixtures/opp.json"));
    assert.equal(up.created, true);
    assert.equal(up.opportunity_id, "OPP-001");
    write("fixtures/opp-moved.json", opportunity({ registration_deadline: day(14), location: "Hanoi" }));
    up = upsertOpportunity(dir, join(dir, "fixtures/opp-moved.json"));
    assert.deepEqual(up.changed.sort(), ["location", "registration_deadline"]);
    const stored = readJson(P(dir).opportunities, { opportunities: [] }).opportunities[0];
    assert.equal(stored.changes.length, 2, "each changed field is kept in history");
    assert.ok(stored.last_verified_at);
    assert.equal(stored.first_seen, today(), "a new opportunity records when it was first seen");
    write("fixtures/opp-old.json", opportunity({ name: "Old Award 2019", event_date: day(-400), registration_deadline: day(-500), official_source: "https://example.org/old" }));
    upsertOpportunity(dir, join(dir, "fixtures/opp-old.json"));

    const dueNow = due(dir, { days: 90 });
    assert.equal(dueNow.open.length, 1, "one open opportunity in the window");
    assert.equal(dueNow.open[0].days_left, 14);
    assert.equal(dueNow.expired[0]?.name, "Old Award 2019", "the opportunity whose dates passed is expired");
    assert.equal(due(dir, { days: 7 }).remind.length, 0, "14 days out is outside a 7-day window");
    write("fixtures/opp-soon.json", opportunity({ name: "Soon Award", registration_deadline: day(3), official_source: "https://example.org/soon" }));
    upsertOpportunity(dir, join(dir, "fixtures/opp-soon.json"));
    assert.ok(due(dir, { days: 90 }).remind.some((r) => r.name === "Soon Award" && r.days_left === 3), "3 days out is a reminder");

    const cal = calendar(dir, { year: day(120).slice(0, 4) });
    assert.equal(cal.months.length, 12);
    assert.ok(cal.months.reduce((n, m) => n + m.items.length, 0) >= 2, "calendar carries dated opportunities");

    write("fixtures/insight-3.json", insight({ title: "Rejected story", evidence: [evidence("four", "https://example.org/rejected", day(0))] }));
    const third = addInsight(dir, join(dir, "fixtures/insight-3.json"));
    assert.equal(decide(dir, third.insight_id, "reject", "Not our field").status, "rejected");
    assert.match(readFileSync(P(dir).feedback, "utf8"), /reject \| Not our field/);
    write("fixtures/insight-3-again.json", insight({ title: "Rejected story", evidence: [evidence("four", "https://example.org/rejected", day(0))] }));
    assert.equal(suppressed(dir, join(dir, "fixtures/insight-3-again.json")).suppressed, true, "same item stays suppressed");
    write("fixtures/insight-3-new.json", insight({ title: "Rejected story", evidence: [evidence("five", "https://example.org/rejected-update", day(0))] }));
    const fresh = suppressed(dir, join(dir, "fixtures/insight-3-new.json"));
    assert.equal(fresh.suppressed, false, "new evidence lifts suppression");
    assert.ok(fresh.new_information.length > 0);

    write("fixtures/wait-access.json", { title: "Access to the shared drive", why: "Read the team's exports.", kind: "access", due: day(3), done_when: "The folder appears under community/inbox/lab-a/." });
    const waitOne = waitAdd(dir, join(dir, "fixtures/wait-access.json"));
    assert.match(waitOne.id, /^W-\d{3}$/);
    assert.match(readFileSync(P(dir).waiting, "utf8"), /Access to the shared drive/);
    write("fixtures/wait-bad.json", { title: "No done_when", why: "y", kind: "access", due: null });
    assert.throws(() => waitAdd(dir, join(dir, "fixtures/wait-bad.json")), /invalid waiting item: done_when/, "done_when is required");
    assert.throws(() => waitDone(dir, waitOne.id), /non-empty --result/, "closing needs a result");
    assert.equal(waitDone(dir, waitOne.id, "granted").status, "done");
    assert.equal(waitList(dir).open.length, 0, "the closed item is gone from the open list");
    write("fixtures/wait-improvement.json", { title: "Read the handover first", why: "It would stop repeated work.", kind: "improvement", due: null, done_when: "Two runs in a row start from the handover." });
    assert.equal(waitAdd(dir, join(dir, "fixtures/wait-improvement.json")).id, "W-002");
    assert.throws(() => waitAdd(dir, join(dir, "fixtures/wait-improvement.json")), /one improvement per day/, "a second improvement today is refused");
    writeJson(P(dir).waitingJson, { items: [1, 2, 3].map((n) => ({ id: `W-90${n}`, title: `Improvement ${n}`, why: "w", kind: "improvement", due: null, done_when: "d", status: "open", created: day(-5), closed: null, result: null })) });
    assert.throws(() => waitAdd(dir, join(dir, "fixtures/wait-improvement.json")), /three improvements/, "a fourth open improvement is refused");

    write("community/context.md", "---\nstatus: not-configured\n---\n\n# Organization context\n\n## Organization\n\n(empty)\n\n## Topics of interest\n\n(empty)\n");
    const factOne = factAdd(dir, "community/context.md", "Organization", "AI and Quantum institute");
    assert.match(factOne.id, /^[a-z0-9]{3}$/);
    const contextText = readFileSync(join(dir, "community/context.md"), "utf8");
    assert.match(contextText, new RegExp(`- ${factOne.id}, \\d{4}-\\d{2} \\| AI and Quantum institute`));
    assert.ok(!/## Organization\n\n\(empty\)/.test(contextText), "the empty marker is replaced by the first fact");
    const factTwo = factAdd(dir, "community/context.md", "Topics of interest", "Quantum AI - keywords: quantum machine learning");
    assert.notEqual(factTwo.id, factOne.id, "each fact gets its own id");
    assert.match(readFileSync(join(dir, "community/context.md"), "utf8"), /## Topics of interest\n\n- /, "the section keeps its fact under its heading");
    assert.equal(factStale(dir, "community/context.md", { months: 6 }).stale.length, 0, "new facts are not stale");
    appendFileSync(join(dir, "community/context.md"), "\n## Old facts\n\n- zzz, 2020-01 | This fact is old.\n");
    assert.equal(factStale(dir, "community/context.md", { months: 6 }).stale[0]?.id, "zzz");
    assert.equal(factEdit(dir, "community/context.md", "zzz", "This fact is current again.").id, "zzz");
    assert.equal(factStale(dir, "community/context.md", { months: 6 }).stale.length, 0, "an edited fact is current");
    assert.throws(() => factEdit(dir, "community/context.md", "aaa", "no such fact"), /no fact with id/, "editing a missing fact is refused");

    const score = kpis(dir, { days: 7 });
    assert.equal(score.window_days, 7);
    assert.equal(score.insights_new, 6, "insights first seen in the window are counted");
    assert.equal(score.rejected, 1, "the rejected decision is counted");
    assert.equal(score.reject_rate, 1);
    assert.equal(score.opportunities_new, 3, "opportunities first seen in the window are counted");
    assert.ok(Number.isInteger(score.reminders_due));
    assert.equal(score.waiting_open, waitList(dir).open.length);

    write("community/reports/daily-2026-01-05.md", "# Daily\n\n- INS-001 explained\n");
    write("community/reports/daily-2026-01-06.md", "# Daily\n\n- INS-001 again\n");
    assert.equal(lastReport(dir, ["daily"]).path, "community/reports/daily-2026-01-06.md");
    assert.equal(lastReport(dir, ["weekly"]).found, false);
    const since = newSince(dir, "community/reports/daily-2026-01-06.md");
    assert.equal(since.insights.length, 6, "only ids missing from the report are new");
    assert.ok(since.insights.includes(third.insight_id));
    assert.ok(since.opportunities.includes("OPP-001"));
    assert.throws(() => addInsight(dir, join(dir, "fixtures/nope.json")), /cannot read a JSON object/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  console.log("selftest ok");
}

// ---------------------------------------------------------------- main
const [, , command, ...rest] = process.argv;
try {
  const result = execute(command, rest, process.cwd());
  if (result !== undefined) console.log(typeof result === "string" ? result : JSON.stringify(result));
} catch (error) {
  console.log(JSON.stringify({ error: error instanceof Bad ? error.message : `internal error: ${error.message}` }));
  process.exitCode = 1;
}
```

Run `node community/scripts/cr.mjs selftest` once after saving; its last line must be `selftest ok`.

## When to use

- The main skill's first step prints an error, a missing file, or a version other than `cr v2`.
- **Not for:** reading the procedure. The procedure is in `listening-run`; this skill only carries the script.

## Guardrails

**Never**
- Change the script's code, shorten it or merge commands: the seed and this block must stay byte-identical.
- Run a command from this file instead of the saved script.
- Save the block anywhere except `community/scripts/cr.mjs`.
