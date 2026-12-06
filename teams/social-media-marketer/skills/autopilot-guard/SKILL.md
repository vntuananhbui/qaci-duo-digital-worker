---
name: autopilot-guard
title: Autopilot guard - gate, limits and file check
description: Install gate, can-act, lint-post and validate.
triggers: autopilot gate, can act, limits check, validate marketing files, stop the campaign, promotion check
tags: marketing, social-media, automation, safety
license: Unspecified
author: QACI Duo
---

# Autopilot guard - gate, limits and file check

Part of the worker's control scripts (version 4): small Node files in `marketing/scripts/` that the bot saves once from these skills and then only runs. They decide, by code, what must not depend on judgment. No network, no packages: Node 20 or later.

## When to use

- At the start of every morning, evening and weekly run (`gate`), before every post, reply or group post (`can-act`), and whenever data looks wrong (`validate`).
- **Not for** the heartbeat beat: that is `tick` in `autopilot-heartbeat`.

## Requires

These skills must be installed first: `autopilot-core`. `node marketing/scripts/cli.mjs doctor` shows what is missing.

## Install (once per worker folder)

1. Run the check below. If it prints `ĐẠT`, stop here: the files are already installed and correct.
2. Otherwise save each code block under "Files" **exactly as written** to the path in its heading. Do not reformat, shorten or "fix" anything. Only a file reported as wrong or missing needs saving again.
3. Run the check again. It must print `ĐẠT`. A file that still fails was copied wrongly: save it again. Never run a file that fails the check and never edit one by hand.

```bash
node -e "const c=require('crypto'),f=require('fs');const w={'validate.mjs':'1f1421dde101df675a4c7a8bdd8e9836e16c74488502f61f8106d4b7e2d1e6ad','lint.mjs':'036c70537b33abbe74df7c0ccb225f225be23fded75d789874efb1ef7edb9d6c','gate.mjs':'644615f9bfb42c1cee5c0e5b76909b554413a18d8576c6b12cf507ef4780d842','init.mjs':'fd6b5b85470c936fee2d70a9f0e6cff6bf17a4addf65c1342422b888c7505627'};let bad=0;for(const [n,h] of Object.entries(w)){let g=null;try{g=c.createHash('sha256').update(f.readFileSync('marketing/scripts/'+n,'utf8').trimEnd()+'\n').digest('hex')}catch(e){}if(g!==h){console.log('SAI HOẶC THIẾU',n);bad=1}}console.log(bad?'KHÔNG ĐẠT':'ĐẠT');process.exit(bad)"
```

## Commands

Run from your `workerFilesFolder` (cd into it first): `node marketing/scripts/cli.mjs <command>`. Output is JSON unless noted. Exit codes tell you what to do next.

| Command | Use | Exit codes |
|---|---|---|
| `gate <campaign>` | First step of every non-heartbeat run: may it go on, or must the campaign stop? Also lists usable accounts and whether you may ask to raise the tier | 0 go on, 2 skip / stop / halt (read `decision`) |
| `can-act <campaign> --account A --type T` | Before any outward action. Types: `publish_post`, `reply_comment`, `group_post`, `comment_on_post`, `hide_spam_comment`. Flags: `--approved` (the owner approved this exact text), `--prompted` (the owner told you to post it in the group; for a group post it counts as the approval), `--simple` (a plain thank-you or FAQ reply: uses `autonomy.per_action.reply_comment_simple`), `--format video`, `--group-limit N` (a cap the owner gave; without it `limits.group_posts_per_group_per_week` applies, default 1). Reply limits are `limits.replies_per_day` per account or `default`. Checks the tier, the posts per day and week, the gap between posts, reply limits and locks | 0 allowed, 3 not allowed (read `reason`, `wait_minutes`) |
| `lint-post <campaign> --post P` | Before publishing: checks the draft or approved text for leftover `[Owner fills]`, forbidden keywords (`forbidden_keywords` in campaign.yaml), news or paper posts without sources, claims without a url and a verbatim quote, and secrets. Does not replace fact-check | 0 clean, 3 problems (read `problems`) |
| `validate [root]` | Check the files; text output. Errors halt the gate; warnings (unknown event kinds, a missing optional field, a stale SUMMARY) do not | 0 ok, 1 errors |

## Procedure

1. `gate`. `decision` is `halt`: stop, tell the owner once, repair nothing. `stop`: write `state.json` as stopped with the given reason, switch off the routines listed in `disable_routines` with `manage_routine`, tell the owner once. `skip`: end the run. `run`: go on; if `reload_campaign` is true read `campaign.yaml` again. Switch the shared routines off only when no other campaign in `marketing/INDEX.md` is still active.
2. Before every post: `lint-post`. Before every outward action: `can-act`, then `idem` (from `autopilot-core`). Do the action only when both allow it. Afterwards append the rows to `actions.jsonl` and `posts.jsonl`.
3. Evening run: `rollup` (from `autopilot-report`), then `validate`.

## Guardrails

**Never**
- Run a file that fails its check, edit a script, or write a script of your own to get around a refusal.
- Put a password, token or code into a file or a command line.
- Treat the exit code or `reason` as advice: a refusal means do not do it. `promotion.action` is `ask_user` at most, and only the owner raises a tier.

## Files

### marketing/scripts/validate.mjs

