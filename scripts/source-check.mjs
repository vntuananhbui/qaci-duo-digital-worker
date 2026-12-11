// How many of a Social Listening worker's cited sources are really correct: three levels per source, then a
// hand-check sample and how often the script agrees with the person.
//
//   node scripts/source-check.mjs check [--insights <insights.jsonl>] [--opportunities <opportunities.json>]
//       --out <report.json> [--md <report.md>] [--timeout <ms>] [--concurrency <n>]
//       Level 1 the link opens, level 2 the quoted text is on the page, level 3 the date is on the page.
//   node scripts/source-check.mjs sample --in <report.json> [--n 20] [--seed 1] --out <sample.csv>
//       A random, kind-stratified sample for a person to check by hand.
//   node scripts/source-check.mjs agree --in <report.json> --sample <filled.csv>
//       How often the script and the person agree, level by level.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { pathToFileURL } from "node:url";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// ---------------------------------------------------------------- pure text rules

/** Page text: scripts, styles and noscripts dropped whole, tags stripped, entities decoded, whitespace collapsed. */
export function htmlToText(html) {
  return String(html ?? "")
    .replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (entity, name) => {
      const lower = name.toLowerCase();
      if (lower === "amp") return "&";
      if (lower === "lt") return "<";
      if (lower === "gt") return ">";
      if (lower === "quot") return '"';
      if (lower === "apos") return "'";
      if (lower === "nbsp") return " ";
      const code = lower.startsWith("#x") ? parseInt(lower.slice(2), 16) : Number(lower.slice(1));
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity;
    })
    .replace(/\s+/g, " ")
    .trim();
}

/** Case, diacritics, curly quotes and dashes removed; only letters, digits and single spaces kept. */
export function normalise(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u2018\u2019\u201a\u201b\u2032\u0060\u00b4]/g, "'")
    .replace(/[\u201c\u201d\u201e\u201f\u2033]/g, '"')
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Are the quote's words present in order inside a window of `window` page words? */
function inOrder(pageWords, quoteWords, window) {
  for (let start = 0; start < pageWords.length; start++) {
    if (pageWords[start] !== quoteWords[0]) continue;
    let at = start;
    for (const word of quoteWords) {
      while (at < pageWords.length && pageWords[at] !== word) at++;
      if (at >= pageWords.length) return false;
      at++;
    }
    if (at - start <= window) return true;
  }
  return false;
}

/** Level 2: "exact", "near", "missing", or "no_quote". A "..." or "…" joins two passages: each must be on the
 * page, and no 3-gram is built across the splice. */
export function matchQuote(pageText, quote) {
  const fragments = String(quote ?? "").split(/\.{3,}|…/).map(normalise).filter(Boolean);
  if (!fragments.length) return "no_quote";
  const page = normalise(pageText);
  if (!page) return "missing";
  // Padding makes a match whole-word only: "cat in the" is not inside "category in theory".
  const haystack = ` ${page} `;
  const onPage = (fragment) => haystack.includes(` ${fragment} `);
  if (fragments.every(onPage)) return "exact";
  const pageWords = page.split(" ");
  for (const fragment of fragments) {
    const words = fragment.split(" ");
    if (words.length < 3) {
      if (!inOrder(pageWords, words, 10)) return "missing";
      continue;
    }
    const grams = [];
    for (let i = 0; i + 2 < words.length; i++) grams.push(words.slice(i, i + 3).join(" "));
    // At least 80% of the quote's 3-grams on the page, without floating-point edge cases.
    const hits = grams.filter((gram) => haystack.includes(` ${gram} `)).length;
    if (hits * 5 < grams.length * 4) return "missing";
  }
  return "near";
}

const ordinal = (day) => `${day}${day % 10 === 1 && day !== 11 ? "st" : day % 10 === 2 && day !== 12 ? "nd" : day % 10 === 3 && day !== 13 ? "rd" : "th"}`;

