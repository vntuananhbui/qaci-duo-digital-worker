import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// fast.py end to end, offline: the model (svlib.claude), Semantic Scholar / Asta, OpenAlex and fetch.py are simulated by the
// harness below; search.py graph, build_html.py and check_report.py run for real. It checks what 3.13 adds to the fast path:
// the evidence graph steers the reading list, a facet without sources is said to lack evidence, references keep the window,
// the page carries the graph, and with OpenAlex down the graph says so and the report still passes the check.
const dir = "workers/literature-surveyor";
const opts = { timeout: 120_000 };
const NAMES = { rs: "rs.py", search: "search.py", fetch: "fetch.py", fig: "fig.py", build: "build_html.py", check: "check_report.py", fast: "fast.py", audit: "audit.py", edit: "edit.py", svlib: "svlib.py", quick: "quick.py" };

function install(scripts) {
  mkdirSync(scripts, { recursive: true });
  for (const skill of readdirSync(join(dir, "skills"))) {
    let text;
    try { text = readFileSync(join(dir, "skills", skill, "SKILL.md"), "utf8"); } catch { continue; }
    for (const m of text.matchAll(/`{3}python\n(# surveyor-script (\w+) v\d+[\s\S]*?)\n`{3}/g)) if (NAMES[m[2]]) writeFileSync(join(scripts, NAMES[m[2]]), `${m[1]}\n`);
    for (const m of text.matchAll(/`{3}\w+ path=([\w./-]+)\n([\s\S]*?)\n`{3}/g)) { mkdirSync(join(scripts, m[1], ".."), { recursive: true }); writeFileSync(join(scripts, m[1]), `${m[2]}\n`); }
  }
}

