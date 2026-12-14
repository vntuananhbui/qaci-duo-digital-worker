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
4. **Write the body, then the appendix, then build HTML.** **Write REPORT.md exactly once** in one Write call, aiming at ~2,200 words; never rewrite the whole file afterwards. A word-count WARN from the check is fixed, if at all, by one Edit that shortens the single longest section — a second full draft costs ~5 minutes and has never improved a report. Every paper named in the body is a markdown link to its URL (not "arXiv:2611.02912" as plain text). **Page opening (the build script styles it as a hero):** right after the `#` title write, before the first `##`: one 1–2 sentence lede paragraph with the answer; then 3 key-number lines `{{STAT: <value> | <label> | <short context>}}` (each value traced to evidence.jsonl or to this run's counts, e.g. sources read, the closest work's headline number); then one callout `> **Nên làm:** <the recommendation in one sentence>`. Do not number `##` headings yourself (the script adds 01, 02 …). In capability/comparison tables write cells as exactly `✓`, `một phần` or `—` so they render as colored pills; start a callout with `**Rủi ro:**` for the main risk. Plan the word budget before writing (aim for ~2,200 words so the first draft passes the 2,600 ceiling; writing long and cutting later doubles the writing time), then write REPORT.md in one Write call (draft the whole body in one go from decisions.md, ideas.jsonl and evidence.jsonl, not section by section with re-reads), in one voice (quick depth never delegates sections/ drafts), then build REPORT.html with the *Build script* below (run `python3 $S/build_html.py .` in the topic folder; it needs no third-party module and already handles inline SVG, numbered captions, responsive scrollable tables and print styles). Place a figure as its own line `![caption](figures/<id>.svg)` (or `{{FIGURE:<id>}}`). When work/graph.json or facet tags in evidence.jsonl exist, the build adds the **Đồ thị bằng chứng** block by itself at the end of the field map (Bức tranh nghiên cứu, or Các cách làm chính on the fast path): the kept papers coloured by branch, the foundations they share in grey, the facets as diamonds; citation arrows only from OpenAlex / Semantic Scholar references, dashed paper–facet links marked as Surveyor's, each edge with its source, a node list that works without JavaScript, and one sentence instead of arrows when no citation data came back. Never draw a citation network as a figure or add an edge by hand. Never write your own Markdown converter, install `markdown`, or tune CSS for narrow screens — the script's layout is already checked. Fix defects in place rather than regenerating files.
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
   10. **Thuật ngữ** (when more than ~5 technical terms) and **Tài liệu tham khảo** — newest first, one source per line, `First-author et al. (MM/YYYY). [Title](link)`: numbered, only sources inside the window that the body cites. Foundational and other older sources follow, unnumbered, under "**Nền tảng (ngoài khoảng năm, không tính vào nguồn khảo sát):**", one per line ending " — làm nền" (" — làm nền, ngoại lệ theo yêu cầu của bạn" for a paper the owner asked for). fast.py and edit.py write it this way. A count the report states (references, papers read in full) is the same number everywhere and matches the list and the ledger. Header shows date and search window.
   A survey keeps 1, 2 (with a fuller synthesis and its figure), 8 and 10; a novelty check keeps 1, 2, the variants as in 3–4, 8 and 10. Headings, badges and the illustration label are given here in Vietnamese; translate them into the report language.
   **Technical appendix** ("Phụ lục kỹ thuật", after the conclusion, each item in a `<details open>` block with a one-line takeaway). Depth is fixed at quick, so never write it unless the owner's own message literally asks for implementation detail or an appendix; "ý tưởng viết được paper" or a roadmap request is not such an ask. Omit it and artifacts/ by default. It covers the recommended project only: operational specification (state, observable signals, actions, decision rule or pseudocode, how estimates are obtained, update/stop rules, missing-information behavior; variables explained; heuristics labeled), a step-by-step trace of one scenario under the proposal and baselines, a detailed experiment matrix (ablations, sample-size limits) and a resource table (stack, model-call/compute assumptions, no invented prices). Body and appendix describe the same method.
5. **Run the report check (mandatory, ~5 seconds).** Run `python3 $S/check_report.py .` in the topic folder after building REPORT.html. Besides structure it fails what readers caught in earlier reports: references outside the window or never cited, background lines without their mark, a date earlier than the paper's arXiv number, server paths, work-file or script names and email addresses in the report, one count stated as two numbers, and a strengths-and-weaknesses question without that table at the top; a facet with no source whose paragraph does not say "chưa đủ bằng chứng", the closest or most relevant paper left unread while a less relevant one was read (read it, or record why in decisions.md), a page that loads anything but fonts from the network, and a missing evidence graph. On `REPORT_CHECK FAIL`, fix every listed item now (run the anchor pass if missing, turn the landscape into a linked table, remove the appendix), rebuild once and rerun until `REPORT_CHECK OK`; copy the final line into review.md. Never hand a FAIL report to review or the owner.
5b. **Render and inspect.** Find a one-shot CLI renderer, in this order, and run it through the shell tool: headless Chrome/Chromium `--screenshot`, Playwright's own screenshot script, `rsvg-convert`/resvg, `cairosvg`. Do not open an interactive/computer-use browser (a tool that clicks, types or drives a visible window) just to look at a static REPORT.html or SVG — that is for browsing the web, not for rendering a file you already have; it is slower per check and has no reason to run more than a one-shot renderer here. Visual QA is exactly one pass of at most 2 minutes: build_html.py already saved the only page screenshot, work/qa/page.jpg (top of the page, ≤1400 px, printed as QA_SHOT): view that file once and take no other page screenshot — every full-page PNG costs ~100k tokens. Render every figure to PNG at ≤900 px wide, once; export REPORT.pdf if the browser can print. Never crop pages into segments, write scroll scripts, or re-screenshot the whole report after a fix — after the single fix pass, check only the changed figure PNG. Each extra full-report screenshot round costs ~2 minutes and has never changed the recommendation. Check overlap, clipping, empty boxes, legends, units, contrast and Vietnamese glyphs; fix and rerender **at most once per figure** — if the second render still has a defect, ship it with the defect noted in review.md rather than rerendering again; hand the PNGs to `review-research-v2`. Without a renderer, use a layout-managing tool, record the gap and label the delivery an uninspected draft in chat.
6. **Deliver.** After `review-research-v2` accepts, attach with `attach_file` in the same turn as the reply (check its schema): REPORT.html first, then REPORT.pdf if exported, then every figure PNG that adds something the owner would act on beyond what is already inline in REPORT.html — there is no fixed count to hit; attach one or attach all of them, driven by whether each earns its place, not by a quota. Never attach REPORT.md unless asked, QA screenshots or intermediate renders, and never give a server path as the delivery. If HTML is rejected, attach a verified PDF with the figures. The reply opens with the answer in the shape the question asks (for ideas: the project, fallback and first step), in the report language, with no folder path, file name other than the attachments, or account of how the work was checked.

