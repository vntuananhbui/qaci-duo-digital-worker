import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

// Invariant checks for Social Listening: keep these tied to real safety, data-integrity, and
// contract guarantees rather than exact wording or layout phrasing so prose can stay concise.
const dir = "workers/social-listening";
const read = (...parts) => readFileSync(join(dir, ...parts), "utf8");
const worker = () => parse(read("worker.yaml"));

test("release, helper version and no stale cr versions", () => {
  assert.equal(worker().release, "1.5.0");
  assert.match(read("worker.yaml"), /const VERSION = "cr v10"/);

  const walk = (rel) => readdirSync(join(dir, rel), { withFileTypes: true })
    .flatMap((entry) => (entry.isDirectory() ? walk(join(rel, entry.name)) : [join(rel, entry.name)]));
  for (const file of walk("")) {
    const text = readFileSync(join(dir, file), "utf8");
    for (const stale of ["cr v7", "cr v8", "cr v9"]) {
      assert.ok(!text.includes(stale), `${file} still mentions stale ${stale}`);
    }
  }
});

test("heartbeat, shift template and idempotency invariants", () => {
  const heartbeat = worker().routines.find((r) => r.key === "heartbeat");
  for (const needle of ["shift-summary", "Đã làm", "Tiếp theo", "Cần bạn", "Nhịp báo tin", "NOTHING NEW"]) {
    assert.ok(heartbeat.prompt.includes(needle), `heartbeat prompt must mention ${needle}`);
  }

  const shift = read("skills/listening-shift/SKILL.md");
  const match = shift.match(/## Template `shift\.md`\n```\n([\s\S]*?)\n```/);
  assert.ok(match, "listening-shift holds the shift.md template");
  const template = match[1];
  assert.ok(Buffer.byteLength(template) < 3000, "shift.md template stays under 3 KB");
  for (const needle of ["shift-summary", "NOTHING NEW", "Nhịp báo tin", "refresh-due", "archive", "sweep_due", "listen-papers", "cr.mjs state", ".html"]) {
    assert.ok(template.includes(needle), `shift.md template must mention ${needle}`);
  }
  assert.ok(template.indexOf("listen-papers") < template.indexOf("digest/<yyyymmdd>-daily.md"), "listen-papers runs before daily digest");
});

test("HTML reports delegate to cr.mjs render-report without scripts", () => {
  const w = worker();
  assert.ok(w.skills.includes("listening-html-report"));
  for (const agent of w.agents) assert.ok(agent.skills.includes("listening-html-report"));

  const skill = read("skills/listening-html-report/SKILL.md");
  assert.ok(Buffer.byteLength(skill) < 8000, "listening-html-report stays concise");
  for (const needle of ["render-report", "attach_file", "chưa xác minh", "deadline_vn", "chỉ còn tham dự", "can_submit"]) {
    assert.ok(skill.includes(needle), `listening-html-report must mention ${needle}`);
  }
  assert.ok(!/fixed order/i.test(skill), "report section order stays flexible");

  const helper = read("skills/listening-helper/SKILL.md");
  for (const needle of ["function renderReport", "--act:#760009", "chỉ còn tham dự", "@media (max-width:640px)", "@media print"]) {
    assert.ok(helper.includes(needle), `cr.mjs renderReport must include ${needle}`);
  }

  for (const name of ["digest", "research-question", "opportunities", "listening-first-report"]) {
    assert.ok(read("skills", name, "SKILL.md").includes("listening-html-report"), `${name} uses listening-html-report`);
  }
  assert.ok(read("souls/listener.md").includes("listening-html-report"));
});

test("deadline verification, attend-only separation and weekly sweep invariants", () => {
  const external = read("skills/listen-external/SKILL.md");
  for (const needle of ["maxAgeHours: 0", "statuses", "deadline_quote", "refresh-due", "source_channels", "little_known", "little_known_check", "source-add", "calendar/<yyyymmdd>.html"]) {
    assert.ok(external.includes(needle), `listen-external must mention ${needle}`);
  }

  const opps = read("skills/opportunities/SKILL.md");
  for (const needle of ["cr.mjs sources", "sweep_due", "sweep-done", "40 page reads", "deadline_tz", "deadline_vn", "open_to_submit", "can_submit", "chỉ còn tham dự", "archive", "refresh-due", "dự kiến"]) {
    assert.ok(opps.includes(needle), `opportunities must mention ${needle}`);
  }
  assert.match(opps, /aggregator.*never a date/i);
  assert.ok(read("souls/listener.md").includes("40 page reads"));

  for (const name of ["digest", "listening-first-report"]) {
    const text = read("skills", name, "SKILL.md");
    assert.ok(text.includes("can_submit") && text.includes("chỉ còn tham dự"), `${name} separates attend-only items`);
  }
});

test("paper radar invariants and safety", () => {
  const w = worker();
  assert.ok(w.capabilities?.includes("network"));
  assert.ok(w.skills.includes("listen-papers") && w.playbooks.includes("listen-papers"));

  const papers = read("skills/listen-papers/SKILL.md");
  for (const needle of ["papers-fetch", "papers-rank", "papers-vet", "tin được", "chưa rõ", "đáng ngờ", "trust_reasons", "cr v10"]) {
    assert.ok(papers.includes(needle), `listen-papers must mention ${needle}`);
  }
  assert.match(papers, /\*\*Never:\*\*[\s\S]*(install|cài|run|chạy)/i, "never tell owner to install/run repo code");

  const helper = read("skills/listening-helper/SKILL.md");
  for (const needle of ["papers-fetch", "papers-rank", "papers-vet", "AbortSignal.timeout", "add-insights", "upsert-opportunities", "mark-reminded"]) {
    assert.ok(helper.includes(needle), `cr.mjs must include ${needle}`);
  }
});

test("onboarding asks GO, cadence and areas once", () => {
  const onboarding = read("skills/listening-onboarding/SKILL.md");
  for (const needle of ["## Nhịp báo tin", "## Lab theo dõi", "## Mảng theo dõi", "đủ cả ba", "chỉ 17:00", "chỉ khi có deadline", "asked_go", "cr.mjs sources"]) {
    assert.ok(onboarding.includes(needle), `onboarding must mention ${needle}`);
  }
  assert.match(onboarding, /first message is a (?:specific )?job[\s\S]{0,600}GO/i);

  const first = read("skills/listening-first-report/SKILL.md");
  assert.match(first, /skip if a GO already exists/i);
});

test("content creation asks video or image and news-image delegates to cr.mjs render-card", () => {
  const w = worker();
  assert.ok(w.skills.includes("listening-news-image") && w.playbooks.includes("listening-news-image"));
  assert.ok(read("BRIEF.md").includes("video hay ảnh"));
  assert.ok(read("souls/listener.md").includes("video hay ảnh"));

  const img = read("skills/listening-news-image/SKILL.md");
  for (const needle of ["video hay ảnh", "render-card", "#F37021", "QACI", "generate_image", "attach_file"]) {
    assert.ok(img.includes(needle), `listening-news-image must mention ${needle}`);
  }
  assert.ok(read("skills/listening-helper/SKILL.md").includes("function renderCard"));
});

test("listen-social searches X via Exa and labels verification status", () => {
  const w = worker();
  assert.ok(w.skills.includes("listen-social") && w.playbooks.includes("listen-social"));
  assert.ok(read("BRIEF.md").includes("listen-social"));
  assert.ok(read("souls/listener.md").includes("listen-social"));
  assert.ok(read("skills/listening-shift/SKILL.md").includes("listen-social"));

  const social = read("skills/listen-social/SKILL.md");
  for (const needle of ["social_accounts", "x.com", "reddit.com", "news.ycombinator.com", "1 nguồn (chưa kiểm chứng)", "nhiều người tái lập", "bị bác bỏ", "xác nhận chính thức", "social_done"]) {
    assert.ok(social.includes(needle), `listen-social must mention ${needle}`);
  }
});

test("match-qaci-context carries qaci-kb-search, recommends safely, and never leaks internal data", () => {
  const w = worker();
  assert.ok(w.skills.includes("qaci-kb-search"), "carries shared qaci-kb-search");
  assert.ok(w.skills.includes("match-qaci-context") && w.playbooks.includes("match-qaci-context"));
  assert.ok(read("BRIEF.md").includes("match-qaci-context"));
  assert.ok(read("souls/listener.md").includes("match-qaci-context"));

  const m = read("skills/match-qaci-context/SKILL.md");
  for (const needle of ["qaci-kb-search", "kb_experts", "kb_internal_overlap", "project_manager", "type='research'", "Chưa bật QACI Knowledge Base"]) {
    assert.ok(m.includes(needle), `match-qaci-context must mention ${needle}`);
  }
  assert.match(m, /\*\*Never:\*\*[\s\S]*(listening-news-image|insights\/)/i, "never leak internal KB data into public cards or share folder");
});
