import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Surveyor's evidence graph (3.13), checked offline on a synthetic topic (neural decoders for quantum error correction,
// DOIs under the 10.5555 test prefix): search.py graph collects citation edges only from the referenced works OpenAlex /
// Semantic Scholar return (both simulated here), fast.py's reading list follows hubs, branches and facets, check_report.py
// gates facets, the reading choice and a self-contained page, build_html.py draws the graph and says so when no edge came back.
const dir = "workers/literature-surveyor";
const opts = { timeout: 90_000 };

function script(name) {
  for (const skill of readdirSync(join(dir, "skills"))) {
    let text;
    try { text = readFileSync(join(dir, "skills", skill, "SKILL.md"), "utf8"); } catch { continue; }
    const m = text.match(new RegExp("`{3}python\\n(# surveyor-script " + name + " v\\d+[\\s\\S]*?)\\n`{3}"));
    if (m) return `${m[1]}\n`;
  }
  throw new Error(`no ${name} script block`);
}

function python(args, cwd) {
  const run = spawnSync("python3", args, { cwd, encoding: "utf8", timeout: 80_000 });
  assert.equal(run.error, undefined, String(run.error));
  return run;
}

// The synthetic topic: 12 papers in two branches plus a hub, three shared foundations, six facets (one without a read
// paper, one marked "chưa đủ bằng chứng"). OpenAlex answers from the references listed; Semantic Scholar knows only p11.
const FIXTURE = String.raw`# Synthetic evidence-graph topic: neural decoders for quantum error correction, strengths and weaknesses. Offline:
# OpenAlex and Semantic Scholar answers are simulated from the referenced works below; no request leaves this machine.
# Usage: python3 fixture.py <scripts-dir> <topic-dir> ok|down|update
import ast, json, os, subprocess, sys
S, T, MODE = sys.argv[1], sys.argv[2], sys.argv[3]
W = os.path.join(T, "work")
os.makedirs(W, exist_ok=True)
os.makedirs(os.path.join(T, "figures"), exist_ok=True)
FAC = [("Độ chính xác vượt bộ giải mã cổ điển", "strength", "neural decoder accuracy beats minimum weight perfect matching"),
       ("Độ trễ thời gian thực trên phần cứng", "strength", "real time latency FPGA neural decoder hardware"),
       ("Thích nghi nhiễu phần cứng thật", "strength", "adapt drifting hardware noise calibration decoder"),
       ("Chi phí huấn luyện tăng theo khoảng cách mã", "weakness", "training cost grows code distance neural decoder"),
       ("Khả năng tổng quát sang mã khác", "weakness", "generalize other codes color code qLDPC neural decoder"),
       ("Kiểm chứng trên chip lớn", "weakness", "large chip validation logical error suppression")]
F = [f[0] for f in FAC]
# id, title, date, facets (indexes), read, relevance, closest, references (other ids, or H1-H3 foundations, or x.. private)
P = [
 ("p01", "FPGA neural decoder for surface-code memory in real time", "2026-02", [1, 0], True, 0.95, True, ["p10", "H1", "H2", "xa1", "xa2", "xa3"]),
 ("p02", "ASIC-friendly quantized convolutional decoder", "2026-03", [1], True, 0.8, False, ["p01", "p10", "H1", "H2", "xa1", "xa2"]),
 ("p03", "Sub-microsecond streaming decoder with sliding windows", "2026-04", [1, 3], False, 0.7, False, ["p01", "H1", "H3", "xa2", "xa3"]),
 ("p04", "Latency budget of learned decoders in control stacks", "2026-05", [1], False, 0.55, False, ["p02", "H1", "xa1", "xa3"]),
 ("p05", "Transformer decoder trained on hardware syndromes", "2026-01", [0, 2], True, 0.92, True, ["p10", "H1", "H2", "H3", "xb1", "xb2"]),
 ("p06", "Graph neural decoder for circuit-level noise", "2026-03", [0, 4], True, 0.85, False, ["p05", "p10", "H1", "H2", "xb1", "xb2", "xb3"]),
 ("p07", "Calibration-conditioned decoders under drifting noise", "2026-06", [2], False, 0.75, False, ["p05", "H2", "H3", "xb2", "xb3"]),
 ("p08", "Scaling study: training cost of neural decoders versus distance", "2026-07", [3], False, 0.7, False, ["p06", "p10", "H1", "H3", "xb1", "xb3"]),
 ("p09", "Neural decoders for color codes and qLDPC codes", "2026-08", [4], False, 0.6, False, ["p06", "H1", "H2", "xb1", "xb2"]),
 ("p10", "A neural decoder that set the accuracy bar", "2025-11", [0], True, 0.5, False, ["H1", "H2", "H3"]),
 ("p11", "Benchmarking decoders on a 100-qubit chip", "2026-09", [5], False, 0.3, False, []),
 ("p12", "A survey of machine learning in quantum control", "2026-02", [], True, 0.2, False, []),
]
HUBS = {"H1": ("Surface codes: towards practical large-scale quantum computation", 2012), "H2": ("Minimum-weight perfect matching decoding at scale", 2022),
        "H3": ("A fast stabilizer circuit simulator", 2021)}
doi = lambda i: "10.5555/qec." + i
WIDS = dict({p[0]: "W90000" + p[0][1:] for p in P}, H1="W8000001", H2="W8000002", H3="W8000003")
wid = lambda i: WIDS.get(i, "W70000" + i[1:])
def load(name, names):  # only the named top-level functions and assignments of a script
    tree = ast.parse(open(os.path.join(S, name), encoding="utf-8").read())
    keep = [n for n in tree.body if isinstance(n, (ast.Import, ast.ImportFrom)) or (isinstance(n, ast.FunctionDef) and n.name in names)
            or (isinstance(n, ast.Assign) and any(isinstance(t, ast.Name) and t.id in names for t in n.targets))]
    ns = {}; exec(compile(ast.Module(body=keep, type_ignores=[]), name, "exec"), ns); return ns
ns = load("search.py", {"TODAY", "GRAPH", "G_MAX", "G_DEADLINE", "OA_SELECT", "keys_of", "oa_keys", "s2_keys", "g_rows", "g_load", "g_save", "communities",
                        "graph_build", "graph_update", "oa_url", "UA"})
CALLS = []
def fake(url, body=None, headers=None, source="openalex"):
    CALLS.append(source)
    ns["GRAPH"]["calls"] += 1
    if MODE == "down":
        ns["GRAPH"]["errors"][source] = "HTTP 429"; return None
    if "semanticscholar" in url:  # p11 only: references with external ids; p12 unknown
        ids = json.loads(body)["ids"]
        return [({"paperId": "s2p11", "externalIds": {"DOI": doi("p11")}, "citationCount": 3,
                  "references": [{"paperId": "s2p05", "externalIds": {"DOI": doi("p05")}, "title": P[4][1], "year": 2026},
                                 {"paperId": "s2h1", "externalIds": {"DOI": "10.5555/qec.h1"}, "title": HUBS["H1"][0], "year": 2012}]}
                 if i == "DOI:" + doi("p11") else None) for i in ids]
    if "filter=doi:" in url:
        want = url.split("filter=doi:", 1)[1].split("&", 1)[0].split("|")
        out = []
        for p in P:
            if doi(p[0]) in want and p[0] != "p12":
                out.append({"id": "https://openalex.org/" + wid(p[0]), "doi": "https://doi.org/" + doi(p[0]), "title": p[1], "publication_date": p[2] + "-15",
                            "cited_by_count": 5, "ids": {"doi": "https://doi.org/" + doi(p[0])},
                            "referenced_works": ["https://openalex.org/" + wid(r) for r in p[7]]})
        return {"results": out}
    if "filter=openalex:" in url:
        want = url.split("filter=openalex:", 1)[1].split("&", 1)[0].split("|")
        return {"results": [{"id": "https://openalex.org/" + wid(h), "doi": "https://doi.org/10.5555/qec." + h.lower(), "title": t, "publication_year": y,
                             "cited_by_count": 900, "authorships": [{"author": {"display_name": "A. Author"}}]} for h, (t, y) in HUBS.items() if wid(h) in want]}
    if "filter=cites:" in url:
        return {"results": [{"id": "https://openalex.org/W6000001", "doi": "https://doi.org/10.5555/qec.n1", "title": "Decoding a 200-qubit chip with a recurrent neural decoder",
                             "publication_date": "2026-11-20", "ids": {}, "referenced_works": ["https://openalex.org/" + wid("p05"), "https://openalex.org/" + wid("p01"), "https://openalex.org/W1"]},
                            {"id": "https://openalex.org/W6000002", "doi": "https://doi.org/10.5555/qec.n2", "title": "An unrelated paper that cites none of the core",
                             "publication_date": "2026-11-21", "ids": {}, "referenced_works": ["https://openalex.org/W1"]}]}
    return None
ns["g_call"] = fake
rows = [{"id": p[0], "title": p[1], "url": "https://doi.org/" + doi(p[0]), "date": p[2], "facets": [F[k] for k in p[3]]} for p in P]
open(os.path.join(W, "graph_in.jsonl"), "w", encoding="utf-8").write("\n".join(json.dumps(r, ensure_ascii=False) for r in rows) + "\n")
ns["graph_build"](T, os.path.join(W, "graph_in.jsonl"))
if MODE == "update":
    ns["graph_update"](T)
print("FAKE_CALLS " + json.dumps(CALLS))
g = json.load(open(os.path.join(W, "graph.json"), encoding="utf-8"))
ev = [{"id": p[0], "title": p[1], "url": "https://doi.org/" + doi(p[0]), "date": p[2], "authors": ["Nguyen An", "Tran Binh"], "source_type": "paper",
       "read_depth": "full" if p[4] else "abstract", "read_selected": p[4], "relevance": p[5], "closest": p[6], "facets": [F[k] for k in p[3]],
       "cluster": (g.get("clusters") or {}).get(p[0]), "hub": p[0] in (g.get("hub_nodes") or []), "in_window": p[2] >= "2026"} for p in P]
open(os.path.join(W, "evidence.jsonl"), "w", encoding="utf-8").write("\n".join(json.dumps(e, ensure_ascii=False) for e in ev) + "\n")
json.dump([{"name": f, "side": s, "query": q} for f, s, q in FAC], open(os.path.join(W, "facets.json"), "w", encoding="utf-8"), ensure_ascii=False)
open(os.path.join(W, "brief.md"), "w", encoding="utf-8").write("# Brief\n\nQuestion: Điểm mạnh và điểm yếu của bộ giải mã mạng nơ-ron cho sửa lỗi lượng tử?\n\nWindow start: 2026-01-01\n")
open(os.path.join(W, "mode.txt"), "w").write("survey")
open(os.path.join(W, "anchors.txt"), "w").write("minimum weight perfect matching\n")
L = lambda k: "[" + P[k][1] + "](https://doi.org/" + doi(P[k][0]) + ")"
rows_md = "\n".join("| " + L(k) + " | " + P[k][2][5:7] + "/" + P[k][2][:4] + " | " + ["giải mã trên FPGA", "lượng tử hoá", "giải mã dòng", "ngân sách độ trễ", "transformer", "mạng đồ thị",
                    "hiệu chỉnh theo nhiễu", "chi phí huấn luyện", "mã màu và qLDPC", "mốc độ chính xác", "chip 100 qubit", "tổng quan"][k] + " | " + str(70 + k) + "% độ chính xác | chưa thử chip lớn |" for k in range(12))
refs = "\n".join(str(n + 1) + ". Nguyen et al. (" + P[k][2][5:7] + "/" + P[k][2][:4] + "). " + L(k) for n, k in enumerate([k for k in range(12) if P[k][2] >= "2026"]))
md = """# Bộ giải mã mạng nơ-ron cho sửa lỗi lượng tử: mạnh ở đâu, yếu ở đâu

Bộ giải mã mạng nơ-ron chính xác hơn bộ giải mã cổ điển trên nhiễu thật và đã chạy kịp thời gian thực trên FPGA, nhưng chi phí huấn luyện tăng nhanh theo khoảng cách mã.

{{STAT: 6 | bài đọc toàn văn | trong khoảng 2026}}
{{STAT: 11 | tài liệu tham khảo | đều được trích}}
{{STAT: 74% | độ chính xác | """ + L(4) + """}}

> **Nên làm:** dùng bộ giải mã học máy khi nhiễu phần cứng lệch khỏi mô hình lý thuyết.

## Trả lời nhanh

| Khía cạnh | Điểm mạnh | Điểm yếu |
|---|---|---|
| Độ chính xác | vượt bộ giải mã cổ điển (""" + L(4) + """) | — |
| Chi phí | — | huấn luyện đắt dần (""" + L(7) + """) |

## Bức tranh nghiên cứu

| Công trình | Năm | Cơ chế chính | Phát hiện / số liệu | Còn thiếu gì |
|---|---|---|---|---|
""" + rows_md + """

Các công trình nền tảng như [Surface codes](https://doi.org/10.5555/qec.h1) vẫn là điểm xuất phát.

## Phân tích theo khía cạnh

### Độ chính xác vượt bộ giải mã cổ điển
""" + L(4) + """ và """ + L(5) + """ cho thấy độ chính xác cao hơn trên nhiễu thật. **Đánh giá:** mạnh

### Độ trễ thời gian thực trên phần cứng
""" + L(0) + """ chạy kịp chu kỳ đo. **Đánh giá:** mạnh

### Thích nghi nhiễu phần cứng thật
""" + L(6) + """ hiệu chỉnh theo nhiễu trôi. **Đánh giá:** còn tranh cãi

### Chi phí huấn luyện tăng theo khoảng cách mã
""" + L(7) + """ đo chi phí theo khoảng cách. **Đánh giá:** yếu

### Khả năng tổng quát sang mã khác
""" + L(8) + """ thử mã màu. **Đánh giá:** còn tranh cãi

### Kiểm chứng trên chip lớn
""" + L(10) + """ mới thử trên 100 qubit. **Đánh giá:** chưa đủ bằng chứng

## Mức độ chắc chắn

| Đã kiểm chứng | Giả thuyết |
|---|---|
| độ trễ | quy mô lớn |

Ngoài ra """ + L(11) + """, """ + L(1) + """, """ + L(2) + """ và """ + L(3) + """ bổ sung bối cảnh.

## Tài liệu tham khảo

""" + refs + """

**Nền tảng (ngoài khoảng năm, không tính vào nguồn khảo sát):**

- Author et al. (2012). [Surface codes](https://doi.org/10.5555/qec.h1) — làm nền
- Author et al. (11/2025). """ + L(9) + """ — làm nền
"""
open(os.path.join(T, "REPORT.md"), "w", encoding="utf-8").write(md)
b = subprocess.run([sys.executable, os.path.join(S, "build_html.py"), T], capture_output=True, text=True)
c = subprocess.run([sys.executable, os.path.join(S, "check_report.py"), T], capture_output=True, text=True)
print(b.stdout.strip().splitlines()[0] if b.stdout.strip() else b.stderr[-800:])
print(c.stdout.strip() or c.stderr[-800:])
`;