## Figure script
```python
# surveyor-script fig v10
import re, json, sys, textwrap
from html import escape
C = {"existing": ("#f1f5f9", "#64748b"), "proposed": ("#dbeafe", "#2563eb"), "data": ("#dcfce7", "#16a34a"),
     "risk": ("#fee2e2", "#dc2626"), "human": ("#fef3c7", "#d97706"), "input": ("#ffedd5", "#ea580c"), "output": ("#dcfce7", "#16a34a")}
INK = {"existing": "#334155", "proposed": "#1e40af", "data": "#166534", "risk": "#b91c1c", "human": "#92400e", "input": "#c2410c", "output": "#166534"}
FONT = "font-family=\"'Be Vietnam Pro','Segoe UI',system-ui,sans-serif\""
SERIF = "'Newsreader',Georgia,serif"
def wrap(s, n): return textwrap.wrap(str(s), n)[:3] or [""]
def head(w, h, title, sub):
    out = [f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {w} {h}' width='100%' style='max-width:{w}px' {FONT}>",
           f"<rect width='{w}' height='{h}' fill='#fff'/>",
           f"<text x='24' y='40' font-size='25' font-weight='500' fill='#0f172a' font-family=\"{SERIF}\">{escape(title)}</text>"]
    if sub: out.append(f"<text x='24' y='62' font-size='13' fill='#64748b' letter-spacing='.02em'>{escape(sub)}</text>")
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
        lab = s.get("legend", {}).get(k, {"existing": "đã có", "proposed": "phần đề xuất", "input": "đầu vào", "data": "dữ liệu", "risk": "rủi ro / xoá", "output": "đầu ra", "human": "con người"}.get(k, k))
        out.append(f"<rect x='{lx}' y='{y}' width='14' height='14' rx='4' fill='{C.get(k, C['existing'])[0]}' stroke='{C.get(k, C['existing'])[1]}' stroke-width='1.6'/>"
                   f"<text x='{lx+21}' y='{y+12}' font-size='13' fill='#334155'>{escape(lab)}</text>")
        lx += 40 + 7.4 * len(lab)
def flow(s):
    # Top-down layered layout (reads like a slide on any screen): each rank is a row, siblings side by side, elbow connectors.
    nodes = {n["id"]: n for n in s["nodes"]}; edges = s.get("edges", [])
    edges = [list(e) + [""] * (3 - len(e)) if len(e) < 3 else list(e) for e in edges if e[0] in nodes and e[1] in nodes]
    # mark cycle-closing edges as back edges (DFS in declaration order) so loops never break the layout
    state = {}
    def dfs(u):
        state[u] = 1
        for e in edges:
            if e[0] != u or (len(e) > 3 and e[3] == "back"): continue
            v = e[1]
            if state.get(v) == 1: e[3:] = ["back"]
            elif v not in state: dfs(v)
        state[u] = 2
    for i in nodes:
        if i not in state: dfs(i)
    rank = {i: 0 for i in nodes}
    for _ in nodes:
        for e in edges:
            a, b = e[0], e[1]
            if rank[b] <= rank[a] and not (len(e) > 3 and e[3] == "back"): rank[b] = rank[a] + 1
    order = sorted(set(rank.values())); rank = {i: order.index(r) for i, r in rank.items()}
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
        dash = 'stroke-dasharray="6 4" ' if back else ''
        out.append(f"<path d='{d}' fill='none' stroke='{col}' stroke-width='2.2' stroke-linejoin='round' {dash}marker-end='url(#a)'/>")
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

PALETTE = ["#5e7a9b", "#7c8f6f", "#b8915a", "#6e6479", "#9c6b50", "#4f5d75", "#8a9a7b", "#a3876a"]  # never the accent: that marks the proposed part
def timeline(s):
    # {"events":[{"date":"2023-05","label":"Paper","sub":"what it added","kind":"existing|proposed"}]}
    ev = s["events"][:10]; n = len(ev); w = 980; step = (w - 120) / max(n - 1, 1); h = 360
    out = head(w, h, s["title"], s.get("subtitle")); y = 195
    out.append(f"<line x1='50' y1='{y}' x2='{w-50}' y2='{y}' stroke='#cbd5e1' stroke-width='4' stroke-linecap='round'/>")
    for i, e in enumerate(ev):
        x = 60 + i * step; col = "#ea580c" if e.get("kind") == "proposed" else PALETTE[i % len(PALETTE)]; up = i % 2 == 0
        ty = y - 40 if up else y + 50
        out.append(f"<line x1='{x}' y1='{y}' x2='{x}' y2='{y-28 if up else y+28}' stroke='{col}' stroke-width='2'/>"
                   f"<circle cx='{x}' cy='{y}' r='9' fill='{col}' stroke='#fff' stroke-width='3'/>"
                   f"<text x='{x}' y='{y+(26 if up else -16)}' font-size='12' font-weight='700' text-anchor='middle' fill='{col}'>{escape(str(e.get('date','')))}</text>")
        lines = wrap(e["label"], 16)[:2] + [("·" + l) for l in wrap(e.get("sub", ""), 18)[:2]]
        for k, ln in enumerate(lines if not up else lines[::-1]):
            sub = ln.startswith("·"); ln = ln.lstrip("·")
            yy = ty - k * 19 if up else ty + k * 19
            out.append(f"<text x='{x}' y='{yy}' font-size='{13.5 if sub else 16}' font-weight='{400 if sub else 700}' text-anchor='middle' fill='{'#475569' if sub else '#0f172a'}'>{escape(ln)}</text>")
    if s.get("note"): out.append(f"<text x='24' y='{h-16}' font-size='12.5' fill='#64748b'>{escape(s['note'])}</text>")
    return out + ["</svg>"]
def quadrant(s):
    # positioning map: {"x":{"label","low","high"},"y":{...},"points":[{"label","x":0-1,"y":0-1,"kind"}],"quadrants":["TL","TR","BL","BR"]}
    w, h = 860, 640; X0, Y0, PW, PH = 110, 80, 680, 470
    out = head(w, h, s["title"], s.get("subtitle"))
    tints = ["#eff6ff", "#fff7ed", "#f8fafc", "#f0fdf4"]
    for k, (qx, qy) in enumerate([(0, 0), (1, 0), (0, 1), (1, 1)]):
        out.append(f"<rect x='{X0+qx*PW/2}' y='{Y0+qy*PH/2}' width='{PW/2}' height='{PH/2}' fill='{tints[k]}'/>")
        q = (s.get("quadrants") or ["", "", "", ""])[k]
        if q and re.fullmatch(r"(?i)(top|bottom)[- ](left|right)|[TB][LR]", q.strip()): q = ""  # schema placeholders, not labels
        if q: out.append(f"<text x='{X0+qx*PW/2+12}' y='{Y0+qy*PH/2+22}' font-size='12.5' font-weight='600' fill='#94a3b8'>{escape(q)}</text>")
    out.append(f"<rect x='{X0}' y='{Y0}' width='{PW}' height='{PH}' fill='none' stroke='#cbd5e1' stroke-width='1.5'/>"
               f"<line x1='{X0+PW/2}' y1='{Y0}' x2='{X0+PW/2}' y2='{Y0+PH}' stroke='#cbd5e1' stroke-dasharray='4 4'/>"
               f"<line x1='{X0}' y1='{Y0+PH/2}' x2='{X0+PW}' y2='{Y0+PH/2}' stroke='#cbd5e1' stroke-dasharray='4 4'/>")
    ax, ay = s["x"], s["y"]
    out.append(f"<text x='{X0+PW/2}' y='{Y0+PH+44}' font-size='14' font-weight='700' text-anchor='middle' fill='#0f172a'>{escape(ax['label'])} →</text>"
               f"<text x='{X0}' y='{Y0+PH+22}' font-size='12' fill='#64748b'>{escape(ax.get('low',''))}</text>"
               f"<text x='{X0+PW}' y='{Y0+PH+22}' font-size='12' text-anchor='end' fill='#64748b'>{escape(ax.get('high',''))}</text>"
               f"<text transform='translate({X0-50},{Y0+PH/2}) rotate(-90)' font-size='14' font-weight='700' text-anchor='middle' fill='#0f172a'>{escape(ay['label'])} →</text>"
               f"<text x='{X0-8}' y='{Y0+PH}' font-size='12' text-anchor='end' fill='#64748b'>{escape(ay.get('low',''))}</text>"
               f"<text x='{X0-8}' y='{Y0+12}' font-size='12' text-anchor='end' fill='#64748b'>{escape(ay.get('high',''))}</text>")
    seen = {}
    for i, pt in enumerate(s["points"]):
        x = X0 + 20 + pt["x"] * (PW - 40); y = Y0 + PH - 20 - pt["y"] * (PH - 40); prop = pt.get("kind") == "proposed"
        key = (round(x / 18), round(y / 18)); n = seen.get(key, 0); seen[key] = n + 1
        if n: x += 22 * n; y -= 16 * n  # points on the same spot are offset so labels do not overlap
        col = "#ea580c" if prop else PALETTE[i % len(PALETTE)]
        out.append(f"<circle cx='{x}' cy='{y}' r='{13 if prop else 9}' fill='{col}' fill-opacity='{1 if prop else 0.85}' stroke='#fff' stroke-width='3'/>"
                   + (f"<text x='{x-16}' y='{y+5}' text-anchor='end'" if x > X0 + PW * 0.6 else f"<text x='{x+16}' y='{y+5}'") + f" font-size='{14 if prop else 13}' font-weight='{800 if prop else 600}' fill='{col}' paint-order='stroke' stroke='#fff' stroke-width='4'>{escape(pt['label'][:28])}</text>")
    if s.get("note"): out.append(f"<text x='24' y='{h-14}' font-size='12.5' fill='#64748b'>{escape(s['note'])}</text>")
    return out + ["</svg>"]
def cards(s):
    # side-by-side comparison cards: {"cards":[{"title","tag","points":["..."],"kind"}]}
    cs = s["cards"][:4]; n = len(cs); CW = 250; G = 22; w = 48 + n * CW + (n - 1) * G
    h = 260 + max(sum(17 * len(textwrap.wrap(p, 29)[:3]) + 8 for p in c.get("points", [])[:5]) for c in cs)
    out = head(w, h, s["title"], s.get("subtitle"))
    for i, c in enumerate(cs):
        x = 24 + i * (CW + G); prop = c.get("kind") == "proposed"; col = "#ea580c" if prop else PALETTE[i % len(PALETTE)]
        out.append(f"<rect x='{x}' y='84' width='{CW}' height='{h-120}' rx='16' fill='{'#fff7ed' if prop else '#fff'}' stroke='{col}' stroke-width='{2.6 if prop else 1.6}'/>"
                   f"<rect x='{x}' y='84' width='{CW}' height='10' rx='5' fill='{col}'/>")
        if c.get("tag"): out.append(f"<rect x='{x+16}' y='108' width='{min(CW-32, 24+8.6*len(c['tag']))}' height='24' rx='12' fill='{col}' fill-opacity='0.14'/><text x='{x+26}' y='125' font-size='12' font-weight='700' fill='{col}'>{escape(c['tag'])}</text>")
        yy = 162
        for ln in wrap(c["title"], 24)[:2]:
            out.append(f"<text x='{x+16}' y='{yy}' font-size='16.5' font-weight='800' fill='#0f172a'>{escape(ln)}</text>"); yy += 21
        yy += 10
        for p in c.get("points", [])[:5]:
            ls = textwrap.wrap(p, 29)[:3]
            out.append(f"<circle cx='{x+21}' cy='{yy-4}' r='3.5' fill='{col}'/>")
            for ln in ls:
                out.append(f"<text x='{x+32}' y='{yy}' font-size='13' fill='#334155'>{escape(ln)}</text>"); yy += 17
            yy += 8
    if s.get("note"): out.append(f"<text x='24' y='{h-14}' font-size='12.5' fill='#64748b'>{escape(s['note'])}</text>")
    return out + ["</svg>"]
def radar(s):
    # {"axes":["..."],"series":[{"label","values":[0-5],"kind"}],"max":5}
    import math
    axes = s["axes"]; n = len(axes); M = s.get("max", 5); cx, cy, R = 360, 340, 210; w, h = 900, 640
    out = head(w, h, s["title"], s.get("subtitle"))
    P = lambda i, r: (cx + r * math.sin(2 * math.pi * i / n), cy - r * math.cos(2 * math.pi * i / n))
    for lv in range(1, M + 1):
        pts = " ".join(f"{x:.1f},{y:.1f}" for x, y in (P(i, R * lv / M) for i in range(n)))
        out.append(f"<polygon points='{pts}' fill='{'#f8fafc' if lv % 2 else '#fff'}' stroke='#e2e8f0'/>")
    for i, a in enumerate(axes):
        x, y = P(i, R); lx, ly = P(i, R + 30)
        anchor = "middle" if abs(lx - cx) < 20 else ("start" if lx > cx else "end")
        out.append(f"<line x1='{cx}' y1='{cy}' x2='{x:.1f}' y2='{y:.1f}' stroke='#e2e8f0'/>")
        for k, ln in enumerate(wrap(a, 18)[:2]):
            out.append(f"<text x='{lx:.1f}' y='{ly+4+k*15:.1f}' font-size='13' font-weight='600' text-anchor='{anchor}' fill='#334155'>{escape(ln)}</text>")
    for j, se in enumerate(s["series"][:4]):
        prop = se.get("kind") == "proposed"; col = "#ea580c" if prop else PALETTE[j % len(PALETTE)]
        pts = " ".join(f"{x:.1f},{y:.1f}" for x, y in (P(i, R * min(v, M) / M) for i, v in enumerate(se["values"])))
        out.append(f"<polygon points='{pts}' fill='{col}' fill-opacity='{0.22 if prop else 0.1}' stroke='{col}' stroke-width='{3 if prop else 2}'/>")
        ly = 110 + j * 30
        out.append(f"<rect x='690' y='{ly-12}' width='16' height='16' rx='4' fill='{col}'/><text x='714' y='{ly+1}' font-size='13.5' font-weight='{800 if prop else 600}' fill='#0f172a'>{escape(se['label'][:22])}</text>")
    out.append(f"<text x='24' y='{h-16}' font-size='12.5' fill='#64748b'>{escape(s.get('note', 'Điểm 0–' + str(M) + ' do người viết ước lượng từ nguồn đã đọc'))}</text>")
    return out + ["</svg>"]

def _axes(out, X0, Y0, PW, PH, xmin, xmax, ymin, ymax, xl, yl, ticks=5):
    ticks = max(1, round((ymax - ymin) / ((ymax - ymin) / 5)))
    for k in range(ticks + 1):
        yv = ymin + (ymax - ymin) * k / ticks; y = Y0 + PH - PH * k / ticks
        out.append(f"<line x1='{X0}' y1='{y:.1f}' x2='{X0+PW}' y2='{y:.1f}' stroke='#eef2f7'/><text x='{X0-8}' y='{y+4:.1f}' font-size='12' text-anchor='end' fill='#64748b'>{yv:.4g}</text>")
        xv = xmin + (xmax - xmin) * k / ticks; x = X0 + PW * k / ticks
        out.append(f"<text x='{x:.1f}' y='{Y0+PH+20}' font-size='12' text-anchor='middle' fill='#64748b'>{xv:.4g}</text>")
    out.append(f"<line x1='{X0}' y1='{Y0+PH}' x2='{X0+PW}' y2='{Y0+PH}' stroke='#94a3b8'/><line x1='{X0}' y1='{Y0}' x2='{X0}' y2='{Y0+PH}' stroke='#94a3b8'/>"
               f"<text x='{X0+PW/2}' y='{Y0+PH+46}' font-size='13.5' font-weight='700' text-anchor='middle' fill='#0f172a'>{escape(xl)}</text>"
               f"<text transform='translate({X0-52},{Y0+PH/2}) rotate(-90)' font-size='13.5' font-weight='700' text-anchor='middle' fill='#0f172a'>{escape(yl)}</text>")
def _rng(vals, pad=0.08):
    import math
    lo, hi = min(vals), max(vals); d = (hi - lo) or abs(hi) or 1; lo, hi = lo - d * pad, hi + d * pad
    raw = (hi - lo) / 5; mag = 10 ** math.floor(math.log10(raw)); step = next(m * mag for m in (1, 2, 2.5, 5, 10) if m * mag >= raw)
    return math.floor(lo / step) * step, math.ceil(hi / step) * step
def scatter(s):
    # published numbers only: {"x":{"label"},"y":{"label"},"points":[{"label","x","y","kind"}],"frontier":true,"source"}
    pts = s["points"]; w, h = 900, 600; X0, Y0, PW, PH = 100, 80, 700, 420
    xmin, xmax = _rng([p["x"] for p in pts]); ymin, ymax = _rng([p["y"] for p in pts])
    out = head(w, h, s["title"], s.get("subtitle")); _axes(out, X0, Y0, PW, PH, xmin, xmax, ymin, ymax, s["x"]["label"], s["y"]["label"])
    X = lambda v: X0 + (v - xmin) / (xmax - xmin) * PW; Y = lambda v: Y0 + PH - (v - ymin) / (ymax - ymin) * PH
    if s.get("frontier"):
        best, fr = -1e18, []
        for p in sorted(pts, key=lambda p: -p["x"]):
            if p["y"] > best: fr.append(p); best = p["y"]
        fr.sort(key=lambda p: p["x"])
        out.append("<polyline points='" + " ".join(f"{X(p['x']):.1f},{Y(p['y']):.1f}" for p in fr) + "' fill='none' stroke='#94a3b8' stroke-width='2' stroke-dasharray='6 4'/>")
    for i, p in enumerate(pts):
        col = "#ea580c" if p.get("kind") == "proposed" else PALETTE[i % len(PALETTE)]
        out.append(f"<circle cx='{X(p['x']):.1f}' cy='{Y(p['y']):.1f}' r='8' fill='{col}' stroke='#fff' stroke-width='2.5'/>"
                   f"<text x='{X(p['x'])+12:.1f}' y='{Y(p['y'])+4:.1f}' font-size='12.5' font-weight='600' fill='{col}' paint-order='stroke' stroke='#fff' stroke-width='4'>{escape(str(p['label'])[:26])}</text>")
    out.append(f"<text x='24' y='{h-14}' font-size='12' fill='#64748b'>{escape(s.get('source', ''))}</text>")
    return out + ["</svg>"]
def line(s):
    # {"x":{"label"},"y":{"label"},"series":[{"label","points":[[x,y],...]}],"source"}
    ser = s["series"][:6]; w, h = 900, 580; X0, Y0, PW, PH = 100, 80, 600, 400
    xs = [p[0] for se in ser for p in se["points"]]; ys = [p[1] for se in ser for p in se["points"]]
    xmin, xmax = _rng(xs, 0); ymin, ymax = _rng(ys)
    out = head(w, h, s["title"], s.get("subtitle")); _axes(out, X0, Y0, PW, PH, xmin, xmax, ymin, ymax, s["x"]["label"], s["y"]["label"])
    X = lambda v: X0 + (v - xmin) / (xmax - xmin) * PW; Y = lambda v: Y0 + PH - (v - ymin) / (ymax - ymin) * PH
    for j, se in enumerate(ser):
        col = "#ea580c" if se.get("kind") == "proposed" else PALETTE[j % len(PALETTE)]; P = sorted(se["points"])
        out.append("<polyline points='" + " ".join(f"{X(a):.1f},{Y(b):.1f}" for a, b in P) + f"' fill='none' stroke='{col}' stroke-width='3' stroke-linejoin='round'/>")
        out += [f"<circle cx='{X(a):.1f}' cy='{Y(b):.1f}' r='4.5' fill='{col}'/>" for a, b in P]
        out.append(f"<rect x='{X0+PW+24}' y='{Y0+j*28}' width='14' height='14' rx='4' fill='{col}'/><text x='{X0+PW+44}' y='{Y0+j*28+12}' font-size='13' fill='#0f172a'>{escape(se['label'][:20])}</text>")
    out.append(f"<text x='24' y='{h-14}' font-size='12' fill='#64748b'>{escape(s.get('source', ''))}</text>")
    return out + ["</svg>"]
def heatmap(s):
    # {"rows":[...],"cols":[...],"values":[[num|null]],"unit":"%","higher_better":true,"source"}
    rows, cols, vals = s["rows"], s["cols"], s["values"]; RW, CW, RH = 200, 112, 40
    w = 48 + RW + CW * len(cols); h = 150 + RH * len(rows)
    flat = [v for r in vals for v in r if isinstance(v, (int, float))]; lo, hi = (min(flat), max(flat)) if flat else (0, 1)
    out = head(w, h, s["title"], s.get("subtitle")); y0 = 84
    for j, c in enumerate(cols):
        for k, ln in enumerate(wrap(c, 14)[:2]): out.append(f"<text x='{24+RW+j*CW+CW/2}' y='{y0+k*15}' font-size='12.5' font-weight='700' text-anchor='middle' fill='#0f172a'>{escape(ln)}</text>")
    for i, r in enumerate(rows):
        y = y0 + 30 + i * RH
        out.append(f"<text x='{24+RW-12}' y='{y+RH/2+4}' font-size='13' text-anchor='end' fill='#0f172a'>{escape(str(r)[:26])}</text>")
        for j, v in enumerate(vals[i]):
            if isinstance(v, (int, float)):
                t = (v - lo) / ((hi - lo) or 1); t = t if s.get("higher_better", True) else 1 - t
                col = f"hsl({int(8 + t * 150)},70%,{int(88 - t * 30)}%)"; txt = f"{v:g}{s.get('unit', '')}"
            else: col, txt = "#f8fafc", "—"
            out.append(f"<rect x='{24+RW+j*CW+3}' y='{y+3}' width='{CW-6}' height='{RH-6}' rx='6' fill='{col}'/><text x='{24+RW+j*CW+CW/2}' y='{y+RH/2+5}' font-size='13' font-weight='600' text-anchor='middle' fill='#0f172a'>{escape(txt)}</text>")
    out.append(f"<text x='24' y='{h-16}' font-size='12' fill='#64748b'>{escape(s.get('source', ''))}</text>")
    return out + ["</svg>"]
def tree(s):
    # taxonomy: {"root":"...","children":[{"label","sub","children":[{"label"}]}]}
    kids = s["children"][:6]; n = len(kids); CW = 200; G = 18; w = max(760, 48 + n * CW + (n - 1) * G)
    leaves = max((len(k.get("children", [])) for k in kids), default=0); h = 300 + leaves * 40
    out = head(w, h, s["title"], s.get("subtitle")); rx = w / 2
    out.append(f"<rect x='{rx-150}' y='80' width='300' height='48' rx='12' fill='#0f172a'/><text x='{rx}' y='110' font-size='15.5' font-weight='700' text-anchor='middle' fill='#fff'>{escape(s['root'][:36])}</text>")
    x0 = (w - (n * CW + (n - 1) * G)) / 2
    for i, k in enumerate(kids):
        x = x0 + i * (CW + G); col = PALETTE[i % len(PALETTE)]; cx = x + CW / 2
        out.append(f"<path d='M{rx},128 V150 H{cx} V170' fill='none' stroke='#cbd5e1' stroke-width='2'/>"
                   f"<rect x='{x}' y='170' width='{CW}' height='56' rx='12' fill='{col}' fill-opacity='.12' stroke='{col}' stroke-width='2'/>")
        for q, ln in enumerate(wrap(k["label"], 22)[:2]): out.append(f"<text x='{cx}' y='{193+q*17}' font-size='14' font-weight='700' text-anchor='middle' fill='{col}'>{escape(ln)}</text>")
        for m, c in enumerate(k.get("children", [])[:8]):
            yy = 246 + m * 40
            out.append(f"<path d='M{x+14},226 V{yy+16} H{x+24}' fill='none' stroke='{col}' stroke-opacity='.5' stroke-width='1.6'/>"
                       f"<rect x='{x+24}' y='{yy}' width='{CW-24}' height='32' rx='8' fill='#fff' stroke='#e2e8f0'/><text x='{x+34}' y='{yy+21}' font-size='12.5' fill='#334155'>{escape(str(c.get('label', c))[:26])}</text>")
    return out + ["</svg>"]

def funnel(s):
    # PRISMA-style search funnel from real pipeline counts: {"stages":[{"label","n","note"}]}
    st = s["stages"]; w = 860; h = 110 + len(st) * 74; out = head(w, h, s["title"], s.get("subtitle"))
    mx = max(x["n"] for x in st) or 1; cols = ["#4f46e5", "#2563eb", "#0891b2", "#0d9488", "#16a34a", "#65a30d"]
    for i, x in enumerate(st):
        bw = 220 + 380 * (x["n"] / mx) ** 0.5; y = 84 + i * 74; cx = 330
        out.append(f"<rect x='{cx-bw/2}' y='{y}' width='{bw}' height='50' rx='12' fill='{cols[i % 6]}' fill-opacity='.12' stroke='{cols[i % 6]}' stroke-width='2'/>"
                   f"<text x='{cx}' y='{y+22}' font-size='14' font-weight='700' text-anchor='middle' fill='{cols[i % 6]}'>{escape(x['label'])}</text>"
                   f"<text x='{cx}' y='{y+40}' font-size='13' text-anchor='middle' fill='#334155'>n = {x['n']:,}</text>")
        if x.get("note"):
            out.append(f"<rect x='{cx+bw/2+16}' y='{y+12}' width='{min(270, 20+6.6*len(x['note']))}' height='26' rx='13' fill='#fef2f2' stroke='#fecaca'/><text x='{cx+bw/2+28}' y='{y+29}' font-size='12' fill='#b91c1c'>{escape(x['note'][:40])}</text>")
        if i: out.append(f"<line x1='{cx}' y1='{y-24}' x2='{cx}' y2='{y-2}' stroke='#94a3b8' stroke-width='2'/>")
    return out + ["</svg>"]
def trend(s):
    # papers per year with cumulative line: {"years":[..],"counts":[..],"note"}
    ys, cs = s["years"], s["counts"]; n = len(ys); w, h = 860, 470; X0, Y0, PW, PH = 80, 84, 680, 300
    out = head(w, h, s["title"], s.get("subtitle")); mx = max(cs) or 1; cum = [sum(cs[:i+1]) for i in range(n)]; cm = cum[-1] or 1
    bw = PW / n * 0.56
    for k in range(5):
        y = Y0 + PH - PH * k / 4
        out.append(f"<line x1='{X0}' y1='{y}' x2='{X0+PW}' y2='{y}' stroke='#eef2f7'/><text x='{X0-10}' y='{y+4}' font-size='12' text-anchor='end' fill='#64748b'>{round(mx*k/4)}</text>"
                   f"<text x='{X0+PW+10}' y='{y+4}' font-size='12' fill='#16a34a'>{round(cm*k/4)}</text>")
    pts = []
    for i in range(n):
        cx = X0 + PW * (i + .5) / n; bh = PH * cs[i] / mx
        out.append(f"<rect x='{cx-bw/2}' y='{Y0+PH-bh}' width='{bw}' height='{bh}' rx='6' fill='#6366f1'/><text x='{cx}' y='{Y0+PH+20}' font-size='12.5' text-anchor='middle' fill='#334155'>{escape(str(ys[i]))}</text>"
                   f"<text x='{cx}' y='{Y0+PH-bh-6}' font-size='12' font-weight='700' text-anchor='middle' fill='#4338ca'>{cs[i]}</text>")
        pts.append(f"{cx:.1f},{Y0+PH-PH*cum[i]/cm:.1f}")
    out.append(f"<polyline points='{' '.join(pts)}' fill='none' stroke='#16a34a' stroke-width='3'/>" + "".join(f"<circle cx='{p.split(',')[0]}' cy='{p.split(',')[1]}' r='4.5' fill='#16a34a'/>" for p in pts))
    out.append(f"<rect x='{X0}' y='{h-40}' width='14' height='14' rx='3' fill='#6366f1'/><text x='{X0+20}' y='{h-28}' font-size='12.5' fill='#334155'>Số bài / năm</text>"
               f"<rect x='{X0+130}' y='{h-40}' width='14' height='14' rx='3' fill='#16a34a'/><text x='{X0+150}' y='{h-28}' font-size='12.5' fill='#334155'>Tích lũy</text>"
               f"<text x='{X0+240}' y='{h-28}' font-size='12' fill='#64748b'>{escape(s.get('note', ''))}</text>")
    return out + ["</svg>"]
def donut(s):
    # {"items":[{"label","value"}],"center":"text"}
    import math
    it = s["items"][:8]; tot = sum(i["value"] for i in it) or 1; w, h = 820, 440; cx, cy, R, r = 230, 250, 150, 88
    out = head(w, h, s["title"], s.get("subtitle")); a0 = -math.pi / 2
    for k, i in enumerate(it):
        a1 = a0 + 2 * math.pi * i["value"] / tot; col = PALETTE[k % len(PALETTE)]; large = 1 if a1 - a0 > math.pi else 0
        P = lambda a, rr: (cx + rr * math.cos(a), cy + rr * math.sin(a))
        (x0, y0), (x1, y1), (x2, y2), (x3, y3) = P(a0, R), P(a1, R), P(a1, r), P(a0, r)
        out.append(f"<path d='M{x0:.1f},{y0:.1f} A{R},{R} 0 {large} 1 {x1:.1f},{y1:.1f} L{x2:.1f},{y2:.1f} A{r},{r} 0 {large} 0 {x3:.1f},{y3:.1f}Z' fill='{col}' stroke='#fff' stroke-width='3'/>")
        out.append(f"<rect x='450' y='{110+k*34}' width='16' height='16' rx='4' fill='{col}'/><text x='476' y='{123+k*34}' font-size='13.5' fill='#0f172a'>{escape(i['label'][:30])} <tspan fill='#64748b'>({round(100*i['value']/tot)}%)</tspan></text>")
        a0 = a1
    out.append(f"<text x='{cx}' y='{cy-2}' font-size='26' font-weight='800' text-anchor='middle' fill='#0f172a'>{tot:g}</text><text x='{cx}' y='{cy+20}' font-size='12.5' text-anchor='middle' fill='#64748b'>{escape(s.get('center', 'bài'))}</text>")
    return out + ["</svg>"]
def sankey(s):
    # 3 columns: {"cols":["Thách thức","Kỹ thuật","Ứng dụng"],"links":[["a","b",w],["b","c",w]]}
    links = s["links"]; names = s["cols"]; w, h = 900, 470; out = head(w, h, s["title"], s.get("subtitle"))
    col = {}
    for a, b, _ in links:
        col.setdefault(a, 0); col[b] = max(col.get(b, 0), col[a] + 1)
    levels = {}
    for n_, c in col.items(): levels.setdefault(c, []).append(n_)
    L = max(levels) + 1; xs = [40 + k * (w - 240) / max(L - 1, 1) for k in range(L)]; pos = {}
    for c, ns in levels.items():
        for i, n_ in enumerate(ns): pos[n_] = (xs[c], 110 + i * (320 / max(len(ns), 1)))
    tone = {}
    for i, n_ in enumerate(levels.get(0, [])): tone[n_] = PALETTE[i % len(PALETTE)]
    for a, b, wt in links:
        tone.setdefault(b, tone.get(a, "#94a3b8"))
        (x1, y1), (x2, y2) = pos[a], pos[b]; sw = 4 + 3 * float(wt)
        out.append(f"<path d='M{x1+150},{y1+20} C{(x1+x2)/2+75},{y1+20} {(x1+x2)/2+75},{y2+20} {x2},{y2+20}' fill='none' stroke='{tone[a]}' stroke-opacity='.35' stroke-width='{sw}'/>")
    for n_, (x, y) in pos.items():
        out.append(f"<rect x='{x}' y='{y}' width='150' height='40' rx='10' fill='{tone.get(n_, '#334155')}'/><text x='{x+75}' y='{y+25}' font-size='13' font-weight='700' text-anchor='middle' fill='#fff'>{escape(n_[:20])}</text>")
    for k, nm in enumerate(names[:L]): out.append(f"<text x='{xs[k]}' y='92' font-size='11.5' font-weight='700' letter-spacing='1.5' fill='#64748b'>{escape(nm.upper())}</text>")
    return out + ["</svg>"]
def roadmap(s):
    # {"horizons":[{"tag":"Ngắn hạn","title","text"}]}
    hz = s["horizons"][:4]; n = len(hz); CW = 260; G = 18; w = 48 + n * CW + (n - 1) * G; h = 300
    out = head(w, h, s["title"], s.get("subtitle")); cols = ["#2563eb", "#7c3aed", "#db2777", "#ea580c"]
    out.append(f"<line x1='24' y1='104' x2='{w-24}' y2='104' stroke='#e2e8f0' stroke-width='4'/>")
    for i, z in enumerate(hz):
        x = 24 + i * (CW + G); c = cols[i % 4]
        out.append(f"<circle cx='{x+20}' cy='104' r='9' fill='{c}'/><rect x='{x}' y='128' width='{CW}' height='{h-150}' rx='14' fill='{c}' fill-opacity='.07' stroke='{c}' stroke-opacity='.4'/>"
                   f"<rect x='{x+14}' y='142' width='{24+7.4*len(z.get('tag',''))}' height='22' rx='6' fill='{c}'/><text x='{x+26}' y='157' font-size='11.5' font-weight='700' fill='#fff'>{escape(z.get('tag','').upper())}</text>")
        yy = 188
        for ln in wrap(z["title"], 28)[:2]: out.append(f"<text x='{x+14}' y='{yy}' font-size='14.5' font-weight='700' fill='#0f172a'>{escape(ln)}</text>"); yy += 19
        for ln in textwrap.wrap(z.get("text", ""), 36)[:4]: out.append(f"<text x='{x+14}' y='{yy+4}' font-size='12.5' fill='#475569'>{escape(ln)}</text>"); yy += 17
    return out + ["</svg>"]
def bars(s):
    items = s["items"]; vmax = max(i["value"] for i in items) or 1
    LW, BW, RH = 230, 360, 30
    w = LW + BW + 120; h = 100 + RH * len(items) + 30
    out = head(w, h, s["title"], s.get("subtitle"))
    for k, it in enumerate(items):
        y = 70 + k * RH; bw = BW * it["value"] / vmax
        out.append(f"<text x='{LW}' y='{y+RH/2+4}' font-size='12' text-anchor='end' fill='#0f172a'>{escape(it['label'][:38])}</text>"
                   f"<rect x='{LW+10}' y='{y+5}' width='{bw}' height='{RH-10}' rx='3' fill='{it.get('color', '#ea580c' if it.get('kind') == 'proposed' else PALETTE[k % len(PALETTE)])}'/>"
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
def svg(s):
    # a figure the writer drew freely: kept only as plain drawing (no script, event handler, foreign content or outside link)
    import xml.etree.ElementTree as ET
    ET.register_namespace("", "http://www.w3.org/2000/svg"); ET.register_namespace("xlink", "http://www.w3.org/1999/xlink")
    root = ET.fromstring(str(s["svg"])[:60000])
    if root.tag.split("}")[-1] != "svg": raise ValueError("not an svg")
    bad = {"script", "foreignObject", "iframe", "image", "use", "animate", "set", "style"}
    for el in list(root.iter()):
        for ch in list(el):
            if ch.tag.split("}")[-1] in bad: el.remove(ch)
        for k in list(el.attrib):
            v = el.attrib[k]; name = k.split("}")[-1].lower()
            if name.startswith("on") or (name == "href" and not v.startswith("#")) or "javascript:" in v.lower() or "url(http" in v.replace(" ", "").lower(): del el.attrib[k]
    if not root.get("font-family"): root.set("font-family", "'Be Vietnam Pro','Segoe UI',system-ui,sans-serif")
    root.set("width", "100%"); vb = (root.get("viewBox") or "0 0 860 480").split()
    root.set("style", f"max-width:{min(float(vb[2]), 960) if len(vb) == 4 else 860}px")
    return [ET.tostring(root, encoding="unicode")]
def norm(s):
    # the usual other spellings a writer uses for a figure's keys, mapped to the ones the drawings read
    t = {"bar": "bars", "barchart": "bars", "bar_chart": "bars", "pie": "donut", "linechart": "line", "line_chart": "line", "table": "matrix", "mindmap": "tree", "taxonomy": "tree"}.get(str(s.get("type", "")).lower().replace("-", "_"), s.get("type"))
    s = dict(s, type=t)
    for a_, b_ in (("columns", "cols"), ("subTitle", "subtitle")):
        if a_ in s and b_ not in s: s[b_] = s.pop(a_)
    for ax in ("x", "y"):
        lab = s.pop(ax + "Label", None) or s.pop(ax + "_label", None)
        if lab and not isinstance(s.get(ax), dict): s[ax] = {"label": lab}
    if t in ("bars", "donut") and "items" not in s and isinstance(s.get("labels"), list):
        s["items"] = [{"label": l, "value": v} for l, v in zip(s["labels"], s.get("values") or [])]
    def lab(n):
        if isinstance(n, str): return {"label": n}
        n = dict(n); n.setdefault("label", n.get("name") or n.get("title") or "")
        if isinstance(n.get("children"), list): n["children"] = [lab(c) for c in n["children"]]
        return n
    for key in ("series", "points", "items", "events", "nodes", "sets", "cards", "stages", "horizons"):
        if isinstance(s.get(key), list):
            s[key] = [dict(o, label=o.get("label") or o.get("name") or o.get("title") or "") if isinstance(o, dict) else o for o in s[key]]
    if t == "matrix":
        mark = lambda v: ("✓" if v else "—") if isinstance(v, (bool, int, float)) and v in (0, 1, True, False) else str(v)
        s["cells"] = [[mark(v) for v in r] for r in s.get("cells", []) if isinstance(r, list)]
    if t == "tree": s["children"] = [lab(c) for c in s.get("children", [])]; s.setdefault("root", s.get("title", ""))
    if t == "quadrant":
        for ax in ("x", "y"): s.setdefault(ax, {"label": ""}); s[ax].setdefault("low", ""); s[ax].setdefault("high", "")
        s.setdefault("quadrants", ["", "", "", ""])
        pts = [p for p in s.get("points", []) if isinstance(p, dict) and isinstance(p.get("x"), (int, float)) and isinstance(p.get("y"), (int, float))]
        for ax in ("x", "y"):  # scores on another scale (1-5, 0-10, percent) become 0-1
            vs = [p[ax] for p in pts]
            if vs and max(vs) > 1:
                lo, hi = (1, 5) if min(vs) >= 1 and max(vs) <= 5 else (0, 10) if max(vs) <= 10 else (0, 100)
                for p in pts: p[ax] = max(0.0, min(1.0, (p[ax] - lo) / (hi - lo)))
        s["points"] = pts
    return s
# Editorial skin (after diagram-design's style guide): warm paper, ink, one accent for the proposed part, muted series
SKIN = {"#0f172a": "#2d3142", "#334155": "#2d3142", "#475569": "#3a4157", "#64748b": "#4f5d75", "#94a3b8": "#6b7387",
        "#cbd5e1": "#bfc0c0", "#e2e8f0": "#dcdcd8", "#eef2f7": "#e6e6e2", "#f8fafc": "#efefeb", "#f1f5f9": "#ececE8",
        "#2563eb": "#bf4520", "#1e40af": "#9e3518", "#dbeafe": "#f4e3dc", "#eff6ff": "#f6ebe6", "#ea580c": "#bf4520", "#c2410c": "#9e3518",
        "#9a3412": "#9e3518", "#ffedd5": "#f4e3dc", "#fff7ed": "#f3ede4", "#16a34a": "#6b7f5e", "#166534": "#556749", "#15803d": "#556749",
        "#65a30d": "#7c8f6f", "#dcfce7": "#e6eadf", "#f0fdf4": "#eef0e8", "#ecfdf5": "#eef0e8", "#9333ea": "#6e6479", "#7c3aed": "#6e6479",
        "#6366f1": "#6e6479", "#4f46e5": "#5e7a9b", "#4338ca": "#4f5d75", "#f3e8ff": "#ebe8ee", "#0891b2": "#5e7a9b", "#0d9488": "#5e7a9b",
        "#db2777": "#9c6b50", "#be185d": "#9c6b50", "#dc2626": "#9c4a3a", "#b91c1c": "#8a3f31", "#fee2e2": "#f0e2dc", "#fef2f2": "#f4ebe7",
        "#fecaca": "#e8d3cb", "#ca8a04": "#b8915a", "#d97706": "#b8915a", "#b45309": "#8a6a3c", "#92400e": "#7a5c33", "#fef3c7": "#f3ead9",
        "#fff": "#fbfaf7"}
def skin(t):
    return re.sub(r"#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-fA-F])", lambda m: SKIN.get(m.group(0).lower(), m.group(0)), t).replace("rx='14'", "rx='6'").replace("rx='12'", "rx='6'")
spec = norm(json.load(open(sys.argv[1])))
open(sys.argv[2], "w").write(skin("\n".join({"flow": flow, "matrix": matrix, "bars": bars, "scene": scene, "venn": venn, "timeline": timeline, "quadrant": quadrant, "cards": cards, "radar": radar, "scatter": scatter, "line": line, "heatmap": heatmap, "tree": tree, "funnel": funnel, "trend": trend, "donut": donut, "sankey": sankey, "roadmap": roadmap, "svg": svg}[spec["type"]](spec))))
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
- [ ] Every citation edge in the evidence graph comes from OpenAlex or Semantic Scholar; without them the graph says so and shows paper–facet links only.

## Guardrails
**Never:** fabricate measurements, use a generated image as evidence, hide a missing renderer, present incompatible results as a leaderboard, open an interactive/computer-use browser to inspect a render a CLI tool can screenshot, or rerender the same figure more than twice in total (once to fix, once to confirm).
**Ask first:** external publication or paid image/render services.

## Example
A badminton idea report: literature table with gaps, three ideas scored 1–5, a court overlay for the doubles idea, an architecture for the self-correcting tracker, a failure chain for the trust idea; a recommended project with a ✓/— capability table, baselines including a rule-based tool selector, and a 12-week roadmap because the owner wants to start.

## Report check script

```python
# surveyor-script check v17
import json, os, re, sys
d = sys.argv[1] if len(sys.argv) > 1 else "."
_vi = os.path.join(d, "work", "REPORT.vi.md")
md = open(_vi if os.path.exists(_vi) else os.path.join(d, "REPORT.md"), encoding="utf-8").read()
html = open(os.path.join(d, "REPORT.html")).read()
body = md.split("## Tài liệu tham khảo")[0]
sec = re.search(r"(?s)\n## [^\n]*Bức tranh[^\n]*\n(.*?)\n## ", md)
land = sec.group(1) if sec else ""
rows = [l for l in land.splitlines() if l.startswith("|") and "](http" in l]
problems = []
AUD = open(os.path.join(d, "work", "audience.txt")).read().strip() if os.path.exists(os.path.join(d, "work", "audience.txt")) else "researcher"
INTERNAL = re.search(r"(?i)\b(ledger|read_depth|key_numbers|evtab|snippet_search)\b", body)
if INTERNAL: problems.append(f"internal pipeline word \"{INTERNAL.group(0)}\" in the report; say \"nguồn đã đọc\" instead")
DUP = re.search(r"trong \d+ nguồn[^.]{0,40}, trong \d+ nguồn", body)
if DUP: problems.append(f"doubled source count: \"{DUP.group(0)}\"")
do = re.search(r"(?m)^> \*\*Nên làm:\*\*([^\n]*)", md)
if do and len(do.group(1).split()) > 45: print(f"REPORT_CHECK WARN 'Nên làm' is {len(do.group(1).split())} words in one line; use 2–3 short bullet lines")
if AUD != "researcher" or not sec: rows = ["x"] * 8
if len(rows) < 8: problems.append(f"Bức tranh nghiên cứu needs a table of 8–12 papers with linked names; found {len(rows)} linked table rows")
nlinks = html.count('href="http')
if nlinks < 5: problems.append(f"REPORT.html has {nlinks} external links; every paper name must be a clickable link")
if False: problems.append("anchor pass not run (no candidates_anchor.jsonl)")
if sec and AUD == "researcher" and "nền tảng" not in land.lower(): problems.append("no foundational anchor marked \"nền tảng\" in Bức tranh nghiên cứu")
# comparison audit: a comparison sentence must carry both sides' numbers; cross-size/architecture comparisons must be flagged
for orig in re.split(r"(?<=[.!?])\s+|\n", body.split("## Kế hoạch")[0]):
    sent = re.sub(r"\]\([^)]*\)", "]", orig)
    if re.search(r"(?i)\b(so với|vs\.?|hơn|kém hơn)\b", sent) and re.search(r"\d", sent):
        nums = re.findall(r"\d+(?:[.,]\d+)?\s*%?", sent)
        if len(nums) < 2: print(f"REPORT_CHECK WARN one-sided comparison: {orig.strip()[:600]}")
        elif re.search(r"\b\d+(\.\d+)?\s*[BM]\b.*\b\d+(\.\d+)?\s*[BM]\b", sent) and "không cùng điều kiện" not in sent:
            print(f"REPORT_CHECK WARN compares different model sizes without '(không cùng điều kiện)': {orig.strip()[:600]}")