const dateParts = (date) => {
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(String(date ?? "").trim());
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  return month >= 1 && month <= 12 && day >= 1 && day <= 31 ? { year, month, day } : null;
};

/** Every way a page may write YYYY-MM-DD that level 3 looks for. */
export function dateVariants(date) {
  const parts = dateParts(date);
  if (!parts) return [];
  const { year, month, day } = parts;
  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  const monthName = MONTHS[month - 1];
  const shortName = SHORT_MONTHS[month - 1];
  return [
    `${year}-${mm}-${dd}`,
    `${day}/${mm}/${year}`,
    `${day}/${month}/${year}`,
    `${day}-${mm}-${year}`,
    `${day}.${mm}.${year}`,
    `${monthName} ${day}, ${year}`,
    `${monthName} ${day} ${year}`,
    `${day} ${monthName} ${year}`,
    `${shortName} ${day}, ${year}`,
    `${day} ${shortName} ${year}`,
    `${monthName} ${ordinal(day)}, ${year}`,
    `${ordinal(day)} ${monthName} ${year}`,
    `${day} tháng ${month} năm ${year}`,
    `${day} tháng ${mm} năm ${year}`,
  ];
}

/** A range such as "May 3-7, 2027" or "3-7/5/2027" holds its first day. */
function dateRangePatterns(date) {
  const parts = dateParts(date);
  if (!parts) return [];
  const { year, month, day } = parts;
  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  const monthName = MONTHS[month - 1].toLowerCase();
  const dash = "\\s*[-\u2013\u2014]\\s*";
  const end = "\\d{1,2}";
  return [
    new RegExp(`\\b${monthName}\\s+${day}${dash}${end},?\\s+${year}\\b`),
    new RegExp(`(?<!\\d)${day}${dash}${end}\\s+${monthName},?\\s+${year}\\b`),
    new RegExp(`(?<!\\d)${dd}${dash}${end}/${mm}/${year}\\b`),
    new RegExp(`(?<!\\d)${day}${dash}${end}/${month}/${year}\\b`),
  ];
}

/** Level 3: "found", "missing", or "no_date" when the record has no date. */
export function matchDate(pageText, date) {
  const variants = dateVariants(date);
  if (!variants.length) return "no_date";
  const page = String(pageText ?? "").toLowerCase().replace(/\s+/g, " ");
  if (variants.some((variant) => page.includes(variant.toLowerCase()))) return "found";
  return dateRangePatterns(date).some((pattern) => pattern.test(page)) ? "found" : "missing";
}

const botChallenge = (body) => {
  const text = String(body ?? "");
  return (/just a moment/i.test(text) && /cf-chl|challenge/i.test(text)) || /attention required/i.test(text);
};

/** Level 1 from a fetch result: "ok", "broken", "blocked", "unreachable" or "pdf". */
export function classifyResponse({ status = 0, contentType = "", body = "", error = "" } = {}) {
  if (/ENOTFOUND|EAI_AGAIN|getaddrinfo/i.test(String(error))) return "broken"; // DNS name not found
  if (error) return "unreachable";
  if (botChallenge(body)) return "blocked";
  if (status >= 200 && status < 300) return /application\/pdf/i.test(String(contentType)) ? "pdf" : "ok";
  if ([401, 403, 429].includes(status)) return "blocked";
  if (status >= 400 && status < 500) return "broken";
  return "unreachable";
}

// ---------------------------------------------------------------- sources

const http = (value) => /^https?:\/\//i.test(String(value ?? "").trim());
const text = (value) => (typeof value === "string" ? value.trim() : "");