const HARNESS = String.raw`# Offline end-to-end run of fast.py: model calls (svlib.claude), Semantic Scholar / Asta / OpenAlex and fetch.py are simulated;
# fig.py, build_html.py, check_report.py and search.py graph run for real (search.py in-process, its network patched).
# Usage: python3 run.py <scripts-dir> <topic-dir> ok|down [broad]
# HARNESS_SCALE=0.01 simulates latency (model 12-25 s, WebSearch 45 s, API 0.7 s) on a clock running 100x faster: fast.py, its
# time budget and its waits see simulated seconds; SIM_SECONDS in the output is the simulated wall time.
import contextlib, io, json, os, re, runpy, subprocess, sys, time, types, urllib.request, urllib.error, enum, concurrent.futures as cf
SCALE = float(os.environ.get("HARNESS_SCALE") or 0)
_sleep, _time, _wait, T00 = time.sleep, time.time, cf.wait, time.time()
if SCALE:  # a simulated clock: every second fast.py sleeps, waits or reads off the clock is SCALE real seconds
    time.time = lambda: T00 + (_time() - T00) / SCALE
    time.sleep = lambda x: _sleep(max(0, x) * SCALE)
    cf.wait = lambda fs, timeout=None, return_when=cf.ALL_COMPLETED: _wait(fs, None if timeout is None else timeout * SCALE, return_when)
else:
    time.sleep = lambda s: None  # rate-limit pauses and backoffs cost nothing here
def lag(seconds): time.sleep(seconds) if SCALE else None
BROAD = len(sys.argv) > 4 and sys.argv[4] == "broad"
S, T, MODE = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]), sys.argv[3]
sys.path.insert(0, S)
CALLS = {"openalex": 0, "s2": 0, "asta": 0, "claude": 0}
# 12 papers: id, title, year-month, sub-question, references (ids, H1-H3 foundations, x.. outside)
P = [("p01", "FPGA neural decoder for surface-code memory in real time", "2026-02", "q2", ["p10", "H1", "H2", "xa1", "xa2", "xa3"]),
     ("p02", "ASIC-friendly quantized convolutional decoder", "2026-03", "q2", ["p01", "p10", "H1", "H2", "xa1", "xa2"]),
     ("p03", "Sub-microsecond streaming decoder with sliding windows", "2026-04", "q2", ["p01", "H1", "H3", "xa2", "xa3"]),
     ("p04", "Latency budget of learned decoders in control stacks", "2026-05", "q2", ["p02", "H1", "xa1", "xa3"]),
     ("p05", "Transformer decoder trained on hardware syndromes", "2026-01", "q1", ["p10", "H1", "H2", "H3", "xb1", "xb2"]),
     ("p06", "Graph neural decoder for circuit-level noise", "2026-03", "q1", ["p05", "p10", "H1", "H2", "xb1", "xb2", "xb3"]),
     ("p07", "Calibration-conditioned decoders under drifting noise", "2026-06", "q1", ["p05", "H2", "H3", "xb2", "xb3"]),
     ("p08", "Scaling study of neural decoders versus distance", "2026-07", "q1", ["p06", "p10", "H1", "H3", "xb1", "xb3"]),
     ("p09", "Neural decoders for color codes and qLDPC codes", "2026-08", "q3", ["p06", "H1", "H2", "xb1", "xb2"]),
     ("p10", "A neural decoder that set the accuracy bar", "2025-11", "q1", ["H1", "H2", "H3"]),
     ("p11", "Benchmarking decoders on a 100-qubit chip", "2026-09", "q3", []),
     ("p12", "A survey of machine learning in quantum control", "2026-02", "q1", [])]
BROAD = len(sys.argv) > 4 and sys.argv[4] == "broad"
if BROAD:  # QA run 4: FiLM, kept at abstract level, already compares a neural decoder with MWPM under drifting noise
    P.append(("p13", "FiLM-conditioned neural decoder robust to drifting hardware noise", "2026-01", "q1", ["H1"]))
HUBS = {"H1": ("Surface codes: towards practical large-scale quantum computation", 2012), "H2": ("Minimum-weight perfect matching decoding at scale", 2022),
        "H3": ("A fast stabilizer circuit simulator", 2021)}
BY = {p[0]: p for p in P}
doi = lambda i: "10.5555/qec." + i
wid = lambda i: {"H1": "W8000001", "H2": "W8000002", "H3": "W8000003"}.get(i) or ("W90000" + i[1:] if i in BY else "W70000" + i[1:])
cid = lambda i: str(1000 + int(i[1:]))
def paper(i):
    _, t, d, q, _ = BY[i]
    if i == "p13": abstract = (f"{t}. The decoder stays robust to temporal variations in hardware noise and calibration drift, and gives an 11.1x reduction in logical "
                               "error rate relative to minimum-weight perfect matching given the same calibration information.")
    else: abstract = f"{t}. We study neural decoders for surface codes and report accuracy and latency results."
    return {"corpusId": cid(i), "paperId": "s2" + i, "title": t, "year": int(d[:4]), "publicationDate": d + "-10", "externalIds": {"DOI": doi(i), "CorpusId": cid(i)},
            "abstract": abstract, "citationCount": 40 - int(i[1:]),
            "authors": [{"name": "Lan Nguyen"}, {"name": "Minh Tran"}]}
class R:
    def __init__(self, data): self.data = data.encode() if isinstance(data, str) else data
    def read(self): return self.data
    def __enter__(self): return self
    def __exit__(self, *a): return False
def urlopen(req, timeout=None, context=None, data=None):
    url = req.full_url if hasattr(req, "full_url") else str(req); lag(0.7)
    if "api.openalex.org" in url:
        CALLS["openalex"] += 1
        if MODE == "down": raise urllib.error.HTTPError(url, 429, "Too Many Requests", {}, None)
        if "/works/doi:10.1145/3505637" in url:
            return R(json.dumps({"title": "PyMatching: A Python Package for Decoding Quantum Codes with Minimum-Weight Perfect Matching", "publication_date": "2022-01-31",
                                 "authorships": [{"author": {"display_name": "Oscar Higgott"}}], "type": "article"}))
        if "/works/doi:" in url: return R(json.dumps({}))
        if "filter=doi:" in url:
            want = urllib.request.unquote(url.split("filter=doi:", 1)[1].split("&", 1)[0]).split("|")
            res = [{"id": "https://openalex.org/" + wid(p[0]), "doi": "https://doi.org/" + doi(p[0]), "title": p[1], "publication_date": p[2] + "-15", "cited_by_count": 9,
                    "ids": {"doi": "https://doi.org/" + doi(p[0])}, "referenced_works": ["https://openalex.org/" + wid(r) for r in p[4]], "authorships": []}
                   for p in P if doi(p[0]) in want and p[0] not in ("p11", "p12")]
            return R(json.dumps({"results": res}))
        if "filter=openalex:" in url:
            want = urllib.request.unquote(url.split("filter=openalex:", 1)[1].split("&", 1)[0]).split("|")
            res = [{"id": "https://openalex.org/" + wid(h), "doi": "https://doi.org/10.5555/qec." + h.lower(), "title": t, "publication_year": y, "cited_by_count": 900,
                    "authorships": [{"author": {"display_name": "A. Founder"}}]} for h, (t, y) in HUBS.items() if wid(h) in want]
            return R(json.dumps({"results": res}))
        return R(json.dumps({"results": []}))
    if "export.arxiv.org/api/query" in url and "search_query" in url:
        CALLS["arxiv_search"] = CALLS.get("arxiv_search", 0) + 1
        ent = ("2606.08758", "Soft information from neural-network logits and correlation-aware matching gaps", "Dentelski") if "Dentelski" in url else \
              ("2611.31607", "Duet: Neural Decoding of Logical Clifford Circuits with Transversal Gates", "Someone")
        return R(f"""<feed xmlns="http://www.w3.org/2005/Atom"><entry><id>http://arxiv.org/abs/{ent[0]}v1</id><published>2026-06-10T00:00:00Z</published>
<title>{ent[1]}</title><summary>We decode several logical observables with a neural decoder and compare calibration of soft outputs.</summary><author><name>A. {ent[2]}</name></author></entry></feed>""")
    if "export.arxiv.org/api/query" in url and "id_list" in url and BROAD:  # reference verify: arXiv's own record (QA run 5: AlphaQubit 1 has another title)
        CALLS["arxiv_id"] = CALLS.get("arxiv_id", 0) + 1
        aid = re.search(r"id_list=([0-9.]+)", url).group(1)
        rec = {"2310.05900": ("Learning high-accuracy error decoding for quantum processors", "2023-10-09", ["Johannes Bausch", "Andrew W. Senior"]),
               "2611.31607": ("Duet: Neural Decoding of Logical Clifford Circuits with Transversal Gates", "2026-11-20", ["A. Someone", "B. Other"])}.get(aid)
        if not rec: return R('<feed xmlns="http://www.w3.org/2005/Atom"></feed>')
        return R(f"""<feed xmlns="http://www.w3.org/2005/Atom"><entry><id>http://arxiv.org/abs/{aid}v1</id><published>{rec[1]}T00:00:00Z</published>
<title>{rec[0]}</title>""" + "".join(f"<author><name>{a}</name></author>" for a in rec[2]) + "</entry></feed>")
    if "api.github.com/repos/NVIDIA/cudaqx/pulls/12" in url:  # QA run 5: a PR the report calls open is closed
        CALLS["github"] = CALLS.get("github", 0) + 1
        return R(json.dumps({"state": "closed", "merged_at": None}))
    if "api.semanticscholar.org/graph/v1/paper/batch" in url:
        CALLS["s2"] += 1; raise urllib.error.HTTPError(url, 429, "Too Many Requests", {}, None)
    if "api.semanticscholar.org/graph/v1/paper/search/bulk" in url:
        CALLS["s2"] += 1
        return R(json.dumps({"data": [paper(p[0]) for p in P]}))
    if "semanticscholar.org/mcp" in url or "asta-tools" in url:
        CALLS["asta"] += 1
        body = json.loads(req.data); name = body["params"]["name"]; args = body["params"]["arguments"]
        if str(args.get("query") or "") == "Ising paper":  # QA run 4: a generic name looked up lands in statistical physics
            d = {"data": [{"paper": {"corpusId": "2098", "title": "Ising model and percolation: from hexagonal lattice to 3-12 lattice", "year": 2026, "authors": [{"name": "X. Y"}],
                                     "externalIds": {"ArXiv": "2606.00945", "CorpusId": "2098"}}, "snippet": {"text": "Ising model on lattices."}, "score": 0.9}]}
            return R("data: " + json.dumps({"result": {"content": [{"text": json.dumps(d)}]}}))
        if str(args.get("query") or "") == "Libra paper":  # a name that resolves to another field (QA 3.13.1: Libra R-CNN, object detection)
            d = {"data": [{"paper": {"corpusId": "2099", "title": "Libra R-CNN: Towards Balanced Learning for Object Detection", "year": 2019, "authors": [{"name": "J. Pang"}],
                                     "externalIds": {"ArXiv": "1904.02701", "CorpusId": "2099"}}, "snippet": {"text": "Balanced learning for object detection with IoU-balanced sampling."}, "score": 0.9}]}
            return R("data: " + json.dumps({"result": {"content": [{"text": json.dumps(d)}]}}))
        if str(args.get("query") or "").endswith(" paper"):  # the named-work linker looks a name up: a paper the pool does not have yet
            d = {"data": [{"paper": {"corpusId": "2013", "title": "AlphaQubit: learning to decode surface codes", "year": 2024, "authors": [{"name": "J. Bausch"}, {"name": "A. Senior"}],
                                     "externalIds": {"ArXiv": "2310.05900", "CorpusId": "2013"}}, "snippet": {"text": "AlphaQubit decodes surface codes."}, "score": 0.9}]}
            return R("data: " + json.dumps({"result": {"content": [{"text": json.dumps(d)}]}}))
        if name == "snippet_search":
            d = {"data": [{"paper": paper(p[0]), "snippet": {"text": f"{p[1]} reaches 97.5% accuracy on distance-5 surface codes in our experiments."}, "score": 0.6} for p in P]}
        else:
            d = {"data": [paper(p[0]) for p in P]}
        return R("data: " + json.dumps({"result": {"content": [{"text": json.dumps(d)}]}}))
    CALLS["s2"] += 1
    m = re.search(r"graph/v1/paper/DOI:10\.5555/qec\.(p\d\d)\?fields=abstract", url)
    if m: return R(json.dumps({"abstract": paper(m.group(1))["abstract"], "externalIds": paper(m.group(1))["externalIds"]}))
    raise urllib.error.URLError("offline harness: " + url[:80])
urllib.request.urlopen = urlopen
# subprocesses: fetch.py simulated, search.py graph in-process, the rest real
_run = subprocess.run
def run(cmd, *a, **k):
    if isinstance(cmd, list) and len(cmd) > 1 and cmd[1].endswith("fetch.py") and "fulltext_idea" in cmd[3]:
        CALLS["idea_fetch"] = CALLS.get("idea_fetch", 0) + 1
        for l in open(cmd[2], encoding="utf-8"):
            r = json.loads(l)
            open(os.path.join(cmd[3], r["id"] + ".txt"), "w").write(f"## 3.2 Training\n{r['title']}. " + (
                "Furthermore, we introduce two key techniques to stabilize and accelerate learning: a novel auxiliary loss that tasks the network with predicting an idealized, "
                "noise-free readout of the logical observable at every cycle. We use privileged simulator information to provide auxiliary labels at each experiment step."
                if r["id"] == "s1005" else "We train on simulated syndromes with a standard cross-entropy loss on the final logical observable.") + "\n")
        return subprocess.CompletedProcess(cmd, 0, "", "")
    if isinstance(cmd, list) and len(cmd) > 1 and cmd[1].endswith("fetch.py"):
        os.makedirs(cmd[3], exist_ok=True)
        for l in open(cmd[2], encoding="utf-8"):
            r = json.loads(l)
            if r["id"] == "s1007": continue  # no open full text for this one: it stays at abstract depth
            open(os.path.join(cmd[3], r["id"] + ".txt"), "w").write(f"## Abstract\n{r['title']}. Our decoder reaches 97.5% accuracy on distance-5 surface codes in our experiments.\n"
                                                                     "## Results\nTABLE [Table 2: accuracy on surface codes] Decoder | Accuracy ;; ours | 97.5\nLatency stays below one microsecond per round on the FPGA we used.\n")
        return subprocess.CompletedProcess(cmd, 0, "", "")
    if isinstance(cmd, list) and len(cmd) > 2 and cmd[1].endswith("search.py") and cmd[2] == "graph":
        out = io.StringIO(); argv = sys.argv
        sys.argv = cmd[1:]
        try:
            with contextlib.redirect_stdout(out): runpy.run_path(cmd[1], run_name="__main__")
        except SystemExit: pass
        finally: sys.argv = argv
        return subprocess.CompletedProcess(cmd, 0, out.getvalue(), "")
    if isinstance(cmd, list) and cmd and cmd[0] == "claude":  # the model: svlib.claude's own cache and cost accounting run for real
        model, tools = cmd[cmd.index("--model") + 1], cmd[cmd.index("--tools") + 1]
        out = claude(k.get("input") or "", model, [t for t in tools.split(",") if t])
        cost = price(model, k.get("input") or "", tools)
        COSTS[model] = round(COSTS.get(model, 0) + cost, 4)
        return subprocess.CompletedProcess(cmd, 0, json.dumps({"result": out, "total_cost_usd": cost}), "")
    return _run(cmd, *a, **k)
subprocess.run = run
COSTS = {}
import svlib
SUBQ = [{"id": "q1", "q": "Bộ giải mã nơ-ron chính xác hơn bộ giải mã cổ điển tới đâu?", "label": "Độ chính xác", "sources": ["paper"], "paper_queries": ["neural decoder accuracy"], "passages": [], "web_queries": [], "reads": 2},
        {"id": "q2", "q": "Có chạy kịp thời gian thực trên phần cứng không?", "label": "Độ trễ phần cứng", "sources": ["paper"], "paper_queries": ["neural decoder FPGA latency"], "passages": [], "web_queries": [], "reads": 1},
        {"id": "q3", "q": "Có tổng quát sang mã khác và chip lớn không?", "label": "Tổng quát và chip lớn", "sources": ["paper"], "paper_queries": ["neural decoder qLDPC"], "passages": [], "web_queries": [], "reads": 1},
        {"id": "q4", "q": "Những ai đang triển khai trong sản phẩm?", "label": "Triển khai trong sản phẩm", "sources": ["product"], "paper_queries": [], "passages": [], "web_queries": [], "reads": 0}]
if BROAD:  # the QA run's shape: every sub-question with two web queries and a paper query, four reads planned each
    for s_ in SUBQ: s_.update(web_queries=["neural decoder " + s_["label"], "surface code " + s_["label"]], sources=["paper", "repo"], paper_queries=s_["paper_queries"] or ["neural decoder"], reads=4)
SUBQ5 = [{"id": "q5", "q": "Chi phí phần cứng ASIC ra sao?", "label": "Chi phí phần cứng", "sources": ["paper"], "paper_queries": ["ASIC neural decoder"], "passages": ["An ASIC decoder needs"], "web_queries": ["neural decoder ASIC power"], "reads": 2},
         {"id": "q6", "q": "Kiểm chứng trên chip lớn đến đâu?", "label": "Chip lớn", "sources": ["paper", "benchmark"], "paper_queries": ["decoder 100-qubit chip"], "passages": [], "web_queries": ["decoder chip", "QEC chip"], "reads": 4}]
if BROAD: SUBQ5[0].update(web_queries=["neural decoder ASIC power", "ASIC decoder"], reads=4)
# simulated cost: tokens of a real call of that kind (QA runs of 3.13.0/3.13.1: cache writes, output, web searches) at list price
PRICES = {"haiku": (1.0, 5.0), "sonnet": (3.0, 15.0)}
KINDS = [("You plan a research report", 3000, 1700), ("Use WebSearch for:", 7000, 600), ("For each sub-question pick", 20000, 3000),
         ('"what": "what this source is', 1500, 300), ("Which sub-questions are still thin", 8000, 600), ("list up to 8 methods", 12000, 150),
         ('"known"', 14000, 5000), ('"gaps": [{{', 14000, 5000), ("Write part of a short Vietnamese", 10000, 3000), ("Open research problem:", 17000, 1500),
         ("DIFFERENT research directions", 8000, 5000), ("You judge research directions", 20000, 2000), ("You are a skeptical reviewer", 38000, 1500),
         ("Write 3 short search queries", 600, 100), ("Compare facet by facet", 15000, 800), ("For each work: are the claimed", 3000, 400),
         ("Write the remaining sections", 12000, 3000), ("Write a short Vietnamese research brief", 12000, 3000), ("List the names of specific", 5000, 150),
         ("Sentences that cite this source", 5000, 500), ("You are the reader", 6000, 600), ("Each Vietnamese sentence below says that no source", 8000, 1000)]
def price(model, prompt, tools):
    cw, out = next(((c, o) for key, c, o in KINDS if key in prompt), (4000, 800))  # small fix-up calls
    pi, po = PRICES.get(model, PRICES["sonnet"]); searches = {"Use WebSearch for:": 1, "Open research problem:": 2, "You are a skeptical reviewer": 3}
    return round(cw * pi * 1.25 / 1e6 + out * po / 1e6 + 0.01 * next((n for key, n in searches.items() if key in prompt and tools), 0), 5)
KILL_AT = os.environ.get("HARNESS_KILL_AT")  # a prompt prefix: the run dies there, like a Bash call killed at its timeout
def claude(prompt, model=None, tools=None, turns=1, timeout=300):
    if KILL_AT and prompt.startswith(KILL_AT): print("HARNESS_KILLED", flush=True); os._exit(143)
    aux = "auxiliary loss" in prompt
    if "Compare facet by facet" in prompt:
        for key_, flag in (("(src s1013, abstract)", "verdict_saw_abstract"), ("Duet: Neural Decoding", "verdict_saw_arxiv"), ("Soft information from neural-network logits", "verdict_saw_repo_paper")):
            if key_ in prompt: CALLS[flag] = CALLS.get(flag, 0) + 1
    for key, flag in (("Compare facet by facet", "verdict_saw_passage"), ("For each work: are the claimed", "verify_saw_passage"), ("Sentences that cite this source", "cite_saw_passage")):
        if key in prompt and aux: CALLS[flag] = CALLS.get(flag, 0) + 1
    CALLS["claude"] += 1; lag(45 if tools else 25 if model == "sonnet" else 12)
    if prompt.startswith("You plan a research report"):
        return json.dumps({"audience": "researcher", "reader_goal": "chọn hướng", "answer_shape": "strengths and weaknesses table", "ambiguous": None, "window_years": "1",
                           "subqs": SUBQ + (SUBQ5 if BROAD else []), "key_works": ["Transformer decoder trained on hardware syndromes"], "scope": "broad" if BROAD else "medium",
                           "n_directions": "3" if BROAD else "1", "needs_ideas": "true", "length_words": "1500" if BROAD else "900"})
    if "For each sub-question pick the sources" in prompt:
        ids = {}
        for l in prompt.split("Candidates (id, found-for, year, type, title, text):\n", 1)[1].splitlines():
            parts = l.split("\t")
            if len(parts) > 4:
                for p in P:
                    if parts[4].startswith(p[1][:40]): ids[p[0]] = parts[0]
        q = lambda qq: [ids[p[0]] for p in P if p[3] == qq and p[0] in ids]
        k1 = [ids[i] for i in ("p05", "p06", "p10", "p07", "p08", "p12")]  # best first; p10 is the hub, p12 the weak survey
        if BROAD and "p13" in ids: k1.append(ids["p13"])  # kept, never read in full
        out = {"q1": {"keep": k1, "read": [ids["p10"], ids["p12"]]}, "q2": {"keep": q("q2"), "read": [ids["p03"]]}, "q3": {"keep": q("q3"), "read": [ids["p09"]]}, "q4": {"keep": [], "read": []}}
        if BROAD:
            out.update(q5={"keep": [ids["p02"], ids["p04"]], "read": [ids["p02"], ids["p04"]]}, q6={"keep": [ids["p11"], ids["p07"]], "read": [ids["p11"], ids["p07"]]})
            for k_, extra in (("q1", ["p05", "p06", "p07", "p08"]), ("q2", ["p01", "p02", "p03", "p04"]), ("q3", ["p09", "p11"])): out[k_]["read"] = [ids[x] for x in extra]
        return json.dumps(out)
    if "Which sub-questions are still thin" in prompt:
        return json.dumps([{"subq": "q2", "missing": "FPGA numbers", "kind": "paper", "queries": ["FPGA neural decoder latency", "ASIC decoder"]},
                           {"subq": "q3", "missing": "qLDPC", "kind": "paper", "queries": ["neural decoder qLDPC", "color code decoder"]}]) if BROAD else "[]"
    if "list up to 8 methods/systems they name as current state of the art" in prompt: return '["AlphaQubit", "Tesseract", "Libra"]' if BROAD else "[]"
    if '"what": "what this source is and does in 2 sentences"' in prompt:
        t = re.search(r"Source: (.+)", prompt).group(1)
        return json.dumps({"what": f"{t} is a neural decoder study for surface codes with accuracy and latency results.", "setting": "surface code distance 5",
                           "claims": [{"claim": "reaches 97.5% accuracy", "quote": "Our decoder reaches 97.5% accuracy on distance-5 surface codes in our experiments."}],
                           "key_numbers": [{"value": "97.5%", "metric": "accuracy", "setting": "distance 5", "locator": "Table 2"}, {"value": "97.5%", "metric": "accuracy", "setting": "d5", "locator": "Table 9"}],
                           "limitations": "small codes", "resources": "", "maturity": "", "gap_left": "large chips"})
    if prompt.startswith("Question:") and '"known"' in prompt:
        c = re.findall(r"\[(s\d+#\d)\]", prompt)[:3]
        return json.dumps({"answer": "Bộ giải mã nơ-ron chính xác hơn nhưng khó chạy thời gian thực.", "known": [{"point": "Chính xác cao trên mã bề mặt nhỏ.", "cids": c[:1]}],
                           "methods": [{"name": "Transformer", "idea": "học từ hội chứng phần cứng", "examples": "", "best": "97.5%", "cids": c[:2]}], "actors": "", "actor_cids": [], "unused": []})
    if prompt.startswith("Question:") and '"gaps"' in prompt:
        return json.dumps({"gaps": [{"gap": g, "status": "open", "covered_by": []} for g in (["Chưa thấy kiểm chứng trên chip lớn.", "Chưa rõ độ trễ trên ASIC.", "Chưa rõ chi phí huấn luyện."] if BROAD else ["Chưa thấy kiểm chứng trên chip lớn."])]})
    if prompt.startswith("Write part of a short Vietnamese research brief"):
        assert "Citation structure of the kept papers" in prompt or "No citation data" in prompt, "graph summary missing from the field writer"
        links = re.findall(r'"title": "([^"]+)", "url": "([^"]+)"', prompt)
        l0 = f"[{links[0][0]}]({links[0][1]})" if links else "x"
        return (f"## Hiện trạng: 5 điều cần biết\n\n- Bộ giải mã đạt 97.5% trên mã bề mặt khoảng cách 5 ({l0}).\n- Matching là mốc so sánh ([bài nền 2022](https://doi.org/10.1145/3505637)).\n" + ("- Người làm: NVIDIA ([CUDA-Q QEC](https://github.com/NVIDIA/cudaqx/pull/12), đang mở) và Google.\n" if BROAD else "") + "\n## Các cách làm chính\n\n| Cách làm | Ý tưởng | Công trình tiêu biểu | Kết quả tốt nhất |\n|---|---|---|---|\n| Transformer | học hội chứng | {l0} | 97.5% |\n\n"
                "## Khoảng trống\n\n_Dựa trên 12 nguồn._\n\n- Chưa thấy kiểm chứng trên chip lớn.\n")
    if prompt.startswith("Write the remaining sections") or prompt.startswith("Write a short Vietnamese research brief"):
        tab = "\n\n| Khía cạnh | Điểm mạnh | Điểm yếu |\n|---|---|---|\n| Độ chính xác | cao | — |\n| Độ trễ | — | cao |\n| Chi phí | — | lớn |\n" if "Điểm mạnh | Điểm yếu" in prompt else ""
        return ("## Tóm tắt\n\nBộ giải mã nơ-ron chính xác hơn; nên thử trên chip lớn." + (" Chưa nguồn nào chỉ ra khi nào bộ giải mã nơ-ron còn thắng MWPM lúc nhiễu trôi. Pre-decoder Ising cũng được nhắc." if BROAD else "") + tab + "\n\n## Hướng làm mới\n\n### Kiểm chứng trên chip lớn\n\n**Vấn đề:** " + ("Các báo cáo chỉ nêu thời gian trung bình mỗi vòng, chưa nêu độ trễ đuôi." if BROAD else "chưa rõ.") + "\n\n> **Khuyến nghị:** làm hướng này.\n\n"
                "## Điều chưa chắc\n\n- Chưa rõ chi phí.\n")
    if "DIFFERENT research directions" in prompt:
        return json.dumps([{"title": "Nhãn phụ theo lát thời gian", "problem": "Khó hội tụ ở khoảng cách lớn.", "idea": "Dùng Stim sinh nhãn phụ chẵn lẻ theo lát và huấn luyện đa nhiệm.", "steps": ["huấn luyện", "đo"], "dataset": "Sycamore", "baseline": "MWPM",
                            "metric": "latency", "artifact": "code", "resources": "", "assumptions": ["FPGA"], "closest": [], "value": "nhanh"}] * (3 * BROAD) + [{"title": "Kiểm chứng trên chip lớn", "problem": "Chưa rõ trên chip lớn.", "idea": "Đo trên chip 100 qubit.", "steps": ["thu hội chứng", "so với MWPM"],
                            "dataset": "Google Sycamore syndromes", "baseline": "MWPM", "metric": "logical error rate", "artifact": "code", "resources": "", "assumptions": ["dữ liệu mở"], "closest": [], "value": "giúp chọn bộ giải mã"}])
    if prompt.startswith("You judge research directions"): return json.dumps([{"n": n, "value": 4, "novelty": 4 - n % 2, "feasibility": 4, "dup_of": None, "why": "rõ"} for n in range(12)])
    if "Compare facet by facet" in prompt:
        u = "https://doi.org/10.5555/qec.p05"
        aq = {"title": "Transformer decoder trained on hardware syndromes", "src": "s1005", "url": u, "shares": "cùng bài toán hội tụ ở khoảng cách lớn",
              "differs": "Không đưa ra giải pháp nhãn phụ dày." if not aux else "Đã dùng auxiliary loss dự đoán readout không nhiễu ở mỗi chu kỳ; khác ở nhãn chẵn lẻ theo lát cắt."}
        film = [{"title": "FiLM-conditioned neural decoder robust to drifting hardware noise", "src": "s1013", "url": "https://doi.org/10.5555/qec.p13",
                 "shares": "so bộ giải mã nơ-ron với MWPM khi nhiễu trôi, cùng thông tin hiệu chuẩn", "differs": "dùng dữ liệu hiệu chuẩn, mã lặp"}] if "(src s1013, abstract)" in prompt else []
        # QA run 5 / 3.13.5 dev: like Rapids, a read source already streams the decoder and reports the 99%/99.9% latency percentiles (in its differs only)
        rapids = [{"title": "Sub-microsecond streaming decoder with sliding windows", "src": "s1003", "url": "https://doi.org/10.5555/qec.p03", "shares": "Purpose and mechanism: a streaming decoder whose throughput must keep up with the syndrome rate, with the backlog analysed",
                   "differs": "The text shows it analyses backlog and buffer time and reports median, 99% and 99.9% per-round latency percentiles for its decoder"}] if BROAD else []
        return json.dumps({"verdict": "overlap" if aux else "clear", "closest": film + [{"title": "kimmmjh/end_time", "url": "https://github.com/kimmmjh/end_time", "shares": "nhãn phụ", "differs": "mã khác"}, aq] + rapids,
                           "narrowed": "nhãn chẵn lẻ theo lát cắt"})
    if "For each work: are the claimed" in prompt:
        ks = re.findall(r"### Work (\d+): ([^\n]+)\nText: ([^\n]*(?:\n(?!### Work|Claimed:)[^\n]*)*)\nClaimed: shares = [^\n]*; differs = ([^\n]*)", prompt)
        return json.dumps([{"k": int(k), "ok": not ("auxiliary loss" in txt and "Không" in dif), "correct_differs": "Có dùng auxiliary loss (nhãn phụ) ở mỗi chu kỳ." if "auxiliary loss" in txt else "",
                            "covers_idea": False, "partial": "auxiliary loss" in txt or "streaming decoder" in t_.lower()} for k, t_, txt, dif in ks])
    if "Write 3 short search queries" in prompt:
        return json.dumps({"paper": ["auxiliary loss neural decoder", "dense supervision surface code decoder"], "practice": ["stim auxiliary labels"],
                           "terms": ["auxiliary loss", "auxiliary labels", "intermediate labels", "multi-task", "calibration drift", "temporal variations"]})
    if prompt.startswith("Use WebSearch for: stim auxiliary labels"):  # the practice search finds a repo; its paper is on arXiv under the author's name
        return json.dumps([{"title": "DavidDentelski/GNN-confidence-score", "url": "https://github.com/DavidDentelski/GNN-confidence-score", "type": "repo", "what": "GNN confidence scores"}])
    if "Each Vietnamese sentence below says that no source does something" in prompt:  # a retry starts with "(Retry …)"
        CALLS["absence_check"] = CALLS.get("absence_check", 0) + 1
        if "(from its full text)" in prompt: CALLS["absence_saw_fulltext"] = CALLS.get("absence_saw_fulltext", 0) + 1
        if os.environ.get("HARNESS_ABSENCE") == "broken": return "Xin lỗi, tôi không chắc." if CALLS["absence_check"] == 1 else ""  # no JSON, then a timeout
        sents = re.findall(r"(?m)^(\d+)\. (.*)$", prompt.split("\n\nSentences:\n", 1)[1])
        out = []
        for i, x in sents:
            if "nhiễu trôi" in x and "FiLM-conditioned" in prompt:
                out.append({"i": int(i), "contradicted": True, "new": "Trong các nguồn đã đọc, [FiLM-conditioned neural decoder robust to drifting hardware noise](https://doi.org/10.5555/qec.p13) "
                            "đã cho thấy bộ giải mã nơ-ron thắng MWPM khi nhiễu trôi; điều còn mở là ước lượng prior từ ít shot."})
            elif "độ trễ đuôi" in x and os.environ.get("HARNESS_ABSENCE") != "miss" and re.search(r"(?m)^- \[[^\]]*\]\(https://doi\.org/10\.5555/qec\.p03\) \(checked against its text; does_mechanism=True\):[^\n]*99\.9%", prompt):
                # QA 3.13.5 dev: contradicted only when the refuting percentiles reach the prompt (they used to be cut inside a 120-character link text)
                CALLS["absence_saw_direction"] = CALLS.get("absence_saw_direction", 0) + 1
                out.append({"i": int(i), "contradicted": True, "new": "[Sub-microsecond streaming decoder with sliding windows](https://doi.org/10.5555/qec.p03) đã báo cáo phân vị 99% và 99,9% của độ trễ; điều còn mở là đuôi độ trễ của bộ giải mã nơ-ron quy ra tỉ lệ lỗi logic."})
            else: out.append({"i": int(i), "contradicted": False, "new": ""})
        return json.dumps(out)
    if prompt.startswith("Each Vietnamese line mentions a GitHub PR/issue"):  # QA run 5: the model echoes the "0. [closed] " it was given
        rows = re.findall(r"(?m)^(\d+\. \[\w+\] .*)$", prompt)
        return json.dumps([r.replace("đang mở", "đã đóng") for r in rows], ensure_ascii=False)
    if prompt.startswith("Write the chat reply that delivers"):
        return ("Bộ giải mã nơ-ron mạnh về độ chính xác nhưng còn yếu về độ trễ.\nNên làm trước hướng kiểm chứng trên chip lớn.\nBáo cáo đầy đủ ở tệp đính kèm." if not BROAD
                else "Fix the one FAIL.\n" + "\n".join(f"Dòng {k}" for k in range(11)) + "\nBáo cáo trong REPORT.html và REPORT.md." if os.environ.get("HARNESS_REPLY") != "drift"
                else "Bộ giải mã nơ-ron chính xác hơn; nên bắt đầu đo ở d=13 đến d=19.\nCông trình gần nhất: FPGA decoder.\nBáo cáo đầy đủ ở tệp đính kèm.")  # QA run 5: numbers and names not in the report
    if prompt.startswith("List the names of specific methods"): return '["AlphaQubit", "Ising"]' if BROAD else '["AlphaQubit"]'
    if prompt.startswith("Give a short Vietnamese title"): return '{"t": "Bộ giải mã nơ-ron cho sửa lỗi lượng tử"}'
    if prompt.startswith("Translate each line"): return json.dumps(["Một nghiên cứu bộ giải mã."] * prompt.count("\n- "))
    return ""
sys.argv = [os.path.join(S, "fast.py"), T, "Khảo sát bộ giải mã nơ-ron cho sửa lỗi lượng tử từ 2026: điểm mạnh và điểm yếu?" if BROAD else "Điểm mạnh và điểm yếu của bộ giải mã nơ-ron cho sửa lỗi lượng tử?"] + ([] if BROAD else ["2026-01-01"])
os.environ["SURVEYOR_ASSUMED"] = "1"
try: runpy.run_path(os.path.join(S, "fast.py"), run_name="__main__")
finally: print("HARNESS_CALLS " + json.dumps(dict(CALLS, paid=COSTS)) + f"\nSIM_COST {sum(COSTS.values()):.2f}" + f"\nSIM_SECONDS {round((_time() - T00) / SCALE) if SCALE else 0}", flush=True)
`;