reading = re.split(r"(?m)^## Nguồn chính đã đọc kỹ", body)[0]  # the reading list of sources is not prose the reader works through
words = len(re.sub(r"\]\([^)]*\)", "]", reading).split())
_srcw = len(re.sub(r"\]\([^)]*\)", "]", body[len(reading):]).split())
if _srcw > 700: print(f"REPORT_CHECK WARN the list of sources read is {_srcw} words; keep one short line per source")
if words > 3400: problems.append(f"body is {words} words; far over the quick ceiling of 2600 — cut repetition and the longest sections in one rewrite")
elif words > 2600: print(f"REPORT_CHECK WARN body is {words} words (ceiling 2600); note it in review.md, do not loop on cutting")
def types(f):
    p = os.path.join(d, "work", f)
    return [json.loads(l).get("source_type", "paper") for l in open(p, encoding="utf-8") if l.strip().startswith("{")] if os.path.exists(p) else []
ev, cand = types("evidence.jsonl"), types("candidates_free.jsonl")
if any(t != "paper" for t in cand) and not any(t != "paper" for t in ev): problems.append("search found code/models/datasets but evidence.jsonl records none; add the 2–5 most relevant with source_type")
if False: problems.append("no \"Ngoài paper\" table for the non-paper sources in evidence.jsonl")
copies = [os.path.relpath(os.path.join(r, f), d) for r, _, fs in os.walk(d) for f in fs if f in ("rs.py", "search.py", "fetch.py", "fig.py", "build_html.py", "check_report.py") and "versions" not in r]
if copies: problems.append("scripts copied into the topic folder (" + ", ".join(copies[:4]) + "); run them from research/scripts/ and delete the copies")
if any(f.startswith("candidates_screened") for f in os.listdir(os.path.join(d, "work"))) if os.path.isdir(os.path.join(d, "work")) else False: problems.append("work/candidates_screened* exists: screen from screen_*.tsv into shortlist.tsv, never rewrite raw candidate rows")
pa = os.path.join(d, "work", "prior_art.md")
pa_txt = open(pa, encoding="utf-8").read() if os.path.exists(pa) else ""
SURVEY = os.path.exists(os.path.join(d, "work", "mode.txt")) and open(os.path.join(d, "work", "mode.txt")).read().strip() == "survey"
if not SURVEY and not re.search(r"verdict:\W*(clear|overlap|scooped)", pa_txt, re.I): problems.append("no work/prior_art.md with a verdict line: run the prior-art kill search (research-surveyor-v2 step 5) before claiming novelty")
ABS = r"(không|chưa) (có )?(ai|dòng|bài|công trình|nghiên cứu|hệ thống|paper) nào|chưa (ai|từng có ai)|(là )?(phương án|cách|hướng|công trình) duy nhất|đầu tiên (đề xuất|làm|giải quyết)|no (prior )?work has|first to"
hit = re.search(ABS, body, re.I)
if hit: problems.append(f"absolute novelty claim \"{hit.group(0)}\": say \"trong N nguồn đã đọc, chưa thấy …\" and name the closest work instead")
if re.search(r"verdict:\W*scooped", pa_txt, re.I) and "scooped" not in open(os.path.join(d, "work", "decisions.md"), encoding="utf-8").read() if os.path.exists(os.path.join(d, "work", "decisions.md")) else False: problems.append("prior_art.md marks an idea scooped but decisions.md does not record dropping or narrowing it")
if re.search(r"(?m)^## .*Phụ lục", md): problems.append("technical appendix present but the owner did not ask for one")
# ---------- what readers caught: references, dates, process leaks, counts, the answer's shape (no network) ----------
def rd(p):
    try: return open(os.path.join(d, p), encoding="utf-8").read()
    except OSError: return ""