/** The sources to check, in file order, without exact (url, quote, date) duplicates. */
export function buildSources(insights = [], opportunities = []) {
  const sources = [];
  const seen = new Set();
  const add = (source) => {
    if (!http(source.url)) return;
    const url = String(source.url).trim();
    const key = [url, source.quote, source.date ?? ""].join("\u0000");
    if (seen.has(key)) return;
    seen.add(key);
    sources.push({ ...source, url });
  };
  for (const insight of insights) {
    for (const evidence of insight?.evidence ?? []) {
      add({
        kind: "insight",
        id: String(insight?.insight_id ?? ""),
        title: String(insight?.title ?? ""),
        url: text(evidence?.source_url),
        quote: text(evidence?.supporting_text),
        date: text(evidence?.published_at) || null,
      });
    }
  }
  for (const opportunity of opportunities) {
    add({
      kind: "opportunity",
      id: String(opportunity?.opportunity_id ?? ""),
      title: String(opportunity?.name ?? ""),
      url: text(opportunity?.official_source),
      quote: text(opportunity?.deadline_quote) || "",
      date: text(opportunity?.registration_deadline) || text(opportunity?.event_date) || null,
    });
  }
  return sources;
}

const linkOk = (source) => source.link === "ok";
const quoteOk = (source) => source.quote_match === "exact" || source.quote_match === "near";
const dateOk = (source) => source.date_match === "found" || source.date_match === "no_date";
const passes = (source) => linkOk(source) && quoteOk(source) && dateOk(source);

const rate = (numerator, denominator) => ({
  numerator,
  denominator,
  percent: denominator ? Math.round((numerator / denominator) * 1000) / 10 : null,
});

function tally(sources) {
  const checkable = sources.filter((source) => linkOk(source) || source.link === "broken");
  const count = (predicate) => sources.filter(predicate).length;
  return {
    totals: {
      sources: sources.length,
      checkable: checkable.length,
      not_checkable: {
        blocked: count((source) => source.link === "blocked"),
        unreachable: count((source) => source.link === "unreachable"),
        pdf: count((source) => source.link === "pdf"),
      },
    },
    rates: {
      link_ok: rate(count(linkOk), checkable.length),
      quote_ok: rate(count((source) => linkOk(source) && quoteOk(source)), count((source) => linkOk(source) && source.quote_match !== "no_quote")),
      date_ok: rate(count((source) => linkOk(source) && source.date_match === "found"), count((source) => linkOk(source) && source.date_match !== "no_date")),
      // Older data has no deadline_quote: this rate still says whether links and dates were right.
      link_and_date: rate(
        checkable.filter((source) => linkOk(source) && (quoteOk(source) || source.quote_match === "no_quote") && dateOk(source)).length,
        checkable.length,
      ),
      all_three: rate(checkable.filter(passes).length, checkable.length),
    },
  };
}

/** Totals and rates overall and per kind. Blocked, unreachable and PDF sources are counted apart, never as wrong. */
export function summarise(sources) {
  const { totals, rates } = tally(sources);
  return {
    totals,
    rates,
    by_kind: {
      insight: tally(sources.filter((source) => source.kind === "insight")),
      opportunity: tally(sources.filter((source) => source.kind === "opportunity")),
    },
  };
}

// ---------------------------------------------------------------- live pages

async function fetchPage(url, timeout) {
  try {
    const response = await fetch(url, {
      redirect: "follow",
      headers: { "user-agent": "source-check/1", accept: "text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8" },
      signal: AbortSignal.timeout(timeout),
    });
    const contentType = response.headers.get("content-type") ?? "";
    const body = /pdf/i.test(contentType) ? "" : await response.text();
    return { status: response.status, contentType, body };
  } catch (error) {
    return { status: 0, contentType: "", body: "", error: String(error?.cause?.code ?? error?.name ?? error) };
  }
}