function topic(mode) {
  const root = mkdtempSync(join(tmpdir(), "surveyor-graph-"));
  const scripts = join(root, "scripts"), t = join(root, "qec-neural-decoders");
  mkdirSync(scripts, { recursive: true });
  for (const [n, f] of [["search", "search.py"], ["build", "build_html.py"], ["check", "check_report.py"]]) writeFileSync(join(scripts, f), script(n));
  writeFileSync(join(root, "fixture.py"), FIXTURE);
  const run = python(["fixture.py", scripts, t, mode], root);
  assert.equal(run.status, 0, run.stderr);
  const read = (p) => readFileSync(join(t, p), "utf8");
  const check = () => { const c = python([join(scripts, "check_report.py"), t], root); return { status: c.status, out: c.stdout + c.stderr }; };
  const rebuild = () => python([join(scripts, "build_html.py"), t], root);
  return { root, t, out: run.stdout, read, check, rebuild, graph: () => JSON.parse(read("work/graph.json")), done: () => rmSync(root, { recursive: true, force: true }) };
}

test("citation edges come only from the referenced works the sources return; foundations, hubs and branches follow", opts, () => {
  const x = topic("ok");
  try {
    const g = x.graph();
    const edges = new Set(g.edges.map((e) => `${e.source}>${e.target}:${e.via}`));
    assert.equal(g.status, "ok");
    assert.ok(edges.has("p02>p01:openalex") && edges.has("p06>p05:openalex") && edges.has("p05>p10:openalex"), [...edges].join(" "));
    assert.ok(edges.has("p11>p05:semanticscholar"), "the paper OpenAlex had no references for is filled from Semantic Scholar");
    assert.equal(g.edges.length, 13, "exactly the internal references of the fixture, nothing inferred");
    assert.ok(!g.edges.some((e) => e.source === "p12" || e.target === "p12"), "a paper no source knows gets no edge");
    const branch = (ids) => new Set(ids.map((i) => g.clusters[i])).size === 1 && g.clusters[ids[0]] !== undefined;
    assert.ok(branch(["p01", "p02", "p03", "p04"]) && branch(["p05", "p06", "p07", "p08", "p09"]), JSON.stringify(g.clusters));
    assert.notEqual(g.clusters.p01, g.clusters.p05, "two branches, not one blob");
    assert.ok(g.hub_nodes.includes("p10"), "the paper most others cite is a hub");
    assert.deepEqual(g.hubs.map((h) => h.title.slice(0, 14)).sort(), ["A fast stabili", "Minimum-weight", "Surface codes:"]);
    assert.ok(g.calls <= 8, `bounded requests: ${g.calls}`);
    assert.match(x.out, /GRAPH_HUB p10/);
    assert.match(x.out, /GRAPH_BRANCH 1: /);
    // a rerun asks nothing: resolved papers, foundations and today's misses are cached in graph.json
    const again = python(["fixture.py", join(x.root, "scripts"), x.t, "ok"], x.root);
    assert.match(again.stdout, /FAKE_CALLS \[\]/, again.stdout);
  } finally { x.done(); }
});

