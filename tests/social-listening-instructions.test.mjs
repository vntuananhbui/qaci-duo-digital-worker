import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

const dir = "workers/social-listening";
const read = (...parts) => readFileSync(join(dir, ...parts), "utf8");

test("Social Listening instructions carry the 1.3.0 rules", () => {
  const worker = parse(read("worker.yaml"));
  assert.equal(worker.release, "1.3.0");
  const heartbeat = worker.routines.find((routine) => routine.key === "heartbeat");
  for (const phrase of ["shift-summary", "Đã làm", "Tiếp theo", "Cần bạn"]) {
    assert.ok(heartbeat.prompt.includes(phrase), `the heartbeat prompt must say ${phrase}`);
  }

  const shift = read("skills/listening-shift/SKILL.md");
  const template = shift.match(/## Template `shift\.md`\n```\n([\s\S]*?)\n```/);
  assert.ok(template, "listening-shift holds the shift.md template");
  const endOfShift = template[1].split(/^## /m).find((part) => part.startsWith("Cuối ca"));
  assert.ok(endOfShift, "the template has a ## Cuối ca section");
  assert.ok(endOfShift.includes("shift-summary"), "## Cuối ca must run shift-summary");
  assert.ok(endOfShift.includes('hôm nay log/actions.md chưa có "Báo cáo cuối ca"'), "## Cuối ca checks today's log, or no report is sent after the first day");

  const external = read("skills/listen-external/SKILL.md");
  for (const phrase of ["maxAgeHours: 0", "statuses", "deadline_quote"]) {
    assert.ok(external.includes(phrase), `listen-external must say ${phrase}`);
  }

  assert.ok(read("BRIEF.md").includes("researcher visibility"));
});

test("Social Listening names no stale helper version", () => {
  const paths = (path) => readdirSync(join(dir, path), { withFileTypes: true })
    .flatMap((entry) => (entry.isDirectory() ? paths(join(path, entry.name)) : [join(path, entry.name)]));
  for (const file of paths("")) {
    assert.ok(!readFileSync(join(dir, file), "utf8").includes("cr v7"), `${file} still says cr v7`);
  }
});

test("Social Listening 1.3.0 messages the owner only when there is news, at the cadence they chose", () => {
  const worker = parse(read("worker.yaml"));
  const heartbeat = worker.routines.find((routine) => routine.key === "heartbeat");
  for (const phrase of ["Nhịp báo tin", "NOTHING NEW"]) {
    assert.ok(heartbeat.prompt.includes(phrase), `the heartbeat prompt must say ${phrase}`);
  }

  const shift = read("skills/listening-shift/SKILL.md");
  const template = shift.match(/## Template `shift\.md`\n```\n([\s\S]*?)\n```/)[1];
  assert.ok(Buffer.byteLength(template) < 3000, "the shift.md template stays under 3 KB");
  const section = (name) => template.split(/^## /m).find((part) => part.startsWith(name)) ?? "";
  assert.ok(section("Đầu ngày").includes("8:00"), "the template has a ## Đầu ngày brief at 8:00");
  const news = section("Báo tin giữa ca");
  for (const phrase of ["Nhịp báo tin", "deadline", "inbox", "NOTHING NEW"]) {
    assert.ok(news.includes(phrase), `## Báo tin giữa ca must say ${phrase}`);
  }
  assert.ok(section("Cuối ca").includes("Nhịp báo tin"), "## Cuối ca follows the owner's cadence");
  const outside = shift.replace(template, "");
  assert.ok(outside.includes("Báo tin giữa ca"), "listening-shift upgrades an older shift.md that lacks ## Báo tin giữa ca");

  const onboarding = read("skills/listening-onboarding/SKILL.md");
  for (const phrase of ["Nhịp báo tin", "đủ cả ba", "chỉ 17:00", "chỉ khi có deadline"]) {
    assert.ok(onboarding.includes(phrase), `listening-onboarding must say ${phrase}`);
  }
});

test("Social Listening 1.4.0 sends every report and dashboard as one self-contained HTML file", () => {
  const worker = parse(read("worker.yaml"));
  assert.ok(worker.skills.includes("listening-html-report"), "the worker carries listening-html-report");
  for (const agent of worker.agents) {
    assert.ok(agent.skills.includes("listening-html-report"), `${agent.key} carries listening-html-report`);
  }
  read("skills/listening-html-report/benchmark.yml");

  const skill = read("skills/listening-html-report/SKILL.md");
  for (const phrase of ["attach_file", "inline SVG", "chưa xác minh"]) {
    assert.ok(skill.includes(phrase), `listening-html-report must say ${phrase}`);
  }
  const template = skill.match(/```html\n([\s\S]*?)\n```/);
  assert.ok(template, "listening-html-report holds an ```html template");
  const html = template[1];
  assert.match(html, /^<!doctype html>/i, "the template is a whole document");
  for (const needle of ["<style", 'name="viewport"', 'lang="vi"', 'charset="utf-8"']) {
    assert.ok(html.includes(needle), `the template has ${needle}`);
  }
  assert.ok(!/<script/i.test(html), "the template has no script: attach_file previews without scripts");
  assert.ok(!/(src|href)="https?:[^"]*\.(css|js|woff2?|ttf|png|jpe?g|svg)"/i.test(html), "the template loads no external asset");
  assert.ok(!/@import|<link[^>]+stylesheet/i.test(html), "the template loads no external stylesheet");

  for (const name of ["digest", "research-question", "opportunities", "listening-first-report"]) {
    assert.ok(read("skills", name, "SKILL.md").includes("listening-html-report"), `${name} builds its report with listening-html-report`);
  }
  assert.ok(read("skills/research-question/SKILL.md").includes("report.html"), "research-question attaches report.html");
  assert.ok(read("skills/digest/SKILL.md").includes("-daily.html"), "digest attaches the daily digest as HTML");

  const shift = read("skills/listening-shift/SKILL.md");
  const shiftTemplate = shift.match(/## Template `shift\.md`\n```\n([\s\S]*?)\n```/)[1];
  assert.ok(Buffer.byteLength(shiftTemplate) < 3000, "the shift.md template stays under 3 KB");
  const endOfShift = shiftTemplate.split(/^## /m).find((part) => part.startsWith("Cuối ca"));
  assert.ok(endOfShift.includes(".html"), "## Cuối ca attaches today's HTML report on a day with news");
  assert.ok(read("souls/listener.md").includes("listening-html-report"), "the soul names listening-html-report");
});

test("Social Listening 1.5.0 reads organizers' own pages, keeps stored items fresh and archives old ones", () => {
  const external = read("skills/listen-external/SKILL.md");
  for (const phrase of ["refresh-due", "source_channels", "little_known", "little_known_check"]) {
    assert.ok(external.includes(phrase), `listen-external must say ${phrase}`);
  }
  const opportunities = read("skills/opportunities/SKILL.md");
  for (const phrase of ["archive", "refresh-due", "changed"]) {
    assert.ok(opportunities.includes(phrase), `opportunities must say ${phrase}`);
  }
  assert.ok(read("skills/digest/SKILL.md").includes("Điều ít người biết"), "the digest leads with Điều ít người biết");
  assert.ok(read("skills/listening-html-report/SKILL.md").includes("Điều ít người biết"), "the HTML report has a Điều ít người biết section");

  const shift = read("skills/listening-shift/SKILL.md");
  const template = shift.match(/## Template `shift\.md`\n```\n([\s\S]*?)\n```/)[1];
  assert.ok(Buffer.byteLength(template) < 3000, "the shift.md template stays under 3 KB");
  for (const phrase of ["refresh-due", "archive"]) {
    assert.ok(template.includes(phrase), `the shift.md template must run ${phrase}`);
  }
  assert.ok(template.includes('hôm nay log/actions.md chưa có "Báo cáo cuối ca"'), "## Cuối ca still checks today's log");
});

test("Social Listening 1.2.0 runs a paper radar on arXiv, Hugging Face Daily Papers and GitHub", () => {
  const worker = parse(read("worker.yaml"));
  assert.ok(worker.capabilities?.includes("network"), "the paper radar needs the network capability");
  assert.ok(worker.skills.includes("listen-papers") && worker.playbooks.includes("listen-papers"), "listen-papers is carried as a skill and a playbook");
  for (const agent of worker.agents) assert.ok(agent.skills.includes("listen-papers"), `${agent.key} carries listen-papers`);
  read("skills/listen-papers/benchmark.yml");

  const papers = read("skills/listen-papers/SKILL.md");
  for (const phrase of ["papers-fetch", "papers-rank", "export.arxiv.org", "huggingface.co/api/daily_papers", "api.github.com/search/repositories",
    "github.com/trending", "## Lab theo dõi", "add-insight"]) {
    assert.ok(papers.includes(phrase), `listen-papers must say ${phrase}`);
  }
  const helper = read("skills/listening-helper/SKILL.md");
  for (const phrase of ["papers-fetch", "papers-rank", "AbortSignal.timeout"]) {
    assert.ok(helper.includes(phrase), `the helper must have ${phrase}`);
  }
  assert.ok(read("skills/digest/SKILL.md").includes("Paper mới"), "the digest has a Paper mới section");
  assert.ok(read("skills/listening-onboarding/SKILL.md").includes("## Lab theo dõi"), "onboarding offers ## Lab theo dõi");
  assert.ok(read("souls/listener.md").includes("listen-papers"), "the soul names listen-papers");

  const shift = read("skills/listening-shift/SKILL.md");
  const template = shift.match(/## Template `shift\.md`\n```\n([\s\S]*?)\n```/)[1];
  assert.ok(Buffer.byteLength(template) < 3000, "the shift.md template stays under 3 KB");
  assert.ok(template.includes("listen-papers"), "the shift runs listen-papers");
  assert.ok(template.includes('hôm nay log/actions.md chưa có "Báo cáo cuối ca"'), "## Cuối ca still checks today's log");
});

test("Social Listening 1.2.0 checks a paper or repo is trustworthy before telling the user", () => {
  const papers = read("skills/listen-papers/SKILL.md");
  for (const phrase of ["papers-vet", "tin được", "chưa rõ", "đáng ngờ", "trust_reasons", "cr v9"]) {
    assert.ok(papers.includes(phrase), `listen-papers must say ${phrase}`);
  }
  assert.match(papers, /\*\*Never:\*\*[\s\S]*(install|cài|run|chạy)/i, "listen-papers never tells the user to install or run anything from a repo");
  const helper = read("skills/listening-helper/SKILL.md");
  for (const phrase of ["papers-vet", "api.github.com/repos/", "api.github.com/users/"]) {
    assert.ok(helper.includes(phrase), `the helper must have ${phrase}`);
  }
  assert.ok(read("skills/digest/SKILL.md").includes("chưa rõ"), "the digest labels a chưa rõ item from a followed lab");

  const shift = read("skills/listening-shift/SKILL.md");
  const template = shift.match(/## Template `shift\.md`\n```\n([\s\S]*?)\n```/)[1];
  assert.ok(Buffer.byteLength(template) < 3000, "the shift.md template stays under 3 KB");
  assert.ok(template.indexOf("listen-papers") > -1 && template.indexOf("listen-papers") < template.indexOf("digest/<yyyymmdd>-daily.md"),
    "listen-papers runs before the daily digest, so today's papers reach it");
  assert.ok(template.includes("một việc nhỏ trong GO"), "the template still says to do one small job inside the GO");
});

test("Social Listening 1.3.0 lays out a report with the required parts, deadlines in Vietnam time and a ring by area", () => {
  const skill = read("skills/listening-html-report/SKILL.md");
  const html = skill.match(/```html\n([\s\S]*?)\n```/)[1];
  assert.ok(Buffer.byteLength(html) < 12000, "the template stays under 12 KB so the bot fills it reliably");
  assert.ok(html.includes("--act:#760009"), "the template uses the chosen palette");

  for (const part of ['class="card ask"', 'class="kpis"', "Điều ít người biết", "Paper mới", "Lịch hạn", "Dự kiến", "Có gì mới", "Theo mảng", "Nguồn"]) {
    assert.ok(html.includes(part), `the template has ${part}`);
  }
  assert.ok(!/fixed order/i.test(skill), "the model chooses which parts and order fit the question");
  assert.ok(skill.includes("Mảng theo dõi"), "the ring groups by the areas in mission.md ## Mảng theo dõi");
  assert.ok(skill.includes("deadline_vn"), "deadlines show Vietnam time next to the organizer's zone");

  assert.match(html, /class="row \{\{row_class\}\}"[\s\S]*?class="bar"><i style="width:\{\{bar_pct\}\}%"/, "a deadline row is a bar whose width is the days left");
  assert.ok(html.includes('class="row past"') && html.includes("chỉ còn tham dự"), "an event whose submission date has passed is shown as attend-only");
  assert.match(html, /<details><summary>[^<]+<\/summary><blockquote>/, "quotes fold away with details, no script");
  assert.match(html, /<a href="\{\{item_url\}\}">\{\{item_domain\}\}<\/a>/, "a link shows the site name and keeps the full URL in href");
  assert.ok(html.includes('content:" (" attr(href) ")"'), "printing shows every full URL");
  assert.ok(html.includes("@media (max-width:640px)"), "the template has a phone layout");
  assert.ok(/stroke-dasharray="\{\{seg1\}\} 377"/.test(html), "the area chart is an inline SVG ring");
  assert.equal((html.match(/stroke-dasharray="\{\{seg\d\}\} 377"/g) ?? []).length, 5, "the ring has 5 segments so 5 areas fit");

  for (const phrase of ["/ 120", "≤ 30", "chỉ còn tham dự", "tên miền", "377", "Cần bạn"]) {
    assert.ok(skill.includes(phrase), `listening-html-report must explain ${phrase}`);
  }
  assert.ok(/không (được )?tính|never count/i.test(skill), "listening-html-report says an attend-only event is not counted as a deadline still open");
});

test("Social Listening 1.3.0 closes onboarding after a first job, sends the calendar as HTML, and never counts an attend-only event", () => {
  const onboarding = read("skills/listening-onboarding/SKILL.md");
  assert.match(onboarding, /first message is a job[\s\S]{0,600}GO/i, "onboarding: a first message that is a job still ends with the GO question once the job is done");
  for (const phrase of ["## Nhịp báo tin", "## Lab theo dõi", "đủ cả ba"]) {
    assert.ok(onboarding.includes(phrase), `onboarding still asks ${phrase}`);
  }
  assert.ok(/Đã hỏi GO/.test(onboarding), "onboarding logs that it asked for the GO, so it is asked once");

  const first = read("skills/listening-first-report/SKILL.md");
  const message = first.split("### Message")[1].split("###")[0];
  assert.match(message, /GO already in `employee\.md`[^\n]*(skip|leave out|do not ask)/i, "the first report skips the daily question when a GO exists");
  assert.ok(message.includes("đủ cả ba") && message.includes("Lab theo dõi"), "the first report asks the same cadence and labs question as onboarding");

  const external = read("skills/listen-external/SKILL.md");
  assert.match(external, /calendar\/<yyyymmdd>\.html/, "listen-external ends an events or deadlines request with the calendar HTML");
  assert.ok(external.includes("opportunities") && external.includes("attach_file"), "listen-external hands the calendar to opportunities and attaches it");

  for (const name of ["opportunities", "digest", "listening-first-report"]) {
    const text = read("skills", name, "SKILL.md");
    for (const phrase of ["can_submit", "chỉ còn tham dự"]) {
      assert.ok(text.includes(phrase), `${name} must say ${phrase}`);
    }
  }
  assert.ok(read("skills/opportunities/SKILL.md").includes("open_to_submit"), "opportunities counts open deadlines with open_to_submit");
});

test("Social Listening 1.3.0 sweeps labs and conferences from the sources map every week", () => {
  const opportunities = read("skills/opportunities/SKILL.md");
  for (const phrase of ["cr.mjs sources", "sweep_due", "sweep-done", "40 page reads", "deadline_tz", "deadline_vn", "AoE", "dự kiến",
    "an aggregator gives names only, never a date"]) {
    assert.ok(opportunities.includes(phrase), `opportunities must say ${phrase}`);
  }
  const bench = parse(read("skills/opportunities/benchmark.yml"));
  assert.ok(bench.cases.some((item) => item.id === "weekly-sweep"), "opportunities benchmark has a weekly-sweep case");

  const onboarding = read("skills/listening-onboarding/SKILL.md");
  assert.ok(onboarding.includes("## Mảng theo dõi"), "onboarding records the areas to follow");
  for (const label of ["AI", "Quantum", "Cyber Security", "Physical AI", "Agentic AI"]) {
    assert.ok(onboarding.includes(label), `onboarding suggests ${label}`);
  }
  assert.ok(onboarding.includes("cr.mjs sources"), "onboarding takes the suggested areas from the sources map");

  const external = read("skills/listen-external/SKILL.md");
  assert.ok(external.includes("cr.mjs sources"), "listen-external reads lab pages from the sources map");
  assert.match(external, /industry[\s\S]{0,300}university[\s\S]{0,300}(search|EXA_SEARCH)/i, "listen-external reads industry labs, then university labs, then searches");
  assert.ok(external.includes("source-add"), "listen-external adds a new lab only through source-add");

  assert.ok(read("skills/listening-shift/SKILL.md").includes("sweep_due"), "the shift runs the weekly sweep when it is due");
  assert.ok(read("souls/listener.md").includes("40 page reads"), "the soul gives the weekly sweep its own budget");
});
