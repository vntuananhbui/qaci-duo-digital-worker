---
name: listening-helper
title: Install the listening helper (cr.mjs)
description: The exact source of listening/cr.mjs; read it only when the script is missing or its version is not cr v11, save the block whole, and never edit it by hand.
triggers: cr.mjs missing, install cr.mjs, listening helper, helper script, cr version, save cr.mjs, helper missing
tags: helper, scripts
license: Unspecified
author: QACI Duo
---

# Install the listening helper (cr.mjs)

## When to use

- A run's first step prints an error, a missing file, or a version other than `cr v11`.
- **Not for:** reading the procedure. The procedure is in the job skills; this skill only carries the script.

## Inputs

| Input | Required | Default |
|---|---|---|
| `node listening/cr.mjs version` output | yes | file missing or not `cr v11`: save the block below |

## Procedure

1. Every run starts with `node listening/cr.mjs version`. When the file is missing, or the version is not `cr v11`, the run cannot continue until the script is back. Save the block below exactly as written to `listening/cr.mjs` (create the folder), then run `node listening/cr.mjs version` and expect `{"version": "cr v11"}`. Never edit the script by hand; a newer skill version replaces it whole.
2. Run `node listening/cr.mjs selftest` once after saving; its last line must be `selftest ok`.
   *Check:* `version` prints `{"version": "cr v11"}` and the selftest's last line is `selftest ok`; any other answer: save the block again once, still wrong: tell the owner in one line.

### Script

`listening-onboarding`, `listening-first-run`, `listen-internal`, `listen-external`, `sentiment-themes`, `opportunities`, `digest` and `feedback` all call these commands; `opportunities` also uses `sources [--areas a,b] [--year YYYY]` (the default map of labs, conferences and aggregators merged with `listening/sources.json`), `source-add <file.json>`, `sweep-done`, `render-report <spec.json> --out <file.html>` (builds the self-contained Stitch HTML report with inline SVG and no scripts), and `render-card <spec.json> --out <file.png|file.html>` (builds a 1080x1920 dark-mode editorial news card with FPT Orange accent, exporting PNG via headless Chromium when available or HTML fallback); and `due` adds `deadline_vn` (the registration deadline at 23:59 in `deadline_tz`, in Vietnam time) and `source_channels` to each open item, and treats `deadline_type: "attendance"` (early-bird or attendance registration) as attend-only, never a submission deadline or reminder; `listen-papers` runs `papers-fetch` (arXiv, Hugging Face Daily Papers, GitHub) and `papers-rank` (no network; merges sources and takes a GitHub link from the arXiv comment or summary when there is no repo yet), both taking `--topics` or `--areas a,b` (area keys of the sources map: ai, agentic-ai, physical-ai, quantum, cyber, whose keywords join the topics), and `papers-vet` (trust signals for the model to weigh on the top items). The first line and the command list below are the contract.

```js
// social-listening-script cr v11 - helper for listening/ state: inbox, insights, opportunities, themes, digests; the paper radar (arXiv, Hugging Face, GitHub); archive old items and list the pages to read again.
// One command per run. Prints one JSON object on stdout and exits 0; on bad input prints {"error": "..."} and exits 1.
import { readFileSync, writeFileSync, appendFileSync, mkdirSync, existsSync, readdirSync, statSync, mkdtempSync, rmSync, renameSync } from "node:fs";
import { join, isAbsolute, dirname, extname } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";

const VERSION = "cr v11";
const TZ = "Asia/Ho_Chi_Minh", DAY = 86_400_000;
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
const nowIso = () => new Date().toISOString();
// An ISO timestamp belongs to the day it falls on in the owner's zone, not in UTC.
const dayInTz = (v) => { const at = new Date(v); return Number.isNaN(at.getTime()) ? null : new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(at); };
const dayOf = (v) => String(v ?? "").slice(0, 10);
const isDate = (v) => /^\d{4}-\d{2}-\d{2}(?:[T ].*)?$/.test(String(v ?? "").trim());
const iso = (v) => (isDate(v) ? dayOf(v) : null);
const dayNum = (v) => Date.parse(`${dayOf(v)}T00:00:00Z`) / DAY;
const pad2 = (n) => String(n).padStart(2, "0");
const tzOffset = (tz) => {
  if (tz === "AoE") return -12;
  if (tz === "UTC") return 0;
  const match = /^UTC([+-])(0?[0-9]|1[0-4])$/.exec(String(tz ?? ""));
  return match ? (match[1] === "-" ? -1 : 1) * Number(match[2]) : null;
};
/** The registration deadline's 23:59 in its own zone, written in Vietnam time. */
function deadlineVn(dateValue, tz) {
  const date = iso(dateValue), offset = tzOffset(tz);
  if (!date || offset === null) return null;
  const [y, m, d] = date.split("-").map(Number);
  const at = new Date(Date.UTC(y, m - 1, d, 23 + (7 - offset), 59));
  return `${at.getUTCFullYear()}-${pad2(at.getUTCMonth() + 1)}-${pad2(at.getUTCDate())} ${pad2(at.getUTCHours())}:${pad2(at.getUTCMinutes())}`;
}
const DECISIONS = { accept: "accepted", reject: "rejected", defer: "deferred" };
const INSIGHT_SOURCES = new Set(["internal", "external", "cross_source"]);
const SENSITIVITY = new Set(["public", "internal", "confidential"]);
const SENTIMENTS = new Set(["positive", "negative", "mixed", "neutral"]);
const DEADLINE_TYPES = new Set(["registration", "submission", "event", "attendance"]);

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
  archive: join(root, "listening/archive"),
  digest: join(root, "digest"),
  digestArchive: join(root, "digest/archive"),
  inbox: join(root, "inbox"),
  sources: join(root, "listening/sources.json"),
  state: join(root, "listening/state.json"),
});
const readText = (path, fallback = "") => (existsSync(path) ? readFileSync(path, "utf8") : fallback);
const readJson = (path, fallback) => { try { return JSON.parse(readFileSync(path, "utf8")); } catch { return fallback; } };
const ensure = (path) => mkdirSync(dirname(path), { recursive: true });
const writeJson = (path, value) => { ensure(path); writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`); };
const readLines = (path) => readText(path).split("\n").filter((line) => line.trim()).map((line) => JSON.parse(line));
const writeLines = (path, rows) => { ensure(path); writeFileSync(path, rows.map((row) => `${JSON.stringify(row)}\n`).join("")); };
const nextId = (rows, field, prefix, more = []) => `${prefix}-${String(Math.max(0, ...[...rows.map((row) => row[field]), ...more].map((value) => Number(/\d+/.exec(String(value))?.[0] ?? 0))) + 1).padStart(3, "0")}`;
/** Ids still answering in the archive, so a new item never takes one of them. */
function archivedIds(root, kind) {
  const dir = P(root).archive;
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    if (kind === "insight" && /^insights-.*\.jsonl$/.test(name)) return readLines(join(dir, name)).map((item) => item.insight_id);
    if (kind === "opportunity" && /^opportunities-.*\.json$/.test(name)) {
      const rows = readJson(join(dir, name), { opportunities: [] }).opportunities;
      return (Array.isArray(rows) ? rows : []).map((item) => item.opportunity_id);
    }
    return [];
  });
}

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
  if (o?.source_channels !== undefined && !webLinks(o.source_channels)) p.push("source_channels");
  p.push(...littleKnownProblems(o));
  return p;
}

const webLinks = (value) => Array.isArray(value) && value.every((link) => typeof link === "string" && /^https?:\/\/\S+$/i.test(link.trim()));
// "Little known" is the bot's claim that Exa found this nowhere else; the search that failed to find it is what a person can check.
function littleKnownProblems(o) {
  const p = [];
  if (o?.little_known != null && typeof o.little_known !== "boolean") p.push("little_known");
  if (o?.little_known === true) {
    const check = o?.little_known_check;
    if (!check || typeof check !== "object" || Array.isArray(check) || typeof check.query !== "string" || !check.query.trim() || !isDate(check.searched_at)) p.push("little_known_check");
  }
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
  if (o?.source_channels !== undefined && !webLinks(o.source_channels)) p.push("source_channels");
  if (o?.deadline_tz != null && tzOffset(o.deadline_tz) === null) p.push("deadline_tz must be AoE, UTC or UTC±H");
  p.push(...littleKnownProblems(o));
  return p;
}

// ---------------------------------------------------------------- insights
function addInsightObject(root, input) {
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
    if (input.little_known != null) { existing.little_known = input.little_known; existing.little_known_check = input.little_known_check; }
    existing.updated_at = nowIso();
    writeLines(path, insights);
    return { duplicate_of: existing.insight_id, insight_id: existing.insight_id, merged_evidence: merged.length };
  }

  const insight = { status: "new", deadline: null, sensitivity: "internal", ...input, insight_id: nextId(insights, "insight_id", "INS", archivedIds(root, "insight")), first_seen: today() };
  ensure(path);
  appendFileSync(path, `${JSON.stringify(insight)}\n`);
  return { insight_id: insight.insight_id, first_seen: insight.first_seen, evidence: insight.evidence.length };
}

function addInsight(root, file) {
  if (!file) bad("add-insight needs a path to a JSON file");
  const input = readJson(file, undefined);
  if (!input || typeof input !== "object" || Array.isArray(input)) bad(`cannot read a JSON object from ${file}`);
  return addInsightObject(root, input);
}

function addInsights(root, file) {
  if (!file) bad("add-insights needs a path to a JSON array file");
  const input = readJson(file, undefined);
  if (!Array.isArray(input)) bad(`cannot read a JSON array from ${file}`);
  const results = [], errors = [];
  input.forEach((item, index) => {
    try {
      if (!item || typeof item !== "object" || Array.isArray(item)) bad("item must be an object");
      results.push({ index, ...addInsightObject(root, item) });
    } catch (err) {
      errors.push({ index, error: err.message });
    }
  });
  return { count: results.length, results, errors };
}

// ---------------------------------------------------------------- opportunities
const opportunityKey = (o) => (o.official_source
  ? `url:${normUrl(o.official_source)}:${normText(o.name)}`
  : `name:${normText(o.name)}:${String(o.year ?? dayOf(o.event_date ?? o.registration_deadline ?? "")).slice(0, 4)}`);

