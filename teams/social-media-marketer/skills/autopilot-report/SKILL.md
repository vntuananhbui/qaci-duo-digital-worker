---
name: autopilot-report
title: Autopilot report - numbers for the summaries
description: Install the rollup numbers command.
triggers: rollup, summary numbers, campaign stats, weekly report numbers, autostats
tags: marketing, social-media, automation, safety
license: Unspecified
author: QACI Duo
---

# Autopilot report - numbers for the summaries

Part of the worker's control scripts (version 4): small Node files in `marketing/scripts/` that the bot saves once from these skills and then only runs. They decide, by code, what must not depend on judgment. No network, no packages: Node 20 or later.

## When to use

- In the evening run before rewriting a SUMMARY, and when a number in a report must be checked.

## Requires

These skills must be installed first: `autopilot-core`. `node marketing/scripts/cli.mjs doctor` shows what is missing.

## Install (once per worker folder)

1. Run the check below. If it prints `ĐẠT`, stop here: the files are already installed and correct.
2. Otherwise save each code block under "Files" **exactly as written** to the path in its heading. Do not reformat, shorten or "fix" anything. Only a file reported as wrong or missing needs saving again.
3. Run the check again. It must print `ĐẠT`. A file that still fails was copied wrongly: save it again. Never run a file that fails the check and never edit one by hand.

```bash
node -e "const c=require('crypto'),f=require('fs');const w={'rollup.mjs':'efe811a8a1328f1d113d4d53b2be9d1a3d4990d239fe938002c20c3758169962'};let bad=0;for(const [n,h] of Object.entries(w)){let g=null;try{g=c.createHash('sha256').update(f.readFileSync('marketing/scripts/'+n,'utf8').trimEnd()+'\n').digest('hex')}catch(e){}if(g!==h){console.log('SAI HOẶC THIẾU',n);bad=1}}console.log(bad?'KHÔNG ĐẠT':'ĐẠT');process.exit(bad)"
```

## Commands

Run from your `workerFilesFolder` (cd into it first): `node marketing/scripts/cli.mjs <command>`. Output is JSON unless noted. Exit codes tell you what to do next.

