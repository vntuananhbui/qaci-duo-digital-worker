import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  agree,
  buildSources,
  checkSources,
  classifyResponse,
  dateVariants,
  htmlToText,
  matchDate,
  matchQuote,
  normalise,
  parseCsv,
  pickSample,
  summarise,
  toCsv,
} from "../scripts/source-check.mjs";

// Every page comes from this server: no test may touch the real network.
let server;
let base;
const hits = {};
const html = "<html><head><title>Paper call</title><style>.deadline { color: red }</style>"
  + "<script>const deadline = true;</script></head><body><div class=\"call\"><h1>Call for papers</h1>"
  + "<p>Paper submission: <strong>January 31, 2027</strong></p></div></body></html>";

before(async () => {
  server = createServer((request, response) => {
    const path = request.url;
    hits[path] = (hits[path] ?? 0) + 1;
    if (path === "/slow") return; // never answers; the checker's timeout must fire
    if (path === "/gone") return response.writeHead(404, { "content-type": "text/html" }).end("<h1>Not found</h1>");
    if (path === "/cf") return response.writeHead(403, { "content-type": "text/html" }).end("<html><title>Just a moment...</title><body>cf-chl challenge</body></html>");
    if (path === "/doc.pdf") return response.writeHead(200, { "content-type": "application/pdf" }).end("%PDF-1.4");
    if (path === "/paraphrase") return response.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end("<p>A quantum error correction milestone was announced today.</p>");
    if (path === "/vi") return response.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end("<p>Hạn nộp hồ sơ: 30/01/2027</p>");
    return response.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(html);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
  server.closeAllConnections();
  server.close();
});

test("htmlToText drops script, style and noscript, strips tags and decodes entities", () => {
  assert.equal(htmlToText("<p>a &amp; b &lt;c&gt; &#39;d&#39; &nbsp;e</p>"), "a & b <c> 'd' e");
  assert.equal(htmlToText("<noscript>enable js</noscript><p>kept</p><script>var x = 1;</script>"), "kept");
  assert.ok(!htmlToText(html).includes("deadline"), "script and style content is not page text");
});

test("normalise removes case, diacritics and punctuation", () => {
  assert.equal(normalise("Hạn nộp hồ sơ: 30/01/2027"), "han nop ho so 30 01 2027");
  assert.equal(normalise("Đăng ký"), "dang ky");
  assert.equal(normalise("“Don’t — stop”"), "don t stop");
});

test("a quote inside <script> does not count, the same quote on the page is exact", () => {
  const page = htmlToText(html);
  assert.equal(matchQuote(page, "deadline"), "missing");
  assert.equal(matchQuote(page, "Paper submission: January 31, 2027"), "exact");
  assert.equal(matchQuote(page, ""), "no_quote");
});

test("a 3-gram only counts on whole words", () => {
  assert.equal(matchQuote("category in theory", "cat in the"), "missing");
});

test("a quote joining passages with an ellipsis is exact when each passage is on the page", () => {
  const quote = "Câu chuyện được ông chia sẻ khi nhận giải thưởng Hội Toán học Việt Nam, ngày 4/12 tại Viện Nghiên cứu cao cấp về Toán... đây là giải thưởng dành cho thành tựu trọn đời, trị giá khoảng 130 triệu đồng.";
  const page = "<p>Câu chuyện được ông chia sẻ khi nhận giải thưởng Hội Toán học Việt Nam, ngày 4/12 tại Viện Nghiên cứu cao cấp về Toán.</p>"
    + "<p>Ông nói thêm về công trình và những người đồng nghiệp của mình.</p>"
    + "<p>Đây là giải thưởng dành cho thành tựu trọn đời, trị giá khoảng 130 triệu đồng.</p>";
  assert.equal(matchQuote(htmlToText(page), quote), "exact");
});

test("an event date written as a range is found for its first day", () => {
  for (const page of ["May 3-7, 2027", "May 3 \u2013 7, 2027", "3-7 May 2027", "3\u20137 May, 2027", "03-07/05/2027", "3-7/5/2027", "ngày 3-7/5/2027"]) {
    assert.equal(matchDate(page, "2027-05-03"), "found", page);
  }
  assert.equal(matchDate("May 4-7, 2027", "2027-05-03"), "missing");
});

test("link_and_date counts sources whose quote level is unavailable", () => {
  const report = summarise([
    { kind: "opportunity", id: "A", link: "ok", quote_match: "no_quote", date_match: "found" },
    { kind: "opportunity", id: "B", link: "ok", quote_match: "missing", date_match: "found" },
    { kind: "insight", id: "C", link: "ok", quote_match: "exact", date_match: "no_date" },
    { kind: "insight", id: "D", link: "broken", quote_match: null, date_match: null },
    { kind: "opportunity", id: "E", link: "blocked", quote_match: null, date_match: null },
  ]);
  assert.deepEqual(report.rates.link_and_date, { numerator: 2, denominator: 4, percent: 50 });
  assert.deepEqual(report.rates.all_three, { numerator: 1, denominator: 4, percent: 25 }, "the other rates do not move");
  assert.deepEqual(report.by_kind.opportunity.rates.link_and_date, { numerator: 1, denominator: 2, percent: 50 });
});

test("a paraphrase under 80% of the quote's 3-grams is missing", () => {
  const page = "A quantum error correction milestone was announced today.";
  assert.equal(matchQuote(page, "quantum error correction milestone demonstrated on a superconducting processor"), "missing");
  assert.equal(matchQuote("a quantum error correction milestone demonstrated on a superconducting new processor", "quantum error correction milestone demonstrated on a superconducting processor"), "near", "6 of 7 3-grams is enough");
});

test("Vietnamese text matches a quote given without diacritics", async () => {
  const [source] = await checkSources([{ kind: "opportunity", id: "OPP-VI", title: "Vi", url: `${base}/vi`, quote: "Han nop ho so: 30/01/2027", date: "2027-01-30" }], { timeout: 3000 });
  assert.equal(source.link, "ok");
  assert.equal(source.quote_match, "exact");
  assert.equal(source.date_match, "found");
  assert.equal(source.pass, true);
});

test("dateVariants lists every format level 3 looks for", () => {
  const variants = dateVariants("2027-01-31");
  for (const expected of ["2027-01-31", "31/01/2027", "31/1/2027", "31-01-2027", "31.01.2027", "January 31, 2027", "January 31 2027", "31 January 2027", "Jan 31, 2027", "31 Jan 2027", "January 31st, 2027", "31st January 2027", "31 tháng 1 năm 2027", "31 tháng 01 năm 2027"]) {
    assert.ok(variants.includes(expected), `dateVariants is missing ${expected}`);
  }
  assert.deepEqual(dateVariants("not a date"), []);
  assert.equal(matchDate("hạn cuối 31 tháng 01 năm 2027", "2027-01-31"), "found");
  assert.equal(matchDate("hạn cuối 1 February 2027", "2027-02-02"), "missing");
  assert.equal(matchDate("no date here", null), "no_date");
});

test("classifyResponse: DNS failure is broken, a server error is unreachable", () => {
  assert.equal(classifyResponse({ error: "ENOTFOUND" }), "broken");
  assert.equal(classifyResponse({ error: "TimeoutError" }), "unreachable");
  assert.equal(classifyResponse({ status: 500 }), "unreachable");
  assert.equal(classifyResponse({ status: 404 }), "broken");
  assert.equal(classifyResponse({ status: 403 }), "blocked");
  assert.equal(classifyResponse({ status: 200, contentType: "application/pdf" }), "pdf");
});

test("buildSources keeps http(s) evidence, drops files and exact duplicates", () => {
  const sources = buildSources(
    [{
      insight_id: "INS-001",
      title: "First",
      evidence: [
        { source_url: "https://a.example/one", supporting_text: "quote one", published_at: "2027-01-31" },
        { source_url: "https://a.example/one", supporting_text: "quote one", published_at: "2027-01-31" },
        { source_url: "https://a.example/two", supporting_text: "quote two" },
        { source_file: "inbox/paper.pdf", supporting_text: "kept locally" },
      ],
    }],
    [
      { opportunity_id: "OPP-001", name: "Call", official_source: "https://b.example/call", registration_deadline: "2027-02-01", event_date: "2027-03-01", deadline_quote: "due 1 February" },
      { opportunity_id: "OPP-002", name: "Same call", official_source: "https://b.example/call", registration_deadline: "2027-02-01", deadline_quote: "due 1 February" },
      { opportunity_id: "OPP-003", name: "No source", official_source: "not a url" },
      { opportunity_id: "OPP-004", name: "Event only", official_source: "https://b.example/event", event_date: "2027-03-01" },
    ],
  );
  assert.deepEqual(sources.map((source) => source.url), ["https://a.example/one", "https://a.example/two", "https://b.example/call", "https://b.example/event"]);
  assert.deepEqual(sources[0], { kind: "insight", id: "INS-001", title: "First", url: "https://a.example/one", quote: "quote one", date: "2027-01-31" });
  assert.equal(sources[2].date, "2027-02-01", "the registration deadline wins over the event date");
  assert.equal(sources[3].quote, "", "an older opportunity has no deadline quote");
  assert.equal(sources[3].date, "2027-03-01");
});

test("check levels every route and tracks cache, denominators and percentages", async () => {
  const sources = [
    { kind: "insight", id: "INS-001", title: "Exact", url: `${base}/exact`, quote: "Paper submission: January 31, 2027", date: "2027-01-31" },
    { kind: "insight", id: "INS-002", title: "Paraphrase", url: `${base}/paraphrase`, quote: "quantum error correction milestone demonstrated on a superconducting processor", date: null },
    { kind: "insight", id: "INS-003", title: "Gone", url: `${base}/gone`, quote: "anything", date: null },
    { kind: "opportunity", id: "OPP-001", title: "Cloudflare", url: `${base}/cf`, quote: "anything", date: null },
    { kind: "opportunity", id: "OPP-002", title: "Slow", url: `${base}/slow`, quote: "anything", date: null },
    { kind: "opportunity", id: "OPP-003", title: "PDF", url: `${base}/doc.pdf`, quote: "anything", date: null },
    { kind: "opportunity", id: "OPP-004", title: "Vietnamese", url: `${base}/vi`, quote: "Han nop ho so: 30/01/2027", date: "2027-01-30" },
  ];
  const results = await checkSources(sources, { timeout: 300, concurrency: 2 });
  const byId = Object.fromEntries(results.map((source) => [source.id, source]));

  assert.deepEqual([byId["INS-001"].link, byId["INS-001"].quote_match, byId["INS-001"].date_match, byId["INS-001"].pass], ["ok", "exact", "found", true]);
  assert.deepEqual([byId["INS-002"].link, byId["INS-002"].quote_match, byId["INS-002"].date_match, byId["INS-002"].pass], ["ok", "missing", "no_date", false]);
  assert.deepEqual([byId["INS-003"].link, byId["INS-003"].http_status, byId["INS-003"].quote_match], ["broken", 404, null]);
  assert.equal(byId["OPP-001"].link, "blocked");
  assert.equal(byId["OPP-002"].link, "unreachable");
  assert.equal(byId["OPP-003"].link, "pdf");
  assert.deepEqual([byId["OPP-004"].link, byId["OPP-004"].quote_match, byId["OPP-004"].date_match, byId["OPP-004"].pass], ["ok", "exact", "found", true]);

  const report = summarise(results);
  assert.equal(report.totals.sources, 7);
  assert.equal(report.totals.checkable, 4, "blocked, unreachable and pdf are not checkable");
  assert.deepEqual(report.totals.not_checkable, { blocked: 1, unreachable: 1, pdf: 1 });
  assert.deepEqual(report.rates.link_ok, { numerator: 3, denominator: 4, percent: 75 });
  assert.deepEqual(report.rates.quote_ok, { numerator: 2, denominator: 3, percent: 66.7 });
  assert.deepEqual(report.rates.date_ok, { numerator: 2, denominator: 2, percent: 100 });
  assert.deepEqual(report.rates.all_three, { numerator: 2, denominator: 4, percent: 50 });
  assert.deepEqual(report.by_kind.insight.rates.all_three, { numerator: 1, denominator: 3, percent: 33.3 });
  assert.equal(report.by_kind.opportunity.rates.all_three.denominator, 1);

  const before = hits["/exact"] ?? 0;
  await checkSources([
    { kind: "insight", id: "A", url: `${base}/exact`, quote: "", date: null },
    { kind: "insight", id: "B", url: `${base}/exact`, quote: "", date: null },
  ], { timeout: 3000, concurrency: 2 });
  assert.equal(hits["/exact"], before + 1, "a url is fetched once per run");
});

test("the sample is seeded, kind-stratified and only holds checkable sources", async () => {
  const results = await checkSources([
    { kind: "insight", id: "INS-001", url: `${base}/exact`, quote: "Paper submission: January 31, 2027", date: "2027-01-31" },
    { kind: "insight", id: "INS-002", url: `${base}/paraphrase`, quote: "unrelated words here", date: null },
    { kind: "insight", id: "INS-003", url: `${base}/gone`, quote: "anything", date: null },
    { kind: "opportunity", id: "OPP-001", url: `${base}/vi`, quote: "Han nop ho so: 30/01/2027", date: "2027-01-30" },
    { kind: "opportunity", id: "OPP-002", url: `${base}/cf`, quote: "anything", date: null },
  ], { timeout: 3000 });
  const first = pickSample(results, { n: 2, seed: 5 });
  const again = pickSample(results, { n: 2, seed: 5 });
  assert.deepEqual(first.map((source) => source.url), again.map((source) => source.url), "the same seed picks the same rows");
  assert.deepEqual([...new Set(first.map((source) => source.kind))].sort(), ["insight", "opportunity"], "both kinds appear");
  assert.ok(first.every((source) => source.link === "ok" || source.link === "broken"));
  assert.equal(pickSample(results, { n: 20, seed: 1 }).length, 4, "never more than the checkable sources");
});

test("toCsv and parseCsv survive commas, quotes and newlines (RFC 4180)", () => {
  const headers = ["id", "quote", "note"];
  const rows = [{ id: "INS-001", quote: 'Paper submission, "first call"\nline two', note: "" }];
  const parsed = parseCsv(toCsv(headers, rows));
  assert.deepEqual(parsed.headers, headers);
  assert.equal(parsed.rows[0].quote, 'Paper submission, "first call"\nline two');
});

test("sample --out creates a missing parent folder", () => {
  const dir = mkdtempSync(join(tmpdir(), "source-check-"));
  try {
    const reportPath = join(dir, "report.json");
    writeFileSync(reportPath, JSON.stringify({ sources: [{ kind: "insight", id: "INS-001", url: "https://a.example/one", quote: "q", date: "2027-01-31", link: "ok", quote_match: "exact", date_match: "found" }] }));
    const out = join(dir, "nested", "deeper", "sample.csv");
    execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/source-check.mjs", import.meta.url)), "sample", "--in", reportPath, "--out", out]);
    assert.ok(existsSync(out));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("agree compares script and person level by level from a filled CSV", () => {
  const csv = [
    "id,kind,url,quote,date,script_link,script_quote,script_date,human_link,human_quote,human_date,note",
    'INS-001,insight,https://a.example/one,"Paper submission, January 31, 2027",2027-01-31,ok,exact,found,y,y,y,',
    'OPP-001,opportunity,https://a.example/two,"line one\nline two",2027-02-01,broken,,,y,n,y,',
    "INS-002,insight,https://a.example/three,plain,2027-03-01,ok,missing,found,n,n,n,",
  ].join("\r\n") + "\r\n";
  const parsed = parseCsv(csv);
  assert.equal(parsed.rows[0].quote, "Paper submission, January 31, 2027");
  assert.equal(parsed.rows[1].quote, "line one\nline two");

  const result = agree(csv);
  assert.deepEqual(result.link, { agree: 1, total: 3, percent: 33.3 });
  assert.deepEqual(result.quote, { agree: 3, total: 3, percent: 100 });
  assert.deepEqual(result.date, { agree: 1, total: 3, percent: 33.3 });
  assert.equal(result.disagree.length, 4);
  assert.deepEqual(result.disagree[0], { level: "link", id: "OPP-001", url: "https://a.example/two", script: "broken", human: "y" });
});