/** Check every source, fetching each URL once, at most `concurrency` pages at a time. */
export async function checkSources(sources, { timeout = 20_000, concurrency = 4 } = {}) {
  const pages = new Map();
  const load = (url) => {
    if (!pages.has(url)) pages.set(url, fetchPage(url, timeout));
    return pages.get(url);
  };
  const results = new Array(sources.length);
  let next = 0;
  const worker = async () => {
    while (next < sources.length) {
      const index = next++;
      const source = sources[index];
      const page = await load(source.url);
      const link = classifyResponse(page);
      const pageText = link === "ok" ? htmlToText(page.body) : "";
      const result = {
        ...source,
        link,
        http_status: page.status || null,
        quote_match: link === "ok" ? matchQuote(pageText, source.quote) : null,
        date_match: link === "ok" ? matchDate(pageText, source.date) : null,
      };
      result.pass = passes(result);
      results[index] = result;
    }
  };
  const workers = Math.max(1, Math.min(concurrency, sources.length));
  await Promise.all(Array.from({ length: workers }, worker));
  return results;
}

// ---------------------------------------------------------------- sample and agreement

/** mulberry32: a small seeded PRNG, so the same seed picks the same sample. */
function random(seed) {
  let state = Number(seed) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(items, next) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** n checkable sources at random; both kinds appear whenever the sample is big enough to hold both. */
export function pickSample(sources, { n = 20, seed = 1 } = {}) {
  const pool = sources.filter((source) => linkOk(source) || source.link === "broken");
  const size = Math.max(0, Math.min(Number(n) || 0, pool.length));
  const next = random(seed);
  const kinds = [...new Set(pool.map((source) => source.kind))];
  const picked = [];
  if (size >= kinds.length) {
    for (const kind of kinds) {
      const options = pool.filter((source) => source.kind === kind);
      picked.push(options[Math.floor(next() * options.length)]);
    }
  }
  const rest = shuffle(pool.filter((source) => !picked.includes(source)), next);
  while (picked.length < size && rest.length) picked.push(rest.pop());
  return shuffle(picked, next);
}

const csvCell = (value) => {
  const cell = value == null ? "" : String(value);
  return /[",\r\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell;
};

/** RFC 4180 CSV from a header list and rows of objects (or arrays in header order). */
export function toCsv(headers, rows) {
  const line = (values) => values.map(csvCell).join(",");
  const body = rows.map((row) => line(headers.map((header, index) => (Array.isArray(row) ? row[index] : row[header]))));
  return `${[line(headers), ...body].join("\r\n")}\r\n`;
}

/** RFC 4180 CSV as {headers, rows} where each row is an object keyed by header. */
export function parseCsv(raw) {
  const content = String(raw ?? "").replace(/^\ufeff/, "");
  const records = [];
  let record = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < content.length; i++) {
    const char = content[i];
    if (quoted) {
      if (char === '"' && content[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") {
      record.push(field);
      field = "";
    } else if (char === "\n") {
      record.push(field);
      records.push(record);
      record = [];
      field = "";
    } else if (char !== "\r") field += char;
  }
  if (field !== "" || record.length) {
    record.push(field);
    records.push(record);
  }
  const clean = records.filter((row) => !(row.length === 1 && row[0] === ""));
  const [headers = [], ...body] = clean;
  return { headers, rows: body.map((row) => Object.fromEntries(headers.map((header, i) => [header, row[i] ?? ""]))) };
}

const LEVELS = [
  ["link", "human_link", "script_link", (script) => script === "ok"],
  ["quote", "human_quote", "script_quote", (script) => script === "exact" || script === "near"],
  ["date", "human_date", "script_date", (script) => script === "found"],
];

/** Script vs person per level, over the rows where the person filled y or n. */
export function agree(csv) {
  const { rows } = parseCsv(csv);
  const verdict = (value) => {
    const answer = String(value ?? "").trim().toLowerCase();
    return answer === "y" || answer === "n" ? answer : null;
  };
  const result = {};
  const disagree = [];
  for (const [level, humanKey, scriptKey, scriptOk] of LEVELS) {
    let agreed = 0;
    let total = 0;
    for (const row of rows) {
      const human = verdict(row[humanKey]);
      if (!human) continue;
      total++;
      const script = String(row[scriptKey] ?? "");
      if (scriptOk(script) === (human === "y")) agreed++;
      else disagree.push({ level, id: row.id, url: row.url, script: script || "(not checked)", human });
    }
    result[level] = { agree: agreed, total, percent: total ? Math.round((agreed / total) * 1000) / 10 : null };
  }
  return { ...result, disagree };
}

// ---------------------------------------------------------------- report files

const percent = (value) => (value.percent === null ? "—" : `${value.percent}%`);

function markdown(report) {
  const { rates, totals } = report;
  const lines = [
    "# Kiểm tra nguồn",
    "",
    `Sinh lúc ${report.generated_at}: ${totals.sources} nguồn, ${totals.checkable} kiểm được.`,
    "",
    "| Chỉ số | Đạt | Trên | Tỷ lệ |",
    "|---|---|---|---|",
    `| Liên kết mở được | ${rates.link_ok.numerator} | ${rates.link_ok.denominator} | ${percent(rates.link_ok)} |`,
    `| Trích dẫn khớp | ${rates.quote_ok.numerator} | ${rates.quote_ok.denominator} | ${percent(rates.quote_ok)} |`,
    `| Ngày tháng khớp | ${rates.date_ok.numerator} | ${rates.date_ok.denominator} | ${percent(rates.date_ok)} |`,
    `| Liên kết + ngày (không xét trích dẫn) | ${rates.link_and_date.numerator} | ${rates.link_and_date.denominator} | ${percent(rates.link_and_date)} |`,
    `| Đủ cả ba | ${rates.all_three.numerator} | ${rates.all_three.denominator} | ${percent(rates.all_three)} |`,
    "",
    `Không kiểm được: bị chặn ${totals.not_checkable.blocked}, không tới được ${totals.not_checkable.unreachable}, PDF ${totals.not_checkable.pdf}.`,
    "",
  ];
  const failed = report.sources.filter((source) => !source.pass);
  if (failed.length) {
    lines.push("## Nguồn không đạt", "");
    for (const source of failed) {
      const levels = [];
      if (source.link !== "ok") levels.push(`liên kết: ${source.link}`);
      else {
        if (!quoteOk(source)) levels.push(`trích dẫn: ${source.quote_match}`);
        if (!dateOk(source)) levels.push(`ngày: ${source.date_match}`);
      }
      lines.push(`- \`${source.id}\` ${source.url} — ${levels.join(", ")}`);
    }
    lines.push("");
  } else {
    lines.push("Không có nguồn nào không đạt.", "");
  }
  if (report.errors.length) lines.push("## Lỗi dữ liệu", "", ...report.errors.map((error) => `- ${error}`), "");
  return lines.join("\n");
}

// ---------------------------------------------------------------- CLI

const [command, ...rest] = process.argv.slice(2);
const flags = {};
for (let i = 0; i < rest.length; i++) {
  if (!rest[i].startsWith("--")) continue;
  const value = rest[i + 1];
  flags[rest[i].slice(2)] = value === undefined || value.startsWith("--") ? true : rest[++i];
}

function write(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

function read(path) {
  try {
    return readFileSync(path, "utf8");
  } catch (error) {
    return fail(`cannot read ${path}: ${error.message}`);
  }
}

function readJson(path) {
  const raw = read(path);
  try {
    return JSON.parse(raw);
  } catch (error) {
    return fail(`${path}: ${String(error.message).split("\n")[0]}`);
  }
}

function readInsights(path, errors) {
  const insights = [];
  read(path).split("\n").forEach((line, index) => {
    if (!line.trim()) return;
    try {
      const item = JSON.parse(line);
      if (item && typeof item === "object" && !Array.isArray(item)) insights.push(item);
      else errors.push(`${path}:${index + 1}: not a JSON object`);
    } catch (error) {
      errors.push(`${path}:${index + 1}: ${String(error.message).split("\n")[0]}`);
    }
  });
  return insights;
}

function readOpportunities(path, errors) {
  const data = readJson(path);
  if (!Array.isArray(data?.opportunities)) {
    errors.push(`${path}: must hold an "opportunities" array`);
    return [];
  }
  return data.opportunities;
}

async function runCheck() {
  if (typeof flags.out !== "string") fail("check needs --out <report.json>");
  const insightsPath = typeof flags.insights === "string" ? flags.insights : null;
  const opportunitiesPath = typeof flags.opportunities === "string" ? flags.opportunities : null;
  if (!insightsPath && !opportunitiesPath) fail("check needs --insights <insights.jsonl> and/or --opportunities <opportunities.json>");
  const timeout = Number(flags.timeout ?? 20_000);
  const concurrency = Number(flags.concurrency ?? 4);
  if (!Number.isFinite(timeout) || timeout <= 0) fail("--timeout must be a positive number of milliseconds");
  if (!Number.isInteger(concurrency) || concurrency < 1) fail("--concurrency must be a positive whole number");
  const errors = [];
  const sources = buildSources(
    insightsPath ? readInsights(insightsPath, errors) : [],
    opportunitiesPath ? readOpportunities(opportunitiesPath, errors) : [],
  );
  const checked = await checkSources(sources, { timeout, concurrency });
  const report = {
    generated_at: new Date().toISOString(),
    inputs: { insights: insightsPath, opportunities: opportunitiesPath },
    ...summarise(checked),
    sources: checked,
    errors,
  };
  write(flags.out, `${JSON.stringify(report, null, 2)}\n`);
  if (typeof flags.md === "string") write(flags.md, markdown(report));
  const { rates } = report;
  console.log(`link ${percent(rates.link_ok)} · quote ${percent(rates.quote_ok)} · date ${percent(rates.date_ok)} · link+date ${percent(rates.link_and_date)} · all three ${percent(rates.all_three)} — ${flags.out}`);
}

const SAMPLE_HEADERS = ["id", "kind", "url", "quote", "date", "script_link", "script_quote", "script_date", "human_link", "human_quote", "human_date", "note"];

function runSample() {
  if (typeof flags.in !== "string") fail("sample needs --in <report.json>");
  if (typeof flags.out !== "string") fail("sample needs --out <sample.csv>");
  const report = readJson(flags.in);
  const picked = pickSample(report.sources ?? [], { n: Number(flags.n ?? 20), seed: Number(flags.seed ?? 1) });
  const rows = picked.map((source) => ({
    id: source.id,
    kind: source.kind,
    url: source.url,
    quote: source.quote ?? "",
    date: source.date ?? "",
    script_link: source.link ?? "",
    script_quote: source.quote_match ?? "",
    script_date: source.date_match ?? "",
  }));
  write(flags.out, toCsv(SAMPLE_HEADERS, rows));
  console.log(`Wrote ${rows.length} source(s) of ${(report.sources ?? []).length} to ${flags.out}; fill human_link, human_quote and human_date with y/n.`);
}

function runAgree() {
  if (typeof flags.in !== "string") fail("agree needs --in <report.json>");
  if (typeof flags.sample !== "string") fail("agree needs --sample <filled.csv>");
  readJson(flags.in);
  const result = agree(read(flags.sample));
  for (const [level] of LEVELS) {
    const { agree: agreed, total, percent: share } = result[level];
    console.log(`${level}: ${agreed}/${total}${share === null ? "" : ` (${share}%)`}`);
  }
  for (const row of result.disagree) console.log(`- ${row.level}: ${row.id} ${row.url} — script ${row.script}, human ${row.human}`);
  console.log(JSON.stringify({ link: result.link, quote: result.quote, date: result.date }));
}

async function main() {
  if (command === "check") return runCheck();
  if (command === "sample") return runSample();
  if (command === "agree") return runAgree();
  fail("usage: node scripts/source-check.mjs check|sample|agree … (see the top of this file)");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