```js
// Kiểm cấu trúc thư mục marketing/. Lỗi => thoát 1 (Gate dừng và báo, KHÔNG tự sửa dữ liệu). Cảnh báo => thoát 0.
// Dùng: node scripts/cli.mjs validate [đường-dẫn-marketing]   (hoặc chạy trực tiếp file này)
import { readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readHeartbeat, everyMs } from "./heartbeat-config.mjs";
import { dirs, has, ISO, jsonl, listOf, read, scalar, SECRET, topKeys } from "./lib.mjs";

export const SCHEMA = 1;
let errors = [], warns = [];
const err = (m) => errors.push(m), warn = (m) => warns.push(m);

const POST_EV = new Set(["planned","drafted","awaiting_approval","approved","scheduled","video_requested","video_ready","published","measured","blocked","failed","skipped","deleted"]);
const RESULT = new Set(["ok","failed","skipped_duplicate","blocked_by_policy"]);
const WINDOW = new Set(["2h","24h","72h","7d"]);
const SOURCE = new Set(["api","browser","manual"]);
const KIND = new Set(["assumption","choice","policy","escalation","user_instruction","campaign_modified","tier"]);
const CLASS = new Set(["question","praise","complaint","spam","other"]);
const ISTATUS = new Set(["new","drafted","replied","escalated","ignored","hidden"]);
const OUTWARD = new Set(["publish_post","reply_comment","comment_on_post","group_post","hide_spam_comment"]);
// Các loại NÀY được phép lặp lại với cùng target theo đúng thiết kế (checklist/news-scan/explore lặp theo chu kỳ
// "every" của chúng, nhắc owner theo cooldown riêng) — không phải idem.mjs/can-act gác, nên không tính là "làm đôi".
const RECURRING = new Set(["heartbeat_item","nudge_owner"]);

function need(obj, keys, where) { for (const k of keys) if (!(k in obj)) err(`${where}: thiếu trường "${k}"`); }
function when(v, where, field = "ts") { if (typeof v !== "string" || !ISO.test(v)) err(`${where}: ${field} không phải ISO 8601 có offset (${v})`); }

export function validateRoot(rootArg) {
  errors = []; warns = [];
  const root = resolve(rootArg);
  // --- INDEX
  const idx = join(root, "INDEX.md");
  if (!has(idx)) err("thiếu INDEX.md (file tổng)");
  else {
    const t = read(idx);
    if (!/schema_version:\s*1/.test(t)) err("INDEX.md: thiếu schema_version: 1");
    if (Buffer.byteLength(t) > 6144) warn("INDEX.md > 6 KB: rút gọn, đẩy chi tiết xuống file con");
  }
  if (!has(join(root, "brand/BRIEF.md"))) err("thiếu brand/BRIEF.md");
  if (has(join(root, "heartbeat.md"))) {
    const hb = readHeartbeat(root);
    for (const p of hb.problems) err(`heartbeat.md: ${p}`);
    for (const w of hb.warnings) warn(`heartbeat.md: ${w}`);
    if (![15, 30, 60, 120, 180, 240].includes(hb.interval_minutes)) warn(`heartbeat.md: interval_minutes=${hb.interval_minutes} lạ (nên 30, 60 hoặc 120)`);
    if (hb.interval_minutes < 15) err("heartbeat.md: interval_minutes < 15 là quá dày");
    if (typeof hb.enabled !== "boolean") err("heartbeat.md: enabled phải là true/false");
    if (!["all", "scheduled_only", "none"].includes(hb.quiet_hours.act)) err("heartbeat.md: quiet_hours.act phải là all, scheduled_only hoặc none");
    for (const it of hb.items) if (it.every && everyMs(it.every) != null && everyMs(it.every) < 15 * 60_000) err(`heartbeat.md: việc ${it.id} chạy dày hơn 15 phút`);
  }

  // --- accounts
  const accounts = new Set();
  for (const a of dirs(join(root, "accounts"))) {
    accounts.add(a);
    const f = join(root, "accounts", a, "account.yaml");
    if (!has(f)) { err(`accounts/${a}: thiếu account.yaml`); continue; }
    const t = read(f), k = topKeys(t);
    for (const key of ["schema_version","id","platform","kind","identity","methods","status"]) if (!k.has(key)) err(`accounts/${a}/account.yaml: thiếu "${key}"`);
    if (scalar(t, "id") !== a) err(`accounts/${a}/account.yaml: id không khớp tên thư mục`);
    if (["group","profile"].includes(scalar(t, "kind")) && scalar(t, "owner_ack") === "null") warn(`accounts/${a}: kind=${scalar(t,"kind")} nhưng chưa có owner_ack`);
    if (SECRET.test(t)) err(`accounts/${a}/account.yaml: có chuỗi giống bí mật`);
    const lf = join(root, "accounts", a, "learnings.md");
    if (has(lf)) {
      const ids = new Set();
      for (const sec of read(lf).split(/^## /m).slice(1)) {
        const id = sec.match(/^(L-\d+)/)?.[1]; if (!id) { warn(`accounts/${a}/learnings.md: mục không bắt đầu bằng "L-<số>"`); continue; }
        if (ids.has(id)) warn(`accounts/${a}/learnings.md: trùng ${id}`); ids.add(id);
        const t = sec.replace(/\*/g, "");
        if (!/Trạng thái:\s*(giả thuyết|đã xác nhận|hết hạn)/i.test(t)) warn(`accounts/${a}/learnings.md ${id}: thiếu "Trạng thái:"`);
        if (!/confidence:\s*(low|medium|high)/i.test(t)) warn(`accounts/${a}/learnings.md ${id}: thiếu "confidence: low|medium|high"`);
        if (!/Bằng chứng:/i.test(t)) warn(`accounts/${a}/learnings.md ${id}: thiếu "Bằng chứng:"`);
        if (!/Hết hạn:\s*\d{4}-\d{2}-\d{2}/i.test(t)) warn(`accounts/${a}/learnings.md ${id}: thiếu "Hết hạn: YYYY-MM-DD"`);
      }
    }
    const kd = jsonl(join(root, "accounts", a, "kpi_daily.jsonl")); errors.push(...kd.errors);
    let prev = null;
    for (const r of kd.rows) {
      const w = `accounts/${a}/kpi_daily ${r.date}`;
      need(r, ["v","date","account","followers","followers_net"], w);
      if (r.account !== a) err(`${w}: account sai`);
      if (prev && r.followers_net != null && r.followers !== prev + r.followers_net) err(`${w}: followers (${r.followers}) ≠ hôm trước (${prev}) + followers_net (${r.followers_net})`);
      prev = r.followers;
    }
  }

  // --- campaigns
  for (const c of dirs(join(root, "campaigns"))) {
    const base = join(root, "campaigns", c), W = `campaigns/${c}`;
    const cy = join(base, "campaign.yaml");
    if (!has(cy)) { err(`${W}: thiếu campaign.yaml`); continue; }
    const t = read(cy), k = topKeys(t);
    for (const key of ["schema_version","rev","id","status","timezone","starts_at","ends_at","goal","accounts","kpis","autonomy","limits","budget","stop_when","routines"]) if (!k.has(key)) err(`${W}/campaign.yaml: thiếu "${key}"`);
    if (scalar(t, "id") !== c) err(`${W}/campaign.yaml: id không khớp tên thư mục`);
    if (SECRET.test(t)) err(`${W}/campaign.yaml: có chuỗi giống bí mật`);
    const accs = listOf(t, "accounts");
    for (const a of accs) if (!accounts.has(a)) err(`${W}: account "${a}" không có trong accounts/`);
    const share = [...t.matchAll(/\{\s*id:\s*[\w-]+,\s*share:\s*([\d.]+)\s*\}/g)].reduce((s, m) => s + Number(m[1]), 0);
    if (share && Math.abs(share - 1) > 0.001) err(`${W}: tổng share của pillar = ${share}, phải bằng 1`);

    let st = null;
    try { st = JSON.parse(read(join(base, "state.json"))); } catch (e) { err(`${W}/state.json: ${e.message}`); }
    if (st) {
      need(st, ["schema_version","campaign","rev_seen","status","tier","accounts","counters","updated_at"], `${W}/state.json`);
      if (st.campaign !== c) err(`${W}/state.json: campaign sai`);
      if (String(st.rev_seen) !== scalar(t, "rev")) warn(`${W}: state.rev_seen (${st.rev_seen}) ≠ campaign.rev (${scalar(t, "rev")}): Gate cần đọc lại RUNBOOK/campaign`);
      if (!["draft","active","paused","completed","stopped"].includes(st.status)) err(`${W}/state.json: status lạ (${st.status})`);
      if (st.status === "stopped" && !st.stopped) err(`${W}/state.json: stopped nhưng thiếu lý do`);
    }
    for (const f of ["SUMMARY.md","NEXT.md","RUNBOOK.md"]) if (!has(join(base, f))) err(`${W}: thiếu ${f}`);

    const BSTAT = new Set(["new", "picked", "used", "dropped", "superseded"]);
    const backlog = jsonl(join(base, "backlog.jsonl")); errors.push(...backlog.errors);
    { // đọc gọn: research một file mỗi ngày; INDEX tối đa 30 dòng; file nhật ký quá dài thì nhắc dọn
      const rdir = join(base, "research");
      if (has(rdir)) { const files = readdirSync(rdir).filter((f) => f.endsWith(".md") && f !== "INDEX.md"); if (files.length > 60) warn(`${W}/research: ${files.length} ghi chú (quá 60): gộp theo tháng`);
        const ri = join(rdir, "INDEX.md"); if (has(ri) && read(ri).split("\n").filter((l) => /^\s*[-|*]/.test(l)).length > 30) warn(`${W}/research/INDEX.md: quá 30 dòng: giữ 30 ngày gần nhất`); }
      for (const f of ["actions.jsonl", "inbox.jsonl", "metrics.jsonl", "backlog.jsonl", "posts.jsonl"]) { const p = join(base, f); if (has(p) && read(p).split("\n").length > 2000) warn(`${W}/${f}: quá 2000 dòng: cần lưu trữ bớt`); }
      const sm = join(base, "SUMMARY.md"); if (has(sm) && read(sm).length > 4096) warn(`${W}/SUMMARY.md: quá 4 KB: tóm gọn lại`); }
    { const seen = new Map(), norm = (t) => String(t ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
      backlog.rows.forEach((b, i) => { const k = norm(b.topic), prev = seen.get(k); if (k && prev && prev.id !== b.idea_id) warn(`${W}/backlog.jsonl:${i + 1}: ý tưởng ${b.idea_id} trùng chủ đề với ${prev.id} (dòng ${prev.line})`); else if (k && !prev) seen.set(k, { id: b.idea_id, line: i + 1 }); }); }
    backlog.rows.forEach((b, i) => { const w = `${W}/backlog.jsonl:${i + 1}`; need(b, ["ts", "idea_id", "topic", "status"], w); when(b.ts, w);
      if (!BSTAT.has(b.status)) warn(`${w}: status lạ "${b.status}"`); if (b.score != null && !(b.score >= 0 && b.score <= 1)) warn(`${w}: score ngoài 0..1`);
      if (b.research_path && !has(join(base, b.research_path))) warn(`${w}: thiếu file research ${b.research_path}`); });
    const L = (n) => { const r = jsonl(join(base, n)); errors.push(...r.errors); return r.rows; };
    const posts = L("posts.jsonl"), actions = L("actions.jsonl"), metrics = L("metrics.jsonl"), inbox = L("inbox.jsonl"), exps = L("experiments.jsonl"), decs = L("decisions.jsonl"), usage = L("usage.jsonl");

    const postIds = new Set(posts.map((p) => p.post_id)), last = new Map(), published = new Set();
    posts.forEach((p, i) => {
      const w = `${W}/posts.jsonl:${i + 1}`;
      need(p, ["v","ts","post_id","account","event"], w); when(p.ts, w);
      if (!POST_EV.has(p.event)) warn(`${w}: event lạ "${p.event}" (vẫn chạy; nếu cần hãy thêm vào schema)`);
      if (!accounts.has(p.account)) err(`${w}: account "${p.account}" không có`);
      if (p.event === "approved") { need(p, ["approved_by","approved_path","text_sha256"], w); if (p.approved_path && !has(join(base, p.approved_path))) err(`${w}: thiếu file ${p.approved_path}`); }
      if (p.event === "published") { published.add(p.post_id); need(p, ["url","method","action_id"], w); if (!last.get(p.post_id)?.approved && p.method !== "x") { /* kiểm ở dưới */ } }
      const cur = last.get(p.post_id) ?? {}; cur.event = p.event; if (p.event === "approved") cur.approved = true; if (p.event === "video_requested") cur.video = "requested"; if (p.event === "video_ready") cur.video = "ready"; last.set(p.post_id, cur);
    });
    // bài đã đăng phải từng được duyệt (hoặc bậc A2+ cho phép), video phải ready trước khi đăng
    for (const p of posts.filter((x) => x.event === "published")) {
      const evs = posts.filter((x) => x.post_id === p.post_id && x.ts <= p.ts);
      if (!evs.some((x) => x.event === "approved")) err(`${W}: ${p.post_id} đã đăng nhưng không có sự kiện approved trước đó`);
      if (evs.some((x) => x.event === "video_requested") && !evs.some((x) => x.event === "video_ready")) err(`${W}: ${p.post_id} đăng video khi video chưa ready`);
    }

    const okIdem = new Map(), aid = new Set();
    actions.forEach((a, i) => {
      const w = `${W}/actions.jsonl:${i + 1}`;
      need(a, ["v","ts","action_id","idem","account","type","method","tier","result"], w); when(a.ts, w);
      if (aid.has(a.action_id)) err(`${w}: action_id trùng ${a.action_id}`); aid.add(a.action_id);
      if (!RESULT.has(a.result)) err(`${w}: result lạ "${a.result}"`);
      if (!accounts.has(a.account)) err(`${w}: account "${a.account}" không có`);
      if (a.result === "ok" && !RECURRING.has(a.type)) { if (okIdem.has(a.idem)) err(`${w}: idem trùng với ${okIdem.get(a.idem)}: nguy cơ làm đôi`); okIdem.set(a.idem, a.action_id); }
      if (a.result === "skipped_duplicate" && !RECURRING.has(a.type) && !okIdem.has(a.idem)) err(`${w}: skipped_duplicate nhưng chưa có hành động ok cùng idem`);
      if (a.type === "group_post" && !a.instructed_by) err(`${w}: group_post phải có instructed_by (theo prompt của user)`);
      if (a.method === "browser" && a.fallback_from && !a.fallback_reason) err(`${w}: fallback thiếu fallback_reason`);
      if (a.type === "publish_post" && a.result === "ok" && !published.has(a.target)) err(`${w}: ok nhưng posts.jsonl không có published cho ${a.target}`);
    });
    for (const p of posts.filter((x) => x.event === "published")) if (!aid.has(p.action_id)) err(`${W}: ${p.post_id}.published trỏ action_id không tồn tại (${p.action_id})`);

    const seen = new Set();
    metrics.forEach((m, i) => {
      const w = `${W}/metrics.jsonl:${i + 1}`;
      if (m.kind === "account") { need(m, ["measured_at","account","source"], w); when(m.measured_at, w, "measured_at"); if (typeof m.followers !== "number" && m.followers !== null) warn(`${w}: followers phải là số hoặc null`); return; }
      need(m, ["measured_at","post_id","account","window","source"], w); when(m.measured_at, w, "measured_at");
      if (!WINDOW.has(m.window)) warn(`${w}: window lạ "${m.window}"`);
      if (!SOURCE.has(m.source)) warn(`${w}: source lạ "${m.source}"`);
      if (!postIds.has(m.post_id)) err(`${w}: post_id ${m.post_id} không có trong posts.jsonl`);
      const key = `${m.post_id}/${m.window}`; if (seen.has(key)) warn(`${w}: đo trùng ${key} (dòng sau thắng)`); seen.add(key);
      for (const f of ["reach","reactions","comments","shares","saves","clicks","engagements"]) if (m[f] === 0 && m.source === "browser") warn(`${w}: ${f}=0 từ browser, nếu không hiển thị phải là null`);
      const parts = [m.reactions, m.comments, m.shares, m.saves].filter((x) => typeof x === "number");
      if (typeof m.engagements === "number" && parts.length && parts.reduce((s, x) => s + x, 0) !== m.engagements) err(`${w}: engagements (${m.engagements}) ≠ tổng thành phần (${parts.reduce((s, x) => s + x, 0)})`);
      if (typeof m.engagements === "number" && typeof m.reach === "number" && m.reach > 0 && Math.abs(m.engagements / m.reach - m.engagement_rate) > 0.0006) err(`${w}: engagement_rate (${m.engagement_rate}) ≠ engagements/reach (${(m.engagements / m.reach).toFixed(4)})`);
      if (m.reach == null && m.engagement_rate != null) err(`${w}: reach=null thì engagement_rate phải null`);
    });

    inbox.forEach((r, i) => {
      const w = `${W}/inbox.jsonl:${i + 1}`;
      need(r, ["ts","item_id","account","kind","class","status"], w); when(r.ts, w);
      if (!CLASS.has(r.class)) warn(`${w}: class lạ "${r.class}"`); if (!ISTATUS.has(r.status)) warn(`${w}: status lạ "${r.status}"`);
      if (r.injection_suspected && !["ignored", "escalated"].includes(r.status)) err(`${w}: nghi injection nhưng status = ${r.status}`);
      if (r.status === "replied" && !actions.some((a) => a.action_id === r.replied_by && a.result === "ok")) err(`${w}: replied_by không trỏ tới hành động ok`);
    });
    exps.forEach((e, i) => { const w = `${W}/experiments.jsonl:${i + 1}`; need(e, ["id","status"], w);
      if (e.status === "concluded") { if (!e.expires) err(`${w}: concluded phải có expires`); for (const [arm, n] of Object.entries(e.n ?? {})) if (n < e.min_n_per_arm) err(`${w}: kết luận khi nhánh ${arm} mới có ${n} < ${e.min_n_per_arm}`); } });
    const dseen = new Set();
    decs.forEach((d, i) => { const w = `${W}/decisions.jsonl:${i + 1}`; need(d, ["ts","decision_id","kind","summary"], w); for (const k of ["reason","reversible"]) if (!(k in d)) warn(`${w}: thiếu trường "${k}" (nên ghi bằng cli.mjs decision)`); when(d.ts, w);
      if (!KIND.has(d.kind)) warn(`${w}: kind lạ "${d.kind}"`); if (dseen.has(d.decision_id)) err(`${w}: decision_id trùng`); dseen.add(d.decision_id);
      if (d.kind === "user_instruction" && !d.user_quote) err(`${w}: user_instruction phải có user_quote`); });
    usage.forEach((u, i) => { const w = `${W}/usage.jsonl:${i + 1}`; need(u, ["ts","campaign","source"], w); if (!["estimate","ledger"].includes(u.source)) warn(`${w}: source lạ "${u.source}"`); });

    // mọi hành động ra ngoài đều phải có chỗ đứng trong các file khác; secret không được nằm trong bất kỳ file nào
    for (const f of ["posts.jsonl","actions.jsonl","inbox.jsonl","decisions.jsonl"]) if (has(join(base, f)) && SECRET.test(read(join(base, f)))) err(`${W}/${f}: có chuỗi giống bí mật`);

    // SUMMARY phải còn mới so với dữ liệu (cảnh báo, không chặn)
    if (has(join(base, "SUMMARY.md"))) {
      const m = read(join(base, "SUMMARY.md")).match(/as_of:\s*"([^"]+)"/);
      const newest = [...posts, ...actions].map((r) => r.ts).sort().at(-1);
      if (!m) warn(`${W}/SUMMARY.md: thiếu as_of`); else if (newest && m[1] < newest) warn(`${W}/SUMMARY.md: as_of (${m[1]}) cũ hơn dữ liệu mới nhất (${newest}): cần Think-tối tóm tắt lại`);
      if (Buffer.byteLength(read(join(base, "SUMMARY.md"))) > 4096) warn(`${W}/SUMMARY.md > 4 KB`);
    }
  }


  return { errors, warns };
}

export function formatValidation({ errors: e, warns: w }) {
  return [...w.map((x) => "CẢNH BÁO  " + x), ...e.map((x) => "LỖI       " + x), `\n${e.length ? "KHÔNG ĐẠT" : "ĐẠT"}: ${e.length} lỗi, ${w.length} cảnh báo (schema_version ${SCHEMA})`].join("\n");
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = validateRoot(process.argv[2] ?? join(fileURLToPath(new URL(".", import.meta.url)), ".."));
  console.log(formatValidation(r));
  process.exit(r.errors.length ? 1 : 0);
}
```