brief = rd("work/brief.md") + "\n" + rd("brief.md")
try: PLAN = json.loads(rd("work/plan.json") or "{}")
except ValueError: PLAN = {}
wm = re.search(r"(?mi)^(?:window start|window):\s*(\d{4})(?:-(\d{2}))?", brief) or re.match(r"(\d{4})-(\d{2})", str(PLAN.get("since") or ""))
WIN = (int(wm.group(1)), int(wm.group(2) or 1)) if wm else None
nolinks = lambda t: re.sub(r"https?://\S+", " ", re.sub(r"\]\([^)]*\)", "]", t))
def when(t):  # (year, month) of a reference line or a table cell: "(03/2025)", "(2025)", "03/2025", "2025"
    m = re.search(r"\((?:(\d{1,2})/)?((?:19|20)\d{2})\)", t) or re.search(r"(?:\b(\d{1,2})/)?\b((?:19|20)\d{2})\b", t)
    return (int(m.group(2)), int(m.group(1) or 0)) if m else None
refs = re.split(r"\n## ", md.split("## Tài liệu tham khảo", 1)[1], 1)[0] if "## Tài liệu tham khảo" in md else ""
MARK = re.compile(r"(?i)làm nền|background|ngoại lệ|exception")
nrefs = 0
for line in refs.splitlines():
    num, bullet = re.match(r"\s*(\d+)[.)]\s+(.*)", line), re.match(r"\s*[-*]\s+(.*)", line)
    if not (num or bullet) or "](http" not in line: continue
    t = nolinks(line); w = when(t)
    old = bool(WIN and w and (w[0], w[1] or 12) < WIN)
    if num:
        nrefs += 1
        um, tm = re.search(r"\]\((https?://[^)\s]+)\)", line), re.search(r"\[([^\]]+)\]\(", line)
        url, title = (um.group(1) if um else "@@"), (tm.group(1)[:40] if tm else "")
        if url not in body and not (title and title in body) and not re.search(r"\[" + num.group(1) + r"(?:[,–-][^\]]*)?\]", body):
            problems.append(f"reference {num.group(1)} is listed but never cited in the body: cite it where it supports a claim or drop it")
        if old: problems.append(f"reference {num.group(1)} ({w[0]}) is older than the window ({WIN[0]}): move it to the unnumbered background list, its line ending \" — làm nền\"")
    elif old and not MARK.search(t):
        problems.append(f"background reference \"{t.strip()[2:60]}\" is outside the window: end its line with \" — làm nền\" (\" — làm nền, ngoại lệ theo yêu cầu của bạn\" when the owner asked for it)")
# a paper dated before its arXiv number's month: the date was not copied from the registry record
for line in [l for l in body.splitlines() if l.lstrip().startswith("|")] + [l for l in refs.splitlines() if re.match(r"\s*(\d+[.)]|[-*])\s", l)]:
    ids = re.findall(r"arxiv\.org/(?:abs|pdf|html)/(\d{2})(\d{2})\.\d{4,5}", line)
    if len(ids) != 1: continue
    yy, mm = int("20" + ids[0][0]), int(ids[0][1])
    cells = [c for c in line.split("|")[1:-1] if re.fullmatch(r"\s*(?:\d{1,2}/)?(?:19|20)\d{2}\s*", c)] if line.lstrip().startswith("|") else [nolinks(line)]
    w = when(cells[0]) if cells else None
    if w and (w[0], w[1] or 12) < (yy, mm):
        problems.append(f"{nolinks(line).strip()[:70]} is dated {w[1] or ''}{'/' if w[1] else ''}{w[0]} but its arXiv number dates from {mm:02d}/{yy}: copy the date from the registry record")
# process leaks: the reader sees findings, never server paths, work files, scripts or an address
text_only = nolinks(re.sub(r"(?s)`{3}.*?`{3}", " ", md))
for pat, what in ((r"(?<![\w.])/(?:tmp|home|Users|root|var|mnt|srv|workspace)/\S+|task-workspaces|sharedBotFolder|workerFilesFolder|currentWorkingFolder", "a folder path on this server"),
                  (r"\b[\w-]+\.(?:py|jsonl)\b|\b(?:brief|review|search_log|field_map|decisions|prior_art|SUMMARY)\.md\b|\b(?:progress|state|manifest|plan)\.json\b", "a work file or script name"),
                  (r"\b[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[A-Za-z]{2,}\b", "an email address")):
    hit = re.search(pat, text_only)
    if hit: problems.append(f"the report shows {what} (\"{hit.group(0)[:60]}\"): say it in the reader's terms or drop it")
