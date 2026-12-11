---
name: listening-helper
title: Install the listening helper (cr.mjs)
description: The exact source of listening/cr.mjs; read it only when the script is missing or its version is not cr v5, save the block whole, and never edit it by hand.
triggers: cr.mjs missing, install cr.mjs, listening helper, helper script, cr version, save cr.mjs, helper missing
tags: helper, scripts
license: Unspecified
author: QACI Duo
---

# Install the listening helper (cr.mjs)

Every run starts with `node listening/cr.mjs version`. When the file is missing, or the version is not `cr v5`, the run cannot continue until the script is back. Save the block below exactly as written to `listening/cr.mjs` (create the folder), then run `node listening/cr.mjs version` and expect `{"version": "cr v5"}`. Never edit the script by hand; a newer skill version replaces it whole.

`listening-onboarding`, `listening-first-run`, `listen-internal`, `listen-external`, `sentiment-themes`, `opportunities`, `digest` and `feedback` all call these commands; the first line and the command list below are the contract.

```js
// social-listening-script cr v5 - helper for listening/ state: inbox, insights, opportunities, themes, digests.
// One command per run. Prints one JSON object on stdout and exits 0; on bad input prints {"error": "..."} and exits 1.
import { readFileSync, writeFileSync, appendFileSync, mkdirSync, existsSync, readdirSync, statSync, mkdtempSync, rmSync } from "node:fs";
import { join, isAbsolute, dirname } from "node:path";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";

const VERSION = "cr v5";
const TZ = "Asia/Ho_Chi_Minh", DAY = 86_400_000;
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
const nowIso = () => new Date().toISOString();
// An ISO timestamp belongs to the day it falls on in the owner's zone, not in UTC.
const dayInTz = (v) => { const at = new Date(v); return Number.isNaN(at.getTime()) ? null : new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(at); };
const dayOf = (v) => String(v ?? "").slice(0, 10);
const isDate = (v) => /^\d{4}-\d{2}-\d{2}(?:[T ].*)?$/.test(String(v ?? "").trim());
const iso = (v) => (isDate(v) ? dayOf(v) : null);
const dayNum = (v) => Date.parse(`${dayOf(v)}T00:00:00Z`) / DAY;
const DECISIONS = { accept: "accepted", reject: "rejected", defer: "deferred" };
const INSIGHT_SOURCES = new Set(["internal", "external", "cross_source"]);
const SENSITIVITY = new Set(["public", "internal", "confidential"]);
const SENTIMENTS = new Set(["positive", "negative", "mixed", "neutral"]);
const DEADLINE_TYPES = new Set(["registration", "submission", "event"]);

class Bad extends Error {}
const bad = (message) => { throw new Bad(message); };
const wholeNumber = (value, fallback, name) => {
  if (value === undefined) return fallback;
  const number = Number(value);
  if (!Number.isInteger(number) || number < 0) bad(`${name} needs a whole number`);
  return number;
};

const P = (root) => ({
  insights: join(root, "listening/insights.jsonl"),
  opportunities: join(root, "listening/opportunities.json"),
  rejected: join(root, "listening/rejected.json"),
  processed: join(root, "listening/inbox-processed.json"),
  digest: join(root, "digest"),
  inbox: join(root, "inbox"),
});
const readText = (path, fallback = "") => (existsSync(path) ? readFileSync(path, "utf8") : fallback);
const readJson = (path, fallback) => { try { return JSON.parse(readFileSync(path, "utf8")); } catch { return fallback; } };
const ensure = (path) => mkdirSync(dirname(path), { recursive: true });
const writeJson = (path, value) => { ensure(path); writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`); };
const readLines = (path) => readText(path).split("\n").filter((line) => line.trim()).map((line) => JSON.parse(line));
const writeLines = (path, rows) => { ensure(path); writeFileSync(path, rows.map((row) => `${JSON.stringify(row)}\n`).join("")); };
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
// One event = one insight: a file holds many events, so its path alone is not enough; the quoted text decides.
const evidenceKey = (e) => (e?.source_url ? `url:${normUrl(e.source_url)}` : `file:${String(e?.source_file ?? "").trim()}:${normText(e?.supporting_text)}`);
const itemUrls = (item) => [...new Set([...(item?.evidence ?? []).flatMap((e) => [e?.source_url, e?.source_file]), item?.official_source]
  .filter(Boolean).map(normUrl))];
