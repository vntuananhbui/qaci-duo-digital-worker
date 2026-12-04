---
name: render-research-report-v2
title: Create illustrated research reports
description: Write advisor-style research reports with case-appropriate figures — workflows, sequences, evidence maps, quantitative charts — rendered, inspected and delivered as a standalone HTML attachment.
triggers: visual report, research report, chart, diagram, sơ đồ, biểu đồ
tags: research, survey
license: MIT
author: QACI Duo
---

# Create illustrated research reports

## When to use
Every substantial Surveyor report, proposal and material revision.
**Not for:** decorative images that replace evidence, or charts of invented results.

## Inputs
Topic folder (brief.md, evidence.jsonl, field_map.md, ideas.jsonl, decisions.md), report language and audience; existing report style if present.

## Procedure
1. **Plan figures by question.** Write figures/plan.json: per figure the question, takeaway, evidence, type (guide below), reason and status (published-data / derived-analysis / proposed / conceptual / illustrative). Every developed idea gets at least one figure chosen for that idea's own mechanism and question — a second figure for the same idea is fine when it answers a genuinely different question (e.g. a mechanism diagram plus a comparison chart), but do not add one merely to pad. When the topic has a concrete artifact, at least one figure shows the domain itself (a scene, screen, document, timeline or trace), not only boxes and arrows; otherwise use a worked-example figure. A field survey needs an evidence map, taxonomy or synthesis diagram. Reject unsupported quantitative comparisons; use a table instead, without dropping the idea's explanatory figure. Before fixing each figure's type, scan the full selection guide below and match it to the idea's actual mechanism — order of steps → workflow, calls over time → sequence, states and recovery → state machine, what prior work covers → evidence matrix, and so on. Defaulting every idea to the same encoding (an architecture diagram for each one is the usual failure) is a planning defect, not a style choice: it means the figure decorates the mechanism instead of showing it. When two entries in plan.json land on the same type, re-check both mechanisms before accepting it — a genuine match is fine, a convenience match is not.
2. **Build editable figures.** Render every figure from a small JSON spec with the shared script: `python3 $S/fig.py figures/<id>.json figures/<id>.svg` ($S is research/scripts). It covers `flow` (workflow, pipeline, state machine, failure chain, architecture, drawn top-down like a slide; `back` edges for loops and retries; a node label `"Tên — mô tả ngắn"` renders as a bold name over a smaller description; kinds `input`, `existing`, `proposed`, `data`/`output`, `risk`, `human`; keep it to ≤8 nodes and ≤3 per row), `matrix` (evidence/capability matrix; the proposed column is highlighted when its name contains "Đề xuất"), `venn` (2–3 research strands with the gap in the centre: `sets` [{label, sub: the 2–3 papers}], `center` {label, sub}, `note` — use it once for the gap in Bức tranh nghiên cứu) `bars` (published, comparable numbers only) and `scene` (the domain itself drawn to scale: a court/field preset `badminton`, `tennis`, `table_tennis`, `soccer`, or `none` with your own `w`/`h` and `lines` for a screen, room, road or document; `items` with x/y/tag/label/kind, `paths` of points for trajectories or flows, dashed `regions`, `notes`). The recommended project always gets one `scene` figure — a worked example of one concrete moment in the owner's domain (e.g. players and shuttle positions in one rally and the metric the system reads from it), titled "MINH HỌA" when positions are invented — because a reader understands the idea from seeing the situation, not from boxes and arrows alone. Writing a new drawing script is the exception, only for a figure none of the four can show; never hand-place SVG coordinates. Spend at most ~1 minute per figure; a fix changes the JSON, not the script. SVG: viewBox, XML escaping, no external fonts or scripts; estimate text width as chars × 0.6 × font-size and wrap labels to ≤2 lines, enlarging the canvas rather than overlapping; figure title and panel titles in separate bands; one distinct color per legend category; figure text in the report language; proposed parts visibly distinct from existing ones. Save numeric data and scripts next to figures. Illustrations belong only in idea sections: prefer worked-example tables and unitless sketches; a numeric synthetic chart needs "MINH HỌA – dữ liệu giả lập" inside its title band, muted styling and no source line. Never mix illustrative and measured data or show a hypothetical curve as a result.
3. **Record provenance.** figures/manifest.json: id, idea_id, path, caption, status, evidence IDs with locators, data file and script. Numeric rows carry metric, units, dataset/split, method and setting; incomparable experiments are separate panels or not compared.
4. **Write the body, then the appendix, then build HTML.** **Write REPORT.md exactly once** in one Write call, aiming at ~2,200 words; never rewrite the whole file afterwards. A word-count WARN from the check is fixed, if at all, by one Edit that shortens the single longest section — a second full draft costs ~5 minutes and has never improved a report. Every paper named in the body is a markdown link to its URL (not "arXiv:2611.02912" as plain text). **Page opening (the build script styles it as a hero):** right after the `#` title write, before the first `##`: one 1–2 sentence lede paragraph with the answer; then 3 key-number lines `{{STAT: <value> | <label> | <short context>}}` (each value traced to evidence.jsonl or to this run's counts, e.g. sources read, the closest work's headline number); then one callout `> **Nên làm:** <the recommendation in one sentence>`. Do not number `##` headings yourself (the script adds 01, 02 …). In capability/comparison tables write cells as exactly `✓`, `một phần` or `—` so they render as colored pills; start a callout with `**Rủi ro:**` for the main risk. Plan the word budget before writing (aim for ~2,200 words so the first draft passes the 2,600 ceiling; writing long and cutting later doubles the writing time), then write REPORT.md in one Write call (draft the whole body in one go from decisions.md, ideas.jsonl and evidence.jsonl, not section by section with re-reads), in one voice (quick depth never delegates sections/ drafts), then build REPORT.html with the *Build script* below (run `python3 $S/build_html.py .` in the topic folder; it needs no third-party module and already handles inline SVG, numbered captions, responsive scrollable tables and print styles). Place a figure as its own line `![caption](figures/<id>.svg)` (or `{{FIGURE:<id>}}`). Never write your own Markdown converter, install `markdown`, or tune CSS for narrow screens — the script's layout is already checked. Fix defects in place rather than regenerating files.
   **Body** (idea discovery or proposals):
   1. **Mở đầu** — the core research question in one sentence; then 3–5 key numbers from the evidence (each with its source, as a short list or a `bars` figure) that show why the gap matters; then the mode's lead from the mode table in `research-surveyor-v2`, in ≤120 words. When the owner's question names its own structure (strengths vs. weaknesses, A vs. B, before vs. after), answer in exactly that structure — e.g. a strengths/weaknesses table — before any synthesis prose; the reader gets the asked-for shape immediately, not reconstructed from later sections.
   2. **Bức tranh nghiên cứu** — every paper name in this table and in Tài liệu tham khảo is a link (DOI, arXiv or publisher URL from evidence.jsonl); table of 8–12 papers covering every angle in brief.md (fewer only when the field is genuinely that small — say so in one line): paper (linked) · month/year · what it does · gap it leaves; include the foundational anchors from the anchor pass (marked "nền tảng") before the newer work, so the reader sees what everything builds on; ≤150 words (optionally a figure) on how the main approaches differ and the one disagreement that matters for the choice; then "Bài nên đọc trước": 2–3 closest papers, each with "Điều này có nghĩa là …". Then a short "### Ngoài paper" table of the 2–5 most useful non-paper sources from evidence.jsonl (source_type code, model, dataset or web): name (linked) · loại · stars/downloads or last update · what it lets the owner reuse or what it already covers. An open repo that already does part of an idea narrows that idea's novelty and shortens its build — say which in one clause.
   3. **Các ý tưởng** — overview table of the 3 developed ideas (owner's count wins when they ask for more; for a supplied idea, its 3–4 design variants as `research-surveyor-v2` step 5 describes) with novelty and feasibility 1–5 and a one-line reason each, plus a short "Đã cân nhắc nhưng loại" table.
   4. **Dự án khuyến nghị (the NÊN LÀM idea, full section)** — proposed paper title; the problem in plain words and why it matters; closest work and the precise difference; how it works (3–5 sentences or a short numbered flow); its figure; a worked example contrasted with the simple baseline; hypothesis and RQ1–RQ3; capability table vs closest work (✓ / một phần / —; "—" means not found in the sources read); why it beats the alternatives; strongest objection, the result that would refute it and how the first experiment tests it. This is the only place the recommended idea is described in depth — never a second section repeating it.
   5. **Các hướng khác** — each other developed idea (DỰ PHÒNG / CÂN NHẮC SAU) in ≤150 words: title, the gap, the core mechanism in 2 sentences, closest work and difference, the main risk, verdict badge. No figure or worked example for these unless the owner asked to compare ideas in depth; the overview table in 3 already scores them.
   6. **Kế hoạch thực nghiệm** — one compact table: RQ · data/split · baselines (incl. a simple rule-based one) · metric · result that refutes; plus datasets/resources with links.
   7. **Lộ trình** — only when the owner gave time or compute limits or a deadline (otherwise omit; the first step in Kết luận is enough): phases with outputs and go/no-go points, and venues ("phù hợp chủ đề, không dự đoán khả năng accept").
   8. **Mức độ chắc chắn** — one table: verified vs. not yet verified, and what would change the recommendation.
   9. **Kết luận** card — project, title, gap in one paragraph, first step.
   10. **Thuật ngữ** (when more than ~5 technical terms) and **Tài liệu tham khảo** — newest first with month/year, older-than-window marked "nền tảng". Header shows date and search window.
   A survey keeps 1, 2 (with a fuller synthesis and its figure), 8 and 10; a novelty check keeps 1, 2, the variants as in 3–4, 8 and 10. Headings, badges and the illustration label are given here in Vietnamese; translate them into the report language.
   **Technical appendix** ("Phụ lục kỹ thuật", after the conclusion, each item in a `<details open>` block with a one-line takeaway). Depth is fixed at quick, so never write it unless the owner's own message literally asks for implementation detail or an appendix; "ý tưởng viết được paper" or a roadmap request is not such an ask. Omit it and artifacts/ by default. It covers the recommended project only: operational specification (state, observable signals, actions, decision rule or pseudocode, how estimates are obtained, update/stop rules, missing-information behavior; variables explained; heuristics labeled), a step-by-step trace of one scenario under the proposal and baselines, a detailed experiment matrix (ablations, sample-size limits) and a resource table (stack, model-call/compute assumptions, no invented prices). Body and appendix describe the same method.
5. **Run the report check (mandatory, ~5 seconds).** Run `python3 $S/check_report.py .` in the topic folder after building REPORT.html. On `REPORT_CHECK FAIL`, fix every listed item now (run the anchor pass if missing, turn the landscape into a linked table, remove the appendix), rebuild once and rerun until `REPORT_CHECK OK`; copy the final line into review.md. Never hand a FAIL report to review or the owner.
5b. **Render and inspect.** Find a one-shot CLI renderer, in this order, and run it through the shell tool: headless Chrome/Chromium `--screenshot`, Playwright's own screenshot script, `rsvg-convert`/resvg, `cairosvg`. Do not open an interactive/computer-use browser (a tool that clicks, types or drives a visible window) just to look at a static REPORT.html or SVG — that is for browsing the web, not for rendering a file you already have; it is slower per check and has no reason to run more than a one-shot renderer here. Visual QA is exactly one pass of at most 2 minutes: build_html.py already saved the only page screenshot, work/qa/page.jpg (top of the page, ≤1400 px, printed as QA_SHOT): view that file once and take no other page screenshot — every full-page PNG costs ~100k tokens. Render every figure to PNG at ≤900 px wide, once; export REPORT.pdf if the browser can print. Never crop pages into segments, write scroll scripts, or re-screenshot the whole report after a fix — after the single fix pass, check only the changed figure PNG. Each extra full-report screenshot round costs ~2 minutes and has never changed the recommendation. Check overlap, clipping, empty boxes, legends, units, contrast and Vietnamese glyphs; fix and rerender **at most once per figure** — if the second render still has a defect, ship it with the defect noted in review.md rather than rerendering again; hand the PNGs to `review-research-v2`. Without a renderer, use a layout-managing tool, record the gap and label the delivery an uninspected draft in chat.
6. **Deliver.** After `review-research-v2` accepts, attach with `attach_file` in the same turn as the reply (check its schema): REPORT.html first, then REPORT.pdf if exported, then every figure PNG that adds something the owner would act on beyond what is already inline in REPORT.html — there is no fixed count to hit; attach one or attach all of them, driven by whether each earns its place, not by a quota. Never attach REPORT.md unless asked, QA screenshots or intermediate renders, and never give a server path as the delivery. If HTML is rejected, attach a verified PDF with the figures. The reply states the project, fallback and first step in the report language.

## Figure script
```python
# surveyor-script fig v5
import json, sys, textwrap
from html import escape
C = {"existing": ("#f1f5f9", "#64748b"), "proposed": ("#dbeafe", "#2563eb"), "data": ("#dcfce7", "#16a34a"),
     "risk": ("#fee2e2", "#dc2626"), "human": ("#fef3c7", "#d97706"), "input": ("#ffedd5", "#ea580c"), "output": ("#dcfce7", "#16a34a")}
INK = {"existing": "#334155", "proposed": "#1e40af", "data": "#166534", "risk": "#b91c1c", "human": "#92400e", "input": "#c2410c", "output": "#166534"}
FONT = "font-family=\"'Plus Jakarta Sans',Inter,'Segoe UI',Arial,sans-serif\""
def wrap(s, n): return textwrap.wrap(str(s), n)[:3] or [""]
def head(w, h, title, sub):
    out = [f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {w} {h}' width='100%' style='max-width:{w}px' {FONT}>",
           f"<rect width='{w}' height='{h}' fill='#fff'/>",
           f"<text x='24' y='36' font-size='21' font-weight='700' fill='#0f172a'>{escape(title)}</text>"]
    if sub: out.append(f"<text x='24' y='60' font-size='14' fill='#64748b'>{escape(sub)}</text>")
    return out
def node_box(out, x, y, W, H, n):
    kind = n.get("kind", "existing"); fill, stroke = C.get(kind, C["existing"]); ink = INK.get(kind, "#334155")
    dash = " stroke-dasharray='7 4'" if kind == "proposed" and n.get("dashed") else ""
    out.append(f"<rect x='{x}' y='{y}' width='{W}' height='{H}' rx='14' fill='{fill}' stroke='{stroke}' stroke-width='2.2'{dash}/>")
    label = str(n["label"]); sub = n.get("sub", "")
    if not sub and " — " in label: label, sub = label.split(" — ", 1)
    t = textwrap.wrap(label, int(W / 9.2))[:4] or [""]; sb = textwrap.wrap(sub, int(W / 7.6))[:3] if sub else []
    lines = [(ln, 16, 700, ink) for ln in t] + [(ln, 13.5, 400, "#334155") for ln in sb]
    total = sum(sz * 1.3 for _, sz, _, _ in lines); yy = y + H / 2 - total / 2
    for ln, sz, wt, col in lines:
        yy += sz * 1.3
        out.append(f"<text x='{x+W/2}' y='{yy-4}' font-size='{sz}' font-weight='{wt}' text-anchor='middle' fill='{col}'>{escape(ln)}</text>")
def legend(out, kinds, s, y):
    lx = 24
    for k in kinds:
        lab = s.get("legend", {}).get(k, k)
        out.append(f"<rect x='{lx}' y='{y}' width='14' height='14' rx='4' fill='{C.get(k, C['existing'])[0]}' stroke='{C.get(k, C['existing'])[1]}' stroke-width='1.6'/>"
                   f"<text x='{lx+21}' y='{y+12}' font-size='13' fill='#334155'>{escape(lab)}</text>")
        lx += 40 + 7.4 * len(lab)
def flow(s):
    # Top-down layered layout (reads like a slide on any screen): each rank is a row, siblings side by side, elbow connectors.
    nodes = {n["id"]: n for n in s["nodes"]}; edges = s.get("edges", [])
    rank = {i: 0 for i in nodes}
    for _ in nodes:
        for e in edges:
            a, b = e[0], e[1]
            if rank[b] <= rank[a] and not (len(e) > 3 and e[3] == "back"): rank[b] = rank[a] + 1
    rows = {}
    for i in nodes: rows.setdefault(rank[i], []).append(i)
    widest = max(len(v) for v in rows.values())
    W = 250 if widest <= 2 else 210 if widest == 3 else 172
    def nlines(n):
        lab = str(n["label"]); sub = n.get("sub", "")
        if not sub and " — " in lab: lab, sub = lab.split(" — ", 1)
        return len(textwrap.wrap(lab, int(W / 9.2))[:4]) * 21 + (len(textwrap.wrap(sub, int(W / 7.6))[:3]) * 18 if sub else 0)
    H, GX, GY = max(78, max(nlines(n) for n in nodes.values()) + 30), 28, 58
    w = max(640, 48 + widest * (W + GX) - GX); top = 84 if s.get("subtitle") else 64
    pos = {}
    for r, ids in rows.items():
        rw = len(ids) * (W + GX) - GX; x0 = (w - rw) / 2
        for k, i in enumerate(ids): pos[i] = (x0 + k * (W + GX), top + r * (H + GY))
    h = top + len(rows) * (H + GY) - GY + 64
    out = head(w, h, s["title"], s.get("subtitle"))
    out.append("<defs><marker id='a' viewBox='0 0 10 10' refX='8.5' refY='5' markerWidth='8' markerHeight='8' orient='auto'><path d='M0,0L10,5L0,10z' fill='#475569'/></marker></defs>")
    for e in edges:
        (x1, y1), (x2, y2) = pos[e[0]], pos[e[1]]
        back = len(e) > 3 and e[3] == "back"
        col = C.get(nodes[e[1]].get("kind", "existing"), C["existing"])[1] if not back else "#94a3b8"
        if back:
            sx, ex = x1 + W, x2 + W; side = max(sx, ex) + 22
            d = f"M{sx},{y1+H/2} H{side} V{y2+H/2} H{ex+2}"
        elif rank[e[1]] > rank[e[0]]:
            sx, ex = x1 + W / 2, x2 + W / 2; my = y1 + H + GY / 2
            d = f"M{sx},{y1+H} V{my} H{ex} V{y2-2}"
        else:
            d = f"M{x1+W},{y1+H/2} H{x2-2}"
        out.append(f"<path d='{d}' fill='none' stroke='{col}' stroke-width='2.2' stroke-linejoin='round' {'stroke-dasharray=\"6 4\" ' if back else ''}marker-end='url(#a)'/>")
        if len(e) > 2 and e[2]:
            lx, ly = ((x2 + W / 2 + 8, y2 - 12) if not back else (max(x1, x2) + W + 28, (y1 + y2 + H) / 2))
            anchor = "start"
            out.append(f"<text x='{lx}' y='{ly}' font-size='12.5' fill='#475569' text-anchor='{anchor}' paint-order='stroke' stroke='#fff' stroke-width='5'>{escape(e[2])}</text>")
    for i, n in nodes.items():
        node_box(out, *pos[i], W, H, n)
    legend(out, sorted({n.get("kind", "existing") for n in nodes.values()}), s, h - 34)
    return out + ["</svg>"]
def matrix(s):
    rows, cols, cells = s["rows"], s["cols"], s["cells"]
    RW = min(330, max(170, int(max(len(str(r)) for r in rows) * 7.6 / 2) + 40)); CW, RH = 132, 48
    w = 48 + RW + CW * len(cols); top = 84 if s.get("subtitle") else 64; h = top + 44 + RH * len(rows) + 50
    out = head(w, h, s["title"], s.get("subtitle"))
    tone = {"✓": ("#dcfce7", "#15803d"), "một phần": ("#fef3c7", "#b45309"), "—": ("#f1f5f9", "#94a3b8"), "?": ("#fff", "#94a3b8")}
    for j, c in enumerate(cols):
        hl = s.get("highlight_col") == j or "đề xuất" in str(c).lower() or "proposed" in str(c).lower()
        if hl: out.append(f"<rect x='{24+RW+j*CW}' y='{top-4}' width='{CW}' height='{44+RH*len(rows)+8}' rx='12' fill='#eff6ff' stroke='#2563eb' stroke-width='1.6'/>")
        for k, ln in enumerate(wrap(c, 15)[:2]):
            out.append(f"<text x='{24+RW+j*CW+CW/2}' y='{top+18+k*16}' font-size='13.5' font-weight='700' text-anchor='middle' fill='{'#1e40af' if hl else '#0f172a'}'>{escape(ln)}</text>")
    for i, r in enumerate(rows):
        y = top + 44 + RH * i
        if i % 2 == 0: out.append(f"<rect x='16' y='{y}' width='{RW}' height='{RH}' rx='8' fill='#f8fafc'/>")
        hl = s.get("highlight_row") == i
        lines = wrap(r, int(RW / 7.6))[:2]
        for k, ln in enumerate(lines):
            out.append(f"<text x='26' y='{y+RH/2+5+(k-(len(lines)-1)/2)*16}' font-size='13.5' font-weight='{700 if hl else 500}' fill='#0f172a'>{escape(ln)}</text>")
        for j, v in enumerate(cells[i]):
            bg, fg = tone.get(v, ("#fff", "#334155")); cx = 24 + RW + j * CW + CW / 2
            out.append(f"<rect x='{cx-44}' y='{y+9}' width='88' height='{RH-18}' rx='{(RH-18)/2}' fill='{bg}'/>"
                       f"<text x='{cx}' y='{y+RH/2+5}' font-size='{16 if v in ('✓', '—') else 13}' font-weight='700' text-anchor='middle' fill='{fg}'>{escape(v)}</text>")
    out.append(f"<text x='24' y='{h-18}' font-size='12.5' fill='#64748b'>{escape(s.get('note', '✓ có · một phần · — không thấy trong nguồn đã đọc'))}</text>")
    return out + ["</svg>"]
def venn(s):
    # 2–3 overlapping research strands with the gap in the shared centre: {"sets":[{"label","sub"}], "center":{"label","sub"}}.
    sets = s["sets"][:3]; w, h = 860, 640 if len(sets) == 3 else 480; R = 170
    cols = [("#2563eb", "#dbeafe"), ("#16a34a", "#dcfce7"), ("#9333ea", "#f3e8ff")]
    pts = [(335, 270), (525, 270), (430, 425)] if len(sets) == 3 else [(340, 280), (520, 280)]
    out = head(w, h, s["title"], s.get("subtitle"))
    for (cx, cy), (st, fl) in zip(pts, cols):
        out.append(f"<circle cx='{cx}' cy='{cy}' r='{R}' fill='{fl}' fill-opacity='0.55' stroke='{st}' stroke-width='2.2'/>")
    lab = [(255, 215), (605, 215), (430, 530)] if len(sets) == 3 else [(250, 275), (610, 275)]
    for (x, y), st, (c, _) in zip(lab, sets, cols):
        for k, ln in enumerate(wrap(st["label"], 14)[:2]):
            out.append(f"<text x='{x}' y='{y+k*20}' font-size='17' font-weight='700' text-anchor='middle' fill='#0f172a'>{escape(ln)}</text>")
        if st.get("sub"):
            for k, ln in enumerate(wrap(st['sub'], 18)[:2]): out.append(f"<text x='{x}' y='{y+44+k*17}' font-size='13' font-weight='600' text-anchor='middle' fill='{c}'>{escape(ln)}</text>")
    c = s.get("center")
    if c:
        cx, cy = (430, 325) if len(sets) == 3 else (430, 280)
        out.append(f"<rect x='{cx-92}' y='{cy-36}' width='184' height='72' rx='12' fill='#fff7ed' stroke='#ea580c' stroke-width='2.2'/>"
                   f"<text x='{cx}' y='{cy-8}' font-size='15' font-weight='700' text-anchor='middle' fill='#c2410c'>{escape(c['label'][:22])}</text>")
        for k, ln in enumerate(wrap(c.get("sub", ""), 24)[:2]):
            out.append(f"<text x='{cx}' y='{cy+13+k*15}' font-size='12.5' text-anchor='middle' fill='#9a3412'>{escape(ln)}</text>")
    if s.get("note"): out.append(f"<text x='24' y='{h-16}' font-size='12.5' fill='#64748b'>{escape(s['note'])}</text>")
    return out + ["</svg>"]
def bars(s):
    items = s["items"]; vmax = max(i["value"] for i in items) or 1
    LW, BW, RH = 230, 360, 30
    w = LW + BW + 120; h = 100 + RH * len(items) + 30
    out = head(w, h, s["title"], s.get("subtitle"))
    for k, it in enumerate(items):
        y = 70 + k * RH; bw = BW * it["value"] / vmax
        out.append(f"<text x='{LW}' y='{y+RH/2+4}' font-size='12' text-anchor='end' fill='#0f172a'>{escape(it['label'][:38])}</text>"
                   f"<rect x='{LW+10}' y='{y+5}' width='{bw}' height='{RH-10}' rx='3' fill='{it.get('color', '#0284c7')}'/>"
                   f"<text x='{LW+16+bw}' y='{y+RH/2+4}' font-size='12' font-weight='600' fill='#0f172a'>{it['value']}{escape(s.get('unit', ''))}</text>")
    out.append(f"<text x='20' y='{h-14}' font-size='11' fill='#475569'>{escape(s.get('source', ''))}</text>")
    return out + ["</svg>"]
def scene(s):
    # Domain scene in real units (e.g. metres on a court, pixels on a screen): field lines, regions, items, paths, notes.
    f = s.get("field", {}); preset = f.get("preset", "none")
    PRESETS = {"badminton": (13.4, 6.1), "tennis": (23.77, 10.97), "table_tennis": (2.74, 1.525), "soccer": (105, 68)}
    fw, fh = f.get("w", PRESETS.get(preset, (100, 60))[0]), f.get("h", PRESETS.get(preset, (100, 60))[1])
    PW = 640; k = PW / fw; PH = fh * k; X0, Y0 = 30, 76
    w, h = int(PW + 60), int(PH + Y0 + 64)
    X = lambda x: X0 + x * k; Y = lambda y: Y0 + y * k
    out = head(w, h, s["title"], s.get("subtitle"))
    out.append(f"<defs><marker id='sa' viewBox='0 0 10 10' refX='9' refY='5' markerWidth='7' markerHeight='7' orient='auto'><path d='M0,0L10,5L0,10z' fill='#0f172a'/></marker></defs>")
    out.append(f"<rect x='{X0}' y='{Y0}' width='{PW}' height='{PH}' fill='{f.get('color', '#ecfdf5' if preset != 'none' else '#f8fafc')}' stroke='#334155' stroke-width='2'/>")
    lines = list(f.get("lines", []))
    if preset == "badminton":
        L, W = fw, fh; sl = 0.46  # singles sideline inset, short service line 1.98 m from net, doubles long service 0.76 m from back
        lines += [[L/2, 0, L/2, W], [0, sl, L, sl], [0, W-sl, L, W-sl], [L/2-1.98, 0, L/2-1.98, W], [L/2+1.98, 0, L/2+1.98, W],
                  [0.76, 0, 0.76, W], [L-0.76, 0, L-0.76, W], [0, W/2, L/2-1.98, W/2], [L/2+1.98, W/2, L, W/2]]
    elif preset in ("tennis", "table_tennis", "soccer"):
        lines += [[fw/2, 0, fw/2, fh]]
    for x1, y1, x2, y2 in lines:
        net = preset != "none" and abs(x1 - fw/2) < 1e-6 and abs(x2 - fw/2) < 1e-6
        out.append(f"<line x1='{X(x1)}' y1='{Y(y1)}' x2='{X(x2)}' y2='{Y(y2)}' stroke='{'#0f172a' if net else '#64748b'}' stroke-width='{3 if net else 1.2}'/>")
    for r in s.get("regions", []):
        fill, stroke = C.get(r.get("kind", "existing"), C["existing"])
        lab = r.get("label", ""); right = X(r["x"]) + 6 + len(lab) * 6.6 > X0 + PW  # keep the label inside the court
        tx, anchor = (X(r["x"] + r["w"]) - 6, "end") if right else (X(r["x"]) + 6, "start")
        out.append(f"<rect x='{X(r['x'])}' y='{Y(r['y'])}' width='{r['w']*k}' height='{r['h']*k}' rx='6' fill='{fill}' fill-opacity='0.75' stroke='{stroke}' stroke-dasharray='5 3'/>"
                   f"<text x='{tx}' y='{Y(r['y'])+15}' font-size='11' fill='{stroke}' font-weight='600' text-anchor='{anchor}' paint-order='stroke' stroke='#fff' stroke-width='3'>{escape(lab)}</text>")
    for p in s.get("paths", []):
        pts = p["points"]; stroke = C.get(p.get("kind", "existing"), C["existing"])[1]
        xy = [(X(x), Y(y)) for x, y in pts]
        (ax, ay), (bx, by) = xy[-2], xy[-1]; L = max(1e-6, ((bx - ax) ** 2 + (by - ay) ** 2) ** 0.5)
        if any(abs(X(i["x"]) - bx) < 16 and abs(Y(i["y"]) - by) < 16 for i in s.get("items", [])):  # stop the arrow at the marker's edge
            xy[-1] = (bx - (bx - ax) / L * 14, by - (by - ay) / L * 14)
        d = "M" + " L".join(f"{x},{y}" for x, y in xy)
        dash = " stroke-dasharray='6 4'" if p.get("dash") else ""
        out.append(f"<path d='{d}' fill='none' stroke='{stroke}' stroke-width='2.2'{dash} marker-end='url(#sa)'/>")
        if p.get("label"):
            mx, my = pts[len(pts)//2]
            out.append(f"<text x='{X(mx)}' y='{Y(my)-8}' font-size='11' text-anchor='middle' fill='{stroke}' paint-order='stroke' stroke='#fff' stroke-width='4'>{escape(p['label'])}</text>")
    for it in s.get("items", []):
        fill, stroke = C.get(it.get("kind", "existing"), C["existing"]); x, y = X(it["x"]), Y(it["y"])
        r = it.get("r", 11)
        shape = (f"<rect x='{x-r}' y='{y-r}' width='{2*r}' height='{2*r}' rx='3' fill='{stroke}'/>" if it.get("shape") == "square"
                 else f"<circle cx='{x}' cy='{y}' r='{r}' fill='{stroke}' stroke='#fff' stroke-width='2'/>")
        out.append(shape + f"<text x='{x}' y='{y+4}' font-size='10' font-weight='700' text-anchor='middle' fill='#fff'>{escape(str(it.get('tag', ''))[:3])}</text>")
        if it.get("label"):
            out.append(f"<text x='{x}' y='{y+r+14}' font-size='11' text-anchor='middle' fill='#0f172a' paint-order='stroke' stroke='#fff' stroke-width='4'>{escape(it['label'])}</text>")
    for n in s.get("notes", []):
        for j, ln in enumerate(wrap(n["text"], 34)):
            out.append(f"<text x='{X(n['x'])}' y='{Y(n['y'])+j*14}' font-size='11' fill='#334155' paint-order='stroke' stroke='#fff' stroke-width='4'>{escape(ln)}</text>")
    kinds = sorted({o.get("kind", "existing") for grp in ("items", "paths", "regions") for o in s.get(grp, [])}); lx = 20
    for kd in kinds:
        lab = s.get("legend", {}).get(kd, kd)
        out.append(f"<rect x='{lx}' y='{h-24}' width='12' height='12' rx='3' fill='{C[kd][1]}'/><text x='{lx+17}' y='{h-14}' font-size='11' fill='#334155'>{escape(lab)}</text>")
        lx += 30 + 7 * len(lab)
    return out + ["</svg>"]
spec = json.load(open(sys.argv[1]))
open(sys.argv[2], "w").write("\n".join({"flow": flow, "matrix": matrix, "bars": bars, "scene": scene, "venn": venn}[spec["type"]](spec)))
```
Spec examples: `{"type":"flow","title":"…","subtitle":"…","nodes":[{"id":"a","label":"…","kind":"data|existing|proposed|risk|human"}],"edges":[["a","b","label"],["c","a","retry","back"]],"legend":{"proposed":"phần đề xuất"}}` · `{"type":"matrix","title":"…","rows":[…],"cols":[…],"cells":[["✓","một phần","—"]],"highlight_row":4}` · `{"type":"bars","title":"…","unit":"%","items":[{"label":"…","value":71}],"source":"Nguồn: …"}`.

## Body voice
Hard ceiling for a quick report: the body before Tài liệu tham khảo stays ≤2,600 words (the strongest comparable reports run ~2,000), with Mở đầu ≤250, the landscape prose ≤150 beside its table, the recommended project ≤800, each other idea ≤150, Thuật ngữ ≤8 terms. Below the ceiling, length follows what the content needs. Cut repetition first: a number or caveat stated once is not restated in later sections. Writing fewer words is also what keeps the run inside its time budget — every extra 1,000 words costs ~2 minutes to write and ~1 minute to review.
- Each idea section covers its mechanism, a worked example, RQ1–RQ3, risk and refutation in whatever space actually earns its place; RQs one line each, risk and refutation one sentence each.
- Each idea may add one small worked-example table (≤4 rows); references and glossary are lists. Paragraphs ≤3 sentences. A table replacing an explanation that should be prose, or a second table repeating the first, is padding — cut it, not a word count.
- Lead each idea with why it is worth doing, then the risk. Mark status once per unit: one badge per idea (đã kiểm chứng / giả thuyết / tạm thời), one legend line under each table, and the certainty table for the rest; do not repeat labels or novelty caveats in running text or stack negations such as "chưa…", "không phải…".
- Plain language in the report language; English paper, method and metric names are fine, but explain each technical term at first use and avoid untranslated jargon in running text.
- Scores discriminate and each carries a reason; adjectives such as "rất mới" need evidence.
- Too thin is a defect (generic Input → Agent → Output diagram, no example, unexplained score); too dense is also a defect (tables replacing explanation, repeated caveats, specification detail in the body) — both are about missing or padded substance, never about missing a target length.

## Visualization selection guide
| Reader needs to understand | Visual | Must show |
|---|---|---|
| Order of work, branches, retries, approvals | Workflow | Named steps, labeled branches, success/failure exits |
| Who owns each step, human-agent handoffs | Swimlane | Actors and cross-lane handoffs, HITL checkpoints |
| Calls between agents, services and tools over time | Sequence | Participants, time order, request/response, failures |
| Status transitions and recovery | State machine | States, events, guards, terminal states |
| Components, trust boundaries, deployment | Architecture | Grouped responsibilities, typed connections, proposed part highlighted |
| Where data/evidence comes from and transforms | Dataflow / provenance | Sources, transformations, stores; data vs control arrows |
| Families of methods | Taxonomy / field map | Sourced categories, multi-membership allowed |
| What prior work covers | Evidence matrix | Capability labels, unknown vs absent, sources |
| Plan or evolution of work | Timeline / roadmap | Published dates separate from proposed milestones |
| Compatible numeric results | Dot / bar / dumbbell / slope | Same protocol or facets, units, baseline, sources; bars start at zero |
| Variation and failure tails | Distribution / interval | Raw samples or adequate summaries; never synthesized CIs |
| Cost–quality or security–utility trade-offs | Scatter / Pareto | Measured comparable coordinates; hypothetical fronts labeled conceptual |
| Failure propagation, causal hypotheses | Failure chain | Hypothesized vs demonstrated links |
| Domain scenes (court, document, screen) | Domain overlay | Real coordinates or visibly illustrative examples |

Use the simplest encoding that carries the claim; tables for exact lookup; no pie, radar or 3D by default; no hover-only facts. A figure title states the takeaway; the subtitle states scope; explanations go in captions, not nodes.

## Output
REPORT.html, REPORT.md, optional REPORT.pdf, figures/ (plan.json, manifest.json, SVG/PNG, data, scripts), appendix sources under artifacts/ when an appendix exists, QA notes in review.md; earlier versions under versions/.

## Quality checklist
- [ ] Body follows the structure with no padding and nothing thin; the appendix holds the technical specification when required.
- [ ] Every developed idea has its own embedded, inspected figure.
- [ ] Scores discriminate; illustrations are labeled; no empty figure box; REPORT.html attached.

## Guardrails
**Never:** fabricate measurements, use a generated image as evidence, hide a missing renderer, present incompatible results as a leaderboard, open an interactive/computer-use browser to inspect a render a CLI tool can screenshot, or rerender the same figure more than twice in total (once to fix, once to confirm).
**Ask first:** external publication or paid image/render services.

## Example
A badminton idea report: literature table with gaps, three ideas scored 1–5, a court overlay for the doubles idea, an architecture for the self-correcting tracker, a failure chain for the trust idea; a recommended project with a ✓/— capability table, baselines including a rule-based tool selector, and a 12-week roadmap because the owner wants to start.

## Report check script

```python
# surveyor-script check v6
import json, os, re, sys
d = sys.argv[1] if len(sys.argv) > 1 else "."
md = open(os.path.join(d, "REPORT.md")).read()
html = open(os.path.join(d, "REPORT.html")).read()
body = md.split("## Tài liệu tham khảo")[0]
sec = re.search(r"(?s)\n## [^\n]*Bức tranh[^\n]*\n(.*?)\n## ", md)
land = sec.group(1) if sec else ""
rows = [l for l in land.splitlines() if l.startswith("|") and "](http" in l]
problems = []
if len(rows) < 8: problems.append(f"Bức tranh nghiên cứu needs a table of 8–12 papers with linked names; found {len(rows)} linked table rows")
nlinks = html.count('href="http')
if nlinks < 8: problems.append(f"REPORT.html has {nlinks} external links; every paper name must be a clickable link")
if not any(os.path.exists(os.path.join(d, sub, f)) for sub in ("work", ".") for f in ("candidates_anchor.jsonl", "anchors.txt")): problems.append("anchor pass not run (no candidates_anchor.jsonl)")
if "nền tảng" not in land.lower(): problems.append("no foundational anchor marked \"nền tảng\" in Bức tranh nghiên cứu")
words = len(re.sub(r"\]\([^)]*\)", "]", body).split())
if words > 3400: problems.append(f"body is {words} words; far over the quick ceiling of 2600 — cut repetition and the longest sections in one rewrite")
elif words > 2600: print(f"REPORT_CHECK WARN body is {words} words (ceiling 2600); note it in review.md, do not loop on cutting")
def types(f):
    p = os.path.join(d, "work", f)
    return [json.loads(l).get("source_type", "paper") for l in open(p, encoding="utf-8") if l.strip().startswith("{")] if os.path.exists(p) else []
ev, cand = types("evidence.jsonl"), types("candidates_free.jsonl")
if any(t != "paper" for t in cand) and not any(t != "paper" for t in ev): problems.append("search found code/models/datasets but evidence.jsonl records none; add the 2–5 most relevant with source_type")
if any(t != "paper" for t in ev) and "ngoài paper" not in md.lower(): problems.append("no \"Ngoài paper\" table for the non-paper sources in evidence.jsonl")
copies = [os.path.relpath(os.path.join(r, f), d) for r, _, fs in os.walk(d) for f in fs if f in ("rs.py", "search.py", "fetch.py", "fig.py", "build_html.py", "check_report.py") and "versions" not in r]
if copies: problems.append("scripts copied into the topic folder (" + ", ".join(copies[:4]) + "); run them from research/scripts/ and delete the copies")
if any(f.startswith("candidates_screened") for f in os.listdir(os.path.join(d, "work"))) if os.path.isdir(os.path.join(d, "work")) else False: problems.append("work/candidates_screened* exists: screen from screen_*.tsv into shortlist.tsv, never rewrite raw candidate rows")
pa = os.path.join(d, "work", "prior_art.md")
pa_txt = open(pa, encoding="utf-8").read() if os.path.exists(pa) else ""
if not re.search(r"verdict:\W*(clear|overlap|scooped)", pa_txt, re.I): problems.append("no work/prior_art.md with a verdict line: run the prior-art kill search (research-surveyor-v2 step 5) before claiming novelty")
ABS = r"(không|chưa) (có )?(ai|dòng|bài|công trình|nghiên cứu|hệ thống|paper) nào|chưa (ai|từng có ai)|(là )?(phương án|cách|hướng|công trình) duy nhất|đầu tiên (đề xuất|làm|giải quyết)|no (prior )?work has|first to"
hit = re.search(ABS, body, re.I)
if hit: problems.append(f"absolute novelty claim \"{hit.group(0)}\": say \"trong N nguồn đã đọc, chưa thấy …\" and name the closest work instead")
if re.search(r"verdict:\W*scooped", pa_txt, re.I) and "scooped" not in open(os.path.join(d, "work", "decisions.md"), encoding="utf-8").read() if os.path.exists(os.path.join(d, "work", "decisions.md")) else False: problems.append("prior_art.md marks an idea scooped but decisions.md does not record dropping or narrowing it")
if re.search(r"(?m)^## .*Phụ lục", md): problems.append("technical appendix present but the owner did not ask for one")
print("REPORT_CHECK " + ("OK" if not problems else "FAIL\n- " + "\n- ".join(problems)))
sys.exit(1 if problems else 0)
```

## Build script

```python
# surveyor-script build v3
import html, os, re, sys
# Standalone REPORT.md -> REPORT.html with no third-party modules: hero, stat cards, numbered sections with a sticky contents rail,
# styled tables with status pills, callouts, framed figures, dark mode and print styles. Fonts load from Google Fonts with system fallbacks.
d = sys.argv[1] if len(sys.argv) > 1 else "."
src = open(os.path.join(d, "REPORT.md"), encoding="utf-8").read()
CSS = """:root{--paper:#fff;--band:#f5f7fa;--ink:#0f172a;--ink2:#334155;--mute:#64748b;--hair:#e2e8f0;--acc:#2563eb;--acc-t:#1e40af;--acc2:#0d9488;--ok:#15803d;--okb:#dcfce7;--part:#b45309;--partb:#fef3c7;--no:#64748b;--nob:#f1f5f9;--warn:#b91c1c;--warnb:#fef2f2}
@media (prefers-color-scheme:dark){:root{--paper:#0b1120;--band:#111a2e;--ink:#e2e8f0;--ink2:#cbd5e1;--mute:#94a3b8;--hair:#1e293b;--acc:#60a5fa;--acc-t:#93c5fd;--acc2:#2dd4bf;--ok:#4ade80;--okb:#052e16;--part:#fbbf24;--partb:#422006;--no:#94a3b8;--nob:#1e293b;--warn:#f87171;--warnb:#2a0f12}figure svg{background:#fff;border-radius:8px}}
*{box-sizing:border-box}html{-webkit-font-smoothing:antialiased}
body{margin:0;background:var(--paper);color:var(--ink);font-family:'Plus Jakarta Sans',-apple-system,'Segoe UI',Arial,sans-serif;font-size:16.5px;line-height:1.7}
.layout{max-width:1240px;margin:0 auto;padding:0 clamp(16px,4vw,48px) 96px;display:grid;grid-template-columns:minmax(0,1fr);gap:48px}
@media (min-width:1180px){.layout{grid-template-columns:220px minmax(0,1fr)}}
nav.toc{display:none}@media (min-width:1180px){nav.toc{display:block;position:sticky;top:24px;align-self:start;margin-top:64px;font-size:13.5px;border-left:2px solid var(--hair);padding-left:14px}}
nav.toc b{display:block;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--mute);margin-bottom:8px}
nav.toc a{display:block;color:var(--ink2);text-decoration:none;padding:4px 0;line-height:1.35}nav.toc a:hover{color:var(--acc-t)}
main{min-width:0;max-width:880px}
header.hero{padding:64px 0 32px;border-bottom:1px solid var(--hair);margin-bottom:8px}
.eyebrow{font-family:'JetBrains Mono',ui-monospace,monospace;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--acc-t);margin-bottom:14px}
h1{font-size:clamp(30px,4vw,46px);line-height:1.12;letter-spacing:-.025em;margin:0 0 18px;font-weight:700;text-wrap:balance}
header.hero p{font-size:1.12em;color:var(--ink2);max-width:68ch}
section{padding:40px 0 8px;border-top:1px solid var(--hair)}section:first-of-type{border-top:0}
h2{font-size:clamp(22px,2.4vw,30px);line-height:1.22;letter-spacing:-.02em;margin:0 0 18px;font-weight:700;text-wrap:balance;display:flex;gap:14px;align-items:baseline}
h2 .n{font-family:'JetBrains Mono',ui-monospace,monospace;font-size:.55em;color:var(--acc);font-weight:500;flex:none}
h3{font-size:1.12em;margin:1.8em 0 .5em;font-weight:650}h4{margin:1.4em 0 .4em}
p,li{color:var(--ink2)}p{margin:0 0 1em;max-width:72ch}strong{color:var(--ink);font-weight:650}
a{color:var(--acc-t);text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px;overflow-wrap:anywhere}
code{font-family:'JetBrains Mono',ui-monospace,monospace;background:var(--band);padding:1px 6px;border-radius:5px;font-size:.86em}
pre{background:var(--band);border:1px solid var(--hair);border-radius:10px;padding:14px;overflow-x:auto;white-space:pre-wrap;font-size:.88em}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;margin:24px 0}
.stat{background:var(--band);border:1px solid var(--hair);border-radius:14px;padding:18px 18px 16px}
.stat .v{font-size:clamp(28px,3.4vw,38px);font-weight:700;letter-spacing:-.03em;color:var(--acc-t);line-height:1.05}
.stat .l{font-size:.9em;color:var(--ink);font-weight:600;margin-top:8px;line-height:1.35}.stat .s{font-size:.8em;color:var(--mute);margin-top:4px;line-height:1.4}
blockquote{margin:1.4em 0;padding:16px 20px;border-left:4px solid var(--acc);background:var(--band);border-radius:0 12px 12px 0;color:var(--ink2)}
blockquote.do{border-color:var(--acc2)}blockquote.risk{border-color:var(--warn);background:var(--warnb)}
blockquote.lead{font-size:1.08em;border:1px solid var(--hair);border-left:4px solid var(--acc);border-radius:12px;padding:20px 22px;box-shadow:0 1px 2px rgba(15,23,42,.05)}
.tw{overflow-x:auto;margin:1.3em 0;border:1px solid var(--hair);border-radius:12px}
table{border-collapse:collapse;width:100%;font-size:.9em}
th{font-family:'JetBrains Mono',ui-monospace,monospace;font-size:.76em;letter-spacing:.06em;text-transform:uppercase;color:var(--mute);font-weight:500;background:var(--band);text-align:left;padding:10px 12px;border-bottom:1px solid var(--hair);white-space:nowrap}
td{padding:10px 12px;border-bottom:1px solid var(--hair);vertical-align:top;overflow-wrap:anywhere;color:var(--ink2)}tr:last-child td{border-bottom:0}tbody tr:hover td{background:var(--band)}
td:first-child{color:var(--ink);font-weight:550}td.n{white-space:nowrap;font-family:'JetBrains Mono',ui-monospace,monospace;color:var(--mute);font-weight:400}
.pill{display:inline-block;padding:1px 9px;border-radius:999px;font-size:.82em;font-weight:600;white-space:nowrap}
.pill.ok{background:var(--okb);color:var(--ok)}.pill.part{background:var(--partb);color:var(--part)}.pill.no{background:var(--nob);color:var(--no)}
figure{margin:2em 0;padding:18px;border:1px solid var(--hair);border-radius:14px;background:var(--paper);text-align:center}
figure svg,figure img{max-width:100%;height:auto}figcaption{font-size:.86em;color:var(--mute);margin-top:12px;text-align:left}
figcaption b{color:var(--ink);font-family:'JetBrains Mono',ui-monospace,monospace;font-size:.92em;margin-right:6px}
section.refs ol,section.refs ul{font-size:.86em;padding-left:1.3em}section.refs li{margin:.35em 0}
footer{margin-top:48px;padding-top:16px;border-top:1px solid var(--hair);font-size:.8em;color:var(--mute)}
@media (max-width:640px){body{font-size:15.5px}header.hero{padding-top:32px}th,td{padding:8px 9px}figure{padding:10px}}
@media print{nav.toc{display:none}.layout{display:block}body{font-size:12pt}a{color:#000}.tw{overflow:visible}figure,table,.stat,blockquote{break-inside:avoid}section{break-before:auto}}"""
nfig = [0]
def inline(t):
    codes = []
    t = re.sub(r"`([^`]+)`", lambda m: codes.append(m.group(1)) or f"\x00{len(codes)-1}\x00", t)
    t = html.escape(t, quote=False)
    t = re.sub(r"\[([^\]]+)\]\((https?://[^)\s]+)\)", r'<a href="\2">\1</a>', t)
    t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)
    t = re.sub(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])", r"<em>\1</em>", t)
    return re.sub(r"\x00(\d+)\x00", lambda m: "<code>" + html.escape(codes[int(m.group(1))]) + "</code>", t)
PILL = {"✓": "ok", "✔": "ok", "có": "ok", "yes": "ok", "một phần": "part", "partial": "part", "~": "part", "—": "no", "-": "no", "không": "no", "no": "no", "✗": "no"}
def cell(c):
    k = c.strip().lower()
    return f"<span class='pill {PILL[k]}'>{html.escape(c.strip())}</span>" if k in PILL else inline(c)
def figure(alt, path, caption):
    nfig[0] += 1
    p = os.path.join(d, path)
    if path.endswith(".svg") and os.path.exists(p):
        body = re.sub(r"<\?xml[^>]*\?>", "", open(p, encoding="utf-8").read())
    elif os.path.exists(p):
        import base64
        body = f'<img alt="{html.escape(alt)}" src="data:image/png;base64,{base64.b64encode(open(p, "rb").read()).decode()}">'
    else:
        body = f"<p><em>Thiếu hình: {html.escape(path)}</em></p>"
    cap = caption or alt
    return f"<figure>{body}<figcaption><b>Hình {nfig[0]}</b>{inline(cap)}</figcaption></figure>"
lines, out, i, secs = src.splitlines(), [], 0, []
while i < len(lines):
    l = lines[i]
    if not l.strip():
        i += 1; continue
    if l.startswith("`" * 3):
        j = i + 1
        while j < len(lines) and not lines[j].startswith("`" * 3): j += 1
        out.append("<pre><code>" + html.escape("\n".join(lines[i+1:j])) + "</code></pre>"); i = j + 1; continue
    m = re.match(r"(#{1,4})\s+(.*)", l)
    if m:
        n = len(m.group(1)); text = re.sub(r"^\d+[.)]\s*", "", m.group(2)) if n == 2 else m.group(2)
        if n == 1: out.append(f"<h1>{inline(text)}</h1>")
        elif n == 2:
            secs.append(text); sid = f"s{len(secs)}"
            refs = re.search(r"tham khảo|references|nguồn", text, re.I)
            out.append(f"\x01<section id='{sid}' class='{'refs' if refs else ''}'><h2><span class='n'>{len(secs):02d}</span>{inline(text)}</h2>")
        else: out.append(f"<h{n}>{inline(text)}</h{n}>")
        i += 1; continue
    if l.strip().startswith("{{STAT:"):
        cards = []
        while i < len(lines) and lines[i].strip().startswith("{{STAT:"):
            parts = [p.strip() for p in lines[i].strip()[7:].rstrip("}").split("|")] + ["", ""]
            cards.append(f"<div class='stat'><div class='v'>{inline(parts[0])}</div><div class='l'>{inline(parts[1])}</div>"
                         + (f"<div class='s'>{inline(parts[2])}</div>" if parts[2] else "") + "</div>"); i += 1
        out.append("<div class='stats'>" + "".join(cards) + "</div>"); continue
    mf = re.match(r"\{\{FIGURE:([\w.-]+)\}\}$", l.strip())
    if mf:
        name = mf.group(1); path = next((f"figures/{name}{e}" for e in ("", ".svg", ".png") if os.path.isfile(os.path.join(d, "figures", name + e))), f"figures/{name}.svg")
        l = f"![{name}]({path})"
    m = re.match(r"!\[([^\]]*)\]\(([^)]+)\)\s*$", l.strip())
    if m:
        cap = ""
        if i + 1 < len(lines) and re.match(r"^\*[^*].*\*$", lines[i+1].strip()):
            cap = lines[i+1].strip()[1:-1]; i += 1
        out.append(figure(m.group(1), m.group(2), cap)); i += 1; continue
    if l.lstrip().startswith("|"):
        rows = []
        while i < len(lines) and lines[i].lstrip().startswith("|"):
            rows.append([c.strip() for c in lines[i].strip().strip("|").split("|")]); i += 1
        head, body = rows[0], [r for r in rows[1:] if not all(re.fullmatch(r":?-{2,}:?", c) for c in r)]
        t = "<div class='tw'><table><thead><tr>" + "".join(f"<th>{inline(c)}</th>" for c in head) + "</tr></thead><tbody>"
        t += "".join("<tr>" + "".join((f"<td class='n'>{c}</td>" if re.fullmatch(r"\d{1,3}", c) else f"<td>{cell(c)}</td>") for c in r) + "</tr>" for r in body)
        out.append(t + "</tbody></table></div>"); continue
    if re.match(r"\s*([-*]|\d+\.)\s+", l):
        tag = "ol" if re.match(r"\s*\d+\.", l) else "ul"; items = []
        while i < len(lines) and (re.match(r"\s*([-*]|\d+\.)\s+", lines[i]) or (lines[i].startswith("  ") and lines[i].strip())):
            if re.match(r"\s*([-*]|\d+\.)\s+", lines[i]): items.append(re.sub(r"^\s*([-*]|\d+\.)\s+", "", lines[i]))
            else: items[-1] += " " + lines[i].strip()
            i += 1
        out.append(f"<{tag}>" + "".join(f"<li>{inline(x)}</li>" for x in items) + f"</{tag}>"); continue
    if l.startswith(">"):
        q = []
        while i < len(lines) and lines[i].startswith(">"): q.append(lines[i][1:].strip()); i += 1
        txt = " ".join(q); low = txt.lower()[:40]
        kind = "risk" if re.search(r"rủi ro|cảnh báo|lưu ý|risk", low) else "do" if re.search(r"nên làm|khuyến nghị|kết luận|recommend", low) else ""
        if not any("<section" in o or "<h2" in o for o in out): kind = "lead"
        out.append(f"<blockquote class='{kind}'>" + inline(txt) + "</blockquote>"); continue
    para = []
    while i < len(lines) and lines[i].strip() and not re.match(r"(#{1,4}\s|`{3}|\||!\[|>|\s*([-*]|\d+\.)\s)", lines[i]):
        para.append(lines[i].strip()); i += 1
    out.append("<p>" + inline(" ".join(para)) + "</p>")
title = re.search(r"(?m)^#\s+(.*)", src)
# Close sections: each \x01 marker opens one; everything before the first is the hero.
body_html, opened = "", False
for o in out:
    if o.startswith("\x01"):
        body_html += ("</section>" if opened else "</header>") + o[1:]; opened = True
    else:
        body_html += o + "\n"
body_html = "<header class='hero'><div class='eyebrow'>QACI Surveyor · Báo cáo nghiên cứu</div>" + body_html + ("</section>" if opened else "</header>")
toc = "<nav class='toc'><b>Mục lục</b>" + "".join(f"<a href='#s{k}'>{html.escape(re.sub(r'[*`]', '', t))}</a>" for k, t in enumerate(secs, 1)) + "</nav>"
FONTS = ("<link rel='preconnect' href='https://fonts.googleapis.com'><link rel='preconnect' href='https://fonts.gstatic.com' crossorigin>"
         "<link href='https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap' rel='stylesheet'>")
doc = (f"<!DOCTYPE html><html lang='vi'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'>"
       f"<title>{html.escape(title.group(1) if title else 'Report')}</title>{FONTS}<style>{CSS}</style></head><body>"
       f"<div class='layout'>{toc}<main>{body_html}<footer>Tạo bởi QACI Surveyor · số liệu và trích dẫn có trong work/evidence.jsonl</footer></main></div></body></html>")
open(os.path.join(d, "REPORT.html"), "w", encoding="utf-8").write(doc)
nlinks = doc.count('href="http')
print(f"BUILD_OK figures={nfig[0]} links={nlinks} bytes={len(doc)}")
# One small QA screenshot of the top of the page (hero, first table) as JPEG; the model views only this file.
import shutil, subprocess
chrome = next((p for p in ("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", shutil.which("google-chrome") or "",
                           shutil.which("chromium") or "", shutil.which("chromium-browser") or "") if p and os.path.exists(p)), None)
if chrome:
    qa = os.path.join(d, "work", "qa"); os.makedirs(qa, exist_ok=True); png = os.path.join(qa, "page.png"); jpg = os.path.join(qa, "page.jpg")
    subprocess.run([chrome, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--window-size=1100,2000", f"--screenshot={png}",
                    "file://" + os.path.abspath(os.path.join(d, "REPORT.html"))], capture_output=True, timeout=60)
    if os.path.exists(png):
        if shutil.which("sips"): subprocess.run(["sips", "-Z", "1400", "-s", "format", "jpeg", png, "--out", jpg], capture_output=True)
        else:
            try:
                from PIL import Image
                im = Image.open(png).convert("RGB"); im.thumbnail((1400, 1400)); im.save(jpg, quality=80)
            except Exception: jpg = png
        if jpg != png and os.path.exists(jpg): os.remove(png)
        print("QA_SHOT " + os.path.relpath(jpg, d))
else:
    print("QA_SHOT none (no headless Chrome); inspect figures only")
```