# counts: one count, one number everywhere; and the same number the ledger and the reference list hold
claims = {}
for k, pat in (("read in full", r"(\d+)\s+(?:bài|nguồn|công trình|papers?|sources)\s+(?:được\s+|were\s+)?(?:đọc toàn văn|read in full)|(?:đọc toàn văn|read in full)\s+(\d+)\b"),
               ("references", r"(\d+)\s+(?:tài liệu tham khảo|references)\b")):
    for m in re.finditer(pat, nolinks(body), re.I): claims.setdefault(k, set()).add(int(m.group(1) or m.group(2)))
for m in re.finditer(r"\{\{STAT:\s*(\d+)\s*\|([^|}]*)", body):
    for k, pat in (("read in full", r"(?i)đọc toàn văn|read in full"), ("references", r"(?i)tài liệu tham khảo|references")):
        if re.search(pat, m.group(2)): claims.setdefault(k, set()).add(int(m.group(1)))
for k, vals in claims.items():
    if len(vals) > 1: problems.append(f"the report states {' and '.join(map(str, sorted(vals)))} for the same count ({k}): use one number")
def depth(l):
    try: return json.loads(l).get("read_depth")
    except ValueError: return None
full = sum(1 for l in rd("work/evidence.jsonl").splitlines() if l.strip().startswith("{") and depth(l) == "full")
if len(claims.get("read in full", ())) == 1 and full and full not in claims["read in full"]: print(f"REPORT_CHECK WARN the report says {min(claims['read in full'])} read in full; evidence.jsonl has {full}")
if len(claims.get("references", ())) == 1 and nrefs and nrefs not in claims["references"]: problems.append(f"the report says {min(claims['references'])} references but lists {nrefs}")
# a two-sided question gets a two-sided answer at the top, not reconstructed from later sections
qm = re.search(r"(?mi)^question:\s*(.+)$", brief); q = qm.group(1) if qm else rd("work/question.txt")
if re.search(r"(?i)điểm mạnh.{0,60}điểm yếu|ưu.{0,12}nhược điểm|ưu nhược|mặt mạnh.{0,40}mặt yếu|strengths?.{0,40}weakness|pros and cons|advantages?.{0,20}disadvantages?", q):
    stop = re.search(r"(?m)^## [^\n]*(Bức tranh|Phân tích|Các ý tưởng|Dự án|Hiện trạng|Các cách làm|Landscape|Analysis)", md)
    top = md[:stop.start()] if stop else md[:4000]
    tables = re.findall(r"(?m)(?:^\|.*\n?){4,}", top)
    if not any(re.search(r"(?i)mạnh|strength|ưu điểm", t) and re.search(r"(?i)yếu|weakness|nhược", t) for t in tables):
        problems.append("the question asks for strengths and weaknesses: open with a strengths | weaknesses table (with sources) before anything else")
# ---------- evidence graph and reading choice: facets with support, the right papers read, a self-contained page ----------
def jlines(p):
    out = []
    for l in rd(p).splitlines():
        if not l.strip().startswith("{"): continue
        try: out.append(json.loads(l))
        except ValueError: pass
    return out
EVALL = jlines("work/evidence.jsonl"); EV = [e for e in EVALL if e.get("source_type", "paper") == "paper"]
try: FAC = [f["name"] for f in json.loads(rd("work/facets.json") or "[]") if isinstance(f, dict) and f.get("name")]
except (ValueError, TypeError): FAC = []
if FAC and any("facets" in e for e in EVALL):
    for f in FAC:
        sup = [e for e in EVALL if f in (e.get("facets") or [])]  # a docs page or a repo supports a facet as well as a paper
        h = re.search(r"(?m)^#{2,4} [^\n]*" + re.escape(f[:40]), md) or re.search(re.escape(f[:40]), body)
        part = md[h.end():h.end() + 2500].split("\n#")[0] if h else ""
        said = re.search(r"(?i)(chưa|không) (đủ|có) (bằng chứng|dữ liệu|nguồn)|thiếu bằng chứng|insufficient evidence|no evidence", part)
        if not sup and not said:
            problems.append(f"facet \"{f}\" has no source in the ledger: say \"chưa đủ bằng chứng\" in its paragraph (or find a source for it), never fill it from memory")
        elif sup and not any(e.get("read_selected") or e.get("read_depth") in ("full", "snippet") for e in sup):
            print(f"REPORT_CHECK WARN facet \"{f}\" rests only on abstracts ({len(sup)} sources): read one of them or say so")
read_set = [e for e in EV if e.get("read_selected")] or [e for e in EV if e.get("read_depth") == "full"]
if read_set and any(isinstance(e.get("relevance"), (int, float)) for e in EV):
    dec = rd("work/decisions.md").lower()
    rel = lambda e: e.get("relevance") if isinstance(e.get("relevance"), (int, float)) else 0.5
    must = [e for e in EV if (e.get("closest") or (rel(e) >= 0.85 and not e.get("hub"))) and e.get("in_window") is not False and e not in read_set
            and (e.get("title") or "@@")[:40].lower() not in dec]
    weak = sorted([e for e in read_set if not e.get("closest") and rel(e) <= 0.35], key=rel)
    if must and weak:
        problems.append(f"\"{must[0].get('title', '')[:70]}\" (closest or most relevant) is not read while \"{weak[0].get('title', '')[:70]}\" (less relevant) is: "
                        "read the first in full with fetch.py and use it, or record in decisions.md why it is not needed")
    for e in read_set:
        if e.get("hub") and not e.get("closest") and rel(e) < 0.85:
            print(f"REPORT_CHECK WARN \"{e.get('title', '')[:70]}\" is a foundation many kept papers cite but was read as a core paper: keep it as background unless it answers the question")
# the page is self-contained: nothing loads from the network except the Google Fonts stylesheet
for pat, what in ((r"<script[^>]*\bsrc\s*=", "a script file"), (r"<iframe", "an iframe"), (r"<(?:img|source|video|audio|embed|object)[^>]+(?:src|data)\s*=\s*['\"]?(?:https?:)?//", "an image or media file"),
                  (r"<link[^>]+href\s*=\s*['\"]?(?:https?:)?//(?!fonts\.(?:googleapis|gstatic)\.com)", "a stylesheet"), (r"url\(\s*['\"]?(?:https?:)?//(?!fonts\.)", "a CSS resource"),
                  (r"@import\s+(?:url\()?['\"]?(?:https?:)?//(?!fonts\.)", "a CSS import"), (r"\bfetch\(|XMLHttpRequest|new WebSocket|import\(\s*['\"]https?:", "a network request in script")):
    hit = re.search(pat, html, re.I)
    if hit: problems.append(f"REPORT.html loads {what} from the network (\"{hit.group(0)[:60]}\"): the page must be self-contained; rebuild with build_html.py")
try: GR = json.loads(rd("work/graph.json") or "{}")
except ValueError: GR = {}
if GR or (FAC and any(e.get("facets") for e in EV)):
    if 'id="evidence-graph"' not in html and "id='evidence-graph'" not in html:
        problems.append("work/graph.json or facet tags exist but REPORT.html has no evidence graph: rebuild with build_html.py")
    bad = [e for e in GR.get("edges") or [] if e.get("via") not in ("openalex", "semanticscholar")]
    if bad: problems.append(f"{len(bad)} citation edges in the graph have no OpenAlex / Semantic Scholar source: drop them, never add edges by hand")
    if not GR.get("edges") and "evidence-graph" in html and "eg-degraded" not in html:
        problems.append("no citation edges were fetched but the evidence graph does not say so: rebuild with build_html.py")
# tables: every row has the header's cells, and no text line or row without its pipes breaks a table
TSEP = re.compile(r"^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$")
ncell = lambda r: len(r.strip().strip("|").split("|"))
TL = re.sub(r"(?s)`{3}.*?`{3}", "", md).split("\n")
for k in range(len(TL) - 1):
    if not (TL[k].lstrip().startswith("|") and TSEP.match(TL[k + 1])): continue
    n, j = ncell(TL[k]), k + 2
    while j < len(TL) and TL[j].lstrip().startswith("|"):
        if ncell(TL[j]) != n: problems.append(f"a table row has {ncell(TL[j])} cells where its header has {n}: \"{TL[j].strip()[:70]}\""); break
        j += 1
    rowlike = lambda l: l.lstrip().startswith("|") or (n > 2 and l.count("|") >= n - 1)
    if j < len(TL) and TL[j].strip() and (rowlike(TL[j]) or (j + 1 < len(TL) and rowlike(TL[j + 1]))):
        problems.append(f"the table under \"{TL[k].strip()[:50]}\" is broken at \"{TL[j].strip()[:60]}\": every row on its own line between pipes, text after the table")
# a reference without a date: an arXiv number dates it; otherwise say what the date is unknown for
for line in refs.splitlines():
    if re.match(r"\s*\d+[.)]\s", line) and "(n.d." in line:
        if re.search(r"arxiv\.org/(?:abs|pdf|html)/\d{4}\.\d", line): problems.append(f"reference \"{nolinks(line).strip()[:60]}\" has no date although its arXiv number gives one")
        else: print(f"REPORT_CHECK WARN reference without a date: {nolinks(line).strip()[:80]}")
_nums = [int(m.group(1)) for m in re.finditer(r"(?m)^\s*(\d+)[.)]\s+.*\]\(https?://", refs)]
if _nums and _nums != list(range(1, len(_nums) + 1)):
    k = next(k for k, n in enumerate(_nums) if n != k + 1)
    problems.append(f"reference numbers are not 1..{len(_nums)} in order (after {_nums[k - 1] if k else 0} comes {_nums[k]}): run `rs.py fix` to renumber")
# a "no source does X" sentence in the summary, the recommendation or the owner's reply must have been checked against the evidence
ABSENT = re.compile(r"(?i)\b(chưa|không)\b[^.;:\n]{0,30}\b(nguồn|công trình|bài|nghiên cứu|ai|paper|tác giả)\b[^.;:\n]{0,15}\bnào\b|\bchưa thấy\b|\bchưa (ai|từng)\b|\bno (prior )?(work|source|paper|study)\b")
ABSENT2 = re.compile(ABSENT.pattern + r"|\b(chỉ|chưa) (nêu|báo cáo|đo)\b|\bkhông (nêu|báo cáo)\b", re.I)  # fast.py v18 checks these too
ABSENT_DOC = re.compile(r"(?i)(?:\b(?:các|những)\s+(?:báo cáo|bài báo|bài(?!\s+toán)|công trình|nghiên cứu|nguồn(?!\s+(?:nhiễu|lỗi))|tài liệu|paper)|\b(?:báo cáo|bài báo|công trình|nghiên cứu|tài liệu|nguồn|paper)\s+(?:hiện có|đã có|đã công bố|công bố|đã đọc|trước đây)|\b(?:tài liệu|bài báo)\b(?!\s+(?:này|của tôi))|\bprior (?:work|papers?)\b)[^.;:\n]{0,60}\b(chỉ|chưa|không) (nêu|báo cáo|đo)\b")  # the closest-work gate: "only/not yet reported" with a document as its subject (svlib.ABSENT_DOC; QA 3.13.6 M1)
_ns = lambda t: " ".join(re.sub(r"\]\([^)]*\)", "]", re.sub(r"[*_>`]", "", t)).replace("[", "").replace("]", "").split()).strip(" .")
_ck = rd("work/absence_checked.json")
if _ck:  # fast.py v17+ records the sentences it checked; a report without that record is not held to it
    try: _rec = json.loads(_ck or "[]")
    except ValueError: _rec = []
    _wide = isinstance(_rec, dict)
    _okset = {_ns(x) for x in (_rec.get("checked") if _wide else _rec) or [] if isinstance(x, str)}
    _secs = r"Tóm tắt|Hướng làm mới" if _wide else r"Tóm tắt"
    _sum = md.split("\n## ", 1)[0] + "\n" + "\n".join(m.group(0) for m in re.finditer(r"(?ms)^## (?:" + _secs + r")\n.*?(?=^## |\Z)", md)) + "\n" + "\n".join(re.findall(r"(?m)^>\s*\*\*Khuyến nghị:.*$", md)) + "\n" + rd("work/reply.md")
    for x in re.split(r"(?<=[.!?])\s+|\n", _sum):
        if (ABSENT2 if _wide else ABSENT).search(re.sub(r"\]\([^)]*\)", "]", x)) and _ns(x) not in _okset and not any(_ns(x) in c or c in _ns(x) for c in _okset if c):
            problems.append(f"\"{_ns(x)[:90]}\" says no source does something but was not checked against the evidence: rerun fast.py or name the closest source"); break
    # QA 3.13.5 dev (TB-new-6): "checked" only meant "sent to the model". A "no source does X" sentence in research direction k, while a closest
    # work of direction k already does its core mechanism (ideas.json does_mechanism), must name that work, whatever the model answered
    try: _ideas = (json.loads(rd("work/ideas.json") or "{}") or {}).get("picked") or [] if _wide else []
    except (ValueError, AttributeError): _ideas = []
    _dsec = re.search(r"(?ms)^## Hướng làm mới\n(.*?)(?=^## |\Z)", md)
    for _k, (_h, _t) in enumerate(re.findall(r"(?ms)^### ([^\n]*)\n(.*?)(?=^### |\Z)", _dsec.group(1)) if _dsec and isinstance(_ideas, list) and _ideas else []):
        _cl = lambda i: [c for c in ((i.get("prior_art") or {}).get("closest") or []) if isinstance(c, dict)] if isinstance(i, dict) else []
        _sc = [sum(1 for c in _cl(i) if c.get("url") and c["url"] in _t) for i in _ideas]
        _j = max(range(len(_ideas)), key=lambda x: _sc[x]) if max(_sc) else next((x for x, i in enumerate(_ideas) if isinstance(i, dict) and " ".join(str(i.get("title") or "").lower().split()) == " ".join(_h.lower().split())), _k if _k < len(_ideas) else None)
        _dm = [c for c in _cl(_ideas[_j]) if c.get("url") and str(c.get("does_mechanism")).lower() == "true"] if _j is not None else []
        if not _dm: continue
        _names = set()
        for c in _dm:
            _names |= {c["url"].lower()} | {x.lower() for x in re.findall(r"\d{4}\.\d{4,5}", c["url"])}
            _names |= {x.strip().lower() for x in re.findall(r"\[([^\]]{3,80})\]\(" + re.escape(c["url"]) + r"\)", md)}
            _ti = str(c.get("title") or "")
            _names |= {x.strip().lower() for x in [_ti, _ti.split(":")[0]] + re.findall(r"\(([^()]{3,40})\)", _ti) if len(x.strip()) >= 4}
        _hit = None
        for _line in _t.split("\n"):
            if re.match(r"\s*(>|\||[-*]\s+\[)", _line): continue  # the closest-work list names its works; the recommendation line
            for x in re.split(r"(?<=[.!?])\s+", _line):
                _bare = re.sub(r"\]\([^)]*\)", "]", x)
                if not x.strip() or not (ABSENT.search(_bare) or ABSENT_DOC.search(_bare)) or any(n in x.lower() for n in _names): continue
                if re.search(r"\]\(https?://", x) and not ABSENT.search(_bare): continue  # "[X](url) chỉ nêu …" is about the source it links
                _hit = x; break
            if _hit: break
        if _hit:
            _nm = re.search(r"\[([^\]]{2,80})\]\(" + re.escape(_dm[0]["url"]) + r"\)", md)
            problems.append(f"\"{_ns(_hit)[:90]}\" (research direction {_k + 1}) says no source does something, but its closest work {_nm.group(1) if _nm else str(_dm[0].get('title'))[:60]} already does the core mechanism: name that work and what it already shows, or rerun fast.py")