function run(mode, { broad = false, env = {}, root = null } = {}) {
  root = root || mkdtempSync(join(tmpdir(), "surveyor-fast-"));
  install(join(root, "research", "scripts"));
  writeFileSync(join(root, "harness.py"), HARNESS);
  const t = join(root, "research", "qec-neural-decoders");
  const r = spawnSync("python3", ["harness.py", "research/scripts", t, mode, ...(broad ? ["broad"] : [])], { cwd: root, encoding: "utf8", timeout: 110_000, env: { ...process.env, ...env } });
  assert.equal(r.error, undefined, String(r.error));
  const read = (p) => readFileSync(join(t, p), "utf8");
  const ev = () => Object.fromEntries(read("work/evidence.jsonl").trim().split("\n").map((l) => JSON.parse(l)).map((e) => [e.id, e]));
  const paid = () => Object.values(JSON.parse((r.stdout.match(/HARNESS_CALLS (.*)/) || [0, "{}"])[1]).paid || {}).reduce((a, b) => a + b, 0);
  return { out: r.stdout + r.stderr, status: r.status, read, ev, paid, root, done: () => rmSync(root, { recursive: true, force: true }) };
}

test("fast.py: the evidence graph steers the reading list, the page carries it and the report passes the check", opts, () => {
  const x = run("ok");
  try {
    assert.equal(x.status, 0, x.out);
    assert.match(x.out, /graph \(ok, 12 edges, 3 foundations, \d reading changes\)/, x.out);
    assert.match(x.out, /named-work linker \(1 unlinked names/, "the linker looked a name up (the step that crashed 3.13.0)");
    assert.match(x.out, /ESTIMATE after plan: about \$\d\.\d\d of model calls for scope=medium/);
    assert.match(x.out, /BUILD_OK .*evidence_graph=yes/);
    assert.match(x.out, /REPORT_CHECK OK/, x.out);
    const calls = JSON.parse(x.out.match(/HARNESS_CALLS (.*)/)[1]);
    assert.ok(calls.openalex <= 8, `bounded OpenAlex requests: ${calls.openalex}`);
    const ev = x.ev();
    assert.equal(ev.s1010.hub, true);
    assert.equal(ev.s1010.read_selected, false, "the hub gives its reading slot back");
    assert.equal(ev.s1005.read_selected, true, "the slot goes to the next paper of the same facet");
    assert.equal(ev.s1001.read_selected, true, "the top of a list is read before the bottom");
    assert.equal(ev.s1012.read_selected, false);
    assert.deepEqual(ev.s1001.facets, ["Độ trễ phần cứng"]);
    assert.notEqual(ev.s1001.cluster, ev.s1005.cluster, "two branches");
    const found = Object.values(ev).filter((e) => e.relation === "foundational");
    assert.equal(found.length, 3);
    assert.ok(found.every((e) => e.read_depth === "metadata" && e.in_window === false));
    const log = x.read("work/search_log.md");
    assert.match(log, /graph: background s1010/);
    assert.match(log, /graph: read s1001 instead of s1012/);
    const md = x.read("REPORT.md");
    assert.match(md, /- \*\*Triển khai trong sản phẩm:\*\* chưa đủ bằng chứng/, "a facet with no source says so");
    assert.match(md, /\| Khía cạnh \| Điểm mạnh \| Điểm yếu \|/, "a two-sided question opens with both sides");
    assert.match(md, /^1\. Nguyen et al\. \(01\/2026\)\. \[/m, "the month comes with the date");
    const html = x.read("REPORT.html"), at = html.indexOf("id='evidence-graph'");
    assert.ok(html.indexOf("<section id='s3'") < at && at < html.indexOf("<section id='s4'"), "inside Các cách làm chính");
    assert.doesNotMatch(html, /eg-degraded/);
  } finally { x.done(); }
});

test("fast.py: with OpenAlex and Semantic Scholar down the graph has no citation edge and says so; the run still finishes", opts, () => {
  const x = run("down");
  try {
    assert.equal(x.status, 0, x.out);
    assert.match(x.out, /graph \(none, 0 edges, 0 foundations/);
    assert.match(x.out, /evidence_graph=degraded/);
    assert.match(x.out, /REPORT_CHECK OK/, x.out);
    assert.match(x.read("REPORT.html"), /class='eg-note eg-degraded'>Lần này không lấy được quan hệ trích dẫn/);
    assert.equal(Object.values(x.ev()).filter((e) => e.relation === "foundational").length, 0);
  } finally { x.done(); }
});

test("fast.py K1 (broad, the owner names a start year): six sub-questions, coverage and frontier rounds, the year sets the window", opts, () => {
  const x = run("ok", { broad: true });
  try {
    assert.equal(x.status, 0, x.out);
    assert.match(x.out, /FAST_DONE \d+s scope=broad/);
    assert.match(x.out, /REPORT_CHECK OK/, x.out);
    assert.match(x.out, /coverage \(2 gaps/);
    assert.match(x.out, /frontier \(3 named/);
    assert.equal(JSON.parse(x.read("work/plan.json")).since, "2026-01-01", "'từ 2026' in the question sets the window start");
    assert.equal(JSON.parse(x.read("work/facets.json")).length, 6);
    // cost: the estimate after screening against the simulated bill (list prices x the tokens of each call kind in the QA runs)
    const est = Number(x.out.match(/ESTIMATE_CHECK estimate=\$([\d.]+)/)[1]), sim = Number(x.out.match(/SIM_COST ([\d.]+)/)[1]);
    // the stub cites and searches less than a real run, so the estimate (calibrated on real runs, next test) sits a little above it
    assert.ok(est >= sim && est <= 1.3 * sim, `estimate ${est} vs simulated ${sim}`);
    assert.ok(sim <= 3.0, `K1 broad costs ${sim} USD in simulation`);
    assert.match(x.out, /ideas \(12 candidates -> 3/, "three gaps, four candidates each, three picked");
    assert.match(x.out, /frontier \(3 named; added \['AlphaQubit'\]\)/, "Libra resolves to object detection and is dropped; AlphaQubit stays");
    const ev = x.ev();
    assert.ok(!Object.values(ev).some((e) => /Libra/.test(e.title)));
    assert.ok(Object.values(ev).filter((e) => e.read_selected).length <= 14, "broad reads at most 14 papers in full");
    assert.equal(ev.s1007.read_selected, false, "a paper whose full text could not be fetched is not marked read");
    assert.equal(ev.s1007.read_failed, true);
    // QA run 3 (C-new-1): the recommended idea repeated a technique of a source read in full (AQ2's auxiliary loss), and the report said
    // that source lacked it. The source's own passage now reaches the verdict, the check of its statements and the citation check.
    const calls = JSON.parse(x.out.match(/HARNESS_CALLS (.*)/)[1]);
    assert.ok(calls.idea_fetch >= 1 && calls.verdict_saw_passage >= 1 && calls.verify_saw_passage >= 1 && calls.cite_saw_passage >= 1, JSON.stringify(calls));
    const lead = JSON.parse(x.read("work/ideas.json")).picked[0].prior_art;
    assert.equal(lead.closest[0].src, "s1005", "the read source that already does the mechanism is the closest work");
    assert.equal(lead.closest[0].does_mechanism, true);
    assert.match(lead.closest[0].differs, /auxiliary loss/);
    assert.notEqual(lead.verdict, "clear");
    // TB-new-1: a work linked by a generic name gets its title and year from OpenAlex, and its year puts it in the background list
    assert.match(x.read("REPORT.md"), /^- Higgott \(01\/2022\)\. \[PyMatching: A Python Package[^\]]*\]\(https:\/\/doi\.org\/10\.1145\/3505637\) — làm nền$/m);
    assert.doesNotMatch(x.read("REPORT.md"), /^\d+\. .*bài nền 2022/m);
    // TB4: the reply the bot sends verbatim: the model's draft leaked a file name and an English line, so it was rebuilt from the report
    const reply = x.read("work/reply.md").trim().split("\n");
    assert.ok(reply.length <= 8, reply.join(" / "));
    assert.doesNotMatch(reply.join("\n"), /REPORT|\.html|\.md|FAIL|Fix the/);
    assert.equal(reply.at(-1), "Báo cáo đầy đủ ở tệp đính kèm.");
    // QA run 4 (C-new-1, narrow): FiLM, kept at abstract level only, already compares a neural decoder with MWPM under drifting noise
    assert.ok(calls.verdict_saw_abstract >= 1, "the verdict sees the abstracts of the sources not read in full");
    assert.ok(JSON.parse(x.read("work/ideas.json")).picked.some((p) => p.prior_art.closest.some((c) => c.src === "s1013")), "FiLM is a closest work");
    const md = x.read("REPORT.md"), summary = md.split("## Tóm tắt")[1].split("\n## ")[0];
    assert.doesNotMatch(summary, /Chưa nguồn nào chỉ ra/, "the summary's 'no source' sentence was checked and rewritten");
    assert.match(summary, /\[FiLM-conditioned neural decoder[^\]]*\]\(https:\/\/doi\.org\/10\.5555\/qec\.p13\)/);
    assert.ok(JSON.parse(x.read("work/absence_checked.json")).checked.length >= 2);
    // QA run 5 (TB-new-6): a direction's problem said "the reports give only the mean, not the tail latency"; a read source reports
    // the 99%/99.9% percentiles. The research directions are checked too, the full text read reaches the check, the label stays.
    assert.ok(calls.absence_saw_direction >= 1 && calls.absence_saw_fulltext >= 1, JSON.stringify(calls));
    assert.doesNotMatch(md, /chỉ nêu thời gian trung bình mỗi vòng, chưa nêu độ trễ đuôi/);
    assert.match(md, /^\*\*Vấn đề:\*\* \[Sub-microsecond streaming decoder[^\]]*\]\(https:\/\/doi\.org\/10\.5555\/qec\.p03\) đã báo cáo phân vị 99%/m);
    // QA run 5 (TB-new-8): the GitHub-status rewrite echoed "0. [closed] " in front of a bullet of the 5-things list
    assert.equal(calls.github, 1);
    assert.doesNotMatch(md, /\d+\. \[(closed|open|merged)\]/);
    assert.match(md, /^- Người làm: NVIDIA \(\[CUDA-Q QEC\]\(https:\/\/github\.com\/NVIDIA\/cudaqx\/pull\/12\)[^\n]*đã đóng/m);
    assert.equal(md.split("## Hiện trạng: 5 điều cần biết")[1].split("\n## ")[0].match(/^- /gm).length, 3, "the list keeps its own bullets, nothing added");
    // QA run 5 (TB-new-7): the reply names the recommended direction's closest work as the report links it
    assert.match(reply.join("\n"), /^Công trình gần nhất: Transformer decoder trained on hardware syndromes, Sub-microsecond streaming decoder with sliding windows\.$/m);
    assert.doesNotMatch(reply.join("\n"), /Chưa nguồn nào/);
    // TB-new-4: arXiv's own search (Duet) and a GitHub repo traced to its paper (2606.08758) reach the verdict
    assert.ok(calls.arxiv_search >= 2 && calls.verdict_saw_arxiv >= 1 && calls.verdict_saw_repo_paper >= 1, JSON.stringify(calls));
    // TB-new-5: "Ising" is a generic name: a look-up that lands in statistical physics is never linked or listed
    assert.doesNotMatch(md, /Ising model and percolation/);
  } finally { x.done(); }
});

test("the reply says what the report says, and the check fails a direction's unchecked 'no source' sentence or a reply that does not (QA run 5)", opts, () => {
  const x = run("ok", { broad: true, env: { HARNESS_REPLY: "drift" } });
  try {
    assert.match(x.out, /REPORT_CHECK OK/, x.out.slice(-3000));
    const reply = x.read("work/reply.md");
    assert.doesNotMatch(reply, /d=19|FPGA decoder/, "the draft named a distance and a work the report does not: it was rebuilt from the report");
    assert.match(reply, /^Công trình gần nhất: Transformer decoder trained on hardware syndromes, Sub-microsecond streaming decoder with sliding windows\.$/m);
    const t = join(x.root, "research", "qec-neural-decoders"), check = () => spawnSync("python3", [join(x.root, "research", "scripts", "check_report.py"), t], { encoding: "utf8" }).stdout;
    writeFileSync(join(t, "REPORT.md"), x.read("REPORT.md").replace("### Kiểm chứng trên chip lớn\n", "### Kiểm chứng trên chip lớn\n\n**Phần còn mới:** Các bài chỉ nêu độ trễ trung bình.\n"));
    writeFileSync(join(t, "work", "reply.md"), "Nên đo ở d=13 đến d=19.\nBáo cáo đầy đủ ở tệp đính kèm.\n");
    const out = check();
    assert.match(out, /^- "Phần còn mới: Các bài chỉ nêu độ trễ trung bình" says no source does something but was not checked/m, out);
    assert.match(out, /^- the reply to the owner names d=13, 15, 17, 19, which the report does not state/m);
  } finally { x.done(); }
});

test("the 'no source' check: a model that misses or answers nothing never counts as checked, and a direction cannot deny its closest work (QA 3.13.5 dev)", opts, () => {
  const GATE = /^\*\*Vấn đề:\*\* \[Transformer decoder trained on hardware syndromes\]\(https:\/\/doi\.org\/10\.5555\/qec\.p05\) đã làm phần cốt lõi của hướng này; phần còn mới nêu ở mục Khác gì công trình gần nhất\.$/m;
  // the model keeps every sentence: the direction's "only the mean, not the tail" claim is replaced by the gate; the summary's claim is contradicted by FiLM
  let x = run("ok", { broad: true, env: { HARNESS_ABSENCE: "miss" } });
  try {
    assert.match(x.out, /absence check \(\d+ 'no source' sentences, 1 corrected, 0 without a valid answer, 1 replaced by the closest-work gate\)/, x.out.slice(-3000));
    assert.match(x.out, /REPORT_CHECK OK/, x.out.slice(-3000));
    const md = x.read("REPORT.md");
    assert.doesNotMatch(md, /chỉ nêu thời gian trung bình mỗi vòng, chưa nêu độ trễ đuôi/);
    assert.match(md, GATE);
  } finally { x.done(); }
  // no valid answer (prose instead of JSON, then a timeout on the one retry): nothing is recorded as checked, the check FAILs the summary's claim
  x = run("ok", { broad: true, env: { HARNESS_ABSENCE: "broken" } });
  try {
    assert.equal(JSON.parse(x.out.match(/HARNESS_CALLS (.*)/)[1]).absence_check, 2, "one retry");
    assert.match(x.out, /absence check \((\d+) 'no source' sentences, 0 corrected, \1 without a valid answer, 1 replaced by the closest-work gate\)/, x.out.slice(-3000));
    const rec = JSON.parse(x.read("work/absence_checked.json")).checked;
    assert.ok(!rec.some((s) => /Chưa nguồn nào chỉ ra|chỉ nêu thời gian trung bình/.test(s)), JSON.stringify(rec));
    assert.equal(rec.length, 1, "only the gate's own sentence");
    assert.match(x.read("REPORT.md"), GATE);
    assert.match(x.out, /REPORT_CHECK FAIL/);
    assert.match(x.out, /"Chưa nguồn nào chỉ ra khi nào bộ giải mã nơ-ron còn thắng MWPM lúc nhiễu trôi" says no source does something but was not checked/);
  } finally { x.done(); }
});

test("fast.py stops before searching when the plan's estimate is over the budget, and says what a narrower scope costs", opts, () => {
  const x = run("ok", { broad: true, env: { SURVEYOR_MAX_USD: "1.5" } });
  try {
    assert.equal(x.status, 5, x.out);
    const ask = JSON.parse(x.out.match(/^ASK_BUDGET (.*)$/m)[1]);
    assert.ok(ask.estimate_usd > 1.5 && ask.budget_usd === 1.5, JSON.stringify(ask));
    assert.ok(ask.narrower.narrow < ask.estimate_usd && ask.narrower.medium < ask.estimate_usd, JSON.stringify(ask));
    assert.match(ask.question, /vượt ngân sách 1\.5 USD/);
    assert.doesNotMatch(x.out, /search \(/, "nothing paid beyond the plan");
    const ok = run("ok", { broad: true, env: { SURVEYOR_MAX_USD: "1.5", SURVEYOR_BUDGET_OK: "1" }, root: x.root });
    assert.match(ok.out, /REPORT_CHECK OK/, "the owner accepted the cost: the run goes ahead");
  } finally { x.done(); }
});

test("the estimate's price model reproduces both QA runs within 20% and puts the new K1 broad under 3 USD", opts, () => {
  const tmp = mkdtempSync(join(tmpdir(), "surveyor-est-"));
  try {
    const src = readFileSync(join(dir, "skills", "surveyor-scripts-v2", "SKILL.md"), "utf8").match(/`{3}python\n(# surveyor-script fast v\d+[\s\S]*?)\n`{3}/)[1];
    writeFileSync(join(tmp, "fast.py"), src);
    writeFileSync(join(tmp, "case.py"), `
import ast, json
ns = {"FAST": "haiku", "WRITER": "sonnet", "SCOUT": "haiku"}
for n in ast.parse(open("fast.py", encoding="utf-8").read()).body:
    if (isinstance(n, ast.Assign) and any(getattr(t, "id", "") in ("PRICE", "TOK") for t in n.targets)) or (isinstance(n, ast.FunctionDef) and n.name in ("usd", "call", "estimate")):
        exec(compile(ast.Module(body=[n], type_ignores=[]), "fast.py", "exec"), ns)
# 3.13.0/3.13.1: gap scan (3 searches) and scout (4 searches) on sonnet, all four picked ideas checked
old = dict(ns["TOK"], gapscan=("sonnet", 26000, 1500, 3), scout=("sonnet", 49000, 1500, 4), verify=("haiku", 3000, 400, 0), verdict=("haiku", 15000, 800, 0), absence=("sonnet", 0, 0, 0))
r3t = dict(ns["TOK"], verify=("haiku", 3000, 400, 0), verdict=("haiku", 28000, 1200, 0), absence=("sonnet", 0, 0, 0))  # 3.13.2: 2 web searches per idea
run3 = sum(ns["estimate"](15, 12, 3, 10, 3, 3, 12, r3t).values()) - 3 * ns["call"]("web")
run4 = sum(ns["estimate"](13, 11, 3, 13, 3, 3, 12, dict(ns["TOK"], verdict=("haiku", 28000, 1200, 0), absence=("sonnet", 0, 0, 0))).values())  # 3.13.3
run2 = ns["estimate"](18, 18, 3, 9, 3, 4, 12, old); run1 = ns["estimate"](18, 12, 3, 9, 3, 4, 12, old); new = ns["estimate"](13, 11, 3, 7, 3, 3, 12)  # QA run 4's shape: 13 web queries, 11 reads chosen, 3 more within the cap
print(json.dumps({"run3": run3, "run4": run4, "run2_to_citation": sum(v for k, v in run2.items() if k != "finish"), "run2_steps": run2, "run1": sum(run1.values()), "new": sum(new.values()), "new_steps": new}))`);
    const r = spawnSync("python3", ["case.py"], { cwd: tmp, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    const o = JSON.parse(r.stdout);
    // QA 3.13.1 K1 (job.log): $3.71 at the citation check; QA 3.13.0 K1: $3.71 for the whole run
    assert.ok(Math.abs(o.run2_to_citation - 3.71) <= 0.2 * 3.71, `run 2: ${o.run2_to_citation}`);
    assert.ok(Math.abs(o.run1 - 3.71) <= 0.2 * 3.71, `run 1: ${o.run1}`);
    assert.ok(Math.abs(o.run3 - 2.85) <= 0.1 * 2.85, `run 3 (3.13.2): ${o.run3} vs 2.85`);
    assert.ok(Math.abs(o.run4 - 2.98) <= 0.1 * 2.98, `run 4 (3.13.3): ${o.run4} vs 2.98`);
    // the step the QA run logged as $1.43 (ideas.judge -> ideas.kill) is most of the ideas step
    assert.ok(Math.abs(o.run2_steps.ideas - 2.40) <= 0.2 * 2.40, `ideas step ${o.run2_steps.ideas} vs 2.40 logged`);
    assert.ok(o.new <= 3.0 && o.new_steps.ideas < 0.7 * o.run2_steps.ideas, JSON.stringify(o.new_steps));
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});

test("fast.py rerun after the run was killed: the cached plan, search, reads and coverage are replayed, so it pays a fraction", opts, () => {
  const full = run("ok", { broad: true });
  const fresh = full.paid(); full.done();
  const killed = run("ok", { broad: true, env: { HARNESS_KILL_AT: "Write the remaining sections" } });
  try {
    assert.match(killed.out, /HARNESS_KILLED/);
    assert.doesNotMatch(killed.out, /FAST_DONE/);
    const again = run("ok", { broad: true, root: killed.root });
    assert.match(again.out, /RESUMED search from the interrupted run's cache/);
    assert.match(again.out, /RESUMED coverage from the interrupted run's cache/);
    assert.match(again.out, /REPORT_CHECK OK/, again.out);
    assert.match(again.out, /cache_saved=\$(0\.[1-9]|[1-9])/);
    assert.ok(again.paid() < 0.5 * fresh, `the rerun paid ${again.paid()} against ${fresh} for a fresh run`);
  } finally { killed.done(); }
});

// QA 3.13.5 dev (TB-new-6), the exact run-5 case: direction 1 said "the reports give only the mean per round, not the tail latency";
// its closest work Rapids (does_mechanism) reports median, 99% and 99.9% percentiles, but only in the novelty check's "differs", which
// fast.py v18 cut inside a 120-character link text. fast.py's absence-check step runs verbatim on run 5's data; the stub model
// contradicts the sentence only when the refuting percentiles are in its prompt.
const ABSENCE = String.raw`
import json, os, re, sys, time
S = sys.argv[1]; sys.path.insert(0, S); import svlib
FAST = open(os.path.join(S, "fast.py"), encoding="utf-8").read()
i = FAST.index('page = re.sub(r"(?i)\\s*[^.\\n]*(đoạn nguồn'); j = FAST.index("\n", FAST.index('wr("absence_checked.json"', i)) + 1
STEP = FAST[i:j]
RAP = "https://arxiv.org/pdf/2611.26447"
VAN_DE = "**Vấn đề:** Các báo cáo chỉ nêu thời gian trung bình mỗi vòng, chưa nêu độ trễ đuôi (các vòng chậm hiếm gặp) và hậu quả khi lỡ hạn."
SUM = "Chưa nguồn nào so bộ giải mã nơ-ron với MWPM khi nhiễu trôi."
PAGE = ("## Tóm tắt\n\nBộ giải mã nơ-ron chính xác hơn. " + SUM + "\n\n## Hướng làm mới\n### Benchmark độ trễ đuôi và tồn đọng cho giải mã nơ-ron vòng kín\n" + VAN_DE + "\n"
        "**Ý tưởng:** Phát lại syndrome có đóng dấu thời gian để đo độ trễ ở các ca chậm nhất (p99–p99.99).\n\n**Khác gì công trình gần nhất:**\n"
        "- [Rapids](" + RAP + ") phân tích thời gian đệm (buffer time) của Relay.\n- [Micro Blossom](https://arxiv.org/abs/2502.14787) đã tính LER hiệu dụng có độ trễ cho MWPM ở d=21.\n\n"
        "Phần còn mới: khung phát lại chạy riêng cho từng bộ giải mã, đo độ trễ ở ca chậm nhất (p99–p99.99) và tỉ lệ trễ quá hạn trên dữ liệu Willow.\n\n"
        "> **Khuyến nghị:** Làm hướng 1 trước.\n\n## Điều chưa chắc\n\n- Chưa rõ chi phí.\n")
CLOSEST = [{"title": "Scaling classical hardware for accurate real-time quantum error correction (Rapids)", "url": RAP, "corrected": True, "does_mechanism": True,
            "shares": "Purpose and mechanism: a streaming neural decoder whose throughput must keep up with the syndrome rate, with the backlog and buffer-time cost analysed",
            "differs": "The text shows Rapids analyses backlog and buffer time (buffer time scales inversely with throughput) and reports median, 99% and 99.9% cost for Relay (syndrome-dependent runtime); it does not replay neural-decoder latency tails into an effective LER"},
           {"title": "Micro Blossom: Accelerated Minimum-Weight Perfect Matching Decoding for Quantum Error Correction", "url": "https://arxiv.org/abs/2502.14787", "does_mechanism": True,
            "shares": "Metric: an effective logical error rate that includes decoding latency, for MWPM at d=21", "differs": "analytical or simulated, matching decoders only"}]
IDEAS = [{"title": "Benchmark độ trễ đuôi và tồn đọng cho giải mã nơ-ron vòng kín", "terms": ["tail latency", "backlog"], "prior_art": {"verdict": "overlap", "closest": CLOSEST}}]
EV = [{"id": "whttpsarxivorgpdf261126447", "title": CLOSEST[0]["title"], "url": RAP, "relevance": 0.9,
       "what": "This is an arXiv paper introducing Rapids, a streaming neural decoder for quantum error correction that is co-designed with FPGA hardware and trained in integer arithmetic."}]
def run(answer):
    P = []
    def claude(p, **kw): P.append(p); return answer(p, len(P))
    ns = dict(re=re, json=json, time=time, svlib=svlib, page=PAGE, ideas=IDEAS, ev=EV, EVI={e["id"]: e for e in EV}, IDEA_TXT={}, abstract_hits=lambda *a: [],
              claude=claude, js=svlib.js, clip=svlib.clip, put=svlib.put, WRITER="sonnet", LOG=[])
    ns["log"] = ns["LOG"].append; ns["wr"] = lambda n, t: ns.__setitem__("REC", json.loads(t))
    exec(STEP, ns)
    return {"page": ns["page"], "checked": ns["REC"]["checked"], "log": ns["LOG"][-1], "calls": len(P), "prompt": P[0] if P else ""}
def sents(p): return re.findall(r"(?m)^(\d+)\. (.*)$", p.split("\n\nSentences:\n", 1)[1])
REWRITE = "[Rapids](" + RAP + ") đã báo cáo phân vị median, 99% và 99,9% chi phí runtime của Relay; còn thiếu phân phối p99–p99,99 của bộ giải mã nơ-ron trên GPU và tỉ lệ lỡ hạn."
def evidence(p, n):  # contradicts only on the refuting numbers, read from Rapids' own line in the prompt
    seen = re.search(r"(?m)^- \[[^\]]*\]\(" + re.escape(RAP) + r"\) \(checked against its text; does_mechanism=True\):[^\n]*99\.9%", p)
    return json.dumps([{"i": int(i), "contradicted": bool(seen) and "độ trễ đuôi" in x, "new": REWRITE if seen and "độ trễ đuôi" in x else ""} for i, x in sents(p)])
out = {"evidence": run(evidence),
       "broken": run(lambda p, n: "Tôi không chắc, cần thêm nguồn." if n == 1 else ""),  # prose instead of JSON, then a timeout on the retry
       "partial": run(lambda p, n: json.dumps([{"i": 0, "contradicted": False, "new": ""}]) if n == 1 else json.dumps([{"i": int(i), "contradicted": False, "new": ""} for i, x in sents(p)])),
       "malformed": run(lambda p, n: json.dumps([{"i": int(i), "contradicted": "no"} for i, x in sents(p)]))}
print(json.dumps(out, ensure_ascii=False))
`;

test("the absence check on QA run 5's case: Rapids' 99%/99.9% reach the model, no valid answer is never 'checked', the gate names Rapids", opts, () => {
  const root = mkdtempSync(join(tmpdir(), "surveyor-absence-"));
  try {
    install(join(root, "scripts"));
    writeFileSync(join(root, "absence.py"), ABSENCE);
    const r = spawnSync("python3", ["-I", join(root, "absence.py"), join(root, "scripts")], { encoding: "utf8", timeout: 60_000 });
    assert.equal(r.status, 0, r.stderr);
    const o = JSON.parse(r.stdout);
    const VAN_DE = "**Vấn đề:** Các báo cáo chỉ nêu thời gian trung bình mỗi vòng, chưa nêu độ trễ đuôi (các vòng chậm hiếm gặp) và hậu quả khi lỡ hạn.";
    // QA 3.13.6 (M2): the gate's sentence keeps what the direction is about, from its own "Phần còn mới:" line
    const GATE = "**Vấn đề:** [Rapids](https://arxiv.org/pdf/2611.26447) đã làm phần cốt lõi của hướng này; phần còn mới: khung phát lại chạy riêng cho từng bộ giải mã, đo độ trễ ở ca chậm nhất (p99–p99.99) và tỉ lệ trễ quá hạn trên dữ liệu Willow.";
    // 1. the closest works' shares/differs/does_mechanism sit outside the link text, so the percentiles reach the prompt and the stub contradicts
    assert.match(o.evidence.prompt, /^- \[Scaling classical hardware for accurate real-time quantum error correction \(Rapids\)\]\(https:\/\/arxiv\.org\/pdf\/2611\.26447\) \(checked against its text; does_mechanism=True\): does Purpose and mechanism: [^\n]*; differs: [^\n]*median, 99% and 99\.9% cost for Relay/m);
    assert.ok(!o.evidence.page.includes(VAN_DE));
    assert.match(o.evidence.page, /^\*\*Vấn đề:\*\* \[Rapids\]\(https:\/\/arxiv\.org\/pdf\/2611\.26447\) đã báo cáo phân vị median, 99% và 99,9%/m);
    assert.match(o.evidence.log, /2 'no source' sentences, 1 corrected, 0 without a valid answer, 0 replaced by the closest-work gate/);
    assert.equal(o.evidence.calls, 1);
    // 3. no valid answer (prose, then a timeout): one retry, nothing recorded as checked; the direction's sentence is replaced by the gate
    for (const k of ["broken", "malformed"]) {
      assert.equal(o[k].calls, 2, k);
      assert.match(o[k].log, /2 'no source' sentences, 0 corrected, 2 without a valid answer, 1 replaced by the closest-work gate/, k);
      assert.deepEqual(o[k].checked, [GATE], k);
      assert.ok(o[k].page.includes("Chưa nguồn nào so bộ giải mã nơ-ron với MWPM khi nhiễu trôi."), "left for check_report to FAIL");
      assert.ok(o[k].page.includes(GATE) && !o[k].page.includes(VAN_DE), k);
    }
    // a sentence left out of the answer is asked again; the retry's valid answer counts. The model kept the direction's claim: the gate replaces it
    assert.equal(o.partial.calls, 2);
    assert.match(o.partial.log, /2 'no source' sentences, 0 corrected, 0 without a valid answer, 1 replaced by the closest-work gate/);
    assert.ok(o.partial.checked.includes("Chưa nguồn nào so bộ giải mã nơ-ron với MWPM khi nhiễu trôi.") && o.partial.checked.includes(GATE), JSON.stringify(o.partial.checked));
    assert.ok(o.partial.page.includes(GATE) && !o.partial.page.includes(VAN_DE));
  } finally { rmSync(root, { recursive: true, force: true }); }
});