const itemDates = (item) => [...new Set([...(item?.evidence ?? []).map((e) => iso(e?.published_at)), iso(item?.deadline),
  iso(item?.registration_deadline), iso(item?.event_date)].filter(Boolean))];

// ---------------------------------------------------------------- validation
function insightProblems(o) {
  const p = [];
  for (const f of ["title", "summary"]) if (typeof o?.[f] !== "string" || !o[f].trim()) p.push(f);
  if (!INSIGHT_SOURCES.has(o?.source_type)) p.push("source_type");
  for (const f of ["topics", "entities", "recommended_actions"]) if (o?.[f] != null && !Array.isArray(o[f])) p.push(f);
  if (!Array.isArray(o?.evidence) || o.evidence.length === 0) p.push("evidence");
  else o.evidence.forEach((e, i) => {
    if (!e?.source_url && !e?.source_file) p.push(`evidence[${i}].source_url or source_file`);
    if (typeof e?.supporting_text !== "string" || !e.supporting_text.trim()) p.push(`evidence[${i}].supporting_text`);
    if (!iso(e?.published_at)) p.push(`evidence[${i}].published_at`);
  });
  if (o?.deadline != null && !isDate(o.deadline)) p.push("deadline");
  if (o?.sensitivity != null && !SENSITIVITY.has(o.sensitivity)) p.push("sensitivity");
  if (!SENTIMENTS.has(o?.sentiment)) p.push("sentiment");
  if (!Array.isArray(o?.themes) || o.themes.length > 5) p.push("themes");
  else o.themes.forEach((theme, i) => {
    if (typeof theme !== "string" || !theme.trim() || theme !== theme.trim().toLowerCase() || theme.length > 60) p.push(`themes[${i}]`);
  });
  return p;
}