def _dists(t):
    out = set()
    for m in re.finditer(r"\bd\s*=\s*(\d+(?:\s*(?:[,/–-]|và|đến|tới|hoặc)\s*(?:d\s*=\s*)?\d+)*)", t):
        n_ = [int(x) for x in re.findall(r"\d+", m.group(1))]; out |= set(n_)
        for a_, b_ in zip(n_, n_[1:]):
            if re.search(r"\b%d\s*(?:[–-]|đến|tới)\s*(?:d\s*=\s*)?%d\b" % (a_, b_), m.group(1)): out |= set(range(a_, b_ + 1, 2 if a_ % 2 else 1))
    return out
_rd = sorted(x for x in _dists(rd("work/reply.md")) - _dists(md) if not re.search(r"\bd\s*=\s*%d\b" % x, md))
if _rd: problems.append(f"the reply to the owner names d={', '.join(map(str, _rd))}, which the report does not state: rerun fast.py's reply or correct work/reply.md from the report")
# a bare arXiv number is a link; a numbered reference shares a word with the question
for m in re.finditer(r"\[arXiv[:\s]\s*\d{4}\.\d{4,5}\](?!\()", md): print(f"REPORT_CHECK WARN {m.group(0)} has no link: write [arXiv NNNN.NNNNN](https://arxiv.org/abs/NNNN.NNNNN)"); break
try: _plan = json.loads(rd("work/plan.json") or "{}")
except ValueError: _plan = {}
_tw = {w[:5] for s_ in _plan.get("subqs") or [] for q in (s_.get("paper_queries") or []) for w in re.findall(r"[a-z]{4,}", q.lower())}
if _tw:
    for line in refs.splitlines():
        if re.match(r"\s*\d+[.)]\s", line) and "arxiv.org" in line and not _tw & {w[:5] for w in re.findall(r"[a-z]{4,}", nolinks(line).lower())}:
            print(f"REPORT_CHECK WARN reference \"{nolinks(line).strip()[:70]}\" shares no word with the question: check it is the work meant")
print("REPORT_CHECK " + ("OK" if not problems else "FAIL\n- " + "\n- ".join(problems)))
sys.exit(1 if problems else 0)
```

## Build script

```python
# surveyor-script build v11
import html, json, os, re, sys
# Standalone REPORT.md -> REPORT.html with no third-party modules: hero, stat cards, numbered sections with a sticky contents rail,
# styled tables with status pills, callouts, framed figures, dark mode and print styles. Fonts load from Google Fonts with system fallbacks.
# Bức tranh nghiên cứu), self-contained.
d = sys.argv[1] if len(sys.argv) > 1 else "."
src = open(os.path.join(d, "REPORT.md"), encoding="utf-8").read()
try: LANG = open(os.path.join(d, "work", "lang.txt"), encoding="utf-8").read().strip() or "vi"
except OSError: LANG = "vi" if re.search("[ăâđêôơư]", src.lower()) else "en"
try: HEADS = json.load(open(os.path.join(d, "work", "lang_heads.json"), encoding="utf-8")) if LANG != "vi" else {}
except Exception: HEADS = {}
def HD(vi): return HEADS.get(vi, vi)  # not H: evidence_graph() uses H for the height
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
dl.kv{display:grid;grid-template-columns:minmax(120px,170px) 1fr;gap:12px 18px;margin:1em 0 1.6em;padding:18px 20px;border:1px solid var(--hair);border-radius:14px;background:var(--band)}dl.kv dt{font-weight:700;color:var(--ink)}dl.kv dd{margin:0}dl.kv dd p{margin:0 0 .4em}dl.kv dd p:last-child{margin:0}dl.kv ol{margin:.2em 0 0;padding-left:1.2em}@media(max-width:640px){dl.kv{grid-template-columns:1fr;gap:4px}dl.kv dd{margin-bottom:10px}}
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
    t = re.sub(r"(?<![\w/])_(?!\s)([^_\n]+?)(?<!\s)_(?![\w/])", r"<em>\1</em>", t)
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
    cap = caption or ""
    if not cap and os.path.exists(p[:-4] + ".json"):
        try: cap = json.load(open(p[:-4] + ".json", encoding="utf-8")).get("subtitle", "")
        except Exception: cap = ""
    cap = (" · " + cap) if cap else ""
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
        bul = [x[2:].strip() for x in q if x.startswith(("- ", "* "))]
        txt = " ".join(x for x in q if not x.startswith(("- ", "* "))); low = txt.lower()[:40]
        kind = "risk" if re.search(r"rủi ro|cảnh báo|lưu ý|risk", low) else "do" if re.search(r"nên làm|khuyến nghị|kết luận|recommend", low) else ""
        if not any("<section" in o or "<h2" in o for o in out): kind = "lead"
        out.append(f"<blockquote class='{kind}'>" + inline(txt) + ("<ul>" + "".join(f"<li>{inline(x)}</li>" for x in bul) + "</ul>" if bul else "") + "</blockquote>"); continue
    if re.match(r"\*\*([^*]{1,40}?):\*\*", l):  # labelled fields (**Vấn đề:** ...) render as a card, one row per label
        rows = []
        while i < len(lines):
            mm = re.match(r"\*\*([^*]{1,40}?):\*\*\s*(.*)", lines[i])
            if mm: rows.append([mm.group(1), [mm.group(2)]]); i += 1; continue
            if lines[i].strip() and rows and not re.match(r"(#{1,4}\s|`{3}|\||!\[|>|\{\{)", lines[i]): rows[-1][1].append(lines[i].strip()); i += 1; continue
            break
        def dd(v):
            STEP = re.compile(r"^([-*]|\d+\.)\s+")
            steps = [STEP.sub("", x) for x in v[1:] if STEP.match(x)]
            rest = [x for x in v[1:] if x and not STEP.match(x)]
            html_ = f"<p>{inline(v[0])}</p>" if v[0] else ""
            if steps: html_ += "<ol>" + "".join("<li>" + inline(x) + "</li>" for x in steps) + "</ol>"
            return html_ + "".join("<p>" + inline(x) + "</p>" for x in rest)
        out.append("<dl class='kv'>" + "".join(f"<dt>{inline(k)}</dt><dd>{dd(v)}</dd>" for k, v in rows) + "</dl>"); continue
    para = []
    while i < len(lines) and lines[i].strip() and not re.match(r"(#{1,4}\s|`{3}|\||!\[|>|\s*([-*]|\d+\.)\s)", lines[i]):
        para.append(lines[i].strip()); i += 1
    out.append("<p>" + inline(" ".join(para)) + "</p>")