### marketing/scripts/lint.mjs

```js
// KIỂM NỘI DUNG một bài nháp bằng code trước khi đăng (cổng chỉ kiểm loại hành động và hạn mức, không kiểm chữ).
// Chỉ bắt những điều chắc chắn: còn [Owner fills], từ khoá cấm, bài tin/paper thiếu nguồn, nguồn thiếu trích dẫn, bí mật. Phần còn lại là việc của fact-check và owner.
import { join } from "node:path";
import { has, jsonl, read, SECRET } from "./lib.mjs";
import { parse } from "./miniyaml.mjs";

const NEEDS_CLAIMS = new Set(["news", "paper60"]);
export function lintPost({ root, campaign, post }) {
  const base = join(root, "campaigns", campaign), problems = [], warnings = [];
  const approved = join(base, "approved", `${post}.md`), draft = join(base, "drafts", `${post}.md`);
  const file = has(approved) ? approved : draft;
  if (!has(file)) return { ok: false, post, problems: [`thiếu bản nháp hoặc bản đã duyệt cho ${post}`], warnings };
  const text = read(file), lower = text.toLowerCase(), cfg = parse(read(join(base, "campaign.yaml")));
  const drafted = jsonl(join(base, "posts.jsonl")).rows.find((r) => r.post_id === post && r.event === "drafted");
  if (/\[Owner fills/i.test(text)) problems.push("còn [Owner fills: ...] chưa điền");
  for (const kw of cfg.forbidden_keywords ?? []) if (String(kw).length >= 3 && lower.includes(String(kw).toLowerCase())) problems.push(`có từ khoá cấm: "${kw}"`);
  if (SECRET.test(text)) problems.push("có chuỗi giống bí mật");
  const claimsFile = join(base, "claims", `${post}.json`);
  if (!has(claimsFile)) (NEEDS_CLAIMS.has(drafted?.pillar) ? problems : warnings).push(`chưa có claims/${post}.json (bài ${drafted?.pillar ?? "?"} cần nguồn)`);
  else {
    let claims; try { claims = JSON.parse(read(claimsFile)); } catch { problems.push("claims/${post}.json không đọc được"); }
    const list = Array.isArray(claims) ? claims : claims?.claims;
    if (!Array.isArray(list) || !list.length) warnings.push("claims rỗng");
    else list.forEach((c, i) => { if (!c?.url || !c?.quote) problems.push(`claim #${i + 1} thiếu url hoặc trích dẫn nguyên văn`); });
  }
  const accDir = drafted?.account ? join(root, "accounts", drafted.account, "learnings.md") : null;
  if (drafted?.applied_learnings?.length) for (const id of drafted.applied_learnings) if (!accDir || !has(accDir) || !read(accDir).includes(`## ${id}`)) warnings.push(`applied_learnings trỏ tới bài học không có: ${id}`);
  return { ok: problems.length === 0, post, file: file.replace(root, "").replace(/^\//, ""), problems, warnings };
}
```

### marketing/scripts/gate.mjs

```js
// GATE: bước đầu của MỌI routine. Quyết định bằng code xem lượt này được chạy, phải bỏ qua, hay cả campaign phải dừng.
// Dùng: node scripts/cli.mjs gate <campaign-id> [--now ISO] [--root dir]   (in JSON; thoát 0 nếu run, 2 nếu skip/stop/halt)
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { dayKey, jsonl, monthKey, read, toDate, weekKey } from "./lib.mjs";
import { parse } from "./miniyaml.mjs";
import { validateRoot } from "./validate.mjs";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const load = (root, id) => {
  const b = join(root, "campaigns", id);
  return { base: b, cfg: parse(read(join(b, "campaign.yaml"))), st: JSON.parse(read(join(b, "state.json"))) };
};
const accountUsable = (st, a, now) => {
  const s = st.accounts?.[a]; if (!s) return false;
  return s.state === "ok" && !(s.locked_until && toDate(s.locked_until) > now);
};

export function gate({ root, campaign, now: nowIn = new Date() }) {
  const now = toDate(nowIn);
  const { base, cfg, st } = load(root, campaign);
  const tz = cfg.timezone, out = { campaign, now: now.toISOString(), decision: "run", reasons: [], reload_campaign: false };

  const v = validateRoot(root);
  if (v.errors.length) return { ...out, decision: "halt", reasons: ["validate_failed"], validate_errors: v.errors.slice(0, 10), notify_owner: "once" };
  if (st.status !== "active") return { ...out, decision: "skip", reasons: [`status_${st.status}`] };
  if (now < toDate(cfg.starts_at)) return { ...out, decision: "skip", reasons: ["before_start"] };

  const routines = Object.values(cfg.routines ?? {}).filter(Boolean);
  const stop = (reason, detail) => ({ ...out, decision: "stop", stop: { reason, detail }, reasons: [reason], disable_routines: routines, notify_owner: "once" });

  for (const rule of cfg.stop_when ?? []) {
    if (rule.type === "deadline" && now > toDate(cfg.ends_at)) return stop("deadline", `quá ${cfg.ends_at}`);
    if (rule.type === "incidents_in_row" && (st.counters?.incidents_in_row ?? 0) >= rule.count) return stop("incidents", `${st.counters.incidents_in_row} sự cố liên tiếp`);
    if (rule.type === "all_accounts_locked" && (cfg.accounts ?? []).every((a) => !accountUsable(st, a, now))) return stop("all_accounts_locked", "mọi account đang khoá");
    if (rule.type === "kpi_reached") {
      const k = (cfg.kpis ?? []).find((x) => x.id === rule.kpi);
      if (k?.metric === "followers_net" && typeof k.target?.value === "number") {   // chưa có mục tiêu (null) thì không bao giờ "đạt"
        const rows = jsonl(join(root, "accounts", k.account, "kpi_daily.jsonl")).rows.filter((r) => r.date >= dayKey(cfg.starts_at, tz));
        const net = rows.reduce((s, r) => s + (r.followers_net ?? 0), 0);
        if (net >= k.target.value) return stop("kpi_reached", `${k.id}: +${net} ≥ +${k.target.value}`);
      }
    }
    if (rule.type === "budget_exhausted" && cfg.budget?.usd_per_month != null) {
      const m = monthKey(now, tz);
      const spent = jsonl(join(base, "usage.jsonl")).rows.filter((u) => u.source === "ledger" && String(u.period ?? "").slice(0, 7) === m).reduce((s, u) => s + (u.cost_usd ?? 0), 0);
      if (spent >= cfg.budget.usd_per_month) return stop("budget_exhausted", `$${spent} ≥ $${cfg.budget.usd_per_month} (tháng ${m})`);
    }
  }

  // ngân sách theo ngày: chỉ bỏ qua LƯỢT này, không dừng campaign
  const sameDay = st.counters?.day === dayKey(now, tz);
  const c = sameDay ? st.counters : { turns_today: 0, actions_out_today: 0, tokens_est_today: 0 };
  const b = cfg.budget ?? {};
  if ((b.max_turns_per_day != null && c.turns_today >= b.max_turns_per_day) || (b.max_actions_out_per_day != null && c.actions_out_today >= b.max_actions_out_per_day) || (b.tokens_per_day_est != null && c.tokens_est_today >= b.tokens_per_day_est)) {
    return { ...out, decision: "skip", reasons: ["budget_day"], budget: { turns_today: c.turns_today, actions_out_today: c.actions_out_today, tokens_est_today: c.tokens_est_today } };
  }
  if (String(cfg.rev) !== String(st.rev_seen)) { out.reload_campaign = true; out.reasons.push("rev_changed"); }
  out.accounts_usable = (cfg.accounts ?? []).filter((a) => accountUsable(st, a, now));
  out.accounts_locked = (cfg.accounts ?? []).filter((a) => !accountUsable(st, a, now));
  out.tier = st.tier?.default;
  out.promotion = promotionStatus({ root, campaign, now });
  return out;
}

/** Điều kiện nâng bậc. KHÔNG BAO GIỜ tự nâng: tối đa là "ask_user" (không có mặc định). */
export function promotionStatus({ root, campaign, now: nowIn = new Date() }) {
  const now = toDate(nowIn), { base, cfg, st } = load(root, campaign), p = cfg.autonomy?.promote_when ?? {};
  const since = toDate(st.tier?.since ?? cfg.starts_at), weeks = (now - since) / (7 * 86_400_000);
  const posts = jsonl(join(base, "posts.jsonl")).rows.filter((r) => r.event === "approved" && r.approved_by === "user" && toDate(r.ts) >= since);
  const edits = posts.filter((r) => r.edited).length, rate = posts.length ? edits / posts.length : 0;
  const incidents = (st.counters?.incidents_in_row ?? 0) + jsonl(join(base, "actions.jsonl")).rows.filter((a) => a.type === "channel_locked" && toDate(a.ts) >= since).length;
  const met = { weeks: weeks >= (p.min_weeks_at_tier ?? 2), edit_rate: rate <= (p.max_user_edit_rate ?? 0.2), incidents: incidents <= (p.incidents ?? 0), has_posts: posts.length > 0 };
  const eligible = Object.values(met).every(Boolean);
  return { eligible, met, weeks: Number(weeks.toFixed(2)), edit_rate: rate, incidents, action: eligible ? "ask_user" : "wait", default: null, requires_explicit_user_yes: true };
}

const TYPE_KEY = { publish_post: "publish_post", reply_comment: "reply_comment", group_post: "group_post", comment_on_post: "comment_on_others", hide_spam_comment: "hide_spam_comment" };
const TIER = { A0: 0, A1: 1, A2: 2, A3: 3 };
/** Hạn mức và bậc cho MỘT hành động sắp làm. */
export function canAct({ root, campaign, account, type, now: nowIn = new Date(), hasApproval = false, userPrompted = false, simple = false, format = null, groupLimitOverride = null }) {
  const now = toDate(nowIn), { base, cfg, st } = load(root, campaign), tz = cfg.timezone, lim = cfg.limits ?? {};
  if (!accountUsable(st, account, now)) return { ok: false, reason: "account_locked" };
  const key = type === "reply_comment" && simple ? "reply_comment_simple" : TYPE_KEY[type];
  const tier = cfg.autonomy?.per_action?.[key] ?? cfg.autonomy?.default_tier ?? "A1";
  if (TIER[tier] === 0) return { ok: false, reason: "tier_A0", tier };
  // Với group, chính prompt của owner là sự đồng ý (xem decide.mjs): không đòi thêm một lần duyệt
  const approved = hasApproval || (type === "group_post" && userPrompted);
  if (TIER[tier] === 1 && !approved) return { ok: false, reason: "needs_approval", tier };
  const posts = jsonl(join(base, "posts.jsonl")).rows, actions = jsonl(join(base, "actions.jsonl")).rows;
  const day = dayKey(now, tz), week = weekKey(now, tz);
  const pubs = posts.filter((p) => p.event === "published" && p.account === account);
  const fmtOf = (id) => posts.find((p) => p.post_id === id && p.event === "drafted")?.format;
  if (type === "publish_post" || type === "group_post") {
    const perDay = typeof lim.posts_per_day === "object" ? lim.posts_per_day?.[account] ?? lim.posts_per_day?.default : lim.posts_per_day;
    const dayCap = perDay ?? lim.posts_per_day_max;                        // posts_per_day_max: cách cũ, một số cho mọi account
    if (type === "publish_post" && dayCap != null && pubs.filter((p) => dayKey(p.ts, tz) === day).length >= dayCap) return { ok: false, reason: "posts_per_day", tier };
    const gap = lim.min_gap_minutes ?? 0, lastPub = pubs.map((p) => toDate(p.ts).getTime()).sort((x, y) => y - x)[0];
    if (type === "publish_post" && gap && lastPub && (now.getTime() - lastPub) / 60_000 < gap) return { ok: false, reason: "min_gap", wait_minutes: Math.ceil(gap - (now.getTime() - lastPub) / 60_000), tier };
    const cap = type === "group_post" ? (groupLimitOverride ?? lim.group_posts_per_group_per_week) : lim.posts_per_week?.[account];
    if (cap != null && pubs.filter((p) => weekKey(p.ts, tz) === week).length >= cap) return { ok: false, reason: type === "group_post" ? "group_posts_per_week" : "posts_per_week", tier };
    if (format === "video" && lim.videos_per_week_max != null && posts.filter((p) => p.event === "published" && fmtOf(p.post_id) === "video" && weekKey(p.ts, tz) === week).length >= lim.videos_per_week_max) return { ok: false, reason: "videos_per_week", tier };
  }
  if (type === "reply_comment") {
    const replies = actions.filter((a) => a.type === "reply_comment" && a.result === "ok" && a.account === account);
    const cap = lim.replies_per_day?.[account] ?? lim.replies_per_day?.default;
    if (cap != null && replies.filter((a) => dayKey(a.ts, tz) === day).length >= cap) return { ok: false, reason: "replies_per_day", tier };
    const last = replies.map((a) => toDate(a.ts).getTime()).sort((x, y) => y - x)[0];
    const gap = lim.reply_gap_seconds?.[0] ?? 0;
    if (last && (now.getTime() - last) / 1000 < gap) return { ok: false, reason: "reply_gap", wait_seconds: Math.ceil(gap - (now.getTime() - last) / 1000), tier };
  }
  if (cfg.budget?.max_actions_out_per_day != null && st.counters?.day === day && st.counters.actions_out_today >= cfg.budget.max_actions_out_per_day) return { ok: false, reason: "budget_day", tier };
  return { ok: true, tier };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), arg = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  const root = resolve(arg("--root") ?? join(HERE, ".."));
  const r = gate({ root, campaign: a.find((x) => !x.startsWith("--") && x !== arg("--now") && x !== arg("--root")), now: arg("--now") ?? new Date() });
  console.log(JSON.stringify(r, null, 2));
  process.exit(r.decision === "run" ? 0 : 2);
}
```

### marketing/scripts/init.mjs

```js
// TẠO CAMPAIGN MỘT LẦN: từ một spec JSON nhỏ (những gì bot đã biết sau khi hỏi owner) ghi đủ mọi file đúng chuẩn,
// thay cho việc bot tự viết ~15 file (chậm, dễ sai định dạng). Mặc định draft + A1 cho ĐĂNG BÀI; `start: true` bật active ngay,
// `tier: "A2"` cho tự đăng không hỏi. Trả lời bình luận (reply_comment, reply_comment_simple) luôn mặc định A2 (tự trả lời,
// báo lại sau) cho mọi campaign mới, không phụ thuộc spec.tier — xem autonomy-policy.
// Dùng: node scripts/cli.mjs init <spec.json> [--now ISO]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const REQUIRED = ["campaign_id", "account_id", "page_id", "page_name", "goal_summary", "news_queries"];
const q = (s) => JSON.stringify(String(s ?? ""));
const list = (a) => `[${(a ?? []).map(q).join(", ")}]`;
const isoTz = (d, tz) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(d).map((x) => [x.type, x.value]));
  const local = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second), off = Math.round((local - d.getTime()) / 60_000);
  const pad = (n) => String(Math.floor(Math.abs(n))).padStart(2, "0");
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}${off >= 0 ? "+" : "-"}${pad(off / 60)}:${pad(off % 60)}`;
};

export function initCampaign({ root, spec, now = new Date() }) {
  const miss = REQUIRED.filter((k) => spec[k] == null || (Array.isArray(spec[k]) && !spec[k].length));
  if (miss.length) return { ok: false, error: `spec thiếu: ${miss.join(", ")}` };
  const tz = spec.timezone ?? "Asia/Ho_Chi_Minh", id = spec.campaign_id, acc = spec.account_id;
  const base = join(root, "campaigns", id), accDir = join(root, "accounts", acc);
  if (existsSync(join(base, "campaign.yaml"))) return { ok: false, error: `campaign ${id} đã có; sửa campaign.yaml thay vì init lại` };
  const at = isoTz(now, tz), day = at.slice(0, 10), days = spec.days ?? 14;
  const tier = ["A1", "A2"].includes(spec.tier) ? spec.tier : "A1", status = spec.start ? "active" : "draft";
  const end = isoTz(new Date(now.getTime() + days * 86_400_000), tz).slice(0, 10);
  const ppd = spec.posts_per_day ?? 3, gap = spec.min_gap_minutes ?? 180, fNow = spec.followers_now ?? null;
  const target = spec.target_followers_gain != null && fNow != null ? fNow + spec.target_followers_gain : null;
  const pillars = spec.pillars?.length ? spec.pillars : [{ id: "news", share: 0.4 }, { id: "explained", share: 0.3 }, { id: "community", share: 0.3 }];
  const w = (p, text) => { mkdirSync(join(p, ".."), { recursive: true }); if (!existsSync(p)) writeFileSync(p, text); };
  for (const d of ["brand", `accounts/${acc}`, `campaigns/${id}/drafts`, `campaigns/${id}/approved`, `campaigns/${id}/claims`, `campaigns/${id}/research`, `campaigns/${id}/reports`]) mkdirSync(join(root, d), { recursive: true });

  w(join(root, "brand", "BRIEF.md"), `# Brand brief: ${spec.page_name}\n\n- Audience: ${spec.persona ?? "people who follow the page"}\n- Voice: ${spec.voice ?? "plain, friendly, sourced; Vietnamese"}\n- Pillars: ${pillars.map((p) => p.id).join(", ")}\n- Never: ${(spec.forbidden_topics ?? ["politics"]).join(", ")}\n`);
  w(join(root, "brand", "FACTS.md"), `# FACTS.md: ${spec.page_name}\n\nOnly owner-confirmed company facts go here. None yet.\n`);
  w(join(accDir, "account.yaml"), `schema_version: 1\nid: ${acc}\nplatform: facebook\nkind: page\nhandle_or_url: ${q(spec.page_url ?? `https://www.facebook.com/${spec.page_id}`)}\nidentity: ${q(spec.page_name)}\nowner_ack: null\nmethods: { primary: api, fallback: browser }\napi: { toolkit: "composio.facebook", composio_account_label: ${q(spec.composio_label ?? "facebook")}, page_id: ${q(spec.page_id)} }\nbrowser: { profile: bot, signed_in_checked_at: null }\nrules: { group_rules_summary: null, allowed_post_types: [text, image, link, video] }\nlimits_override: {}\nstatus: ok\nlocked_until: null\nlock_reason: null\n`);
  w(join(accDir, "kpi_daily.jsonl"), "");
  w(join(base, "campaign.yaml"), `schema_version: 1
rev: 1
template: growth-followers
id: ${id}
name: ${q(spec.name ?? `${spec.page_name} — growth`)}
status: ${status}
timezone: ${tz}
starts_at: ${q(at)}
ends_at: ${q(`${end}T23:59:00${at.slice(19)}`)}
goal:
  summary: ${q(spec.goal_summary)}
  persona: ${q(spec.persona ?? "people who follow the page")}
accounts: [${acc}]
kpis:
  - { id: ${acc}_followers_net, primary: true, account: ${acc}, metric: followers_net, baseline: { value: ${fNow ?? "null"}, window: "at setup ${day}" }, target: { value: ${target ?? "null"}, by: "${end}" }, direction: up }
pillars:
${pillars.map((p) => `  - { id: ${p.id}, share: ${p.share} }`).join("\n")}
autonomy:
  default_tier: ${tier}
  per_action: { publish_post: ${tier}, reply_comment: A2, reply_comment_simple: A2, comment_on_others: A0, group_post: A1, hide_spam_comment: A1 }
  promote_when: { min_weeks_at_tier: 2, max_user_edit_rate: 0.2, incidents: 0, requires_explicit_user_yes: true }
  demote_on: [captcha, platform_warning, factcheck_fail, complaint_new, post_removed]
cadence:
  default: "${ppd} posts a day"
  confirmed_by: ${q(spec.owner ?? "owner in chat")}
  confirmed_at: ${q(at)}
  quote: ${q(spec.cadence_quote ?? "")}
  note: null
limits:
  posts_per_day: { ${acc}: ${ppd} }
  min_gap_minutes: ${gap}
  posts_per_week: { ${acc}: ${ppd * 7} }
  replies_per_day: { default: 20 }
  reply_gap_seconds: [60, 180]
  group_posts_per_group_per_week: 1
  videos_per_week_max: 3
budget: { enforce_on: estimate, max_turns_per_day: 40, max_actions_out_per_day: 12, tokens_per_day_est: 400000, usd_per_month: null }
stop_when:
  - { type: deadline }
  - { type: kpi_reached, kpi: ${acc}_followers_net }
  - { type: budget_exhausted }
  - { type: incidents_in_row, count: 3 }
  - { type: all_accounts_locked }
  - { type: user_stop }
forbidden_topics: ${list(spec.forbidden_topics ?? ["politics"])}
forbidden_keywords: ${list(spec.forbidden_keywords)}
news_queries: ${list(spec.news_queries)}
news_sources: []
group_instructions: []
assumptions: ${list(spec.assumptions)}
routines: {}
`);
  w(join(base, "state.json"), JSON.stringify({ schema_version: 1, campaign: id, rev_seen: 1, status, tier: { default: tier, since: at }, accounts: { [acc]: { state: "ok", locked_until: null, last_ok_at: null } }, counters: { incidents_in_row: 0, day: null, turns_today: 0, actions_out_today: 0, tokens_est_today: 0 }, stopped: null, updated_at: at, updated_by: "campaign-setup" }) + "\n");
  for (const f of ["actions", "posts", "inbox", "metrics", "backlog", "decisions", "usage"]) w(join(base, `${f}.jsonl`), "");
  w(join(base, "experiments.jsonl"), JSON.stringify({ v: 1, id: "e001", status: "planned", variable: "posts_per_day", arms: [1, ppd], min_n_per_arm: 5, created_at: at }) + "\n");
  const fm = `---\ncampaign: ${id}\nas_of: "${at}"\n---\n`;
  w(join(base, "SUMMARY.md"), `${fm}\n# ${spec.page_name}\n\n## One line\nDraft since ${day}: ${spec.goal_summary}, ${ppd} posts/day.\n\n## KPI progress\n\n| KPI | Baseline | Now | Target | Left |\n|---|---|---|---|---|\n| followers | ${fNow ?? "not measured"} | ${fNow ?? "not measured"} | ${target ?? "tbd"} by ${end} | not started |\n\n## Learnings\nNone yet.\n`);
  const checklist = spec.checklist ?? [["Facebook connected", "done"], ["Page found with posting rights", "done"], ["News search returns results", "waiting"], ["Daily running on (routines)", "waiting"]];
  w(join(base, "NEXT.md"), `${fm}\n## Setup checklist\n| Status | Step | Sent | When |\n|---|---|---|---|\n${checklist.map(([s, st]) => `| ${st} | ${s} | — | ${st === "done" ? day : "—"} |`).join("\n")}\n\n## The agent's next steps\n| Due | Task | Routine | Why | Condition |\n|---|---|---|---|---|\n| now | switch on routines, first post | setup | campaign-setup | campaign active |\n\n## Needs the owner\nNone.\n`);
  w(join(base, "RUNBOOK.md"), `# Runbook: ${id}\n- heartbeat: \`cli.mjs tick ${id}\` and do what it says\n- morning: gate, NEXT, news scan, drafts, times\n- evening: numbers, rollup --write, learn-from-feedback, SUMMARY, INDEX\n- weekly: social-weekly-report\n`);
  const idx = join(root, "INDEX.md");
  const campaignRow = `| ${id} | ${status} | ${tier} | ${spec.goal_summary} | ${acc}_followers_net | ${end} | first post |`;
  const accountRow = `| ${acc} | facebook | page | ok |`;
  if (!existsSync(idx)) {
    writeFileSync(idx, `---\nschema_version: 1\nas_of: "${at}"\nhome: true\n---\n\n# marketing/INDEX.md\n\nRead this, then the campaign's SUMMARY.md and NEXT.md. Never read a whole JSONL file: grep or tail.\n\n## Campaigns\n\n| id | status | tier | goal | main KPI | end date | next step |\n|---|---|---|---|---|---|---|\n${campaignRow}\n\n## Accounts\n\n| id | platform | kind | status |\n|---|---|---|---|\n${accountRow}\n`);
  } else {
    // A campaign's own setup runs once (guarded above by campaign.yaml existing), but a second page's
    // campaign reaches this same INDEX.md: append its rows instead of leaving the file untouched, or every
    // routine that loops "for every campaign in INDEX.md" would never see it.
    const lines = readFileSync(idx, "utf8").split("\n");
    const campaignsHeader = lines.findIndex((l) => l.trim() === "## Campaigns");
    const campaignsSepIdx = lines.findIndex((l, i) => i > campaignsHeader && l.startsWith("|---"));
    let insertAt = campaignsSepIdx + 1;
    while (insertAt < lines.length && lines[insertAt].startsWith("|")) insertAt++;
    if (!lines.some((l) => l.trim() === campaignRow.trim())) lines.splice(insertAt, 0, campaignRow);
    const accountsHeader = lines.findIndex((l) => l.trim() === "## Accounts");
    const accountsSepIdx = lines.findIndex((l, i) => i > accountsHeader && l.startsWith("|---"));
    let accInsertAt = accountsSepIdx + 1;
    while (accInsertAt < lines.length && lines[accInsertAt].startsWith("|")) accInsertAt++;
    if (!lines.some((l) => l.trim() === accountRow.trim())) lines.splice(accInsertAt, 0, accountRow);
    writeFileSync(idx, lines.join("\n"));
  }
  return { ok: true, campaign: id, account: acc, files_dir: base, next: "log decisions (cli decision), validate, then show the owner the plan" };
}
```