function opportunityProblems(o) {
  const p = [];
  for (const f of ["type", "name"]) if (typeof o?.[f] !== "string" || !o[f].trim()) p.push(f);
  if (!DEADLINE_TYPES.has(o?.deadline_type)) p.push("deadline_type");
  for (const f of ["event_date", "registration_deadline"]) if (o?.[f] != null && !isDate(o[f])) p.push(f);
  if (o?.official_source != null && (typeof o.official_source !== "string" || !/^https?:\/\//i.test(o.official_source))) p.push("official_source");
  if (o?.status != null && typeof o.status !== "string") p.push("status");
  if (o?.verified != null && typeof o.verified !== "boolean") p.push("verified");
  // "verified" alone is the bot's claim; the sentence it read on the official page is what a person can check.
  if (o?.deadline_quote != null && typeof o.deadline_quote !== "string") p.push("deadline_quote");
  else if (o?.verified === true && (typeof o?.deadline_quote !== "string" || !o.deadline_quote.trim() || o.deadline_quote.length > 500)) p.push("deadline_quote");
  for (const f of ["eligibility", "relevant_topics", "benefits", "risks", "recommended_actions"]) if (o?.[f] != null && !Array.isArray(o[f])) p.push(f);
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
  const keys = new Set(input.evidence.map(evidenceKey));
  const existing = insights.find((item) => normText(item.title) === titleKey
    || (item.evidence ?? []).some((e) => keys.has(evidenceKey(e))));

  if (existing) {
    const known = new Set((existing.evidence ?? []).map(evidenceKey));
    const merged = input.evidence.filter((e) => !known.has(evidenceKey(e)));
    existing.evidence = [...(existing.evidence ?? []), ...merged];
    for (const field of ["topics", "entities", "recommended_actions"]) {
      existing[field] = [...new Set([...(existing[field] ?? []), ...(input[field] ?? [])])];
    }
    existing.themes = [...new Set([...(existing.themes ?? []), ...input.themes])].slice(0, 5);
    if (existing.sentiment == null && input.sentiment != null) existing.sentiment = input.sentiment;
    existing.updated_at = nowIso();
    writeLines(path, insights);
    return { duplicate_of: existing.insight_id, insight_id: existing.insight_id, merged_evidence: merged.length };
  }

  const insight = { status: "new", deadline: null, sensitivity: "internal", ...input, insight_id: nextId(insights, "insight_id", "INS"), first_seen: today() };
  ensure(path);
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
  // An id alone is not enough: a fresh opportunity may quote an id that is already taken, and only the same name (or the
  // same source key) makes it that opportunity. Then official_source may move and the move is kept in changes.
  const same = (o) => normText(o.name) === normText(input.name);
  const byId = input.opportunity_id ? list.findIndex((o) => o.opportunity_id === input.opportunity_id && same(o)) : -1;
  const index = byId >= 0 ? byId : list.findIndex((o) => opportunityKey(o) === key);
  const at = nowIso();
  const fields = ["event_date", "registration_deadline", "location", "official_source", "status", "verified"];

  if (index < 0) {
    const created = {
      eligibility: [], relevant_topics: [], benefits: [], risks: [], recommended_actions: [],
      event_date: null, registration_deadline: null, status: "open", verified: false, ...input,
      opportunity_id: input.opportunity_id && !list.some((o) => o.opportunity_id === input.opportunity_id)
        ? input.opportunity_id : nextId(list, "opportunity_id", "OPP"), first_seen: today(), changes: [], last_verified_at: at,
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
    if (["opportunity_id", "changes", "last_verified_at", ...fields].includes(field) || value === undefined) continue;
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
    open.push({ opportunity_id: o.opportunity_id, name: o.name, type: o.type, due: dueDate, days_left: daysLeft, status: o.status, verified: o.verified === true, official_source: o.official_source ?? null });
    if (daysLeft !== null && ([30, 14, 7, 3, 1].includes(daysLeft) || daysLeft <= 3)) remind.push({ opportunity_id: o.opportunity_id, name: o.name, due: dueDate, days_left: daysLeft, verified: o.verified === true });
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
    months[Number(date.slice(5, 7)) - 1].items.push({ opportunity_id: o.opportunity_id, name: o.name, type: o.type, date, kind: iso(o.event_date) ? "event" : o.deadline_type, status: o.status, verified: o.verified === true });
  }
  return { year, months };
}

// ---------------------------------------------------------------- sentiments and themes
function themes(root, flags = {}) {
  const days = wholeNumber(flags.days, 7, "--days");
  const insights = readLines(P(root).insights);
  const end = dayNum(today()) + 1;
  // A count and the date range beside it must describe the same thing: window by publication date, not by when recorded.
  const published = (item) => {
    const dates = (item.evidence ?? []).map((entry) => iso(entry?.published_at)).filter(Boolean).sort();
    return dayNum(dates.at(-1) ?? item.first_seen);
  };
  const tally = (from, to) => {
    const buckets = new Map();
    for (const item of insights) {
      const seen = published(item);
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

  const at = nowIso();
  if (insight) {
    insight.status = DECISIONS[decision];
    insight.decided_at = at;
    insight.decision_reason = reason || null;
    writeLines(paths.insights, insights);
  }
  if (opportunity) {
    opportunity.status = DECISIONS[decision];
    opportunity.decided_at = at;
    opportunity.decision_reason = reason || null;
    writeJson(paths.opportunities, { opportunities: list });
  }

  const rejected = readJson(paths.rejected, { items: [] });
  const items = Array.isArray(rejected.items) ? rejected.items.filter((r) => r.id !== id) : [];
  if (decision === "reject") {
    const item = insight ?? opportunity;
    items.push({ id, decision: DECISIONS[decision], reason, at, key: normText(item.title ?? item.name), urls: itemUrls(item), dates: itemDates(item) });
  }
  if (decision === "reject" || items.length !== (rejected.items ?? []).length) writeJson(paths.rejected, { items });
  return { id, decision: DECISIONS[decision], status: DECISIONS[decision], reason: reason || null };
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

/** One day of work, read from the files: what the end-of-shift handover must say, so it is never written from memory. */
function shiftSummary(root, flags = {}) {
  const date = String(flags.date ?? today());
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) bad("--date needs yyyy-mm-dd");
  const insights = readLines(P(root).insights);
  const store = readJson(P(root).opportunities, { opportunities: [] });
  const list = Array.isArray(store.opportunities) ? store.opportunities : [];
  const decisions = [
    ...insights.map((item) => ({ item, id: item.insight_id, kind: "insight", title: item.title })),
    ...list.map((item) => ({ item, id: item.opportunity_id, kind: "opportunity", title: item.name })),
  ].filter((row) => row.item.decided_at && dayInTz(row.item.decided_at) === date)
    .map((row) => ({ id: row.id, kind: row.kind, title: row.title, decision: row.item.status, reason: row.item.decision_reason ?? null }));
  return {
    date,
    insights_added: insights.filter((item) => item.first_seen === date).map((item) => ({ insight_id: item.insight_id, title: item.title, source_type: item.source_type })),
    decisions,
    opportunities_added: list.filter((item) => item.first_seen === date)
      .map((item) => ({ opportunity_id: item.opportunity_id, name: item.name, registration_deadline: item.registration_deadline ?? null, verified: item.verified === true })),
    opportunity_changes: list.flatMap((item) => (Array.isArray(item.changes) ? item.changes : [])
      .filter((change) => change.seen_at && dayInTz(change.seen_at) === date)
      .map((change) => ({ opportunity_id: item.opportunity_id, name: item.name, field: change.field, from: change.from ?? null, to: change.to ?? null }))),
  };
}

// ---------------------------------------------------------------- digests
function newSince(root, file) {
  if (!file) bad("new-since needs the path of an earlier digest");
  const path = isAbsolute(file) ? file : join(root, file);
  if (!existsSync(path)) bad(`digest not found: ${file}`);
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
  const dir = P(root).digest;
  const names = existsSync(dir) ? readdirSync(dir).sort() : [];
  const pattern = kind === "monthly" ? /^\d{4}-\d{2}-monthly\.md$/ : new RegExp(`^\\d{8}-${kind}\\.md$`);
  const found = names.filter((name) => pattern.test(name));
  return { kind, path: found.length ? `digest/${found.at(-1)}` : null, found: found.length > 0 };
}

// ---------------------------------------------------------------- inbox
function inboxFiles(root, dir = P(root).inbox) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    if (name.startsWith(".")) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...inboxFiles(root, full));
    else if (name.toLowerCase() !== "readme.md" && /\.(md|txt|json|csv)$/i.test(name)) out.push(full);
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
    case "shift-summary": return shiftSummary(root, flags);
    case "suppressed": return suppressed(root, pos[0]);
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
  const write = (path, value) => { mkdirSync(dirname(join(dir, path)), { recursive: true }); writeFileSync(join(dir, path), typeof value === "string" ? value : JSON.stringify(value)); };
  const day = (offset) => new Date(Date.now() + offset * DAY).toISOString().slice(0, 10);

  try {
    assert.equal(execute("version", [], dir).version, "cr v5", "version");
    write("inbox/README.md", "How to drop exports.\n");
    write("inbox/lab-a/2026-01-05.md", "Lab A met on Monday.\n");
    write("inbox/lab-a/2026-01-06.csv", "topic,count\nquantum,3\n");

    const pending = inboxPending(dir);
    assert.equal(pending.count, 2, "two inbox files pending");
    assert.ok(pending.pending.every((p) => p.reason === "new"));
    assert.ok(pending.pending.every((p) => !p.file.endsWith("README.md")), "the inbox README is never pending");
    assert.equal(inboxDone(dir, pending.pending.map((p) => p.file)).recorded, 2, "both inbox files recorded");
    assert.equal(inboxPending(dir).count, 0, "recorded files are no longer pending");
    assert.ok(existsSync(join(dir, "listening/inbox-processed.json")), "processed state under listening/");
    write("inbox/lab-a/2026-01-06.csv", "topic,count\nquantum,4\n");
    assert.equal(inboxPending(dir).pending[0]?.reason, "changed", "a changed file is pending again");
    inboxDone(dir, ["inbox/lab-a/2026-01-06.csv"]);
    assert.throws(() => inboxDone(dir, ["inbox/lab-a/missing.md"]), /file not found/, "a missing file is refused");

    const evidence = (name, url, date) => ({ source_url: url, published_at: date, supporting_text: `Text from ${name}.` });
    const insight = (over = {}) => ({
      title: "Quantum AI grant call", summary: "A call for quantum machine learning proposals.", source_type: "external",
      category: "research_opportunity", topics: ["Quantum AI"], evidence: [evidence("one", "https://example.org/call?utm_source=x", day(-1))],
      reasoning_summary: "A deadline inside the quarter links to a lab topic.", recommended_actions: [], deadline: day(20),
      sensitivity: "internal", sentiment: "neutral", themes: ["quantum ai"], ...over,
    });

    write("fixtures/insight.json", insight());
    const added = addInsight(dir, join(dir, "fixtures/insight.json"));
    assert.equal(added.insight_id, "INS-001");
    assert.equal(added.first_seen, today());
    assert.equal(added.evidence, 1);
    write("fixtures/insight-dup.json", insight({ themes: ["quantum ai", "grant call"], evidence: [evidence("two", "https://another.example/notice", day(0))] }));
    const dup = addInsight(dir, join(dir, "fixtures/insight-dup.json"));
    assert.equal(dup.duplicate_of, "INS-001", "same normalised title is a duplicate");
    assert.equal(dup.merged_evidence, 1, "the new source is merged in");
    assert.deepEqual(readLines(P(dir).insights)[0].themes, ["quantum ai", "grant call"], "themes are merged");
    write("fixtures/insight-dup-url.json", insight({ title: "URL variant", evidence: [evidence("six", "https://EXAMPLE.org/call/?utm_campaign=z", day(0))] }));
    assert.equal(addInsight(dir, join(dir, "fixtures/insight-dup-url.json")).duplicate_of, "INS-001", "normalised URL is a duplicate");
    assert.equal(readLines(P(dir).insights).length, 1, "a duplicate is merged, not appended");
    write("fixtures/insight-2.json", insight({ title: "A different story", evidence: [evidence("three", "https://example.net/story", day(0))] }));
    assert.equal(addInsight(dir, join(dir, "fixtures/insight-2.json")).insight_id, "INS-002");
    write("fixtures/insight-file.json", { ...insight({ title: "Lab B met", source_type: "internal", evidence: [{ source_file: "inbox/lab-b/2026-01-05.md", published_at: day(0), supporting_text: "Lab B met." }] }) });
    assert.equal(addInsight(dir, join(dir, "fixtures/insight-file.json")).insight_id, "INS-003", "an inbox file is a source");
    // Two events quoted from one export are two insights; the same event quoted again stays one.
    write("fixtures/insight-file-2.json", insight({ title: "Lab B earned a certificate", source_type: "internal", themes: ["certificate"], evidence: [{ source_file: "inbox/lab-b/2026-01-05.md", published_at: day(0), supporting_text: "Lab B earned a certificate in quantum computing." }] }));
    const certificate = addInsight(dir, join(dir, "fixtures/insight-file-2.json"));
    assert.ok(!certificate.duplicate_of, "a second event quoted from the same file is a new insight");
    assert.equal(certificate.insight_id, "INS-004");
    write("fixtures/insight-file-dup.json", insight({ title: "Lab B met again", source_type: "internal", evidence: [{ source_file: "inbox/lab-b/2026-01-05.md", published_at: day(0), supporting_text: "Lab B met." }] }));
    assert.equal(addInsight(dir, join(dir, "fixtures/insight-file-dup.json")).duplicate_of, "INS-003", "the same event from the same file is a duplicate");
    write("fixtures/insight-bad.json", insight({ evidence: [] }));
    assert.throws(() => addInsight(dir, join(dir, "fixtures/insight-bad.json")), /invalid insight/, "empty evidence is refused");
    write("fixtures/insight-bad-sentiment.json", insight({ title: "Bad label", sentiment: "angry", evidence: [evidence("bad-s", "https://example.org/bad-s", day(0))] }));
    assert.throws(() => addInsight(dir, join(dir, "fixtures/insight-bad-sentiment.json")), /invalid insight: sentiment/, "an unknown sentiment is refused");
    write("fixtures/insight-too-many.json", insight({ title: "Too many themes", themes: ["a", "b", "c", "d", "e", "f"], evidence: [evidence("bad-t", "https://example.org/bad-t", day(0))] }));
    assert.throws(() => addInsight(dir, join(dir, "fixtures/insight-too-many.json")), /themes/, "more than five themes is refused");
    write("fixtures/insight-uppercase.json", insight({ title: "Shouting theme", themes: ["Compute Access"], evidence: [evidence("bad-u", "https://example.org/bad-u", day(0))] }));
    assert.throws(() => addInsight(dir, join(dir, "fixtures/insight-uppercase.json")), /themes\[0\]/, "a theme must be lowercase");
    assert.throws(() => addInsight(dir, join(dir, "fixtures/nope.json")), /cannot read a JSON object/);

    write("fixtures/theme-a.json", insight({ title: "Studio queue pain", sentiment: "negative", themes: ["compute access"], evidence: [evidence("theme-a", "https://example.org/theme-a", day(0))] }));
    addInsight(dir, join(dir, "fixtures/theme-a.json"));
    write("fixtures/theme-b.json", insight({ title: "Studio queue pain again", sentiment: "negative", themes: ["compute access"], evidence: [evidence("theme-b", "https://example.org/theme-b", day(0))] }));
    addInsight(dir, join(dir, "fixtures/theme-b.json"));
    const themeRows = themes(dir, { days: 7 }).themes;
    const access = themeRows.find((row) => row.theme === "compute access");
    assert.equal(access.count, 2, "two insights carry the theme");
    assert.equal(access.sources, 2, "two distinct sources");
    assert.equal(access.sentiment.negative, 2);
    assert.ok(themeRows[0].count >= access.count, "themes are sorted by count");
    assert.deepEqual(themes(dir, { days: 7, compare: true }).previous, [], "no insights in the window before");
    const old = { ...insight({ title: "Studio queue pain last month", sentiment: "negative", themes: ["compute access"], evidence: [evidence("old", "https://example.org/old-queue", day(-10))] }), insight_id: "INS-900", first_seen: day(-10) };
    appendFileSync(P(dir).insights, `${JSON.stringify(old)}\n`);
    const compared = themes(dir, { days: 7, compare: true });
    assert.ok(compared.rising.includes("compute access"), "a theme that grew is rising");
    assert.equal(compared.previous.find((row) => row.theme === "compute access")?.count, 1, "an item published last month stays in the previous window");
    assert.ok(Array.isArray(compared.falling));
    const staleItem = { ...insight({ title: "Old story", themes: ["legacy stack"], evidence: [evidence("stale", "https://example.org/stale", day(-35))] }), insight_id: "INS-901", first_seen: today() };
    appendFileSync(P(dir).insights, `${JSON.stringify(staleItem)}\n`);
    const freshItem = { ...insight({ title: "Fresh story", themes: ["fresh topic"], evidence: [evidence("fresh", "https://example.org/fresh", day(-2))] }), insight_id: "INS-902", first_seen: today() };
    appendFileSync(P(dir).insights, `${JSON.stringify(freshItem)}\n`);
    const byPublication = themes(dir, { days: 7 }).themes.map((row) => row.theme);
    assert.ok(!byPublication.includes("legacy stack"), "a theme window counts by publication date, not first_seen");
    assert.ok(byPublication.includes("fresh topic"), "an item published inside the window counts");

    const opportunity = (over = {}) => ({
      type: "award", name: "AI Award 2026", organizer: "Example foundation", location: "Online",
      event_date: day(120), registration_deadline: day(7), deadline_type: "registration",
      benefits: [], risks: [], recommended_actions: [], official_source: "https://example.org/award", verified: true,
      deadline_quote: "Registration closes on 30 January 2027.", ...over,
    });
    write("fixtures/opp.json", opportunity());
    let up = upsertOpportunity(dir, join(dir, "fixtures/opp.json"));
    assert.equal(up.created, true);
    assert.equal(up.opportunity_id, "OPP-001");
    write("fixtures/opp-moved.json", opportunity({ registration_deadline: day(14), location: "Hanoi", verified: false }));
    up = upsertOpportunity(dir, join(dir, "fixtures/opp-moved.json"));
    assert.deepEqual(up.changed.sort(), ["location", "registration_deadline", "verified"]);
    const stored = readJson(P(dir).opportunities, { opportunities: [] }).opportunities[0];
    assert.equal(stored.changes.length, 3, "each changed field is kept in history");
    assert.ok(stored.last_verified_at);
    assert.equal(stored.first_seen, today(), "a new opportunity records when it was first seen");
    write("fixtures/opp-old.json", opportunity({ name: "Old Award 2019", event_date: day(-400), registration_deadline: day(-500), official_source: "https://example.org/old" }));
    upsertOpportunity(dir, join(dir, "fixtures/opp-old.json"));
    write("fixtures/opp-bad.json", opportunity({ name: "No deadline type", deadline_type: "closing", official_source: "https://example.org/bad" }));
    assert.throws(() => upsertOpportunity(dir, join(dir, "fixtures/opp-bad.json")), /deadline_type/, "an unknown deadline type is refused");

    const dueNow = due(dir, { days: 90 });
    assert.equal(dueNow.open.length, 1, "one open opportunity in the window");
    assert.equal(dueNow.open[0].days_left, 14);
    assert.equal(dueNow.open[0].verified, false, "the reported state carries whether the date was verified");
    assert.equal(dueNow.expired[0]?.name, "Old Award 2019", "the opportunity whose dates passed is expired");
    assert.equal(due(dir, { days: 7 }).remind.length, 0, "14 days out is outside a 7-day window");
    write("fixtures/opp-soon.json", opportunity({ name: "Soon Award", registration_deadline: day(3), official_source: "https://example.org/soon" }));
    upsertOpportunity(dir, join(dir, "fixtures/opp-soon.json"));
    assert.ok(due(dir, { days: 90 }).remind.some((r) => r.name === "Soon Award" && r.days_left === 3), "3 days out is a reminder");
    // Re-verified on the organiser's own page: the same opportunity_id updates that entry, and official_source moves.
    write("fixtures/opp-reverify.json", { ...opportunity({ registration_deadline: day(9), official_source: "https://example.org/award-official", verified: false }), opportunity_id: "OPP-001" });
    up = upsertOpportunity(dir, join(dir, "fixtures/opp-reverify.json"));
    assert.equal(up.created, false, "a known opportunity_id updates that opportunity");
    assert.equal(up.opportunity_id, "OPP-001", "an update keeps the id");
    assert.ok(up.changed.includes("official_source"), "official_source moves to the organiser's page");
    assert.ok(up.changed.includes("registration_deadline"));
    const reverified = readJson(P(dir).opportunities, { opportunities: [] }).opportunities;
    assert.equal(reverified.length, 3, "a re-verified opportunity is not duplicated");
    assert.equal(reverified[0].official_source, "https://example.org/award-official");
    assert.ok(reverified[0].changes.some((c) => c.field === "official_source"), "the source move is kept in changes");
    write("fixtures/opp-id-taken.json", { ...opportunity({ name: "Fresh Award 2027", event_date: day(400), registration_deadline: day(400), official_source: "https://example.org/fresh" }), opportunity_id: "OPP-001" });
    const freshOpp = upsertOpportunity(dir, join(dir, "fixtures/opp-id-taken.json"));
    assert.equal(freshOpp.created, true, "a different opportunity is created, not merged into the entry holding its id");
    assert.equal(freshOpp.opportunity_id, "OPP-004", "an id that is already taken is not reused");

    const { deadline_quote, ...unquoted } = opportunity({ name: "Unquoted Award", official_source: "https://example.org/unquoted" });
    write("fixtures/opp-no-quote.json", unquoted);
    assert.throws(() => upsertOpportunity(dir, join(dir, "fixtures/opp-no-quote.json")), /deadline_quote/, "a verified deadline needs the sentence it was verified from");
    write("fixtures/opp-quoted.json", opportunity({ name: "Unquoted Award", official_source: "https://example.org/unquoted", deadline_quote: "Entries close on 15 March 2027." }));
    assert.equal(upsertOpportunity(dir, join(dir, "fixtures/opp-quoted.json")).created, true, "the quote is accepted");
    write("fixtures/opp-requoted.json", opportunity({ name: "Unquoted Award", official_source: "https://example.org/unquoted", deadline_quote: "The page now says 20 March 2027." }));
    upsertOpportunity(dir, join(dir, "fixtures/opp-requoted.json"));
    assert.equal(readJson(P(dir).opportunities, { opportunities: [] }).opportunities.find((o) => o.name === "Unquoted Award").deadline_quote, "The page now says 20 March 2027.", "a re-verification replaces the old quote");

    const cal = calendar(dir, { year: day(120).slice(0, 4) });
    assert.equal(cal.months.length, 12);
    assert.ok(cal.months.reduce((n, m) => n + m.items.length, 0) >= 2, "calendar carries dated opportunities");
    assert.throws(() => calendar(dir, {}), /--year/, "calendar needs a year");

    const rejectedId = readLines(P(dir).insights)[0].insight_id;
    assert.equal(decide(dir, rejectedId, "reject", "Not our field").status, "rejected");
    assert.equal(readJson(P(dir).rejected, { items: [] }).items[0].reason, "Not our field");
    write("fixtures/insight-same.json", insight({ evidence: [evidence("same", "https://example.org/call", day(0))] }));
    assert.equal(suppressed(dir, join(dir, "fixtures/insight-same.json")).suppressed, true, "same item stays suppressed");
    write("fixtures/insight-new.json", insight({ evidence: [evidence("fresh", "https://example.org/call-update", day(0))] }));
    const fresh = suppressed(dir, join(dir, "fixtures/insight-new.json"));
    assert.equal(fresh.suppressed, false, "new evidence lifts suppression");
    assert.ok(fresh.new_information.length > 0);
    assert.equal(suppressed(dir, join(dir, "fixtures/opp.json")).suppressed, false, "an unknown item is not suppressed");
    assert.throws(() => decide(dir, "INS-404", "accept"), /no insight or opportunity/, "an unknown id is refused");
    assert.equal(decide(dir, "OPP-001", "defer").status, "deferred", "opportunities are decided too");
    const rejectedInsight = readLines(P(dir).insights).find((i) => i.insight_id === rejectedId);
    assert.ok(rejectedInsight.decided_at && "decision_reason" in rejectedInsight, "a decision records when and why");
    assert.equal(rejectedInsight.decision_reason, "Not our field");
    const deferred = readJson(P(dir).opportunities, { opportunities: [] }).opportunities.find((o) => o.opportunity_id === "OPP-001");
    assert.ok(deferred.decided_at, "opportunities record when they were decided");
    assert.equal(deferred.decision_reason, null, "no reason kept is null, not empty text");
    // The handover names the item that was decided, by that item's own title: the 10/12/2026 bug wrote another one.
    const byTitle = (title) => readLines(P(dir).insights).find((i) => i.title === title);
    const rejectedOne = byTitle("Lab B met"), untouchedOne = byTitle("Lab B earned a certificate");
    decide(dir, rejectedOne.insight_id, "reject", "không liên quan");
    const summary = shiftSummary(dir, {});
    const rows = summary.decisions.filter((row) => row.id === rejectedOne.insight_id);
    assert.equal(rows.length, 1, "the summary lists the decision once");
    assert.equal(rows[0].title, "Lab B met", "the summary names the rejected item by its own title");
    assert.equal(rows[0].reason, "không liên quan");
    assert.ok(!summary.decisions.some((row) => row.id === untouchedOne.insight_id), "an item nobody decided is not listed");
    assert.ok(summary.insights_added.some((row) => row.insight_id === rejectedOne.insight_id), "today's insights are listed");
    assert.deepEqual(shiftSummary(dir, { date: "2000-01-01" }).decisions, [], "another day has its own summary");

    write("digest/20260105-daily.md", "# Daily\n\n- INS-001 explained\n");
    write("digest/20260106-daily.md", "# Daily\n\n- INS-001 again\n");
    write("digest/20260105-weekly.md", "# Weekly\n\n- INS-002\n");
    write("digest/2026-01-monthly.md", "# Monthly\n\n- INS-003\n");
    assert.equal(lastReport(dir, ["daily"]).path, "digest/20260106-daily.md");
    assert.equal(lastReport(dir, ["monthly"]).path, "digest/2026-01-monthly.md");
    assert.equal(lastReport(dir, ["weekly"]).found, true);
    assert.throws(() => lastReport(dir, ["hourly"]), /daily, weekly or monthly/, "an unknown kind is refused");
    const since = newSince(dir, "digest/20260106-daily.md");
    assert.ok(since.insights.includes("INS-003"), "only ids missing from the digest are new");
    assert.ok(since.opportunities.includes("OPP-001"));
    assert.throws(() => newSince(dir, "digest/1999-daily.md"), /digest not found/);

    assert.throws(() => execute("nonsense", [], dir), /unknown command/);
    assert.throws(() => addInsight(dir, ""), /needs a path/);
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

Run `node listening/cr.mjs selftest` once after saving; its last line must be `selftest ok`.

## When to use

- A run's first step prints an error, a missing file, or a version other than `cr v5`.
- **Not for:** reading the procedure. The procedure is in the job skills; this skill only carries the script.

## Guardrails

**Never**
- Change the script's code, shorten it or merge commands: the seed in `worker.yaml` and this block must stay byte-identical.
- Run a command from this file instead of the saved script.
- Save the block anywhere except `listening/cr.mjs`.