test("the report page draws the graph self-contained, with a source on every edge and a list that needs no script", opts, () => {
  const x = topic("ok");
  try {
    assert.match(x.out, /BUILD_OK .*evidence_graph=yes/);
    assert.match(x.out, /REPORT_CHECK OK/, x.out);
    const html = x.read("REPORT.html");
    assert.match(html, /id='evidence-graph'/);
    const at = html.indexOf("id='evidence-graph'");
    assert.ok(html.indexOf("<section id='s2'") < at && at < html.indexOf("<section id='s3'"), "inside Bức tranh nghiên cứu, before the next section");
    assert.doesNotMatch(html, /<script[^>]*\bsrc=|<img[^>]+src=['"]?https?:|<iframe/i);
    assert.match(html, /<svg class='eg-svg'/);
    const cite = (html.match(/<line class='e cite'/g) || []).length, facet = (html.match(/<line class='e facet'/g) || []).length;
    assert.ok(cite >= 10 && facet >= 10, `cite=${cite} facet=${facet}`);
    for (const m of html.matchAll(/<line class='e (\w+)'[^>]*><title>([^<]*)<\/title>/g)) assert.match(m[2], /nguồn: (OpenAlex|Semantic Scholar|Surveyor gắn)/, m[0]);
    assert.match(html, /<details class='eg-list'>/);
    assert.match(html, /<script type='application\/json'>/);
    assert.match(html, /Khía cạnh chưa có bài đọc trọng tâm nào đỡ: Chi phí huấn luyện/);
    assert.doesNotMatch(html, /eg-degraded/);
  } finally { x.done(); }
});

test("when the sources fail there are no citation edges, only paper–facet links and one sentence saying so", opts, () => {
  const x = topic("down");
  try {
    const g = x.graph();
    assert.equal(g.status, "none");
    assert.deepEqual(g.edges, []);
    assert.match(x.out, /GRAPH_NONE .*never invent citation edges/);
    const html = x.read("REPORT.html");
    assert.match(html, /class='eg-note eg-degraded'>Lần này không lấy được quan hệ trích dẫn/);
    assert.equal((html.match(/<line class='e (cite|found|new)'/g) || []).length, 0);
    assert.ok((html.match(/<line class='e facet'/g) || []).length >= 10);
    assert.match(x.out, /REPORT_CHECK OK/, x.out);
    // a graph section that hides the missing data fails the check
    writeFileSync(join(x.t, "REPORT.html"), html.replace("eg-degraded", "eg-quiet"));
    assert.match(x.check().out, /no citation edges were fetched but the evidence graph does not say so/);
  } finally { x.done(); }
});

test("an update adds only papers that cite the core papers, and the page says which ones", opts, () => {
  const x = topic("update");
  try {
    const line = x.out.split("\n").filter((l) => l.startsWith("GRAPH_NEW "));
    assert.equal(line.length, 1, "the citing paper is new; the one that cites no core paper is left out");
    const item = JSON.parse(line[0].slice(10));
    assert.equal(item.source, "citation-graph");
    assert.deepEqual(item.cites_core.sort(), ["FPGA neural decoder for surface-code memory in real time", "Transformer decoder trained on hardware syndromes"]);
    const g = x.graph();
    assert.equal(g.edges.filter((e) => e.added).length, 2);
    assert.equal(g.edges.filter((e) => !e.added).length, 13, "earlier edges untouched");
    assert.equal(g.updates.at(-1).new.length, 1);
    const html = x.read("REPORT.html");
    assert.match(html, /Cập nhật \d\d\/\d\d\/\d{4}: 1 bài mới trích các bài lõi/);
    assert.equal((html.match(/<line class='e new'/g) || []).length, 2);
  } finally { x.done(); }
});

test("the check fails a facet with no source, the closest paper left unread, and a page that loads from the network", opts, () => {
  const x = topic("ok");
  try {
    const md = x.read("REPORT.md"), ev = x.read("work/evidence.jsonl"), html = x.read("REPORT.html");
    // a facet no source supports must say so in its paragraph
    writeFileSync(join(x.t, "work/evidence.jsonl"), ev.replace(/"facets": \["Kiểm chứng trên chip lớn"\]/, '"facets": []'));
    assert.match(x.check().out, /REPORT_CHECK OK/, "its paragraph already says chưa đủ bằng chứng");
    writeFileSync(join(x.t, "REPORT.md"), md.replace("**Đánh giá:** chưa đủ bằng chứng", "**Đánh giá:** yếu"));
    assert.match(x.check().out, /facet "Kiểm chứng trên chip lớn" has no source in the ledger/);
    writeFileSync(join(x.t, "REPORT.md"), md); writeFileSync(join(x.t, "work/evidence.jsonl"), ev);
    // the closest paper unread while a barely relevant one was read
    const rows = ev.trim().split("\n").map((l) => JSON.parse(l));
    rows.find((r) => r.id === "p05").read_selected = false;
    writeFileSync(join(x.t, "work/evidence.jsonl"), rows.map((r) => JSON.stringify(r)).join("\n") + "\n");
    const c = x.check();
    assert.equal(c.status, 1);
    assert.match(c.out, /"Transformer decoder trained on hardware syndromes" \(closest or most relevant\) is not read while "A survey of machine learning in quantum control"/);
    writeFileSync(join(x.t, "work/decisions.md"), "- not read: Transformer decoder trained on hardware syndromes (only its abstract matters here)\n");
    assert.doesNotMatch(x.check().out, /is not read while/, "a recorded reason clears it");
    writeFileSync(join(x.t, "work/evidence.jsonl"), ev);
    // the page is self-contained
    writeFileSync(join(x.t, "REPORT.html"), html.replace("</body>", "<script src='https://cdn.jsdelivr.net/npm/d3@7.9.0/dist/d3.min.js'></script></body>"));
    assert.match(x.check().out, /REPORT.html loads a script file from the network/);
    writeFileSync(join(x.t, "REPORT.html"), html.replace(/id='evidence-graph'/, "id='graph'"));
    assert.match(x.check().out, /REPORT.html has no evidence graph/);
  } finally { x.done(); }
});

// fast.py's reading list after the graph, loaded alone (its main body needs the network and a model)
const LOADER = `
import ast, json, sys
src = open(sys.argv[1], encoding="utf-8").read(); names = set(json.loads(sys.argv[2]))
tree = ast.parse(src)
keep = [n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name in names]
ns = {"json": json}
exec(compile(ast.Module(body=keep, type_ignores=[]), sys.argv[1], "exec"), ns)
sys.path.insert(0, ".")
exec(open(sys.argv[3], encoding="utf-8").read(), ns)
`;
function planReads(body) {
  const tmp = mkdtempSync(join(tmpdir(), "surveyor-plan-"));
  try {
    writeFileSync(join(tmp, "fast.py"), script("fast"));
    writeFileSync(join(tmp, "svlib.py"), script("svlib"));
    writeFileSync(join(tmp, "loader.py"), LOADER);
    writeFileSync(join(tmp, "case.py"), body);
    const run = python(["loader.py", "fast.py", JSON.stringify(["plan_reads"]), "case.py"], tmp);
    assert.equal(run.status, 0, run.stderr);
    return JSON.parse(run.stdout.trim().split("\n").pop());
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

test("fast.py reads one paper per branch and facet, keeps hubs as background unless key works, and reads the top of a list first", opts, () => {
  const r = planReads(`
keep = ["a", "b", "c", "d", "e", "h", "k", "z"]
order = {i: n for n, i in enumerate(keep)}
rel = {"a": 1.0, "b": 0.9, "c": 0.6, "d": 0.5, "e": 0.5, "h": 0.7, "k": 0.5, "z": 0.2}
fac = {"e": ["Chi phí huấn luyện"], "a": ["Độ trễ"]}
out = plan_reads(["a", "h", "z"], keep, order, rel, {"a": 0, "b": 0, "c": 1, "d": 1}, {"h", "k"}, lambda i: fac.get(i, []), ["Độ trễ", "Chi phí huấn luyện"],
                 lambda i: i in ("a", "k"), lambda i: True, lambda i: True, lambda i: i, 3)
ks = [str(n) for n in range(20)]
big = plan_reads(ks[:18], ks, {i: n for n, i in enumerate(ks)}, {}, {}, set(), lambda i: [], [], lambda i: i == "17", lambda i: True, lambda i: True, lambda i: i, 14)
print(json.dumps({"read": out[0], "moves": out[1], "big": big[0]}))`);
  assert.deepEqual(r.read, ["a", "k", "c", "e"], JSON.stringify(r));
  for (const m of ["background h", "branch 2 had no read", "facet 'Chi phí huấn luyện'", "read k instead of z"]) assert.ok(r.moves.some((x) => x.includes(m)), `${m}: ${r.moves.join("; ")}`);
  assert.ok(!r.moves.some((x) => x.includes("read b")), "a top-of-list paper replaces only a bottom-of-list read");
  assert.equal(r.big.length, 14, "back to the planned reading count");
  assert.ok(r.big.includes("17"), "a key work is never dropped");
});

test("QA 3.13.0 K1: a 2025 paper the others cite stays read, and the only read of a branch is never swapped for an older foundation", opts, () => {
  // The real case: the window starts 2024-12-08; s283693345 (12/2025, relevance 0.8) is a hub; s279464680 (06/2025, relevance 0.2)
  // is the only in-window paper of branch 3; Willow (s271956884) is a key work and a hub whose date came back as the bare year 2024.
  const r = planReads(`
from svlib import in_window, date_of
SINCE = "2024-12-08"
P = {"s283693345": ("2025-12", 0.8, 4), "s279464680": ("2025-06", 0.2, 2), "s271956884": ("2024", 1.0, 4), "s252367378": ("2022-09", 0.4, 2),
     "s268230941": ("2024-03", 0.1, 2), "s287475474": ("2026-04", 0.6, 0), "s282922468": ("2026-02", 0.5, 0)}
keep = list(P); order = {i: n for n, i in enumerate(keep)}; rel = {i: P[i][1] for i in P}; cluster = {i: P[i][2] for i in P}
fac = {"s283693345": ["Các họ kiến trúc"], "s279464680": ["Các họ kiến trúc"], "s271956884": ["Độ chính xác"], "s287475474": ["Độ trễ"], "s282922468": ["Độ trễ"]}
out = plan_reads(["s283693345", "s287475474", "s282922468"], keep, order, rel, cluster, {"s283693345", "s271956884", "s252367378"}, lambda i: fac.get(i, []),
                 ["Các họ kiến trúc", "Độ trễ"], lambda i: i == "s271956884", lambda i: in_window(P[i][0], SINCE) is not False, lambda i: True, lambda i: i, 3)
print(json.dumps({"read": out[0], "moves": out[1], "win": [in_window("2025", SINCE), in_window("2024", SINCE), in_window("2024", "2024-01-01"), in_window("", SINCE),
                  in_window("", SINCE, "https://arxiv.org/abs/2105.13082"), date_of("", "https://arxiv.org/abs/2606.30805"), in_window("2024-08", SINCE)]}))`);
  assert.deepEqual(r.win, [true, false, true, null, false, "2026-06", false]);
  assert.ok(r.read.includes("s283693345"), "a hub inside the window with relevance 0.8 keeps its read: " + r.moves.join("; "));
  assert.ok(r.read.includes("s279464680"), "branch 3 gets its in-window paper: " + r.moves.join("; "));
  assert.ok(!r.read.includes("s271956884"), "the 2024 foundation does not take the slot");
  assert.ok(!r.moves.some((m) => m.includes("instead of s279464680")), r.moves.join("; "));
  assert.ok(!r.read.includes("s252367378") && !r.read.includes("s268230941"), "branch 3's read is the in-window paper, not an older one");
});

test("every report theme stays readable in dark mode (QA run 3: sidehead kept a light page under light text)", opts, () => {
  const x = topic("ok");
  try {
    const lum = (hex) => { const c = hex.replace("#", "").match(/../g).map((h) => parseInt(h, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
    const contrast = (a, b) => { const [h, l] = [lum(a), lum(b)].sort((p, q) => q - p); return (h + 0.05) / (l + 0.05); };
    for (const theme of ["slate", "editorial", "lab", "dark", "sidehead", "magazine"]) {
      const r = spawnSync("python3", [join(x.root, "scripts", "build_html.py"), x.t], { encoding: "utf8", env: { ...process.env, REPORT_THEME: theme } });
      assert.equal(r.status, 0, r.stderr);
      const css = x.read("REPORT.html").match(/<style>([\s\S]*?)<\/style>/)[1];
      const vars = {};  // dark mode: every :root block in source order, the dark-media ones included
      for (const m of css.matchAll(/@media \(prefers-color-scheme:dark\)\{:root\{([^}]*)\}|:root\{([^}]*)\}/g)) {
        for (const d of (m[1] ?? m[2]).split(";")) { const [k, v] = d.split(":"); if (k && /^#[0-9a-f]{6}$/i.test((v || "").trim())) vars[k.trim()] = v.trim(); }
      }
      assert.ok(contrast(vars["--ink"], vars["--paper"]) >= 7, `${theme}: ink ${vars["--ink"]} on paper ${vars["--paper"]}`);
      assert.ok(contrast(vars["--ink"], vars["--band"]) >= 4.5, `${theme}: ink on band ${vars["--band"]}`);
      assert.ok(contrast(vars["--acc-t"], vars["--paper"]) >= 4.5, `${theme}: links ${vars["--acc-t"]} on paper ${vars["--paper"]} (QA run 4: lab 3.17, magazine 2.45)`);
    }
  } finally { x.done(); }
});

test("graph nodes carry their reference numbers, and only papers chosen to be read are marked as focus reads", opts, () => {
  const x = topic("ok");
  try {
    const html = x.read("REPORT.html"), md = x.read("REPORT.md");
    const num = Object.fromEntries([...md.split("## Tài liệu tham khảo")[1].matchAll(/^(\d+)\.\s.*?\]\((https?:\/\/[^)\s]+)\)/gm)].map((m) => [m[2], m[1]]));
    const data = JSON.parse(html.match(/<script type='application\/json'>([\s\S]*?)<\/script>/)[1].replace(/<\\\//g, "</"));
    const core = Object.values(data.nodes).filter((n) => /^\[(\d+|g\d+)\]$/.test(n.k));
    assert.ok(core.length > 5);
    for (const n of core) assert.equal(n.k, num[n.u] ? `[${num[n.u]}]` : n.k.startsWith("[g") ? n.k : "?", `${n.t}: ${n.k}`);
    assert.ok(core.some((n) => num[n.u]), "cited papers show the number of their reference");
    assert.match(html, /Số trong vòng tròn là số của bài trong Tài liệu tham khảo/);
  } finally { x.done(); }
});
