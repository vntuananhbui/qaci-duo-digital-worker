import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// What a researcher and five QA runs caught in Surveyor reports, checked offline on synthetic topics: the report check
// (references, dates, leaks, counts, the answer's shape), fast.py's number checks, the reference list fast.py and
// edit.py write (svlib.py), and search.py's Crossref rows. The scripts are the `# surveyor-script` blocks the bot
// installs; nothing here uses the network.
const dir = "workers/literature-surveyor";
const opts = { timeout: 60_000 };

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
  const run = spawnSync("python3", args, { cwd, encoding: "utf8", timeout: 50_000 });
  assert.equal(run.error, undefined, String(run.error));
  return run;
}

// Load only the named top-level functions and assignments of a script (its main body needs argv and the network).
// Imports that need the rest of the install are skipped; svlib.py sits next to the script.
const LOADER = `
import ast, json, sys
src = open(sys.argv[1], encoding="utf-8").read(); names = set(json.loads(sys.argv[2]))
tree = ast.parse(src); keep = []
for node in tree.body:
    if isinstance(node, (ast.Import, ast.ImportFrom)):
        try: exec(compile(ast.Module(body=[node], type_ignores=[]), "imp", "exec"), {}); keep.append(node)
        except ImportError: pass
    elif isinstance(node, ast.FunctionDef) and node.name in names: keep.append(node)
    elif isinstance(node, ast.Assign) and any(isinstance(t, ast.Name) and t.id in names for t in node.targets): keep.append(node)
ns = dict(json.loads(sys.argv[3]))
exec(compile(ast.Module(body=keep, type_ignores=[]), sys.argv[1], "exec"), ns)
exec(open(sys.argv[4], encoding="utf-8").read(), ns)
`;

function withScript(name, names, globals, body) {
  const tmp = mkdtempSync(join(tmpdir(), "surveyor-fn-"));
  try {
    writeFileSync(join(tmp, "script.py"), script(name));
    writeFileSync(join(tmp, "svlib.py"), script("svlib"));
    writeFileSync(join(tmp, "loader.py"), LOADER);
    writeFileSync(join(tmp, "case.py"), body);
    const run = python(["loader.py", "script.py", JSON.stringify(names), JSON.stringify(globals), "case.py"], tmp);
    assert.equal(run.status, 0, run.stderr);
    return JSON.parse(run.stdout.trim().split("\n").pop());
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------------------------------------------
// A synthetic two-sided survey that passes every check; each test below breaks one thing a reader caught.

const A = (n) => `https://arxiv.org/abs/2603.0${1000 + n}`;
const landscape = Array.from({ length: 8 }, (_, i) =>
  `| [Diffusion LM study ${i + 1}](${A(i)}) | 03/2026 | masked denoising | ${60 + i}% on GSM8K | no infilling test |`).join("\n");

function report(change = (t) => t) {
  return change(`# Mô hình ngôn ngữ khuếch tán: mạnh ở đâu, yếu ở đâu

Mô hình khuếch tán sinh song song và sửa được chỗ sai, nhưng vẫn chậm hơn khi cần nhiều bước khử nhiễu.

{{STAT: 8 | bài đọc toàn văn | trong khoảng 2026}}
{{STAT: 12 | tài liệu tham khảo | đều được trích}}
{{STAT: 61% | GSM8K | [Diffusion LM study 2](${A(1)})}}

> **Nên làm:** dùng mô hình khuếch tán khi cần điền giữa văn bản.

## Trả lời nhanh

| Khía cạnh | Điểm mạnh | Điểm yếu |
|---|---|---|
| Ngữ cảnh hai chiều | điền giữa tốt hơn ([study 1](${A(0)})) | — |
| Tốc độ | sinh song song ([study 3](${A(2)})) | cần 64 bước ([study 4](${A(3)})) |

## Mở đầu

Câu hỏi là điểm mạnh và điểm yếu của mô hình khuếch tán; báo cáo dựa trên 8 bài đọc toàn văn và 12 tài liệu tham khảo.

## Bức tranh nghiên cứu

| Công trình | Năm | Cơ chế chính | Phát hiện / số liệu | Còn thiếu gì |
|---|---|---|---|---|
${landscape}

Các công trình nền tảng như [Masked LM](https://doi.org/10.1000/mlm) vẫn là điểm xuất phát. [Study 9](${A(8)}), [study 10](${A(9)}), [study 11](${A(10)}) và [study 12](${A(11)}) bổ sung.

## Mức độ chắc chắn

| Đã kiểm chứng | Giả thuyết |
|---|---|
| tốc độ | chất lượng ở quy mô lớn |

## Tài liệu tham khảo

${Array.from({ length: 12 }, (_, i) => `${i + 1}. Nguyen et al. (03/2026). [Diffusion LM study ${i + 1}](${A(i)})`).join("\n")}

**Nền tảng (ngoài khoảng năm, không tính vào nguồn khảo sát):**

- Devlin et al. (10/2018). [Masked LM](https://doi.org/10.1000/mlm) — làm nền
`);
}

function topic({ md = report(), question = "Điểm mạnh và điểm yếu của mô hình ngôn ngữ khuếch tán?", window = "2026-01-01", full = 8 } = {}) {
  const root = mkdtempSync(join(tmpdir(), "surveyor-check-"));
  const scripts = join(root, "research", "scripts"), d = join(root, "research", "diffusion-lm-survey");
  mkdirSync(scripts, { recursive: true });
  mkdirSync(join(d, "work"), { recursive: true });
  writeFileSync(join(scripts, "check_report.py"), script("check"));
  writeFileSync(join(d, "REPORT.md"), md);
  const links = [...md.matchAll(/\]\((https?:[^)\s]+)\)/g)].map((m) => `<a href="${m[1]}">x</a>`).join("");
  writeFileSync(join(d, "REPORT.html"), `<html><body>${links}</body></html>`);
  writeFileSync(join(d, "work", "brief.md"), `# Brief\n\nQuestion: ${question}\n\nWindow start: ${window}\n`);
  writeFileSync(join(d, "work", "mode.txt"), "survey");
  writeFileSync(join(d, "work", "anchors.txt"), "masked language modeling\n");
  writeFileSync(join(d, "work", "evidence.jsonl"), Array.from({ length: 12 }, (_, i) =>
    JSON.stringify({ id: `s${i}`, title: `Diffusion LM study ${i + 1}`, url: A(i), date: "2026-03", read_depth: i < full ? "full" : "abstract", source_type: "paper" })).join("\n") + "\n");
  return { root, d };
}

