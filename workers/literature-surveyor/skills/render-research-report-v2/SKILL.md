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
2. **Build editable figures.** Render every figure from a small JSON spec with the shared script: `python3 $S/fig.py figures/<id>.json figures/<id>.svg` ($S is research/scripts). It covers `flow` (workflow, pipeline, state machine, failure chain, architecture; `back` edges for loops and retries), `matrix` (evidence/capability matrix) `bars` (published, comparable numbers only) and `scene` (the domain itself drawn to scale: a court/field preset `badminton`, `tennis`, `table_tennis`, `soccer`, or `none` with your own `w`/`h` and `lines` for a screen, room, road or document; `items` with x/y/tag/label/kind, `paths` of points for trajectories or flows, dashed `regions`, `notes`). The recommended project always gets one `scene` figure — a worked example of one concrete moment in the owner's domain (e.g. players and shuttle positions in one rally and the metric the system reads from it), titled "MINH HỌA" when positions are invented — because a reader understands the idea from seeing the situation, not from boxes and arrows alone. Writing a new drawing script is the exception, only for a figure none of the four can show; never hand-place SVG coordinates. Spend at most ~1 minute per figure; a fix changes the JSON, not the script. SVG: viewBox, XML escaping, no external fonts or scripts; estimate text width as chars × 0.6 × font-size and wrap labels to ≤2 lines, enlarging the canvas rather than overlapping; figure title and panel titles in separate bands; one distinct color per legend category; figure text in the report language; proposed parts visibly distinct from existing ones. Save numeric data and scripts next to figures. Illustrations belong only in idea sections: prefer worked-example tables and unitless sketches; a numeric synthetic chart needs "MINH HỌA – dữ liệu giả lập" inside its title band, muted styling and no source line. Never mix illustrative and measured data or show a hypothetical curve as a result.
3. **Record provenance.** figures/manifest.json: id, idea_id, path, caption, status, evidence IDs with locators, data file and script. Numeric rows carry metric, units, dataset/split, method and setting; incomparable experiments are separate panels or not compared.
4. **Write the body, then the appendix, then build HTML.** Plan the word budget before writing (aim for ~2,200 words so the first draft passes the 2,600 ceiling; writing long and cutting later doubles the writing time), then write REPORT.md in one Write call (draft the whole body in one go from decisions.md, ideas.jsonl and evidence.jsonl, not section by section with re-reads), in one voice (quick depth never delegates sections/ drafts), then build REPORT.html with the *Build script* below (run `python3 $S/build_html.py .` in the topic folder; it needs no third-party module and already handles inline SVG, numbered captions, responsive scrollable tables and print styles). Place a figure as its own line `![caption](figures/<id>.svg)` (or `{{FIGURE:<id>}}`). Never write your own Markdown converter, install `markdown`, or tune CSS for narrow screens — the script's layout is already checked. Fix defects in place rather than regenerating files.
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
5b. **Render and inspect.** Find a one-shot CLI renderer, in this order, and run it through the shell tool: headless Chrome/Chromium `--screenshot`, Playwright's own screenshot script, `rsvg-convert`/resvg, `cairosvg`. Do not open an interactive/computer-use browser (a tool that clicks, types or drives a visible window) just to look at a static REPORT.html or SVG — that is for browsing the web, not for rendering a file you already have; it is slower per check and has no reason to run more than a one-shot renderer here. Visual QA is exactly one pass of at most 2 minutes: take one full-page screenshot of REPORT.html at 1000 px into work/qa/page.png, then shrink it before viewing (`sips -Z 1600 -s format jpeg` on macOS, `convert -resize 1600x` elsewhere) — an image costs tokens by its pixel size; check phone-width layout from the CSS, not a second screenshot. Render every figure to PNG at ≤900 px wide, once; export REPORT.pdf if the browser can print. Never crop pages into segments, write scroll scripts, or re-screenshot the whole report after a fix — after the single fix pass, check only the changed figure PNG. Each extra full-report screenshot round costs ~2 minutes and has never changed the recommendation. Check overlap, clipping, empty boxes, legends, units, contrast and Vietnamese glyphs; fix and rerender **at most once per figure** — if the second render still has a defect, ship it with the defect noted in review.md rather than rerendering again; hand the PNGs to `review-research-v2`. Without a renderer, use a layout-managing tool, record the gap and label the delivery an uninspected draft in chat.
6. **Deliver.** After `review-research-v2` accepts, attach with `attach_file` in the same turn as the reply (check its schema): REPORT.html first, then REPORT.pdf if exported, then every figure PNG that adds something the owner would act on beyond what is already inline in REPORT.html — there is no fixed count to hit; attach one or attach all of them, driven by whether each earns its place, not by a quota. Never attach REPORT.md unless asked, QA screenshots or intermediate renders, and never give a server path as the delivery. If HTML is rejected, attach a verified PDF with the figures. The reply states the project, fallback and first step in the report language.