| Command | Use | Exit codes |
|---|---|---|
| `rollup <campaign-dir> [--write]` | The numbers for a SUMMARY and the weekly report: post states, followers, engagement trend (last k posts against the k before), posts that applied a lesson against those that did not, outward actions and the share done at tier A2 or higher, duplicates skipped, fallbacks, incidents, questions to the owner, backlog, experiments, usage (the agent's estimate and the server ledger kept apart). `--write` puts them between the AUTO-STATS markers | 0 |

## Guardrails

**Never**
- Run a file that fails its check, edit a script, or write a script of your own to get around a refusal.
- Put a password, token or code into a file or a command line.
- Never edit the text between the AUTO-STATS markers by hand.

## Files

### marketing/scripts/rollup.mjs

```js
// Tính số liệu tóm tắt TỪ JSONL để agent dán vào SUMMARY.md (giữa AUTO-STATS), thay vì tự cộng bằng model.
// Dùng: node scripts/cli.mjs rollup campaigns/<id> [--write]   (--write: ghi thẳng vào SUMMARY.md)
import { join, resolve } from "node:path";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { jsonl, listOf, median, read } from "./lib.mjs";

export function rollupBlock(campDir) {
  const camp = resolve(campDir);
  const root = resolve(camp, "../..");
  const L = (n) => jsonl(join(camp, n)).rows;
  const posts = L("posts.jsonl"), actions = L("actions.jsonl"), metrics = L("metrics.jsonl"), inbox = L("inbox.jsonl"), exps = L("experiments.jsonl"), decs = L("decisions.jsonl"), usage = L("usage.jsonl");
  const accs = listOf(read(join(camp, "campaign.yaml")), "accounts");
  const count = (xs, f) => xs.reduce((m, x) => ((m[f(x)] = (m[f(x)] ?? 0) + 1), m), {});
  const fmt = (o) => Object.entries(o).map(([k, v]) => `${k} ${v}`).join(", ") || "không có";

  const latest = new Map(); for (const p of posts) latest.set(p.post_id, p.event);
  const out = [];
  out.push(`- Bài theo trạng thái cuối: ${fmt(count([...latest], ([, e]) => e))}`);
  for (const a of accs) {
    const rows = jsonl(join(root, "accounts", a, "kpi_daily.jsonl")).rows; if (!rows.length) continue;
    const first = rows[0], last = rows.at(-1), net = rows.reduce((s, r) => s + (r.followers_net ?? 0), 0);
    const l7 = rows.slice(-7).reduce((s, r) => s + (r.followers_net ?? 0), 0);
    out.push(`- ${a}: follower ${first.followers - first.followers_net} → ${last.followers} (net ${net >= 0 ? "+" : ""}${net}; 7 ngày gần nhất ${l7 >= 0 ? "+" : ""}${l7}); ngày ${first.date} … ${last.date}`);
    const er = median(metrics.filter((m) => m.account === a && m.window === "24h").map((m) => m.engagement_rate));
    const n = metrics.filter((m) => m.account === a && m.window === "24h" && m.engagement_rate != null).length;
    out.push(`  - ER trung vị 24h: ${er == null ? "chưa đo" : er.toFixed(4)} (n=${n}${n < 5 ? ", dưới 5: chỉ là gợi ý" : ""})`);
  }
  const appr = posts.filter((p) => p.event === "approved" && p.approved_by === "user");
  out.push(`- Duyệt bởi user: ${appr.length}, trong đó user sửa: ${appr.filter((p) => p.edited).length} (tỉ lệ sửa ${appr.length ? Math.round((100 * appr.filter((p) => p.edited).length) / appr.length) : 0}%)`);
  const okOut = actions.filter((a) => a.result === "ok" && ["publish_post", "reply_comment", "comment_on_post", "group_post"].includes(a.type));
  const auto = okOut.filter((a) => /^A[23]$/.test(a.tier));
  out.push(`- Hành động ra ngoài (ok): ${okOut.length} — theo loại: ${fmt(count(okOut, (a) => a.type))}; tự chủ (A2+): ${auto.length}/${okOut.length} = ${okOut.length ? Math.round((100 * auto.length) / okOut.length) : 0}%`);
  out.push(`- Bỏ qua do trùng (idem): ${actions.filter((a) => a.result === "skipped_duplicate").length}; chuyển đường (fallback): ${actions.filter((a) => a.fallback_from).length}`);
  out.push(`- Inbox: ${fmt(count(inbox, (r) => r.class))}; đã trả lời ${inbox.filter((r) => r.status === "replied").length}, leo thang ${inbox.filter((r) => r.status === "escalated").length}, nghi injection ${inbox.filter((r) => r.injection_suspected).length}`);
  // sự cố, xu hướng cải thiện và hiệu quả bài học: tính bằng code, không để model tự cộng
  out.push(`- Sự cố: khoá account ${actions.filter((a) => a.type === "channel_locked").length}, đổi bậc ${decs.filter((d) => d.kind === "tier").length}, nghi injection ${inbox.filter((r) => r.injection_suspected).length}`);
  const er24 = new Map(metrics.filter((m) => m.window === "24h" && m.engagement_rate != null).map((m) => [m.post_id, m.engagement_rate]));
  const pubs = posts.filter((p) => p.event === "published").sort((a, b) => a.ts.localeCompare(b.ts));
  for (const a of accs) {
    const xs = pubs.filter((p) => p.account === a && er24.has(p.post_id)).map((p) => er24.get(p.post_id));
    if (xs.length < 4) { if (xs.length) out.push(`- Xu hướng ER ${a}: chưa đủ bài (n=${xs.length}, cần ít nhất 4)`); continue; }
    const k = Math.min(5, Math.floor(xs.length / 2)), last = median(xs.slice(-k)), prev = median(xs.slice(-2 * k, -k));
    out.push(`- Xu hướng ER ${a}: ${k} bài gần nhất ${last.toFixed(4)} so với ${k} bài trước ${prev.toFixed(4)} (${last >= prev ? "+" : ""}${(last - prev).toFixed(4)}; ${k < 5 ? "dưới 5 mỗi bên: chỉ là gợi ý; " : ""}tương quan, chưa phải nhân quả)`);
  }
  const applied = new Set(posts.filter((p) => p.event === "drafted" && p.applied_learnings?.length).map((p) => p.post_id));
  if (applied.size) {
    const withL = [...applied].filter((id) => er24.has(id)).map((id) => er24.get(id)), without = [...er24].filter(([id]) => !applied.has(id)).map(([, v]) => v);
    out.push(`- Bài áp dụng bài học: ${applied.size} (đo được ${withL.length}); ER trung vị ${withL.length ? median(withL).toFixed(4) : "chưa đo"} so với ${without.length ? median(without).toFixed(4) : "chưa đo"} ở ${without.length} bài còn lại${withL.length < 5 ? " (dưới 5: chỉ là gợi ý)" : ""}`);
  }
  const bl = new Map(); for (const b of jsonl(join(camp, "backlog.jsonl")).rows) bl.set(b.idea_id, b.status);
  out.push(`- Backlog ý tưởng: ${fmt(count([...bl], ([, s]) => s))}`);
  out.push(`- Thí nghiệm: ${fmt(count(exps.filter((e) => e.opened || e.closed), (e) => e.status))}`);
  out.push(`- Quyết định ghi log: ${decs.length} (${fmt(count(decs, (d) => d.kind))})`);
  const est = usage.filter((u) => u.source === "estimate"), led = usage.filter((u) => u.source === "ledger");
  out.push(`- Dùng (ước lượng của agent): ${est.reduce((s, u) => s + (u.tokens_est ?? 0), 0).toLocaleString("en-US")} token, ${est.reduce((s, u) => s + (u.turns ?? 0), 0)} lượt, ${est.reduce((s, u) => s + (u.questions_to_user ?? 0), 0)} câu hỏi cho user`);
  out.push(`- Dùng (sổ cái server): ${led.length ? led.map((u) => `${u.period}: $${u.cost_usd} (${u.cost_source})`).join("; ") : "chưa đối soát"}`);

  return out.join("\n");
}

/** Ghi khối số liệu vào SUMMARY.md giữa cặp AUTO-STATS. Trả {ok, error?}. */
export function applyRollup(campDir, block) {
  const f = join(resolve(campDir), "SUMMARY.md"), t = readFileSync(f, "utf8");
  const re = /<!-- AUTO-STATS:BEGIN -->[\s\S]*?<!-- AUTO-STATS:END -->/;
  if (!re.test(t)) return { ok: false, error: "SUMMARY.md thiếu cặp AUTO-STATS" };
  writeFileSync(f, t.replace(re, `<!-- AUTO-STATS:BEGIN -->\n${block}\n<!-- AUTO-STATS:END -->`));
  return { ok: true };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), camp = args.find((a) => !a.startsWith("--")) ?? ".", block = rollupBlock(camp);
  if (!args.includes("--write")) console.log(block);
  else { const r = applyRollup(camp, block); if (!r.ok) { console.error(r.error); process.exit(1); } console.log("đã ghi AUTO-STATS"); }
}
```