function check(options) {
  const { root, d } = topic(options);
  try {
    const run = python([join(root, "research", "scripts", "check_report.py"), d], root);
    return { status: run.status, out: run.stdout + run.stderr };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("a correct two-sided survey passes the report check", opts, () => {
  const { status, out } = check();
  assert.match(out, /REPORT_CHECK OK/, out);
  assert.equal(status, 0);
});

test("references: an older paper may not be numbered, a background line needs its mark, every numbered one is cited", opts, () => {
  const numberedOld = check({ md: report((t) => t.replace("12. Nguyen et al. (03/2026)", "12. Nguyen et al. (03/2019)")) });
  assert.match(numberedOld.out, /reference 12 \(2019\) is older than the window \(2026\)/);
  const unmarked = check({ md: report((t) => t.replace(" — làm nền\n", "\n")) });
  assert.match(unmarked.out, /background reference .* end its line with " — làm nền"/);
  const asked = check({ md: report((t) => t.replace(" — làm nền\n", " — làm nền, ngoại lệ theo yêu cầu của bạn\n")) });
  assert.match(asked.out, /REPORT_CHECK OK/, asked.out);
  const uncited = check({ md: report((t) => t.replace(`[study 12](${A(11)})`, "study 12")) });
  assert.match(uncited.out, /reference 12 is listed but never cited/);
  assert.equal(uncited.status, 1);
});

test("a date earlier than the paper's arXiv number fails, in the landscape table and in the references", opts, () => {
  const table = check({ md: report((t) => t.replace(`| [Diffusion LM study 1](${A(0)}) | 03/2026 |`, `| [Diffusion LM study 1](${A(0)}) | 2025 |`)) });
  assert.match(table.out, /is dated 2025 but its arXiv number dates from 03\/2026/);
  const ref = check({ md: report((t) => t.replace("1. Nguyen et al. (03/2026)", "1. Nguyen et al. (01/2026)")) });
  assert.match(ref.out, /is dated 1\/2026 but its arXiv number dates from 03\/2026/);
  const later = check({ md: report((t) => t.replace("1. Nguyen et al. (03/2026)", "1. Nguyen et al. (06/2026)")) });
  assert.match(later.out, /REPORT_CHECK OK/, "a journal version dated after the preprint is fine");
});

test("the report never shows a server path, a work file or script name, or an email address", opts, () => {
  for (const [leak, what] of [
    ["Bản nháp ở /home/bot/task-workspaces/t1/research/REPORT.md.", "a folder path on this server"],
    ["Số liệu lấy từ evidence.jsonl.", "a work file or script name"],
    ["Chạy check_report.py để kiểm.", "a work file or script name"],
    ["Gửi member@example.com bản này.", "an email address"],
  ]) {
    const run = check({ md: report((t) => t.replace("## Mức độ chắc chắn", `${leak}\n\n## Mức độ chắc chắn`)) });
    assert.match(run.out, new RegExp(`the report shows ${what}`), leak);
  }
  const link = check({ md: report((t) => t.replace("## Mức độ chắc chắn", "Mã nguồn: [repo](https://github.com/x/y/blob/main/train.py) và pass@1.\n\n## Mức độ chắc chắn")) });
  assert.match(link.out, /REPORT_CHECK OK/, "a file inside a link target or pass@k is not a leak");
});

test("one count, one number: read-in-full and reference counts agree across the report and with the list", opts, () => {
  const twice = check({ md: report((t) => t.replace("dựa trên 8 bài đọc toàn văn", "dựa trên 9 bài đọc toàn văn")) });
  assert.match(twice.out, /states 8 and 9 for the same count \(read in full\)/);
  const refs = check({ md: report((t) => t.replace("{{STAT: 12 | tài liệu tham khảo", "{{STAT: 23 | tài liệu tham khảo").replace("và 12 tài liệu tham khảo", "và 23 tài liệu tham khảo")) });
  assert.match(refs.out, /says 23 references but lists 12/);
  const ledger = check({ full: 7 });
  assert.match(ledger.out, /WARN the report says 8 read in full; evidence.jsonl has 7/);
  assert.match(ledger.out, /REPORT_CHECK OK/, "a ledger that moved on after delivery is a warning, not a failure");
});

test("a strengths-and-weaknesses question needs that table at the top; other questions do not", opts, () => {
  const noTable = report((t) => t.replace(/## Trả lời nhanh\n\n(\|.*\n)+/, "## Trả lời nhanh\n\nMô hình khuếch tán có cả điểm mạnh lẫn điểm yếu.\n"));
  assert.match(check({ md: noTable }).out, /the question asks for strengths and weaknesses: open with a strengths \| weaknesses table/);
  assert.match(check({ md: noTable, question: "Pros and cons of diffusion language models?" }).out, /open with a strengths \| weaknesses table/);
  assert.match(check({ md: noTable, question: "Tổng quan về mô hình ngôn ngữ khuếch tán năm 2026" }).out, /REPORT_CHECK OK/);
});

test("without a window in the brief, the window checks are skipped (reports from before 3.10.3)", opts, () => {
  const old = report((t) => t.replace(`12. Nguyen et al. (03/2026). [Diffusion LM study 12](${A(11)})`, "12. Nguyen et al. (03/2019). [Diffusion LM study 12](https://doi.org/10.1000/s12)")
    .replace(`[study 12](${A(11)})`, "[study 12](https://doi.org/10.1000/s12)").replace(" — làm nền\n", "\n"));
  const { root, d } = topic({ md: old });
  try {
    writeFileSync(join(d, "work", "brief.md"), "# Brief\n\nQuestion: Điểm mạnh và điểm yếu của mô hình ngôn ngữ khuếch tán?\n");
    const run = python([join(root, "research", "scripts", "check_report.py"), d], root);
    assert.match(run.stdout, /REPORT_CHECK OK/, run.stdout);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------------------------------------------------------
// fast.py: numbers and locators are checked against the text read; references split by window with their marks.

test("fast.py's topics: the window comes from work/plan.json and the question from work/question.txt", opts, () => {
  const old = report((t) => t.replace("12. Nguyen et al. (03/2026)", "12. Nguyen et al. (03/2019)").replace(/## Trả lời nhanh\n\n(\|.*\n)+/, "## Trả lời nhanh\n\nCó cả hai mặt.\n"));
  const { root, d } = topic({ md: old });
  try {
    rmSync(join(d, "work", "brief.md"));
    writeFileSync(join(d, "work", "plan.json"), JSON.stringify({ since: "2026-01-01" }));
    writeFileSync(join(d, "work", "question.txt"), "Ưu nhược điểm của mô hình ngôn ngữ khuếch tán?");
    const run = python([join(root, "research", "scripts", "check_report.py"), d], root);
    assert.match(run.stdout, /reference 12 \(2019\) is older than the window \(2026\)/);
    assert.match(run.stdout, /open with a strengths \| weaknesses table/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("fast.py drops a number the text does not contain and blanks a locator the text does not show", opts, () => {
  const text = "## 4 Experiments\nTABLE [Table 3: Accuracy on GSM8K] Model | GSM8K ;; Diffusion | 61.2\n\n## 4.2 Speed\nDecoding is 3.1x faster than the baseline in our tests.";
  const out = withScript("fast", ["MODEL_RE", "verify_claims"], {}, `
import json
e = {"claims": [{"claim": "faster", "quote": "Decoding is 3.1x faster than the baseline in our tests."}, {"claim": "made up", "quote": "This sentence is not in the text at all, really."}],
     "key_numbers": [{"value": "61.2", "metric": "GSM8K", "locator": "Table 3"},
        {"value": "61.2", "metric": "GSM8K", "locator": "Table 5"},
        {"value": "3.1x", "metric": "speed", "locator": "Section 4.2"},
        {"value": "71.0", "metric": "MATH", "locator": "Table 3"},
        {"value": "3.1x", "metric": "speed", "locator": "Results section"}]}
e = verify_claims(e, ${JSON.stringify(text)})
print(json.dumps({"claims": [c["claim"] for c in e["claims"]], "nums": [[n["value"], n["locator"]] for n in e["key_numbers"]]}))
`);
  assert.deepEqual(out.claims, ["faster"]);
  assert.deepEqual(out.nums, [["61.2", "Table 3"], ["61.2", ""], ["3.1x", "Section 4.2"], ["3.1x", ""]]);
});

test("references: only cited in-window sources are numbered, with first author and month; older ones get ' — làm nền'", opts, () => {
  const out = withScript("svlib", ["date_of", "in_window", "ref_line", "refs_md", "ref_entry"], {}, `
import json
cited = [{"id": "a", "title": "Fresh diffusion paper", "url": "https://arxiv.org/abs/2603.01001", "date": "2026-03-02", "authors": ["Lan Nguyen", "B. Tran"], "read_depth": "full"},
      {"id": "b", "title": "Older snippet paper", "url": "https://arxiv.org/abs/2405.01002", "date": "2024", "authors": [], "read_depth": "snippet"},
      {"id": "c", "title": "Masked LM", "url": "https://doi.org/10.1000/mlm", "date": "2018-10", "authors": ["J. Devlin"], "relation": "foundational"},
      {"id": "d", "title": "Asked-for classic", "url": "https://doi.org/10.1000/old", "date": "2019", "in_window": False, "requested_by_owner": "thêm bài 2019 này"},
      {"id": "e", "title": "A blog", "url": "https://example.org/post", "date": "2026-04", "source_type": "blog", "read_depth": "snippet"}]
md = refs_md(cited, "2026-01-01")
again = refs_md([ref_entry(l) for l in md.splitlines() if "](http" in l], "2026-01-01")  # edit.py rebuilds from the old lines
print(json.dumps({"refs": md, "again": again}))
`);
  const lines = out.refs.split("\n");
  assert.deepEqual(lines.filter((l) => /^\d+\. /.test(l)), ["1. Nguyen et al. (03/2026). [Fresh diffusion paper](https://arxiv.org/abs/2603.01001)",
    "2. (04/2026, blog). [A blog](https://example.org/post) (chỉ đọc tóm tắt)"]);
  assert.ok(lines.includes("- (2024). [Older snippet paper](https://arxiv.org/abs/2405.01002) — làm nền"), out.refs);
  assert.ok(lines.includes("- Devlin (10/2018). [Masked LM](https://doi.org/10.1000/mlm) — làm nền"), out.refs);
  assert.ok(lines.includes("- (2019). [Asked-for classic](https://doi.org/10.1000/old) — làm nền, ngoại lệ theo yêu cầu của bạn"), out.refs);
  assert.equal(out.again, out.refs, "an edit keeps the list, its numbering and its marks");
});

// ---------------------------------------------------------------------------------------------------------------
// search.py: Crossref rows with padded dates and authors; peer reviews and other non-paper records dropped.

test("search.py pads Crossref dates, keeps authors, and drops peer reviews and other non-paper records", opts, () => {
  const out = withScript("search", ["TODAY", "NOT_PAPERS", "crossref_date", "crossref_row"], {}, `
import json
rows = [crossref_row(w, "diffusion language model") for w in [
  {"DOI": "10.1/a", "title": ["Diffusion LMs"], "type": "journal-article", "issued": {"date-parts": [[2026, 3]]}, "author": [{"given": "Lan", "family": "Nguyen"}]},
  {"DOI": "10.1/b", "title": ["Review of: Diffusion LMs"], "type": "peer-review", "issued": {"date-parts": [[2026, 4, 2]]}},
  {"DOI": "10.1/d", "title": ["Online first"], "type": "journal-article", "published-online": {"date-parts": [[2026, 2, 7]]}, "issued": {"date-parts": [[2026]]}},
  {"DOI": "10.1/e", "title": ["Figure 2"], "type": "component", "issued": {"date-parts": [[2026, 1]]}}]]
print(json.dumps(rows))
`);
  assert.deepEqual(out.map((r) => r && [r.date, r.authors]), [["2026-03", ["Lan Nguyen"]], null, ["2026-02-07", []], null]);
});

// ---------------------------------------------------------------------------------------------------------------
// QA 3.13.0 K1: a rewrite pass turned a table row into prose and left the next row without its leading pipe; the check passed.

const BROKEN = `## Các cách làm chính
| Cách làm | Ý tưởng | Công trình tiêu biểu | Kết quả tốt nhất |
|---|---|---|---|
| Mamba | Thay attention bằng Mamba | [Scalable Neural Decoders](https://arxiv.org/abs/2510.22724) | ngang Transformer |
Bộ GNN học trên mô hình lỗi phát hiện (DEM), không phụ thuộc mã: lợi thế về độ chính xác tăng theo kích thước mã.
Belief propagation (BP) nơ-ron | Xử lý trên đồ thị Tanner | [Astra](https://arxiv.org/abs/2408.07038) | tốt hơn BP-OSD |
| Khuếch tán | Masked diffusion | [Decoding qLDPC with diffusion](https://arxiv.org/abs/2509.22347) | tốt trên mã BB |
`;

test("a broken table fails the check; fast.py's rewrites keep rows whole and its last pass repairs what slipped through", opts, () => {
  const bad = check({ md: report((t) => t.replace("## Mức độ chắc chắn", BROKEN + "\n## Mức độ chắc chắn")) });
  assert.match(bad.out, /the table under "\| Cách làm .*" is broken at "Bộ GNN học/);
  const cells = check({ md: report((t) => t.replace("| tốc độ | chất lượng ở quy mô lớn |", "| tốc độ | chất lượng | thừa một ô |")) });
  assert.match(cells.out, /a table row has 3 cells where its header has 2/);
  const out = withScript("svlib", ["SEP", "ncells", "fix_tables", "put"], {}, `
import json
fixed = fix_tables(${JSON.stringify(BROKEN)})
t = "| a | b | c |\\n|---|---|---|\\n| x | y | z |\\n- Bullet one [s](http://u).\\n"
print(json.dumps({"fixed": fixed, "row_to_prose": put(t, "| x | y | z |", "x and y, then z"), "row_lost_cell": put(t, "| x | y | z |", "| x2 | y2 |"),
                  "cell": put(t, "y", "y2\\nmore"), "bullet": put(t, "- Bullet one [s](http://u).", "Bullet rewritten [s](http://u).")}))`);
  const rows = out.fixed.split("\n").filter((l) => l.startsWith("|"));
  assert.equal(rows.length, 5, out.fixed);
  assert.ok(rows.every((r) => r.split("|").length === 6), out.fixed);
  assert.match(out.fixed, /\| Belief propagation \(BP\) nơ-ron \| Xử lý trên đồ thị Tanner \|/);
  assert.match(out.fixed, /\| tốt trên mã BB \|\n\nBộ GNN học/, "the stray sentence moves below the table");
  const t = "| a | b | c |\n|---|---|---|\n| x | y | z |\n- Bullet one [s](http://u).\n";
  assert.equal(out.row_to_prose, t, "a row is never rewritten into prose");
  assert.equal(out.row_lost_cell, t, "a row keeps its cells");
  assert.match(out.cell, /^\| x \| y2 more \| z \|$/m, "a rewrite inside a cell stays on one line");
  assert.match(out.bullet, /^- Bullet rewritten/m, "a list item keeps its marker");
});

test("a numbered reference with an arXiv number never shows (n.d.): the date comes from the number, else the check fails", opts, () => {
  const nd = check({ md: report((t) => t.replace("1. Nguyen et al. (03/2026).", "1. Nguyen et al. (n.d.).")) });
  assert.match(nd.out, /reference "1\. Nguyen et al\. \(n\.d\.\)\. \[Diffusion LM study 1\]" has no date although its arXiv number gives one/);
  const out = withScript("svlib", ["date_of", "in_window", "ref_line", "refs_md"], {}, `
import json
print(json.dumps(refs_md([{"title": "PyMatching", "url": "https://arxiv.org/abs/2105.13082", "date": "", "authors": ["O. Higgott"], "read_depth": "full"},
                          {"title": "CryoZip", "url": "https://arxiv.org/abs/2606.30805", "date": None, "read_depth": "full"}], "2025-01-01")))`);
  assert.match(out, /^1\. \(06\/2026\)\. \[CryoZip\]/m);
  assert.match(out, /^- Higgott \(05\/2021\)\. \[PyMatching\]\(https:\/\/arxiv\.org\/abs\/2105\.13082\) — làm nền$/m, "a 2021 paper is background, not numbered");
  const sb = withScript("svlib", ["date_of", "in_window", "ref_line", "refs_md"], {}, `
import json
print(json.dumps(refs_md([{"title": "Sparse Blossom", "url": "https://doi.org/10.22331/q-2025-01-20-1600", "date": "2025", "relation": "foundational", "in_window": True},
                          {"title": "Stim", "url": "https://doi.org/10.22331/q-2021-07-06-497", "date": "2021", "relation": "foundational", "in_window": False}], "2025-01-01")))`);
  assert.match(sb, /^1\. \(2025\)\. \[Sparse Blossom\]/m, "a foundation whose record is dated inside the window is numbered");
  assert.match(sb, /^- \(2021\)\. \[Stim\].* — làm nền$/m);
});

// ---------------------------------------------------------------------------------------------------------------
// QA run 3: the reference list a hand repair left (numbers 20 -> 22, a 2022 work numbered under a made-up name).

test("rs.py fix repairs a reference list mechanically: older works to the background, numbers 1..n, nothing renamed", opts, () => {
  const broken = report((t) => t.replace("12. Nguyen et al. (03/2026). [Diffusion LM study 12]", "14. Nguyen et al. (03/2026). [Diffusion LM study 12]")
    .replace("## Mức độ chắc chắn", "Matching là mốc ([bài nền 2022](https://doi.org/10.1145/3505637)).\n\n## Mức độ chắc chắn")
    .replace("\n\n**Nền tảng", "\n13. (n.d., web). [bài nền 2022](https://doi.org/10.1145/3505637)\n\n**Nền tảng"));
  const { root, d } = topic({ md: broken });
  try {
    const scripts = join(root, "research", "scripts");
    writeFileSync(join(scripts, "svlib.py"), script("svlib")); writeFileSync(join(scripts, "rs.py"), script("rs")); writeFileSync(join(scripts, "build_html.py"), script("build"));
    const before = python([join(scripts, "check_report.py"), d], root).stdout;
    assert.match(before, /reference numbers are not 1\.\.13 in order \(after 11 comes 14\)/, before);
    const fix = python([join(scripts, "rs.py"), "fix", d], root).stdout;
    assert.match(fix, /REPAIRED .*rebuilt the reference list/, fix);
    assert.match(fix, /REPORT_CHECK OK/, fix);
    const md = readFileSync(join(d, "REPORT.md"), "utf8");
    assert.match(md, /^12\. Nguyen et al\. \(03\/2026\)\. \[Diffusion LM study 12\]/m);
    assert.match(md, /^- \(n\.d\., web\)\. \[bài nền 2022\]\(https:\/\/doi\.org\/10\.1145\/3505637\) — làm nền$/m, "kept as written, moved by its year, never renamed");
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("the passages around an idea's mechanism are found in a source's full text (AQ2, arXiv 2512.07737)", opts, () => {
  const aq2 = "Furthermore, we introduce two key techniques to stabilize and accelerate learning: a novel auxiliary loss that tasks the network with predicting an idealized, noise-free readout of the logical observable, and a random input dropout method. Details of the network architecture and training process are described in Methods. 3.3 Decoding at scale AQ2 achieves near-optimal accuracy on the surface code up to code distance 23. A.3.3 Intermediate data When simulating data, we have some privileged information about quantum states. We use this privileged information to provide the model with some auxiliary labels at each experiment step.";
  const out = withScript("fast", ["term_hit", "passages"], {}, `
import json
print(json.dumps({"hit": passages(${JSON.stringify(aq2)}, ["auxiliary loss", "intermediate labels", "multi-task"]), "miss": passages("We decode with matching only.", ["auxiliary loss"])}))`);
  assert.ok(out.hit.length >= 2, JSON.stringify(out.hit));
  assert.match(out.hit[0], /novel auxiliary loss/);
  assert.ok(out.hit.some((p) => /auxiliary labels at each experiment step/.test(p)), "the appendix sentence that gives auxiliary labels at each step is found too");
  assert.deepEqual(out.miss, []);
});

test("the owner's reply: a clean draft is kept; one that names files or leaks an English line is rebuilt from the report", opts, () => {
  const out = withScript("svlib", ["VI", "LEAK", "ABSENT", "_norm_sent", "reply_mismatch", "owner_reply"], {}, `
import json, re
md = "# T\\n\\n## Tóm tắt\\n\\nBộ giải mã nơ-ron chính xác hơn. Nên thử trên chip lớn. Câu thứ ba.\\n\\n| a | b |\\n|---|---|\\n\\n> **Khuyến nghị:** làm [hướng 1](https://x.org) trước.\\n"
good = "Bộ giải mã nơ-ron chính xác hơn.\\nNên làm hướng 1 trước.\\nBáo cáo đầy đủ ở tệp đính kèm."
print(json.dumps([owner_reply(good, md), owner_reply("Fix the one FAIL.\\nĐã xong.\\nXem REPORT.html.", md), owner_reply("\\n".join(["Dòng"] * 12), md),
                  owner_reply("Nên đo ở d=13 đến d=19.\\nBáo cáo đầy đủ ở tệp đính kèm.", md + "\\nĐo ở d=11–17.\\n"),
                  owner_reply("Bộ giải mã nơ-ron chính xác hơn, d=11 đến d=15.\\nCông trình gần nhất: FPGA decoder.\\nBáo cáo đầy đủ ở tệp đính kèm.", md + "\\nĐo ở d=11–17.\\n", [], ["Rapids", "Micro Blossom"])]))`);
  assert.equal(out[0], "Bộ giải mã nơ-ron chính xác hơn.\nNên làm hướng 1 trước.\nBáo cáo đầy đủ ở tệp đính kèm.\n");
  for (const r of out.slice(1, 4)) {  // QA run 5 (TB-new-7): a reply with d=19, which the report (d=11–17) does not state, is rebuilt too
    assert.equal(r, "Bộ giải mã nơ-ron chính xác hơn. Nên thử trên chip lớn.\nNên làm trước: làm hướng 1 trước.\nBáo cáo đầy đủ ở tệp đính kèm.\n");
  }
  assert.equal(out[4], "Bộ giải mã nơ-ron chính xác hơn, d=11 đến d=15.\nCông trình gần nhất: Rapids, Micro Blossom.\nBáo cáo đầy đủ ở tệp đính kèm.\n", "the closest work is the report's own");
});

test("a 'no source does X' sentence in the summary, the recommendation or the reply must have been checked against the evidence", opts, () => {
  const md = report((t) => t.replace("Mô hình khuếch tán sinh song song và sửa được chỗ sai", "Mô hình khuếch tán sinh song song; chưa nguồn nào đo nó trên mã nguồn"));
  const { root, d } = topic({ md });
  try {
    const run = () => python([join(root, "research", "scripts", "check_report.py"), d], root).stdout;
    assert.match(run(), /REPORT_CHECK OK/, "a report fast.py did not write keeps no record and is not held to it");
    writeFileSync(join(d, "work", "absence_checked.json"), "[]");
    assert.match(run(), /says no source does something but was not checked against the evidence/);
    writeFileSync(join(d, "work", "absence_checked.json"), JSON.stringify(["Mô hình khuếch tán sinh song song; chưa nguồn nào đo nó trên mã nguồn, nhưng vẫn chậm hơn khi cần nhiều bước khử nhiễu."]));
    assert.match(run(), /REPORT_CHECK OK/);
    writeFileSync(join(d, "work", "reply.md"), "Chưa ai làm điều này.\n");
    assert.match(run(), /"Chưa ai làm điều này" says no source does something/);
    // QA run 5 (TB-new-6): fast.py v18 also checks the research directions and "chỉ nêu / chưa nêu" sentences; its record says so
    writeFileSync(join(d, "work", "reply.md"), "");
    const dir_ = (t) => writeFileSync(join(d, "REPORT.md"), md.replace(/\n## Tài liệu tham khảo/, "\n## Hướng làm mới\n\n### Đo độ trễ đuôi\n\n**Vấn đề:** " + t + "\n\n## Tài liệu tham khảo"));
    dir_("Các báo cáo chỉ nêu thời gian trung bình mỗi vòng, chưa nêu độ trễ đuôi.");
    assert.match(run(), /REPORT_CHECK OK/, "a v17 record covers the summary only");
    writeFileSync(join(d, "work", "absence_checked.json"), JSON.stringify({ scope: "directions", checked: ["Mô hình khuếch tán sinh song song; chưa nguồn nào đo nó trên mã nguồn, nhưng vẫn chậm hơn khi cần nhiều bước khử nhiễu."] }));
    assert.match(run(), /"Vấn đề: Các báo cáo chỉ nêu thời gian trung bình mỗi vòng, chưa nêu độ trễ đuôi" says no source does something but was not checked/);
    writeFileSync(join(d, "work", "absence_checked.json"), JSON.stringify({ scope: "directions", checked: ["Mô hình khuếch tán sinh song song; chưa nguồn nào đo nó trên mã nguồn, nhưng vẫn chậm hơn khi cần nhiều bước khử nhiễu.", "**Vấn đề:** Các báo cáo chỉ nêu thời gian trung bình mỗi vòng, chưa nêu độ trễ đuôi."] }));
    assert.match(run(), /REPORT_CHECK OK/, "checked by fast.py: it passes");
    // QA 3.13.5 dev: "checked" only meant "sent to the model". The direction's closest work already does its core mechanism
    // (ideas.json does_mechanism, Rapids reports the 99%/99.9% percentiles): a sentence denying it without naming it FAILs
    const RAP = "https://arxiv.org/pdf/2611.26447";
    const ideas = (dm) => writeFileSync(join(d, "work", "ideas.json"), JSON.stringify({ picked: [{ title: "Đo độ trễ đuôi", prior_art: { closest: [
      { title: "Scaling classical hardware for accurate real-time quantum error correction (Rapids)", url: RAP, shares: "streaming decoder, backlog", differs: "reports median, 99% and 99.9% cost", does_mechanism: dm },
      { title: "CUDA-Q QEC 0.6", url: "https://nvidia.github.io/cudaq-qec-0.6/", shares: "GPU per-round latency", differs: "average only" }] } }] }));
    const rec = (...s) => writeFileSync(join(d, "work", "absence_checked.json"), JSON.stringify({ scope: "directions", checked: ["Mô hình khuếch tán sinh song song; chưa nguồn nào đo nó trên mã nguồn, nhưng vẫn chậm hơn khi cần nhiều bước khử nhiễu.", ...s] }));
    ideas(true);
    assert.match(run(), /^- "Vấn đề: Các báo cáo chỉ nêu thời gian trung bình mỗi vòng, chưa nêu độ trễ đuôi" \(research direction 1\) says no source does something, but its closest work Scaling classical hardware for accurate real-time quantum er already does the core mechanism/m, "checked, yet it denies what the closest work does");
    ideas("True");  // ideas.json written by an older fast.py keeps the flag as a string
    assert.match(run(), /\(research direction 1\) says no source does something/);
    ideas(false);
    assert.match(run(), /REPORT_CHECK OK/, "no closest work does the mechanism: the model's answer stands");
    ideas(true);
    for (const ok of ["[Rapids](" + RAP + ") đã báo cáo phân vị 99% và 99,9%; còn thiếu tỉ lệ lỡ hạn của bộ giải mã nơ-ron.",
                      "Rapids chỉ nêu phân vị cho Relay, chưa đo bộ giải mã nơ-ron trên GPU.",
                      "[CUDA-Q QEC 0.6](https://nvidia.github.io/cudaq-qec-0.6/) chỉ nêu thời gian trung bình mỗi vòng."]) {
      dir_(ok); rec(ok);
      assert.match(run(), /REPORT_CHECK OK/, ok);
    }
    const bad = "[CUDA-Q QEC 0.6](https://nvidia.github.io/cudaq-qec-0.6/) chỉ nêu thời gian trung bình; chưa nguồn nào đo độ trễ đuôi.";
    dir_(bad); rec(bad);
    assert.match(run(), /\(research direction 1\) says no source does something, but its closest work/, "a linked source does not excuse 'no source does it'");
    // QA 3.13.6 (M1): plan, risk and data sentences use the same words but deny nothing about prior work; the gate leaves them alone
    for (const plan of ["Độ trễ đuôi quan trọng.\n- Chỉ đo ở d=11 trước, rồi mở rộng lên d=13 và 17.",
                        "Độ trễ đuôi quan trọng. **Rủi ro:** Bản chạy trên phần cứng thật chưa đo được ở d>7.",
                        "Dữ liệu Willow công bố không nêu dấu thời gian từng vòng, nên phải dựng lại.",
                        "Độ trễ đuôi quan trọng.\n**Thí nghiệm đầu tiên:** Bước đầu chỉ báo cáo p99 và p99,9."]) {
      dir_(plan); rec(...plan.split("\n").map((l) => l.replace(/^- /, "")), "Chỉ đo ở d=11 trước, rồi mở rộng lên d=13 và 17.", "Bản chạy trên phần cứng thật chưa đo được ở d>7.", "Bước đầu chỉ báo cáo p99 và p99,9.");
      assert.doesNotMatch(run(), /already does the core mechanism/, plan);
    }
    // the document-subject sentences of QA runs 3 and 5 are still caught
    for (const doc of ["Các bài báo chỉ nêu độ trễ trung bình hoặc số phép tính (FLOP), nên chưa biết lỗi logic thật khi thời gian giải mã lúc nhanh lúc chậm.",
                       "Các bài báo chỉ báo cáo trên từng họ mạch cố định, nên trong các nguồn đã đọc, chưa thấy nghiên cứu nào đo được mức suy giảm khi gặp phép toán mới."]) {
      dir_(doc); rec(doc);
      assert.match(run(), /\(research direction 1\) says no source does something, but its closest work/, doc);
    }
    dir_("Các báo cáo chỉ nêu thời gian trung bình mỗi vòng, chưa nêu độ trễ đuôi.");
    writeFileSync(join(d, "work", "absence_checked.json"), JSON.stringify(["Mô hình khuếch tán sinh song song; chưa nguồn nào đo nó trên mã nguồn, nhưng vẫn chậm hơn khi cần nhiều bước khử nhiễu."]));
    assert.match(run(), /REPORT_CHECK OK/, "a v17 record (topic written before 3.13.5) is not held to the gate");
  } finally { rmSync(root, { recursive: true, force: true }); }
  const out = withScript("svlib", ["VI", "LEAK", "ABSENT", "_norm_sent", "owner_reply", "tidy", "fix_tables", "SEP", "ncells"], {}, `
import json
md = "# T\\n\\n## Tóm tắt\\n\\nCâu trả lời. Đã kiểm.\\n\\n## Khác\\n"
print(json.dumps({"reply": owner_reply("Chưa nguồn nào làm X.\\nBáo cáo đầy đủ ở tệp đính kèm.", md, []),
                  "tidy": tidy("Xem [arXiv 2604.08358] và arXiv:2610.03869 cùng [arXiv 2601.16123](https://arxiv.org/abs/2601.16123).")}))`);
  assert.doesNotMatch(out.reply, /Chưa nguồn nào/, "an unchecked absence sentence in the reply is replaced");
  assert.equal(out.tidy, "Xem [arXiv 2604.08358](https://arxiv.org/abs/2604.08358) và [arXiv 2610.03869](https://arxiv.org/abs/2610.03869) cùng [arXiv 2601.16123](https://arxiv.org/abs/2601.16123).");
});

// QA 3.13.6 (L2): fast.py rewrites the report with svlib.dir_gate, check_report.py FAILs it with its own copy of the gate.
// Both must read "only / not yet reported" the same way, and fast's half must leave plan, risk and data sentences alone.
test("the closest-work gate: one ABSENT_DOC in every copy, and svlib.dir_gate replaces only document claims (QA 3.13.6 M1/L1/L2)", opts, () => {
  const line = (t, what) => { const m = t.match(/^ *ABSENT_DOC = re\.compile\((r"[^\n]*")\)/m); assert.ok(m, `no ABSENT_DOC in ${what}`); return m[1]; };
  const yaml = readFileSync(join(dir, "worker.yaml"), "utf8");
  const seeded = (p) => yaml.split(`  - path: research/scripts/${p}\n`)[1].split("\n  - path: ")[0];
  const copies = { "svlib (skill)": line(script("svlib"), "svlib"), "check (skill)": line(script("check"), "check"),
                   "svlib (worker.yaml)": line(seeded("svlib.py"), "worker.yaml svlib"), "check (worker.yaml)": line(seeded("check_report.py"), "worker.yaml check") };
  for (const [k, v] of Object.entries(copies)) assert.equal(v, copies["svlib (skill)"], `${k} differs from svlib's ABSENT_DOC`);
  const tmp = mkdtempSync(join(tmpdir(), "surveyor-gate-"));
  try {
    writeFileSync(join(tmp, "svlib.py"), script("svlib"));
    writeFileSync(join(tmp, "check_report.py"), script("check"));
    writeFileSync(join(tmp, "case.py"), String.raw`
import json, re, sys
sys.path.insert(0, "."); import svlib
chk = open("check_report.py", encoding="utf-8").read()
pat = lambda n: re.search(r"(?m)^" + n + r" = re\.compile\((r\"[^\n]*\")\)", chk).group(1)
same = {"ABSENT_GEN": eval(pat("ABSENT")) == svlib.ABSENT_GEN.pattern, "ABSENT_DOC": eval(pat("ABSENT_DOC")) == svlib.ABSENT_DOC.pattern}
RAP = "https://arxiv.org/pdf/2611.26447"
IDEAS = [{"title": "Đo độ trễ đuôi", "prior_art": {"closest": [{"title": "Scaling classical hardware for accurate real-time quantum error correction (Rapids)", "url": RAP, "does_mechanism": True}]}}]
def hit(s): return [x for x, k, dm in svlib.dir_gate("## Hướng làm mới\n\n### Đo độ trễ đuôi\n\n**Vấn đề:** Độ trễ đuôi quan trọng.\n" + s + "\n\n## Điều chưa chắc\n", IDEAS)]
CASES = {
 "P1": "**Rủi ro:** Các báo cáo chỉ nêu thời gian trung bình mỗi vòng, chưa nêu độ trễ đuôi (các vòng chậm hiếm gặp) và hậu quả khi lỡ hạn.",
 "R3a": "**Rủi ro:** Các bài báo chỉ nêu độ trễ trung bình hoặc số phép tính (FLOP), nên chưa biết lỗi logic thật.",
 "R3b": "**Rủi ro:** Các bài báo chỉ báo cáo trên từng họ mạch cố định, nên còn thiếu phép toán mới.",
 "E1": "**Rủi ro:** Các bài báo về giải mã nơ-ron thời gian thực trên GPU và FPGA gần đây chỉ nêu thời gian trung bình.",
 "E2": "**Rủi ro:** Các nghiên cứu hiện có chưa đo độ trễ đuôi.",
 "E9": "**Rủi ro:** Tài liệu công bố không nêu độ trễ đuôi.",
 "F1": "- Chỉ đo ở d=11 trước, rồi mở rộng lên d=13 và 17.",
 "F2": "**Rủi ro:** Bản chạy trên phần cứng thật chưa đo được ở d>7.",
 "F3": "**Rủi ro:** Dữ liệu Willow công bố không nêu dấu thời gian từng vòng, nên phải dựng lại.",
 "F4": "**Thí nghiệm đầu tiên:** Bước đầu chỉ báo cáo p99 và p99,9.",
 "E4": "**Rủi ro:** Bài toán này chưa đo được trên phần cứng thật, nên bước đầu dùng mô phỏng.",
 "E5": "**Rủi ro:** Nghiên cứu này chỉ đo ở d=11 trước để giới hạn chi phí.",
 "E6": "**Rủi ro:** Nguồn nhiễu tương quan chưa đo được trên chip thật.",
 "E6b": "**Rủi ro:** Các nguồn nhiễu tương quan chưa đo được trên chip thật.",
 "E7": "**Thí nghiệm đầu tiên:** Báo cáo kết quả theo từng d, bước đầu chỉ đo d=11."}
print(json.dumps({"same": same, "hits": {k: len(hit(v)) for k, v in CASES.items()}}))
`);
    const r = python(["case.py"], tmp);
    assert.equal(r.status, 0, r.stderr);
    const o = JSON.parse(r.stdout.trim().split("\n").pop());
    assert.deepEqual(o.same, { ABSENT_GEN: true, ABSENT_DOC: true }, "check_report.py's gate patterns are svlib's");
    for (const k of ["P1", "R3a", "R3b", "E1", "E2", "E9"]) assert.equal(o.hits[k], 1, `${k}: a claim about the literature is replaced`);
    for (const k of ["F1", "F2", "F3", "F4", "E4", "E5", "E6", "E6b", "E7"]) assert.equal(o.hits[k], 0, `${k}: a plan, risk or data sentence is left alone`);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});