## Figure script
```python
# surveyor-script fig v4
import json, sys, textwrap
from html import escape
C = {"existing": ("#eef2f7", "#64748b"), "proposed": ("#e0f2fe", "#0284c7"), "data": ("#f0fdf4", "#16a34a"),
     "risk": ("#fef2f2", "#dc2626"), "human": ("#fefce8", "#ca8a04")}
FONT = "font-family='Inter,Segoe UI,Arial,sans-serif'"
def wrap(s, n): return textwrap.wrap(str(s), n)[:3] or [""]
def head(w, h, title, sub):
    out = [f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {w} {h}' width='100%' style='max-width:{w}px' {FONT}>",
           f"<rect width='{w}' height='{h}' fill='#fff'/>",
           f"<text x='20' y='30' font-size='17' font-weight='700' fill='#0f172a'>{escape(title)}</text>"]
    if sub: out.append(f"<text x='20' y='50' font-size='12' fill='#475569'>{escape(sub)}</text>")
    return out
def flow(s):
    nodes = {n["id"]: n for n in s["nodes"]}; edges = s.get("edges", [])
    rank = {i: 0 for i in nodes}
    for _ in nodes:  # longest-path layering; back edges (loops) are ignored for ranking
        for e in edges:
            a, b = e[0], e[1]
            if rank[b] <= rank[a] and not (len(e) > 3 and e[3] == "back"): rank[b] = rank[a] + 1
    cols = {}
    for i in nodes: cols.setdefault(rank[i], []).append(i)
    W, H, GX, GY = 160, 64, 96, 26
    pos = {}
    for r, ids in cols.items():
        for k, i in enumerate(ids): pos[i] = (20 + r * (W + GX), 80 + k * (H + GY))
    w = 40 + len(cols) * (W + GX) - GX; h = 120 + max(len(v) for v in cols.values()) * (H + GY)
    out = head(max(w, 520), h, s["title"], s.get("subtitle"))
    out.append("<defs><marker id='a' viewBox='0 0 10 10' refX='9' refY='5' markerWidth='7' markerHeight='7' orient='auto'><path d='M0,0L10,5L0,10z' fill='#475569'/></marker></defs>")
    for e in edges:
        (x1, y1), (x2, y2) = pos[e[0]], pos[e[1]]
        back = len(e) > 3 and e[3] == "back"
        if back:
            d = f"M{x1+W/2},{y1+H} C{x1+W/2},{y1+H+40} {x2+W/2},{y2+H+40} {x2+W/2},{y2+H+2}"
        else:
            d = f"M{x1+W},{y1+H/2} C{x1+W+GX/2},{y1+H/2} {x2-GX/2},{y2+H/2} {x2-2},{y2+H/2}"
        dash = "stroke-dasharray='5 4' " if back else ""
        out.append(f"<path d='{d}' fill='none' stroke='#475569' stroke-width='1.4' {dash}marker-end='url(#a)'/>")
        if len(e) > 2 and e[2]:
            mx, my = ((x1 + x2 + W) / 2, (y1 + y2) / 2 + H + 44) if back else ((x1 + W + x2) / 2, (y1 + y2 + H) / 2 - 6)
            out.append(f"<text x='{mx}' y='{my}' font-size='10.5' fill='#334155' text-anchor='middle' paint-order='stroke' stroke='#fff' stroke-width='4'>{escape(e[2])}</text>")
    for i, n in nodes.items():
        x, y = pos[i]; fill, stroke = C.get(n.get("kind", "existing"), C["existing"])
        dash = " stroke-dasharray='6 3'" if n.get("kind") == "proposed" else ""
        out.append(f"<rect x='{x}' y='{y}' width='{W}' height='{H}' rx='9' fill='{fill}' stroke='{stroke}' stroke-width='1.6'{dash}/>")
        lines = wrap(n["label"], 24)
        for k, ln in enumerate(lines):
            out.append(f"<text x='{x+W/2}' y='{y+H/2+(k-(len(lines)-1)/2)*14+4}' font-size='12' text-anchor='middle' fill='#0f172a'>{escape(ln)}</text>")
    kinds = sorted({n.get("kind", "existing") for n in nodes.values()}); lx = 20
    for k in kinds:
        out.append(f"<rect x='{lx}' y='{h-26}' width='12' height='12' rx='3' fill='{C[k][0]}' stroke='{C[k][1]}'/>"
                   f"<text x='{lx+17}' y='{h-16}' font-size='11' fill='#334155'>{escape(s.get('legend', {}).get(k, k))}</text>")
        lx += 30 + 7 * len(s.get('legend', {}).get(k, k))
    return out + ["</svg>"]
def matrix(s):
    rows, cols, cells = s["rows"], s["cols"], s["cells"]
    RW, CW, RH = 210, 120, 34
    w = 40 + RW + CW * len(cols); h = 110 + RH * (len(rows) + 1)
    out = head(w, h, s["title"], s.get("subtitle")); y0 = 70
    tone = {"✓": "#dcfce7", "một phần": "#fef9c3", "—": "#f1f5f9", "?": "#ffffff"}
    for j, c in enumerate(cols):
        for k, ln in enumerate(wrap(c, 16)[:2]):
            out.append(f"<text x='{20+RW+j*CW+CW/2}' y='{y0+14+k*13}' font-size='11.5' font-weight='600' text-anchor='middle' fill='#0f172a'>{escape(ln)}</text>")
    for i, r in enumerate(rows):
        y = y0 + RH * (i + 1)
        hl = s.get("highlight_row") == i
        out.append(f"<text x='24' y='{y+RH/2+4}' font-size='12' font-weight='{700 if hl else 400}' fill='#0f172a'>{escape(str(r)[:32])}</text>")
        for j, v in enumerate(cells[i]):
            out.append(f"<rect x='{20+RW+j*CW+3}' y='{y+3}' width='{CW-6}' height='{RH-6}' rx='5' fill='{tone.get(v, '#fff')}' stroke='{'#0284c7' if hl else '#e2e8f0'}'/>"
                       f"<text x='{20+RW+j*CW+CW/2}' y='{y+RH/2+4}' font-size='12' text-anchor='middle' fill='#0f172a'>{escape(v)}</text>")
    out.append(f"<text x='20' y='{h-14}' font-size='11' fill='#475569'>{escape(s.get('note', '✓ có · một phần · — không thấy trong nguồn đã đọc'))}</text>")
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
open(sys.argv[2], "w").write("\n".join({"flow": flow, "matrix": matrix, "bars": bars, "scene": scene}[spec["type"]](spec)))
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
# surveyor-script build v2
import html, os, re, sys
# Standalone REPORT.md -> REPORT.html with no third-party modules: inline SVG figures, responsive tables, print styles.
d = sys.argv[1] if len(sys.argv) > 1 else "."
src = open(os.path.join(d, "REPORT.md"), encoding="utf-8").read()
CSS = """body{font-family:Inter,'Segoe UI',Arial,sans-serif;max-width:920px;margin:0 auto;padding:24px 18px 60px;color:#0f172a;line-height:1.6;font-size:16px}
h1{font-size:1.7em;line-height:1.25;margin:.2em 0 .4em}h2{font-size:1.3em;margin-top:2em;padding-bottom:.25em;border-bottom:2px solid #e2e8f0}h3{font-size:1.1em;margin-top:1.4em}
a{color:#0369a1;overflow-wrap:anywhere}code{background:#f1f5f9;padding:1px 5px;border-radius:4px;font-size:.92em}
pre{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px;overflow-x:auto;white-space:pre-wrap}
.tw{overflow-x:auto;margin:1em 0;border:1px solid #e2e8f0;border-radius:8px}table{border-collapse:collapse;width:100%;font-size:.93em}
th,td{padding:8px 10px;overflow-wrap:anywhere;border-bottom:1px solid #e2e8f0;text-align:left;vertical-align:top}th{background:#f1f5f9;font-weight:600}
figure{margin:1.4em 0;text-align:center}figure svg,figure img{max-width:100%;height:auto}figcaption{font-size:.88em;color:#475569;margin-top:.4em}
blockquote{margin:1em 0;padding:.6em 1em;border-left:4px solid #0284c7;background:#f0f9ff;border-radius:0 8px 8px 0}
@media (max-width:600px){body{font-size:15px;padding:14px 12px}th,td{padding:6px 7px}table{font-size:.85em}}
@media print{body{max-width:none}a{color:#000}.tw{overflow:visible}figure,table{break-inside:avoid}}"""
nfig = [0]
def inline(t):
    codes = []
    t = re.sub(r"`([^`]+)`", lambda m: codes.append(m.group(1)) or f"\x00{len(codes)-1}\x00", t)
    t = html.escape(t, quote=False)
    t = re.sub(r"\[([^\]]+)\]\((https?://[^)\s]+)\)", r'<a href="\2">\1</a>', t)
    t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)
    t = re.sub(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])", r"<em>\1</em>", t)
    return re.sub(r"\x00(\d+)\x00", lambda m: "<code>" + html.escape(codes[int(m.group(1))]) + "</code>", t)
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
    return f"<figure>{body}<figcaption>Hình {nfig[0]}. {inline(cap)}</figcaption></figure>"
lines, out, i = src.splitlines(), [], 0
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
        n = len(m.group(1)); out.append(f"<h{n}>{inline(m.group(2))}</h{n}>"); i += 1; continue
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
        t += "".join("<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>" for r in body)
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
        out.append("<blockquote>" + inline(" ".join(q)) + "</blockquote>"); continue
    para = []
    while i < len(lines) and lines[i].strip() and not re.match(r"(#{1,4}\s|`{3}|\||!\[|>|\s*([-*]|\d+\.)\s)", lines[i]):
        para.append(lines[i].strip()); i += 1
    out.append("<p>" + inline(" ".join(para)) + "</p>")
title = re.search(r"(?m)^#\s+(.*)", src)
doc = (f"<!DOCTYPE html><html lang='vi'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'>"
       f"<title>{html.escape(title.group(1) if title else 'Report')}</title><style>{CSS}</style></head><body>" + "\n".join(out) + "</body></html>")
open(os.path.join(d, "REPORT.html"), "w", encoding="utf-8").write(doc)
nlinks = doc.count('href="http')
print(f"BUILD_OK figures={nfig[0]} links={nlinks} bytes={len(doc)}")
```