# ---------- evidence graph: the kept papers, who cites whom, the foundations they share and the facets they support ----------
# Self-contained: an SVG laid out here (no network, no library), native tooltips and a node/edge list that work without
# JavaScript, plus a few lines of JS for hover/tap highlighting. Data: work/graph.json (search.py graph), evidence.jsonl, facets.json.
EG_CSS = """.eg{margin:2em 0 1em;border:1px solid var(--hair);border-radius:14px;padding:18px;background:var(--paper)}
.eg h3{margin:0 0 .4em}.eg p{font-size:.92em;margin:0 0 .6em}.eg .eg-note{color:var(--mute)}
.eg-legend{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:.8em;color:var(--mute);margin:6px 0 10px;padding:0;list-style:none}
.eg-legend li{display:flex;align-items:center;gap:6px}.eg-legend svg{flex:none}
.eg-row{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}@media (min-width:900px){.eg-row{grid-template-columns:minmax(0,1fr) 230px}}
.eg-canvas{overflow-x:auto;border:1px solid var(--hair);border-radius:10px;background:var(--band)}
.eg-svg{display:block;width:100%;min-width:460px;height:auto;color:var(--ink2)}
.eg-svg .e{fill:none;stroke:var(--mute);stroke-width:1.1;opacity:.5}.eg-svg .e.cite{stroke:var(--ink2);stroke-width:1.4;opacity:.7}
.eg-svg .e.facet{stroke-dasharray:4 3;opacity:.4}.eg-svg .e.found{opacity:.22;stroke-width:.9}.eg-svg .e.new{stroke:var(--acc2);opacity:.85}.eg-svg marker path{fill:var(--ink2)}
.eg-svg .n circle{stroke:var(--band);stroke-width:2}.eg-svg .n.read circle{stroke:var(--ink);stroke-width:2.5}
.eg-svg .n.hub circle{fill:#64748b}.eg-svg .n.new circle{fill:var(--band);stroke:var(--acc2);stroke-width:2.5;stroke-dasharray:3 2}
.eg-svg .n.facet path{fill:var(--paper);stroke:var(--ink2);stroke-width:1.5}.eg-svg .n.facet.empty path{stroke:var(--warn);stroke-dasharray:3 2}
.eg-svg text{font:600 12px/1 system-ui,-apple-system,'Segoe UI',Arial,sans-serif;fill:var(--ink);paint-order:stroke;stroke:var(--band);stroke-width:3px;stroke-linejoin:round}
.eg-svg .num{fill:#fff;stroke:none;font-size:12.5px;text-anchor:middle;dominant-baseline:central}.eg-svg .n.new .num{fill:var(--ink)}
.eg-svg .lb{font-weight:500;font-size:11.5px}.eg-svg text{pointer-events:none}.eg-svg .facet .lb{font-weight:650}
.eg-svg .n{cursor:pointer}.eg-svg .n:focus{outline:none}.eg-svg .n:focus circle,.eg-svg .n:focus path{stroke:var(--acc);stroke-width:3.5}
.eg-svg.focus .n:not(.hl),.eg-svg.focus .e:not(.hl){opacity:.12}.eg-svg .e.hl{opacity:1;stroke-width:2}
.c0{fill:#2563eb}.c1{fill:#0d9488}.c2{fill:#d97706}.c3{fill:#7c3aed}.c4{fill:#db2777}.c5{fill:#65a30d}.c6{fill:#0891b2}.c7{fill:#dc2626}.cx{fill:#475569}

.eg-info{border:1px solid var(--hair);border-radius:10px;padding:10px 12px;font-size:.84em;line-height:1.5;background:var(--band);min-width:0;align-self:start}
.eg-info b{color:var(--ink)}.eg-info p{margin:.3em 0 0;font-size:1em;color:var(--ink2)}
.eg-list{margin-top:10px;font-size:.86em}.eg-list ul{list-style:none;padding-left:0}.eg-list summary{cursor:pointer;color:var(--acc-t);font-weight:600}.eg-list li{margin:.35em 0}.eg-list .m{color:var(--mute)}
.eg-hint{display:none;font-size:.78em;color:var(--mute);margin:4px 0 0}@media (max-width:640px){.eg-svg .lb{display:none}.eg-hint{display:block}.eg{padding:12px}}
@media print{.eg-canvas{overflow:visible}.eg-svg{min-width:0}}"""
EG_JS = """(function(){var r=document.getElementById('evidence-graph');if(!r)return;var D=JSON.parse(r.querySelector('script[type="application/json"]').textContent),
s=r.querySelector('svg'),info=r.querySelector('.eg-info'),pin=null,first=info.innerHTML;
function el(t,x){var e=document.createElement(t);if(x!=null)e.textContent=x;return e}
function clear(){s.classList.remove('focus');r.querySelectorAll('.hl').forEach(function(e){e.classList.remove('hl')})}
function show(id){var n=D.nodes[id];if(!n)return;clear();s.classList.add('focus');var nb={};nb[id]=1;
D.edges.forEach(function(e,i){if(e[0]===id||e[1]===id){nb[e[0]]=nb[e[1]]=1;var l=s.querySelector('[data-e="'+i+'"]');if(l)l.classList.add('hl')}});
Object.keys(nb).forEach(function(k){var g=s.querySelector('[data-id="'+k+'"]');if(g)g.classList.add('hl')});
info.textContent='';var b=el('b',n.k+' ');if(/^https?:/.test(n.u||'')){var a=el('a',n.t);a.href=n.u;b.appendChild(a)}else b.appendChild(document.createTextNode(n.t));
info.appendChild(b);n.l.forEach(function(x){info.appendChild(el('p',x))})}
r.querySelectorAll('[data-id]').forEach(function(g){var id=g.getAttribute('data-id');
g.addEventListener('mouseenter',function(){if(!pin)show(id)});g.addEventListener('focus',function(){show(id)});
g.addEventListener('click',function(ev){if(ev.target.tagName==='A')return;pin=pin===id?null:id;if(pin)show(id);else{clear();info.innerHTML=first}})});
s.addEventListener('mouseleave',function(){if(!pin){clear();info.innerHTML=first}});
r.addEventListener('keydown',function(ev){if(ev.key==='Escape'){pin=null;clear();info.innerHTML=first}})})();"""
def eg_layout(ids, links, fixed, W, H, iters=320, inner=None):
    # Deterministic force layout (Fruchterman-Reingold): fixed nodes (facets) hold the rim, the rest settle inside.
    import hashlib, math
    pos = {}
    for n in ids:
        if n in fixed: pos[n] = list(fixed[n]); continue
        h = int(hashlib.md5(n.encode()).hexdigest(), 16)
        a, rr = (h % 360) * math.pi / 180, 0.15 + (h // 360 % 100) / 300
        pos[n] = [W / 2 + math.cos(a) * rr * W, H / 2 + math.sin(a) * rr * H]
    k = 0.7 * math.sqrt(W * H / max(1, len(ids))); t = W / 8
    rx, ry = inner or (W / 2 - 40, H / 2 - 30)  # free nodes stay inside this ellipse (the facets and their labels hold the rim)
    for _ in range(iters):
        disp = {n: [0.0, 0.0] for n in ids}
        for x, a in enumerate(ids):
            for b in ids[x + 1:]:
                dx, dy = pos[a][0] - pos[b][0], pos[a][1] - pos[b][1]; d2 = max(dx * dx + dy * dy, 1.0); f = k * k / d2
                disp[a][0] += dx * f; disp[a][1] += dy * f; disp[b][0] -= dx * f; disp[b][1] -= dy * f
        for a, b, w in links:
            dx, dy = pos[a][0] - pos[b][0], pos[a][1] - pos[b][1]; d = max(math.hypot(dx, dy), 0.1); f = d * w / k
            disp[a][0] -= dx * f; disp[a][1] -= dy * f; disp[b][0] += dx * f; disp[b][1] += dy * f
        for n in ids:
            if n in fixed: continue
            dx, dy = disp[n][0] - (pos[n][0] - W / 2) * 0.06, disp[n][1] - (pos[n][1] - H / 2) * 0.06; d = max(math.hypot(dx, dy), 0.01)
            x, y = pos[n][0] + dx / d * min(d, t) - W / 2, pos[n][1] + dy / d * min(d, t) - H / 2
            e = math.hypot(x / rx, y / ry)
            if e > 1: x, y = x / e, y / e
            pos[n] = [W / 2 + x, H / 2 + y]
        t = max(1.0, t * 0.985)
    for _ in range(80):  # no two circles overlap: push close pairs apart (facets hold their place), stay inside the ellipse
        moved = False
        for x, a in enumerate(ids):
            for b in ids[x + 1:]:
                dx, dy = pos[a][0] - pos[b][0], pos[a][1] - pos[b][1]; d = math.hypot(dx, dy)
                lim = 80 if (a in fixed) != (b in fixed) else 30  # a facet's label sits around its diamond
                if d >= lim or (a in fixed and b in fixed): continue
                if d < 0.01: dx, dy, d = 1.0, 0.0, 1.0
                push = (lim - d) / 2 + 0.5; ux, uy = dx / d * push, dy / d * push
                for n, sg in ((a, 1), (b, -1)):
                    if n in fixed: continue
                    k_ = 2 if (a in fixed or b in fixed) else 1
                    x_, y_ = pos[n][0] + sg * ux * k_ - W / 2, pos[n][1] + sg * uy * k_ - H / 2; e = math.hypot(x_ / rx, y_ / ry)
                    if e > 1: x_, y_ = x_ / e, y_ / e
                    pos[n] = [W / 2 + x_, H / 2 + y_]
                moved = True
        if not moved: break
    return pos
def evidence_graph():
    import math
    def jl(p):
        try: return [json.loads(l) for l in open(p, encoding="utf-8") if l.strip().startswith("{")]
        except (OSError, ValueError): return []
    try: G = json.load(open(os.path.join(d, "work", "graph.json"), encoding="utf-8"))
    except (OSError, ValueError): G = {}
    try: FAC = [f["name"] for f in json.load(open(os.path.join(d, "work", "facets.json"), encoding="utf-8")) if isinstance(f, dict) and f.get("name")][:10]
    except (OSError, ValueError, TypeError): FAC = []
    ev = [e for e in jl(os.path.join(d, "work", "evidence.jsonl")) if e.get("source_type", "paper") == "paper" and e.get("url") and e.get("relation") != "foundational"]
    tagged = any(e.get("facets") for e in ev)
    if not G and not tagged: return "", ""
    gp = G.get("papers") or {}; norm = lambda t: re.sub(r"\W", "", str(t or "").lower())[:50]
    by_title = {norm(p.get("title")): k for k, p in gp.items()}
    def gid(e): return str(e.get("id")) if str(e.get("id")) in gp else by_title.get(norm(e.get("title")))
    deg = {}
    for x in G.get("edges") or []: deg[x["target"]] = deg.get(x["target"], 0) + 1; deg[x["source"]] = deg.get(x["source"], 0) + 1
    read = lambda e: e.get("read_selected") or e.get("read_depth") == "full"
    focus = lambda e: bool(e.get("read_selected"))  # chosen to be read in full; a paper read in full later (frontier, recency) is not a focus read
    curl = lambda u: (re.search(r"(\d{4}\.\d{4,5})", u or "") or re.search(r"(10\.\d{4,9}/\S+)", (u or "").lower()) or re.search(r"(.+)", (u or "").rstrip("/").lower())).group(1)
    _md = open(os.path.join(d, "REPORT.md"), encoding="utf-8").read()
    _rh = next((h for h in (HD("Tài liệu tham khảo"), "Tài liệu tham khảo") if "## " + h in _md), None)
    refsec = _md.split("## " + _rh, 1)[1] if _rh else ""
    refnum = {curl(m.group(2)): m.group(1) for m in re.finditer(r"(?m)^(\d+)\.\s.*?\]\((https?://[^)\s]+)\)", refsec)}  # a node carries its reference number
    ev.sort(key=lambda e: (not read(e), not e.get("closest"), -deg.get(gid(e) or "", 0), -(e.get("relevance") or 0)))
    ev = ev[:24]
    FAC = FAC or sorted({f for e in ev for f in e.get("facets") or []})[:10]
    nodes, edges, letters = {}, [], "ABCDEFGH"
    for n, e in enumerate(ev, 1):
        hub = e.get("hub") and not read(e) and not e.get("closest")
        rn = refnum.get(curl(e.get("url")))
        nodes["p" + str(n)] = {"kind": "hub" if hub else "core", "k": f"[{rn}]" if rn else f"[g{n}]", "num": rn or "", "t": e.get("title") or "", "u": e.get("url"), "g": gid(e),
                               "cl": e.get("cluster"), "read": focus(e), "full": read(e), "date": str(e.get("date") or "")[:7], "facets": [f for f in e.get("facets") or [] if f in FAC], "e": e}
    of_g = {v["g"]: k for k, v in nodes.items() if v["g"]}
    SRC = {"openalex": "OpenAlex", "semanticscholar": "Semantic Scholar"}
    for x in G.get("edges") or []:
        a, b = of_g.get(x["source"]), of_g.get(x["target"])
        if a and b and a != b: edges.append([a, b, "cite", SRC.get(x.get("via"), x.get("via"))])
    same = {norm(v["t"]): k for k, v in nodes.items()}  # a foundation that is one of the kept papers (preprint vs journal record): one node
    for h in G.get("hubs") or []:
        k = same.get(norm(h.get("title")))
        if k: edges += [[of_g[c], k, "cite", SRC.get(h.get("via"), h.get("via"))] for c in h.get("citers") or [] if c in of_g and of_g[c] != k]
    for j, h in enumerate([h for h in G.get("hubs") or [] if not same.get(norm(h.get("title"))) and any(c in of_g for c in h.get("citers") or [])][:8]):
        hid = "h" + letters[j]
        nodes[hid] = {"kind": "hub", "k": f"[{letters[j]}]", "num": letters[j], "t": h.get("title") or "", "u": h.get("url"), "n": h.get("n"), "date": str(h.get("year") or "")}
        edges += [[of_g[c], hid, "found", SRC.get(h.get("via"), h.get("via"))] for c in h.get("citers") or [] if c in of_g]
    upd = (G.get("updates") or [])[-1:]; newp = []
    for u in upd:
        for nid in (u.get("new") or [])[:8]:
            p = gp.get(nid) or {}; cited = [of_g[x["target"]] for x in G.get("edges") or [] if x["source"] == nid and x["target"] in of_g]
            if not cited: continue
            k = "n" + str(len(newp) + 1); newp.append(k)
            nodes[k] = {"kind": "new", "k": f"[mới {len(newp)}]", "num": "+", "t": p.get("title") or "", "u": p.get("url"), "date": str(p.get("date") or "")[:7]}
            edges += [[k, c, "new", "OpenAlex"] for c in cited]
    ncite = sum(1 for x in edges if x[2] in ("cite", "found", "new"))
    for j, f in enumerate(FAC):
        nodes["f" + str(j)] = {"kind": "facet", "k": "Khía cạnh:", "t": f, "u": None}
        edges += [[k, "f" + str(j), "facet", "Surveyor gắn"] for k, v in nodes.items() if f in (v.get("facets") or [])]
    W, H = 720, 560
    fixed = {}
    for j in range(len(FAC)):
        a = -math.pi / 2 + 2 * math.pi * j / max(1, len(FAC))
        fixed["f" + str(j)] = [W / 2 + math.cos(a) * (W / 2 - 105), H / 2 + math.sin(a) * (H / 2 - 48)]
    wt = {"cite": 0.9, "found": 0.35, "new": 0.6, "facet": 0.45}
    pos = eg_layout(list(nodes), [(a, b, wt[t]) for a, b, t, _ in edges], fixed, W, H, inner=(W / 2 - 175, H / 2 - 105) if FAC else None)
    def rad(k):
        v = nodes[k]
        return 13 if v["kind"] == "core" and v["read"] else 10.5 if v["kind"] == "core" else min(17, 7 + 2.2 * math.sqrt(v.get("n") or 1)) if v["kind"] == "hub" else 9
    esc = lambda t: html.escape(str(t or ""), quote=True)
    VERB = {"cite": "trích dẫn", "found": "trích dẫn", "new": "trích dẫn", "facet": "được gắn khía cạnh"}
    svg_e = []
    for i, (a, b, t, src) in enumerate(edges):
        (x1, y1), (x2, y2) = pos[a], pos[b]; d0 = max(math.hypot(x2 - x1, y2 - y1), 0.1); rb = rad(b) + (3 if t != "facet" else 0)
        x2s, y2s = x2 - (x2 - x1) / d0 * rb, y2 - (y2 - y1) / d0 * rb
        mk = " marker-end='url(#eg-arr)'" if t in ("cite", "new") else ""
        svg_e.append(f"<line class='e {t}' data-e='{i}' x1='{x1:.1f}' y1='{y1:.1f}' x2='{x2s:.1f}' y2='{y2s:.1f}'{mk}><title>{esc(nodes[a]['k'])} {VERB[t]} {esc(nodes[b]['k'] if t != 'facet' else nodes[b]['t'])} · nguồn: {esc(src)}</title></line>")
    svg_n = []
    for k, v in nodes.items():
        x, y = pos[k]; tip = f"{v['k']} {v['t']}" + (f" ({v['date']})" if v.get("date") else "")
        lab = v["t"] if v["kind"] == "facet" else (v["t"][:24] + ("…" if len(v["t"]) > 24 else "")) if v.get("read") or v["kind"] == "hub" else ""
        side = "end" if x > W * 0.62 else "start"; lx = (-rad(k) - 5) if side == "end" else (rad(k) + 5)
        if v["kind"] == "facet":
            s = 10; shape = f"<path d='M0,{-s}L{s},0L0,{s}L{-s},0Z'/>"
            words, lines = lab.split(), [""]
            for w_ in words:  # two lines of at most ~22 characters, centred on the diamond
                if len(lines[-1]) + len(w_) > 22 and lines[-1]: lines.append("")
                lines[-1] = (lines[-1] + " " + w_).strip()
            lines = lines[:2] if len(lines) <= 2 else [lines[0], (lines[1] + " " + " ".join(lines[2:]))[:21] + "…"]
            ly = (-16 - 13 * (len(lines) - 1)) if y < H / 2 else 24
            tsp = "".join(f"<tspan x='0' dy='{0 if n == 0 else 13}'>{esc(t_)}</tspan>" for n, t_ in enumerate(lines))
            cls = "n facet" + ("" if any(e[1] == k for e in edges) else " empty")
            svg_n.append(f"<g class='{cls}' data-id='{k}' tabindex='0' transform='translate({x:.1f},{y:.1f})'>{shape}<text class='lb' y='{ly}' text-anchor='middle'>{tsp}</text><title>{esc('Khía cạnh: ' + v['t'])}</title></g>")
            continue
        cls = "n " + v["kind"] + (" read" if v.get("read") else "")
        old = v["kind"] == "core" and (v.get("e") or {}).get("in_window") is False  # a paper older than the window is background, drawn grey (as in the reference list)
        fill = " style='fill:var(--mute)'" if old else "" if v["kind"] in ("hub", "new") else f" class='c{v['cl'] % 8}'" if isinstance(v.get("cl"), int) else " class='cx'"
        svg_n.append(f"<g class='{cls}' data-id='{k}' tabindex='0' transform='translate({x:.1f},{y:.1f})'><circle r='{rad(k):.1f}'{fill}/>"
                     f"<text class='num'>{esc(v['num'])}</text>" + (f"<text class='lb' x='{lx:.0f}' y='4' text-anchor='{side}'>{esc(lab)}</text>" if lab else "") + f"<title>{esc(tip)}</title></g>")
    # what each node says in the panel and in the static list (precomputed; the JS only shows these strings)
    def rel(k):
        out = [f"{nodes[b]['k']}" for a, b, t, _ in edges if a == k and t in ("cite", "found", "new")]
        inn = [f"{nodes[a]['k']}" for a, b, t, _ in edges if b == k and t in ("cite", "found", "new")]
        so = ", ".join(sorted({s for a, b, t, s in edges if a == k and t != "facet"})); si = ", ".join(sorted({s for a, b, t, s in edges if b == k and t != "facet"}))
        lines = []
        if out: lines.append("Trích: " + ", ".join(out[:12]) + f" (nguồn: {so})")
        if inn: lines.append("Được trích bởi: " + ", ".join(inn[:12]) + f" (nguồn: {si})")
        if nodes[k].get("facets"): lines.append("Khía cạnh: " + "; ".join(nodes[k]["facets"]) + " (Surveyor gắn)")
        if nodes[k]["kind"] == "facet":
            sup = [nodes[a]["k"] for a, b, t, _ in edges if b == k and t == "facet"]
            lines.append(("Bài đỡ: " + ", ".join(sup)) if sup else "Chưa có bài nào đỡ khía cạnh này trong các nguồn đã giữ.")
        return lines
    meta = {}
    for k, v in nodes.items():
        m = []
        if v["kind"] == "core": m.append(("đọc trọng tâm" if v["read"] else "đọc toàn văn (bổ sung)" if v.get("full") else "chỉ đọc tóm tắt") + (" · ngoài khoảng năm, làm nền" if (v.get("e") or {}).get("in_window") is False else "")
                                         + (f" · nhánh {v['cl'] + 1}" if isinstance(v.get("cl"), int) else ""))
        if v["kind"] == "hub": m.append("công trình nền" + (f", được {v['n']} bài đã giữ trích" if v.get("n") else ", được nhiều bài đã giữ trích"))
        if v["kind"] == "new": m.append("bài mới (lần cập nhật gần nhất)")
        if v.get("date"): m.append(v["date"])
        meta[k] = " · ".join(m)
    data = {"nodes": {k: {"k": v["k"], "t": v["t"], "u": v.get("u") or "", "l": ([meta[k]] if meta[k] else []) + rel(k)} for k, v in nodes.items()},
            "edges": [[a, b] for a, b, _, _ in edges]}
    js_data = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    ncore = sum(v["kind"] == "core" for v in nodes.values()); nhub = sum(v["kind"] == "hub" for v in nodes.values())
    per = {}
    for _, _, t, s in edges:
        if t != "facet": per[s] = per.get(s, 0) + 1
    summ = (f"{ncore} bài, {nhub} công trình nền, {len(FAC)} khía cạnh; {ncite} cạnh trích dẫn thật"
            + (" (" + ", ".join(f"{s}: {n}" for s, n in sorted(per.items())) + ")" if per else "") + "."
            + (" Màu là nhánh: các bài trích nhau hoặc dùng chung tài liệu tham khảo." if any(isinstance(v.get("cl"), int) for v in nodes.values()) else ""))
    notes = []
    if not ncite:
        notes.append("<p class='eg-note eg-degraded'>Lần này không lấy được quan hệ trích dẫn (OpenAlex và Semantic Scholar không trả lời hoặc giới hạn truy cập), "
                     "nên đồ thị chỉ nối mỗi bài với khía cạnh Surveyor gắn; không có cạnh trích dẫn nào được suy đoán.</p>")
    gaps = [f for j, f in enumerate(FAC) if not any(e[1] == "f" + str(j) and nodes[e[0]].get("read") for e in edges)]
    if gaps: notes.append("<p class='eg-note'>Khía cạnh chưa có bài đọc trọng tâm nào đỡ: " + esc("; ".join(gaps)) + ".</p>")
    for u in upd:
        if newp:
            items = "; ".join(f"<a href='{esc(nodes[k]['u'])}'>{esc(nodes[k]['t'][:90])}</a> trích " + ", ".join(nodes[b]["k"] for a, b, t, _ in edges if a == k) for k in newp)
            dd = str(u.get("date") or ""); dd = f"{dd[8:10]}/{dd[5:7]}/{dd[:4]}" if len(dd) >= 10 else dd
            notes.append(f"<p>Cập nhật {esc(dd)}: {len(newp)} bài mới trích các bài lõi — {items}.</p>")
    def chip(svg, text): return f"<li><svg width='16' height='12' aria-hidden='true'>{svg}</svg>{text}</li>"
    legend = "".join(chip(f"<circle cx='6' cy='6' r='5' class='c{c % 8}'/>", f"Nhánh {c + 1}") for c in sorted({v['cl'] for v in nodes.values() if isinstance(v.get('cl'), int)}))
    legend += chip("<circle cx='6' cy='6' r='5' class='cx'/>", "Bài chưa thuộc nhánh nào") + chip("<circle cx='6' cy='6' r='5' fill='none' stroke='currentColor' stroke-width='2'/>", "Viền đậm: bài đọc trọng tâm")
    if nhub: legend += chip("<circle cx='6' cy='6' r='5' fill='#64748b'/>", "Công trình nền (cỡ theo số bài trích)")
    if FAC: legend += chip("<path d='M6,1L11,6L6,11L1,6Z' fill='none' stroke='currentColor'/>", "Khía cạnh")
    if ncite: legend += chip("<line x1='0' y1='6' x2='16' y2='6' stroke='currentColor' stroke-width='1.5'/>", "Trích dẫn (OpenAlex / Semantic Scholar)")
    if FAC: legend += chip("<line x1='0' y1='6' x2='16' y2='6' stroke='currentColor' stroke-dasharray='3 2'/>", "Bài – khía cạnh (Surveyor gắn)")
    if newp: legend += chip("<circle cx='6' cy='6' r='4.5' fill='none' stroke='var(--acc2)' stroke-width='2' stroke-dasharray='2 1.5'/>", "Bài mới trích bài lõi")
    def li(k):
        v = nodes[k]; t = f"<a href='{esc(v['u'])}'>{esc(v['t'])}</a>" if str(v.get("u") or "").startswith("http") else esc(v["t"])
        return f"<li data-id='{k}'><b>{esc(v['k'])}</b> {t}<br><span class='m'>{esc(' · '.join(data['nodes'][k]['l']))}</span></li>"
    lst = "".join(li(k) for k, v in nodes.items() if v["kind"] in ("core", "new")) + "".join(li(k) for k, v in nodes.items() if v["kind"] == "hub") + "".join(li(k) for k, v in nodes.items() if v["kind"] == "facet")
    svg = (f"<svg class='eg-svg' viewBox='0 0 {W} {H}' role='img' aria-labelledby='eg-t'><title id='eg-t'>Đồ thị bằng chứng: {esc(summ)}</title>"
           "<defs><marker id='eg-arr' viewBox='0 0 10 10' refX='9' refY='5' markerWidth='6' markerHeight='6' orient='auto'><path d='M0,0L10,5L0,10z'/></marker></defs>"
           "<g>" + "".join(svg_e) + "</g><g>" + "".join(svg_n) + "</g></svg>")
    out = (f"<div class='eg' id='evidence-graph'><h3>Đồ thị bằng chứng</h3><p>{esc(summ)} Rê chuột, chạm hoặc Tab vào một nút để xem bài đó trích gì và được ai trích.</p>"
           + "".join(notes) + f"<ul class='eg-legend'>{legend}</ul><div class='eg-row'><div class='eg-canvas'>{svg}</div>"
           "<div class='eg-info' aria-live='polite'><b>Chọn một nút</b><p>Số trong vòng tròn là số của bài trong Tài liệu tham khảo (nút không số: bài chưa được trích trong bài viết); chữ cái là công trình nền.</p></div></div>"
           "<p class='eg-hint'>Kéo ngang để xem hết đồ thị.</p>"
           f"<details class='eg-list'><summary>Danh sách nút và cạnh (mỗi cạnh ghi nguồn)</summary><ul>{lst}</ul></details>"
           f"<script type='application/json'>{js_data}</script></div>")
    return out, EG_CSS
title = re.search(r"(?m)^#\s+(.*)", src)
# Close sections: each \x01 marker opens one; everything before the first is the hero.
body_html, opened = "", False
for o in out:
    if o.startswith("\x01"):
        body_html += ("</section>" if opened else "</header>") + o[1:]; opened = True
    else:
        body_html += o + "\n"
body_html = "<header class='hero'><div class='eyebrow'>QACI Surveyor · Báo cáo nghiên cứu</div>" + body_html + ("</section>" if opened else "</header>")
EG_HTML, EG_STYLE = evidence_graph()
if EG_HTML:  # inside the field-map section (else before the references), so numbering and contents stay as written
    at = next((k for k, t in enumerate(secs, 1) if re.search(r"(?i)bức tranh|landscape|các cách làm chính|công trình liên quan|" + "|".join(re.escape(HD(x)) for x in ("Bức tranh nghiên cứu", "Các cách làm chính", "Công trình liên quan")), t)), None) or next((k - 1 for k, t in enumerate(secs, 1) if re.search(r"(?i)tham khảo|references", t)), None) or len(secs)
    nxt = body_html.find(f"<section id='s{at + 1}'") if at else -1
    cut = (nxt if nxt > 0 else len(body_html)) - len("</section>")
    body_html = body_html[:cut] + EG_HTML + body_html[cut:] if body_html[cut:cut + 10] == "</section>" else body_html + EG_HTML
toc = "<nav class='toc'><b>Mục lục</b>" + "".join(f"<a href='#s{k}'>{html.escape(re.sub(r'[*`]', '', t))}</a>" for k, t in enumerate(secs, 1)) + "</nav>"

THEMES = {
 "slate": ("Plus+Jakarta+Sans:wght@400;500;600;700", ""),
 "editorial": ("Fraunces:opsz,wght@9..144,500;9..144,700&family=Source+Serif+4:wght@400;600", """
:root{--paper:#fbf8f3;--band:#f3ede3;--ink:#1c1917;--ink2:#3f3a36;--mute:#78716c;--hair:#e7dfd3;--acc:#c2410c;--acc-t:#9a3412;--acc2:#4d7c0f}
body{font-family:'Source Serif 4',Georgia,serif;font-size:18px}
h1,h2,h3,.stat .v{font-family:'Fraunces',Georgia,serif;letter-spacing:-.01em}
header.hero{text-align:center;padding:80px 0 40px}header.hero p{margin:0 auto}.eyebrow{color:var(--acc)}
.stats{border-top:2px solid var(--ink);border-bottom:1px solid var(--hair);padding:18px 0}.stat{background:none;border:0;border-right:1px solid var(--hair);border-radius:0;text-align:center}.stat:last-child{border-right:0}
h2{border-bottom:1px solid var(--ink);padding-bottom:10px}h2 .n{font-family:'Fraunces',serif;font-size:.8em;color:var(--acc)}
blockquote.lead{background:#fff;border-left-color:var(--acc)}th{font-family:inherit;text-transform:none;letter-spacing:0;font-size:.85em;font-weight:600;color:var(--ink)}
@media (prefers-color-scheme:dark){:root{--paper:#1a1714;--band:#24201c;--ink:#f5efe6;--ink2:#d6cfc4;--mute:#a8a29e;--hair:#3a332c;--acc:#fb923c;--acc-t:#fdba74}blockquote.lead{background:var(--band)}}"""),
 "lab": ("Space+Grotesk:wght@400;500;700&family=IBM+Plex+Sans:wght@400;500;600", """
:root{--acc:#0d9488;--acc-t:#0f766e;--acc2:#7c3aed}
body{font-family:'IBM Plex Sans',Arial,sans-serif}h1,h2,h3,.stat .v{font-family:'Space Grotesk',sans-serif}
header.hero{background:linear-gradient(135deg,#0f172a 0%,#134e4a 100%);color:#f8fafc;border-radius:0 0 24px 24px;padding:56px 40px 40px;margin:0 -8px 8px;border:0}
header.hero h1,header.hero strong{color:#fff}header.hero p{color:#cbd5e1}header.hero .eyebrow{color:#5eead4}header.hero a{color:#99f6e4}
.stat{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);border-left:4px solid #2dd4bf}.stat .v{color:#5eead4}.stat .l{color:#f1f5f9}.stat .s{color:#94a3b8}
header.hero blockquote.lead{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.18);border-left-color:#2dd4bf;color:#e2e8f0}
h2 .n{background:var(--acc);color:#fff;border-radius:8px;padding:2px 8px;font-size:.5em}
@media (prefers-color-scheme:dark){:root{--acc:#2dd4bf;--acc-t:#5eead4;--acc2:#a78bfa}}"""),
 "dark": ("Space+Grotesk:wght@500;700&family=Inter:wght@400;500;600", """
:root{--paper:#0d1117;--band:#161b22;--ink:#f0f6fc;--ink2:#c9d1d9;--mute:#8b949e;--hair:#30363d;--acc:#38bdf8;--acc-t:#7dd3fc;--acc2:#f472b6;--ok:#4ade80;--okb:#052e16;--part:#fbbf24;--partb:#422006;--nob:#21262d;--warn:#f87171;--warnb:#2a0f12}
body{font-family:'Inter',Arial,sans-serif}h1,h2,h3,.stat .v{font-family:'Space Grotesk',sans-serif}
header.hero{border-bottom:2px solid var(--acc)}h1{font-size:clamp(32px,4.4vw,52px)}
.stat{background:var(--band);border-color:var(--hair)}.stat .v{color:var(--acc)}
figure{background:var(--band)!important;border-color:var(--hair)!important}figure svg{background:#fff;border-radius:10px}
blockquote.lead{background:var(--band);border-left-color:var(--acc)}tbody tr:hover td{background:#1c2128}"""),
 "sidehead": ("Space+Grotesk:wght@500;700&family=IBM+Plex+Sans:wght@400;500;600", """
:root{--acc:#0f766e;--acc-t:#115e59;--paper:#fbfbf9;--band:#f1f3ef}
body{font-family:'IBM Plex Sans',Arial,sans-serif}h1,h2,h3,.stat .v{font-family:'Space Grotesk',sans-serif}
.layout{max-width:1180px}@media (min-width:1180px){.layout{grid-template-columns:minmax(0,1fr)}nav.toc{display:none}}main{max-width:1120px}
h1{font-size:clamp(34px,4.6vw,56px);max-width:16ch;letter-spacing:-.03em}
@media (min-width:900px){section{display:grid;grid-template-columns:300px minmax(0,1fr);column-gap:48px}section>h2{grid-column:1;grid-row:1/span 60;align-self:start;position:sticky;top:24px;display:block}section>h2 .n{display:block;margin-bottom:6px}section>*:not(h2){grid-column:2}}
.stats{grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}.stat{background:none;border:0;border-top:1px solid var(--ink);border-radius:0;padding:14px 0}
blockquote.lead{background:none;border:0;border-left:2px solid var(--acc);border-radius:0}
@media (prefers-color-scheme:dark){:root{--paper:#0e1513;--band:#15201c;--hair:#24332e;--acc:#2dd4bf;--acc-t:#5eead4}}"""),
 "magazine": ("Space+Grotesk:wght@500;700&family=Inter:wght@400;500;600", """
:root{--acc:#7c3aed;--acc-t:#6d28d9;--acc2:#db2777;--band:#faf5ff;--hair:#ede9fe}
body{font-family:'Inter',Arial,sans-serif}h1,h2,h3,.stat .v{font-family:'Space Grotesk',sans-serif}
h1{font-size:clamp(34px,5vw,58px);background:linear-gradient(90deg,#6d28d9,#db2777);-webkit-background-clip:text;background-clip:text;color:transparent}
.stat{border:0;color:#fff}.stat:nth-child(1){background:#6d28d9}.stat:nth-child(2){background:#db2777}.stat:nth-child(3){background:#ea580c}.stat:nth-child(4){background:#0891b2}
.stat .v,.stat .l{color:#fff}.stat .s{color:rgba(255,255,255,.85)}
h2 .n{font-size:1.6em;font-weight:700;color:transparent;-webkit-text-stroke:1.5px var(--acc);font-family:'Space Grotesk',sans-serif}
blockquote.lead{border-left-color:var(--acc2);background:linear-gradient(90deg,#faf5ff,#fff)}
@media (prefers-color-scheme:dark){:root{--band:#1e1530;--hair:#2e2347;--acc:#a78bfa;--acc-t:#c4b5fd;--acc2:#f472b6}blockquote.lead{background:var(--band)}}"""),
}
import hashlib
_tf = os.path.join(d, "work", "theme.txt")
_saved = open(_tf).read().strip() if os.path.exists(_tf) else ""
THEME = os.environ.get("REPORT_THEME") or (sys.argv[2] if len(sys.argv) > 2 else "") or (_saved if _saved in THEMES else "") or [t for t in THEMES if t != "dark"][int(hashlib.md5((title.group(1) if title else "").encode()).hexdigest(), 16) % (len(THEMES) - 1)]
try:
    os.makedirs(os.path.dirname(_tf), exist_ok=True); open(_tf, "w").write(THEME)  # an edited report keeps its look
except OSError: pass
FONTS = ("<link rel='preconnect' href='https://fonts.googleapis.com'><link rel='preconnect' href='https://fonts.gstatic.com' crossorigin>"
         "<link href='https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Be+Vietnam+Pro:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,400;6..72,500&family=" + THEMES.get(THEME, THEMES['slate'])[0] + "&display=swap' rel='stylesheet'>")
doc = (f"<!DOCTYPE html><html lang='{LANG}'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'>"
       f"<title>{html.escape(title.group(1) if title else 'Report')}</title>{FONTS}<style>{CSS}{THEMES.get(THEME, THEMES['slate'])[1]}{EG_STYLE}</style></head><body>"
       f"<div class='layout'>{toc}<main>{body_html}<footer>Tạo bởi QACI Surveyor · số liệu và trích dẫn có trong work/evidence.jsonl</footer></main></div>"
       + (f"<script>{EG_JS}</script>" if EG_HTML else "") + "</body></html>")
open(os.path.join(d, "REPORT.html"), "w", encoding="utf-8").write(doc)
nlinks = doc.count('href="http')
print(f"BUILD_OK theme={THEME} figures={nfig[0]} links={nlinks} bytes={len(doc)}" + (" evidence_graph=" + ("degraded" if "eg-degraded" in EG_HTML else "yes") if EG_HTML else ""))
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