function upsertOpportunityObject(root, input) {
  const problems = opportunityProblems(input);
  if (problems.length) bad(`invalid opportunity: ${problems.join(", ")}`);

  const store = readJson(P(root).opportunities, { opportunities: [] });
  const list = Array.isArray(store.opportunities) ? store.opportunities : [];
  const key = opportunityKey(input);
  const same = (o) => normText(o.name) === normText(input.name);
  const byId = input.opportunity_id ? list.findIndex((o) => o.opportunity_id === input.opportunity_id && same(o)) : -1;
  const index = byId >= 0 ? byId : list.findIndex((o) => opportunityKey(o) === key);
  const at = nowIso();
  const fields = ["event_date", "registration_deadline", "location", "official_source", "status", "verified"];

  if (index < 0) {
    const archived = archivedIds(root, "opportunity");
    const created = {
      eligibility: [], relevant_topics: [], benefits: [], risks: [], recommended_actions: [],
      event_date: null, registration_deadline: null, status: "open", verified: false, ...input,
      opportunity_id: input.opportunity_id && !list.some((o) => o.opportunity_id === input.opportunity_id) && !archived.includes(input.opportunity_id)
        ? input.opportunity_id : nextId(list, "opportunity_id", "OPP", archived), first_seen: today(), changes: [], last_verified_at: at,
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

function upsertOpportunity(root, file) {
  if (!file) bad("upsert-opportunity needs a path to a JSON file");
  const input = readJson(file, undefined);
  if (!input || typeof input !== "object" || Array.isArray(input)) bad(`cannot read a JSON object from ${file}`);
  return upsertOpportunityObject(root, input);
}

function upsertOpportunities(root, file) {
  if (!file) bad("upsert-opportunities needs a path to a JSON array file");
  const input = readJson(file, undefined);
  if (!Array.isArray(input)) bad(`cannot read a JSON array from ${file}`);
  const results = [], errors = [];
  input.forEach((item, index) => {
    try {
      if (!item || typeof item !== "object" || Array.isArray(item)) bad("item must be an object");
      results.push({ index, ...upsertOpportunityObject(root, item) });
    } catch (err) {
      errors.push({ index, error: err.message });
    }
  });
  return { count: results.length, results, errors };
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
    const submission = iso(o.registration_deadline);
    const event = iso(o.event_date);
    const attendance = o.deadline_type === "attendance";
    const submissionOpen = !!submission && dayNum(submission) >= todayNum;
    const canSubmit = !attendance && submissionOpen;
    const stage = attendance ? "attend_only" : canSubmit ? "submit" : submission ? "attend_only" : "event";
    const dueDate = attendance ? (submissionOpen ? submission : event) : canSubmit ? submission : event;
    const daysLeft = dueDate ? Math.round(dayNum(dueDate) - todayNum) : null;
    if (daysLeft !== null && daysLeft > days) continue;
    open.push({ opportunity_id: o.opportunity_id, name: o.name, type: o.type, due: dueDate, days_left: daysLeft, stage, can_submit: canSubmit, submission_deadline: submission, deadline_vn: deadlineVn(o.registration_deadline, o.deadline_tz), source_channels: Array.isArray(o.source_channels) ? o.source_channels : [], status: o.status, verified: o.verified === true, official_source: o.official_source ?? null });
    if (canSubmit && daysLeft !== null && ([30, 14, 7, 3, 1].includes(daysLeft) || daysLeft <= 3)) remind.push({ opportunity_id: o.opportunity_id, name: o.name, due: dueDate, days_left: daysLeft, verified: o.verified === true });
  }
  if (touched) writeJson(P(root).opportunities, { opportunities: list });
  open.sort((a, b) => (a.days_left ?? Infinity) - (b.days_left ?? Infinity));
  const openToSubmit = open.filter((item) => item.can_submit).length;
  return { as_of: today(), window_days: days, open, expired, remind, open_to_submit: openToSubmit };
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

// ---------------------------------------------------------------- keeping the working files small
/** Moves old items to the archive: expired more than 30 days ago, an insight untouched for more than 90 days, old digests. */
function archive(root) {
  const paths = P(root);
  const todayNum = dayNum(today());
  const store = readJson(paths.opportunities, { opportunities: [] });
  const list = Array.isArray(store.opportunities) ? store.opportunities : [];
  const keptOpportunities = [], byYear = new Map();
  let opportunities = 0;
  for (const o of list) {
    const dates = [o.event_date, o.registration_deadline].map(iso).filter(Boolean).sort();
    const latest = dates.at(-1);
    if (o.status !== "expired" || !latest || dayNum(latest) >= todayNum - 30) { keptOpportunities.push(o); continue; }
    const year = latest.slice(0, 4);
    byYear.set(year, [...(byYear.get(year) ?? []), o]);
    opportunities += 1;
  }
  for (const [year, rows] of byYear) {
    const path = join(paths.archive, `opportunities-${year}.json`);
    const existing = readJson(path, { opportunities: [] }).opportunities;
    const kept = Array.isArray(existing) ? existing : [];
    const known = new Set(kept.map((o) => o.opportunity_id));
    writeJson(path, { opportunities: [...kept, ...rows.filter((o) => !known.has(o.opportunity_id))] });
  }
  if (opportunities) writeJson(paths.opportunities, { opportunities: keptOpportunities });

  const insights = readLines(paths.insights);
  const keptInsights = [], byMonth = new Map();
  let movedInsights = 0;
  for (const item of insights) {
    const first = iso(item.first_seen), updated = dayInTz(item.updated_at);
    const newest = [first, updated].filter(Boolean).sort().at(-1);
    if (!newest || dayNum(newest) >= todayNum - 90) { keptInsights.push(item); continue; }
    const month = String(first ?? newest).slice(0, 7);
    byMonth.set(month, [...(byMonth.get(month) ?? []), item]);
    movedInsights += 1;
  }
  for (const [month, rows] of byMonth) {
    const path = join(paths.archive, `insights-${month}.jsonl`);
    const known = new Set(readLines(path).map((item) => item.insight_id));
    const fresh = rows.filter((item) => !known.has(item.insight_id));
    if (fresh.length) { ensure(path); appendFileSync(path, fresh.map((item) => `${JSON.stringify(item)}\n`).join("")); }
  }
  if (movedInsights) writeLines(paths.insights, keptInsights);

  const digestName = /^(\d{4})-?(\d{2})(?:-?(\d{2}))?-(?:daily|weekly|monthly)\.(?:md|html)$/;
  let digests = 0;
  for (const name of existsSync(paths.digest) ? readdirSync(paths.digest) : []) {
    const match = digestName.exec(name);
    if (!match) continue;
    const date = `${match[1]}-${match[2]}-${match[3] ?? "01"}`;
    if (dayNum(date) >= todayNum - 90) continue;
    const target = join(paths.digestArchive, date.slice(0, 4), name);
    ensure(target);
    renameSync(join(paths.digest, name), target);
    digests += 1;
  }
  return { as_of: today(), opportunities, insights: movedInsights, digests };
}

/** The open opportunities whose official pages are due to be read again: weekly, and daily inside the last 14 days. */
function refreshDue(root) {
  const store = readJson(P(root).opportunities, { opportunities: [] });
  const list = Array.isArray(store.opportunities) ? store.opportunities : [];
  const todayStr = today(), todayNum = dayNum(todayStr);
  const items = [];
  for (const o of list) {
    if (["rejected", "expired", "done"].includes(o.status)) continue;
    const future = [o.registration_deadline, o.event_date].map(iso).filter((d) => d && dayNum(d) >= todayNum).sort();
    const daysLeft = future.length ? Math.round(dayNum(future[0]) - todayNum) : null;
    const verifiedDay = o.last_verified_at ? dayInTz(o.last_verified_at) : null;
    const age = verifiedDay ? Math.round(todayNum - dayNum(verifiedDay)) : null;
    const reason = !verifiedDay ? "never"
      : age > 7 ? "weekly"
      : daysLeft !== null && daysLeft <= 14 && verifiedDay !== todayStr ? "near_deadline" : null;
    if (!reason) continue;
    items.push({
      opportunity_id: o.opportunity_id, name: o.name, official_source: o.official_source ?? null,
      source_channels: Array.isArray(o.source_channels) ? o.source_channels : [], days_left: daysLeft, reason,
    });
  }
  return { as_of: todayStr, items };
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
  const insights = readLines(P(root).insights);
  const opportunities = Array.isArray(store.opportunities) ? store.opportunities : [];
  const littleKnown = [
    ...insights.filter((item) => item.little_known === true && !mentioned(item.insight_id)).map((item) => ({
      id: item.insight_id, kind: "insight", title: item.title,
      url: (item.evidence ?? []).find((entry) => entry?.source_url)?.source_url ?? null,
      query: item.little_known_check?.query ?? null, searched_at: item.little_known_check?.searched_at ?? null,
    })),
    ...opportunities.filter((o) => o.little_known === true && !mentioned(o.opportunity_id)).map((o) => ({
      id: o.opportunity_id, kind: "opportunity", title: o.name, url: o.official_source ?? null,
      query: o.little_known_check?.query ?? null, searched_at: o.little_known_check?.searched_at ?? null,
    })),
  ];
  return {
    report: file,
    insights: insights.map((i) => i.insight_id).filter((id) => !mentioned(id)),
    opportunities: opportunities.map((o) => o.opportunity_id).filter((id) => !mentioned(id)),
    little_known: littleKnown,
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

// ---------------------------------------------------------------- paper radar
const ARXIV_API = "https://export.arxiv.org/api/query";
const HF_DAILY = "https://huggingface.co/api/daily_papers";
const GITHUB_SEARCH = "https://api.github.com/search/repositories";
const GITHUB_TRENDING = "https://github.com/trending?since=weekly";
const RADAR_UA = "qaci-duo-social-listening/1.0";

const shiftDay = (value, days) => new Date(Date.parse(`${dayOf(value)}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);
const splitList = (value) => String(value ?? "").split(",").map((item) => item.trim()).filter(Boolean);
const paperTopics = (command, flags) => {
  const keys = DEFAULT_SOURCES.areas.map((area) => area.key);
  const areas = splitList(flags.areas);
  for (const key of areas) if (!keys.includes(key)) bad(`unknown area "${key}"; valid areas: ${keys.join(", ")}`);
  const keywords = DEFAULT_SOURCES.areas.filter((area) => areas.includes(area.key)).flatMap((area) => area.keywords);
  const topics = [...new Set([...splitList(flags.topics), ...keywords])];
  if (!topics.length) bad(`${command} needs --topics "phrase, phrase" or --areas a,b`);
  return topics;
};
const asNumber = (value) => (Number.isFinite(Number(value)) ? Number(value) : null);
const arxivId = (value) => String(value ?? "").trim().replace(/^https?:\/\/[^/]+\/(?:abs|pdf)\//i, "").replace(/\.pdf$/i, "").replace(/v\d+$/, "");
const firstGithubUrl = (value) => {
  const match = String(value ?? "").match(/https?:\/\/(?:www\.)?github\.com\/[A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9._-]{1,100}/i);
  return match ? match[0].replace(/[.,;:!?)\]}]+$/, "").replace(/\.git$/i, "") : null;
};
const xmlText = (value) => String(value ?? "").replace(/<[^>]*>/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const xmlTag = (body, name) => new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`).exec(body)?.[1] ?? "";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** arXiv Atom: one entry per paper, a small regex parser and no dependency. */
function parseArxivFeed(xml) {
  const papers = [];
  for (const match of String(xml).matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const body = match[1], id = arxivId(xmlText(xmlTag(body, "id")));
    if (!id) continue;
    papers.push({
      arxiv_id: id, title: xmlText(xmlTag(body, "title")), summary: xmlText(xmlTag(body, "summary")),
      published: iso(xmlText(xmlTag(body, "published"))),
      authors: [...body.matchAll(/<author>[\s\S]*?<name>([\s\S]*?)<\/name>/g)].map((author) => xmlText(author[1])).filter(Boolean),
      arxiv_comment: xmlText(xmlTag(body, "arxiv:comment")), journal_ref: xmlText(xmlTag(body, "arxiv:journal_ref")),
    });
  }
  return papers;
}

/** The trending page has no API: repo links inside each article, and nothing when the page changed. */
function parseTrending(html) {
  const skip = new Set(["topics", "collections", "trending", "login", "signup", "features", "about", "pricing", "settings", "notifications", "explore", "marketplace", "sponsors", "orgs", "users", "apps", "dashboard", "new", "organizations", "site", "security", "enterprise", "team", "customer-stories", "readme", "events"]);
  const articles = [...String(html).matchAll(/<article\b[\s\S]*?<\/article>/g)].map((match) => match[0]);
  const repos = [], seen = new Set();
  for (const body of articles.length ? articles : [String(html)]) {
    const starsTag = /<[^>]*id="repo-stars-counter-star"[^>]*>/i.exec(body)?.[0] ?? "";
    const stars = /title="([\d,]+)"/.exec(starsTag)?.[1];
    const description = xmlText(/<p\b[^>]*>([\s\S]*?)<\/p>/i.exec(body)?.[1] ?? "");
    for (const match of body.matchAll(/href="\/([A-Za-z0-9][A-Za-z0-9-]{0,38})\/([A-Za-z0-9._-]{1,100})"/g)) {
      const full = `${match[1]}/${match[2]}`;
      if (skip.has(match[1].toLowerCase()) || seen.has(full.toLowerCase())) continue;
      seen.add(full.toLowerCase());
      repos.push({ full_name: full, url: `https://github.com/${full}`, stars: stars ? Number(stars.replaceAll(",", "")) : null, description });
      if (articles.length) break;
      if (repos.length >= 25) return repos;
    }
  }
  return repos.slice(0, 25);
}

/** Every source this run: raw responses under .scratch/papers/<today>/; a failed source is listed, never filled in. */
async function papersFetch(root, flags) {
  const topics = paperTopics("papers-fetch", flags);
  const since = flags.since === undefined ? shiftDay(today(), -2) : String(flags.since).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(since)) bad("--since needs yyyy-mm-dd");
  const day = today(), dir = join(".scratch/papers", day), full = join(root, dir);
  mkdirSync(full, { recursive: true });
  const files = [], errors = [];
  const deadline = Date.now() + 90_000;
  const left = () => deadline - Date.now();

  const fetchText = async (url) => {
    if (left() < 5_000) throw new Error("hết thời gian của lượt chạy");
    const response = await fetch(url, { headers: { "User-Agent": RADAR_UA, Accept: "application/json, text/plain, */*" }, signal: AbortSignal.timeout(Math.max(1_000, Math.min(20_000, left()))) });
    if (!response.ok) { const error = new Error(`HTTP ${response.status}`); error.status = response.status; throw error; }
    return response.text();
  };
  const save = async (name, url) => {
    writeFileSync(join(full, name), await fetchText(url));
    files.push(name);
  };

  // arXiv: one request per topic phrase, at most one every 3 seconds, newest first.
  let n = 0;
  for (const topic of topics) {
    if (left() < 6_000) { errors.push({ source: "arxiv", message: "hết thời gian: bỏ các chủ đề còn lại" }); break; }
    n += 1;
    const url = `${ARXIV_API}?search_query=${encodeURIComponent(`all:"${topic}"`)}&sortBy=submittedDate&sortOrder=descending&max_results=50`;
    try { await save(`arxiv-${n}.xml`, url); } catch (error) { errors.push({ source: `arxiv (${topic})`, message: error.message }); }
    if (topic !== topics.at(-1) && left() > 9_000) await sleep(3_000);
  }

  // Hugging Face Daily Papers: one request per day from --since to today.
  for (let date = since; date <= day; date = shiftDay(date, 1)) {
    if (left() < 5_000) { errors.push({ source: "huggingface", message: `hết thời gian ở ngày ${date}` }); break; }
    try { await save(`hf-${date}.json`, `${HF_DAILY}?date=${date}&limit=100`); } catch (error) {
      // Today's list may not be published yet (400/404): that is an empty day, not a failure.
      if (date === day && (error.status === 400 || error.status === 404)) continue;
      errors.push({ source: `huggingface (${date})`, message: error.message });
    }
  }

  // GitHub search: unauthenticated is about 10 a minute, so the calls are spread out.
  let g = 0;
  for (const topic of topics) {
    if (left() < 6_000) { errors.push({ source: "github", message: "hết thời gian: bỏ các chủ đề còn lại" }); break; }
    g += 1;
    const query = encodeURIComponent(`${topic} created:>=${since}`);
    try { await save(`github-${g}.json`, `${GITHUB_SEARCH}?q=${query}&sort=stars&order=desc&per_page=20`); } catch (error) { errors.push({ source: `github (${topic})`, message: error.message }); }
    if (topic !== topics.at(-1) && left() > 8_000) await sleep(6_500);
  }

  if (flags.trending) {
    try {
      const repos = parseTrending(await fetchText(GITHUB_TRENDING));
      if (!repos.length) throw new Error("trang trending không đọc được: 0 repo");
      writeFileSync(join(full, "trending.json"), `${JSON.stringify(repos, null, 2)}\n`);
      files.push("trending.json");
    } catch (error) { errors.push({ source: "github trending", message: error.message }); }
  }

  return { dir, files, errors };
}

/** Every source_url already in an insight, live or archived: the radar never brings the same item twice. */
function seenUrls(root) {
  const paths = P(root), urls = new Set();
  const files = [paths.insights];
  if (existsSync(paths.archive)) for (const name of readdirSync(paths.archive)) if (/^insights-.*\.jsonl$/.test(name)) files.push(join(paths.archive, name));
  for (const file of files) for (const item of readLines(file)) for (const evidence of item?.evidence ?? []) if (evidence?.source_url) urls.add(normUrl(evidence.source_url));
  return urls;
}

/** Reads the raw responses, merges the three sources by arXiv id and repo url, and ranks what is worth the owner's time. */
function papersRank(root, target, flags) {
  const topics = paperTopics("papers-rank", flags);
  const labs = splitList(flags.labs);
  const limit = wholeNumber(flags.limit, 5, "--limit");
  const since = flags.since === undefined ? shiftDay(today(), -7) : String(flags.since).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(since)) bad("--since needs yyyy-mm-dd");
  const dir = target ? (isAbsolute(target) ? target : join(root, target)) : null;
  if (!dir || !existsSync(dir) || !statSync(dir).isDirectory()) bad(`papers-rank needs the folder papers-fetch wrote; not found: ${target ?? "(none)"}`);

  const papers = new Map(), repos = [];
  const repoUrls = new Set();
  const mergeRepo = (row, source) => {
    if (!row || typeof row !== "object") return;
    const url = String(row.html_url ?? row.url ?? "").trim() || `https://github.com/${String(row.full_name ?? "").trim()}`;
    if (!/^https?:\/\//i.test(url) || repoUrls.has(normUrl(url))) return;
    repoUrls.add(normUrl(url));
    const full_name = String(row.full_name ?? url.replace(/^https?:\/\/[^/]+\//i, "")).trim();
    const owner = String(row.owner?.login ?? full_name.split("/")[0] ?? "").trim();
    const stars = asNumber(row.stargazers_count ?? row.stars);
    const description = xmlText(row.description ?? row.summary ?? "");
    const haystack = normText(`${description} ${row.homepage ?? ""}`);
    const known = [...papers.values()];
    const match = known.find((item) => item.github_repo && normUrl(item.github_repo) === normUrl(url))
      ?? known.find((item) => haystack.includes(normText(item.arxiv_id)));
    if (match) {
      match.github_repo = match.github_repo ?? url;
      match.github_stars = Math.max(match.github_stars ?? 0, stars ?? 0);
      if (!match.sources.includes(source)) match.sources.push(source);
      match.extra = `${match.extra} ${description} ${full_name}`.trim();
      if (owner && !match.owners.includes(owner)) match.owners.push(owner);
      return;
    }
    repos.push({ kind: "repo", title: full_name, url, published: iso(row.created_at), github_repo: url, github_stars: stars,
      summary: description, owners: owner ? [owner] : [], extra: `${full_name} ${description}`, sources: [source] });
  };

  const order = (name) => (/^arxiv-.*\.xml$/.test(name) ? 0 : /^hf-.*\.json$/.test(name) ? 1 : /^github-.*\.json$/.test(name) ? 2 : name === "trending.json" ? 3 : 9);
  const names = readdirSync(dir).sort((a, b) => order(a) - order(b) || a.localeCompare(b));
  for (const name of names) {
    if (order(name) === 9) continue;
    const full = join(dir, name), rows = order(name) === 0 ? [] : readJson(full, []);
    if (order(name) === 0) {
      for (const entry of parseArxivFeed(readText(full))) {
        if (papers.has(entry.arxiv_id)) continue;
        papers.set(entry.arxiv_id, { kind: "paper", ...entry, url: `https://arxiv.org/abs/${entry.arxiv_id}`,
          github_repo: null, github_stars: null, hf_upvotes: null, sources: ["arxiv"], owners: [], extra: "" });
      }
    } else if (order(name) === 2 || order(name) === 3) {
      const source = order(name) === 2 ? "github" : "trending";
      for (const row of Array.isArray(rows) ? rows : Array.isArray(rows?.items) ? rows.items : []) mergeRepo(row, source);
    } else {
      for (const row of Array.isArray(rows) ? rows : []) {
        const source = row?.paper ?? row ?? {};
        const id = arxivId(source.id ?? row?.id);
        if (!id) continue;
        const item = papers.get(id) ?? { kind: "paper", arxiv_id: id, title: xmlText(source.title ?? row?.title ?? id), url: `https://arxiv.org/abs/${id}`,
          published: iso(source.publishedAt ?? row?.publishedAt), authors: (Array.isArray(source.authors ?? row?.authors) ? (source.authors ?? row.authors) : []).map((author) => String(author?.name ?? author)).filter(Boolean),
          github_repo: null, github_stars: null, hf_upvotes: null, sources: ["hf"], owners: [], extra: "", summary: xmlText(source.summary ?? row?.summary ?? "") };
        if (!item.sources.includes("hf")) item.sources.push("hf");
        if (!item.published) item.published = iso(source.publishedAt ?? row?.publishedAt);
        item.hf_upvotes = asNumber(source.upvotes ?? row?.upvotes) ?? item.hf_upvotes;
        const repo = source.githubRepo ?? row?.githubRepo;
        if (repo) item.github_repo = item.github_repo ?? String(repo).trim();
        const stars = asNumber(source.githubStars ?? row?.githubStars);
        if (stars) item.github_stars = Math.max(item.github_stars ?? 0, stars);
        papers.set(id, item);
      }
    }
  }

  const seen = seenUrls(root), scored = [];
  let skipped = 0;
  for (const item of [...papers.values(), ...repos]) {
    const published = item.published ? dayOf(item.published) : null;
    const trending = (item.sources ?? []).includes("trending");
    // Only what is new since the window: old papers and repos are not today's news; trending is about recent stars.
    if (!trending && published && published < since) continue;
    const text = normText(`${item.title} ${item.summary ?? ""}`);
    const hits = topics.filter((topic) => normText(topic) && text.includes(normText(topic)));
    if (!hits.length) continue;
    if ([item.url, item.github_repo].filter(Boolean).some((url) => seen.has(normUrl(url)))) { skipped += 1; continue; }
    const repoUrl = item.github_repo || firstGithubUrl(item.arxiv_comment) || firstGithubUrl(item.summary) || null;
    const labText = normText([repoUrl, (item.owners ?? []).join(" "), item.title, item.summary, (item.authors ?? []).join(" ")].filter(Boolean).join(" "));
    const lab = labs.find((name) => normText(name) && labText.includes(normText(name))) ?? null;
    if (item.kind === "repo" && !trending && !lab && (item.github_stars ?? 0) < 5) continue;
    scored.push({
      kind: item.kind, ...(item.arxiv_id ? { arxiv_id: item.arxiv_id } : {}), title: item.title, url: item.url,
      published: item.published ?? null, authors: item.authors ?? [],
      github_repo: repoUrl, github_stars: item.github_stars ?? null, hf_upvotes: item.hf_upvotes ?? null,
      topic_hits: hits, lab, sources: item.sources ?? [],
      arxiv_comment: item.arxiv_comment ?? "", journal_ref: item.journal_ref ?? "",
    });
  }
  const signal = (x) => (x.github_stars ?? 0) + (x.hf_upvotes ?? 0);
  const tier = (x) => (x.lab ? 3 : (x.hf_upvotes ?? 0) >= 10 || (x.github_stars ?? 0) >= 50 || x.sources.includes("trending") ? 2 : x.kind === "paper" ? 1 : 0);
  scored.sort((a, b) => tier(b) - tier(a)
    || b.topic_hits.length - a.topic_hits.length
    || signal(b) - signal(a)
    || String(a.url).localeCompare(String(b.url)));
  const result = { as_of: today(), items: scored.slice(0, limit), total: scored.length, skipped_seen: skipped };
  writeJson(join(dir, "rank.json"), result);
  return result;
}

// ---------------------------------------------------------------- vetting a paper or repo
const VET_SPAM = ["crypto", "wallet", "airdrop", "token sale", "seed phrase", "giveaway"];
const repoOf = (item) => {
  const match = String(item?.github_repo ?? "").match(/^https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9][A-Za-z0-9-]{0,38})\/([A-Za-z0-9._-]{1,100})/i);
  if (!match) return null;
  const repo = match[2].replace(/\.git$/i, "");
  return { owner: match[1], repo, full: `${match[1]}/${repo}` };
};
const ageDays = (value) => { const at = Date.parse(value); return Number.isFinite(at) ? (Date.now() - at) / DAY : null; };
const hasWord = (text, phrase) => ` ${normText(text)} `.includes(` ${normText(phrase)} `);

/** Checks the top ranked items: cache first, network only for missing GitHub answers, never on a hit. */
async function papersVet(root, target, flags) {
  const dir = target ? (isAbsolute(target) ? target : join(root, target)) : null;
  if (!dir || !existsSync(dir) || !statSync(dir).isDirectory()) bad(`papers-vet needs the folder papers-rank wrote; not found: ${target ?? "(none)"}`);
  const rankPath = join(dir, "rank.json");
  if (!existsSync(rankPath)) bad(`papers-vet needs ${target ?? "."}/rank.json; run papers-rank first (it writes rank.json)`);
  const rank = readJson(rankPath, null);
  if (!rank || typeof rank !== "object" || !Array.isArray(rank.items)) bad("papers-vet cannot read the items in rank.json");
  const limit = wholeNumber(flags.limit, 10, "--limit");
  const errors = [], cache = new Map(), deadline = Date.now() + 60_000;

  const load = async (name, url, source) => {
    const path = join(dir, name);
    if (existsSync(path)) return readJson(path, null);
    if (cache.has(name)) return cache.get(name);
    let value = null;
    try {
      const left = deadline - Date.now();
      if (left < 1_000) throw new Error("hết thời gian của lượt chạy");
      const response = await fetch(url, { headers: { "User-Agent": RADAR_UA, Accept: "application/vnd.github+json" }, signal: AbortSignal.timeout(Math.max(1_000, Math.min(15_000, left))) });
      if (response.status === 404) { value = { missing: true }; writeJson(path, value); }
      else if (!response.ok) throw new Error(`HTTP ${response.status}`);
      else { writeFileSync(path, await response.text()); value = readJson(path, null); }
    } catch (error) {
      errors.push({ source, message: error.message });
    }
    cache.set(name, value);
    return value;
  };

  const items = [], dropped = [];
  for (const raw of rank.items.slice(0, limit)) {
    const item = { ...raw }, reasons = [];
    let red = false, points = 0, hadError = false, freshOwner = false;
    const comment = String(item.arxiv_comment ?? ""), journal = String(item.journal_ref ?? "").trim();
    if (/\bwithdrawn\b/i.test(comment)) { red = true; reasons.push("bài đã rút (withdrawn)"); }

    const gh = repoOf(item);
    let repo = null, owner = null;
    if (gh) {
      repo = await load(`gh-repo-${gh.owner}__${gh.repo}.json`, `https://api.github.com/repos/${gh.owner}/${gh.repo}`, `github repo ${gh.full}`);
      if (repo === null) hadError = true;
      owner = await load(`gh-owner-${gh.owner}.json`, `https://api.github.com/users/${gh.owner}`, `github user ${gh.owner}`);
      if (owner === null) hadError = true;

      if (repo?.missing === true) { red = true; reasons.push("repo trả về 404: link chết"); }
      const repoName = String(repo?.full_name ?? gh.full);
      const desc = String(repo?.description ?? "");
      const topics = Array.isArray(repo?.topics) ? repo.topics.join(" ") : "";
      const spam = VET_SPAM.filter((word) => hasWord(`${repoName} ${desc} ${topics}`, word));
      if (spam.length) { red = true; reasons.push(`từ khóa đáng ngờ: ${spam.join(", ")}`); }
      if (repo && !repo.missing && owner && !owner.missing) {
        const ownerAge = ageDays(owner.created_at), stars = asNumber(repo.stargazers_count ?? item.github_stars) ?? 0;
        if (ownerAge !== null && ownerAge < 30 && stars >= 100) { freshOwner = true; reasons.push(`tài khoản mới ${Math.max(0, Math.round(ownerAge))} ngày có ${stars} sao`); }
      }
    }

    const acceptedMatch = /\b(?:accepted|to appear|camera[- ]ready|published in)\b([^.;\n]*)/i.exec(comment);
    if (acceptedMatch || journal) {
      points += 3;
      if (acceptedMatch) {
        let venue = acceptedMatch[1].replace(/^\s*(?:at|to|in|by|as|for)?\s*/i, "")
          .replace(/^(?:(?:a|an)\s+)?(?:short|long|full|regular|technical)\s+paper\s+(?:at|to|in)\s+/i, "")
          .replace(/^(?:at|to|in|by)\s+/i, "").replace(/\s*\([^)]*\).*$/, "").trim();
        if (venue.length > 60) venue = venue.slice(0, 60).trim();
        reasons.push(venue ? `được nhận: ${venue}` : "bài được nhận/công bố (arXiv comment)");
      } else reasons.push(`có journal_ref: ${journal.length > 60 ? journal.slice(0, 60).trim() : journal}`);
    }
    const upvotes = asNumber(item.hf_upvotes) ?? 0;
    if (upvotes >= 20) { points += 2; reasons.push(`Hugging Face có ${item.hf_upvotes} lượt thích`); }
    else if (upvotes >= 5) { points += 1; reasons.push(`Hugging Face có ${item.hf_upvotes} lượt thích`); }
    if (item.lab) { points += 1; reasons.push(`lab theo dõi: ${item.lab}`); }
    const ownerType = owner?.type ?? repo?.owner?.type;
    if (ownerType === "Organization") { points += 1; reasons.push("repo của một tổ chức"); }
    if (owner && !owner.missing) {
      const ownerAge = ageDays(owner.created_at), repos = asNumber(owner.public_repos) ?? 0;
      if (ownerAge !== null && ownerAge >= 365 && repos >= 5) { points += 1; reasons.push("tài khoản lâu năm, nhiều repo"); }
    }
    const license = repo?.license && (typeof repo.license === "object" ? repo.license.spdx_id : repo.license);
    if (repo && !repo.missing && license && !/^noassertion$/i.test(String(license))) { points += 1; reasons.push("repo có giấy phép"); }
    const arxivRef = String(item.arxiv_id ?? "").trim().toLowerCase();
    if (arxivRef && repo && !repo.missing && `${repo.description ?? ""} ${repo.homepage ?? ""}`.toLowerCase().includes(arxivRef)) {
      points += 1; reasons.push("mô tả repo nhắc arXiv id");
    }
    if (hadError) reasons.push("không kiểm tra được GitHub");

    const trust = red ? "đáng ngờ" : !freshOwner && points >= 3 && !hadError ? "tin được" : "chưa rõ";
    if (!reasons.length) reasons.push("chưa có tín hiệu xác thực nào");
    const report = trust !== "đáng ngờ";
    const row = { ...item, trust, trust_reasons: reasons, report };
    if (trust === "đáng ngờ") dropped.push(row); else items.push(row);
  }
  return { as_of: today(), items, dropped, errors };
}

// ---------------------------------------------------------------- sources map
const DEFAULT_SOURCES = {
  areas: [
    {"key":"ai","label":"AI","keywords":["machine learning","large language model","foundation model","computer vision"]},
    {"key":"agentic-ai","label":"Agentic AI","keywords":["AI agent","agentic","multi-agent","tool use","computer use"]},
    {"key":"physical-ai","label":"Physical AI","keywords":["robotics","humanoid","embodied AI","vision-language-action","world model"]},
    {"key":"quantum","label":"Quantum","keywords":["quantum computing","quantum error correction","qubit","quantum algorithm"]},
    {"key":"cyber","label":"Cyber Security","keywords":["cyber security","vulnerability","post-quantum cryptography","threat intelligence"]}
  ],
  labs: [
    {"id":"google-deepmind","name":"Google DeepMind","org":"Google","kind":"industry","areas":["ai","agentic-ai","physical-ai"],"url":"https://deepmind.google/discover/blog/"},
    {"id":"openai","name":"OpenAI Research","org":"OpenAI","kind":"industry","areas":["ai","agentic-ai"],"url":"https://openai.com/news/research/"},
    {"id":"anthropic","name":"Anthropic Research","org":"Anthropic","kind":"industry","areas":["ai","agentic-ai"],"url":"https://www.anthropic.com/research"},
    {"id":"meta-fair","name":"Meta FAIR","org":"Meta","kind":"industry","areas":["ai"],"url":"https://ai.meta.com/research/"},
    {"id":"microsoft-research","name":"Microsoft Research","org":"Microsoft","kind":"industry","areas":["ai","agentic-ai"],"url":"https://www.microsoft.com/en-us/research/"},
    {"id":"nvidia-research","name":"NVIDIA Research","org":"NVIDIA","kind":"industry","areas":["ai","physical-ai"],"url":"https://research.nvidia.com/"},
    {"id":"mistral","name":"Mistral AI","org":"Mistral AI","kind":"industry","areas":["ai"],"url":"https://mistral.ai/news"},
    {"id":"deepseek","name":"DeepSeek","org":"DeepSeek","kind":"industry","areas":["ai"],"url":"https://github.com/deepseek-ai"},
    {"id":"qwen","name":"Qwen","org":"Alibaba","kind":"industry","areas":["ai","agentic-ai"],"url":"https://qwenlm.github.io/blog/"},
    {"id":"stanford-sail","name":"Stanford AI Lab (SAIL)","org":"Stanford University","kind":"university","areas":["ai"],"url":"https://ai.stanford.edu/"},
    {"id":"stanford-hai","name":"Stanford HAI","org":"Stanford University","kind":"university","areas":["ai"],"url":"https://hai.stanford.edu/news"},
    {"id":"berkeley-bair","name":"BAIR","org":"UC Berkeley","kind":"university","areas":["ai"],"url":"https://bair.berkeley.edu/blog/"},
    {"id":"mit-csail","name":"MIT CSAIL","org":"MIT","kind":"university","areas":["ai","physical-ai","cyber"],"url":"https://www.csail.mit.edu/news"},
    {"id":"cmu-mld","name":"CMU Machine Learning Department","org":"Carnegie Mellon University","kind":"university","areas":["ai"],"url":"https://www.ml.cmu.edu/"},
    {"id":"mila","name":"Mila","org":"Mila - Quebec AI Institute","kind":"institute","areas":["ai"],"url":"https://mila.quebec/en/news"},
    {"id":"vector-institute","name":"Vector Institute","org":"Vector Institute","kind":"institute","areas":["ai"],"url":"https://vectorinstitute.ai/"},
    {"id":"ntu-mmlab","name":"NTU MMLab / S-Lab","org":"Nanyang Technological University","kind":"university","areas":["ai"],"url":"https://www.mmlab-ntu.com/"},
    {"id":"hkuds","name":"HKUDS (Data Intelligence Lab)","org":"The University of Hong Kong","kind":"university","areas":["ai","agentic-ai"],"url":"https://github.com/HKUDS"},
    {"id":"microsoft-autogen","name":"AutoGen","org":"Microsoft","kind":"industry","areas":["agentic-ai"],"url":"https://github.com/microsoft/autogen"},
    {"id":"langchain","name":"LangChain","org":"LangChain","kind":"industry","areas":["agentic-ai"],"url":"https://blog.langchain.com/"},
    {"id":"princeton-nlp","name":"Princeton NLP","org":"Princeton University","kind":"university","areas":["agentic-ai","ai"],"url":"https://princeton-nlp.github.io/"},
    {"id":"swe-agent","name":"SWE-agent","org":"Princeton University and Stanford University","kind":"university","areas":["agentic-ai"],"url":"https://github.com/SWE-agent"},
    {"id":"stanford-nlp","name":"Stanford NLP Group","org":"Stanford University","kind":"university","areas":["agentic-ai","ai"],"url":"https://nlp.stanford.edu/"},
    {"id":"cmu-webarena","name":"WebArena","org":"Carnegie Mellon University","kind":"university","areas":["agentic-ai"],"url":"https://github.com/web-arena-x"},
    {"id":"osu-nlp","name":"OSU NLP Group","org":"The Ohio State University","kind":"university","areas":["agentic-ai"],"url":"https://github.com/OSU-NLP-Group"},
    {"id":"metagpt","name":"MetaGPT","org":"FoundationAgents","kind":"industry","areas":["agentic-ai"],"url":"https://github.com/FoundationAgents/MetaGPT"},
    {"id":"salesforce-ai","name":"Salesforce AI Research","org":"Salesforce","kind":"industry","areas":["agentic-ai","ai"],"url":"https://www.salesforce.com/blog/category/ai-research/"},
    {"id":"nvidia-gear","name":"NVIDIA GEAR Lab","org":"NVIDIA","kind":"industry","areas":["physical-ai"],"url":"https://research.nvidia.com/labs/gear/"},
    {"id":"gemini-robotics","name":"Gemini Robotics","org":"Google DeepMind","kind":"industry","areas":["physical-ai"],"url":"https://deepmind.google/models/gemini-robotics/"},
    {"id":"physical-intelligence","name":"Physical Intelligence","org":"Physical Intelligence","kind":"industry","areas":["physical-ai"],"url":"https://www.physicalintelligence.company/blog"},
    {"id":"skild-ai","name":"Skild AI","org":"Skild AI","kind":"industry","areas":["physical-ai"],"url":"https://www.skild.ai/"},
    {"id":"figure-ai","name":"Figure","org":"Figure AI","kind":"industry","areas":["physical-ai"],"url":"https://www.figure.ai/news"},
    {"id":"toyota-research","name":"Toyota Research Institute","org":"Toyota","kind":"industry","areas":["physical-ai"],"url":"https://www.tri.global/news"},
    {"id":"world-labs","name":"World Labs","org":"World Labs","kind":"industry","areas":["physical-ai","ai"],"url":"https://www.worldlabs.ai/blog"},
    {"id":"unitree","name":"Unitree Robotics","org":"Unitree","kind":"industry","areas":["physical-ai"],"url":"https://www.unitree.com/"},
    {"id":"agibot","name":"AgiBot","org":"AgiBot","kind":"industry","areas":["physical-ai"],"url":"https://www.agibot.com/"},
    {"id":"stanford-svl","name":"Stanford Vision and Learning Lab","org":"Stanford University","kind":"university","areas":["physical-ai","ai"],"url":"https://svl.stanford.edu/"},
    {"id":"berkeley-rail","name":"Berkeley RAIL","org":"UC Berkeley","kind":"university","areas":["physical-ai"],"url":"https://rail.eecs.berkeley.edu/"},
    {"id":"cmu-ri","name":"CMU Robotics Institute","org":"Carnegie Mellon University","kind":"university","areas":["physical-ai"],"url":"https://www.ri.cmu.edu/news/"},
    {"id":"google-quantum-ai","name":"Google Quantum AI","org":"Google","kind":"industry","areas":["quantum"],"url":"https://quantumai.google/"},
    {"id":"ibm-quantum","name":"IBM Quantum","org":"IBM","kind":"industry","areas":["quantum"],"url":"https://www.ibm.com/quantum/blog"},
    {"id":"azure-quantum","name":"Azure Quantum","org":"Microsoft","kind":"industry","areas":["quantum"],"url":"https://quantum.microsoft.com/"},
    {"id":"aws-quantum","name":"AWS Center for Quantum Computing","org":"Amazon","kind":"industry","areas":["quantum"],"url":"https://aws.amazon.com/blogs/quantum-computing/"},
    {"id":"quantinuum","name":"Quantinuum","org":"Quantinuum","kind":"industry","areas":["quantum","cyber"],"url":"https://www.quantinuum.com/news"},
    {"id":"ionq","name":"IonQ","org":"IonQ","kind":"industry","areas":["quantum"],"url":"https://ionq.com/news"},
    {"id":"psiquantum","name":"PsiQuantum","org":"PsiQuantum","kind":"industry","areas":["quantum"],"url":"https://www.psiquantum.com/news"},
    {"id":"quera","name":"QuEra","org":"QuEra Computing","kind":"industry","areas":["quantum"],"url":"https://www.quera.com/news"},
    {"id":"pasqal","name":"Pasqal","org":"Pasqal","kind":"industry","areas":["quantum"],"url":"https://www.pasqal.com/news/"},
    {"id":"quandela","name":"Quandela","org":"Quandela","kind":"industry","areas":["quantum"],"url":"https://www.quandela.com/news/"},
    {"id":"caltech-iqim","name":"IQIM","org":"Caltech","kind":"university","areas":["quantum"],"url":"https://iqim.caltech.edu/"},
    {"id":"mit-cqe","name":"MIT Center for Quantum Engineering","org":"MIT","kind":"university","areas":["quantum"],"url":"https://cqe.mit.edu/"},
    {"id":"waterloo-iqc","name":"Institute for Quantum Computing","org":"University of Waterloo","kind":"university","areas":["quantum"],"url":"https://uwaterloo.ca/institute-for-quantum-computing/"},
    {"id":"qutech","name":"QuTech","org":"TU Delft","kind":"university","areas":["quantum"],"url":"https://qutech.nl/news/"},
    {"id":"nus-cqt","name":"Centre for Quantum Technologies","org":"National University of Singapore","kind":"university","areas":["quantum"],"url":"https://www.cqt.sg/"},
    {"id":"princeton-quantum","name":"Princeton Quantum Initiative","org":"Princeton University","kind":"university","areas":["quantum"],"url":"https://quantum.princeton.edu/"},
    {"id":"google-project-zero","name":"Project Zero","org":"Google","kind":"industry","areas":["cyber"],"url":"https://googleprojectzero.blogspot.com/"},
    {"id":"google-threat-intel","name":"Google Threat Intelligence (Mandiant)","org":"Google","kind":"industry","areas":["cyber"],"url":"https://cloud.google.com/blog/topics/threat-intelligence"},
    {"id":"msrc","name":"Microsoft Security Response Center","org":"Microsoft","kind":"industry","areas":["cyber"],"url":"https://msrc.microsoft.com/blog/"},
    {"id":"cisco-talos","name":"Cisco Talos","org":"Cisco","kind":"industry","areas":["cyber"],"url":"https://blog.talosintelligence.com/"},
    {"id":"securelist","name":"Kaspersky GReAT (Securelist)","org":"Kaspersky","kind":"industry","areas":["cyber"],"url":"https://securelist.com/"},
    {"id":"viettel-cyber","name":"Viettel Cyber Security","org":"Viettel","kind":"industry","areas":["cyber"],"url":"https://viettelcybersecurity.com/"},
    {"id":"nist-csrc","name":"NIST Computer Security Resource Center","org":"NIST","kind":"government","areas":["cyber","quantum"],"url":"https://csrc.nist.gov/news"},
    {"id":"cisa","name":"CISA","org":"U.S. Cybersecurity and Infrastructure Security Agency","kind":"government","areas":["cyber","agentic-ai"],"url":"https://www.cisa.gov/news-events/news"},
    {"id":"cmu-cylab","name":"CyLab","org":"Carnegie Mellon University","kind":"university","areas":["cyber"],"url":"https://www.cylab.cmu.edu/news/"},
    {"id":"eth-comsec","name":"COMSEC","org":"ETH Zurich","kind":"university","areas":["cyber"],"url":"https://comsec.ethz.ch/"},
    {"id":"rub-casa","name":"CASA","org":"Ruhr University Bochum","kind":"university","areas":["cyber"],"url":"https://casa.rub.de/en/"}
  ],
  conferences: [
    {"id":"icml","name":"ICML","areas":["ai","agentic-ai"],"dates_url":"https://icml.cc/Conferences/{Y}/Dates"},
    {"id":"neurips","name":"NeurIPS","areas":["ai","agentic-ai"],"dates_url":"https://neurips.cc/Conferences/{Y}/Dates"},
    {"id":"iclr","name":"ICLR","areas":["ai","agentic-ai"],"dates_url":"https://iclr.cc/Conferences/{Y}/Dates"},
    {"id":"cvpr","name":"CVPR","areas":["ai","physical-ai"],"dates_url":"https://cvpr.thecvf.com/Conferences/{Y}/Dates"},
    {"id":"ijcai","name":"IJCAI","areas":["ai","agentic-ai"],"dates_url":"https://{Y}.ijcai.org/"},
    {"id":"aaai","name":"AAAI","areas":["ai","agentic-ai"],"dates_url":"https://aaai.org/conference/aaai/aaai-{YY}/"},
    {"id":"colm","name":"COLM","areas":["agentic-ai","ai"],"dates_url":"https://colmweb.org/"},
    {"id":"icra","name":"ICRA","areas":["physical-ai"],"dates_url":"https://{Y}.ieee-icra.org/"},
    {"id":"rss","name":"Robotics: Science and Systems (RSS)","areas":["physical-ai"],"dates_url":"https://roboticsconference.org/"},
    {"id":"corl","name":"CoRL","areas":["physical-ai"],"dates_url":"https://www.corl.org/"},
    {"id":"qip","name":"QIP","areas":["quantum"],"dates_url":"https://qipconference.org/{Y}/"},
    {"id":"ieee-qce","name":"IEEE Quantum Week (QCE)","areas":["quantum"],"dates_url":"https://qce.quantum.ieee.org/{Y}/"},
    {"id":"usenix-security","name":"USENIX Security","areas":["cyber"],"dates_url":"https://www.usenix.org/conference/usenixsecurity{YY}/call-for-papers"},
    {"id":"ndss","name":"NDSS","areas":["cyber","quantum"],"dates_url":"https://www.ndss-symposium.org/ndss{Y}/"},
    {"id":"acm-ccs","name":"ACM CCS","areas":["cyber"],"dates_url":"https://www.sigsac.org/ccs/CCS{Y}/"},
    {"id":"ieee-sp","name":"IEEE S&P","areas":["cyber"],"dates_url":"https://www.ieee-security.org/TC/SP{Y}/cfpapers.html"}
  ],
  aggregators: [
    {"id":"ccfddl","name":"CCF Deadlines","areas":["ai","agentic-ai","physical-ai","cyber"],"url":"https://github.com/ccfddl/ccf-deadlines"},
    {"id":"sec-deadlines","name":"Security & Privacy Deadlines","areas":["cyber"],"url":"https://sec-deadlines.github.io/"},
    {"id":"hf-ai-deadlines","name":"Hugging Face AI Deadlines","areas":["ai","agentic-ai"],"url":"https://huggingface.co/spaces/huggingface/ai-deadlines"},
    {"id":"quantum-info","name":"quantum.info conference list","areas":["quantum"],"url":"https://quantum.info/conf/{Y}.html"}
  ],
  social_accounts: [
    {"id":"x-sama","name":"Sam Altman","handle":"sama","platform":"x","group":"leader","role":"OpenAI CEO","areas":["ai","agentic-ai"],"url":"https://x.com/sama"},
    {"id":"x-elonmusk","name":"Elon Musk","handle":"elonmusk","platform":"x","group":"leader","role":"xAI / Grok","areas":["ai","physical-ai"],"url":"https://x.com/elonmusk"},
    {"id":"x-thsottiaux","name":"Thibault Sottiaux (Tibo)","handle":"thsottiaux","platform":"x","group":"leader","role":"OpenAI Codex / Core Products","areas":["ai","agentic-ai"],"url":"https://x.com/thsottiaux"},
    {"id":"x-poteto","name":"Lauren Tan (poteto)","handle":"poteto","platform":"x","group":"leader","role":"AI agents / Grok Bot","areas":["ai","agentic-ai"],"url":"https://x.com/poteto"},
    {"id":"x-demishassabis","name":"Demis Hassabis","handle":"demishassabis","platform":"x","group":"leader","role":"Google DeepMind CEO","areas":["ai","physical-ai"],"url":"https://x.com/demishassabis"},
    {"id":"x-jeffdean","name":"Jeff Dean","handle":"JeffDean","platform":"x","group":"leader","role":"Google Chief Scientist","areas":["ai","agentic-ai"],"url":"https://x.com/JeffDean"},
    {"id":"x-darioamodei","name":"Dario Amodei","handle":"DarioAmodei","platform":"x","group":"leader","role":"Anthropic CEO","areas":["ai","agentic-ai"],"url":"https://x.com/DarioAmodei"},
    {"id":"x-amandaaskell","name":"Amanda Askell","handle":"AmandaAskell","platform":"x","group":"leader","role":"Anthropic AI character/alignment","areas":["ai"],"url":"https://x.com/AmandaAskell"},
    {"id":"x-officiallogank","name":"Logan Kilpatrick","handle":"OfficialLoganK","platform":"x","group":"leader","role":"Google AI Studio / Gemini","areas":["ai","agentic-ai"],"url":"https://x.com/OfficialLoganK"},
    {"id":"x-gdb","name":"Greg Brockman","handle":"gdb","platform":"x","group":"leader","role":"OpenAI President","areas":["ai","agentic-ai"],"url":"https://x.com/gdb"},
    {"id":"x-clemdelangue","name":"Clem Delangue","handle":"ClemDelangue","platform":"x","group":"leader","role":"Hugging Face CEO","areas":["ai","agentic-ai"],"url":"https://x.com/ClemDelangue"},
    {"id":"x-karpathy","name":"Andrej Karpathy","handle":"karpathy","platform":"x","group":"demo","role":"AI educator & deep technical tests","areas":["ai","agentic-ai"],"url":"https://x.com/karpathy"},
    {"id":"x-emollick","name":"Ethan Mollick","handle":"emollick","platform":"x","group":"demo","role":"Hands-on model capability tests","areas":["ai","agentic-ai"],"url":"https://x.com/emollick"},
    {"id":"x-simonw","name":"Simon Willison","handle":"simonw","platform":"x","group":"demo","role":"LLM tooling, demos & prompt injection","areas":["ai","agentic-ai","cyber"],"url":"https://x.com/simonw"},
    {"id":"x-akhaliq","name":"AK (Akhaliq)","handle":"_akhaliq","platform":"x","group":"demo","role":"Daily papers & Hugging Face demos","areas":["ai","agentic-ai","physical-ai"],"url":"https://x.com/_akhaliq"},
    {"id":"x-drjimfan","name":"Jim Fan","handle":"DrJimFan","platform":"x","group":"demo","role":"NVIDIA / Physical AI & Robotics","areas":["ai","physical-ai"],"url":"https://x.com/DrJimFan"},
    {"id":"x-swyx","name":"Swyx","handle":"swyx","platform":"x","group":"demo","role":"AI Engineering trends & demos","areas":["ai","agentic-ai"],"url":"https://x.com/swyx"},
    {"id":"x-bcherny","name":"Boris Cherny","handle":"bcherny","platform":"x","group":"demo","role":"Agentic coding / Claude Code","areas":["agentic-ai"],"url":"https://x.com/bcherny"},
    {"id":"x-ylecun","name":"Yann LeCun","handle":"ylecun","platform":"x","group":"research","role":"World models & critical views","areas":["ai","physical-ai"],"url":"https://x.com/ylecun"},
    {"id":"x-fchollet","name":"François Chollet","handle":"fchollet","platform":"x","group":"research","role":"ARC-AGI & reasoning benchmarks","areas":["ai"],"url":"https://x.com/fchollet"},
    {"id":"x-polynoamial","name":"Noam Brown","handle":"polynoamial","platform":"x","group":"research","role":"Reasoning & test-time compute","areas":["ai","agentic-ai"],"url":"https://x.com/polynoamial"},
    {"id":"x-hwchase17","name":"Harrison Chase","handle":"hwchase17","platform":"x","group":"research","role":"LangChain / Agentic AI","areas":["agentic-ai"],"url":"https://x.com/hwchase17"},
    {"id":"x-chelseabfinn","name":"Chelsea Finn","handle":"chelseabfinn","platform":"x","group":"research","role":"Physical Intelligence / Robotics","areas":["physical-ai"],"url":"https://x.com/chelseabfinn"},
    {"id":"x-preskill","name":"John Preskill","handle":"preskill","platform":"x","group":"quantum","role":"Caltech quantum computing","areas":["quantum"],"url":"https://x.com/preskill"},
    {"id":"x-shtetloptimized","name":"Scott Aaronson","handle":"ShtetlOptimized","platform":"x","group":"quantum","role":"Quantum theory & hype checks","areas":["quantum"],"url":"https://x.com/ShtetlOptimized"},
    {"id":"x-ibmquantum","name":"IBM Quantum","handle":"IBMQuantum","platform":"x","group":"quantum","role":"IBM Quantum updates","areas":["quantum"],"url":"https://x.com/IBMQuantum"},
    {"id":"x-quantinuumqc","name":"Quantinuum","handle":"QuantinuumQC","platform":"x","group":"quantum","role":"Quantum hardware & algorithms","areas":["quantum"],"url":"https://x.com/QuantinuumQC"},
    {"id":"x-schneierblog","name":"Bruce Schneier","handle":"schneierblog","platform":"x","group":"cyber","role":"Cryptography & cybersecurity","areas":["cyber"],"url":"https://x.com/schneierblog"},
    {"id":"x-mikko","name":"Mikko Hyppönen","handle":"mikko","platform":"x","group":"cyber","role":"Global cybersecurity","areas":["cyber"],"url":"https://x.com/mikko"},
    {"id":"x-wunderwuzzi23","name":"Johann Rehberger","handle":"wunderwuzzi23","platform":"x","group":"cyber","role":"AI & agent security / prompt injection","areas":["cyber","agentic-ai"],"url":"https://x.com/wunderwuzzi23"}
  ]
};
const AREA_KEYS = DEFAULT_SOURCES.areas.map((area) => area.key);
const fillYear = (template, year) => String(template ?? "").replace(/\{(YY|Y)\}/g, (_, token) => (token === "YY" ? String(year).slice(-2) : String(year)));
const localSources = (root) => {
  const raw = readJson(P(root).sources, {});
  const store = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const list = (kind) => (Array.isArray(store[kind]) ? store[kind] : []).filter((item) => item && typeof item === "object" && item.id);
  return { raw: store, labs: list("labs"), conferences: list("conferences"), aggregators: list("aggregators"), social_accounts: list("social_accounts"), last_sweep: typeof store.last_sweep === "string" ? store.last_sweep : null };
};
const mergeEntries = (defaults, locals) => {
  const byId = new Map();
  for (const entry of defaults) byId.set(entry.id, { ...entry, origin: "default" });
  for (const entry of locals) byId.set(entry.id, { ...entry, origin: "local" });
  return [...byId.values()];
};

function sourcesMap(root, flags = {}) {
  const yearValue = flags.year === undefined ? today().slice(0, 4) : String(flags.year);
  if (!/^\d{4}$/.test(yearValue)) bad("--year needs YYYY");
  const year = Number(yearValue);
  const requested = flags.areas === undefined ? [...AREA_KEYS] : splitList(flags.areas);
  if (!requested.length) bad(`--areas needs at least one of: ${AREA_KEYS.join(", ")}`);
  for (const key of requested) if (!AREA_KEYS.includes(key)) bad(`unknown area "${key}"; valid areas: ${AREA_KEYS.join(", ")}`);
  const pick = (defaults, locals) => mergeEntries(defaults, locals)
    .filter((entry) => Array.isArray(entry.areas) && entry.areas.some((key) => requested.includes(key)))
    .map((entry) => ({ ...entry, areas: entry.areas.filter((key) => requested.includes(key)) }));
  const local = localSources(root);
  const labs = pick(DEFAULT_SOURCES.labs, local.labs);
  const conferences = pick(DEFAULT_SOURCES.conferences, local.conferences).map((entry) => ({
    ...entry, pages: [year, year + 1].map((value) => ({ year: value, url: fillYear(entry.dates_url, value) })),
  }));
  const aggregators = pick(DEFAULT_SOURCES.aggregators, local.aggregators).map((entry) => ({ ...entry, url: fillYear(entry.url, year) }));
  const social_accounts = pick(DEFAULT_SOURCES.social_accounts, local.social_accounts);
  const areas = DEFAULT_SOURCES.areas.filter((area) => requested.includes(area.key));
  const lastSweep = local.last_sweep;
  const age = lastSweep ? dayNum(today()) - dayNum(lastSweep) : NaN;
  return { as_of: today(), year, areas, labs, conferences, aggregators, social_accounts, last_sweep: lastSweep, sweep_due: !Number.isFinite(age) || age >= 7 };
}

function addSource(root, file) {
  if (!file) bad("source-add needs a path to a JSON file");
  const input = readJson(file, undefined);
  if (!input || typeof input !== "object" || Array.isArray(input)) bad(`cannot read a JSON object from ${file}`);
  if (!["lab", "conference", "aggregator", "social"].includes(input.type)) bad("type must be lab, conference, aggregator or social");
  if (typeof input.id !== "string" || !/^[a-z0-9][a-z0-9-]{1,59}$/.test(input.id)) bad("id must be 2-60 lowercase letters, digits or hyphens");
  if (typeof input.name !== "string" || !input.name.trim() || input.name.length > 120) bad("name must be non-empty and at most 120 characters");
  if (!Array.isArray(input.areas) || !input.areas.length) bad("areas must be a non-empty list of area keys");
  for (const area of input.areas) if (typeof area !== "string" || !AREA_KEYS.includes(area)) bad(`areas has unknown key "${area}"; valid areas: ${AREA_KEYS.join(", ")}`);
  const https = (value) => typeof value === "string" && /^https:\/\//.test(value);
  if (input.type === "lab") {
    if (typeof input.org !== "string" || !input.org.trim()) bad("org must be non-empty");
    if (!["industry", "university", "institute", "government"].includes(input.kind)) bad("kind must be industry, university, institute or government");
    if (!https(input.url)) bad("url must start with https://");
  } else if (input.type === "conference") {
    if (!https(input.dates_url)) bad("dates_url must start with https://");
  } else if (input.type === "social") {
    if (typeof input.handle !== "string" || !/^[a-z0-9_]{1,50}$/i.test(input.handle.replace(/^@/, ""))) bad("handle must be a valid username without spaces");
    if (input.url && !https(input.url)) bad("url must start with https://");
  } else if (!https(input.url)) bad("url must start with https://");
  const local = localSources(root);
  const key = { lab: "labs", conference: "conferences", aggregator: "aggregators", social: "social_accounts" }[input.type];
  const list = Array.isArray(local.raw[key]) ? [...local.raw[key]] : [];
  const entry = { ...input };
  if (input.type === "social") {
    entry.handle = entry.handle.replace(/^@/, "");
    entry.platform = entry.platform || "x";
    if (!entry.url) entry.url = `https://x.com/${entry.handle}`;
  }
  delete entry.type;
  const index = list.findIndex((item) => item?.id === entry.id);
  const created = index < 0;
  if (created) list.push(entry); else list[index] = entry;
  writeJson(P(root).sources, { labs: [], conferences: [], aggregators: [], last_sweep: null, ...local.raw, [key]: list });
  return { created, type: input.type, id: entry.id };
}

function sweepDone(root) {
  const local = localSources(root);
  const last_sweep = today();
  writeJson(P(root).sources, { labs: [], conferences: [], aggregators: [], last_sweep: null, ...local.raw, last_sweep });
  return { last_sweep };
}

// ---------------------------------------------------------------- HTML report
const REPORT_CSS = `:root{--bg:#eff4ff;--card:#fff;--ink:#0d1c2e;--soft:#4a5568;--line:#dce9ff;--well:#f8f9ff;--act:#760009;--link:#006399;--pos:#15803d;--pos-t:#dcfce7;--neg:#b91c1c;--neg-t:#fee2e2;--mixed:#a16207;--mixed-t:#fef3c7;--neu:#475569;--neu-t:#e2e8f0;--ok:#0f766e;--ok-t:#ccfbf1}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;font-variant-numeric:tabular-nums}
main{max-width:960px;margin:0 auto;padding:20px 14px 48px;display:grid;gap:18px}
a{color:var(--link);text-underline-offset:3px;word-break:break-word}
a:focus-visible{outline:2px solid var(--link);outline-offset:2px}
h1{font-size:clamp(1.4rem,4.6vw,1.75rem);line-height:1.2;margin:0 0 4px;letter-spacing:-.02em;text-wrap:balance}
h2{font-size:1.15rem;margin:0 0 4px;letter-spacing:-.01em}
h3{font-size:.98rem;line-height:1.4;margin:0}
p{margin:0}
.card{background:var(--card);border-radius:12px;padding:18px;box-shadow:0 1px 2px rgba(13,28,46,.06)}
.lede{color:var(--soft);font-size:.88rem;margin-bottom:12px}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.8rem;color:var(--soft)}
.ask{background:var(--act);color:#fff}
.ask p{font-size:1rem}
.ask a{color:#fff;font-weight:600}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}
.kpis .card{padding:14px;display:grid;gap:6px;align-content:start}
.lab{font-size:.8rem;font-weight:600;color:var(--soft)}
.kpis strong{font-size:2rem;line-height:1;letter-spacing:-.02em}
.note{font-size:.8rem;color:var(--soft)}
.hot{color:var(--act)}
.stack{display:flex;height:8px;border-radius:99px;overflow:hidden;background:var(--line)}
.stack i{display:block}
.s-pos{background:var(--pos)}.s-neg{background:var(--neg)}.s-mixed{background:var(--mixed)}.s-neu{background:var(--neu)}
.chip{display:inline-block;font-size:.74rem;font-weight:600;border-radius:99px;padding:1px 9px}
.pos{background:var(--pos-t);color:var(--pos)}.neg{background:var(--neg-t);color:var(--neg)}.mixed{background:var(--mixed-t);color:var(--mixed)}.neu{background:var(--neu-t);color:var(--neu)}.ok{background:var(--ok-t);color:var(--ok)}.warn{background:var(--mixed-t);color:var(--mixed)}
.dl{display:grid;gap:8px}
.row,.scale{display:grid;grid-template-columns:minmax(0,4fr) minmax(0,5fr) auto;gap:6px 16px;align-items:center}
.row{background:var(--well);border-radius:8px;padding:12px}
.scale{padding:0 12px}.scale div{display:flex;justify-content:space-between}
.bar{height:10px;border-radius:99px;background:var(--line);overflow:hidden}
.bar i{display:block;height:100%;border-radius:99px;background:var(--link)}
.near .bar i{background:var(--act)}.past .bar i{background:var(--neu)}
.days{font-weight:700;text-align:right;white-space:nowrap}.near .days{color:var(--act)}.past{opacity:.8}
.row details,.row .chip{grid-column:1/-1;justify-self:start}
details{font-size:.84rem;color:var(--soft)}summary{cursor:pointer;color:var(--link);font-weight:600}
blockquote{margin:6px 0 0;padding:8px 10px;background:var(--card);border-radius:6px;font-style:italic}
.topic{margin-top:16px}.topic>.mono{display:block;margin-bottom:6px}
.sig{display:grid;gap:4px;padding:12px 0;border-top:1px solid var(--line)}
.sig .meta{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.src,.check{font-size:.85rem}.check{color:var(--soft)}
.mix{display:grid;grid-template-columns:150px 1fr;gap:16px;align-items:center}
.legend{display:grid;gap:8px;font-size:.9rem}.legend div{display:flex;justify-content:space-between;gap:8px}
.dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px}
.gap{background:var(--well);border-radius:8px;padding:10px 12px;font-size:.85rem;color:var(--soft);margin-top:12px}
.prose p+p,.prose ul{margin-top:8px}.prose ul{padding-left:20px;margin:8px 0 0}
table{width:100%;border-collapse:collapse;font-size:.86rem;margin-top:8px}
th,td{text-align:left;padding:6px 4px;border-top:1px solid var(--line)}
ol{padding-left:22px;margin:8px 0 0;font-size:.86rem}li{margin:4px 0}
@media (max-width:640px){.kpis{grid-template-columns:1fr 1fr}.row{grid-template-columns:1fr auto}.row .bar{grid-column:1/-1;grid-row:2}.scale{display:none}.mix{grid-template-columns:1fr;justify-items:center}.legend{width:100%}}
@media print{body{background:#fff}.card{box-shadow:none;border:1px solid #ccc}.ask{background:#fff;color:#000}.ask a{color:#000}a::after{content:" (" attr(href) ")";font-size:.72rem;color:#333}.card,.row,.sig{break-inside:avoid}}`;

const RING_COLORS = ["#003a5c", "#006399", "#4f9fd6", "#a9cdea", "#7fc4ea"];
const SENTIMENT_UI = {
  positive: { cls: "pos", label: "tích cực" },
  negative: { cls: "neg", label: "tiêu cực" },
  mixed: { cls: "mixed", label: "trái chiều" },
  neutral: { cls: "neu", label: "trung tính" },
};
const esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const safeUrl = (raw) => {
  const s = String(raw ?? "").trim();
  return /^https?:\/\/\S+$/i.test(s) ? s : null;
};
const domainOf = (raw) => {
  try { return new URL(raw).hostname.replace(/^www\./i, ""); } catch { return String(raw ?? ""); }
};
const linkHtml = (raw, label) => {
  const u = safeUrl(raw);
  const text = esc(label || (u ? domainOf(u) : raw));
  return u ? `<a href="${esc(u)}">${text}</a>` : text;
};
const nowVnLabel = () => new Intl.DateTimeFormat("vi-VN", {
  timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false,
}).format(new Date()).replace(",", "");

function renderReport(root, file, flags = {}) {
  if (!file) bad("render-report needs a path to a JSON spec file");
  const out = flags.out;
  if (!out || typeof out !== "string") bad("render-report needs --out <file.html>");
  const specPath = isAbsolute(file) ? file : join(root, file);
  const spec = readJson(specPath, undefined);
  if (!spec || typeof spec !== "object" || Array.isArray(spec)) bad(`cannot read a JSON object from ${file}`);
  if (typeof spec.title !== "string" || !spec.title.trim()) bad("render-report spec needs title");

  const sources = Array.isArray(spec.sources) ? spec.sources.filter((s) => s && (s.url || s.title)) : [];
  const generated = spec.generated || nowVnLabel();
  const org = spec.org ? String(spec.org).trim() : "";
  const heading = org ? `${esc(spec.title)} · ${esc(org)}` : esc(spec.title);
  const metaParts = [spec.period && esc(spec.period), `lập lúc ${esc(generated)}`, sources.length ? `${sources.length} nguồn đã đọc` : null].filter(Boolean);

  const blocks = {
    ask() {
      const a = spec.ask;
      if (!a || !a.text) return "";
      const link = a.url ? ` ${linkHtml(a.url, a.link_text)}` : "";
      return `<section class="card ask" aria-label="Cần bạn"><p><strong>Cần bạn:</strong> ${esc(a.text)}${link}</p></section>`;
    },
    kpis() {
      if (!Array.isArray(spec.kpis) || !spec.kpis.length) return "";
      const cards = spec.kpis.map((k) => {
        let stack = "";
        if (k.sentiment && typeof k.sentiment === "object") {
          const vals = ["positive", "negative", "mixed", "neutral"].map((key) => [key, Number(k.sentiment[key] ?? 0)]);
          const total = vals.reduce((s, [, n]) => s + (n > 0 ? n : 0), 0);
          if (total > 0) {
            const bars = vals.filter(([, n]) => n > 0).map(([key, n]) => {
              const cls = SENTIMENT_UI[key].cls;
              return `<i class="s-${cls}" style="width:${(n / total * 100).toFixed(1)}%"></i>`;
            }).join("");
            stack = `<div class="stack" role="img" aria-label="${esc(k.note ?? "")}">${bars}</div>`;
          }
        }
        const cls = k.hot ? ' class="hot"' : "";
        return `<div class="card"><span class="lab">${esc(k.label)}</span><strong${cls}>${esc(k.value)}</strong>${stack}${k.note ? `<span class="note">${esc(k.note)}</span>` : ""}</div>`;
      }).join("\n");
      return `<section class="kpis" aria-label="Các con số chính">\n${cards}\n</section>`;
    },
    rare() {
      if (!Array.isArray(spec.rare) || !spec.rare.length) return "";
      const items = spec.rare.map((r) => `<article class="sig">${r.date ? `<div class="meta"><span class="mono">${esc(r.date)}</span></div>` : ""}<h3>${esc(r.title)}</h3>${r.summary ? `<p>${esc(r.summary)}</p>` : ""}${r.url ? `<p class="src">${linkHtml(r.url, r.link_text)}</p>` : ""}${r.query ? `<p class="check">Đã tìm trên Exa: “${esc(r.query)}”, không thấy ở nơi khác</p>` : ""}</article>`).join("\n");
      return `<section class="card" aria-label="Điều ít người biết">\n<h2>Điều ít người biết</h2>\n${items}\n</section>`;
    },
    papers() {
      if (!Array.isArray(spec.papers) || !spec.papers.length) return "";
      const items = spec.papers.map((p) => {
        const trust = String(p.trust ?? "").trim();
        const isOk = trust.toLowerCase().startsWith("tin được");
        const chip = trust ? `<span class="chip ${isOk ? "ok" : "warn"}">${esc(trust)}</span>` : "";
        const links = [p.url && linkHtml(p.url, p.link_text), p.repo_url && `${linkHtml(p.repo_url, p.repo_name)}${p.repo_stars != null ? ` · ${esc(p.repo_stars)} sao` : ""}`].filter(Boolean).join(" · ");
        return `<article class="sig"><div class="meta">${chip}${p.date ? `<span class="mono">${esc(p.date)}</span>` : ""}</div><h3>${esc(p.title)}</h3>${p.why ? `<p>${esc(p.why)}</p>` : ""}${links ? `<p class="src">${links}</p>` : ""}</article>`;
      }).join("\n");
      return `<section class="card" aria-label="Paper mới">\n<h2>Paper mới</h2>\n${items}\n</section>`;
    },
    deadlines() {
      if (!Array.isArray(spec.deadlines) || !spec.deadlines.length) return "";
      const rows = spec.deadlines.map((d) => {
        const days = d.days_left != null && Number.isFinite(Number(d.days_left)) ? Math.round(Number(d.days_left)) : null;
        const pct = days === null ? 0 : Math.min(100, Math.max(0, Math.round(days / 120 * 100)));
        const attendOnly = d.can_submit === false || d.stage === "attend_only";
        if (attendOnly) {
          const title = d.url ? `${linkHtml(d.url, d.name)}, chỉ còn tham dự` : `${esc(d.name)}, chỉ còn tham dự`;
          const sub = [d.event_date && `sự kiện ${esc(d.event_date)}`, d.date && `hạn nộp ${esc(d.date)} đã qua`].filter(Boolean).join(" · ");
          return `<div class="row past"><div><h3>${title}</h3>${sub ? `<span class="mono">${sub}</span>` : ""}</div><div class="bar"><i style="width:${pct}%"></i></div><span class="days">${days === null ? "" : `${days} ngày`}</span></div>`;
        }
        const near = days !== null && days <= 30 ? " near" : "";
        const vn = d.deadline_vn || (d.date && d.tz ? deadlineVn(d.date, d.tz) : null);
        const dateLabel = [d.date && esc(d.date), d.tz && esc(d.tz)].filter(Boolean).join(" ");
        const sub = [dateLabel, vn && `${esc(vn)} giờ Việt Nam`, d.extra && esc(d.extra)].filter(Boolean).join(" · ");
        const title = d.url ? linkHtml(d.url, d.name) : esc(d.name);
        const quote = d.quote ? `\n<details><summary>Câu trên trang</summary><blockquote>“${esc(d.quote)}”</blockquote></details>` : "";
        return `<div class="row${near}"><div><h3>${title}</h3>${sub ? `<span class="mono">${sub}</span>` : ""}</div><div class="bar"><i style="width:${pct}%"></i></div><span class="days">${days === null ? "" : `${days} ngày`}</span>${quote}</div>`;
      }).join("\n");
      return `<section class="card" aria-label="Lịch hạn">\n<h2>Lịch hạn, 120 ngày tới</h2>\n<p class="lede">Thanh dài bằng số ngày còn lại tính từ ${esc(spec.today || today())}.</p>\n<div class="scale mono" aria-hidden="true"><span></span><div><span>hôm nay</span><span>+60</span><span>+120</span></div><span>còn</span></div>\n<div class="dl">\n${rows}\n</div>\n</section>`;
    },
    drafts() {
      if (!Array.isArray(spec.drafts) || !spec.drafts.length) return "";
      const rows = spec.drafts.map((d) => `<tr><td>${esc(d.name)}</td><td>${esc(d.label || "dự kiến (chưa xác minh)")}</td><td>${linkHtml(d.source_url, d.source_label)}</td></tr>`).join("\n");
      return `<section class="card" aria-label="Dự kiến">\n<h2>Dự kiến</h2>\n<p class="lede">Dự kiến (chưa xác minh), không phải ngày chắc chắn.</p>\n<table><thead><tr><th>Việc</th><th>Hạn dự kiến</th><th>Nguồn tìm thấy</th></tr></thead><tbody>\n${rows}\n</tbody></table>\n</section>`;
    },
    news() {
      if (!Array.isArray(spec.news) || !spec.news.length) return "";
      const groups = spec.news.filter((g) => Array.isArray(g.items) && g.items.length).map((g) => {
        const items = g.items.map((it) => {
          const ui = SENTIMENT_UI[String(it.sentiment ?? "").toLowerCase()];
          const chip = ui ? `<span class="chip ${ui.cls}">${ui.label}</span>` : (it.sentiment ? `<span class="chip neu">${esc(it.sentiment)}</span>` : "");
          const quote = it.quote ? `\n<details><summary>Câu gốc</summary><blockquote>“${esc(it.quote)}”</blockquote></details>` : "";
          return `<article class="sig"><div class="meta">${chip}${it.date ? `<span class="mono">${esc(it.date)}</span>` : ""}</div><h3>${esc(it.title)}</h3>${it.summary ? `<p>${esc(it.summary)}</p>` : ""}${it.url ? `<p class="src">${linkHtml(it.url, it.link_text)}</p>` : ""}${quote}</article>`;
        }).join("\n");
        return `<div class="topic"><span class="mono">${esc(g.topic)} · ${g.items.length} tin</span>\n${items}\n</div>`;
      }).join("\n");
      if (!groups) return "";
      return `<section class="card" aria-label="Có gì mới">\n<h2>Có gì mới</h2>\n${groups}\n</section>`;
    },
    mix() {
      const m = spec.mix;
      const areas = Array.isArray(m?.areas) ? m.areas.filter((a) => Number(a?.count) > 0).slice(0, 5) : [];
      if (!areas.length) return "";
      const total = areas.reduce((s, a) => s + Number(a.count), 0);
      const circ = 377;
      let offset = 0;
      const circles = areas.map((a, i) => {
        const seg = (Number(a.count) / total * circ).toFixed(1);
        const attr = offset > 0 ? ` stroke-dashoffset="-${offset.toFixed(1)}"` : "";
        offset += Number(seg);
        return `<circle cx="90" cy="90" r="60" fill="none" stroke="${RING_COLORS[i]}" stroke-width="22" stroke-dasharray="${seg} ${circ}"${attr} transform="rotate(-90 90 90)"/>`;
      }).join("\n");
      const legend = areas.map((a, i) => `<div><span><i class="dot" style="background:${RING_COLORS[i]}"></i>${esc(a.label)}</span><span>${esc(a.count)}</span></div>`).join("\n");
      const summary = areas.map((a) => `${a.label}: ${a.count}`).join(", ");
      const gap = m.coverage_gap ? ` ${esc(m.coverage_gap)}` : "";
      return `<section class="card" aria-label="Theo mảng">\n<h2>Theo mảng</h2>\n<div class="mix">\n<svg viewBox="0 0 180 180" width="150" height="150" role="img" aria-label="${esc(summary)}">\n<circle cx="90" cy="90" r="60" fill="none" stroke="#dce9ff" stroke-width="22"/>\n${circles}\n<text x="90" y="88" text-anchor="middle" font-size="28" font-weight="700" fill="#0d1c2e">${total}</text>\n<text x="90" y="108" text-anchor="middle" font-size="12" fill="#4a5568">insight</text>\n</svg>\n<div class="legend">\n${legend}\n</div>\n</div>\n<p class="gap">Mẫu những gì đọc được, không phải toàn bộ cộng đồng.${gap}</p>\n</section>`;
    },
    sections() {
      if (!Array.isArray(spec.sections) || !spec.sections.length) return "";
      return spec.sections.filter((s) => s && s.heading).map((s) => {
        const ps = (s.paragraphs ?? []).map((p) => `<p>${esc(p)}</p>`).join("\n");
        const ul = Array.isArray(s.bullets) && s.bullets.length ? `<ul>${s.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>` : "";
        let tbl = "";
        if (s.table && Array.isArray(s.table.headers) && Array.isArray(s.table.rows)) {
          const th = s.table.headers.map((h) => `<th>${esc(h)}</th>`).join("");
          const tr = s.table.rows.map((r) => `<tr>${(Array.isArray(r) ? r : []).map((c) => `<td>${typeof c === "object" && c?.url ? linkHtml(c.url, c.text) : esc(c)}</td>`).join("")}</tr>`).join("\n");
          tbl = `<table><thead><tr>${th}</tr></thead><tbody>\n${tr}\n</tbody></table>`;
        }
        return `<section class="card prose"><h2>${esc(s.heading)}</h2>${ps}${ul}${tbl}</section>`;
      }).join("\n\n");
    },
    cards() {
      const list = Array.isArray(spec.cards) ? spec.cards.filter((c) => c && typeof c.headline === "string" && c.headline.trim()) : [];
      if (!list.length) return "";
      const slots = list.map((c, i) => {
        const { accent, accentSoft, article } = buildCardArticle(root, { page: c.page || `P. ${String(i + 1).padStart(2, "0")} / ${String(list.length).padStart(2, "0")}`, ...c }, { localOnly: true });
        return `<div class="nc-slot"><div class="nc-slot-head"><span>P. ${String(i + 1).padStart(2, "0")} / ${String(list.length).padStart(2, "0")}</span><span>${esc(c.kicker || "")}</span></div><div class="nc-frame"><div class="nc-stage" style="--accent:${accent};--accent-soft:${accentSoft};--glow:${accent}29">${article}</div></div></div>`;
      }).join("\n");
      return `<section class="card" aria-label="Bộ ảnh tin tức 9:16">\n<h2>Bộ ảnh tin tức 9:16 (${list.length} slide)</h2>\n<p class="lede">Kéo ngang để xem nhanh. Thuần HTML/CSS, không dùng JavaScript.</p>\n<div class="nc-strip">\n${slots}\n</div>\n</section>`;
    },
    sources() {
      if (!sources.length) return "";
      const lis = sources.map((s) => `<li>${s.url ? linkHtml(s.url, s.title || s.url) : esc(s.title)}${s.date ? ` · ${esc(s.date)}` : ""}</li>`).join("\n");
      return `<footer class="card">\n<h2>Nguồn</h2>\n<ol>\n${lis}\n</ol>\n</footer>`;
    },
  };

  const defaultOrder = ["ask", "kpis", "cards", "rare", "papers", "deadlines", "drafts", "news", "mix", "sections", "sources"];
  const order = Array.isArray(spec.order) && spec.order.length ? spec.order : defaultOrder;
  const seen = new Set();
  const rendered = [];
  const included = [];
  for (const key of order) {
    if (seen.has(key) || !blocks[key]) continue;
    seen.add(key);
    const html = blocks[key]();
    if (html) { rendered.push(html); included.push(key); }
  }

  const embeddedCardCss = included.includes("cards") ? `\n${EMBED_CARD_CSS}` : "";
  const doc = `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${heading}</title>
<style>
${REPORT_CSS}${embeddedCardCss}
</style>
</head>
<body>
<main>

<header class="card">
<h1>${heading}</h1>
<p class="mono">${metaParts.join(" · ")}</p>
</header>

${rendered.join("\n\n")}

</main>
</body>
</html>
`;

  if (/<script|@import|src="http/i.test(doc)) bad("render-report produced disallowed script or external asset");
  const outPath = isAbsolute(out) ? out : join(root, out);
  ensure(outPath);
  writeFileSync(outPath, doc);
  return { out, bytes: Buffer.byteLength(doc), sections: included };
}

// ---------------------------------------------------------------- Editorial news card (9:16 Swiss Tech Dossier)
const CARD_CSS = `*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#050507;color:#fff;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased}
body{min-height:100vh;display:grid;place-items:center}
.card{position:relative;width:1080px;height:1920px;padding:56px;background:radial-gradient(640px 420px at 100% 0%,var(--glow),transparent 60%),#06070a;display:flex;flex-direction:column;overflow:hidden}
.frame{flex:1;border:2px solid rgba(255,255,255,.35);display:flex;flex-direction:column;background:rgba(6,7,10,.88)}
.topbar{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;border-bottom:2px solid rgba(255,255,255,.35);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:20px;letter-spacing:.1em;padding:22px 28px;color:#d6dae2}
.topbar .mid{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans",Roboto,Arial,sans-serif;font-weight:900;font-size:28px;letter-spacing:.18em;color:#fff;display:flex;align-items:center;gap:10px}
.topbar .mid img{height:30px;width:auto;display:block}
.topbar .mid .dot{display:inline-block;width:10px;height:10px;border-radius:50%;background:var(--accent)}
.topbar .right{text-align:right;color:var(--accent-soft);font-weight:700}
.title-cell{padding:44px 36px 40px;border-bottom:2px solid rgba(255,255,255,.35)}
.tag-line{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:20px;font-weight:800;color:var(--accent);letter-spacing:.14em;margin-bottom:20px;display:flex;align-items:center;gap:14px;text-transform:uppercase;flex-wrap:wrap}
.tag-line i{display:inline-block;width:36px;height:4px;background:var(--accent);flex:none}
h1{font-size:70px;font-weight:900;line-height:1.06;letter-spacing:-.025em;text-transform:uppercase;color:#fff;word-break:break-word}
h1.long{font-size:58px}
.media-cell{padding:28px 36px;border-bottom:2px solid rgba(255,255,255,.35)}
.media-box{position:relative;width:100%;aspect-ratio:16/9;border:2px solid rgba(255,255,255,.7);background:#0c0d12;overflow:hidden}
.media-box img{width:100%;height:100%;object-fit:cover;display:block}
.media-fallback{width:100%;height:100%;background:radial-gradient(500px 320px at 72% 30%,var(--glow),transparent 65%),linear-gradient(135deg,#13151d,#08080b);display:flex;align-items:center;justify-content:center;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:26px;font-weight:700;letter-spacing:.2em;color:var(--accent-soft);text-transform:uppercase}
.media-cap{display:flex;justify-content:space-between;gap:16px;margin-top:12px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:18px;color:#a7acb8}
.mid-grid{flex:1;display:grid;grid-template-columns:1fr 1.25fr;border-bottom:2px solid rgba(255,255,255,.35)}
.mid-grid.single{grid-template-columns:1fr}
.left-col{border-right:2px solid rgba(255,255,255,.35);padding:34px 30px;display:flex;flex-direction:column;gap:24px;background:rgba(255,255,255,.02)}
.sec-lbl{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:18px;font-weight:800;color:var(--accent);letter-spacing:.14em;text-transform:uppercase}
.kv{border-top:1px solid rgba(255,255,255,.18);padding-top:16px}
.kv .k{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:17px;color:#a7acb8;letter-spacing:.1em;text-transform:uppercase;margin-bottom:6px}
.kv .v{font-size:30px;font-weight:900;line-height:1.15;color:#fff}
.bar{height:5px;background:rgba(255,255,255,.12);margin-top:10px}
.bar i{display:block;height:100%;background:var(--accent)}
.right-col{padding:34px 36px;display:flex;flex-direction:column;gap:28px}
.quote{font-size:34px;font-weight:800;line-height:1.25;color:#fff}
.quote span{color:var(--accent)}
.body{font-size:26px;line-height:1.5;color:#dce0e8}
.body p+p{margin-top:14px}
.next-strip{background:var(--accent);color:#06070a;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:21px;font-weight:900;letter-spacing:.08em;padding:18px 32px;display:flex;justify-content:space-between;gap:16px;text-transform:uppercase}
.bot{padding:22px 32px;display:flex;justify-content:space-between;gap:16px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:19px;color:#a7acb8;letter-spacing:.06em;text-transform:uppercase}
@media print{body{background:#06070a}.card{width:1080px;height:1920px}}`;

const EMBED_CARD_CSS = `.nc-strip{display:flex;gap:14px;overflow-x:auto;padding:8px 2px 14px;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch}
.nc-strip::-webkit-scrollbar{height:8px}.nc-strip::-webkit-scrollbar-thumb{background:#c5d4e8;border-radius:99px}
.nc-slot{flex:none;width:270px;scroll-snap-align:start;display:grid;gap:6px}
.nc-slot-head{display:flex;justify-content:space-between;align-items:center;font-size:.76rem;font-family:ui-monospace,Consolas,monospace;color:var(--soft)}
.nc-frame{width:270px;height:480px;position:relative;overflow:hidden;border-radius:10px;border:1px solid #cbd5e1;background:#06070a;box-shadow:0 4px 12px rgba(13,28,46,.14)}
.nc-stage{position:absolute;top:0;left:0;width:1080px;height:1920px;transform:scale(0.25);transform-origin:0 0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans",Roboto,Arial,sans-serif;color:#fff}
.nc-stage .nc-card{border-radius:0;box-shadow:none}
` + CARD_CSS
  .replace(/@media print\{(?:[^{}]*\{[^}]*\})*[^{}]*\}/, "")
  .replace(/\*\{box-sizing:border-box;margin:0;padding:0\}/, ".nc-stage *{box-sizing:border-box;margin:0;padding:0}")
  .replace(/html,body\{[^}]+\}/, "")
  .replace(/body\{[^}]+\}/, "")
  .replace(/\.card\{/g, ".nc-stage .nc-card{")
  .replace(/(^|\})([^{}@]+)\{/gm, (m, brace, sel) => {
    const s = sel.trim();
    if (!s || s.startsWith(".nc-stage")) return m;
    return `${brace}\n${s.split(",").map((p) => `.nc-stage ${p.trim()}`).join(",")}{`;
  }) + `\n@media print{.nc-strip{display:grid;grid-template-columns:repeat(3,1fr);overflow:visible;gap:8px}.nc-slot{width:216px}.nc-frame{width:216px;height:384px}.nc-stage{transform:scale(0.2)}}`;

const MIME_BY_EXT = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".svg": "image/svg+xml" };
function resolveImageSrc(root, raw, { localOnly = false } = {}) {
  if (!raw || typeof raw !== "string") return null;
  const s = raw.trim();
  if (/^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,/i.test(s)) return s;
  if (!localOnly && /^https?:\/\/\S+$/i.test(s)) return s;
  if (/^https?:\/\//i.test(s)) return null;
  const full = isAbsolute(s) ? s : join(root, s);
  if (!existsSync(full)) return null;
  const mime = MIME_BY_EXT[extname(full).toLowerCase()];
  if (!mime) return null;
  return `data:${mime};base64,${readFileSync(full).toString("base64")}`;
}

function findChrome() {
  const candidates = ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "google-chrome", "chromium", "chromium-browser"];
  for (const bin of candidates) {
    if (isAbsolute(bin) && existsSync(bin)) return bin;
    const res = spawnSync("which", [bin], { encoding: "utf8" });
    if (res.status === 0 && res.stdout.trim()) return res.stdout.trim();
  }
  return null;
}

function safeHex(raw, fallback) {
  return /^#[0-9a-f]{6}$/i.test(String(raw ?? "").trim()) ? String(raw).trim() : fallback;
}

function buildCardArticle(root, spec, opts = {}) {
  const accent = safeHex(spec.accent, "#F37021");
  const accentSoft = safeHex(spec.accent_soft, "#FF9A4D");
  const brand = String(spec.brand || "QACI").trim();
  const orgLabel = String(spec.org_label ?? "FPT CORPORATION").trim();
  const orgShort = orgLabel ? orgLabel.split(/\s+/)[0] : "";
  const kicker = String(spec.kicker || "[01 // BRIEFING]").trim();
  const headlineCls = spec.headline.trim().length > 36 ? ' class="long"' : "";

  const logoSrc = resolveImageSrc(root, spec.logo, opts);
  const midHtml = logoSrc
    ? `<img src="${esc(logoSrc)}" alt="${esc(brand)}">`
    : `${esc(brand)}${orgShort ? `<span class="dot"></span>${esc(orgShort)}` : '<span class="dot"></span>'}`;

  const dateText = spec.date || new Intl.DateTimeFormat("vi-VN", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date()).replace(/\//g, ".");
  const tags = Array.isArray(spec.tags) ? spec.tags.filter((t) => typeof t === "string" && t.trim()).slice(0, 5) : [];
  const tagLineHtml = tags.length ? `<div class="tag-line"><i></i>${tags.map((t) => esc(t.trim())).join(" • ")}</div>` : "";

  const imgSrc = resolveImageSrc(root, spec.image, opts);
  const mediaHtml = imgSrc
    ? `<img src="${esc(imgSrc)}" alt="${esc(spec.caption || spec.headline)}">`
    : `<div class="media-fallback">${esc(spec.image_placeholder || `${brand} · ${orgShort || "RESEARCH"}`)}</div>`;
  const figLabel = String(spec.fig_label || "FIG.01").trim();
  const capLeft = spec.caption ? `${esc(figLabel)} — ${esc(spec.caption)}` : esc(figLabel);
  const capRight = spec.image_credit ? `ẢNH: ${esc(spec.image_credit)}` : "";

  const defaultBars = [68, 100, 82, 56, 90];
  const rows = Array.isArray(spec.data) ? spec.data.filter((r) => r && r.label && r.value != null).slice(0, 5) : [];
  const leftColHtml = rows.length
    ? `<div class="left-col"><div class="sec-lbl">${esc(spec.data_title || "[02 // DỮ LIỆU]")}</div>${rows.map((r, i) => {
        const pct = r.bar_pct != null && Number.isFinite(Number(r.bar_pct)) ? Math.min(100, Math.max(8, Math.round(Number(r.bar_pct)))) : defaultBars[i % defaultBars.length];
        return `<div class="kv"><div class="k">${esc(r.label)}</div><div class="v">${esc(r.value)}</div><div class="bar"><i style="width:${pct}%"></i></div></div>`;
      }).join("")}</div>`
    : "";

  const quoteHtml = spec.quote ? `<div class="quote"><span>“</span>${esc(spec.quote)}<span>”</span></div>` : "";
  const bodyParas = Array.isArray(spec.body) ? spec.body.filter(Boolean) : String(spec.body ?? "").trim().split(/\n+/).filter(Boolean);
  const bodyHtml = bodyParas.length ? `<div class="body">${bodyParas.map((p) => `<p>${esc(p)}</p>`).join("")}</div>` : "";
  const summaryLabel = rows.length ? (spec.summary_title || "[03 // TÓM TẮT]") : (spec.summary_title || "[02 // TÓM TẮT]");
  const gridCls = rows.length ? "mid-grid" : "mid-grid single";

  const nextStripHtml = spec.next || spec.page
    ? `<div class="next-strip"><span>${spec.next ? `TIẾP THEO → ${esc(spec.next)}` : ""}</span><span>${spec.page ? esc(spec.page) : ""}</span></div>`
    : "";
  const footerLeft = spec.footer_left || (orgLabel ? `${orgLabel} · RESEARCH` : brand);
  const footerRight = spec.source ? `NGUỒN: ${spec.source}` : "";
  const cls = opts.standalone ? "card" : "nc-card";

  const article = `<article class="${cls}">
  <div class="frame">
    <header class="topbar"><span>${esc(kicker)}</span><span class="mid">${midHtml}</span><span class="right">${esc(dateText)}</span></header>
    <section class="title-cell">${tagLineHtml}<h1${headlineCls}>${esc(spec.headline)}</h1></section>
    <section class="media-cell">
      <div class="media-box">${mediaHtml}</div>
      <div class="media-cap"><span>${capLeft}</span><span>${capRight}</span></div>
    </section>
    <section class="${gridCls}">
      ${leftColHtml}
      <div class="right-col">
        <div class="sec-lbl">${esc(summaryLabel)}</div>
        ${quoteHtml}
        ${bodyHtml}
      </div>
    </section>
    ${nextStripHtml}
    <footer class="bot"><span>${esc(footerLeft)}</span><span>${esc(footerRight)}</span></footer>
  </div>
</article>`;
  return { accent, accentSoft, article };
}

function renderCard(root, file, flags = {}) {
  if (!file) bad("render-card needs a path to a JSON spec file");
  const out = flags.out;
  if (!out || typeof out !== "string") bad("render-card needs --out <file.png|file.html>");
  const specPath = isAbsolute(file) ? file : join(root, file);
  const spec = readJson(specPath, undefined);
  if (!spec || typeof spec !== "object" || Array.isArray(spec)) bad(`cannot read a JSON object from ${file}`);
  if (typeof spec.headline !== "string" || !spec.headline.trim()) bad("render-card spec needs headline");

  const { accent, accentSoft, article } = buildCardArticle(root, spec, { standalone: true });
  const doc = `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=1080">
<title>${esc(spec.headline)}</title>
<style>
:root{--accent:${accent};--accent-soft:${accentSoft};--glow:${accent}29}
${CARD_CSS}
</style>
</head>
<body>
${article}
</body>
</html>
`;

  if (/<script|@import/i.test(doc)) bad("render-card produced disallowed script or import");
  const wantPng = extname(out).toLowerCase() === ".png" || flags.format === "png";
  const htmlRel = wantPng ? out.replace(/\.png$/i, ".html") : out;
  const htmlPath = isAbsolute(htmlRel) ? htmlRel : join(root, htmlRel);
  ensure(htmlPath);
  writeFileSync(htmlPath, doc);

  if (wantPng && flags.format !== "html") {
    const chrome = findChrome();
    if (chrome) {
      const pngPath = isAbsolute(out) ? out : join(root, out);
      ensure(pngPath);
      const shot = spawnSync(chrome, ["--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars", "--window-size=1080,1920", `--screenshot=${pngPath}`, `file://${htmlPath}`], { encoding: "utf8", timeout: 45000 });
      if (shot.status === 0 && existsSync(pngPath) && statSync(pngPath).size > 0) {
        return { out, html: htmlRel, format: "png", bytes: statSync(pngPath).size, browser: chrome };
      }
    }
    return { out: htmlRel, html: htmlRel, format: "html", bytes: Buffer.byteLength(doc), note: "no headless Chromium found; attach the HTML file" };
  }
  return { out: htmlRel, html: htmlRel, format: "html", bytes: Buffer.byteLength(doc) };
}

// ---------------------------------------------------------------- idempotency state
function readState(root) {
  const raw = readJson(P(root).state, {});
  return {
    flags: raw?.flags && typeof raw.flags === "object" ? raw.flags : {},
    daily: raw?.daily && typeof raw.daily === "object" ? raw.daily : {},
    reminded: raw?.reminded && typeof raw.reminded === "object" ? raw.reminded : {},
    last_search: iso(raw?.last_search),
  };
}

function getState(root) {
  const s = readState(root);
  const d = today();
  return { as_of: d, today: s.daily[d] ?? {}, flags: s.flags, reminded: s.reminded, last_search: s.last_search };
}

function markState(root, key, flags = {}) {
  const s = readState(root);
  const d = today();
  if (flags["last-search"]) {
    const val = flags["last-search"] === true ? d : iso(flags["last-search"]);
    if (!val) bad("--last-search needs YYYY-MM-DD");
    s.last_search = val;
    writeJson(P(root).state, s);
    return { last_search: s.last_search };
  }
  if (!key || !/^[a-z0-9][a-z0-9_-]*$/i.test(key)) bad("mark needs a key (e.g. brief_sent, asked_go)");
  const value = flags.value !== undefined ? flags.value : nowIso();
  if (flags.daily) {
    s.daily[d] = { ...(s.daily[d] ?? {}), [key]: value };
    for (const dayKey of Object.keys(s.daily)) {
      if (iso(dayKey) && dayNum(dayKey) < dayNum(d) - 14) delete s.daily[dayKey];
    }
  } else {
    s.flags[key] = value;
  }
  writeJson(P(root).state, s);
  return { key, daily: Boolean(flags.daily), date: d, value };
}

function markReminded(root, id, days) {
  if (!id) bad("mark-reminded needs <opportunity_id> <days>");
  const threshold = wholeNumber(days, undefined, "days");
  if (threshold === undefined) bad("mark-reminded needs <opportunity_id> <days>");
  const s = readState(root);
  const prev = Array.isArray(s.reminded[id]) ? s.reminded[id] : [];
  const next = [...new Set([...prev, threshold])].sort((a, b) => b - a);
  s.reminded[id] = next;
  writeJson(P(root).state, s);
  return { opportunity_id: id, reminded: next };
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
    case "add-insights": return addInsights(root, pos[0]);
    case "upsert-opportunity": return upsertOpportunity(root, pos[0]);
    case "upsert-opportunities": return upsertOpportunities(root, pos[0]);
    case "state": return getState(root);
    case "mark": return markState(root, pos[0], flags);
    case "mark-reminded": return markReminded(root, pos[0], pos[1]);
    case "sources": return sourcesMap(root, flags);
    case "source-add": return addSource(root, pos[0]);
    case "sweep-done": return sweepDone(root);
    case "due": return due(root, flags);
    case "calendar": return calendar(root, flags);
    case "refresh-due": return refreshDue(root);
    case "archive": return archive(root);
    case "themes": return themes(root, flags);
    case "decide": return decide(root, pos[0], pos[1], flags.reason ?? "");
    case "shift-summary": return shiftSummary(root, flags);
    case "suppressed": return suppressed(root, pos[0]);
    case "new-since": return newSince(root, pos[0]);
    case "last-report": return lastReport(root, pos);
    case "inbox-pending": return inboxPending(root);
    case "inbox-done": return inboxDone(root, pos);
    case "papers-fetch": return papersFetch(root, flags);
    case "papers-rank": return papersRank(root, pos[0], flags);
    case "papers-vet": return papersVet(root, pos[0], flags);
    case "render-report": return renderReport(root, pos[0], flags);
    case "render-card": return renderCard(root, pos[0], flags);
    case "selftest": return selftest();
    default: bad(`unknown command "${command ?? ""}"; try selftest`);
  }
}

// ---------------------------------------------------------------- selftest
async function selftest() {
  const dir = mkdtempSync(join(tmpdir(), "cr-selftest-"));
  const write = (path, value) => { mkdirSync(dirname(join(dir, path)), { recursive: true }); writeFileSync(join(dir, path), typeof value === "string" ? value : JSON.stringify(value)); };
  const day = (offset) => new Date(Date.now() + offset * DAY).toISOString().slice(0, 10);

  try {
    assert.equal(execute("version", [], dir).version, "cr v11", "version");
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
    assert.deepEqual([dueNow.open[0].stage, dueNow.open[0].can_submit, dueNow.open_to_submit], ["submit", true, 1], "an open deadline is counted for submission");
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

    write("fixtures/opp-attend.json", opportunity({ name: "Attend-only Award", deadline_type: "attendance", registration_deadline: day(3), event_date: day(40), official_source: "https://example.org/attend" }));
    upsertOpportunity(dir, join(dir, "fixtures/opp-attend.json"));
    write("fixtures/opp-attend-past.json", opportunity({ name: "Attend-only Award past", deadline_type: "attendance", registration_deadline: day(-2), event_date: day(20), official_source: "https://example.org/attend-past" }));
    upsertOpportunity(dir, join(dir, "fixtures/opp-attend-past.json"));
    const attendDue = due(dir, { days: 90 });
    const attend = attendDue.open.find((row) => row.name === "Attend-only Award");
    assert.deepEqual([attend.stage, attend.can_submit, attend.due, attend.days_left], ["attend_only", false, day(3), 3], "attendance registration is attend-only and counts to its date");
    const attendPast = attendDue.open.find((row) => row.name === "Attend-only Award past");
    assert.deepEqual([attendPast.stage, attendPast.can_submit, attendPast.due, attendPast.days_left], ["attend_only", false, day(20), 20], "after an attendance date passes, days count to the event");
    assert.ok(!attendDue.remind.some((row) => row.name.startsWith("Attend-only Award")), "attendance registration never sends a deadline reminder");
    assert.ok(!attendDue.open.some((row) => row.name.startsWith("Attend-only Award") && row.can_submit), "attendance registration never counts as open to submit");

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

    write("fixtures/opp-old-expired.json", opportunity({ name: "Archived Award 2025", event_date: day(-40), registration_deadline: day(-40), official_source: "https://example.org/archived", status: "expired" }));
    upsertOpportunity(dir, join(dir, "fixtures/opp-old-expired.json"));
    const oldInsight = { ...insight({ title: "Old archived story", themes: ["archive"], evidence: [evidence("archive", "https://example.org/archive-story", day(-100))] }), insight_id: "INS-910", first_seen: day(-100) };
    appendFileSync(P(dir).insights, `${JSON.stringify(oldInsight)}\n`);
    write(`digest/${day(-120).replaceAll("-", "")}-daily.md`, "# Old\n");
    write(`digest/${day(-120).replaceAll("-", "")}-daily.html`, "<!doctype html>\n");
    const archived = archive(dir);
    assert.ok(archived.opportunities >= 1, "an expired opportunity older than 30 days is archived");
    assert.ok(archived.insights >= 1, "an insight older than 90 days is archived");
    assert.ok(archived.digests >= 2, "an old digest is archived as .md and .html");
    assert.ok(!readLines(P(dir).insights).some((item) => item.insight_id === "INS-910"), "an archived insight leaves the working file");
    assert.ok(existsSync(join(dir, "listening/archive")), "the archive folder is created");
    const secondArchive = archive(dir);
    assert.deepEqual([secondArchive.opportunities, secondArchive.insights, secondArchive.digests], [0, 0, 0], "a second archive run moves nothing");

    const refreshedOpp = (id, over = {}) => ({ opportunity_id: id, type: "conference", name: `Conf ${id}`, deadline_type: "event", event_date: day(60), registration_deadline: null, status: "open", verified: false, changes: [], first_seen: day(-30), official_source: `https://example.org/${id}`, ...over });
    write("listening/opportunities.json", { opportunities: [
      refreshedOpp("OPP-901", { last_verified_at: new Date(Date.now() - 8 * DAY).toISOString(), source_channels: ["https://example.org/weekly/news"] }),
      refreshedOpp("OPP-902", { event_date: day(10), last_verified_at: new Date(Date.now() - DAY).toISOString() }),
      refreshedOpp("OPP-903"),
      refreshedOpp("OPP-904", { event_date: day(10), last_verified_at: nowIso() }),
    ] });
    const refresh = refreshDue(dir);
    assert.deepEqual(refresh.items.map((item) => [item.opportunity_id, item.reason]).sort(), [["OPP-901", "weekly"], ["OPP-902", "near_deadline"], ["OPP-903", "never"]], "refresh-due: weekly, near deadline, never checked");
    assert.deepEqual(refresh.items.find((item) => item.opportunity_id === "OPP-901").source_channels, ["https://example.org/weekly/news"]);
    assert.deepEqual(refresh.items.find((item) => item.opportunity_id === "OPP-903").source_channels, [], "no channels is an empty list");

    write("fixtures/opp-web.json", opportunity({ name: "Web links only", official_source: "https://example.org/web", source_channels: ["example.org/news"] }));
    assert.throws(() => upsertOpportunity(dir, join(dir, "fixtures/opp-web.json")), /source_channels/, "a source channel must be a web link");
    write("fixtures/insight-little.json", insight({ title: "Little known call", evidence: [evidence("little", "https://example.org/lab/news", day(0))], little_known: true }));
    assert.throws(() => addInsight(dir, join(dir, "fixtures/insight-little.json")), /little_known_check/, "little known needs the search that found nothing else");
    write("fixtures/insight-little-checked.json", insight({ title: "Little known call", evidence: [evidence("little", "https://example.org/lab/news", day(0))], little_known: true, little_known_check: { query: "lab workshop call", searched_at: today() } }));
    assert.ok(addInsight(dir, join(dir, "fixtures/insight-little-checked.json")).insight_id, "the search that did not find it elsewhere is stored with the item");
    const little = readLines(P(dir).insights).find((item) => item.title === "Little known call");
    assert.equal(little.little_known_check.query, "lab workshop call");
    assert.ok(Number(little.insight_id.split("-")[1]) > 910, "an archived id is never handed out again");

    write("papers/arxiv-1.xml", `<feed><entry><id>http://arxiv.org/abs/2612.10001v2</id><published>${day(-1)}T09:00:00Z</published><title>Quantum Machine Learning for Labs</title><summary>Quantum machine learning on small data.</summary><author><name>A. Author</name></author></entry><entry><id>http://arxiv.org/abs/2612.10002v1</id><published>${day(-1)}T09:00:00Z</published><title>Bird Migration Notes</title><summary>Birds.</summary></entry><entry><id>http://arxiv.org/abs/2606.10003v1</id><published>${day(-30)}T09:00:00Z</published><title>Quantum Machine Learning Oldest</title><summary>Quantum machine learning long ago.</summary></entry><entry><id>http://arxiv.org/abs/2612.10004v1</id><published>${day(-1)}T09:00:00Z</published><title>Quantum Machine Learning with Code</title><summary>Quantum machine learning with code.</summary><arxiv:comment>Code: https://github.com/Org/Repo.</arxiv:comment></entry></feed>`);
    write("papers/hf-2612.json", [{ paper: { id: "2612.10001", title: "Quantum Machine Learning for Labs", summary: "Quantum machine learning on small data.", upvotes: 7, githubRepo: "https://github.com/HKUDS/qlab", githubStars: 12, authors: [{ name: "A. Author" }], publishedAt: `${day(-1)}T09:00:00Z` } }]);
    write("papers/github-1.json", { items: [{ full_name: "HKUDS/qlab", html_url: "https://github.com/HKUDS/qlab", owner: { login: "HKUDS" }, description: "Code for arXiv 2612.10001", stargazers_count: 12, created_at: `${day(-2)}T00:00:00Z` }] });
    const radar = papersRank(dir, "papers", { topics: "quantum machine learning", labs: "HKUDS" });
    assert.equal(radar.items.length, 2, "an off-topic or old paper is dropped");
    assert.equal(radar.items[0].arxiv_id, "2612.10001", "the version suffix is dropped");
    assert.deepEqual(radar.items[0].topic_hits, ["quantum machine learning"], "topic_hits lists the matched phrases");
    assert.equal(radar.items[0].url, "https://arxiv.org/abs/2612.10001");
    assert.deepEqual([...radar.items[0].sources].sort(), ["arxiv", "github", "hf"]);
    assert.equal(radar.items[0].lab, "HKUDS");
    assert.equal(radar.items[0].github_stars, 12);
    assert.equal(radar.items.find((item) => item.arxiv_id === "2612.10004")?.github_repo, "https://github.com/Org/Repo", "a paper takes the GitHub link from its arXiv comment");
    assert.ok(existsSync(join(dir, "papers/rank.json")), "papers-rank saves rank.json");
    assert.throws(() => papersRank(dir, "papers-missing", { topics: "quantum" }), /not found/);
    assert.deepEqual(paperTopics("papers-rank", { areas: "quantum" }), DEFAULT_SOURCES.areas.find((area) => area.key === "quantum").keywords, "areas contribute their keywords as topics");
    assert.throws(() => paperTopics("papers-fetch", { areas: "biology" }), /unknown area/, "an unknown area is refused");
    assert.throws(() => paperTopics("papers-fetch", {}), /--topics.*--areas/, "topics or areas are required");

    mkdirSync(join(dir, "vet"), { recursive: true });
    write("vet/rank.json", { as_of: today(), total: 2, skipped_seen: 0, items: [
      { kind: "paper", arxiv_id: "2612.10009", title: "Accepted paper", url: "https://arxiv.org/abs/2612.10009", published: day(-1), authors: [], github_repo: null, github_stars: null, hf_upvotes: null, topic_hits: ["quantum machine learning"], lab: null, sources: ["arxiv"], arxiv_comment: "Accepted to AAAI 2027", journal_ref: "" },
      { kind: "paper", arxiv_id: "2612.10010", title: "Popular lab paper", url: "https://arxiv.org/abs/2612.10010", published: day(-1), authors: [], github_repo: null, github_stars: null, hf_upvotes: 20, topic_hits: ["quantum machine learning"], lab: "HKUDS", sources: ["arxiv", "hf"], arxiv_comment: "", journal_ref: "" },
    ] });
    const vetted = await papersVet(dir, "vet", {});
    assert.equal(vetted.items[0].trust, "tin được", "acceptance at a venue is enough on its own");
    assert.match(vetted.items[0].trust_reasons.join(" "), /AAAI 2027/);
    assert.equal(vetted.items[0].report, true);
    const popularLab = vetted.items.find((row) => row.arxiv_id === "2612.10010");
    assert.equal(popularLab.trust, "tin được", "20 Hugging Face votes plus a followed lab reach the threshold");
    assert.match(popularLab.trust_reasons.join(" "), /Hugging Face có 20 lượt thích/);
    assert.match(popularLab.trust_reasons.join(" "), /HKUDS/);
    assert.equal(popularLab.report, true);
    assert.deepEqual(vetted.errors, []);
    await assert.rejects(papersVet(dir, "vet-missing", {}), /not found/);

    const map = sourcesMap(dir, { year: "2027" });
    assert.equal(map.conferences.find((item) => item.id === "icml").pages[0].url, "https://icml.cc/Conferences/2027/Dates", "sources resolves a conference dates page for the year");
    assert.equal(deadlineVn("2027-01-14", "AoE"), "2027-01-15 18:59", "an AoE deadline converts to Vietnam time");
    write("spec.json", {
      title: "Test Report", org: "Lab", period: "16-17/12",
      deadlines: [
        { name: "Conf A", url: "https://a.example", date: "2027-01-14", tz: "AoE", days_left: 20, quote: "Due Jan 14", can_submit: true },
        { name: "Conf B", url: "https://b.example", event_date: "2027-02-01", date: "2026-11-01", days_left: 40, can_submit: false, stage: "attend_only" },
      ],
      mix: { areas: [{ label: "AI", count: 3 }, { label: "Quantum", count: 1 }] },
      sources: [{ title: "Conf A", url: "https://a.example", date: "2026-12-16" }],
    });
    const rep = execute("render-report", ["spec.json", "--out", "out/report.html"], dir);
    assert.ok(rep.bytes > 0 && rep.sections.includes("deadlines") && rep.sections.includes("mix"), "render-report writes HTML");
    assert.ok(!readText(join(dir, "out/report.html")).includes("<script"), "render-report has no script");
    assert.throws(() => execute("nonsense", [], dir), /unknown command/);
    assert.throws(() => addInsight(dir, ""), /needs a path/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  console.log("selftest ok");
}

// ---------------------------------------------------------------- main
const [, , command, ...rest] = process.argv;
(async () => {
  try {
    const result = await execute(command, rest, process.cwd());
    if (result !== undefined) console.log(typeof result === "string" ? result : JSON.stringify(result));
  } catch (error) {
    console.log(JSON.stringify({ error: error instanceof Bad ? error.message : `internal error: ${error.message}` }));
    process.exitCode = 1;
  }
})();
```

## Output

```text
listening/cr.mjs đã lưu, phiên bản cr v11
Đã kiểm: node listening/cr.mjs version trả {"version": "cr v11"}; selftest ok
```

## Quality checklist

- [ ] The saved file prints `{"version": "cr v11"}` and its selftest ends with `selftest ok`.
- [ ] The block was saved whole: not shortened, merged or edited, and nothing else sits at `listening/cr.mjs`.
- [ ] A line in `shift.md` that named an older version now names `cr v11`.

## Guardrails

**Never:**
- Change the script's code, shorten it or merge commands: the seed in `worker.yaml` and this block must stay byte-identical.
- Run a command from this file instead of the saved script.
- Save the block anywhere except `listening/cr.mjs`.

**Ask first:** nothing; the skill only saves the script and reads its version.

## Example

**Request:** "Kiểm tra cr version giúp mình."

**Response outline:**
- "Script đang là cr v11, bạn ạ, mình kiểm tra xong rồi. Có việc gì cần đọc tiếp thì bạn bảo mình nhé."
