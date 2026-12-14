---
name: surveyor-scripts-v2
title: Surveyor folder manager, pipeline and edit scripts
description: The exact source of research/scripts/rs.py, fast.py, edit.py, audit.py and figdoc.txt. Read only when one is missing or its first line is not the expected version; never read during a heartbeat beat.
triggers: rs.py missing, install rs.py, surveyor scripts, edit.py missing, fast.py missing
tags: research, scripts
license: MIT
author: QACI Duo
---

# Surveyor folder manager script (rs.py)

Save the block below exactly as written to `research/scripts/rs.py` (create the folder), then run `python3 research/scripts/rs.py doctor`. Never edit it by hand; a newer skill version replaces it whole. Commands are listed at the top of the file.

```python
# surveyor-script rs v28 — folder manager and proactive heartbeat for research/ (settings: research/heartbeat.md).
# Root = the research/ folder this script lives under. Commands:
#   doctor                                  which shared scripts are missing or outdated
#   find "<words>"                          existing topics that match (reuse one instead of a new id)
#   open <topic> --thread T --question Q    claim a topic for this thread: TOPIC_DIR, ARCHIVED or BUSY
#   start <topic> --thread T --question Q [--since YYYY-MM-DD]   the fast path in one command: doctor, open, run (nothing else)
#   run <TOPIC_DIR> "<question>" [YYYY-MM-DD]   start fast.py detached (log: work/job.log) and wait up to 9 minutes for it
#   edit <TOPIC_DIR> "<request>"            the same for edit.py (a steer or deep dive runs a whole survey)
#   wait <TOPIC_DIR>                        wait up to 9 more minutes; each prints the job's result lines, or JOB_RUNNING
#   fix <TOPIC_DIR>                         after REPORT_CHECK FAIL: repair references and tables, rebuild and check again
#   install <skills-dir>                    save every script block of the skills into research/scripts (no temp file)
#   close <topic> --thread T                after delivery: score quality, prune work files, release lock, rebuild INDEX
#   backlog <topic> add --type K --gain 1-5 --cost MIN --note "..."     record one concrete improvement
#   backlog <topic> done <id> --result "..." --improved yes|no          record what an improvement achieved
#   backlog <topic> list                    open items, best first
#   watch <topic> on|off                    proactive heartbeat for this topic (on by default after delivery)
#   heartbeat init --watch|armed|show       heartbeat.md from the template (only for a requested watch) / the trigger exists / settings
#   quality <topic>                         recompute the topic's measured quality
#   tick                                    one heartbeat beat: NOTHING NEW, or WORK lines (code decides, the model acts)
#   gc                                      storage hygiene: versions, full texts, logs, size cap
#   index                                   rebuild INDEX.md
import datetime as dt, json, os, re, shutil, subprocess, sys, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPTS = os.path.join(ROOT, "scripts")
EXPECTED = {"search.py": "search v9", "fetch.py": "fetch v6", "fig.py": "fig v10", "build_html.py": "build v11", "check_report.py": "check v17", "fast.py": "fast v23", "edit.py": "edit v5", "audit.py": "audit v2", "svlib.py": "svlib v13", "quick.py": "quick v2"}
STALL_MIN = 25               # an in-progress run with no file change in its topic folder for this long is stalled
LOCK_STALE_MIN = 45          # a lock this old with no progress belongs to a dead run
KEEP_WORK = {"evidence.jsonl", "ideas.jsonl", "decisions.md", "field_map.md", "search_log.md", "review.md", "queries.txt",
             "anchors.txt", "idea_queries.txt", "backlog.jsonl", "check.txt", "new_items.jsonl",
             # what edit.py, a deep dive and check_report.py read back after delivery (fast.py v10+)
             "claims.jsonl", "plan.json", "plan.md", "question.txt", "audience.txt", "mode.txt", "key_works.txt", "prior_art.md",
             "ideas.json", "synthesis.json", "gaps.json", "citation_audit.json", "audit_state.json",
             "graph.json", "facets.json",  # the evidence graph and its facets: graph-update and the page rebuild read them
             "timing.json", "job.log", "job.exit", "reply.md", "estimate.json", "absence_checked.json", "fulltext_idea"}  # what the last run took and cost, and its log
HB_TEMPLATE = """---
schema_version: 1
enabled: true
schedule: "0 */2 * * *"
slow_schedule: "0 9 * * *"
idle_days_before_slow: 3
quiet_hours: { start: "23:00", end: "07:00" }
max_model_runs_per_day: 2
stall_minutes: 25
scoop: { enabled: true, every: "1d" }
improve: { enabled: true, every: "1d", window: "08:00-22:00", max_item_minutes: 15, stop_after_flat: 3 }
scan: { enabled: true, every: "7d" }
storage: { cap_mb: 300, keep_full_versions: 3 }
---
# Heartbeat

Every beat costs one AI turn (~40k tokens) even when nothing is due, so beats run only at `schedule` (cron, owner's timezone) and drop to `slow_schedule` after `idle_days_before_slow` quiet days; quiet hours below only hold back optional work.
Built in, no checklist line needed: stalled runs, sources down, scoop of the recommended idea (papers, code, datasets, products),
one backlog improvement per beat, a weekly scan of new papers/code/datasets/products/challenges, storage clean-up.
Add a line below only when all three hold: it repeats; it can be checked from facts without asking the owner; missing it by hours costs something.
Syntax: `- id: <name> | every: <1h|1d|7d> | window: HH:MM-HH:MM | notify: silent|owner | do: <what>` (never shorter than 1h).
A date the owner gave: `- id: <name> | deadline: YYYY-MM-DD | topic: <topic-id> | do: <what>` (reminders 14, 7, 2 and 1 days before).

## The owner's checklist
"""
HB_DEFAULTS = {"enabled": True, "schedule": "0 */2 * * *", "slow_schedule": "0 9 * * *", "idle_days_before_slow": 3, "quiet_hours": {"start": "23:00", "end": "07:00"}, "max_model_runs_per_day": 2,
               "stall_minutes": 25, "scoop": {"enabled": True, "every": "1d"},
               "improve": {"enabled": True, "every": "1d", "window": "08:00-22:00", "max_item_minutes": 15, "stop_after_flat": 3},
               "scan": {"enabled": True, "every": "7d"}, "storage": {"cap_mb": 300, "keep_full_versions": 3}}
def every_min(v):
    m = re.fullmatch(r"(\d+)\s*([mhd])", str(v or "").strip())
    return int(m.group(1)) * {"m": 1, "h": 60, "d": 1440}[m.group(2)] if m else None
def yaml_val(v):
    v = v.strip()
    if v.startswith("{") and v.endswith("}"):
        return {k.strip(): yaml_val(x) for k, x in (part.split(":", 1) for part in re.split(r",\s*(?=\w+\s*:)", v[1:-1]) if ":" in part)}
    if v.startswith("[") and v.endswith("]"): return [yaml_val(x) for x in v[1:-1].split(",") if x.strip()]
    if v in ("true", "false"): return v == "true"
    if re.fullmatch(r"-?\d+", v): return int(v)
    return v.strip('"\'')
def hb():
    """research/heartbeat.md: YAML header (settings) + the owner's checklist. A missing file means the defaults."""
    p = os.path.join(ROOT, "heartbeat.md")
    text = open(p, encoding="utf-8").read() if os.path.exists(p) else HB_TEMPLATE
    m = re.match(r"^---\n(.*?)\n---\n(.*)$", text, re.S)
    out = json.loads(json.dumps(HB_DEFAULTS)); out.update(items=[], problems=[])
    for line in (m.group(1) if m else "").splitlines():
        if ":" not in line or line.lstrip().startswith("#"): continue
        k, v = line.split(":", 1); k = k.strip(); v = yaml_val(v)
        if k == "schema_version": continue
        if k not in HB_DEFAULTS: out["problems"].append(f"unknown key ignored: {k}"); continue
        out[k] = {**out[k], **v} if isinstance(out[k], dict) and isinstance(v, dict) else v
    for line in (m.group(2) if m else "").splitlines():
        it = re.match(r"^\s*-\s*(?:\[[ xX]\]\s*)?(id:\s*.+)$", line)
        if not it: continue
        item = {k.strip(): v.strip() for k, v in (part.split(":", 1) for part in re.split(r"\s\|\s", it.group(1)) if ":" in part)}
        if item.get("every") and (every_min(item["every"]) or 0) < 60: out["problems"].append(f"{item.get('id')}: every must be 1h or longer")
        elif item.get("deadline") and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", item["deadline"]): out["problems"].append(f"{item.get('id')}: deadline must be YYYY-MM-DD")
        elif not item.get("every") and not item.get("deadline"): out["problems"].append(f"{item.get('id')}: needs every or deadline")
        else: out["items"].append(item)
    return out
def hb_state(update=None):
    p = os.path.join(ROOT, ".heartbeat-state.json"); st = rd(p, {}) or {}
    if update is not None: st.update(update); wr(p, st)
    return st
def in_window(win):
    if not win or "-" not in str(win): return True
    a, b = str(win).split("-"); hm = now().strftime("%H:%M")
    return (a <= hm < b) if a <= b else (hm >= a or hm < b)
now = lambda: dt.datetime.now().astimezone()
iso = lambda t: t.isoformat(timespec="seconds")
def tid_ok(t): return bool(re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+){1,5}", t or ""))
def rd(p, default=None):
    try:
        with open(p, encoding="utf-8") as f: return json.load(f)
    except Exception: return default
def wr(p, obj):
    tmp = p + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f: json.dump(obj, f, ensure_ascii=False, indent=2)
    os.replace(tmp, p)  # atomic: another thread never reads half a file
def jl(p):
    out = []
    if os.path.exists(p):
        for line in open(p, encoding="utf-8"):
            try: out.append(json.loads(line))
            except Exception: pass
    return out
def wjl(p, rows):
    tmp = p + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        for r in rows: f.write(json.dumps(r, ensure_ascii=False) + "\n")
    os.replace(tmp, p)
def size(p): return sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(p) for f in fs if os.path.exists(os.path.join(r, f))) if os.path.isdir(p) else (os.path.getsize(p) if os.path.exists(p) else 0)
def rm(p): shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
def topics():
    for n in sorted(os.listdir(ROOT)):
        d = os.path.join(ROOT, n)
        if n != "scripts" and os.path.isdir(d) and not n.startswith("."): yield n, d
def st_of(d): return rd(os.path.join(d, "state.json"), {}) or {}
def mins_since(p_or_iso):
    if not p_or_iso: return 1e9
    t = os.path.getmtime(p_or_iso) if os.path.exists(str(p_or_iso)) else dt.datetime.fromisoformat(p_or_iso).timestamp()
    return (now().timestamp() - t) / 60
def last_activity(d):
    # minutes since ANY file in the topic changed (ignores versions/); the bot need not update progress.json
    ts = [os.path.getmtime(os.path.join(r, f)) for r, ds, fs in os.walk(d) if "versions" not in r.split(os.sep) for f in fs]
    return (time.time() - max(ts)) / 60 if ts else 1e9
def lock_state(d):
    lk = rd(os.path.join(d, ".lock"))
    if not lk: return None
    return None if min(last_activity(d), mins_since(lk["at"])) > LOCK_STALE_MIN else lk
# ---------- topics ----------
def doctor(quiet=False):
    bad = [f"{n} (want '# surveyor-script {t}' on line 1)" for n, t in EXPECTED.items()
           if t not in (open(os.path.join(SCRIPTS, n), encoding="utf-8").readline() if os.path.exists(os.path.join(SCRIPTS, n)) else "")]
    print("DOCTOR OK" if not bad else "DOCTOR MISSING_OR_OLD " + "; ".join(bad) + "\nrun the one-line install command from research-surveyor-v2 (Install the scripts); never Read a skill to copy a script or write one by hand")
    return not bad
def find(words):
    ws = [w.lower() for w in re.findall(r"\w{3,}", words)]; hits = []
    for n, d in topics():
        b = os.path.join(d, "brief.md")
        text = n.replace("-", " ") + " " + (open(b, encoding="utf-8").read()[:1500].lower() if os.path.exists(b) else "")
        s = sum(w in text for w in ws)
        if s: hits.append((s, n, st_of(d).get("status", "?")))
    for s, n, stt in sorted(hits, reverse=True)[:5]: print(f"MATCH {n} score={s} status={stt}")
    if not hits: print("NO_MATCH")
def open_topic(t, thread, question):
    if not tid_ok(t): sys.exit("BAD_ID use 2-6 lowercase english field keywords joined by '-', e.g. badminton-tracking-tactics")
    d = os.path.join(ROOT, t)
    for sub in ("work", "figures"): os.makedirs(os.path.join(d, sub), exist_ok=True)
    lk = lock_state(d)
    if lk and dead_job(d): print(f"STALE_LOCK {t}: the last run was stopped before it finished; taking the topic over"); lk = None
    if lk and lk.get("thread") != thread:
        print(f"BUSY {t} is being worked on by {lk.get('thread')} since {lk['at']}; tell the owner and stop, or use another topic id"); sys.exit(3)
    st = st_of(d)
    if thread != "heartbeat" and st.get("status") == "delivered" and os.path.exists(os.path.join(d, "REPORT.html")):
        v = int(st.get("report_version", 1)); vd = os.path.join(d, "versions", f"v{v}"); os.makedirs(vd, exist_ok=True)
        for n in ("REPORT.html", "REPORT.md", "REPORT.pdf", "SUMMARY.md", "brief.md", "figures"):
            if os.path.exists(os.path.join(d, n)): shutil.move(os.path.join(d, n), os.path.join(vd, n))
        shutil.copytree(os.path.join(d, "work"), os.path.join(vd, "work"), dirs_exist_ok=True)  # new run builds on the same ledger
        os.makedirs(os.path.join(d, "figures"), exist_ok=True)
        st.update(report_version=v + 1, minor=0); print(f"ARCHIVED report v{v} to versions/v{v}; work/ is kept — grep work/evidence.jsonl before re-reading a paper")
    st.update(topic=t, thread=thread, question=question or st.get("question", ""), started_at=iso(now()))
    st["status"] = "improving" if thread == "heartbeat" else "in_progress"
    st.setdefault("report_version", 1); st.setdefault("threads", [])
    if thread and thread != "heartbeat" and thread not in st["threads"]: st["threads"] = (st["threads"] + [thread])[-10:]
    wr(os.path.join(d, "state.json"), st); wr(os.path.join(d, ".lock"), {"thread": thread, "at": iso(now())})
    wr(os.path.join(d, "progress.json"), {"phase": "frame", "status": "in_progress", "started_at": st["started_at"], "thread": thread})
    index(); print(f"TOPIC_DIR {d}\nWORK_DIR {os.path.join(d, 'work')}\nSCRIPTS {SCRIPTS}")
def prune_topic(d):
    freed, w = 0, os.path.join(d, "work")
    keep_root = {"REPORT.html", "REPORT.md", "REPORT.pdf", "SUMMARY.md", "CHANGELOG.md", "QA.md", "brief.md", "state.json", "progress.json", ".lock", "figures", "work", "versions"}
    for base, keep in ((d, keep_root), (w, KEEP_WORK)):
        for n in (os.listdir(base) if os.path.isdir(base) else []):
            if n not in keep and not (base == d and n.startswith("deep-")): freed += size(os.path.join(base, n)); rm(os.path.join(base, n))
    for dd in sorted(n for n in os.listdir(d) if n.startswith("deep-") and os.path.isdir(os.path.join(d, n))):  # a deep dive is a report of its own
        freed += prune_topic(os.path.join(d, dd))
    fd = os.path.join(d, "figures")
    for n in (os.listdir(fd) if os.path.isdir(fd) else []):
        if n.endswith(".png") or n.endswith(".py"): freed += size(os.path.join(fd, n)); rm(os.path.join(fd, n))
    return freed
def refresh_summary(d, st, result=None):
    p = os.path.join(d, "SUMMARY.md")
    if not os.path.exists(p): return
    s = open(p, encoding="utf-8").read(); ver = f"v{st.get('report_version', 1)}.{st.get('minor', 0)}"
    s = re.sub(r"(?m)^# SUMMARY.*$", f"# SUMMARY — {os.path.basename(d)} ({ver})", s, count=1)
    ob = [b for b in jl(os.path.join(d, "work", "backlog.jsonl")) if b.get("status") == "open"]
    line = f"**Backlog mở ({len(ob)}):** " + "; ".join(f"{b['id']} {b['note'][:70]}" for b in ob)
    s = re.sub(r"(?m)^\*\*Backlog mở.*$", lambda m: line, s) if re.search(r"(?m)^\*\*Backlog mở", s) else s.rstrip() + "\n\n" + line + "\n"
    if result:
        s = s.rstrip() + f"\n- {now():%Y-%m-%d} {ver}: {result[:200]}\n" if "**Heartbeat log:**" in s else s.rstrip() + f"\n\n**Heartbeat log:**\n- {now():%Y-%m-%d} {ver}: {result[:200]}\n"
    with open(p, "w", encoding="utf-8") as f: f.write(s)
# ---------- fast.py / edit.py run detached: a Bash call ends after 10 minutes, a broad survey can take longer ----------
def job_files(d):
    w = os.path.join(os.path.abspath(d), "work"); return [os.path.join(w, x) for x in ("job.pid", "job.exit", "job.log")]
def job_running(d):
    pidf, exitf, _ = job_files(d)
    if os.path.exists(exitf) or not os.path.exists(pidf): return False
    try:
        pid = int(open(pidf).read().strip()); os.kill(pid, 0)
        st = open(f"/proc/{pid}/stat").read().split(") ")[-1][:1] if os.path.exists(f"/proc/{pid}/stat") else "R"
        return st != "Z"
    except (OSError, ValueError): return False
PROGRESS = [(("plan",), "Đã lập kế hoạch, đang tìm nguồn."), (("search", "screen", "graph"), "Đã tìm và lọc nguồn, đang đọc các bài chính."),
            (("read", "coverage", "recency", "frontier", "claims"), "Đã đọc các bài chính, đang tổng hợp."),
            (("synthesis", "ideas.gapscan", "ideas.gen", "ideas.judge", "ideas.kill"), "Đã tổng hợp hiện trạng, đang kiểm các hướng nghiên cứu mới."),
            (("ideas", "write", "named-work", "length"), "Đã có bản nháp, đang kiểm trích dẫn và số liệu."),
            (("citation", "label", "number", "reader", "reference", "github", "comparison", "build"), "Đang hoàn thiện báo cáo.")]
def dead_job(d):  # a job that left neither an exit code nor a live process (stopped by the owner, the host restarted)
    pidf, exitf, _ = job_files(d); return os.path.exists(pidf) and not os.path.exists(exitf) and not job_running(d)
WRAP = "import subprocess,sys; r=subprocess.call(sys.argv[2:]); open(sys.argv[1],'w').write(str(r))"
def run_job(d, script, args):
    d = os.path.abspath(d); pidf, exitf, logf = job_files(d); os.makedirs(os.path.dirname(pidf), exist_ok=True)
    if job_running(d): print("JOB_ALREADY_RUNNING: waiting for the run in progress (never start a second one)")
    else:
        if os.path.exists(exitf): os.remove(exitf)
        with open(logf, "a", encoding="utf-8") as lf: lf.write(f"\n#### run {now().isoformat(timespec='seconds')}\n")
        p = subprocess.Popen([sys.executable, "-c", WRAP, exitf, sys.executable, os.path.join(SCRIPTS, script), d] + [x for x in args if x],
                             stdout=open(logf, "a", encoding="utf-8"), stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL, start_new_session=True)
        open(pidf, "w").write(str(p.pid))
    wait_job(d)
def wait_job(d):
    d = os.path.abspath(d); pidf, exitf, logf = job_files(d); t0 = time.time()
    limit = float(os.environ.get("SURVEYOR_WAIT") or 270)  # under the 600-second Bash cap, and a progress line for the owner every ~5 minutes
    while time.time() - t0 < limit and job_running(d): time.sleep(max(0.2, min(3, limit - (time.time() - t0))))
    log = open(logf, encoding="utf-8", errors="replace").read().split("\n#### run ")[-1].splitlines() if os.path.exists(logf) else []
    if job_running(d):
        last = next((l for l in reversed(log) if l.startswith("[")), "starting")
        stage = re.sub(r"^\[[^\]]*\]\s*", "", last).split(" ")[0]
        say = next((v for k, v in PROGRESS if stage in k), "đang chuẩn bị")
        print(f"JOB_RUNNING last step: {last.strip()[:160]}\nPROGRESS {say}\nRun `python3 {os.path.join(SCRIPTS, 'rs.py')} wait {d}` (Bash timeout 600000) until it prints the result.")
        return
    code = open(exitf).read().strip() if os.path.exists(exitf) else "?"
    keep = [l for l in log if re.match(r"(ASK_USER|ASK_BUDGET|BUDGET_TRIM|ESTIMATE|RESUMED|BUILD_OK|REPORT_CHECK|- |FAST_DONE|DEEP_DIRECTION|EDIT_)", l)]
    if any(l.startswith("EDIT_ANSWER") for l in log): keep = log[next(k for k, l in enumerate(log) if l.startswith("EDIT_ANSWER")):]
    if code not in ("0", "3", "4", "5"): keep += ["--- last lines of work/job.log ---"] + log[-25:]
    print("\n".join(keep) + f"\nJOB_EXIT {code}")
    rp = os.path.join(d, "work", "reply.md")
    if code == "0" and os.path.exists(rp) and os.path.getmtime(rp) >= os.path.getmtime(logf) - 600:
        print("OWNER_REPLY (send exactly these lines as your reply, after attaching the report, one per line with no blank line between; add nothing):\n" + open(rp, encoding="utf-8").read().strip() + "\nOWNER_REPLY_END")
def install(skills):
    # every `# surveyor-script <name> vN` block and every ```<lang> path=<file> block of the skills, saved under research/scripts
    N = dict(rs="rs.py", search="search.py", fetch="fetch.py", fig="fig.py", build="build_html.py", check="check_report.py", fast="fast.py", edit="edit.py",
             audit="audit.py", svlib="svlib.py", quick="quick.py")
    n = 0
    for f in sorted(os.listdir(skills)):
        p = os.path.join(skills, f, "SKILL.md")
        if not os.path.exists(p): continue
        t = open(p, encoding="utf-8").read()
        files = [(N[m.group(2)], m.group(1)) for m in re.finditer(r"`{3}python\n(# surveyor-script (\w+) v\d+.*?)\n`{3}", t, re.S) if m.group(2) in N]
        files += [(m.group(1), m.group(2)) for m in re.finditer(r"`{3}\w+ path=([\w./-]+)\n(.*?)\n`{3}", t, re.S)]
        for name, body in files:
            out = os.path.join(SCRIPTS, name); os.makedirs(os.path.dirname(out), exist_ok=True)
            with open(out + ".tmp", "w", encoding="utf-8") as fh: fh.write(body + "\n")
            os.replace(out + ".tmp", out); n += 1
    print(f"INSTALLED {n}")
def close(t, thread, bump=False, result=None):
    d = os.path.join(ROOT, t)
    if job_running(d): print(f"BUSY {t}: a survey job is still running; run `rs.py wait {d}` first"); return
    if bump:  # heartbeat edit: rebuild + check + minor version in one step
        b = subprocess.run([sys.executable, os.path.join(SCRIPTS, "build_html.py"), d], capture_output=True, text=True)
        c = subprocess.run([sys.executable, os.path.join(SCRIPTS, "check_report.py"), d], capture_output=True, text=True)
        open(os.path.join(d, "work", "check.txt"), "w", encoding="utf-8").write(c.stdout + c.stderr)
        print((b.stdout + b.stderr).strip().splitlines()[-1:] and (b.stdout + b.stderr).strip().splitlines()[-1])
        print(c.stdout.strip())
        if c.returncode: print("FIX the listed items with one script, then rerun this close command"); return
        st = st_of(d); st["minor"] = int(st.get("minor", 0)) + 1; wr(os.path.join(d, "state.json"), st)
    freed = prune_topic(d); q = quality(t, quiet=True)
    st = st_of(d)
    if bump or result: refresh_summary(d, st, result)
    st["status"] = "delivered" if os.path.exists(os.path.join(d, "REPORT.html")) else "stopped"
    st["delivered_at"] = iso(now()); st.setdefault("watch", {"enabled": os.path.exists(os.path.join(ROOT, ".heartbeat-armed"))})  # on only once a heartbeat trigger exists
    wr(os.path.join(d, "state.json"), st)
    pr = rd(os.path.join(d, "progress.json"), {}) or {}; pr.update(phase="delivered", status="done"); wr(os.path.join(d, "progress.json"), pr)
    lk = rd(os.path.join(d, ".lock"))
    if lk and lk.get("thread") in (thread, None, ""): os.remove(os.path.join(d, ".lock"))
    index(); print(f"CLOSED {t} freed={freed // 1024} KB status={st['status']} quality={q['score']} open_backlog={q['backlog_open']}")
# ---------- quality and backlog ----------
def quality(t, quiet=False):
    d = os.path.join(ROOT, t); w = os.path.join(d, "work")
    ev = jl(os.path.join(w, "evidence.jsonl")); ideas = jl(os.path.join(w, "ideas.jsonl")); bl = jl(os.path.join(w, "backlog.jsonl"))
    full = sum(1 for e in ev if e.get("read_depth") == "full")
    types = sorted({e.get("source_type", "paper") for e in ev})
    prov = sum(1 for i in ideas if "provisional" in str(i.get("status", "")).lower())
    chk = open(os.path.join(w, "check.txt"), encoding="utf-8").read() if os.path.exists(os.path.join(w, "check.txt")) else ""
    warn = chk.count("WARN") + chk.count("\n- ")
    openb = [b for b in bl if b.get("status") == "open"]
    # 0-100: depth of reading, breadth of source types, settled ideas, clean checks
    score = round(min(40, 40 * full / 6) + min(20, 5 * len(types)) + (20 if ideas and not prov else 10 if ideas else 0) + max(0, 20 - 5 * warn))
    q = {"score": score, "evidence": len(ev), "full_reads": full, "source_types": types, "provisional_ideas": prov,
         "check_warnings": warn, "backlog_open": len(openb), "at": iso(now())}
    st = st_of(d); hist = (st.get("quality_history") or [])[-19:] + [q]; st.update(quality=q, quality_history=hist)
    wr(os.path.join(d, "state.json"), st)
    if not quiet: print("QUALITY " + json.dumps(q, ensure_ascii=False))
    return q
def backlog(t, a, opt):
    p = os.path.join(ROOT, t, "work", "backlog.jsonl"); rows = jl(p)
    if a[0] == "add":
        note = opt("--note")
        if any(r.get("note") == note and r.get("status") == "open" for r in rows): print("EXISTS"); return
        rid = f"b{len(rows) + 1}"
        rows.append({"id": rid, "type": opt("--type") or "other", "gain": int(opt("--gain") or 3), "cost_min": int(opt("--cost") or 10),
                     "note": note, "status": "open", "added": iso(now())})
        wjl(p, rows); print(f"ADDED {rid}")
    elif a[0] == "done":
        requeue = opt("--requeue-days")  # the checked thing (a paper, a repo) is not ready yet; retry automatically instead of closing forever
        for r in rows:
            if r["id"] == a[1]:
                r.setdefault("log", []).append({"at": iso(now()), "result": opt("--result")})
                if requeue:
                    r.update(status="open", result=opt("--result"), improved=False,
                             snoozed_until=(now() + dt.timedelta(days=int(requeue))).date().isoformat())
                    r.pop("done", None)
                else:
                    r.update(status="done", result=opt("--result"), improved=opt("--improved") == "yes", done=iso(now()))
        wjl(p, rows); quality(t)
    else:
        for r in sorted((r for r in rows if r.get("status") == "open"), key=lambda r: -r["gain"] / max(1, r["cost_min"])):
            snooze = f" (snoozed until {r['snoozed_until']})" if r.get("snoozed_until", "") > now().date().isoformat() else ""
            print(f"{r['id']} [{r['type']}] gain={r['gain']} cost={r['cost_min']}m {r['note']}{snooze}")
def next_item(d, max_min=15):
    today = now().date().isoformat()
    rows = [r for r in jl(os.path.join(d, "work", "backlog.jsonl")) if r.get("status") == "open" and r.get("cost_min", 10) <= max_min
            and r.get("snoozed_until", "") <= today]
    return max(rows, key=lambda r: r["gain"] / max(1, r["cost_min"])) if rows else None
def stable(d, flat=3):
    done = [r for r in jl(os.path.join(d, "work", "backlog.jsonl")) if r.get("status") == "done"][-flat:]
    return len(done) == flat and not any(r.get("improved") for r in done)
# ---------- heartbeat ----------
def quiet(cfg): return not in_window(f"{cfg['quiet_hours']['end']}-{cfg['quiet_hours']['start']}")
def due(st, key, every):
    return mins_since((st.get("heartbeat") or {}).get(key)) >= (every_min(every) or 1440)
def mark(d, key, extra=None):
    st = st_of(d); h = st.get("heartbeat") or {}; h[key] = iso(now()); h.update(extra or {}); st["heartbeat"] = h
    wr(os.path.join(d, "state.json"), st)
def search_new(d, qfile, since, seen_key):
    st = st_of(d); seen = set((st.get("heartbeat") or {}).get(seen_key, []))
    if not seen:
        seen = {(e.get("url") or e.get("title") or "").lower() for e in jl(os.path.join(d, "work", "evidence.jsonl"))}
    out = subprocess.run([sys.executable, os.path.join(SCRIPTS, "search.py"), os.path.abspath(qfile), since], capture_output=True, text=True, timeout=240, cwd=d)
    health = next((l for l in out.stderr.splitlines() if l.startswith("SEARCH_HEALTH")), "")
    new = []
    for r in (json.loads(l) for l in out.stdout.splitlines() if l.startswith("{")):
        key = (r.get("url") or r.get("title") or "").lower()
        words = re.findall(r"[a-z0-9]{4,}", (r.get("query") or "").lower())
        text = ((r.get("title") or "") + " " + (r.get("abstract") or "") + " " + (r.get("description") or "")).lower()
        if words and sum(x in text for x in words) < (len(words) if len(words) <= 2 else len(words) - 1): continue
        if key and key not in seen: new.append(r); seen.add(key)
    mark(d, seen_key + "_at", {seen_key: sorted(seen)[-3000:]})
    return new, health
def graph_new(d):
    # Papers that cite the report's core papers since the last update (OpenAlex, 1-2 requests): new graph nodes and edges only.
    if not os.path.exists(os.path.join(d, "work", "graph.json")): return []
    try: out = subprocess.run([sys.executable, os.path.join(SCRIPTS, "search.py"), "graph-update", d], capture_output=True, text=True, timeout=90).stdout
    except subprocess.TimeoutExpired: return []
    rows = []
    for l in out.splitlines():
        if l.startswith("GRAPH_NEW "):
            try: rows.append(json.loads(l[10:]))
            except ValueError: pass
    return rows
def improve_brief(n, d, it):
    # Everything one IMPROVE beat needs, so it never reads skills, INDEX or the whole report.
    keys = {w for w in re.findall(r"[A-Za-z][\w./-]{3,}", it["note"]) if re.search(r"[A-Z0-9/]", w[1:]) or "-" in w}
    def hits(p, limit, cut):
        if not os.path.exists(p) or not keys: return []
        return [f"  {i}: {l.strip()[:cut]}" for i, l in enumerate(open(p, encoding="utf-8"), 1) if any(k.lower() in l.lower() for k in keys)][:limit]
    rep = hits(os.path.join(d, "REPORT.md"), 8, 260); ev = hits(os.path.join(d, "work", "evidence.jsonl"), 4, 200)
    cmd = f"python3 {os.path.join(SCRIPTS, 'rs.py')}"
    return ("\nHOW (do not read skills, INDEX, SUMMARY or the whole REPORT; ≤10 tool calls):"
            f"\n1. {cmd} open {n} --thread heartbeat"
            "\n2. Do the item itself (WebFetch/search/fetch.py; read only what it needs)."
            "\n3. ONE python3 script: patch the affected REPORT.md lines below (exact replace) and append/update the evidence.jsonl record."
            f"\n4. {cmd} backlog {n} done {it['id']} --result \"<one line>\" --improved yes|no   (and `backlog {n} add ...` only for a real new lead)"
            f"\n   If the thing checked (a paper, dataset, repo) is simply not published/ready yet — not a dead end — use"
            f" `{cmd} backlog {n} done {it['id']} --result \"<one line>\" --requeue-days 7` instead: it stays open and this same check runs again in 7 days, automatically."
            f"\n5. {cmd} close {n} --thread heartbeat --bump --result \"<one line>\"   (rebuilds, checks, bumps version, updates SUMMARY; omit --bump if REPORT.md unchanged)"
            "\n6. Reply to the owner in 2-3 plain sentences: what was checked, what changed in the report. Do not touch triggers."
            "\nREPORT.md lines:\n" + ("\n".join(rep) or "  (none match; grep REPORT.md once)") +
            "\nevidence.jsonl lines:\n" + ("\n".join(ev) or "  (none)"))
def tick():
    cfg = hb(); hs = hb_state(); today = now().date().isoformat()
    if not cfg["enabled"]: print("NOTHING NEW (heartbeat off in research/heartbeat.md)"); return
    runs = (hs.get("runs") or {}).get(today, 0); urgent, work = [], []
    if cfg["problems"] and hs.get("problems_day") != today:
        urgent.append("HEARTBEAT_FILE " + "; ".join(cfg["problems"]) + " — fix research/heartbeat.md"); hs = hb_state({"problems_day": today})
    if (hs.get("gc_day") or "") != today: gc(quiet=True); hs = hb_state({"gc_day": today})
    # owner's checklist
    for it in cfg["items"]:
        key = "item_" + it["id"]
        if it.get("deadline"):
            left = (dt.date.fromisoformat(it["deadline"]) - now().date()).days
            if left in (14, 7, 2, 1) and hs.get(key) != today:
                urgent.append(f"DEADLINE {it.get('topic', '-')} {it['id']} in {left} days ({it['deadline']}): {it.get('do', '')}"); hs = hb_state({key: today})
        elif in_window(it.get("window")) and mins_since(hs.get(key)) >= every_min(it["every"]) and not quiet(cfg):
            work.append(f"CHECK {it.get('topic', '-')} {it['id']} notify={it.get('notify', 'owner')}: {it.get('do', '')}"); hs = hb_state({key: iso(now())})
    for n, d in topics():
        st = st_of(d); wd = os.path.join(d, "work")
        # 1. stalled run: the owner waits for a report that will never come
        if st.get("status") in ("in_progress", "improving") and last_activity(d) > cfg["stall_minutes"] and not lock_state(d):
            ph = (rd(os.path.join(d, "progress.json"), {}) or {}).get("phase", "?")
            urgent.append(f"STALLED {n} phase={ph} thread={st.get('thread')} — resume from that phase and finish, or tell the owner why it cannot"); continue
        if lock_state(d) or st.get("status") != "delivered" or not (st.get("watch") or {}).get("enabled", True) or quiet(cfg): continue
        # 2. scoop: someone just did the recommended idea (paper, repo, dataset, product)
        iq = os.path.join(wd, "idea_queries.txt")
        if cfg["scoop"].get("enabled") and os.path.exists(iq) and due(st, "scoop_seen_at", cfg["scoop"]["every"]):
            new, health = search_new(d, iq, (st.get("delivered_at") or today)[:10], "scoop_seen")
            try: h = json.loads(health.split(" ", 1)[1]) if health else {}
            except Exception: h = {}
            if sum((h.get("errors") or {}).values()) and not sum((h.get("hits") or {}).values()) and (st.get("heartbeat") or {}).get("sources_down_day") != today:
                urgent.append(f"SOURCES_DOWN {n} {health}"); mark(d, "sources_down_day_at", {"sources_down_day": today})
            if new:
                wjl(os.path.join(wd, "new_items.jsonl"), new[:20]); urgent.append(f"SCOOP_CHECK {n} {len(new)} new items close to the recommended idea in work/new_items.jsonl")
            continue
        # 3. audit: a freshly delivered report re-checks itself (checklist + small in-place fixes), up to 3 times a day apart
        aud = rd(os.path.join(wd, "audit_state.json"), {}) or {}
        if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), "audit.py")) and aud.get("audits", 0) < 3 and due(st, "audit_at", "20h") and in_window("08:00-22:00"):
            work.append(f"AUDIT {n} — run `python3 research/scripts/audit.py {d}` (≤2 min, ≤$0.6); if it prints MATERIAL lines tell the owner those in 1–3 lines and attach the updated REPORT.html, otherwise stay silent")
            mark(d, "audit_at"); continue
        # 3. improve: one best backlog item per beat, while improvements still pay off
        imp = cfg["improve"]; it = next_item(d, imp["max_item_minutes"])
        if imp.get("enabled") and it and in_window(imp.get("window")) and not stable(d, imp["stop_after_flat"]) and due(st, "improve_at", imp["every"]):
            work.append(f"IMPROVE {n} {it['id']} [{it['type']}] {it['note']} (≤{it['cost_min']} min)" + improve_brief(n, d, it)); mark(d, "improve_at"); continue
        # 4. weekly scan for every kind of new information -> backlog items and one digest
        qf = os.path.join(wd, "queries.txt")
        if cfg["scan"].get("enabled") and os.path.exists(qf) and due(st, "scan_seen_at", cfg["scan"]["every"]):
            new, _ = search_new(d, qf, (st.get("delivered_at") or today)[:10], "scan_seen")
            cites = graph_new(d); seen = {(r.get("url") or "").lower() for r in cites}
            new = cites + [r for r in new if (r.get("url") or "").lower() not in seen]
            if new:
                wjl(os.path.join(wd, "new_items.jsonl"), new[:40])
                work.append(f"WEEKLY {n} {len(new)} new items in work/new_items.jsonl ({len(cites)} cite the report's core papers: field cites_core) — screen, add worthwhile ones to the backlog, send one digest")
    if urgent or work: hb_state({"last_work": iso(now())})
    active = any(st_of(d).get("status") in ("delivered", "in_progress", "improving") and (st_of(d).get("watch") or {}).get("enabled", True) and not stable(d) for _, d in topics())
    idle_days = mins_since(hs.get("last_work") or hs.get("since") or iso(now())) / 1440
    if not hs.get("since"): hs = hb_state({"since": iso(now())})
    if not urgent and not work and not hs.get("slow") and (idle_days >= cfg["idle_days_before_slow"] or not active):
        hb_state({"slow": True}); print(f"WORK\nSLOW_DOWN nothing to do for {idle_days:.0f} days — set the research heartbeat trigger schedule to cron \"{cfg['slow_schedule']}\" and reply NOTHING NEW"); return
    if (urgent or work) and hs.get("slow"):
        hb_state({"slow": False}); urgent.insert(0, f"SPEED_UP work is back — set the research heartbeat trigger schedule to cron \"{cfg['schedule']}\"")
    if urgent or (work and runs < cfg["max_model_runs_per_day"]):
        if work: hb_state({"runs": dict(list({**(hs.get("runs") or {}), today: runs + 1}.items())[-7:])})
        print("WORK\n" + "\n".join(urgent + work[:1])); return  # urgent first; at most one model task per beat
    print("NOTHING NEW" + (" (daily model-run cap reached)" if work else ""))
# ---------- storage ----------
def gc(quiet=False):
    cfg = hb()["storage"]; freed = 0
    for n, d in topics():
        if lock_state(d): continue
        vroot = os.path.join(d, "versions")
        vs = sorted((v for v in (os.listdir(vroot) if os.path.isdir(vroot) else []) if re.fullmatch(r"v\d+", v)), key=lambda v: int(v[1:]))
        for v in vs[:-cfg["keep_full_versions"]]:  # older versions keep only what a person reads
            for x in os.listdir(os.path.join(vroot, v)):
                if x not in ("REPORT.html", "SUMMARY.md"): freed += size(os.path.join(vroot, v, x)); rm(os.path.join(vroot, v, x))
        if st_of(d).get("status") == "delivered": freed += prune_topic(d)
        for log in ("search_log.md",):
            p = os.path.join(d, "work", log)
            if size(p) > 200_000:
                t = open(p, encoding="utf-8").read(); open(p, "w", encoding="utf-8").write("…(older entries trimmed)\n" + t[-150_000:]); freed += len(t) - 150_000
    total = size(ROOT); cap = cfg["cap_mb"] * 1_048_576
    if total > cap:  # still over: drop the oldest versions' work folders first
        olds = sorted((os.path.getmtime(p), p) for n, d in topics() for p in [os.path.join(d, "versions", v, "work") for v in os.listdir(os.path.join(d, "versions"))] if os.path.isdir(p))
        for _, p in olds:
            if size(ROOT) <= cap: break
            freed += size(p); rm(p)
    index()
    if not quiet: print(f"GC freed={freed // 1024} KB total={size(ROOT) // 1024} KB cap={cfg['cap_mb']} MB")
def index():
    rows = []
    for n, d in topics():
        st = st_of(d); q = st.get("quality") or {}
        status = "running" if lock_state(d) else st.get("status", "?")
        watch = "on" if (st.get("watch") or {}).get("enabled", st.get("status") == "delivered") else "off"
        rows.append(f"| {n} | {status} | v{st.get('report_version', 1)}.{st.get('minor', 0)} | {q.get('score', '—')} | {q.get('backlog_open', '—')} | "
                    f"{str(st.get('delivered_at') or st.get('started_at') or '')[:16]} | {(st.get('question') or '')[:60]} | {watch} |")
    text = ("# research/INDEX.md\n\nRead this first, then only the topic's SUMMARY.md and state.json; grep or tail work/*.jsonl for the id you need, "
            "never read them whole. Written only by scripts/rs.py.\n\n| topic | status | report | quality | backlog | updated | question | heartbeat |\n"
            "|---|---|---|---|---|---|---|---|\n" + "\n".join(rows) + "\n")
    tmp = os.path.join(ROOT, "INDEX.md.tmp"); open(tmp, "w", encoding="utf-8").write(text); os.replace(tmp, os.path.join(ROOT, "INDEX.md"))
if __name__ == "__main__":
    a = sys.argv[1:]; opt = lambda k: a[a.index(k) + 1] if k in a else ""
    cmd = a[0] if a else "index"
    if cmd == "doctor": doctor()
    elif cmd == "find": find(" ".join(a[1:]))
    elif cmd == "open": open_topic(a[1], opt("--thread"), opt("--question"))
    elif cmd == "close": close(a[1], opt("--thread"), "--bump" in a, opt("--result"))
    elif cmd == "start":  # the fast path: no plan card, no heartbeat set-up, no topic search; a question only on ASK_USER / ASK_BUDGET
        if not doctor(): sys.exit(2)
        open_topic(a[1], opt("--thread"), opt("--question"))
        print("FAST_PATH started: ask the owner nothing until a result prints; no plan card, no heartbeat init, no find")
        run_job(os.path.join(ROOT, a[1]), "fast.py", [opt("--question"), opt("--since")])
    elif cmd == "run": run_job(a[1], "fast.py", a[2:4])
    elif cmd == "edit": run_job(a[1], "edit.py", a[2:3])
    elif cmd == "wait": wait_job(a[1])
    elif cmd == "fix":  # mechanical repairs after REPORT_CHECK FAIL (references, numbering, tables), then build and check again
        sys.path.insert(0, SCRIPTS); import svlib
        d = os.path.abspath(a[1]); print("REPAIRED " + svlib.fix_report(d))
        for sc in ("build_html.py", "check_report.py"):
            r = subprocess.run([sys.executable, os.path.join(SCRIPTS, sc), d], capture_output=True, text=True); print((r.stdout + r.stderr).strip().splitlines()[-1] if sc == "build_html.py" and (r.stdout + r.stderr).strip() else r.stdout.strip())
    elif cmd == "install": install(a[1])
    elif cmd == "backlog": backlog(a[1], a[2:] or ["list"], opt)
    elif cmd == "quality": quality(a[1])
    elif cmd == "watch":
        d = os.path.join(ROOT, a[1]); st = st_of(d); st["watch"] = {**(st.get("watch") or {}), "enabled": a[2] == "on"}
        wr(os.path.join(d, "state.json"), st); index(); print(f"WATCH {a[1]} {a[2]}")
    elif cmd == "heartbeat":  # heartbeat init | show
        p = os.path.join(ROOT, "heartbeat.md")
        sub = (a[1:] or ["show"])[0]
        if sub == "init" and "--watch" not in a:
            print("HEARTBEAT_SKIPPED set up only when the owner asks for a recurring watch (watch-research-v2: heartbeat init --watch)"); sys.exit(0)
        if sub == "init" and not os.path.exists(p): open(p, "w", encoding="utf-8").write(HB_TEMPLATE); print("HEARTBEAT_FILE created")
        if sub == "armed": open(os.path.join(ROOT, ".heartbeat-armed"), "w").write(iso(now())); print("HEARTBEAT_ARMED")
        c = hb(); print(json.dumps({k: v for k, v in c.items()}, ensure_ascii=False))
    elif cmd == "tick": tick()
    elif cmd == "gc": gc()
    else: index(); print("INDEX OK")
```

## Fast pipeline script (fast.py)
Save as research/scripts/fast.py. Start it with `python3 research/scripts/rs.py run <topic-dir> "<question>" [YYYY-MM-DD]`, never directly: a broad survey takes 10-13 minutes, longer than one 10-minute Bash call, so rs.py runs it detached (log in work/job.log) and waits up to 9 minutes; `rs.py wait <topic-dir>` waits again. Model answers, API replies and the search and coverage pools are cached in work/cache, so running the same `rs.py run` after a crash or a kill replays what was paid for; it prints an `ESTIMATE` priced call by call after the plan and after screening, stops before any search with `ASK_BUDGET` (exit 5) when the plan is over `SURVEYOR_MAX_USD` (default 3.5; `SURVEYOR_BUDGET_OK=1` to go ahead), runs the novelty searches on the fast model, caps full reads (8/12/14 by scope) and drops look-ups that land in another field; a time budget (`SURVEYOR_TIME_BUDGET`, default 480 s) skips optional passes when the run falls behind. Plan-first: the model plans sub-questions and its own search/reading budget, then runs them in parallel workers. After screening it asks `search.py graph` who cites whom among the kept papers (no model tokens, at most 8 requests and 40 seconds) and adjusts the reading list: a hub gives its slot to the next paper of its sub-question unless it is a key work, every branch and every sub-question with planned reads gets a read, and a paper from the top of a sub-question's list is read before one from the bottom; the foundations the kept papers share become background sources, the writers get the real citation structure, and the page draws the graph. Workers (`claude -p`, Haiku for search/reading, Sonnet for planning and writing). Quality passes on top of the old pipeline: claims are recorded with verbatim quotes and checked against their source (`citation_audit.json`), every arXiv reference is verified against the real paper by `svlib.arxiv_check`, the arXiv title test of AutoResearchClaw (a hallucinated citation is dropped, not shipped), named works mentioned in prose are linked to their evidence record, a frontier/recency sweep adds the most-cited recent sources and the field's state-of-the-art baselines even when the plan missed them, a prior-art check also searches practice (GitHub issues/PRs, framework docs, release notes) and verifies the closest statements, a methods comparison table is built from the evidence, and any cited GitHub PR/issue has its current state (merged/open/closed) checked and corrected in the text. It asks one plain-language question only when the question is genuinely ambiguous (`ASK_USER`, exit code 3) and needs the other shared scripts next to it.

```python
# surveyor-script fast v23
# Plan-first research pipeline: the model plans sub-questions and its own search/reading budget -> search per
# sub-question -> screen -> read -> one coverage round -> (ideas + prior-art check when the plan needs them) ->
# an editor designs the outline and picks 0-4 figures from the evidence -> parallel section writers -> reader test
# and targeted fixes -> figures, HTML, check. Only hard rules: answer first, every claim sourced, certainty stated.
# Usage: python3 research/scripts/fast.py <topic-dir> "<question>" [window-start YYYY-MM-DD]
# Env: SURVEYOR_ASSUMED=1 skips the ambiguity question; SURVEYOR_FAST_MODEL / SURVEYOR_WRITER_MODEL pick models;
#      SURVEYOR_TIME_BUDGET (seconds, default 480) trims optional work when the run falls behind; SURVEYOR_FRESH=1 ignores
#      the run cache; SURVEYOR_MAX_USD (default 3.5) is the model budget: a plan estimated above it stops with ASK_BUDGET
#      (exit 5) unless SURVEYOR_BUDGET_OK=1; SURVEYOR_SCOUT_MODEL picks the novelty-search model (default the fast model).
#      Start it with `rs.py run` (detached, logged to work/job.log), never in one long Bash call.
# which kept papers are read, names the foundations they share and is drawn on the page.
import urllib.parse
import concurrent.futures as cf, datetime, json, math, os, re, subprocess, sys, threading, time, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import svlib
from svlib import COST, RUN_ERR, note_err, claude, js, clip, toks, norm, rel, ctab, nums, canon, tidy, refs_md, in_window, put
D = os.path.abspath(sys.argv[1]); Q = sys.argv[2]
SINCE_ARG = sys.argv[3] if len(sys.argv) > 3 else None
W = os.path.join(D, "work"); os.makedirs(os.path.join(W, "fulltext"), exist_ok=True); os.makedirs(os.path.join(D, "figures"), exist_ok=True); svlib.ERRLOG = os.path.join(W, "worker_errors.log")
try: os.remove(os.path.join(W, "reply.md"))  # a reply from an earlier run never stands for this one (check_report reads it)
except OSError: pass
T0 = time.time(); TIMING = {}
svlib.CACHE = None if os.environ.get("SURVEYOR_FRESH") else os.path.join(W, "cache")
try: BUDGET = max(120.0, float(os.environ.get("SURVEYOR_TIME_BUDGET") or 480))
except ValueError: BUDGET = 480.0
def left(): return BUDGET - (time.time() - T0)  # seconds of the time budget still unspent
open(os.path.join(W, "search_log.md"), "a", encoding="utf-8").write(f"\n# run {datetime.datetime.now().isoformat(timespec='seconds')}: {Q[:120]}\n")
PARENT = os.environ.get("SURVEYOR_PARENT")  # earlier report dir: its plan and evidence are reused, never re-read
STEER = os.environ.get("SURVEYOR_STEER", "")  # user says the research went the wrong way: revise the plan, keep what still fits
DEEPDIR = os.environ.get("SURVEYOR_DEEP", "")  # user picked a direction: go deep on it, toward a paper
PW = os.path.join(PARENT, "work") if PARENT else ""
def pload(name, default):
    p = os.path.join(PW, name)
    try: return [json.loads(l) for l in open(p, encoding="utf-8")] if name.endswith(".jsonl") else json.load(open(p, encoding="utf-8"))
    except Exception: return default
PPLAN, PEV = (pload("plan.json", {}), pload("evidence.jsonl", [])) if PARENT else ({}, [])
PDEEP = {e["id"]: e for e in PEV if e.get("read_depth") == "full" and e.get("claims") is not None}
FAST, WRITER = svlib.FAST, svlib.WRITER
SCOUT = os.environ.get("SURVEYOR_SCOUT_MODEL") or FAST  # gap scan and novelty scout: web searches the fast model runs as well
try: MAX_USD = float(os.environ.get("SURVEYOR_MAX_USD") or 3.5)
except ValueError: MAX_USD = 3.5
# list price (USD per million tokens, input/output; cache writes 1.25x input) plus 0.01 per web search ----------
PRICE = {"haiku": (1.0, 5.0), "sonnet": (3.0, 15.0), "opus": (15.0, 75.0)}
def usd(model, cw, out, searches=0):
    m = next((k for k in PRICE if k in str(model).lower()), "sonnet"); pi, po = PRICE[m]
    return cw * pi * 1.25 / 1e6 + out * po / 1e6 + 0.01 * searches
TOK = {"plan": (WRITER, 3000, 1700, 0), "web": (FAST, 7000, 600, 1), "screen": (WRITER, 20000, 3000, 0), "extract": (FAST, 1500, 300, 0),
       "cover": (WRITER, 12000, 1500, 0), "front": (FAST, 15000, 350, 0), "syn": (WRITER, 16000, 5500, 0), "field": (WRITER, 10000, 3000, 0),
       "gapscan": (SCOUT, 12000, 1500, 2), "gen": (WRITER, 8000, 7000, 0), "judge": (WRITER, 20000, 2000, 0), "scout": (SCOUT, 50000, 2000, 3),
       "qs": (FAST, 800, 250, 0), "verdict": (FAST, 34000, 1200, 0), "verify": (WRITER, 4000, 600, 0), "write": (WRITER, 12000, 9000, 0),
       "names": (FAST, 5000, 150, 0), "cite": (FAST, 4000, 400, 0), "reader": (FAST, 6000, 600, 0), "post": (FAST, 23000, 17000, 0), "absence": (WRITER, 8000, 1000, 0)}
def call(kind, tok=None): return usd(*(tok or TOK)[kind])
def estimate(webs, reads, cov_gaps, cover_reads, idea_gaps, kills, cites, tok=None):
    """Model cost per pipeline step, USD, from call counts (the steps fast.py logs)."""
    c = lambda k: call(k, tok)
    kill = c("scout") + c("qs") + c("verdict") + c("verify") + 3 * c("web")
    return {"plan": c("plan"), "search": webs * c("web"), "screen": c("screen"), "read": reads * c("extract"),
            "coverage": c("cover") + c("front") + 2 * cov_gaps * c("web") + cover_reads * c("extract"), "synthesis": 2 * c("syn"),
            "ideas": c("field") + idea_gaps * (c("gapscan") + c("gen")) + c("judge") + kills * kill, "write": c("write"),
            "linker": c("names"), "citation": cites * c("cite") + c("reader"), "finish": c("post") + c("absence")}
YEAR = datetime.date.today().year
def log(stage):
    TIMING[stage] = round(time.time() - T0, 1); print(f"[{TIMING[stage]:6.1f}s ${sum(COST.values()):.2f}] {stage}", flush=True)
def wr(name, text): open(os.path.join(W, name), "w", encoding="utf-8").write(text)

# failure memory shared by all topics: a call that failed in 2 runs within 3 days is skipped
FAILMEM = os.path.join(os.path.dirname(D), ".surveyor_failures.json")
try: FAILS = json.load(open(FAILMEM))
except Exception: FAILS = {}
def failing(sig): return FAILS.get(sig, {}).get("runs", 0) >= 2 and time.time() - FAILS[sig].get("last", 0) < 3 * 86400

# ---------- 1. plan: reader, sub-questions, sources and budget chosen by the model ----------
PLAN_PROMPT = f"""You plan a research report before any searching. Question (may be Vietnamese): {Q}
Today: {datetime.date.today().isoformat()}. Think about who asks and what they will do with the answer, then plan.
Return ONLY JSON:
{{"audience": "who reads it (engineer | researcher | manager | student | other: name it)",
 "lang": "ISO 639-1 code of the language the report must be written in: the language the question is written in, unless the question asks for another",
 "reader_goal": "one sentence: the decision or action the reader will take with the answer",
 "answer_shape": "the shape the direct answer should take for THIS question (e.g. ranked list, comparison table, yes/no with conditions, steps, map of the field)",
 "ambiguous": null or {{"question": "one plain question in the language of the user's question", "options": ["2-3 readings"]}},
 "window_years": "how many years back the evidence matters (1 for fast-moving topics, up to 10 for settled ones)",
 "subqs": [{{"id": "q1", "q": "a sub-question the answer needs (Vietnamese)", "why": "why the reader needs it",
            "sources": ["which of: paper, repo, docs, blog, benchmark, product, news, standard"],
            "paper_queries": ["0-4 short field-term queries for paper search (English)"],
            "passages": ["0-3 full sentences a relevant paper would contain (English), for full-text search"],
            "web_queries": ["0-3 web queries (English) for the non-paper sources"],
            "reads": "how many sources to read in full for this sub-question (0-4)",
            "label": "2-4 word Vietnamese label for this sub-question (shown in the evidence graph)"}}],
 "key_works": ["0-8 exact titles of works a domain expert would expect to see; every title the question itself names (the owner's own paper, references they gave) comes first"],
 "scope": "narrow | medium | broad: how much of the field the answer must cover (narrow = one method/question with a few key papers; broad = a whole field or many competing families)",
 "scope_why": "one short sentence",
 "n_directions": "how many research directions are worth proposing for this question (1-3)",
 "needs_ideas": "true only if the user asks for new research directions, gaps to work on or a research plan",
 "length_words": "a body length that fits the question (600-2400)"}}
Rules: size the plan to the question: a narrow question needs 2-3 sub-questions and few reads, a broad one 5-6; 3-6 sub-questions that together answer the question; spend reads where the answer is decided;
for computer-science topics also plan arXiv/venue paper queries, GitHub or Papers-with-code queries for code, and the field's standard benchmark/dataset names, so ideas can name real datasets, baselines and code;
one sub-question must ask who actually builds or deploys this (labs, companies, organisations, programmes);
ambiguous is null unless a key term has clearly different meanings AND the question does not already fix it (named products, examples, setting)."""
if PARENT and (STEER or DEEPDIR):
    PLAN_PROMPT += f"""
This is a FOLLOW-UP on an earlier report. Earlier plan (sub-questions already researched; their evidence is kept and reused):
{json.dumps([{k: x.get(k) for k in ('id', 'q')} for x in PPLAN.get('subqs', [])], ensure_ascii=False)}
""" + (f"The user says the research went the wrong way and asks: {STEER}\nRevise the plan: keep earlier sub-questions that still serve the request (same id, add \"reuse\": true), drop the rest, add new ones (new ids, \"reuse\": false) only where the request needs new evidence." if STEER else
       f"""The user chose this direction to turn into a paper: {DEEPDIR}
Plan a DEEP DIVE for writing that paper: 4-6 sub-questions covering (1) the closest prior work in depth (every paper that does part of it), (2) methods/code to build on, (3) datasets, baselines and the evaluation protocol used by those papers, (4) what result would make it publishable and the main risks. Up to 4 reads each; "reuse": true only for earlier sub-questions that still fit.""")
plan = js(claude(PLAN_PROMPT, model=WRITER, timeout=240), {})
if not plan.get("subqs"):
    plan = js(claude(PLAN_PROMPT, model=WRITER, timeout=240), {})
amb = plan.get("ambiguous")
if isinstance(amb, dict) and amb.get("question") and not os.environ.get("SURVEYOR_ASSUMED") and not PARENT:
    wr("ask.json", json.dumps(amb, ensure_ascii=False)); print("ASK_USER " + json.dumps(amb, ensure_ascii=False), flush=True); sys.exit(3)
SCOPE = os.environ.get("SURVEYOR_SCOPE") or str(plan.get("scope") or "medium").strip().lower()
if SCOPE not in ("narrow", "medium", "broad"): SCOPE = "medium"
if DEEPDIR: SCOPE = "broad"  # a deep dive toward a paper reads everything close to it
CAPS = {"narrow": dict(subqs=3, reads=3, total=8, cov=1, front=4, spares=1, gen=3),
        "medium": dict(subqs=5, reads=4, total=12, cov=2, front=6, spares=1, gen=4),
        "broad":  dict(subqs=6, reads=4, total=14, cov=3, front=8, spares=1, gen=4)}
CAP = CAPS[SCOPE]  # ceilings only: the model decides below them
try: NPICK = 1 if DEEPDIR else max(1, min(3, int(re.findall(r"\d", str(plan.get("n_directions", 3)))[0])))
except Exception: NPICK = 3
SUBQ = [s for s in plan.get("subqs", []) if isinstance(s, dict) and s.get("q")][:CAP["subqs"]] or [{"id": "q1", "q": Q, "sources": ["paper"], "paper_queries": [Q[:80]], "passages": [Q[:300]], "web_queries": [], "reads": 4}]
for k, s in enumerate(SUBQ):
    s["id"] = s.get("id") or f"q{k+1}"
    try: s["reads"] = max(0, min(CAP["reads"], int(s.get("reads", 2))))
    except Exception: s["reads"] = 2
try: WY = max(1, min(10, int(re.findall(r"\d+", str(plan.get("window_years", "2")))[0])))
except Exception: WY = 2
SINCE = SINCE_ARG or (datetime.date.today() - datetime.timedelta(days=365 * WY)).isoformat()
_yr = re.search(r"(?i)(?:từ|kể từ|since|after|sau)\s+(?:năm\s+)?((?:19|20)\d\d)\b|\b((?:19|20)\d\d)\s*(?:đến nay|tới nay|trở lại đây|to date|onwards)", Q)
if _yr and not SINCE_ARG: SINCE = f"{_yr.group(1) or _yr.group(2)}-01-01"  # the owner named the start year: it wins over the plan's guess
AUD = str(plan.get("audience") or "researcher"); GOAL = str(plan.get("reader_goal") or "")
_PL = os.path.join(PW, "lang.txt") if PW else ""
LANG = svlib.pick_lang(Q, plan.get("lang"), os.environ.get("SURVEYOR_LANG") or (open(_PL, encoding="utf-8").read().strip() if _PL and os.path.exists(_PL) else None))
wr("lang.txt", LANG)  # the report is written and checked in Vietnamese, then delivered in LANG (svlib.localize)
NEEDS_IDEAS = True  # a survey is step 1 of a paper: always end with new directions
try: LEN = max(600, min(2400, int(re.findall(r"\d+", str(plan.get("length_words", "1500")))[0])))
except Exception: LEN = 1500
wr("plan.json", json.dumps(dict(plan, since=SINCE), ensure_ascii=False, indent=1))
wr("mode.txt", "proposal" if NEEDS_IDEAS else "survey"); wr("audience.txt", AUD)
wr("question.txt", Q)
wr("key_works.txt", "\n".join(t for t in plan.get("key_works", []) if isinstance(t, str)))
plan_md = f"Kế hoạch: viết cho {AUD} — {GOAL}\n" + "\n".join(f"- {s['q']} (nguồn: {', '.join(s.get('sources', []))}; đọc kỹ {s['reads']})" for s in SUBQ) + f"\nKhung thời gian: từ {SINCE[:4]}."
plan_md += f"\nĐộ rộng: {SCOPE} — {plan.get('scope_why', '')}"
wr("plan.md", plan_md); print("PLAN\n" + plan_md, flush=True)
log("plan")
def plan_estimate(cap, subqs, reads=None):
    webs = sum(min(2, len(s_.get("web_queries") or [])) + (1 if any(x in ("paper", "benchmark") for x in s_.get("sources") or ["paper"]) and s_.get("paper_queries") else 0) for s_ in subqs[:cap["subqs"]])
    r = reads if reads is not None else min(cap["total"], sum(min(cap["reads"], int(s_.get("reads") or 0)) for s_ in subqs[:cap["subqs"]]))
    return estimate(webs, r, cap["cov"], 2 * cap["cov"] + min(4, cap["front"]), max(NPICK, 2), NPICK, 12)
def say_estimate(where, est):
    tot = sum(est.values())
    print(f"ESTIMATE {where}: about ${tot:.2f} of model calls for scope={SCOPE} (budget ${MAX_USD:.2f}; ideas ${est['ideas']:.2f}, search ${est['search']:.2f}, "
          f"citation ${est['citation']:.2f}), ${sum(COST.values()):.2f} spent so far", flush=True)
    wr("estimate.json", json.dumps(dict(est, where=where, total=round(tot, 3)), indent=1)); return tot
_tot = say_estimate("after plan", plan_estimate(CAP, SUBQ))
if _tot > MAX_USD and not os.environ.get("SURVEYOR_BUDGET_OK") and not PARENT:
    alt = {k: round(sum(plan_estimate(CAPS[k], SUBQ).values()), 2) for k in ("narrow", "medium") if k != SCOPE}
    ask = {"estimate_usd": round(_tot, 2), "budget_usd": MAX_USD, "scope": SCOPE, "narrower": alt,
           "question": f"Khảo sát này ước tính tốn khoảng {_tot:.1f} USD, vượt ngân sách {MAX_USD:.1f} USD. Bạn muốn thu hẹp phạm vi hay vẫn chạy đủ?"}
    wr("ask_budget.json", json.dumps(ask, ensure_ascii=False)); print("ASK_BUDGET " + json.dumps(ask, ensure_ascii=False), flush=True); sys.exit(5)

# ---------- 2. search per sub-question ----------
sys.path.insert(0, HERE)
ALIAS = {}
def akey(title, url):
    m = re.search(r"arxiv\.org/(?:abs|pdf|html)/(\d{4}\.\d{4,5})", url or "")
    return "ax:" + m.group(1) if m else "t:" + re.sub(r"[^a-z0-9]", "", (title or "").lower())[:80]
POOL, PLOCK = {}, threading.Lock()  # id -> {"title","url","date","type","texts","score","hits","subqs","key"}
def author_names(authors):  # the APIs give authors as [{"name": ...}] or as plain names; keep the first three
    return [a.get("name", "") if isinstance(a, dict) else str(a) for a in (authors or []) if a][:3]
SEARCH_DONE = threading.Event()  # set when the search phase's time is up: late search results are ignored
def add(pid, title, url, date, typ, text, subq, score=0.0, authors=None):
    if not title or not url: return None
    if SEARCH_DONE.is_set() and threading.current_thread().name.startswith("search"): return None
    url = clean_url(url); title = str(title).replace("[", "(").replace("]", ")")
    with PLOCK:
        ks = {akey(title, url), akey(title, "")}
        pid = next((ALIAS[k] for k in ks if k in ALIAS), pid)
        for k in ks: ALIAS.setdefault(k, pid)
        e = POOL.setdefault(pid, {"title": title, "url": url, "date": str(date or "")[:10], "type": typ, "texts": [], "score": 0.0, "hits": 0, "subqs": set()})
        e["hits"] += 1; e["score"] = max(e["score"], float(score or 0)); e["subqs"].add(subq)
        d_ = str(date or "")[:10]
        if (d_ and not e["date"]) or (len(d_) > len(e["date"]) and d_[:4] == e["date"][:4]): e["date"] = d_  # a later hit with the month replaces a bare year
        if text and text not in e["texts"] and len(e["texts"]) < 4: e["texts"].append(text[:1200])
        if authors and not e.get("authors"): e["authors"] = author_names(authors)
    return pid
S2LOCK, S2LAST = threading.Lock(), [0.0]
def oa(q, subq, limit=15, sort="citationCount:desc"):  # Semantic Scholar bulk search, sorted by citations
    if failing("s2bulk"): return []
    yr = "" if subq == "key" else f"&year={(SINCE[:4] if sort.startswith('citation') else str(YEAR - 1))}-"
    u = "https://api.semanticscholar.org/graph/v1/paper/search/bulk?" + urllib.parse.urlencode({"query": q, "fields": "title,year,citationCount,externalIds,abstract,url,authors"}) + yr + "&sort=" + sort
    d = svlib.cget(u)
    for attempt in range(3 if d is None else 0):
        with S2LOCK:  # one bulk call at a time, >=1.5 s apart (shared public quota)
            time.sleep(max(0, S2LAST[0] + 1.5 - time.time()))
            try: d = json.loads(urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "research-surveyor/3"}), timeout=30).read())
            except Exception: d = None
            S2LAST[0] = time.time()
        if d is not None: svlib.cput(u, d); break
        time.sleep(3 * (attempt + 1))
    if d is None: note_err("s2bulk"); return []
    qt = {w for w in re.findall(r"[a-z0-9]{3,}", q.lower())}
    out = []
    for p in d.get("data", [])[:200]:
        t = (p.get("title") or "") + " " + (p.get("abstract") or "")
        if not qt or len(qt & set(re.findall(r"[a-z0-9]{3,}", t.lower()))) / len(qt) < 0.6: continue
        ext = p.get("externalIds") or {}
        url = f"https://arxiv.org/abs/{ext['ArXiv']}" if ext.get("ArXiv") else (f"https://doi.org/{ext['DOI']}" if ext.get("DOI") else p.get("url"))
        pid = add("s" + str(ext.get("CorpusId") or p.get("paperId")), p.get("title"), url, str(p.get("year") or ""), "paper", " ".join(str(p.get("abstract") or "").split())[:1200], subq,
                  0.3 + min(0.4, math.log1p(p.get("citationCount") or 0) / 20), p.get("authors"))
        if pid: POOL[pid]["cites"] = max(POOL[pid].get("cites", 0), p.get("citationCount") or 0); out.append(pid)
        if len(out) >= limit: break
    return out
def mcp(tool, args):
    if failing("asta:" + tool): return None
    body = json.dumps({"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": tool, "arguments": args}}).encode()
    hdr = {"content-type": "application/json", "accept": "application/json, text/event-stream"}
    if os.environ.get("ASTA_API_KEY"): hdr["x-api-key"] = os.environ["ASTA_API_KEY"]
    url = "https://asta-tools.allen.ai/mcp/v1" if os.environ.get("ASTA_API_KEY") else "https://api.semanticscholar.org/mcp"
    hit = svlib.cget(url + body.decode())
    if hit is not None: return hit
    for attempt in range(2):
        try:
            raw = urllib.request.urlopen(urllib.request.Request(url, data=body, headers=hdr), timeout=40).read().decode()
            txt = json.loads([l for l in raw.splitlines() if l.startswith("data:")][-1][5:])["result"]["content"][0]["text"]
            try: out = json.loads(txt)
            except Exception: note_err("asta:" + tool); return None
            svlib.cput(url + body.decode(), out); return out
        except Exception:
            time.sleep(1.5)
    note_err("asta:" + tool); return None
def arxiv(words, subq, limit=10, author=None):
    ws = [w for w in dict.fromkeys(words) if re.fullmatch(r"[A-Za-z][A-Za-z0-9-]{2,}", w)][:5]
    if len(ws) < (1 if author else 2): return []
    q = " AND ".join(([f"au:{author}"] if author else []) + [f"all:{w}" for w in ws])
    u = "https://export.arxiv.org/api/query?" + urllib.parse.urlencode({"search_query": q, "max_results": limit, "sortBy": "relevance"})
    raw = svlib.cget(u)
    if raw is None:
        try: raw = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "research-surveyor/3"}), timeout=20).read().decode("utf-8"); svlib.cput(u, raw)
        except Exception: note_err("arxiv"); return []
    import xml.etree.ElementTree as ET
    ns = {"a": "http://www.w3.org/2005/Atom"}; out = []
    try: root = ET.fromstring(raw)
    except ET.ParseError: return []
    for e in root.findall("a:entry", ns):
        m = re.search(r"abs/(\d{4}\.\d{4,5})", e.findtext("a:id", "", ns))
        if not m: continue
        pid = add("a" + m.group(1), " ".join(e.findtext("a:title", "", ns).split()), f"https://arxiv.org/abs/{m.group(1)}", e.findtext("a:published", "", ns)[:10], "paper",
                  " ".join(e.findtext("a:summary", "", ns).split())[:1200], subq, 0.5, [{"name": " ".join(a.findtext("a:name", "", ns).split())} for a in e.findall("a:author", ns)])
        if pid: out.append(pid)
    return out
def clean_url(u):
    m = re.match(r"https?://api\.unpaywall\.org/v2/(10\.[^?\s]+)", u or "")
    return (f"https://doi.org/{m.group(1)}" if m else (u or "")).replace("(", "%28").replace(")", "%29")
def paper_url(pp, fallback=""):
    ext = pp.get("externalIds") or {}
    if ext.get("ArXiv"): return f"https://arxiv.org/abs/{ext['ArXiv']}"
    if ext.get("DOI"): return f"https://doi.org/{ext['DOI']}"
    m = re.search(r"https?://\S+?(?=,|\s|$)", str((pp.get("openAccessInfo") or {}).get("disclaimer", "")))
    return clean_url(m.group(0)) if m else (pp.get("url") or fallback)
def snippet(q, subq, limit=30):
    d = mcp("snippet_search", {"query": q, "limit": limit}) or {}
    out = []
    for x in d.get("data", []):
        pp = x.get("paper", {}); cid = str(pp.get("corpusId") or "")
        if not cid: continue
        y = str(pp.get("publicationDate") or pp.get("year") or "")  # the full date first: a bare year cannot be placed against the window
        if y[:4].isdigit() and y[:4] < SINCE[:4] and subq != "key": continue
        out.append(add("s" + cid, pp.get("title"), paper_url(pp, f"https://www.semanticscholar.org/p/{cid}"), y, "paper",
                       " ".join(str((x.get("snippet") or {}).get("text", "")).split()), subq, x.get("score"), pp.get("authors")))
    return [o for o in out if o]
def relevance(q, subq):
    d = mcp("search_papers_by_relevance", {"keyword": q, "limit": 20, "fields": "title,abstract,year,publicationDate,externalIds,url,authors", "publication_date_range": SINCE + ":"}) or {}
    return [add("s" + str(pp.get("corpusId") or pp.get("paperId")), pp.get("title"), paper_url(pp, pp.get("url") or ""), pp.get("publicationDate") or pp.get("year"), "paper",
                " ".join(str(pp.get("abstract") or "").split())[:1000], subq, 0.4, pp.get("authors")) for pp in d.get("data", [])]
def web(q, subq, kind):
    want = ("research papers (arXiv or venue pages)" if kind == "paper" else
            "practical sources: GitHub repos, official docs, engineering blogs, product pages, benchmarks or news; no academic papers")
    out = claude(f"Use WebSearch for: {q}\nReturn ONLY a JSON list (max 8) of {want} found: "
                 '[{"title":"...","url":"...","date":"YYYY-MM or empty","type":"paper|repo|docs|blog|product|benchmark|news","what":"one line: what it is and what it shows","signal":"stars/licence/company/venue if shown"}]',
                 tools=["WebSearch"], turns=3, timeout=120)
    res = []
    for r in js(out, []):
        if isinstance(r, dict) and r.get("url") and r.get("title"):
            pid = "w" + re.sub(r"\W+", "", r["url"].lower())[-40:]
            res.append(add(pid, r["title"], r["url"], r.get("date"), r.get("type") or kind, (r.get("what") or "") + (f" ({r['signal']})" if r.get("signal") else ""), subq, 0.5))
    return [x for x in res if x]
REUSED = {x["id"] for x in SUBQ if x.get("reuse") is True and x["id"] in {y.get("id") for y in PPLAN.get("subqs", [])}}
for e in PEV:  # earlier evidence becomes candidates again (kept sub-questions keep their sources)
    sq = [q for q in e.get("subqs", []) if q in REUSED] or ["prev"]
    for q in sq:
        pid = add(e["id"], e.get("title"), e.get("url"), e.get("date"), e.get("source_type", "paper"), e.get("what") or "", q, 0.6 if q != "prev" else 0.3)
        if pid and pid != e["id"] and e["id"] in PDEEP: PDEEP[pid] = PDEEP[e["id"]]
if PARENT:
    import shutil
    for f in os.listdir(os.path.join(PW, "fulltext")) if os.path.isdir(os.path.join(PW, "fulltext")) else []:
        if not os.path.exists(os.path.join(W, "fulltext", f)): shutil.copy(os.path.join(PW, "fulltext", f), os.path.join(W, "fulltext", f))
def snowball(url, subq):  # papers citing / cited by a closest work (Semantic Scholar graph)
    m = re.search(r"arxiv\.org/(?:abs|pdf)/(\d{4}\.\d{4,5})", url or ""); d = re.search(r"doi\.org/(10\.\S+)", url or "")
    key = f"arXiv:{m.group(1)}" if m else (f"DOI:{d.group(1)}" if d else None)
    out = []
    for rel_ in ("citations", "references") if key else ():
        su = f"https://api.semanticscholar.org/graph/v1/paper/{key}/{rel_}?fields=title,year,externalIds,abstract,citationCount,authors&limit=40"
        r = svlib.cget(su)
        for attempt in range(3 if r is None else 0):
            with S2LOCK:
                time.sleep(max(0, S2LAST[0] + 1.5 - time.time()))
                try: r = json.loads(urllib.request.urlopen(urllib.request.Request(su, headers={"User-Agent": "research-surveyor/3"}), timeout=30).read())
                except Exception: r = None
                S2LAST[0] = time.time()
            if r is not None: svlib.cput(su, r); break
            time.sleep(3)
        for x in (r or {}).get("data", []):
            p = x.get("citingPaper") or x.get("citedPaper") or {}; ext = p.get("externalIds") or {}
            if not p.get("title"): continue
            u = f"https://arxiv.org/abs/{ext['ArXiv']}" if ext.get("ArXiv") else (f"https://doi.org/{ext['DOI']}" if ext.get("DOI") else "")
            pid = add("s" + str(ext.get("CorpusId") or p.get("paperId")), p["title"], u, str(p.get("year") or ""), "paper", " ".join(str(p.get("abstract") or "").split())[:1200], subq,
                      0.3 + min(0.4, math.log1p(p.get("citationCount") or 0) / 20), p.get("authors"))
            if pid: POOL[pid]["cites"] = max(POOL[pid].get("cites", 0), p.get("citationCount") or 0); out.append(pid)
    return out
def pool_dump(): return {k: dict(v, subqs=sorted(v["subqs"])) for k, v in POOL.items()}
def pool_load(dd): POOL.clear(); POOL.update({k: dict(v, subqs=set(v["subqs"])) for k, v in dd.items()})
CKEY = json.dumps([Q, SINCE, datetime.date.today().isoformat(), [s_.get("q") for s_ in SUBQ], plan.get("key_works")], ensure_ascii=False)
_ck = svlib.cget("ckpt|search|" + CKEY)
if isinstance(_ck, dict) and _ck.get("pool"):
    pool_load(_ck["pool"]); ALIAS.update(_ck.get("alias") or {}); print("RESUMED search from the interrupted run's cache", flush=True)
else:
    pool = SP = cf.ThreadPoolExecutor(16, thread_name_prefix="search")
    jobs = [pool.submit(snippet, Q[:400], "all", 60)]
    if DEEPDIR and PARENT:  # snowball around the closest works of the chosen direction
        pi = pload("ideas.json", {}).get("picked", [])
        best = max(pi, key=lambda i: len(toks(DEEPDIR) & toks(json.dumps(i, ensure_ascii=False))), default={}) if pi else {}
        for c in ((best.get("prior_art") or {}).get("closest") or [])[:4]:
            if isinstance(c, dict) and c.get("url"): jobs.append(pool.submit(snowball, c["url"], SUBQ[0]["id"]))
    for s in SUBQ:
        if s["id"] in REUSED: continue  # evidence already gathered for this sub-question
        srcs = s.get("sources") or ["paper"]
        paperish = any(x in ("paper", "benchmark") for x in srcs)
        practical = any(x != "paper" for x in srcs)
        for p in s.get("passages", [])[:3]: jobs.append(pool.submit(snippet, p, s["id"], 30))
        for k_, p in enumerate(s.get("paper_queries", [])[:4]):
            jobs.append(pool.submit(relevance, p, s["id"])); jobs.append(pool.submit(snippet, p, s["id"], 20))
            if k_ < 2: jobs.append(pool.submit(oa, p, s["id"]))  # bulk search is rate-limited (one call at a time): 2 per sub-question
        for p in s.get("web_queries", [])[:2]: jobs.append(pool.submit(web, p, s["id"], "practice" if practical else "paper"))
        if paperish and s.get("paper_queries"): jobs.append(pool.submit(web, s["paper_queries"][0] + f" arXiv {YEAR}", s["id"], "paper"))
    keyj = [(t, pool.submit(snippet, t, "key", 5)) for t in plan.get("key_works", [])[:8] if isinstance(t, str)] + [(t, pool.submit(oa, t, "key", 3)) for t in plan.get("key_works", [])[:8] if isinstance(t, str)]
    cf.wait(jobs + [j for _, j in keyj], timeout=max(45.0, 0.22 * BUDGET))  # searches still running after this are dropped
    with PLOCK: SEARCH_DONE.set()
    SP.shutdown(wait=False, cancel_futures=True)
    def tok(t): return set(re.findall(r"[a-z0-9]+", (t or "").lower()))
    for t, j in keyj:
        for pid in (j.result() if j.done() and not j.cancelled() and j.exception() is None else None) or []:
            v = POOL.get(pid); a = tok(t)
            if v and a and len(a & tok(v["title"])) / len(a) >= 0.7: v["key"] = True
    with PLOCK: svlib.cput("ckpt|search|" + CKEY, {"pool": pool_dump(), "alias": dict(ALIAS)})
log(f"search ({len(POOL)} candidates)")

# ---------- 3. screen per sub-question ----------
def rank(v): return (8 if v.get("key") else 0) + 0.5 * math.log1p(v.get("cites", 0)) + 10 * v["score"] + math.log1p(v["hits"]) + 0.5 * len(v["subqs"])
ranked = sorted(POOL.items(), key=lambda kv: -rank(kv[1]))[:260]
table = "\n".join(f"{pid}\t{','.join(sorted(v['subqs']))}\t{v['date'][:4]}\t{v['type']}\t{clip(v['title'], 110)}\t{clip(v['texts'][0] if v['texts'] else '', 150)}" for pid, v in ranked)
subtab = "\n".join(f"{s['id']}: {s['q']} (sources: {', '.join(s.get('sources', []))}; read {s['reads']})" for s in SUBQ)
sel = js(claude(f"""Question: {Q}
Reader: {AUD}. Goal: {GOAL}
Sub-questions:\n{subtab}
Candidates (id, found-for, year, type, title, text):\n{table}
For each sub-question pick the sources that actually help answer it (any candidate may serve any sub-question; drop off-topic ones; merge duplicates, keep one id).
Return ONLY JSON: {{"q1": {{"keep": ["4-10 ids, best first"], "read": ["ids to read in full, as many as the plan's read count"]}}, ...}}""", model=WRITER, timeout=240), {})
KEEP, READ, _RQ = {}, [], []
for s in SUBQ:
    v = sel.get(s["id"], {}) if isinstance(sel, dict) else {}
    for pid in v.get("keep", []):
        if pid in POOL: KEEP.setdefault(pid, set()).add(s["id"])
    _RQ.append([pid for pid in v.get("read", [])[:s["reads"]] if pid in POOL])
for k_ in range(max([len(x) for x in _RQ] or [0])):  # round-robin over sub-questions up to the scope's total, so each keeps its best read
    for lst in _RQ:
        if k_ < len(lst) and lst[k_] not in READ and len(READ) < CAP["total"]:
            READ.append(lst[k_]); KEEP.setdefault(lst[k_], set()).update(s_["id"] for s_, l_ in zip(SUBQ, _RQ) if lst[k_] in l_)
for pid, v in POOL.items():
    if v.get("key") and pid not in KEEP: KEEP[pid] = (set(v["subqs"]) - {"key", "all"}) or {SUBQ[0]["id"]}
log(f"screen (keep {len(KEEP)}, read {len(READ)})")
EST_SCREEN = say_estimate(f"after screening ({len(READ)} full reads)", plan_estimate(CAP, SUBQ, len(READ)))

# ---------- 3b. evidence graph (no model tokens): who cites whom among the kept papers steers the reading list ----------
# The sub-questions are the report's facets. A hub (a kept paper many others cite) is a foundation: it gives its reading slot
# back unless it is a key work. Every branch (papers that cite each other or share references) and every sub-question that
# planned reads gets one; a paper from the top of a sub-question's list is read before one from the bottom.
LABEL = {s["id"]: " ".join(str(s.get("label") or "").split()[:6]) or " ".join(s["q"].split()[:6]) for s in SUBQ}
wr("facets.json", json.dumps([{"name": LABEL[s["id"]], "id": s["id"], "q": s["q"]} for s in SUBQ], ensure_ascii=False))
REL, ORDER = {}, {}
for s in SUBQ:  # each sub-question's keep list is best first
    v = sel.get(s["id"]) if isinstance(sel, dict) else None
    ks = [p for p in (v.get("keep", []) if isinstance(v, dict) else []) if p in KEEP]
    for n, p in enumerate(ks): REL[p] = max(REL.get(p, 0), round(1 - n / max(1, len(ks)), 3)); ORDER.setdefault(p, len(ORDER))
for p in KEEP: ORDER.setdefault(p, len(ORDER))
def facets_of(i): return [LABEL[q] for q in sorted(KEEP.get(i) or ()) if q in LABEL]
def direct(i): return bool(POOL.get(i, {}).get("key"))
def in_win(i): return in_window(POOL[i].get("date"), SINCE, POOL[i].get("url")) is not False  # unknown dates count as inside
def grow(i):
    v = POOL[i]
    return {"id": i, "title": v["title"], "url": v["url"], "date": v["date"], "oa_url": v.get("oa_url"), "corpus": i[1:] if i[:1] == "s" and i[1:].isdigit() else None, "facets": facets_of(i)}
with open(os.path.join(W, "graph_in.jsonl"), "w", encoding="utf-8") as f:
    for i in KEEP:
        if POOL[i]["type"] == "paper": f.write(json.dumps(grow(i), ensure_ascii=False) + "\n")
try: GR_OUT = subprocess.run([sys.executable, os.path.join(HERE, "search.py"), "graph", D, os.path.join(W, "graph_in.jsonl")], capture_output=True, text=True, timeout=90).stdout
except subprocess.TimeoutExpired: GR_OUT = "GRAPH status=none (timeout)"
try: G = json.load(open(os.path.join(W, "graph.json"), encoding="utf-8"))
except Exception: G = {}
CLUSTER, HUBS = G.get("clusters") or {}, set(G.get("hub_nodes") or [])
def plan_reads(read, keep, order, rel, cluster, hubs, facets_of, want, direct, in_win, paper, title, cap):
    # The reading list after the graph: a hub outside the window or below 0.8 relevance gives its slot back (a key work
    # never); one read per branch (2+ kept papers) and per wanted facet; a top-of-list paper inside the window replaces a
    # bottom-of-list one; then back to the planned count. The only read of a branch or a facet is never taken away.
    read, moves = list(read), []
    def sole(i):
        c = cluster.get(i)
        if c is not None and sum(cluster.get(j) == c for j in read) < 2: return True
        return any(sum(fn in facets_of(j) for j in read) < 2 for fn in facets_of(i) if fn in want)
    def pick(pool, why):
        for i in sorted(pool, key=lambda i: (not in_win(i), order.get(i, 999))):
            if i not in read and (i not in hubs or direct(i)):
                read.append(i); moves.append(f"read {i} ({why}): {title(i)}"); return
    for i in [i for i in read if i in hubs and not direct(i) and (not in_win(i) or rel.get(i, 0.5) < 0.8)]:
        read.remove(i); moves.append(f"background {i} (cited by many kept papers; not read as core): {title(i)}")
        pick([j for j in keep if paper(j) and set(facets_of(j)) & set(facets_of(i))], f"the slot {i} gave back")
    for c in sorted(set(cluster.values())):
        mem = [i for i in keep if cluster.get(i) == c and paper(i)]
        if len(mem) >= 2 and not any(i in read for i in mem): pick(mem, f"branch {c + 1} had no read")
    for fn in want:
        sup = [i for i in keep if fn in facets_of(i)]
        if sup and not any(i in read for i in sup): pick(sup, f"facet '{fn}' had no read")
    must = sorted([i for i in keep if (direct(i) or rel.get(i, 0) >= 0.85) and (i not in hubs or direct(i)) and in_win(i) and i not in read and paper(i)], key=lambda i: (not direct(i), -rel.get(i, 0)))
    for i in must:
        weak = sorted([j for j in read if paper(j) and not direct(j) and rel.get(j, 0.5) <= 0.35 and not sole(j)], key=lambda j: rel.get(j, 0.5))
        if not weak: break
        read[read.index(weak[0])] = i; moves.append(f"read {i} instead of {weak[0]} (top of its list): {title(i)}")
    def spare(i):  # a read that can go back to abstract depth without leaving its branch or a facet unread
        return not direct(i) and rel.get(i, 0.5) < 0.85 and paper(i) and not sole(i)
    while len(read) > cap:
        drop = next((i for i in sorted(read, key=lambda i: -order.get(i, 999)) if spare(i)), None)
        if not drop: break
        read.remove(drop); moves.append(f"abstract {drop} (made room): {title(drop)}")
    return read[:cap + 2], moves
_want = [LABEL[s["id"]] for s in SUBQ if s.get("reads", 0) > 0]
READ, MOVES = plan_reads(READ, list(KEEP), ORDER, REL, CLUSTER, HUBS, facets_of, _want, direct, in_win, lambda i: POOL[i]["type"] == "paper", lambda i: POOL[i]["title"][:90], max(len(READ), 1))
for i in READ: KEEP.setdefault(i, {SUBQ[0]["id"]})
open(os.path.join(W, "search_log.md"), "a", encoding="utf-8").write("\n".join(l for l in GR_OUT.splitlines() if l.startswith("GRAPH")) + "\n" + "\n".join("graph: " + m for m in MOVES) + "\n")
def gfields(i):  # what the report check and the page's graph read back from evidence.jsonl
    got = (DEEP.get(i) or {}).get("read_depth") == "full" if "DEEP" in globals() else True
    return {"relevance": REL.get(i), "closest": direct(i), "read_selected": i in READ and got, **({"read_failed": True} if i in READ and not got else {}),
            "facets": facets_of(i), "cluster": CLUSTER.get(i), "hub": i in HUBS, "in_window": in_win(i)}
def gsum():  # the citation structure the writers may describe (real edges only)
    if not G.get("edges") and not G.get("hubs"): return "No citation data this run: do not describe who cites whom."
    t = lambda i: POOL[i]["title"][:80] if i in POOL else ""
    br = "; ".join(f"branch {c + 1}: " + " | ".join(t(i) for i in KEEP if CLUSTER.get(i) == c)[:400] for c in sorted(set(CLUSTER.values())))
    fd = "; ".join(f"{h['title'][:80]} ({h.get('year')}, cited by {h['n']} kept papers) <{h.get('url')}>" for h in (G.get("hubs") or [])[:5])
    return (f"Citation structure of the kept papers (OpenAlex / Semantic Scholar references): {br or 'no branches'}. Foundations: {fd or 'none'}. "
            "Use it to describe the strands and name the foundations as background; never state that one paper cites another unless it follows from this.")
GSUM = gsum()
log(f"graph ({G.get('status', 'none')}, {len(G.get('edges') or [])} edges, {len(G.get('hubs') or [])} foundations, {len(MOVES)} reading changes)")

# ---------- 4. read: extract claims with VERBATIM quotes, checked by code against the text ----------
EXTRACT = f"""Research question: {Q}
Return ONLY JSON: {{"what": "what this source is and does in 2 sentences", "setting": "who/what was studied: population, data, task, conditions (one line)",
"claims": [{{"claim": "one finding relevant to the question, in plain English", "quote": "the sentence from the text that states it, copied EXACTLY character for character"}}],
"key_numbers": [{{"value": "...", "metric": "...", "setting": "dataset/task/conditions", "locator": "section/table"}}],
"limitations": "stated limits", "resources": "code repos, datasets, models or tools it releases or uses (names/links), else empty",
"maturity": "for tools: maintained? licence? who uses it; else empty", "gap_left": "what it does NOT do relative to the question"}}
2-5 claims. Only facts present in the text; numbers verbatim; if the text does not address the question, return claims: []."""
MODEL_RE = re.compile(r"\b(llama|mistral|mixtral|vicuna|qwen|gpt|gemma|phi|deepseek|falcon|opt|claude|gemini|yi|internlm|olmo|smollm)", re.I)
def verify_claims(e, text):
    src = norm(text); ok = []
    for c in e.get("claims") or []:
        q = norm(c.get("quote") if isinstance(c, dict) else "")
        if len(q) >= 25 and (q in src or q[:60] in src): ok.append(c)
    e["claims"] = ok
    tn = nums(text.replace(",", "."))  # a key number counts only if the number itself is in the text
    e["key_numbers"] = [k for k in e.get("key_numbers") or [] if isinstance(k, dict) and nums(str(k.get("value", "")).replace(",", ".")) and nums(str(k.get("value", "")).replace(",", ".")) <= tn]
    def near_model(k):  # a model named in the setting must appear near the number (tables carry their caption)
        ms = {m.lower() for m in MODEL_RE.findall(str(k.get("setting", "")))}
        if not ms: return True
        for n in nums(str(k.get("value", "")).replace(",", ".")):
            for o in [m.start() for m in re.finditer(r"(?<![\d.])" + re.escape(n) + r"(?![\d])", text)][:4]:
                w = text[max(0, o - 2500): o + 200]
                cap = w.rfind("TABLE [")  # inside a table: only its caption and rows decide the model
                if ms & {x.lower() for x in MODEL_RE.findall(w[cap:] if cap >= 0 else w)}: return True
        return False
    e["key_numbers"] = [k for k in e["key_numbers"] if near_model(k)]
    flat = " ".join(text.split()).lower()
    for k in e["key_numbers"]:  # a locator ("Table 3", "Section 4.2") the text does not show is blanked, never guessed
        loc = str(k.get("locator") or "").strip(); m = re.match(r"(?i)(table|tab\.|figure|fig\.|section|sec\.|§)\s*(\d+(?:\.\d+)*)", loc)
        if m: shown = re.search(r"(?i)\b" + m.group(1)[:3] + r"[a-z.]*\s*" + re.escape(m.group(2)) + r"\b", flat) or (m.group(1)[:1].lower() in "s§" and re.search(r"(?m)^## " + re.escape(m.group(2)) + r"\b", text))
        else: shown = not loc or loc.lower() in flat
        if not shown: k["locator"] = ""
    return e
def s2_meta(i):
    # non-arXiv papers: ask Semantic Scholar for the open-access PDF and the abstract (keyless, ~1 request/second)
    v = POOL[i]; m = re.search(r"doi\.org/(10\.\S+)", v["url"]); cid = i[1:] if i.startswith("s") and i[1:].isdigit() else None
    key = f"DOI:{m.group(1)}" if m else (f"CorpusId:{cid}" if cid else None)
    if not key or re.search(r"arxiv\.org", v["url"]): return False
    mu = f"https://api.semanticscholar.org/graph/v1/paper/{key}?fields=abstract,openAccessPdf,externalIds"; d = svlib.cget(mu); net = d is None
    for attempt in range(3):
        try:
            if d is None: d = json.loads(urllib.request.urlopen(urllib.request.Request(mu, headers={"User-Agent": "research-surveyor/3"}), timeout=20).read()); svlib.cput(mu, d)
            oa = (d.get("openAccessPdf") or {}).get("url")
            if oa: v["oa_url"] = oa
            if (d.get("externalIds") or {}).get("ArXiv"): v["oa_url"] = f"https://arxiv.org/abs/{d['externalIds']['ArXiv']}"
            if d.get("abstract") and d["abstract"][:200] not in " ".join(v["texts"]): v["texts"].insert(0, d["abstract"][:1500])
            return net
        except Exception:
            d = None; time.sleep(1.5 * (attempt + 1))
def fetch_all(ids):
    ids = [i for i in ids if i not in PDEEP and not os.path.exists(os.path.join(W, "fulltext", f"{i}.txt"))]  # a rerun keeps texts already fetched
    for i in ids:
        if POOL[i]["type"] == "paper" and s2_meta(i): time.sleep(1.0)  # keyless Semantic Scholar: ~1 request a second
    want = [{"id": i, "title": POOL[i]["title"], "url": POOL[i]["url"], "oa_url": POOL[i].get("oa_url")} for i in ids if POOL[i]["type"] == "paper"]
    if not want: return
    p = os.path.join(W, "fulltext_wanted.jsonl")
    with open(p, "w") as f:
        for r in want: f.write(json.dumps(r, ensure_ascii=False) + "\n")
    subprocess.run([sys.executable, os.path.join(HERE, "fetch.py"), p, os.path.join(W, "fulltext"), "8000", Q[:300]], capture_output=True, text=True, timeout=180)
def extract(i):
    if i in PDEEP: return i, {k: v for k, v in PDEEP[i].items() if k not in ("id", "title", "url", "date", "source_type", "subqs")}
    r = POOL[i]; p = os.path.join(W, "fulltext", f"{i}.txt")
    text = open(p, encoding="utf-8").read() if os.path.exists(p) else ""
    if text: out = claude(f"Source: {r['title']}\nURL: {r['url']}\nText:\n{text}\n\n" + EXTRACT, timeout=150)
    elif r["type"] != "paper": out = claude(f"Read this source with ONE WebFetch call: {r['url']}\nTitle: {r['title']}\nFor the quote field copy sentences exactly as they appear on the page.\n" + EXTRACT, tools=["WebFetch"], turns=2, timeout=150)
    else: out = ""  # papers without open full text: fall back to abstract/passages below
    e, depth = js(out, {}), "full"
    bad = re.search(r"(?i)could not (be )?(retriev|access|fetch)|permission error|no content|not accessible|unable to (access|read)", json.dumps(e, ensure_ascii=False))
    if not e or bad or len(str(e.get("what") or "")) < 30:
        e = {}
    if e and text: e = verify_claims(e, text)
    elif e: e["claims"] = [dict(c, unchecked=True) for c in e.get("claims") or [] if isinstance(c, dict)]  # web page text not kept: quotes cannot be checked
    if not e and r["texts"]:
        e = js(claude(f"Source: {r['title']}\nPassages:\n" + "\n".join(r["texts"]) + "\n\n" + EXTRACT, timeout=90), {}); depth = "snippet"
        if len(str(e.get("what") or "")) < 30: e = {}
        else: e = verify_claims(e, "\n".join(r["texts"]))
    return i, (dict(e, read_depth=depth) if e else None)
fetch_all(READ)
with cf.ThreadPoolExecutor(14) as pool: DEEP = {i: e for i, e in pool.map(extract, READ) if e}
log(f"read ({len(DEEP)} read in full)")

def build_ev():
    out = []
    for pid, sq in KEEP.items():
        v = POOL[pid]; ax = re.search(r"arxiv\.org/(?:abs|pdf)/(\d{2})(\d{2})\.", v["url"] or "")
        if not v["date"] and ax: v["date"] = f"20{ax.group(1)}-{ax.group(2)}"
        e = {"id": pid, "title": v["title"], "url": v["url"], "date": v["date"], "authors": v.get("authors") or [], "source_type": v["type"], "subqs": sorted(sq), **gfields(pid)}
        if pid in DEEP: e.update(DEEP[pid])
        else: e.update(read_depth="snippet" if v["texts"] else "metadata", what=clip(" … ".join(v["texts"]), 400))
        out.append(e)
    return out
ev = build_ev()

# ---------- 5. coverage: one round of targeted search for thin sub-questions ----------
def digest(ev, n=160):
    return "\n".join(f"[{e['id']}] ({','.join(e['subqs'])}; {e.get('read_depth')}; {e['source_type']}) {clip(e['title'], 90)}: {clip(e.get('what'), n)}" for e in ev)
gaps = []
def coverage_round():
    global gaps
    gaps = js(claude(f"""Question: {Q}
    Sub-questions:\n{subtab}
    Evidence gathered so far:\n{digest(ev)}
    Which sub-questions are still thin or one-sided (no number, no source of the needed type, only one side of a comparison)? At most {CAP["cov"]}; return [] if the evidence already answers the question (more reading would not change the answer).
    Return ONLY JSON: [{{"subq": "q2", "missing": "...", "kind": "paper|practice", "queries": ["2 queries in English"]}}] or [] if coverage is fine.""", model=WRITER, timeout=180), [])
    gaps = [g for g in gaps if isinstance(g, dict) and g.get("subq") in {s["id"] for s in SUBQ}][:CAP["cov"]] if isinstance(gaps, list) else []
    if gaps:
        found = []
        with cf.ThreadPoolExecutor(8) as pool:
            jobs = []
            for g in gaps:
                for q in g.get("queries", [])[:2]:
                    jobs.append((g["subq"], pool.submit(web, q, g["subq"], "paper" if g.get("kind") == "paper" else "practice")))
                    if g.get("kind") == "paper": jobs.append((g["subq"], pool.submit(snippet, q, g["subq"], 15)))
            for sq, j in jobs:
                for pid in (j.result() or [])[:3]:
                    if pid not in KEEP: KEEP[pid] = {sq}; found.append(pid)
                    else: KEEP[pid].add(sq)
        more = found[:min(2 * len(gaps), max(1, CAP["total"] + 2 - len(READ)))] if left() > 0.4 * BUDGET else []  # behind schedule: abstract depth
        fetch_all(more)
        with cf.ThreadPoolExecutor(8) as pool: DEEP.update({i: e for i, e in pool.map(extract, more) if e})
def srctext_raw(sid):
    p = os.path.join(W, "fulltext", f"{sid}.txt")
    return open(p, encoding="utf-8").read() if os.path.exists(p) else ""
# ---------- 5b. frontier: methods recent sources name as state of the art / main baselines must be in the evidence ----------
def named(title, n):  # strict: the title is the work's own name
    return re.match(re.escape(n.lower()) + r"(\s*:|\s|$)", (title or "").lower().strip()) is not None
GENERIC = {"neural", "network", "networks", "learning", "deep", "model", "models", "based", "using", "method", "methods", "data", "paper", "approach",
           "system", "systems", "recent", "study", "results", "analysis", "large", "towards", "efficient", "fast", "real", "time", "novel", "high",
           "performance", "framework", "benchmark", "survey", "arxiv", "with", "from", "this", "that", "their", "these", "show", "propose", "proposed"}
GEN5 = {w[:5] for w in GENERIC}
def stems(t): return {w[:5] for w in toks(t)} - GEN5  # word starts, so decode / decoder / decoding match
TOPIC = stems(" ".join([Q] + [" ".join([s_.get("q", ""), s_.get("label") or ""] + (s_.get("paper_queries") or []) + (s_.get("web_queries") or [])) for s_ in SUBQ]
                       + [t for t in plan.get("key_works", []) if isinstance(t, str)]))
def on_topic(pid, need=2):  # the question's own words in the title and abstract: a look-up by name can land in another field
    v = POOL.get(pid) or {}  # (QA 3.13.1: "Libra" -> Libra R-CNN, object detection: 0; a recency hit on EEG: 1)
    return len(TOPIC & stems((v.get("title") or "") + " " + " ".join(v.get("texts") or [])[:1500])) >= need
def resolve(n):
    c = [p for p, v in POOL.items() if v.get("url") and named(v.get("title"), n) and on_topic(p, 1)]  # the name already matched the title
    if not c: c = [p for p in snippet(f"{n} paper", "key", 5) + oa(n, "key", 5) if p and named(POOL[p].get("title"), n) and on_topic(p, 1)]
    return n, max(c, key=lambda p: POOL[p].get("cites", 0)) if c else None
def as_ev(pid):
    if pid in {e["id"] for e in ev}: return None
    v = POOL[pid]
    return {"id": pid, "title": v["title"], "url": v["url"], "date": v["date"], "source_type": v["type"], "read_depth": "snippet", "what": clip(" ".join(v["texts"]), 600), "subqs": sorted(v["subqs"])}
FRONT, FR, RH = [], [], []
def frontier_round():
    global FRONT, FR, RH
    recent_full = [e for e in ev if e.get("read_depth") == "full" and ((e.get("date") or "0")[:4] >= str(YEAR - 1) or e.get("source_type") != "paper")]
    txt = "\n\n".join(f"## {e['title']}\n" + (clip(srctext_raw(e["id"]), 5000) or clip(json.dumps({k: e.get(k) for k in ("what", "claims", "key_numbers")}, ensure_ascii=False), 3000)) for e in recent_full[:10])
    FRONT = js(claude(f"Topic: {Q}\nFrom these recent papers and practice sources (docs, repos), list up to 8 methods/systems they name as current state of the art or as main baselines to beat (short names exactly as written, e.g. 'EAGLE-3'). Return ONLY a JSON list of strings.\n\n{txt}", timeout=90), []) if txt else []
    with cf.ThreadPoolExecutor(6) as pool: FR = list(pool.map(resolve, [n for n in FRONT if isinstance(n, str) and 1 < len(n) < 40][:8])) if isinstance(FRONT, list) else []
    # recency sweep: most-cited papers of the last ~12 months on the main queries
    rq = [q for s_ in SUBQ for q in (s_.get("paper_queries") or [])[:1]][:4] if left() > 0.5 * BUDGET else []  # behind: no recency sweep
    rq += [rq[0] + " survey", rq[0] + " benchmark"] if rq else []
    with cf.ThreadPoolExecutor(4) as pool: RH = [h for lst in pool.map(lambda q: oa(q, "recent", 15), rq) for h in lst]
    RH = sorted({h for h in RH if on_topic(h) and (POOL[h]["date"] or "0")[:7] >= (datetime.date.today() - datetime.timedelta(days=400)).isoformat()[:7]}, key=lambda h: -POOL[h].get("cites", 0))[:5]
    have = {e["id"] for e in ev}
    NEW = list(dict.fromkeys([p for _, p in FR if p and p not in have and (p not in POOL or in_win(p))] + [h for h in RH if h not in have]))[:CAP["front"] if left() > 0.4 * BUDGET else 2]
    if NEW:  # a look-up by name or citations can land in another field
        ok_ids = js(claude(f"Question: {Q}\nWhich of these works are about the question's own field (not merely sharing a word such as code, circuit or decoder)? "
                           "Return ONLY a JSON list of their ids.\n" + "\n".join(f"{i}\t{POOL[i]['title']}\t{clip(POOL[i]['texts'][0] if POOL[i]['texts'] else '', 200)}" for i in NEW), timeout=60), None)
        if isinstance(ok_ids, list): NEW = [i for i in NEW if i in ok_ids]
        NEW = NEW[:max(2, CAP["total"] - len(READ))]  # the scope's reading cap counts these reads too
    fetch_all(NEW)  # read them like any other source (full text when open, else abstract)
    with cf.ThreadPoolExecutor(8) as pool: XN = [x for x in pool.map(extract, NEW)]
    out = []
    for i, e in XN:
        v = POOL[i]
        e = dict(e, id=i, title=v["title"], url=v["url"], date=v["date"], source_type=v["type"], subqs=sorted(v["subqs"])) if e else as_ev(i)
        if e: out.append(e)
    return out

_ck = svlib.cget("ckpt|cover|" + CKEY + json.dumps(sorted(READ)))
if isinstance(_ck, dict) and _ck.get("pool"):
    pool_load(_ck["pool"]); ALIAS.update(_ck["alias"]); KEEP = {k: set(v) for k, v in _ck["keep"].items()}; DEEP.update(_ck["deep"])
    gaps, FRONT, FR, RH, FRNEW = _ck["gaps"], _ck["front"], [tuple(x) for x in _ck["fr"]], _ck["rh"], _ck["frnew"]; print("RESUMED coverage from the interrupted run's cache", flush=True)
else:
    with cf.ThreadPoolExecutor(2) as _p:  # coverage round and frontier/recency sweep run at the same time
        _c = _p.submit(coverage_round); _f = _p.submit(frontier_round)
        _c.result(); FRNEW = _f.result()
    svlib.cput("ckpt|cover|" + CKEY + json.dumps(sorted(READ)), {"pool": pool_dump(), "alias": dict(ALIAS), "keep": {k: sorted(v) for k, v in KEEP.items()}, "deep": DEEP,
                                                               "gaps": gaps, "front": FRONT, "fr": FR, "rh": RH, "frnew": FRNEW})
ev = build_ev()
_have = {e["id"] for e in ev}
ev += [e for e in FRNEW if e["id"] not in _have]
_have = {re.sub(r"\W", "", (e.get("title") or "").lower())[:50] for e in ev}
for h in (G.get("hubs") or [])[:4]:  # foundations the kept papers cite most
    if h.get("url") and h.get("title") and re.sub(r"\W", "", h["title"].lower())[:50] not in _have:
        ev.append({"id": h["id"], "title": h["title"], "url": h["url"], "date": str(h.get("year") or ""), "authors": h.get("authors") or [], "source_type": "paper",
                   "read_depth": "metadata", "relation": "foundational", "in_window": in_window(h.get("year"), SINCE, h.get("url")) is True, "cited_by_kept": h["n"], "subqs": [],
                   "what": f"Foundational work cited by {h['n']} of the kept papers (OpenAlex / Semantic Scholar references); background, not read."})
wr("gaps.json", json.dumps(gaps, ensure_ascii=False))
with open(os.path.join(W, "evidence.jsonl"), "w") as f:
    for e in ev: f.write(json.dumps(e, ensure_ascii=False) + "\n")
log(f"coverage ({len(gaps)} gaps; {len(ev)} sources)")
log(f"recency sweep (top cited recent: {[POOL[h]['title'][:30] for h in RH]})")
log(f"frontier ({len(FRONT) if isinstance(FRONT, list) else 0} named; added {[n for n, p in FR if p]})")

# ---------- 6. claim store: every checked quote gets a stable id; later steps cite ids, never retype sources ----------
CLAIMS = []
for e in ev:
    for k, c in enumerate(e.get("claims") or []):
        if isinstance(c, dict) and c.get("claim"):
            CLAIMS.append({"cid": f"{e['id']}#{k}", "src": e["id"], "title": clip(e["title"], 90), "setting": clip(e.get("setting"), 160),
                           "claim": clip(c["claim"], 260), "quote": clip(c.get("quote"), 300), "checked": not c.get("unchecked")})
    if not e.get("claims") and e.get("what"):  # abstract-level sources still count, marked as such
        CLAIMS.append({"cid": f"{e['id']}#a", "src": e["id"], "title": clip(e["title"], 90), "setting": clip(e.get("setting"), 160), "claim": clip(e["what"], 260), "quote": "", "checked": False, "abstract_only": True})
CL = {c["cid"]: c for c in CLAIMS}
EVI = {e["id"]: e for e in ev}
with open(os.path.join(W, "claims.jsonl"), "w") as f:
    for c in CLAIMS: f.write(json.dumps(c, ensure_ascii=False) + "\n")
FULL = [e for e in ev if e.get("read_depth") == "full"]
log(f"claims ({len(CLAIMS)} from {len({c['src'] for c in CLAIMS})} sources; {sum(c['checked'] for c in CLAIMS)} quote-checked)")

# ---------- 7. synthesis over claims + facet-level gap check against ALL evidence ----------
SYN_A = f"""Question: {Q}
Reader: {AUD}. Goal: {GOAL}
Claims (id, source, setting, claim):\n{ctab(CLAIMS)[:45000]}
Return ONLY JSON:
{{"answer": "2 plain Vietnamese sentences answering the question",
 "known": [5 {{"point": "one plain Vietnamese sentence (≤25 words)", "cids": ["claim ids that state exactly this, same population/setting"]}}],
 "methods": [5-8 {{"name": "main family of approaches (e.g. draft-model, self-drafting heads, ...)", "idea": "≤15 plain Vietnamese words", "examples": "representative works, foundational AND newest, comma-separated", "best": "best reported result with its setting, or empty", "cids": ["claim ids"]}}],
 "actors": "one plain sentence naming who builds or deploys this (labs, companies, organisations), with cids",
 "actor_cids": ["..."],
 "unused": [{{"src": "source id of a full-read source you did not use", "reason": "off-topic | duplicate | weaker than X | ..."}}]}}
Every full-read source ({', '.join(e['id'] for e in FULL)}) must appear in a known point, a method, or unused with a reason.
Describe the CURRENT state: when a newer work supersedes an older one (a later version, or a paper that beats it), state the newer result and cite it; older works only as background. Current state of the art named by the recent papers: {', '.join(n for n, p in FR if p) or 'n/a'} — at least one known point must say what the current best is, citing these.
Key works an expert expects (use them in known points if their claims are present): {'; '.join([t for t in plan.get('key_works', []) if isinstance(t, str)] + [n for n, p in FR if p])}
A known point may only cite claims whose setting matches it (e.g. symptomatic vs asymptomatic, model size, dataset)."""
SYN_B = f"""Question: {Q}
Reader: {AUD}. Goal: {GOAL}
Claims (id, source, setting, claim):\n{ctab(CLAIMS)[:45000]}
Propose 4 open research problems that matter for this reader, then CHECK each facet by facet (purpose, mechanism, evaluation/setting) against EVERY claim above: drop any that a claim already solves, and for partly solved ones say what is still genuinely open.
Return ONLY JSON: {{"gaps": [{{"gap": "one plain Vietnamese sentence: what is still open", "purpose": "...", "mechanism": "...", "evaluation": "...", "closest_cids": ["..."], "status": "open | partly", "covered_by": ["claim ids that already do part of it"]}}]}}"""
def _syn(p, need):
    for _ in range(2):
        r = js(claude(p, model=WRITER, timeout=300), {})
        if all(r.get(k) for k in need): return r
    return r
with cf.ThreadPoolExecutor(2) as _p:  # field summary and gap finding+check run in parallel
    _a = _p.submit(_syn, SYN_A, ("known",)); _b = _p.submit(_syn, SYN_B, ("gaps",))
    syn = dict(_a.result()); syn["gaps"] = _b.result().get("gaps", [])
wr("synthesis.json", json.dumps(syn, ensure_ascii=False, indent=1))
chk = [{"i": k, "status": g.get("status", "partly"), "by": g.get("covered_by", []), "remaining": g.get("gap")} for k, g in enumerate(syn["gaps"]) if isinstance(g, dict)]
GAPS = []
for g in chk if isinstance(chk, list) else []:
    try: base = syn["gaps"][int(g["i"])]
    except Exception: continue
    if g.get("status") == "solved" or not (g.get("remaining") or base.get("gap")): continue
    by = [str(b) for b in g.get("by", []) if isinstance(b, (str, int))]
    GAPS.append(dict(base, gap=g.get("remaining") or base["gap"], status=g.get("status"), covered_by=[b for b in by if not b.startswith("web:")],
                     recent=[{"title": POOL[b[4:]]["title"], "url": POOL[b[4:]]["url"]} for b in by if b.startswith("web:") and b[4:] in POOL]))
if not GAPS: GAPS = [dict(g) for g in syn.get("gaps", []) if isinstance(g, dict)][:3]
GAPS = sorted(GAPS, key=lambda g: -len(toks(DEEPDIR) & toks(json.dumps(g, ensure_ascii=False))))[:1] if DEEPDIR else GAPS[:max(NPICK, 2)]
log(f"synthesis + gap check ({len(GAPS)} gaps kept; statuses {[g.get('status') for g in GAPS]})")

# ---------- 7b. the field part of the page (state, methods, gaps) is written while ideas are generated ----------
WRULES = f"""Reader: {AUD}, smart but new to the topic. Goal: {GOAL}
Rules: Paragraphs of at most 3 sentences. Short sentences, one idea each, at most 2 numbers per sentence. Every number must say which model/system and which dataset or benchmark it comes from (e.g. "GPT-4o trên benchmark X"); never merge numbers from different setups into one statement. Explain each technical term the first time in a few plain words. No hedging chains. Do not write "trong các nguồn đã đọc" anywhere except the italic line. Never invent sources or numbers; a sentence may only cite the sources listed next to that point."""
def _cites0(ids): return [{"title": EVI[CL[c]["src"]]["title"], "url": EVI[CL[c]["src"]]["url"]} for c in ids if c in CL]
def write_field():
    fp = {"answer": syn.get("answer"), "methods": [dict(m, sources=_cites0(m.get("cids", []))) for m in syn.get("methods", []) if isinstance(m, dict)], "actors": syn.get("actors"), "actor_sources": _cites0(syn.get("actor_cids", [])),
          "known": [dict(point=k.get("point"), sources=_cites0(k.get("cids", []))) for k in syn.get("known", []) if isinstance(k, dict)],
          "gaps": [dict(gap=g["gap"], partly_done_by=_cites0(g.get("covered_by", [])) + g.get("recent", [])) for g in GAPS]}
    nsrc, nfull = len(ev), sum(e.get("read_depth") == "full" for e in ev)
    return claude(f"""Write part of a short Vietnamese research brief answering: {Q}
Use ONLY this material (links included):\n{json.dumps(fp, ensure_ascii=False)[:30000]}
Exact structure, nothing else (no title line, no other sections):
## Hiện trạng: 5 điều cần biết
5 bullets, one plain sentence each, each ending with its source link(s). Then one bullet on who builds or deploys this (actors), with links.
## Các cách làm chính
A table | Cách làm | Ý tưởng | Công trình tiêu biểu | Kết quả tốt nhất | from methods, one row per family, every work linked (from sources), foundational and newest works both included.
## Khoảng trống
A first line in italics: _Dựa trên {nsrc} nguồn ({nfull} bài đọc toàn văn, còn lại đọc tóm tắt)._ Then 3 bullets, one sentence each, starting with "Chưa thấy" or stating the problem directly. If a gap is partly done, name who did part of it.
At most 650 words (tables included).
{GSUM}
{WRULES}""", model=WRITER, timeout=300)
FIELD = None if DEEPDIR else cf.ThreadPoolExecutor(1).submit(write_field)

# ---------- 8. ideas: over-generate per gap, judge with an anchored rubric + assumption check, prior-art check facet by facet ----------
RES = "\n".join(f"- {clip(e['title'], 80)}: {clip(e.get('resources'), 200)} ({e['url']})" for e in ev if e.get("resources"))
def gapscan(g):  # what recent work already exists around this open problem
    out = claude(f"""Open research problem: {g['gap']} (topic: {Q})
Use WebSearch (up to 3 searches, different wordings; include arXiv {YEAR - 1}-{YEAR}, GitHub, framework release notes) to list the most recent work that already attacks this problem or its obvious next steps.
Return ONLY a JSON list (max 8): [{{"title": "...", "url": "...", "date": "YYYY-MM", "what": "one line: what it already does"}}]""", model=SCOUT, tools=["WebSearch"], turns=4, timeout=180)
    return [r for r in js(out, []) if isinstance(r, dict) and r.get("title")]
_left_est = sum(v for k, v in plan_estimate(CAP, SUBQ, len(READ)).items() if k in ("ideas", "write", "linker", "citation", "finish"))
TRIM = sum(COST.values()) + _left_est > 1.15 * MAX_USD and not os.environ.get("SURVEYOR_BUDGET_OK")
if TRIM: print(f"BUDGET_TRIM spent ${sum(COST.values()):.2f} + ~${_left_est:.2f} to go is over the ${MAX_USD:.2f} budget: no gap scan, no spare idea", flush=True)
with cf.ThreadPoolExecutor(3) as _gp: _scans = [[] for _ in GAPS] if TRIM else list(_gp.map(gapscan, GAPS[:1] if DEEPDIR else GAPS))
for g, sc_ in zip(GAPS, _scans): g["recent_work"] = sc_
log(f"  ideas.gapscan ({sum(len(x) for x in _scans)} recent works found)")
def _profile():  # research/profile.md written at onboarding: the owner's field, resources, own papers
    d = D
    for _ in range(3):
        d = os.path.dirname(d); f_ = os.path.join(d, "profile.md")
        if os.path.exists(f_): return clip(open(f_, encoding="utf-8").read(), 2500)
    return ""
PROFILE = _profile()
LENSES = ("reverse an assumption every source makes; explain why two sources disagree; carry a mechanism over from another field; "
          "remove the expensive part and see what breaks; measure what everyone only claims; build the missing test set; "
          "combine two methods whose weaknesses differ; find where the popular method fails")
def gen(g):
    out = js(claude(f"""Question: {Q}\nOpen problem: {g['gap']}\nRecent work that ALREADY exists around it (do not propose any of these or their obvious next step):\n{json.dumps(g.get('recent_work', []), ensure_ascii=False)[:3500]}\nClosest evidence:\n{ctab([CL[c] for c in g.get('closest_cids', []) + g.get('covered_by', []) if c in CL])}
Code, datasets and tools seen in the sources:\n{RES[:4000]}
{"All 4 must be concrete VARIANTS of the direction the user chose: " + DEEPDIR + ". " if DEEPDIR else ""}Propose {CAP["gen"]} DIFFERENT research directions that close this problem, useful to {AUD} and doable by a small team in 2-3 months. Avoid the obvious next step (a learned controller, an adaptive threshold, "apply X to Y"): in a fast field it is usually already published; prefer a mechanism or a setting/constraint the evidence shows nobody handles.
Give each direction a DIFFERENT angle and name it in "lens", from: {LENSES}. Make the last one a bet: higher risk, bigger payoff if it works.{(" At least one must build on the owner's own background, data or papers below." + chr(10) + "Owner:" + chr(10) + PROFILE) if PROFILE and not DEEPDIR else ""}
Return ONLY JSON list: [{{"title": "short Vietnamese name", "lens": "the angle used", "problem": "one plain sentence", "idea": "one plain sentence", "steps": ["2-4 steps, each ≤15 words"],
"dataset": "real, named dataset/benchmark", "baseline": "named method + source", "metric": "...", "artifact": "what will be released (code/dataset/model)",
"resources": "existing repo/dataset to start from, if any", "assumptions": ["2-4 things that must be true for this to work (data access, tools, compute)"],
"closest": ["claim ids"], "value": "who benefits and what paper/decision it enables, one sentence"}}]""", model=WRITER, timeout=240), [])
    return [dict(x, gap=g["gap"]) for x in out if isinstance(x, dict) and x.get("title")] if isinstance(out, list) else []
with cf.ThreadPoolExecutor(3) as pool: CANDS = [x for lst in pool.map(gen, GAPS[:1] if DEEPDIR else GAPS) for x in lst]
log(f"  ideas.gen ({len(CANDS)} candidates)")
judge = js(claude(f"""You judge research directions for {AUD}. Goal: {GOAL}
Evidence (for checking assumptions and novelty, most related first):\n{ctab(rel(json.dumps(CANDS, ensure_ascii=False), CLAIMS, 120))[:40000]}
Candidates:\n{json.dumps([{k: c.get(k) for k in ('title', 'problem', 'idea', 'dataset', 'baseline', 'assumptions', 'value', 'gap')} | {'n': n} for n, c in enumerate(CANDS)], ensure_ascii=False)[:30000]}
Score each 1-5 with these anchors:
value: 5 = enables a clear paper or decision for the reader; 3 = useful but incremental; 1 = generic, obvious, or a standard procedure (e.g. a protocol the field already prescribes).
novelty: 5 = no claim above covers its purpose+mechanism; 3 = same purpose done with a different mechanism or setting; 1 = a claim above already does it.
feasibility: start at 5; minus 1 for every assumption the evidence contradicts or leaves doubtful (e.g. data that a source says is not available); minus 1 if no real dataset is named.
Spread the scores: when most candidates get the same 3 or 4, compare them in pairs and separate them. Mark near-duplicates (same mechanism and experiment; a different dataset or model is still a duplicate).
Return ONLY JSON: [{{"n": 0, "value": 1, "novelty": 1, "feasibility": 1, "dup_of": null, "why": "one short plain Vietnamese sentence: the main strength, or for a weak one its weakest point"}}]""", model=WRITER, timeout=300), [])
SC = {int(j["n"]): j for j in judge if isinstance(j, dict) and str(j.get("n", "")).isdigit()} if isinstance(judge, list) else {}
for n, c in enumerate(CANDS): c["score"] = SC.get(n, {})
ranked = sorted([c for n, c in enumerate(CANDS) if SC.get(n, {}).get("dup_of") in (None, "", "null")],
                key=lambda c: -(2 * c["score"].get("value", 0) + 1.5 * c["score"].get("novelty", 0) + c["score"].get("feasibility", 0)))
def scout(idea):  # a skeptical reviewer searches freely for work that already does the idea
    out = claude(f"""You are a skeptical reviewer checking novelty. Idea: {idea.get('title')}: {idea.get('idea')}. Steps: {idea.get('steps')}. Setting: dataset {idea.get('dataset')}, metric {idea.get('metric')}.
Use WebSearch (up to 4 searches, different wordings: the mechanism, the goal, synonyms; include arXiv {YEAR - 1}-{YEAR} and GitHub) to find existing papers, repos or framework features that already do this idea or most of it.
Return ONLY a JSON list (max 6, closest first): [{{"title": "...", "url": "...", "date": "YYYY-MM", "what": "one line: what it does that overlaps"}}]""", model=SCOUT, tools=["WebSearch"], turns=6, timeout=200)
    res = []
    for r in js(out, []):
        if isinstance(r, dict) and r.get("url") and r.get("title"):
            res.append(add("w" + re.sub(r"\W+", "", r["url"].lower())[-40:], r["title"], r["url"], r.get("date"), "paper", r.get("what") or "", "kill", 0.6))
    return [x for x in res if x]
IDEA_TXT = {}  # source id -> passages of its full text that mention an idea's mechanism
def term_hit(term, words):  # every word of the term
    ws = [w[:5] for w in re.findall(r"[a-z0-9]{3,}", term.lower())]
    return bool(ws) and all(w in words for w in ws)
def passages(text, terms, n=3, width=700):
    sents = re.split(r"(?<=[.!?])\s+", " ".join(text.split()))
    wins = [" ".join(sents[k:k + 2]) for k in range(len(sents))]
    scored = []
    for w in wins:
        words = {x[:5] for x in re.findall(r"[a-z0-9]{3,}", w.lower())}
        h = sum(term_hit(t, words) for t in terms)
        if h: scored.append((h, w[:width]))
    out = []
    for h, w in sorted(scored, key=lambda x: -x[0]):
        if not any(w[:120] in o for o in out): out.append(w)
        if len(out) >= n: break
    return out
def abstract_hits(terms, skip=(), n=8):
    """Sources in the evidence whose title and abstract name the mechanism, best first (QA run 4: FiLM, abstract only, relevance 0.6)."""
    out = []
    for e in ev:
        if e["id"] in skip or not e.get("url"): continue
        txt = " ".join([e.get("title") or "", str(e.get("what") or "")] + list((POOL.get(e["id"]) or {}).get("texts") or []))[:4000]
        words = {x[:5] for x in re.findall(r"[a-z0-9]{3,}", txt.lower())}
        k = sum(term_hit(t, words) for t in terms)
        if k: out.append((k, e.get("relevance") or 0, e["id"], (passages(txt, terms, 1, 500) or [txt[:500]])[0]))
    return [(i, p_) for _, _, i, p_ in sorted(out, key=lambda x: (-x[0], -x[1]))[:n]]
def read_sources_near(idea):  # the full-read sources an idea is most likely to repeat: its own closest claims, then the most related
    full = [c for c in CLAIMS if (EVI.get(c["src"]) or {}).get("read_depth") == "full"]
    ids = [str(x).split("#")[0] for x in idea.get("closest") or []] + [c["src"] for c in rel(json.dumps(idea, ensure_ascii=False), full, 40)]
    return [i for i in dict.fromkeys(ids) if (EVI.get(i) or {}).get("read_depth") == "full"][:6]
def mechanism_passages(idea, terms):
    """The read sources near the idea, fetched again around its mechanism words (their focused first read may have cut the
    methods and appendix), and the passages that name the mechanism."""
    ids = read_sources_near(idea)
    if not ids or not terms: return {}
    import hashlib  # one folder per idea: ideas are checked in parallel and two may share a title
    out = os.path.join(W, "fulltext_idea", hashlib.md5(json.dumps(idea, ensure_ascii=False, sort_keys=True, default=str).encode()).hexdigest()[:10]); os.makedirs(out, exist_ok=True)
    wl = os.path.join(out, "wanted.jsonl")
    with open(wl, "w", encoding="utf-8") as f:
        for i in ids:
            v = POOL.get(i) or EVI[i]
            if v.get("url"): f.write(json.dumps({"id": i, "title": v.get("title"), "url": v.get("url"), "oa_url": v.get("oa_url")}, ensure_ascii=False) + "\n")
    try: subprocess.run([sys.executable, os.path.join(HERE, "fetch.py"), wl, out, "30000", " ".join(terms)[:300]], capture_output=True, text=True, timeout=120)
    except subprocess.TimeoutExpired: pass
    res = {}
    ids += [e["id"] for e in ev if e.get("read_depth") == "full" and e["id"] not in ids][:20]  # the rest of the full reads: their text is on disk
    for i in ids:
        p_ = os.path.join(out, f"{i}.txt")
        txt = (open(p_, encoding="utf-8").read() if os.path.exists(p_) else "") + "\n" + srctext_raw(i)
        ps = passages(txt, terms)
        if ps: res[i] = ps; IDEA_TXT.setdefault(i, []).extend(x for x in ps if x not in IDEA_TXT.get(i, []))
    return dict(sorted(res.items(), key=lambda kv: -sum(term_hit(t, {x[:5] for x in re.findall(r"[a-z0-9]{3,}", " ".join(kv[1]).lower())}) for t in terms))[:10])
def kill(idea):
    qs = js(claude(f"Idea: {idea.get('idea')}\nSteps: {idea.get('steps')}\nWrite 3 short search queries naming its core technique and setting generically (no idea name): 2 for papers, 1 for practice (GitHub issues/PRs, framework docs, release notes) where it may already be shipped. "
                   "Also 4-8 short English terms a paper doing this would use for the core mechanism, synonyms included (e.g. 'auxiliary loss', 'intermediate labels', 'multi-task'). "
                   "Return ONLY JSON {{\"paper\": [...], \"practice\": [...], \"terms\": [...]}}.", timeout=60), {})
    qs = qs if isinstance(qs, dict) else {}
    terms = [str(t) for t in (qs.get("terms") or []) if isinstance(t, str) and 2 < len(t) < 50][:8]
    MP = mechanism_passages(idea, terms)  # first the sources already read: their full text is at hand and costs nothing
    with cf.ThreadPoolExecutor(6) as tp:
        jobs = [tp.submit(scout, idea)] + \
               [tp.submit(web, str(q), "kill", "practice") for q in (qs.get("practice") or [])[:1]] + \
               [tp.submit(oa, str(q), "kill", 10, "publicationDate:desc") for q in (qs.get("paper") or [])[:2]] + \
               [tp.submit(snippet, str(q), "kill", 10) for q in (qs.get("paper") or [])[:2] + ([" ".join(terms[:5])] if terms else [])] + \
               [tp.submit(web, "arXiv " + " ".join(terms[:4]), "kill", "paper")] * bool(terms) + \
               [tp.submit(web, clip(idea.get("gap"), 200) + " existing method benchmark", "kill", "paper")]  # search with the gap's own wording too
        DOM = [w for w, _ in __import__("collections").Counter(w for s_ in SUBQ for q in (s_.get("paper_queries") or []) for w in re.findall(r"[a-z]{4,}", q.lower())).most_common(2)]
        mech = list(dict.fromkeys(w for t in terms[:3] for w in re.findall(r"[a-z]{4,}", t.lower()) if w not in DOM))[:6]
        mech2 = [w for w in re.findall(r"[a-z]{4,}", " ".join(terms[3:8]).lower()) if w not in DOM and w not in mech][:3]
        # AND tail" finds DART-Q, "decoder AND latency AND syndrome AND backlog" finds Zero-G and Triage
        jobs += [tp.submit(arxiv, DOM + mech[:3], "kill"), tp.submit(arxiv, DOM[:1] + mech[:3], "kill"),
                 tp.submit(arxiv, DOM[:1] + (mech[1:2] + mech[3:5] if len(mech) > 4 else mech2[:3]), "kill")]
        hits = list(dict.fromkeys(h for j in jobs for h in (j.result() or [])))
    for u in [POOL[h]["url"] for h in hits if "github.com/" in (POOL[h].get("url") or "")][:3]:  # a repo is read through its paper (QA: GNN-confidence-score -> 2606.08758)
        seg = (u.split("github.com/", 1)[1].split("/") + ["", ""])[:2]
        sur = ([x for x in re.findall(r"[A-Z][a-z]{3,}", seg[0])] or [""])[-1]
        if sur: hits += [h for h in arxiv(re.findall(r"[a-z]{4,}", seg[1].lower())[:2], "kill", 5, sur) if h not in hits]
    lst = "\n".join(f"- {POOL[h]['title']} | {POOL[h]['url']} | {clip(POOL[h]['texts'][0] if POOL[h]['texts'] else '', 200)}" for h in hits[:35])
    mp = "\n".join(f"- [{EVI[i]['title'][:90]}]({EVI[i]['url']}) (src {i}): " + " … ".join(ps) for i, ps in MP.items())
    AB = abstract_hits(terms, set(MP))
    ab = "\n".join(f"- [{EVI[i]['title'][:90]}]({EVI[i]['url']}) (src {i}, abstract): {p_}" for i, p_ in AB)
    v = js(claude(f"""Idea: {idea.get('title')}: {idea.get('idea')} (dataset {idea.get('dataset')}, metric {idea.get('metric')})
Passages from sources ALREADY READ IN FULL that mention the idea's mechanism ({', '.join(terms)}). Check them first: a source whose passage already does the idea
or its core mechanism is the closest work (list it first, its "shares" says so), and you may never say a source lacks what its passage shows:\n{mp or '(none)'}
Abstracts of the other sources in the evidence that name the mechanism (read only at abstract level): one that already does the idea or its core comparison is a closest work as well:\n{ab or '(none)'}
Prefer arXiv or peer-reviewed papers over ResearchGate pages, blogs or notebooks as closest when they cover the same; a GitHub repo with a paper is cited as its paper.
Web hits:\n{lst}\nEvidence claims (most related first):\n{ctab(rel(json.dumps(idea, ensure_ascii=False), CLAIMS, 150))[:45000]}
Compare facet by facet (purpose, mechanism, evaluation/setting). If a framework/repo already ships the mechanism, that counts as scooped for an engineering idea. For an evidence claim give its source id (the part before #) as "src"; for a web hit copy its url exactly. Return ONLY JSON {{"verdict": "clear | overlap | scooped", "closest": [{{"title": "...", "src": "", "url": "...", "shares": "which facets", "differs": "the precise remaining difference"}}], "narrowed": "what remains new, one sentence"}}""", model=WRITER, timeout=200), {})
    v = v if isinstance(v, dict) else {}
    URLS = {POOL[h]["url"] for h in hits}
    for c in v.get("closest", []) if isinstance(v.get("closest"), list) else []:
        if isinstance(c, dict):
            sid = str(c.get("src") or "").split("#")[0]
            if sid in EVI: c["url"], c["title"] = EVI[sid]["url"], EVI[sid]["title"]
            elif c.get("url") not in URLS: c["url"] = ""
    todo = []  # verify every statement about the closest works against their own text, in ONE call
    for c in v.get("closest", []) if isinstance(v.get("closest"), list) else []:
        if not isinstance(c, dict) or not c.get("url"): continue
        pp = next((x for x in list(EVI.values()) + list(POOL.values()) if x.get("url") == c["url"]), {})
        sid_ = pp.get("id") or str(c.get("src") or "").split("#")[0]
        text = ("Passages that name the idea's mechanism: " + " … ".join(MP[sid_]) + "\n" if sid_ in MP else "") + \
               clip(" ".join(pp.get("texts", [])) or pp.get("what") or "", 2000) + " " + clip(srctext_raw(sid_) if sid_ else "", 2500)
        if len(text.strip()) < 80: c["unverified"] = True
        else: todo.append((c, text))
    if todo:
        chk = js(claude(f"Idea: {idea.get('idea')}\n" + "\n\n".join(f"### Work {k}: {c.get('title')}\nText: {t}\nClaimed: shares = {c.get('shares')}; differs = {c.get('differs')}" for k, (c, t) in enumerate(todo))
                        + "\n\nFor each work: are the claimed statements true according to its text (a 'differs' that says the work lacks something the text shows it has is false: then ok=false and correct_differs states what the work does)? Does the work already do the idea (covers_idea), or its core mechanism with a different setting (partial)? "
                        "Return ONLY JSON [{\"k\": 0, \"ok\": true, \"correct_differs\": \"\", \"covers_idea\": false, \"partial\": false}]", model=WRITER, timeout=150), [])
        for r in chk if isinstance(chk, list) else []:
            try: c = todo[int(r["k"])][0]
            except Exception: continue
            if r.get("ok") is False and r.get("correct_differs"): c["differs"] = r["correct_differs"]; c["corrected"] = True
            if r.get("covers_idea") is True: v["verdict"] = "scooped"
            if r.get("partial") is True or r.get("covers_idea") is True: c["does_mechanism"] = True
        if isinstance(v.get("closest"), list):  # a work that already does the mechanism leads the comparison, so the page names it first
            v["closest"] = sorted(v["closest"], key=lambda c: not (isinstance(c, dict) and c.get("does_mechanism")))
            if any(isinstance(c, dict) and c.get("does_mechanism") for c in v["closest"]) and v.get("verdict") == "clear": v["verdict"] = "overlap"
    return dict(idea, prior_art=v or {"verdict": "overlap"}, terms=terms)
picked, used_gaps = [], set()
for c in ranked:  # one direction per gap first, then fill
    if len(picked) < NPICK and c["gap"] not in used_gaps: picked.append(c); used_gaps.add(c["gap"])
for c in ranked:
    if len(picked) < NPICK + CAP["spares"] and c not in picked: picked.append(c)
log("  ideas.judge")
with cf.ThreadPoolExecutor(5) as pool: checked = list(pool.map(kill, picked[:NPICK]))  # the spare is checked only when a pick is scooped
if picked[NPICK:] and not TRIM and any(i["prior_art"].get("verdict") == "scooped" for i in checked):
    with cf.ThreadPoolExecutor(3) as pool: checked += list(pool.map(kill, picked[NPICK:]))
log("  ideas.kill")
ok_ = [i for i in checked if i["prior_art"].get("verdict") != "scooped"]
if len(ok_) < min(NPICK, 2) and not DEEPDIR and left() > 0.35 * BUDGET:  # most ideas were already done: generate NEW ones that avoid what the check found, then check them
    done = "\n".join(f"- {i.get('title')}: {i.get('idea')} — already done by: " + "; ".join(f"{c.get('title')} ({c.get('url')})" for c in (i.get("prior_art") or {}).get("closest", [])[:3] if isinstance(c, dict))
                     for i in checked if i["prior_art"].get("verdict") == "scooped")
    def gen2(g):
        out = js(claude(f"""Question: {Q}\nOpen problem: {g['gap']}\nReader: {AUD}. Goal: {GOAL}
These ideas were checked and are ALREADY DONE by existing work:\n{done}
Propose 2 research directions that are clearly different from all of the above (different mechanism, or a setting/constraint the existing works do not handle, e.g. the reader's hardware, data or deployment limits), doable by a small team in 2-3 months.
Return ONLY JSON list: [{{"title": "short Vietnamese name", "problem": "one plain sentence", "idea": "one plain sentence", "steps": ["2-4 steps"], "dataset": "real named dataset", "baseline": "named method + source", "metric": "...", "artifact": "...", "resources": "...", "assumptions": ["..."], "closest": [], "value": "one sentence"}}]""", model=WRITER, timeout=240), [])
        return [dict(x, gap=g["gap"], score={"value": 3, "novelty": 3, "feasibility": 3}) for x in out if isinstance(x, dict) and x.get("title")] if isinstance(out, list) else []
    with cf.ThreadPoolExecutor(3) as pool: NEWC2 = [x for lst in pool.map(gen2, GAPS[:2]) for x in lst][:NPICK - len(ok_) + 2]
    CANDS += NEWC2
    with cf.ThreadPoolExecutor(4) as pool: checked += list(pool.map(kill, NEWC2))
    ok_ = [i for i in checked if i["prior_art"].get("verdict") != "scooped"]
    log(f"  ideas.kill round 2 ({len(NEWC2)} new ideas avoiding the scooped ones, {len(ok_)} survive)")
ideas = (ok_ or checked[:1])[:NPICK]  # a scooped direction is shown only when nothing else survived
for i in ideas:
    v = (i.get("prior_art") or {}).get("verdict", "overlap"); sc = dict(i.get("score") or {})
    cap = {"clear": 5, "overlap": 3, "scooped": 1}.get(v, 3)
    if sc.get("novelty", 0) > cap: sc["novelty"] = cap
    i["score"] = sc
def _crowd(i):  # how many found works already share the idea's mechanism (fewer = more open)
    return sum(1 for c in (i.get("prior_art") or {}).get("closest", []) if isinstance(c, dict) and re.search(r"(?i)mechanism|cơ chế|cách làm", str(c.get("shares", ""))))
ideas.sort(key=lambda i: -({"clear": 2, "overlap": 1}.get((i.get("prior_art") or {}).get("verdict"), 0) * 10 - 3 * _crowd(i) + 2 * i["score"].get("value", 0) + 1.5 * i["score"].get("novelty", 0) + i["score"].get("feasibility", 0)))  # the least pre-empted, most valuable first
wr("ideas.json", json.dumps({"candidates": CANDS, "picked": ideas}, ensure_ascii=False, indent=1))
_chk = {i.get("title"): i for i in checked}  # checked ideas are copies of candidates with their prior-art verdict
def _why_not(c):  # one plain reason a candidate was not chosen, from the prior-art check, the duplicate mark or the judge
    pa = (_chk.get(c.get("title")) or {}).get("prior_art") or {}
    if pa.get("verdict") == "scooped":
        w = next((x for x in pa.get("closest", []) if isinstance(x, dict) and x.get("url")), None)
        return f"Đã có công trình làm điều này: [{clip(w.get('title'), 90)}]({w['url']})" if w else "Đã có công trình làm điều này"
    n = next((k for k, x in enumerate(CANDS) if x is c), None)
    j = SC.get(n, {}) if n is not None else {}
    if j.get("dup_of") not in (None, "", "null"): return "Trùng cơ chế với một hướng khác đã xét"
    return clip(str(j.get("why") or ("Điểm thấp hơn các hướng được chọn" if j else "Không nằm trong các hướng được chọn")), 200)  # no score: the judge gave none
_tc = lambda t: str(t or "").replace("|", "/").replace("\n", " ").strip()
LENS_VI = {"reverse an assumption": "đảo một giả định chung", "explain why two": "giải thích hai nguồn mâu thuẫn", "carry a mechanism": "mượn cơ chế từ ngành khác",
           "remove the expensive": "bỏ phần tốn kém", "measure what": "đo điều mọi người chỉ nói", "build the missing": "xây bộ test còn thiếu",
           "combine two": "kết hợp hai cách bù nhau", "find where": "tìm chỗ cách phổ biến thất bại"}
_lens = lambda t: next((v for k, v in LENS_VI.items() if k in str(t or "").lower()), _tc(t) or "-")
_shown = {i.get("title") for i in ideas}
DROPPED = [] if DEEPDIR else [c for c in CANDS if c.get("title") and c["title"] not in _shown][:6]
wr("prior_art.md", "# Prior-art check\n\n" + "\n".join(f"## {i['title']}\n" + "".join(f"- [{c.get('title')}]({c.get('url')}): shares {c.get('shares')}; differs {c.get('differs')}\n" for c in i["prior_art"].get("closest", []) if isinstance(c, dict)) + f"verdict: {i['prior_art'].get('verdict', 'overlap')}\n" for i in ideas))
wr("mode.txt", "proposal")
log(f"ideas ({len(CANDS)} candidates -> {len(ideas)}; verdicts {[i['prior_art'].get('verdict') for i in ideas]})")

# ---------- 9. write one short page from claim ids ----------
def cites(ids): return [{"title": EVI[CL[c]["src"]]["title"], "url": EVI[CL[c]["src"]]["url"]} for c in ids if c in CL]
VERD = {"clear": "chưa thấy bài trùng", "overlap": "trùng một phần", "scooped": "đã có người làm"}
pack = {"answer": syn.get("answer"), "methods": [dict(m, sources=cites(m.get("cids", []))) for m in syn.get("methods", []) if isinstance(m, dict)], "actors": syn.get("actors"), "actor_sources": cites(syn.get("actor_cids", [])),
        "known": [dict(point=k.get("point"), sources=cites(k.get("cids", []))) for k in syn.get("known", []) if isinstance(k, dict)],
        "gaps": [dict(gap=g["gap"], partly_done_by=cites(g.get("covered_by", [])) + g.get("recent", [])) for g in GAPS],
        "directions": [{k: i.get(k) for k in ("title", "problem", "idea", "steps", "dataset", "baseline", "metric", "artifact", "resources", "value")}
                       | {"scores": i.get("score"), "what_remains_new": (i.get("prior_art") or {}).get("narrowed"), "closest_check": dict(i.get("prior_art") or {}, verdict=VERD.get((i.get("prior_art") or {}).get("verdict"), "trùng một phần"))} for i in ideas]}
FIGDOC = open(os.path.join(HERE, "figdoc.txt"), encoding="utf-8").read() if os.path.exists(os.path.join(HERE, "figdoc.txt")) else ""
NSRC = len(ev); NFULL = sum(e.get("read_depth") == "full" for e in ev)
PARENT_DIR = ""
if DEEPDIR and PARENT:
    _pm = open(os.path.join(PARENT, "REPORT.md"), encoding="utf-8").read() if os.path.exists(os.path.join(PARENT, "REPORT.md")) else ""
    _ds = re.findall(r"(?ms)^### (.+?)\n(.*?)(?=^### |^## |\Z)", _pm)
    if _ds: PARENT_DIR = "### " + "\n".join(max(_ds, key=lambda d: len(toks(DEEPDIR) & toks(d[0] + d[1]))))
DEEP_STRUCT = f"""Exact structure, nothing else (no title line). This is a DEEP DIVE on ONE direction the reader chose to turn into a paper: {DEEPDIR}
The earlier survey's text for this direction (keep every closest work, dataset, baseline and metric it names unless the new evidence contradicts it; then improve):
{PARENT_DIR[:3000]}
## Tóm tắt
3 sentences: the research question, why it is still open (closest work), and the first experiment.
## Câu hỏi nghiên cứu và giả thuyết
2-3 bullets: RQ and falsifiable hypotheses.
## Công trình liên quan
A table | Nhóm | Công trình | Làm gì | Còn thiếu gì so với đề tài | grouping every closest work (from the earlier survey text, directions[].closest_check and known/methods; papers AND framework/code features), each linked. Include works whose results argue AGAINST the direction. Then 2 sentences: the exact gap this paper fills.
## Thiết kế thí nghiệm
**Dữ liệu:** real datasets/benchmarks with links. **Baseline:** named methods with links/code. **Chỉ số:** metrics. **Ablation:** 2-4 bullets. **Tài nguyên:** exact hardware matching the question (e.g. a consumer GPU model + VRAM if the topic says consumer), estimated GPU-hours, code to start from (repo + file if known). Number of runs per configuration and how variance is reported.
## Kết quả nào đủ để viết paper
go / no-go thresholds, the main figure/table the paper would show, and the realistic venue level (workshop / main conference) with one reason.
## Rủi ro và cách giảm
3 bullets.
## Kế hoạch 6 tuần
6 short bullets, one per week.
## Điều chưa chắc
3 bullets.
"""
TWO_SIDED = re.search(r"(?i)điểm mạnh.{0,60}điểm yếu|ưu.{0,12}nhược điểm|ưu nhược|mặt mạnh.{0,40}mặt yếu|strengths?.{0,40}weakness|pros and cons|advantages?.{0,20}disadvantages?", Q)
TOMTAT = "2-3 sentences: the answer, and which new direction to pursue first." + (
    " Then a table | Khía cạnh | Điểm mạnh | Điểm yếu | (3-5 rows, each cell with its source link; a Điểm yếu cell states a weakness, — when there is none): the question asks for both sides." if TWO_SIDED else "")
STRUCT = DEEP_STRUCT if DEEPDIR else f"""Exact structure, nothing else (no title line):
## Tóm tắt
{TOMTAT}
## Hiện trạng: 5 điều cần biết
5 bullets, one plain sentence each, each ending with its source link(s). Then one bullet on who builds or deploys this (actors), with links.
## Các cách làm chính
A table | Cách làm | Ý tưởng | Công trình tiêu biểu | Kết quả tốt nhất | from methods, one row per family, every work linked (from sources), foundational and newest works both included.
## Khoảng trống
A first line in italics: _Dựa trên {NSRC} nguồn ({NFULL} bài đọc toàn văn, còn lại đọc tóm tắt)._ Then 3 bullets, one sentence each, starting with "Chưa thấy" or stating the problem directly. If a gap is partly done, name who did part of it.
## Hướng làm mới
Write EVERY direction in directions ({len(ideas)} of them), none dropped. For each direction a `### <name>`, then these labels, EACH ON ITS OWN LINE, in this order:
**Vấn đề:** one sentence.
**Ý tưởng:** one sentence, then the steps each on its own line starting with `- `.
**Khác gì công trình gần nhất:** list EVERY work in closest_check (name + link, max 3), say plainly what each already does, then one sentence on what remains new (from what_remains_new). If verdict is "trùng một phần", frame the direction as that narrowed remaining part only.
**Thí nghiệm đầu tiên:** dataset · baseline · metric, and what result means go / no-go.
**Tài nguyên sẵn có:** repo/dataset to start from (link), or "chưa có, cần tự xây".
**Giá trị · Độ mới · Khả thi:** copy the numbers from scores exactly (n/5 · n/5 · n/5) — one short reason for the value.
Then one line `> **Khuyến nghị:** <which direction first and why, one sentence>` — directions are already ordered best first (least covered by existing work, most valuable); recommend the first unless the evidence clearly says otherwise, and say if two directions overlap.
## Điều chưa chắc
3 bullets: what the sources do not settle, the main practical risk of the recommended direction (e.g. a tool or dataset not released yet), and what would change the recommendation.
"""
_dirs = json.dumps({"directions": pack["directions"]}, ensure_ascii=False)  # directions come first so truncation never drops one
PACKJ = _dirs + "\n" + json.dumps({k: v for k, v in pack.items() if k != "directions"}, ensure_ascii=False)[:max(12000, 40000 - len(_dirs))]
def _field_ok(t): return all(h in (t or "") for h in ("## Hiện trạng", "## Các cách làm chính", "## Khoảng trống"))
_fld = re.sub(r"^`{3}(?:markdown|md)?\s*\n|\n`{3}\s*$", "", (FIELD.result() if FIELD else "").strip())
if FIELD and _field_ok(_fld):
    _rest = claude(f"""Write the remaining sections of a short Vietnamese research brief answering: {Q}
The field part is already written (for context; do not repeat it):\n{_fld[:6000]}
Use ONLY this material (links included):\n{PACKJ}
Exact structure, nothing else (no title line):
## Tóm tắt
{TOMTAT}
## Hướng làm mới
""" + STRUCT.split("## Hướng làm mới\n", 1)[1] + f"""
At most 650 words. {WRULES}""", model=WRITER, timeout=300)
    _rest = re.sub(r"^`{3}(?:markdown|md)?\s*\n|\n`{3}\s*$", "", (_rest or "").strip())
    _m = re.search(r"(?ms)^## Tóm tắt\n.*?(?=^## )", _rest)
    page = ((_m.group(0) if _m else "") + _fld.strip() + "\n\n" + (_rest[_m.end():] if _m else _rest)).strip() if "## Hướng làm mới" in _rest else ""
else: page = ""
if not page: page = claude(f"""Write a short Vietnamese research brief answering: {Q}
Reader: {AUD}, smart but new to the topic. Goal: {GOAL}
Use ONLY this material (links included):\n{PACKJ}
{STRUCT}
{GSUM}
Rules: at most {1700 if DEEPDIR else 1150} words (tables included). Paragraphs of at most 3 sentences. Short sentences, one idea each, at most 2 numbers per sentence. Every number must say which model/system and which dataset or benchmark it comes from (e.g. "GPT-4o trên benchmark X"); never merge numbers from different setups into one statement. Explain each technical term the first time in a few plain words. No hedging chains. Do not write "trong các nguồn đã đọc" anywhere except the italic line. Never invent sources or numbers; a sentence may only cite the sources listed next to that point.""", model=WRITER, timeout=300)
page = re.sub(r"^`{3}(?:markdown|md)?\s*\n|\n`{3}\s*$", "", page.strip())
_nd = len(re.findall(r"(?m)^### ", re.split(r"(?m)^## Hướng làm mới", page)[-1].split("\n## ")[0])) if "## Hướng làm mới" in page else 0
log(f"write ({_nd}/{len(ideas)} directions on the page)")
_wc = len(re.sub(r"\]\([^)]*\)", "]", page).split())
if _wc > 2300 and not DEEPDIR:  # too long for a newcomer: shorten the longest sections, keep every link and number
    _ps = re.split(r"(?m)^(?=## )", page); _big = sorted(range(len(_ps)), key=lambda k: -len(_ps[k].split()))[:2]
    def _short(k):
        t = _ps[k]; n = int(len(t.split()) * 0.65)
        o = claude(f"Shorten this Vietnamese report section to at most {n} words: keep the heading, the labels (**...:**), every link that supports a kept fact, and the numbers with their model/dataset; drop repetition and detail. Return ONLY the section.\n\n{t}", model=WRITER, timeout=200).strip()
        return k, (o + "\n\n") if o.startswith("## ") and len(o.split()) < len(t.split()) else t
    with cf.ThreadPoolExecutor(2) as _sp:
        for k, t in _sp.map(_short, _big): _ps[k] = t
    page = "".join(_ps)
    _wc2 = len(re.sub(r"\]\([^)]*\)", "]", page).split())
    log(f"length guard ({_wc} -> {_wc2} words)")

# ---------- 10. citation check: each linked sentence is judged against the claims of the source it links ----------
# ---------- 9b. every named method/paper/system in the page gets a source (found in the pool, else looked up) ----------
names = js(claude("List the names of specific methods, papers, systems, benchmarks or tools mentioned in this text that are NOT inside a markdown link anywhere in it. Exact spelling as written. Return ONLY a JSON list of strings (max 8).\n\n" + page, timeout=60), [])
NLINK = 0
def resolve_link(n):
    """A name in the page: a source already in the evidence that it names, else a look-up only for a distinctive name (digits, a hyphen,
    two capitals: AlphaQubit, EAGLE-3) whose hit shares two words with the question (QA run 4: "Ising" -> a statistical physics paper)."""
    c = [i for i, e in EVI.items() if e.get("url") and named(e.get("title"), n)]
    if c: return n, max(c, key=lambda i: EVI[i].get("relevance") or 0)
    if not (re.search(r"\d|-", n) or len(re.findall(r"[A-Z]", n)) >= 2 and not n.isupper() or " " in n.strip()): return n, None
    c = [p for p in snippet(f"{n} paper", "key", 5) + oa(n, "key", 5) if p and named(POOL[p].get("title"), n) and on_topic(p, 2)]
    return n, max(c, key=lambda p: POOL[p].get("cites", 0)) if c else None
_LX = cf.ThreadPoolExecutor(6); _lf = [_LX.submit(resolve_link, n) for n in ([n for n in names if isinstance(n, str) and 2 < len(n) < 60][:12] if isinstance(names, list) else [])]
cf.wait(_lf, timeout=45); RES_N = [f.result() for f in _lf if f.done() and not f.cancelled() and f.exception() is None]; _LX.shutdown(wait=False, cancel_futures=True)
for n, pid in RES_N:
    v = POOL.get(pid) or EVI.get(pid) if pid else None  # a name resolved to the evidence may be a source the pool never held
    if not v or not v.get("url"): continue
    if pid not in EVI:
        e = as_ev(pid)
        if e: ev.append(e); EVI[pid] = e
    m = next((x for x in re.finditer(r"(?<![\[\w/])" + re.escape(n) + r"(?![\w\]])", page)
              if not re.match(r"[^\[\n]*\]\(", page[x.end():]) and not re.match(r"[^\s(]*\)", page[x.end():])), None)
    if m and not re.search(r"\]\(" + re.escape(v["url"]), page):
        page = page[:m.start()] + f"[{n}]({v['url']})" + page[m.end():]; NLINK += 1
log(f"named-work linker ({len(RES_N)} unlinked names, {NLINK} linked to a source)")
URL2SRC = {e["url"]: e["id"] for e in ev if e.get("url")}
def linkify(m):  # bare URLs -> [short title](url), so every citation is checkable and clickable
    u = m.group(1).rstrip(".,;"); sid = URL2SRC.get(u)
    t0 = re.split(r"[:(]", EVI[sid]["title"])[0].strip() if sid else ""
    if not sid:
        pp = next((v for v in POOL.values() if v.get("url") == u), None)
        if pp: t0 = re.split(r"[:(]", pp["title"])[0].strip(); sid = "pool"
        else:
            ax = re.search(r"(\d{4}\.\d{4,5})", u)
            if ax: t0, sid = f"arXiv:{ax.group(1)}", "ax"
    name = (t0 if len(t0) <= 60 else t0[:60].rsplit(" ", 1)[0] + "…") if sid else re.sub(r"^https?://(www\.)?", "", u).split("/")[0]
    return f"[{name}]({u})"
page = re.sub(r"(?<!\]\()(?<![\w/:.])((?:arxiv\.org|doi\.org|github\.com)/[^\s,;)\]]+)", r"https://\1", page)
page = re.sub(r"(?<!\]\()(?<![\w/])(https?://[^\s,;)\]]+)", linkify, page)
BG = cf.ThreadPoolExecutor(1)  # the reader test runs while citations are checked
_prose = re.sub(r"`{3}fig.*?`{3}", "", page, flags=re.S)
READER = BG.submit(claude, f"""You are the reader: {AUD}, smart but new to this topic. Your goal: {GOAL}
Read this Vietnamese brief. List up to 8 sentences you could not follow on first read (undefined term, jargon, too dense, hedge on hedge, vague, missing 'so what').
Return ONLY JSON: [{{"quote": "the exact sentence copied verbatim", "why": "..."}}] or [].\n\n{_prose}""", FAST, None, 1, 150)
sents = [s for s in page.split("\n") if re.search(r"\]\((https?://[^)]+)\)", s) and len(re.sub(r"\[[^\]]*\]\([^)]*\)", "", s).strip(" -*.,;:()")) > 15]
by_src = {}
for s in sents:
    for u in re.findall(r"\]\((https?://[^)]+)\)", s):
        if u in URL2SRC: by_src.setdefault(URL2SRC[u], []).append(s)
def srctext(sid):
    p = os.path.join(W, "fulltext", f"{sid}.txt")
    t = open(p, encoding="utf-8").read() if os.path.exists(p) else ""
    return clip(" ".join((POOL.get(sid) or {}).get("texts", [])) + "\n" + " … ".join(IDEA_TXT.get(sid, [])) + "\n" + t, 12000)
def cite_check(item):
    sid, ss = item; e = EVI[sid]
    srcinfo = {"title": e["title"], "setting": e.get("setting"), "what": e.get("what"), "claims": [{"claim": c["claim"], "quote": c["quote"]} for c in CLAIMS if c["src"] == sid], "key_numbers": (e.get("key_numbers") or [])[:6], "text": srctext(sid)}
    return sid, js(claude(f"""Source: {json.dumps(srcinfo, ensure_ascii=False)[:16000]}
Sentences that cite this source ({e['url']}):\n""" + "\n".join(f"{k}. {s}" for k, s in enumerate(ss)) + """
For each sentence: is what it attributes to this source faithful to the source (same population/setting, same numbers)? A sentence saying the source does NOT do, lack or offer something is faithful only if the source text supports that absence; when the text (passages included) shows the source does it, it is not faithful: rewrite it to say what the source does. Also not faithful: a number given without the model/system and dataset it was measured on, or numbers from different setups merged as one result. If not, rewrite the sentence so it is faithful (add the missing model/dataset) (keep the link and the Vietnamese style), or reply DROP only if neither the claims nor the source text (abstract/full text) support it at all. If several sources are linked, attribute each number only to the source that states it. Never write remarks about the provenance itself (e.g. "nguồn gốc chưa được xác định") — fix or DROP.
Return ONLY JSON: [{"k": 0, "ok": true, "fix": ""}]""", timeout=120), [])
with cf.ThreadPoolExecutor(10) as pool: verdicts = list(pool.map(cite_check, by_src.items()))
NBAD = 0; audit = []
for sid, vs in verdicts:
    for v in vs if isinstance(vs, list) else []:
        try: s = by_src[sid][int(v["k"])]
        except Exception: continue
        audit.append({"src": sid, "sentence": s, "ok": v.get("ok"), "fix": v.get("fix")})
        if v.get("ok") is False and s in page:
            NBAD += 1
            if v.get("fix") and v["fix"].strip().upper() != "DROP": page = put(page, s, v["fix"])
            else:
                rest = re.sub(r"\s*\(?\[[^\]]+\]\(" + re.escape(EVI[sid]["url"]) + r"\)\)?", "", s)
                page = put(page, s, rest if re.search(r"\]\(https?://", rest) or s.lstrip().startswith("|") else "")
wr("citation_audit.json", json.dumps(audit, ensure_ascii=False, indent=1))
log(f"citation check ({len(sents)} linked sentences, {NBAD} fixed)")

# ---------- 10b. every number in the factual part must exist in the evidence text ----------
ALLTXT = " ".join(json.dumps({k: e.get(k) for k in ("what", "claims", "key_numbers", "setting")}, ensure_ascii=False) for e in ev) + " " + " ".join(srctext(e["id"]) for e in ev)
ALLN = nums(ALLTXT.replace(",", "."))
fact = re.split(r"(?m)^## Hướng làm mới", page)[0]
_U2E = {e.get("url"): e for e in ev if e.get("url")}
_SN = {}
def srcnums(line):  # numbers a line may state: those in the sources it links
    es = [_U2E[u] for u in re.findall(r"\]\((https?://[^)\s]+)\)", line) if u in _U2E]
    if not es: return ALLN
    out = set()
    for e in es:
        if e["id"] not in _SN:  # with full text, only the text and its quote-checked claims count
            _t = srctext(e["id"])
            _SN[e["id"]] = nums(((json.dumps([c.get("quote") for c in e.get("claims") or [] if isinstance(c, dict)], ensure_ascii=False) if len(_t) > 2000 else json.dumps({k: e.get(k) for k in ("what", "claims", "key_numbers", "setting")}, ensure_ascii=False)) + " " + _t).replace(",", "."))
        out |= _SN[e["id"]]
    return out
def badn(l): sn = srcnums(l); return sorted(n for n in nums(l) if n not in sn and ('.' in n or float(n) > 10))
unsup = [l for l in fact.split("\n") if badn(l)]
NNUM = 0
if unsup:
    fx = js(claude("These Vietnamese lines contain numbers that do not appear in the sources they link. Rewrite each line without those numbers (say it qualitatively); keep every other number as digits, never spell a number in words, keep links and labels. Return ONLY JSON [{\"i\": 0, \"new\": \"...\"}].\n"
                   + "\n".join(f"{i}. {l}  (unsupported: {badn(l)})" for i, l in enumerate(unsup)), timeout=120), [])
    for f in fx if isinstance(fx, list) else []:
        try: old = unsup[int(f["i"])]
        except Exception: continue
        if f.get("new") and old in page and (nums(old) - set(badn(old))) <= nums(f["new"]): page = put(page, old, f["new"]); NNUM += 1  # "d=3 và 5" never becomes "d=ba và năm"
# 10c. a number must sit near the model it is attributed to in the cited text (catches table rows read under the wrong model)
def label_check(line):
    ms = {m.lower() for m in MODEL_RE.findall(line)}
    us = [u for u in re.findall(r"\]\((https?://[^)\s]+)\)", line) if u in _U2E]
    if not ms or not us: return None
    txt = " ".join(srctext(_U2E[u]["id"]) for u in us)
    if len(txt) < 2000: return None
    wins, bad = [], []
    for n in [n for n in nums(line) if "." in n]:
        occ = [m.start() for m in re.finditer(r"(?<![\d.])" + re.escape(n) + r"(?![\d])", txt)]
        if not occ: continue
        w = [txt[max(0, o - 1500): o + 300] for o in occ[:3]]
        if not any(ms & {x.lower() for x in MODEL_RE.findall(x_[x_.rfind("TABLE ["):] if "TABLE [" in x_ else x_)} for x_ in w): bad.append(n); wins += w[:1]
    if not bad: return None
    v = js(claude(f"Line (Vietnamese): {line}\nSource text around the numbers {bad}:\n" + "\n---\n".join(wins)[:6000]
                  + "\nDoes each number belong to the model/dataset the line attributes it to? Tables in extracted text can be shifted: use headers and row labels. Return ONLY JSON {\"ok\": true, \"fix\": \"the corrected line keeping links (right model/dataset, or the number removed), or empty\"}", timeout=90), {})
    return (line, v["fix"].strip()) if isinstance(v, dict) and v.get("ok") is False and v.get("fix") else None
_fact = re.split(r"(?m)^## Hướng làm mới", page)[0]
with cf.ThreadPoolExecutor(8) as pool: LBL = [x for x in pool.map(label_check, [l for l in _fact.split("\n") if "](http" in l and nums(l)]) if x]
for old, new in LBL:
    page = put(page, old, new)
log(f"label check ({len(LBL)} lines with numbers under the wrong model fixed)")
page = re.sub(r"(?i)[^.\n|]*(nguồn gốc|xuất xứ)[^.\n|]*(chưa được xác định|không rõ|chưa rõ)[^.\n|]*\.?", "", page)
page = re.sub(r",\s*\|", " |", page); page = re.sub(r"\|\s*,\s*", "| ", page)
page = re.sub(r"\s*(PR|issue|#)\s*#?\?(?=[\s,.)])", "", page); page = re.sub(r"\b(TBD|TODO|XXX)\b", "", page)
page = re.sub(r",\s*,", ",", page); page = re.sub(r"\(\s*,\s*", "(", page); page = re.sub(r",\s*\)", ")", page); page = re.sub(r"\s*\(\s*\)", "", page)
log(f"number check ({len(unsup)} lines with unsupported numbers, {NNUM} fixed)")

# ---------- 11. reader test: flag sentences a newcomer cannot follow, fix only those ----------
flags = js(READER.result(), [])
flags = [f for f in flags if isinstance(f, dict) and f.get("quote") and f["quote"] in page] if isinstance(flags, list) else []
NFIX = 0
if flags:
    fx = js(claude("Rewrite each flagged sentence so a newcomer understands it on first read: simpler words, shorter, no hedging; keep every markdown link, number and bold label. The new text must not be longer than the original plus 10 words. Return ONLY JSON [{\"i\": 0, \"new\": \"...\"}].\n"
                   + "\n".join(f"{i}. {f['quote']}  — problem: {f.get('why')}" for i, f in enumerate(flags)), model=WRITER, timeout=180), [])
    for f in fx if isinstance(fx, list) else []:
        try: old = flags[int(f["i"])]["quote"]
        except Exception: continue
        if f.get("new") and old in page: page = put(page, old, f["new"]); NFIX += 1
log(f"reader test ({NFIX} sentences rewritten)")

page = re.sub(r"(?i)\s*[^.\n]*(đoạn nguồn[^.\n]*(trống|không có)|không xác nhận được điều kiện đo|nguồn không nêu điều kiện)[^.\n]*\.", "", page)
# ---------- 11b. a "no source does X" sentence in the summary, the recommendation or a research direction (its problem, what is new) is checked against the evidence ----------
_scope = "\n".join(m.group(0) for m in re.finditer(r"(?ms)^## (?:Tóm tắt|Hướng làm mới)\n.*?(?=^## |\Z)", page)) + "\n" + "\n".join(re.findall(r"(?m)^>\s*\*\*Khuyến nghị:.*$", page))
_abs = [x for x in re.split(r"(?<=[.!?])\s+|\n", _scope) if svlib.ABSENT.search(re.sub(r"\]\([^)]*\)", "]", x))]
CHECKED = []
if _abs:
    _terms = list(dict.fromkeys(t for i in ideas for t in (i.get("terms") or [])))  # the mechanism words of the picked ideas
    _ids = [i for i, _ in abstract_hits(_terms, (), 10)] + [e["id"] for e in sorted(ev, key=lambda e: -(e.get("relevance") or 0))[:4]]
    _pool = [EVI[i] for i in dict.fromkeys(_ids) if i in EVI][:12]  # the summary is in Vietnamese, the abstracts in English: match by mechanism, not by words
    _known = {}
    for i_ in ideas:
        for c in (i_.get("prior_art") or {}).get("closest") or []:
            # QA 3.13.5 dev: the shares/differs used to sit inside a 120-character link text, so Rapids' "median, 99% and 99.9%" never reached the check
            if isinstance(c, dict) and c.get("url"): _known.setdefault(c["url"], f"- [{str(c.get('title') or '')[:120]}]({c['url']}) (checked against its text; does_mechanism={str(c.get('does_mechanism')).lower() == 'true'}): does {clip(c.get('shares'), 250)}; differs: {clip(c.get('differs'), 400)}")
    _items = [(x, _pool) for x in _abs]
    _src = ("\n".join(f"- [{e['title'][:120]}]({e['url']}): {clip(e.get('what'), 400)}" for e in _pool)
            + "".join("\n" + k_ for k_ in _known.values())
            + "".join(f"\n- [{EVI[i]['title'][:120]}]({EVI[i]['url']}) (from its full text): {clip(' … '.join(ps), 600)}" for i, ps in list(IDEA_TXT.items())[:8] if i in EVI))
    def _ask(idx, retry=""):  # {i: answer} for the sentences idx
        v_ = js(claude(retry + "Each Vietnamese sentence below says that no source does something. Read the sources (title and abstract, or what was checked against "
                       "their text; does_mechanism=True means that work already does the core mechanism of a research direction): does one of them already do it, or "
                       "its core, or report what the sentence says nobody reports (numbers count)? If yes, rewrite the sentence in Vietnamese: name that source with its markdown link, say what it already shows and what is still open, keep "
                       "the rest of the sentence. If none does, keep the sentence. Return ONLY JSON [{\"i\": 0, \"contradicted\": false, \"new\": \"\"}].\n\nSources:\n"
                       + _src + "\n\nSentences:\n" + "\n".join(f"{n}. {_items[i][0]}" for n, i in enumerate(idx)), model=WRITER, timeout=150), None)
        got = {}
        for r in v_ if isinstance(v_, list) else []:
            if isinstance(r, dict) and str(r.get("i", "")).isdigit() and int(r["i"]) < len(idx) and isinstance(r.get("contradicted"), bool) and (not r["contradicted"] or str(r.get("new") or "").strip()):
                got[idx[int(r["i"])]] = r
        return got
    _fix = _ask(list(range(len(_items))))
    _miss = [i for i in range(len(_items)) if i not in _fix]
    if _miss: _fix.update(_ask(_miss, f"(Retry {int(time.time())}: the previous answer was not valid JSON for every sentence.) "))  # a fresh call, not the cached answer
    _bad = 0
    for i, (x, c) in enumerate(_items):
        r = _fix.get(i)
        if r is None: _bad += 1; continue
        if r["contradicted"]:
            _lab = re.match(r"\s*(?:[-*]\s+)?(\*\*[^*\n]{1,40}:\*\*\s*)", x)  # keep a direction's "**Vấn đề:**" label
            new_ = (_lab.group(1) if _lab and _lab.group(1).strip() not in r["new"] else "") + r["new"].strip()
            page = put(page, x.strip(), new_); CHECKED.append(" ".join(new_.split()))
        else: CHECKED.append(" ".join(x.split()))
    # a direction whose closest work already does its core mechanism cannot say no work does it without naming that work (check_report FAILs it):
    # what the model kept or could not answer is replaced by a sentence that is true by construction
    _gate = 0
    for x, k_, dm_ in svlib.dir_gate(page, ideas):
        if x not in page: continue
        _lab = re.match(r"\s*(?:[-*]\s+)?(\*\*[^*\n]{1,40}:\*\*\s*)", x)
        _nm = re.search(r"\[([^\]]{2,80})\]\(" + re.escape(dm_[0]["url"]) + r"\)", page)
        _left = svlib.dir_new(page, k_)  # QA 3.13.6 (M2): keep what the direction is about, from its own "Phần còn mới:" line
        if svlib.ABSENT.search(re.sub(r"\]\([^)]*\)", "]", _left)): _left = ""  # (L3) never copy a "no source" claim back in
        new_ = (_lab.group(1) if _lab else "") + f"[{_nm.group(1) if _nm else str(dm_[0].get('title') or 'Công trình gần nhất')[:80]}]({dm_[0]['url']}) đã làm phần cốt lõi của hướng này; " + (f"phần còn mới: {_left}." if _left else "phần còn mới nêu ở mục Khác gì công trình gần nhất.")
        page = put(page, x, new_); CHECKED.append(" ".join(new_.split())); _gate += 1
    log(f"absence check ({len(_abs)} 'no source' sentences, {sum(bool(r['contradicted']) for r in _fix.values())} corrected, {_bad} without a valid answer, {_gate} replaced by the closest-work gate)")
wr("absence_checked.json", json.dumps({"scope": "directions", "checked": CHECKED}, ensure_ascii=False, indent=1))  # the summary, the recommendation and every research direction

# ---------- 12. assemble: the page, then the sources read in full (Vietnamese one-liners), references ----------
title = clip(js(claude(f"Give a short Vietnamese title (≤12 words) for a research brief on: {Q}. Return ONLY JSON {{\"t\": \"...\"}}", timeout=60), {}).get("t") or Q, 160)
body = page
read_rows, _rs = [], set()
for e in ev:
    k = re.sub(r"\W+", "", e["title"].lower())[:60]
    if e.get("read_depth") == "full" and len(str(e.get("what") or "")) >= 30 and k not in _rs and len(read_rows) < 14: read_rows.append(e); _rs.add(k)
def _numtxt(e): return "; ".join(f"{n.get('value')} {n.get('metric', '')}".strip() + (f" ({n.get('setting')})" if n.get('setting') else "") for n in (e.get("key_numbers") or [])[:1] if isinstance(n, dict))
_tr = js(claude("For each item give 'what' as one short plain Vietnamese sentence (≤25 words) and 'num' in Vietnamese with every number, unit and model name unchanged. "
                "Return ONLY a JSON list of {\"what\": \"...\", \"num\": \"...\"} in the same order.\n" + "\n".join(json.dumps({"what": clip(e.get("what"), 700), "num": _numtxt(e)}, ensure_ascii=False) for e in read_rows), timeout=120), [])
_ok = isinstance(_tr, list) and len(_tr) == len(read_rows) and all(isinstance(t, dict) for t in _tr)
vi = [str(t.get("what") or "") for t in _tr] if _ok else [clip(e.get("what"), 160) for e in read_rows]
VNUM = [str(t.get("num") or "") if nums(str(t.get("num") or "")) >= nums(_numtxt(e)) else _numtxt(e) for t, e in zip(_tr, read_rows)] if _ok else [_numtxt(e) for e in read_rows]
def short(t, n):
    t = str(t or "")
    return t if len(t) <= n else t[:n].rsplit(" ", 1)[0] + "…"
detail = "## Nguồn chính đã đọc kỹ\n\n| Nguồn | Nói gì | Số liệu đáng chú ý |\n|---|---|---|\n" + "\n".join(
    f"| [{e['title'].replace('|', '/')}]({e['url']}) | {(str(vi[k]).strip() or clip(e.get('what'), 160)).replace('|', '/')} | "
    + (short(VNUM[k], 160) or "không nêu số").replace("|", "/") + " |" for k, e in enumerate(read_rows))
cited, seen = [], set()
for e in ev:
    if e.get("url") and (e["url"] in body or e in read_rows) and canon(e["url"]) not in seen: cited.append(e); seen.add(canon(e["url"]))
def vref(e):  # the verdict (VERIFIED / HALLUCINATED / ...) by arXiv id, cached for a rerun
    m = re.search(r"arxiv\.org/(?:abs|pdf|html)/(\d{4}\.\d{4,5})", e["url"])
    if not m: return e, None
    st = svlib.cget("verify|" + m.group(1) + "|" + e["title"])
    if st: return e, st
    meta = svlib.arxiv_meta(m.group(1))
    if meta is None: return e, None
    st = svlib.arxiv_check(m.group(1), e["title"], meta)
    if st != "HALLUCINATED" or meta.get("title"):
        if st == "HALLUCINATED": e["title"], st = meta["title"], "RETITLED"
        if not e.get("authors"): e["authors"] = meta.get("authors") or []
        if meta.get("date") and not re.match(r"\d{4}-\d{2}", str(e.get("date") or "")): e["date"] = meta["date"]
    svlib.cput("verify|" + m.group(1) + "|" + e["title"], st); return e, st
_VX = cf.ThreadPoolExecutor(6); _vf = [_VX.submit(vref, e) for e in cited]; cf.wait(_vf, timeout=30)  # an unanswered check removes nothing
VR = [f.result() if f.done() and f.exception() is None else (e, None) for f, e in zip(_vf, cited)]; _VX.shutdown(wait=False, cancel_futures=True)
BADREF = [e for e, r in VR if r == "HALLUCINATED"]
for e in BADREF:
    cited.remove(e); body = re.sub(r"\[([^\]]+)\]\(" + re.escape(e["url"]) + r"\)", r"\1", body)
log(f"reference verify ({sum(r is not None for _, r in VR)} arXiv refs checked, {len(BADREF)} removed: {[e['title'][:40] for e in BADREF]})")
POOLURL = {v["url"]: v for v in POOL.values() if v.get("url")}
def link_meta(u):  # title, date and authors of a linked work the evidence does not hold: OpenAlex by DOI
    m = re.search(r"doi\.org/(10\.[^\s?#]+)", u) or re.search(r"arxiv\.org/(?:abs|pdf|html)/(\d{4}\.\d{4,5})", u)
    if not m: return {}
    doi = m.group(1) if m.group(1).startswith("10.") else "10.48550/arXiv." + m.group(1)
    q = "https://api.openalex.org/works/doi:" + urllib.parse.quote(doi, safe="/.:") + "?select=title,publication_date,authorships,type"
    w = svlib.cget(q)
    if w is None:
        try: w = json.loads(urllib.request.urlopen(urllib.request.Request(q, headers={"User-Agent": "research-surveyor/3"}), timeout=10).read()); svlib.cput(q, w)
        except Exception: w = {}
    return {"title": w.get("title"), "date": w.get("publication_date") or "", "authors": [((a.get("author") or {}).get("display_name") or "") for a in (w.get("authorships") or [])][:3],
            "type": "paper"} if w.get("title") else {}
for txt_, u in re.findall(r"\[([^\]]+)\]\((https?://[^)\s]+)\)", body):
    if canon(u) in seen: continue
    v = POOLURL.get(u) or link_meta(u)  # the link text ("bài nền 2022") is never a title
    cited.append({"title": v.get("title") or txt_, "url": u, "date": v.get("date") or "", "authors": v.get("authors") or [], "source_type": v.get("type") or "web", "read_depth": "snippet"}); seen.add(canon(u))
usedu = {canon(e["url"]) for e in cited}
other = [e for e in rel(Q + " " + body[:3000], [dict(c, _e=EVI.get(c["src"])) for c in CLAIMS], 200) if e.get("_e") and canon(e["_e"]["url"]) not in usedu]
seen_o, OTHER = set(), []
for c in other:
    e = c["_e"]
    if canon(e["url"]) not in seen_o and len(OTHER) < 6: OTHER.append(e); seen_o.add(canon(e["url"]))
refs_other = ("\n\n## Nguồn liên quan khác (đã thu thập, chưa dùng trong bài)\n\n" + "\n".join(f"- [{e['title']}]({e['url']}) ({(e.get('date') or 'n.d.')[:4]})" for e in OTHER)) if OTHER else ""
refs = refs_md(cited, SINCE)  # numbered: cited sources inside the window
body = re.sub(r"\[\[([^\]]+)\]\]\(", r"[\1](", body); body = re.sub(r"\[\[([^\]]+)\]\(", r"[\1](", body)
def ghstate(u):
    m = re.match(r"https://github\.com/([^/]+/[^/]+)/(pull|issues)/(\d+)", u)
    if not m: return u, None
    try:
        d = json.loads(urllib.request.urlopen(urllib.request.Request(f"https://api.github.com/repos/{m.group(1)}/{'pulls' if m.group(2) == 'pull' else 'issues'}/{m.group(3)}", headers={"User-Agent": "research-surveyor/3"}), timeout=20).read())
        return u, ("merged" if d.get("merged_at") else d.get("state"))
    except Exception: return u, None
with cf.ThreadPoolExecutor(6) as pool: GH = dict(pool.map(ghstate, sorted(set(re.findall(r"\((https://github\.com/[^/]+/[^/]+/(?:pull|issues)/\d+)\)", body)))))
stale = [(l, u, st) for l in body.split("\n") for u, st in GH.items() if st and u in l]
if stale:
    fx = js(claude("Each Vietnamese line mentions a GitHub PR/issue whose CURRENT state is given. If the line states a different status (e.g. says pending/not merged but it is merged, or open but it is closed), rewrite the line with the current status; otherwise return it unchanged. Keep links. Return ONLY JSON list of lines in order.\n"
                   + "\n".join(f"{k}. [{st}] {l}" for k, (l, u, st) in enumerate(stale)), timeout=90), [])
    for (l, u, st), new in zip(stale, fx if isinstance(fx, list) else []):
        if isinstance(new, str) and new.strip() and l in body:
            body = put(body, l, re.sub(r"^\s*\d+[.)]\s*\[[a-z]+\]\s*", "", new.strip()))
for u, st in GH.items():  # state the live status next to every PR/issue link, deterministically
    lab = {"merged": "đã merge", "closed": "đã đóng, chưa merge" if "/pull/" in u else "đã đóng", "open": "đang mở"}.get(st)
    if lab: body = re.sub(r"(\]\(" + re.escape(u) + r"\))(?!\s*\((?:đã|đang))", r"\1 (" + lab + ")", body)
log(f"github status ({len(GH)} PR/issue links: {sorted(set(v for v in GH.values() if v))})")
for f in [LABEL[s["id"]] for s in SUBQ if not any(s["id"] in (e.get("subqs") or []) for e in ev)]:
    if not re.search(re.escape(f[:40]) + r"[^\n]{0,300}(chưa|không) (đủ|có) (bằng chứng|dữ liệu|nguồn)", body):
        line = f"- **{f}:** chưa đủ bằng chứng trong các nguồn đã thu thập, nên báo cáo không kết luận về phần này."
        body = re.sub(r"(?ms)(^## Điều chưa chắc\n.*?)(?=^## |\Z)", lambda m: m.group(1).rstrip() + "\n" + line + "\n\n", body, count=1) if "## Điều chưa chắc" in body else body.rstrip() + "\n\n## Điều chưa chắc\n\n" + line + "\n"
# ---------- 9b. figures: 3-5 of different types chosen for this report, plus two from the run's own counts ----------
def _yr(e):
    m = re.match(r"(\d{4})", str(e.get("date") or "")); return int(m.group(1)) if m else None
SRCTXT = " ".join(c["claim"] + " " + (c.get("quote") or "") for c in CLAIMS)
def _num_in(v):
    s_ = "%g" % v
    return any(re.search(r"(?<![\d.,])" + re.escape(x) + r"(?![\d])", SRCTXT) for x in {s_, s_.replace(".", ",")})
def _nums_ok(sp):  # a chart of numbers keeps only numbers a claim states
    t = sp.get("type")
    if t in ("bars", "bar", "donut", "pie"): vals = [i.get("value") for i in sp.get("items", []) if isinstance(i, dict)] or list(sp.get("values") or [])
    elif t == "line": vals = [p[1] for s_ in sp.get("series", []) if isinstance(s_, dict) for p in s_.get("points", []) if isinstance(p, list) and len(p) == 2]
    elif t == "scatter": vals = [p.get("y") for p in sp.get("points", []) if isinstance(p, dict)]
    elif t == "heatmap": vals = [v for r in sp.get("values", []) if isinstance(r, list) for v in r if v is not None]
    else: return True
    return bool(vals) and all(isinstance(v, (int, float)) and _num_in(v) for v in vals)
def _renders(sp):
    p = os.path.join(W, "figcheck.json"); open(p, "w").write(json.dumps(sp, ensure_ascii=False))
    r = subprocess.run([sys.executable, os.path.join(HERE, "fig.py"), p, p + ".svg"], capture_output=True, text=True)
    if r.returncode: FIG_ERRS.append((sp.get("type"), (r.stderr.strip().splitlines() or ["?"])[-1][:160]))
    return r.returncode == 0
def _put_fig(text, after, fid, sp):  # the figure goes at the end of the section that `after` opens
    lines = text.split("\n"); a = " ".join(str(after).split()).lower()
    i = next((k for k, l in enumerate(lines) if l.startswith("#") and " ".join(l.split()).lower() == a), None)
    if i is None: return text, False
    lvl = len(lines[i]) - len(lines[i].lstrip("#"))
    j = next((k for k in range(i + 1, len(lines)) if re.match(r"#{1,%d} " % lvl, lines[k])), len(lines))
    while j > i + 1 and not lines[j - 1].strip(): j -= 1
    lines[j:j] = ["", "```fig " + fid, json.dumps(sp, ensure_ascii=False), "```"]
    return "\n".join(lines), True
FIGS_ADDED, FIG_ERRS = [], []
_ys = sorted({y for y in map(_yr, ev) if y and YEAR - 6 <= y <= YEAR})
if len(_ys) >= 3 and "## Hiện trạng" in body:
    _h = next(l for l in body.split("\n") if l.startswith("## Hiện trạng"))
    body, ok_ = _put_fig(body, _h, "nguon_theo_nam", {"type": "trend", "title": "Các nguồn của báo cáo theo năm", "subtitle": "Số nguồn mỗi năm và cộng dồn",
                                                       "years": _ys, "counts": [sum(1 for e in ev if _yr(e) == y) for y in _ys]})
    if ok_: FIGS_ADDED.append("trend")
_nfull = sum(e.get("read_depth") == "full" for e in ev)
detail = detail.replace("\n\n", "\n\n```fig pheu_tim_kiem\n" + json.dumps({"type": "funnel", "title": "Từ kết quả tìm kiếm đến bài đọc kỹ", "stages": [
    {"label": "Kết quả tìm thấy", "n": len(POOL)}, {"label": "Dùng trong báo cáo", "n": len(ev)},
    {"label": "Đọc toàn văn", "n": _nfull}]}, ensure_ascii=False) + "\n```\n\n", 1) if len(POOL) > len(ev) > _nfull > 0 else detail
_heads = re.findall(r"(?m)^#{2,3} .+$", body)
_numc = [c for c in CLAIMS if re.search(r"\d", c["claim"])][:80]
_plan = js(claude(f"""You add figures to a Vietnamese research report so a reader sees the field at a glance. Pick 4-6 figures, EACH OF A DIFFERENT TYPE, the types that fit THIS report best; do not default to venn or flow, and never use trend or funnel (already added).
Figure types and their JSON (use exactly these type names and keys):\n{FIGDOC}
Headings (place each figure after one of them, copy the text exactly):\n{chr(10).join(_heads)}
Report:\n{clip(body, 14000)}
Claims with numbers (every number in a chart must be one of these, same system and benchmark; name the source in "source"):\n{ctab(_numc)[:12000]}
Freestyle: when no type above shows an idea well (a mechanism, a pipeline with a twist, a before/after, a taxonomy, a trade-off), draw it yourself, at most 2, as {{"type": "svg", "title": "...", "svg": "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 860 H'>...</svg>"}}: plain shapes, lines and text only, 13-16 px text, white background, few calm colours with one accent for the proposed part, nothing outside the viewBox, every element labelled, no number that is not in the claims.
Rules: a chart of numbers (bars, line, scatter or heatmap) when the claims hold comparable numbers on one benchmark; for the new directions, a figure that shows how they differ from existing work (matrix, quadrant, radar or flow); a map of the approaches (tree, donut or sankey) when the field has several families. Labels in Vietnamese, at most 6 words. Never invent a number, a paper or a value, and never only repeat a table of the report.
Return ONLY JSON: [{{"after": "<exact heading>", "spec": {{...one figure...}}}}]""", model=WRITER, timeout=240), [])
_used = set(FIGS_ADDED); FIG_DROPS = []
for k, f_ in enumerate(_plan if isinstance(_plan, list) else []):
    sp = f_.get("spec") if isinstance(f_, dict) else None
    t = sp.get("type") if isinstance(sp, dict) else None
    why = ("no type" if not t else "repeated type" if (t in _used and not (t == "svg" and FIGS_ADDED.count("svg") < 2)) or t in ("trend", "funnel") else "enough figures" if len(_used) >= 8
           else "a number not in the claims" if not _nums_ok(sp) else "does not render" if not _renders(sp) else "")
    if not why:
        body, ok_ = _put_fig(body, f_.get("after"), f"hinh_{k + 1}_{t}", sp)
        if ok_: _used.add(t); FIGS_ADDED.append(t)
        else: why = "heading not found"
    if why: FIG_DROPS.append(f"{t}: {why}")
wr("figplan.json", json.dumps({"plan": _plan, "errors": FIG_ERRS}, ensure_ascii=False, indent=1)); log(f"figures planned ({len(_plan) if isinstance(_plan, list) else 0} proposed; kept {FIGS_ADDED}; dropped {FIG_DROPS})")
considered = ("## Các hướng đã cân nhắc nhưng chưa chọn\n\n| Hướng | Góc nhìn | Vì sao chưa chọn |\n|---|---|---|\n" + "\n".join(
    f"| {_tc(c.get('title'))} | {_lens(c.get('lens'))} | {_tc(_why_not(c))} |" for c in DROPPED) + "\n\n") if DROPPED else ""
md = f"# {title}\n\n" + body + "\n\n" + considered + detail + "\n\n" + refs + refs_other + "\n"
SECS = re.findall(r"(?m)^## ", body)
md = re.sub(r"\s*\((?:tự chấm|self-rated|tự đánh giá)\)", "", md)
md = re.sub(r"https?://api\.unpaywall\.org/v2/(10\.[^?\s)]+)\?[^)\s]*", r"https://doi.org/\1", md)
md = tidy(md)
for w, r in (("evidence ledger", "danh sách nguồn"), ("ledger", "danh sách nguồn"), ("read_depth", "mức đọc"), ("key_numbers", "số liệu")): md = md.replace(w, r)
figs = {}
def figrep(m):
    fid = re.sub(r"\W+", "_", m.group(1)); figs[fid] = m.group(2); return "{{FIGURE:" + fid + "}}"
md = re.sub(r"`{3}fig\s+([\w-]+)\s*\n(.*?)\n`{3}", figrep, md, flags=re.S)
svlib.drop_canon(D)
open(os.path.join(D, "REPORT.md"), "w", encoding="utf-8").write(md)
for fid, spec in figs.items():
    p = os.path.join(D, "figures", fid + ".json"); open(p, "w").write(spec)
    subprocess.run([sys.executable, os.path.join(HERE, "fig.py"), p, os.path.join(D, "figures", fid + ".svg")], capture_output=True, text=True)
b = subprocess.run([sys.executable, os.path.join(HERE, "build_html.py"), D], capture_output=True, text=True)
c = subprocess.run([sys.executable, os.path.join(HERE, "check_report.py"), D], capture_output=True, text=True)
warns = re.findall(r"REPORT_CHECK WARN (?:one-sided comparison|compares different model sizes[^:]*): (.+)", c.stdout)
if warns:
    cur = open(os.path.join(D, "REPORT.md"), encoding="utf-8").read()
    lines = [l for l in cur.split("\n") if any(w.strip()[:60] in l for w in warns) and re.search(r"\d", re.sub(r"\]\([^)]*\)", "", l))]  # a line without numbers compares nothing
    def _ctx(l):  # source text around the line's numbers, so the fix states the real conditions instead of guessing
        t = " ".join(srctext(_U2E[u]["id"]) for u in re.findall(r"\]\((https?://[^)\s]+)\)", l) if u in _U2E)
        w = [t[max(0, m.start() - 700): m.start() + 200] for n in list(nums(l))[:3] for m in list(re.finditer(re.escape(n), t))[:1]]
        return " … ".join(w)[:2500]
    fx = js(claude("Each Vietnamese line states results that a checker flagged as a possibly unfair comparison (different models/datasets/hardware, or only one side given). Using the source text given under each line, decide: if both sides WERE measured under the same conditions, say so with the conditions (e.g. 'cùng LLaMA-2-13B, WikiText-2'); if not, say plainly they are not measured under the same conditions (không cùng điều kiện); if one side is missing, name it or drop the comparison word. Never add a hedge the source contradicts. Keep links, numbers and table pipes. Return ONLY JSON list of lines in order.\n"
                   + "\n".join(f"{k}. {l}\n   source text: {_ctx(l)}" for k, l in enumerate(lines)), timeout=150), []) if lines else []
    for l, new in zip(lines, fx if isinstance(fx, list) else []):
        if isinstance(new, str) and new.strip(): cur = put(cur, l, new)
    open(os.path.join(D, "REPORT.md"), "w", encoding="utf-8").write(svlib.fix_tables(cur))
    b = subprocess.run([sys.executable, os.path.join(HERE, "build_html.py"), D], capture_output=True, text=True)
    c = subprocess.run([sys.executable, os.path.join(HERE, "check_report.py"), D], capture_output=True, text=True)
    log(f"comparison fixes ({len(warns)} warnings, {len(lines)} lines rewritten)")
if "REPORT_CHECK FAIL" in c.stdout:  # references out of the window, uncited or out of order, broken tables: repaired from the text itself
    fixed = svlib.fix_report(D, SINCE)
    b = subprocess.run([sys.executable, os.path.join(HERE, "build_html.py"), D], capture_output=True, text=True)
    c = subprocess.run([sys.executable, os.path.join(HERE, "check_report.py"), D], capture_output=True, text=True)
    log(f"report repair ({fixed}; check {'OK' if 'REPORT_CHECK OK' in c.stdout else 'still FAIL'})")
wr("check.txt", c.stdout)
_md = open(os.path.join(D, "REPORT.md"), encoding="utf-8").read()
_near = []
for _c in ((ideas[0].get("prior_art") or {}).get("closest") or [])[:3] if ideas else []:
    _m = re.search(r"\[([^\]]{2,60})\]\(" + re.escape(str(_c.get("url") or "-")) + r"\)", _md) if isinstance(_c, dict) else None
    if _m and _m.group(1) not in _near and len(_near) < 2: _near.append(_m.group(1))
_rep = clip(claude(f"""Write the chat reply that delivers this research report to its owner, in Vietnamese, plain text, at most 6 lines:
line 1 the answer to "{Q}" in one or two sentences; then the strongest point on each side or the recommended direction and its first experiment;
then the closest existing work in one line; last line exactly: Báo cáo đầy đủ ở tệp đính kèm.
Use only the report below: copy numbers, code distances and dataset names exactly as it states them, and keep each claim's qualifier
(real-time, simulated, on hardware). No file, folder, script or check names, no markdown links, no headings.\n\n{_md[:7000]}""", timeout=90), 2000)
wr("reply.md", svlib.owner_reply(_rep, _md, CHECKED, _near))
_loc = ""
if LANG != "vi":  # deliver in the owner's language
    _loc = svlib.localize(D, LANG, HERE, AUD)
    _vr = open(os.path.join(W, "reply.md"), encoding="utf-8").read(); wr("reply.vi.md", _vr); wr("reply.md", svlib.to_lang(_vr, LANG))
    log(f"localize {LANG}")
for sig in RUN_ERR:
    f0 = FAILS.setdefault(sig, {"runs": 0, "last": 0}); f0["runs"] = f0["runs"] + 1 if time.time() - f0["last"] < 3 * 86400 else 1; f0["last"] = time.time()
for sig in [s for s in FAILS if s not in RUN_ERR and not failing(s)]: FAILS.pop(sig)
try: json.dump(FAILS, open(FAILMEM, "w"), indent=1)
except Exception: pass
log("build")
TIMING["cost_usd"] = {k: round(v, 3) for k, v in COST.items()}; TIMING["cache_saved_usd"] = {k: round(v, 3) for k, v in svlib.SAVED.items()}; json.dump(TIMING, open(os.path.join(W, "timing.json"), "w"))
print(b.stdout.strip()); print(c.stdout.strip())
if _loc: print(_loc.strip().split("\n")[-1])
print(f"ESTIMATE_CHECK estimate=${EST_SCREEN:.2f} actual=${sum(COST.values()) + sum(svlib.SAVED.values()):.2f}", flush=True)
print(f"FAST_DONE {round(time.time() - T0)}s scope={SCOPE} ideas={len(ideas)} sources={len(ev)} full={sum(e.get('read_depth') == 'full' for e in ev)} sections={len(SECS)} figures={len(figs)} reader_fixes={NFIX} citation_fixes={NBAD} cost=${sum(COST.values()):.2f} cache_saved=${sum(svlib.SAVED.values()):.2f}")
```

## Edit script (edit.py)
Save as research/scripts/edit.py. Changes an existing report from one plain owner request without re-running the whole survey: `python3 research/scripts/rs.py edit <topic-dir> "<the owner's request, verbatim>"` (rs.py runs it detached, since a steer or deep dive is a whole survey; `rs.py wait <topic-dir>` until it prints the result). It classifies the request itself and routes it:
- `style` — rewrite only the named sections, no new sources (~0.5 min).
- `add` — a small targeted search + read (2-4 sources), adds claims, rewrites only the affected sections (~2 min).
- `ideas` — regenerates, drops, adds or narrows one research direction with a fresh prior-art check.
- `steer` — the research went the wrong way (wrong focus, angle, audience or sub-questions): re-plans from the earlier run, reusing its evidence, in a new versions/run-<timestamp>/ copy of the old report (~20 min).
- `deep` — the owner picked one direction to dig into toward a paper: re-plans a deep dive on it, reusing the earlier evidence, into <topic-dir>/deep-<date>-<slug>/ (~20 min).
- `rerun` — the request is really a different topic: prints `EDIT_RERUN` and exits with code 4; the caller runs fast.py instead, never edit.py again on the same request.
Every changed line is checked against its cited source and against the evidence before saving; the old REPORT.md is copied to versions/ and CHANGELOG.md gets one entry. Prints `EDIT_DONE` (or `EDIT_RERUN` + exit 4) on its last line.

```python
# surveyor-script edit v5
# Edit an existing report from one plain request, without re-running the whole survey.
# Reuses work/ (evidence, claims, synthesis, ideas). Routes the request:
#   style    -> rewrite only the named sections (no new sources)
#   add      -> small targeted search + read (2-4 sources), add claims, rewrite only the affected sections
#   ideas    -> regenerate / drop / add one research direction with a prior-art check
#   rerun    -> the question itself changed: print EDIT_RERUN and exit 4 (caller runs fast.py)
# Every changed line passes the citation + number checks; old version saved to versions/, CHANGELOG.md appended.
# Usage: python3 edit.py <topic-dir> "<request>"
import concurrent.futures as cf, datetime, json, os, re, shutil, subprocess, sys, threading, time
HERE = os.path.dirname(os.path.abspath(__file__))
D = os.path.abspath(sys.argv[1]); REQ = sys.argv[2]
W = os.path.join(D, "work"); T0 = time.time()
sys.path.insert(0, HERE)
import svlib
from svlib import COST, claude, js, clip, toks, norm, rel, nums, tidy
FAST, WRITER = svlib.FAST, svlib.WRITER
def log(s): print(f"[{time.time() - T0:6.1f}s] {s}", flush=True)
def jl(name): p = os.path.join(W, name); return [json.loads(l) for l in open(p, encoding="utf-8")] if os.path.exists(p) else []
def jf(name, d): p = os.path.join(W, name); return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else d

MD = open(svlib.canon_md(D), encoding="utf-8").read()
LANG = svlib.topic_lang(D)
ev, CLAIMS = jl("evidence.jsonl"), jl("claims.jsonl")
EVI = {e["id"]: e for e in ev}
plan = jf("plan.json", {}); QP = os.path.join(W, "question.txt"); Q = open(QP, encoding="utf-8").read() if os.path.exists(QP) else MD.split("\n", 1)[0].lstrip("# ")
AUD = plan.get("audience", "researcher")
def ctab(cl): return svlib.ctab(cl, {k: v.get("url", "") for k, v in EVI.items()})

# split the page into sections (## headings); appendix sections are rebuilt by code, never edited by the model
parts = re.split(r"(?m)^(?=## )", MD)
head, secs = parts[0], parts[1:]
FIXED = ("Nguồn chính đã đọc kỹ", "Tài liệu tham khảo")
names = [s.split("\n", 1)[0][3:].strip() for s in secs]

# ---------- 1. route ----------
route = js(claude(f"""A user wants to change an existing research report. Report question: {Q}
Sections: {names}
User request: {REQ}
Classify. Return ONLY JSON {{"kind": "answer | style | add | ideas | steer | deep | rerun", "sections": ["exact section names to change"],
"queries": ["2-3 English search queries, only for kind=add"], "length": "shorter | same | longer", "instruction": "what to change, one sentence in English"}}
answer = the user asks a question about the report or a direction (e.g. experiment design, timeline, cost, which dataset, how to start) and does not ask to change the report.
style = wording, length, tone, format, explain more simply, reorder (no new facts needed).
add = needs facts not in the report (a method, paper, comparison, dataset, angle to cover).
ideas = change the research directions (add/drop/replace/narrow one).
steer = same topic, but the research went the wrong way: the focus, angle, audience or sub-questions must change (e.g. "focus on X instead of Y", "this is too academic, I need practice", "wrong interpretation").
deep = the user picked one direction/idea and wants to go deeper into it toward a paper (e.g. "go deeper into direction 2", "I choose X, dig into it").
rerun = a different topic altogether.""", timeout=60), {})
kind = route.get("kind", "style"); targets = [n for n in route.get("sections", []) if n in names and n not in FIXED] or \
    ([n for n in names if n.startswith("Hướng")] if kind == "ideas" else [])
log(f"route: {kind} -> {targets}")
_ask = svlib.asked_lang(REQ)
if _ask and _ask != LANG and kind in ("style", "answer") and len(REQ) < 120:  # only a language change: translate, nothing else
    vd = os.path.join(D, "versions"); os.makedirs(vd, exist_ok=True); stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    shutil.copy(os.path.join(D, "REPORT.md"), os.path.join(vd, f"REPORT-{stamp}.md"))
    out_ = svlib.localize(D, _ask, HERE, AUD)
    with open(os.path.join(D, "CHANGELOG.md"), "a", encoding="utf-8") as f: f.write(f"\n## {stamp} — edit (lang)\n- Yêu cầu: {REQ}\n- Ngôn ngữ: {LANG} -> {_ask}\n- Bản trước: versions/REPORT-{stamp}.md\n")
    print(out_.strip().split("\n")[-1])
    print(f"EDIT_DONE {time.time() - T0:.0f}s kind=lang lang={_ask} cost=${sum(COST.values()):.2f}"); sys.exit(0)
if _ask: LANG = _ask
_AL = svlib.lang_name(_ask or ("vi" if svlib.VI & set(REQ.lower()) else LANG))
if os.environ.get("SURVEYOR_ROUTE_ONLY"): print(f"EDIT_ROUTE {kind}"); sys.exit(0)  # benchmark: check routing only
if kind == "answer":  # reply from what the report already knows; nothing is re-searched
    d_ = re.findall(r"(?ms)^### (.+?)\n(.*?)(?=^### |^## |\Z)", MD)
    deeps = sorted(d for d in os.listdir(D) if d.startswith("deep-")) if os.path.isdir(D) else []
    deep_md = open(os.path.join(D, deeps[-1], "REPORT.md"), encoding="utf-8").read()[:12000] if deeps else ""
    deep_block = ("Deep-dive report:\n" + deep_md) if deep_md else ""
    ans = claude(f"""Answer the user's question about this research report, in plain {_AL} (the report below is in Vietnamese), for {AUD} who may be new to the topic.
Report:\n{MD[:14000]}\n{deep_block}
Evidence (claims with links):\n{ctab(rel(REQ + MD[:3000], CLAIMS, 60))[:20000]}
Question: {REQ}
Rules: use only the report and evidence; link sources as [name](url); if the question is about experiment design or timeline, give concrete datasets, baselines, metrics,
hardware, number of runs, and a week-by-week plan with a go/no-go check; say plainly what is an estimate. If the report lacks what is needed, say so in one sentence
and suggest the deep-dive ("đào sâu hướng này"). At most 450 words. Return only the answer.""", model=WRITER, timeout=300)
    with open(os.path.join(D, "QA.md"), "a", encoding="utf-8") as f: f.write(f"\n## {datetime.datetime.now():%Y-%m-%d %H:%M} — {REQ}\n\n{ans}\n")
    print("EDIT_ANSWER\n" + ans)
    print(f"EDIT_DONE {time.time() - T0:.0f}s kind=answer cost=${sum(COST.values()):.2f}"); sys.exit(0)
if kind == "rerun":
    print("EDIT_RERUN the request changes the question; run fast.py with the new question"); sys.exit(4)
if kind in ("steer", "deep"):  # re-plan from the earlier run: its evidence is reused, only new sub-questions are searched and read
    stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    env = dict(os.environ, SURVEYOR_ASSUMED="1", SURVEYOR_LANG=LANG)
    if kind == "steer":
        parent = os.path.join(D, "versions", f"run-{stamp}")
        shutil.copytree(D, parent, ignore=shutil.ignore_patterns("versions", "deep-*"))
        out, env["SURVEYOR_STEER"] = D, REQ
    else:
        parent = D
        slug = re.sub(r"[^a-z0-9]+", "-", REQ.lower())[:30].strip("-") or "direction"
        dirs = re.findall(r"(?ms)^### (.+?)\n(.*?)(?=^### |^## |\Z)", next((x for x in secs if x.startswith("## Hướng")), ""))
        pick = js(claude("Directions:\n" + "\n".join(f"{i}. {t}" for i, (t, _) in enumerate(dirs)) + f"\nUser: {REQ}\nWhich direction does the user mean? Return ONLY JSON {{\"i\": 0}}", timeout=60), {}) if dirs else {}
        try: t, txt = dirs[int(pick.get("i", 0))]
        except Exception: t, txt = (dirs[0] if dirs else (REQ, ""))
        chosen = f"{t}. " + " ".join(l.strip() for l in txt.split("\n") if l.startswith(("**Vấn đề", "**Ý tưởng", "**Khác gì")))[:900]
        slug = re.sub(r"[^a-z0-9]+", "-", t.lower())[:30].strip("-") or slug
        out, env["SURVEYOR_DEEP"] = os.path.join(D, f"deep-{stamp[:8]}-{slug}"), chosen
        print("DEEP_DIRECTION " + t, flush=True)
    env["SURVEYOR_PARENT"] = parent
    r = subprocess.run([sys.executable, os.path.join(HERE, "fast.py"), out, Q + (f" — {REQ}" if kind == "steer" else f" — đào sâu: {env['SURVEYOR_DEEP'][:200]}")], env=env, capture_output=True, text=True)
    print(r.stdout[-1500:])
    with open(os.path.join(D, "CHANGELOG.md"), "a", encoding="utf-8") as f:
        f.write(f"\n## {stamp} — {'điều chỉnh hướng nghiên cứu' if kind == 'steer' else 'đào sâu một hướng'}\n- Yêu cầu: {REQ}\n- Kết quả: {os.path.relpath(out, D) if out != D else 'REPORT.md (bản trước: ' + os.path.relpath(parent, D) + ')'}\n")
    print(f"EDIT_DONE {time.time() - T0:.0f}s kind={kind} out={out}"); sys.exit(r.returncode)

# ---------- 2. new evidence (only kind=add): small targeted search + read ----------
NEWC = []
if kind == "add":
    def web(q):
        out = claude(f"Use WebSearch for: {q}\nReturn ONLY a JSON list (max 5) of the most relevant sources: "
                     '[{"title":"...","url":"...","date":"YYYY-MM or empty","type":"paper|repo|docs|blog|benchmark"}]',
                     tools=["WebSearch"], turns=3, timeout=120)
        return [r for r in js(out, []) if isinstance(r, dict) and r.get("url") and r.get("title")]
    with cf.ThreadPoolExecutor(3) as pool: hits = [h for lst in pool.map(web, route.get("queries", [])[:3]) for h in lst]
    have = {e["url"] for e in ev}
    pick = js(claude(f"Request: {REQ}\nPick the 4 sources that best answer it (prefer primary papers/docs; skip ones already in the report).\n"
                     + "\n".join(f"{i}. {h['title']} | {h['url']}" for i, h in enumerate(hits) if h["url"] not in have)
                     + "\nReturn ONLY a JSON list of numbers.", timeout=60), [])
    sel = [hits[i] for i in pick if isinstance(i, int) and 0 <= i < len(hits)][:4] if isinstance(pick, list) else []
    os.makedirs(os.path.join(W, "fulltext"), exist_ok=True)
    for k, h in enumerate(sel): h["id"] = "e" + re.sub(r"\W", "", h["url"])[-20:]
    wl = os.path.join(W, "edit_wanted.jsonl")
    with open(wl, "w") as f:
        for h in sel: f.write(json.dumps({"id": h["id"], "title": h["title"], "url": h["url"], "oa_url": None}) + "\n")
    subprocess.run([sys.executable, os.path.join(HERE, "fetch.py"), wl, os.path.join(W, "fulltext"), "6000", REQ[:300]], capture_output=True, text=True, timeout=180)
    EXTRACT = f"""Question: {Q}. Focus: {REQ}
Return ONLY JSON: {{"what": "2 sentences", "setting": "one line", "claims": [{{"claim": "...", "quote": "sentence copied EXACTLY"}}],
"key_numbers": [{{"value": "...", "metric": "...", "setting": "..."}}]}}. 2-5 claims, only facts in the text, numbers verbatim."""
    def read(h):
        p = os.path.join(W, "fulltext", f"{h['id']}.txt"); text = open(p, encoding="utf-8").read() if os.path.exists(p) else ""
        out = claude(f"Source: {h['title']}\nText:\n{text}\n\n{EXTRACT}", timeout=150) if text else \
            claude(f"Read with ONE WebFetch call: {h['url']}\n{EXTRACT}", tools=["WebFetch"], turns=2, timeout=150)
        e = js(out, {})
        if not e or len(str(e.get("what") or "")) < 30: return None
        src = norm(text)
        e["claims"] = [c for c in e.get("claims") or [] if isinstance(c, dict) and (not text or norm(c.get("quote"))[:60] in src)]
        return dict(e, id=h["id"], title=h["title"], url=h["url"], date=h.get("date", ""), source_type=h.get("type", "paper"),
                    read_depth="full" if text else "web", added_by_edit=REQ)
    with cf.ThreadPoolExecutor(4) as pool: NEWE = [e for e in pool.map(read, sel) if e]
    for e in NEWE:
        ev.append(e); EVI[e["id"]] = e
        for k, c in enumerate(e.get("claims") or []):
            NEWC.append({"cid": f"{e['id']}#{k}", "src": e["id"], "title": clip(e["title"], 90), "setting": clip(e.get("setting"), 160),
                         "claim": clip(c["claim"], 260), "quote": clip(c.get("quote"), 300), "checked": bool(c.get("quote"))})
    CLAIMS += NEWC
    log(f"new evidence: {len(NEWE)} sources, {len(NEWC)} claims")
    if not targets: targets = [n for n in names if n.startswith("Các cách") or n.startswith("Hiện trạng")][:1]

# ---------- 3. ideas: regenerate one direction with a prior-art check ----------
if kind == "ideas":
    sec = next(s for s in secs if s.startswith("## Hướng"))
    new = claude(f"""Research brief question: {Q}. Reader: {AUD}.
Current directions section (Vietnamese):\n{sec}
User request: {REQ}
Evidence (claims with source links):\n{ctab(rel(REQ + sec, CLAIMS, 80))[:30000]}
Change ONLY what the request asks (add / drop / replace / narrow a direction). For any new or changed direction: use WebSearch (≤3 searches) to find the closest existing work
and state plainly what it already does and what remains new. Keep the exact same labels and layout as the existing directions
(**Vấn đề:**, **Ý tưởng:**, **Khác gì công trình gần nhất:**, **Thí nghiệm đầu tiên:**, **Tài nguyên sẵn có:**, **Giá trị · Độ mới · Khả thi:**) and the `> **Khuyến nghị:**` line.
Return ONLY the full new section in Vietnamese markdown, starting with its ## heading.""", model=WRITER, tools=["WebSearch"], turns=6, timeout=400)
    if new.startswith("## "): secs[secs.index(sec)] = new.strip() + "\n\n"
    targets = []
    log("ideas section regenerated")

# ---------- 4. rewrite only the target sections ----------
def rewrite(i):
    s = secs[i]; name = names[i]
    pool_ = NEWC + rel(REQ + s, CLAIMS, 50)
    out = claude(f"""Edit ONE section of a Vietnamese research brief. Reader: {AUD}, new to the topic.
Section:\n{s}
User request: {REQ}  (what to change: {route.get('instruction', '')})
Evidence you may use (claims with source links; new ones first):\n{ctab(pool_)[:24000]}
Rules: change only what the request needs, keep everything else as is; keep the heading line; keep every existing link that still applies;
every new fact must come from the evidence above and end with its source link as [short name](url); every number with its model/dataset;
short sentences, plain words, explain a new term in a few words. Return ONLY the full new section markdown.""", model=WRITER, timeout=300)
    out = out.strip() if out.strip().startswith("## ") else s
    if route.get("length") == "shorter" and len(out.split()) >= len(s.split()):
        out2 = claude(f"Shorten this Vietnamese section to at most {int(len(s.split()) * 0.6)} words. Keep the heading, the key links and the main point; drop detail. Return ONLY the section.\n\n{out}", model=WRITER, timeout=200).strip()
        if out2.startswith("## ") and len(out2.split()) < len(s.split()): out = out2
    return i, out
idx = [names.index(n) for n in targets]
with cf.ThreadPoolExecutor(3) as pool:
    for i, new in pool.map(rewrite, idx): secs[i] = new + "\n\n"
log(f"rewrote {len(idx)} section(s)")

# ---------- 5. check only the changed lines: citations against their sources, numbers against the evidence ----------
old_lines = set(MD.split("\n"))
page = head + "".join(secs)
changed = [l for l in page.split("\n") if l.strip() and l not in old_lines]
URL2 = {e["url"]: e for e in ev if e.get("url")}
def ccheck(line):
    srcs = [URL2[u] for u in re.findall(r"\]\((https?://[^)\s]+)\)", line) if u in URL2]
    if not srcs: return line, None
    info = [{"title": e["title"], "setting": e.get("setting"), "what": e.get("what"), "claims": [c.get("claim") for c in e.get("claims") or [] if isinstance(c, dict)][:6],
             "key_numbers": (e.get("key_numbers") or [])[:6]} for e in srcs]
    v = js(claude(f"Sources: {json.dumps(info, ensure_ascii=False)[:8000]}\nLine: {line}\nIs every fact and number in the line faithful to the sources it links (same setting, numbers with their model/dataset)? "
                  'Return ONLY JSON {"ok": true, "fix": "corrected line keeping links, or empty"}', timeout=90), {})
    return line, v
with cf.ThreadPoolExecutor(8) as pool: res = list(pool.map(ccheck, [l for l in changed if "](http" in l]))
nfix = 0
for line, v in res:
    if v and v.get("ok") is False and v.get("fix"): page = svlib.put(page, line, v["fix"]); nfix += 1
ALL = json.dumps(ev, ensure_ascii=False)
bad = [l for l in page.split("\n") if l not in old_lines and not l.lstrip().startswith(("**Thí nghiệm", "**Giá trị"))
       and [n for n in nums(l) if n not in ALL and ("." in n or float(n) > 10)]]
for l in bad:
    fx = claude(f"This Vietnamese line has numbers not found in any source. Rewrite it without those numbers, keep links. Return ONLY the line.\n{l}", timeout=60).strip()
    if fx: page = svlib.put(page, l, fx)
log(f"checks: {len(res)} cited lines checked, {nfix} fixed; {len(bad)} unsupported-number lines")

# ---------- 6. save: version, changelog, appendix refs, build ----------
CHANGED = ", ".join(targets) or ("Hướng làm mới" if kind == "ideas" else "-")
vd = os.path.join(D, "versions"); os.makedirs(vd, exist_ok=True)
stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
shutil.copy(os.path.join(D, "REPORT.md"), os.path.join(vd, f"REPORT-{stamp}.md"))
svlib.drop_canon(D)
body = re.split(r"(?m)^## (?:Nguồn chính đã đọc kỹ|Tài liệu tham khảo)", page)[0].rstrip()
keep = "".join(s for s in secs if s.split("\n", 1)[0][3:].strip() == "Nguồn chính đã đọc kỹ")
refs_sec = re.split(r"\n## ", MD.split("## Tài liệu tham khảo", 1)[1], 1)[0] if "## Tài liệu tham khảo" in MD else ""
refs = [svlib.ref_entry(l) for l in refs_sec.splitlines() if re.match(r"\s*(?:\d+[.)]|[-*])\s+.*\]\(https?://", l)]  # numbered and background lines
have = {e["url"] for e in refs}
for t, u in re.findall(r"\[([^\]]+)\]\((https?://[^)\s]+)\)", body):
    if u not in have:
        e = URL2.get(u, {}); refs.append(dict(e, title=e.get("title") or t, url=u, source_type=e.get("source_type", "web"))); have.add(u)
body = tidy(body)
md = body + "\n\n" + keep.strip() + "\n\n" + svlib.refs_md(refs, str(plan.get("since") or "")) + "\n"
open(os.path.join(D, "REPORT.md"), "w", encoding="utf-8").write(md)
with open(os.path.join(W, "evidence.jsonl"), "w") as f:
    for e in ev: f.write(json.dumps(e, ensure_ascii=False) + "\n")
with open(os.path.join(W, "claims.jsonl"), "w") as f:
    for c in CLAIMS: f.write(json.dumps(c, ensure_ascii=False) + "\n")
with open(os.path.join(D, "CHANGELOG.md"), "a", encoding="utf-8") as f:
    f.write(f"\n## {stamp} — edit ({kind})\n- Yêu cầu: {REQ}\n- Phần đã sửa: {CHANGED}\n"
            f"- Nguồn mới: {len(NEWC) and len({c['src'] for c in NEWC})} · câu được kiểm: {len(res)} · sửa sau kiểm: {nfix}\n- Bản trước: versions/REPORT-{stamp}.md\n")
b = subprocess.run([sys.executable, os.path.join(HERE, "build_html.py"), D], capture_output=True, text=True)
c = subprocess.run([sys.executable, os.path.join(HERE, "check_report.py"), D], capture_output=True, text=True)
if LANG != "vi": print(svlib.localize(D, LANG, HERE, AUD).strip().split("\n")[-1])  # deliver in the topic's language
print((b.stdout + c.stdout).strip().split("\n")[-1])
print(f"EDIT_DONE {time.time() - T0:.0f}s kind={kind} sections={len(idx)} new_sources={len({c['src'] for c in NEWC})} cost=${sum(COST.values()):.2f}")
```

## Figure-type reference (figdoc.txt)
Save as research/scripts/figdoc.txt. fast.py reads it at runtime (`HERE/figdoc.txt`) instead of repeating the figure JSON schemas inline in its own prompts; it is plain reference text, never executed.

```text
- More figure types you may use when they fit: `donut` (share of kept papers per approach family: {"type":"donut","title":"...","items":[{"label":"...","value":12}],"center":"bài"}), `sankey` (challenge → technique → application, 3 columns: {"type":"sankey","title":"...","cols":["Thách thức","Kỹ thuật","Ứng dụng"],"links":[["a","b",2]]}), `roadmap` (open problems by horizon: {"type":"roadmap","title":"...","horizons":[{"tag":"Ngắn hạn","title":"...","text":"..."}]}). The search funnel and papers-per-year charts are added automatically: do not draw them.
- Figures: write each as a fenced block whose info string is `fig <id>` containing JSON, placed where the figure belongs:
  venn: {"type":"venn","title":"...","subtitle":"...","sets":[{"label":"...","sub":"2-3 paper names"}],"center":{"label":"Khoảng trống","sub":"..."},"note":"..."}
  flow: {"type":"flow","title":"...","subtitle":"...","nodes":[{"id":"a","label":"Tên — mô tả ngắn","kind":"input|existing|proposed|data|risk"}],"edges":[["a","b","nhãn"]],"legend":{"proposed":"phần đề xuất"}} (≤8 nodes, ≤3 per row)
  matrix: {"type":"matrix","title":"...","subtitle":"...","rows":["capability"],"cols":["Paper A","Paper B","Đề xuất"],"cells":[["✓","—","✓"]],"note":"✓ có · một phần · — không thấy trong nguồn đã đọc"}
  timeline: {"type":"timeline","title":"...","events":[{"date":"2024-03","label":"Paper","sub":"what it added (≤5 words)","kind":"existing|proposed"}]}
  quadrant: {"type":"quadrant","title":"...","x":{"label":"...","low":"...","high":"..."},"y":{"label":"...","low":"...","high":"..."},"quadrants":["top-left","top-right","bottom-left","bottom-right"],"points":[{"label":"Paper","x":0.3,"y":0.8}]}
  cards: {"type":"cards","title":"...","cards":[{"title":"...","tag":"...","points":["..."],"kind":"existing|proposed"}]}
  radar: {"type":"radar","title":"...","axes":["..."],"series":[{"label":"Paper","values":[0,5,3,2,4]}],"max":5,"note":"..."}
  scatter: {"type":"scatter","title":"...","x":{"label":"..."},"y":{"label":"..."},"frontier":true,"points":[{"label":"System","x":40,"y":78}],"source":"..."}
  line: {"type":"line","title":"...","x":{"label":"..."},"y":{"label":"..."},"series":[{"label":"...","points":[[64,40],[256,60.9]]}],"source":"..."}
  heatmap: {"type":"heatmap","title":"...","rows":["system"],"cols":["benchmark"],"values":[[78,null]],"unit":"%","higher_better":true,"source":"..."}
  tree: {"type":"tree","title":"...","root":"...","children":[{"label":"family","children":[{"label":"paper"}]}]}
  bars (published comparable numbers only): {"type":"bars","title":"...","unit":"%","items":[{"label":"...","value":75.1}],"source":"..."}
```

## Shared helpers script (svlib.py)
Helpers that fast.py, edit.py and quick.py import (headless Claude call, JSON parsing, claim table, number extraction, report wording rules).

```python
# surveyor-script svlib v13 — helpers shared by fast.py (new survey) and edit.py (edit / steer / deep-dive)
import hashlib, json, os, re, subprocess, threading

COST, COST_LOCK, RUN_ERR, SAVED = {}, threading.Lock(), {}, {}
CACHE = None  # work/cache: model answers and API replies by content, so rerunning an interrupted run pays nothing twice

def _ckey(key): return os.path.join(CACHE, hashlib.sha256(key.encode("utf-8")).hexdigest()[:40] + ".json")
def cget(key):
    """A value cached under key in this run's folder, else None."""
    if not CACHE: return None
    try: return json.load(open(_ckey(key), encoding="utf-8"))["v"]
    except Exception: return None
def cput(key, v):
    if not CACHE or v in (None, "", [], {}): return
    try:
        os.makedirs(CACHE, exist_ok=True); p = _ckey(key)
        with open(p + ".tmp", "w", encoding="utf-8") as f: json.dump({"v": v}, f, ensure_ascii=False)
        os.replace(p + ".tmp", p)
    except OSError: pass
ERRLOG = None  # path of worker_errors.log, set by the caller
FAST, WRITER = os.environ.get("SURVEYOR_FAST_MODEL", "haiku"), os.environ.get("SURVEYOR_WRITER_MODEL", "sonnet")
SUB = {}

def note_err(sig):
    with COST_LOCK: RUN_ERR[sig] = RUN_ERR.get(sig, 0) + 1

def claude(prompt, model=FAST, tools=None, turns=1, timeout=300):
    """One headless Claude call; returns the text result ('' on failure). Cost is summed per model in COST; an identical
    call already answered in this run's cache is replayed for free (counted in SAVED)."""
    key = f"llm|{model}|{','.join(tools or [])}|{turns}|{prompt}"
    hit = cget(key)
    if isinstance(hit, dict) and hit.get("out"):
        with COST_LOCK: SAVED[model] = SAVED.get(model, 0) + float(hit.get("cost") or 0)
        return hit["out"]
    use = SUB.get(model, model)  # a gateway key that refuses the alias: the model this bot itself runs (set below on the first refusal)
    cmd = ["claude", "-p", "--model", use, "--output-format", "json", "--max-turns", str(max(turns, 2) if tools else 1),
           "--strict-mcp-config", "--tools", ",".join(tools or []), *(["--allowedTools", ",".join(tools)] if tools else []),
           "--system-prompt", "You are a precise research assistant. Use tools only if given. Output exactly the requested format, no preamble."]
    env = dict(os.environ, CLAUDE_CODE_DISABLE_BACKGROUND_TASKS="1", MAX_THINKING_TOKENS="0")
    try:
        r = subprocess.run(cmd, input=prompt, capture_output=True, text=True, timeout=timeout, env=env)
        try: d = json.loads(r.stdout)
        except Exception: d = {"result": r.stdout}
        alt = os.environ.get("ANTHROPIC_MODEL", "")
        if r.returncode and model not in SUB and alt and alt != use and re.search(r"permission_error|may only use|model.{0,40}not (?:allowed|available)", r.stdout + r.stderr):
            SUB[model] = alt; return claude(prompt, model, tools, turns, timeout)
        with COST_LOCK: COST[model] = COST.get(model, 0) + float(d.get("total_cost_usd") or 0)
        out = str(d.get("result") or "").strip()
        if out and not r.returncode: cput(key, {"out": out, "cost": float(d.get("total_cost_usd") or 0)})
        if (r.returncode or not out) and ERRLOG:
            open(ERRLOG, "a").write(f"--- {model} rc={r.returncode}\n{r.stdout[-300:]}\n{r.stderr[-300:]}\n")
        return out
    except subprocess.TimeoutExpired:
        note_err(f"timeout:{model}"); return ""

def js(text, default):
    """First JSON object/list in a model reply, else default."""
    for pat in (r"`{3}(?:json)?\s*(\{.*?\}|\[.*?\])\s*`{3}", r"(\{.*\}|\[.*\])"):
        m = re.search(pat, text or "", re.S)
        if m:
            try: return json.loads(m.group(1))
            except Exception: pass
    return default

def clip(x, n): return str(x or "")[:n]
def toks(t): return {w for w in re.findall(r"[a-z0-9]{4,}", str(t).lower())}
def norm(t): return re.sub(r"\s+", " ", re.sub(r"[^\w%.,:;()\-–/ ]", " ", (t or "").lower())).strip()

def rel(text, cl, n=60):
    """Claims most related to a text first, so prompt truncation never drops the closest work."""
    q = toks(text)
    return sorted(cl, key=lambda c: -len(q & toks(c["title"] + " " + c["claim"])))[:n]

def ctab(cl, urls=None):
    """Claim table for prompts: [cid] (title; setting) claim <url>."""
    return "\n".join(f"[{c['cid']}] ({c['title']}; setting: {c.get('setting') or '?'}{'; abstract only' if c.get('abstract_only') else ''}) {c['claim']}"
                     + (f" <{urls.get(c['src'], '')}>" if urls else "") for c in cl)

def nums(t):
    """Numbers stated in a line (links, n/5 scores and years ignored)."""
    return {n.rstrip(".,").replace(",", ".") for n in re.findall(r"(?<![\w/.])\d+(?:[.,]\d+)?(?=\s*%|x\b|×|\s|$|[,;)])",
                                                                  re.sub(r"\]\([^)]*\)|\d/5|\b(19|20)\d\d\b", " ", t))}
def unsupported(line, alltext_nums):
    return [n for n in nums(line) if n not in alltext_nums and ("." in n or float(n) > 10)]

def canon(u):
    m = re.search(r"arxiv\.org/(?:abs|pdf|html)/(\d{4}\.\d{4,5})", u or "")
    return m.group(1) if m else (u or "").rstrip("/").lower()

def tidy(md):
    """Report-wide wording rules: no absolute novelty claims, no placeholders, no dangling punctuation."""
    md = re.sub(r"(?i)\b(chưa (có )?ai|chưa từng có ai|không (có )?(công trình|bài|hệ thống|nghiên cứu) nào)", "trong các nguồn đã đọc, chưa thấy nghiên cứu nào", md)
    md = re.sub(r"(?i)\bchưa (có |từng có |)(công trình|bài báo|bài|nghiên cứu|hệ thống|dữ liệu|phương pháp)( nào)?",
                lambda m: ("Trong các nguồn đã đọc, chưa thấy " if m.group(0)[0].isupper() else "trong các nguồn đã đọc, chưa thấy ") + m.group(2), md)
    md = re.sub(r"(?i)\bchưa (có )?(paper|bài báo|công trình|nghiên cứu|ai) nào( khác)?", "trong các nguồn đã đọc, chưa thấy \\2 nào", md)
    md = re.sub(r"(?i)\b(là (?:hướng|cách|phương pháp|công trình|bài|hệ thống) )duy nhất\b", r"\1hiếm hoi (trong các nguồn đã đọc)", md)
    md = md.replace("trong các nguồn đã đọc, trong các nguồn đã đọc, ", "trong các nguồn đã đọc, ")
    md = re.sub(r"\s*(PR|issue|#)\s*#?\?(?=[\s,.)])", "", md); md = re.sub(r"\b(TBD|TODO|XXX)\b", "", md)
    md = re.sub(r"\[\[([^\]]+)\]\]\(", r"[\1](", md); md = re.sub(r"\[\[([^\]]+)\]\(", r"[\1](", md)
    while re.search(r"(?m)^(\|.*\|)\s*\n\s*\n(\|.*\|)\s*$", md): md = re.sub(r"(?m)^(\|.*\|)\s*\n\s*\n(?=\|)", r"\1\n", md)  # a table split by a blank line stays one table
    md = re.sub(r",\s*\|", " |", md); md = re.sub(r"\|\s*,\s*", "| ", md); md = re.sub(r",\s*,", ",", md)
    md = re.sub(r"\(\s*,\s*", "(", md); md = re.sub(r",\s*\)", ")", md)
    md = re.sub(r"\[arXiv[:\s]\s*(\d{4}\.\d{4,5})\](?!\()", r"[arXiv \1](https://arxiv.org/abs/\1)", md)  # a bare arXiv number becomes a link
    md = re.sub(r"(?<![\[/\w.])arXiv[:\s]\s*(\d{4}\.\d{4,5})(?![\w\]])", r"[arXiv \1](https://arxiv.org/abs/\1)", md)
    return fix_tables(md)

ABSENT = re.compile(r"(?i)\b(chưa|không)\b[^.;:\n]{0,30}\b(nguồn|công trình|bài|nghiên cứu|ai|paper|tác giả)\b[^.;:\n]{0,15}\bnào\b|\bchưa thấy\b|\bchưa (ai|từng)\b|\bno (prior )?(work|source|paper|study)\b"
                    r"|\b(chỉ|chưa) (nêu|báo cáo|đo)\b|\bkhông (nêu|báo cáo)\b")
def _norm_sent(t): return " ".join(re.sub(r"\]\([^)]*\)", "]", re.sub(r"[*_>`]", "", t)).replace("[", "").replace("]", "").split()).strip(" .")
ABSENT_GEN = re.compile(ABSENT.pattern.split("|\\b(chỉ|chưa) (nêu")[0], re.I)  # "no source / nobody does X", as opposed to "the reports give only the mean"
# QA 3.13.6 (M1): "only/not yet reported" denies prior work only with a document as its subject ("Các báo cáo chỉ nêu …"); a plan, risk or data
# sentence ("Chỉ đo ở d=11 trước", "chưa đo được ở d>7", "Dữ liệu Willow không nêu dấu thời gian") is not one. check_report.py has the same pattern
ABSENT_DOC = re.compile(r"(?i)(?:\b(?:các|những)\s+(?:báo cáo|bài báo|bài(?!\s+toán)|công trình|nghiên cứu|nguồn(?!\s+(?:nhiễu|lỗi))|tài liệu|paper)|\b(?:báo cáo|bài báo|công trình|nghiên cứu|tài liệu|nguồn|paper)\s+(?:hiện có|đã có|đã công bố|công bố|đã đọc|trước đây)|\b(?:tài liệu|bài báo)\b(?!\s+(?:này|của tôi))|\bprior (?:work|papers?)\b)[^.;:\n]{0,60}\b(chỉ|chưa|không) (nêu|báo cáo|đo)\b")
def dir_new(md, k):  # what remains new in research direction k (its "Phần còn mới:" line), "" when it has none
    m = re.search(r"(?ms)^## Hướng làm mới\n(.*?)(?=^## |\Z)", md or "")
    secs = re.findall(r"(?ms)^### [^\n]*\n(.*?)(?=^### |\Z)", m.group(1)) if m else []
    n = re.search(r"(?m)^\s*(?:\*\*)?Phần còn mới:(?:\*\*)?\s*(.+)$", secs[k]) if k < len(secs) else None
    return clip(n.group(1).strip().rstrip("."), 300) if n else ""
def _dm(c): return isinstance(c, dict) and c.get("url") and str(c.get("does_mechanism")).lower() == "true"
def dir_gate(md, ideas):
    """QA 3.13.5 dev (TB-new-6): a "no source does X" sentence in research direction k, while a closest work of direction k already does
    its core mechanism (does_mechanism), must name that work. Returns [(sentence, k, [closest works that do the mechanism])].
    A sentence naming one of them passes; so does a "[X](url) only reports the mean" sentence about a source it links, unless it
    also says nobody does it. Bullets that start with a link (the closest-work list) and the recommendation line are not scanned."""
    m = re.search(r"(?ms)^## Hướng làm mới\n(.*?)(?=^## |\Z)", md or "")
    if not m or not ideas: return []
    out = []
    for k, (h, t) in enumerate(re.findall(r"(?ms)^### ([^\n]*)\n(.*?)(?=^### |\Z)", m.group(1))):
        cl = lambda i: [c for c in ((i.get("prior_art") or {}).get("closest") or []) if isinstance(c, dict)] if isinstance(i, dict) else []
        sc = [sum(1 for c in cl(i) if c.get("url") and c["url"] in t) for i in ideas]
        j = max(range(len(ideas)), key=lambda x: sc[x]) if max(sc) else next((x for x, i in enumerate(ideas) if isinstance(i, dict) and " ".join(str(i.get("title") or "").lower().split()) == " ".join(h.lower().split())), k if k < len(ideas) else None)
        if j is None: continue
        dm = [c for c in cl(ideas[j]) if _dm(c)]
        if not dm: continue
        names = set()
        for c in dm:
            names |= {c["url"].lower()} | {x.lower() for x in re.findall(r"\d{4}\.\d{4,5}", c["url"])}
            names |= {x.strip().lower() for x in re.findall(r"\[([^\]]{3,80})\]\(" + re.escape(c["url"]) + r"\)", md)}
            ti = str(c.get("title") or "")
            names |= {x.strip().lower() for x in [ti, ti.split(":")[0]] + re.findall(r"\(([^()]{3,40})\)", ti) if len(x.strip()) >= 4}
        for line in t.split("\n"):
            if re.match(r"\s*(>|\||[-*]\s+\[)", line): continue
            for x in re.split(r"(?<=[.!?])\s+", line):
                bare = re.sub(r"\]\([^)]*\)", "]", x)
                if not x.strip() or not (ABSENT_GEN.search(bare) or ABSENT_DOC.search(bare)) or any(n in x.lower() for n in names): continue
                if re.search(r"\]\(https?://", x) and not ABSENT_GEN.search(bare): continue
                out.append((x.strip(), k, dm))
    return out

SEP = re.compile(r"^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$")
def ncells(row): return len(row.strip().strip("|").split("|"))
def fix_tables(md):
    """Markdown tables stay tables: a row that lost its outer pipes gets them back, a row with too few cells is padded and one
    with too many has the extra cells joined into its last one, and a text line that ended up between rows moves below the table."""
    L, out, i = md.split("\n"), [], 0
    while i < len(L):
        if i + 1 < len(L) and L[i].lstrip().startswith("|") and SEP.match(L[i + 1]):
            n = ncells(L[i]); rows, moved = [L[i], L[i + 1]], []; i += 2
            rowlike = lambda l: l.strip().startswith("|") or (n > 2 and l.count("|") >= n - 1 and not SEP.match(l))
            while i < len(L):
                st = L[i].strip()
                if st and rowlike(st):
                    c = [x.strip() for x in st.strip("|").split("|")]
                    c = c[:n - 1] + [" / ".join(x for x in c[n - 1:] if x)] if len(c) > n else c + [""] * (n - len(c))
                    rows.append("| " + " | ".join(c) + " |"); i += 1; continue
                if st and i + 1 < len(L) and rowlike(L[i + 1].strip()): moved.append(st); i += 1; continue
                break
            out += rows + ([""] + moved if moved else []); continue
        out.append(L[i]); i += 1
    return "\n".join(out)

def put(text, old, new):
    """Replace old (a line or part of one) with a model's rewrite, keeping the line's shape: one line stays one line, a
    table row keeps its cells, a list item keeps its marker. The text comes back unchanged when the rewrite does not fit."""
    if not isinstance(new, str) or not old or old not in text: return text
    i = text.index(old); ls = text.rfind("\n", 0, i) + 1; le = text.find("\n", i + len(old)); le = len(text) if le < 0 else le
    line, new = text[ls:le], new.strip()
    if "\n" not in old: new = " ".join(x.strip() for x in new.split("\n") if x.strip())
    if line.lstrip().startswith("|"):
        after = text[ls:i] + new + text[i + len(old):le]
        if not after.lstrip().startswith("|") or ncells(after) != ncells(line): return text
    else:
        m = re.match(r"\s*([-*+]|\d+[.)])\s+", line)
        if m and new and old.strip() == line.strip() and not re.match(r"([-*+]|\d+[.)])\s+", new): new = m.group(1) + " " + new
    return text[:i] + new + text[i + len(old):]

def date_of(date, url=""):
    """'YYYY-MM' or 'YYYY' for a source, '' when unknown; an arXiv paper without a date gets its number's month."""
    d = str(date or "").strip()
    if re.match(r"(19|20)\d\d-\d\d", d): return d[:7]
    if re.match(r"(19|20)\d\d", d): return d[:4]
    m = re.search(r"arxiv\.org/(?:abs|pdf|html)/(\d{2})(\d{2})\.\d{4,5}", str(url or ""))
    return f"20{m.group(1)}-{m.group(2)}" if m else ""

def in_window(date, since, url=""):
    """True / False against the window start 'YYYY-MM-DD', None when the date is unknown. A year alone is inside only when
    the whole year is: after the window's year, or the same year when the window starts in January."""
    d = date_of(date, url)
    if not d or not since: return None if not d else True
    if len(d) == 4: return d > since[:4] or (d == since[:4] and since[5:7] in ("", "01"))
    return d >= since[:7]

def arxiv_meta(arxiv_id):
    """arXiv's own record of a number: {"title", "authors", "date" (YYYY-MM)}; {} when arXiv has no such entry; None when it does not answer."""
    import urllib.parse, urllib.request, xml.etree.ElementTree as ET
    ns = {"a": "http://www.w3.org/2005/Atom"}
    try:
        u = "https://export.arxiv.org/api/query?" + urllib.parse.urlencode({"id_list": arxiv_id, "max_results": "1"})
        root = ET.fromstring(urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "research-surveyor/3"}), timeout=20).read().decode("utf-8"))
    except Exception: return None
    e = root.find("a:entry", ns)
    found = " ".join(((e.findtext("a:title", "", ns) if e is not None else "") or "").split())
    if e is None or "api/errors" in e.findtext("a:id", "", ns) or not found or found.lower() == "error": return {}
    return {"title": found, "authors": [" ".join((a.findtext("a:name", "", ns) or "").split()) for a in e.findall("a:author", ns)][:20],
            "date": (e.findtext("a:published", "", ns) or "")[:7]}

def arxiv_check(arxiv_id, title, meta=None):
    """Is the cited arXiv number the paper the report names? VERIFIED (title words overlap >= 0.8), SUSPICIOUS (>= 0.5),
    HALLUCINATED (no such entry, or another paper), None when arXiv does not answer. The same test as verify_by_arxiv_id
    in AutoResearchClaw (github.com/aiming-lab/AutoResearchClaw, MIT License), which fast.py used before as vendored arc/."""
    meta = arxiv_meta(arxiv_id) if meta is None else meta
    if meta is None: return None
    found = meta.get("title") or ""
    if not found: return "HALLUCINATED"
    words = lambda t: set(re.sub(r"[^a-z0-9\s]", "", t.lower()).split()) - {""}
    a, b = words(title), words(found)
    sim = len(a & b) / max(len(a), len(b)) if a and b else 0.0
    return "VERIFIED" if sim >= 0.8 else "SUSPICIOUS" if sim >= 0.5 else "HALLUCINATED"

def ref_line(e):
    """One reference: 'First-author et al. (MM/YYYY). [Title](link)', the type added for a non-paper source."""
    a = [x for x in (e.get("authors") or []) if x]
    who = (str(a[0]).split()[-1] + (" et al." if len(a) > 1 else "") + " ") if a else ""
    d = date_of(e.get("date"), e.get("url")); when = f"{d[5:7]}/{d[:4]}" if len(d) == 7 else (d or "n.d.")
    typ = e.get("source_type") or "paper"
    return f"{who}({when}{'' if typ == 'paper' else ', ' + typ}). [{e.get('title')}]({e.get('url')})"

def refs_md(cited, since):
    """References: numbered, the cited sources inside the window; then the foundational and older ones, unnumbered, one per
    line ending ' — làm nền' (', ngoại lệ theo yêu cầu của bạn' for one the owner asked for). An entry may carry its old
    text as 'line' (edit.py keeps references it cannot look up)."""
    def old(e):
        w = in_window(e.get("date"), since, e.get("url"))  # a foundation whose record is dated inside the window (a 2025 journal version) counts inside
        return e.get("in_window") is False or w is False or (e.get("relation") == "foundational" and w is None)
    main, base = [e for e in cited if not old(e)], [e for e in cited if old(e)]
    line = lambda e: re.sub(r"\s*—\s*làm nền.*$", "", e.get("line") or ref_line(e))
    out = "## Tài liệu tham khảo\n\n" + "\n".join(f"{n}. {line(e)}" + ("" if e.get("read_depth") in ("full", None) or "chỉ đọc tóm tắt" in line(e) else " (chỉ đọc tóm tắt)") for n, e in enumerate(main, 1))
    if base: out += "\n\n**Nền tảng (ngoài khoảng năm, không tính vào nguồn khảo sát):**\n\n" + "\n".join(
        f"- {line(e)} — làm nền" + (", ngoại lệ theo yêu cầu của bạn" if e.get("requested_by_owner") else "") for e in base)
    return out

def ref_entry(text):
    """An entry from an existing reference line (numbered or background), for edit.py: title, url and date parsed back."""
    t = re.sub(r"^\s*(?:\d+[.)]|[-*])\s+", "", text).strip()
    u, ti = re.search(r"\]\((https?://[^)\s]+)\)", t), re.search(r"\[([^\]]+)\]\(", t)
    m = re.search(r"\((?:(\d{1,2})/)?((?:19|20)\d{2})", re.sub(r"\]\([^)]*\)", "]", t))
    if not m: m = re.search(r"(?:\b(\d{1,2})/)?\b((?:19|20)\d{2})\b", re.sub(r"\]\([^)]*\)", "]", t))  # a bare year anywhere, as the report check reads it
    date = (m.group(2) + (f"-{int(m.group(1)):02d}" if m.group(1) else "")) if m else ""
    return {"line": t, "url": u.group(1) if u else "", "title": ti.group(1) if ti else t, "date": date,
            "in_window": False if "làm nền" in t else None, "requested_by_owner": "ngoại lệ" in t or None}

def fix_report(d, since=""):
    """Mechanical repairs of REPORT.md after a failed report check: references rebuilt from their own lines (numbered only inside
    the window, uncited numbered ones dropped, numbers 1..n, older ones to the background list) and broken tables mended.
    Titles are never invented: each line keeps its title, link and date. Returns a short summary."""
    p = os.path.join(d, "REPORT.md"); md = open(p, encoding="utf-8").read(); done = []
    if not since:
        try: since = json.load(open(os.path.join(d, "work", "plan.json"), encoding="utf-8")).get("since") or ""
        except (OSError, ValueError): since = ""
        if not since:
            for b in ("work/brief.md", "brief.md"):
                try: m = re.search(r"(?mi)^window start:\s*(\d{4}-\d{2}-\d{2})", open(os.path.join(d, b), encoding="utf-8").read())
                except OSError: m = None
                if m: since = m.group(1); break
    head, sep, tail = md.partition("## Tài liệu tham khảo")
    if sep:
        sec, _, rest = tail.partition("\n## ")
        rest = ("\n## " + rest) if rest else ""
        entries = []
        for l in sec.splitlines():
            if not re.match(r"\s*(?:\d+[.)]|[-*])\s+.*\]\(https?://", l): continue
            e = ref_entry(l); num = re.match(r"\s*(\d+)[.)]", l)
            if num and e["url"] not in head and (e["title"][:40] not in head) and not re.search(r"\[" + num.group(1) + r"(?:[,–-][^\]]*)?\]", head):
                done.append("dropped an uncited reference"); continue
            entries.append(e)
        new = refs_md(entries, since)
        if new.strip() != ("## Tài liệu tham khảo" + sec).strip(): done.append("rebuilt the reference list")
        md = head + new + "\n" + rest
    md2 = fix_tables(md)
    if md2 != md: done.append("mended tables")
    open(p, "w", encoding="utf-8").write(md2)
    return "; ".join(dict.fromkeys(done)) or "nothing to repair"

VI = set("ăâđêôơưáàảãạắằẳẵặấầẩẫậéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ")
LEAK = re.compile(r"\b[\w-]+\.(?:html|md|py|jsonl?|txt|svg)\b|research/|work/|\bREPORT\b|\bFAIL\b|check_report|fast\.py|rs\.py|`", re.I)
def reply_mismatch(lines, md):
    """Numbers and code distances in the reply that the report does not state (QA run 5: reply 'd=13 đến d=19', report 'd=11–17')."""
    norm = lambda t: re.sub(r"(\d),(\d)", r"\1.\2", re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", t))
    rep, rmd = norm(" ".join(lines)), norm(md)
    def dists(t):
        out = set()
        for m in re.finditer(r"\bd\s*=\s*(\d+(?:\s*(?:[,/–-]|và|đến|tới|hoặc)\s*(?:d\s*=\s*)?\d+)*)", t):
            ns_ = [int(x) for x in re.findall(r"\d+", m.group(1))]
            out |= set(ns_)
            for a_, b_ in zip(ns_, ns_[1:]):
                if re.search(r"\b%d\s*(?:[–-]|đến|tới)\s*(?:d\s*=\s*)?%d\b" % (a_, b_), m.group(1)): out |= set(range(a_, b_ + 1, 2 if a_ % 2 else 1))
        return out
    bad = sorted(dists(rep) - dists(rmd))
    bad = [f"d={x}" for x in bad if not re.search(r"\bd\s*=\s*%d\b" % x, rmd)]
    bad += [n for n in re.findall(r"\d+\.\d+\s*%?|\d+\s*%", rep) if n.replace(" ", "") not in rmd.replace(" ", "")]
    return bad

def owner_reply(text, md, checked=None, near=None):
    """The delivery message: at most 8 lines, Vietnamese, the answer first, no file, script or check names. The closest work
    is the one the report names for its recommended direction (`near`), and every number is one the report states. A model
    draft that breaks a rule is replaced by one built from the report's summary and recommendation."""
    plain = lambda t: re.sub(r"\*\*|__|^#+\s*|^>\s*", "", re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", t)).strip()
    lines = [plain(l) for l in (text or "").splitlines() if l.strip()]
    if near:
        last = lines[-1:] if lines and "đính kèm" in lines[-1] else []
        lines = [l for l in lines if not re.match(r"(?i)(các )?công trình (gần|liên quan) nhất", l) and l not in last]
        lines += ["Công trình gần nhất: " + ", ".join(near) + "."] + (last or ["Báo cáo đầy đủ ở tệp đính kèm."])
    english = lambda l: len(l.split()) >= 5 and not (VI & set(l.lower()))
    ok_abs = {_norm_sent(x) for x in (checked or [])}
    unchecked = lambda l: any(ABSENT.search(x) and _norm_sent(x) not in ok_abs and not any(_norm_sent(x) in c for c in ok_abs) for x in re.split(r"(?<=[.!?])\s+", l))
    if lines and len(lines) <= 8 and not any(LEAK.search(l) or english(l) or unchecked(l) for l in lines) and not reply_mismatch(lines, md):
        return "\n".join(lines) + "\n"
    summ = re.search(r"(?ms)^## Tóm tắt\s*\n(.*?)(?=^\||^## |\Z)", md)
    sents = re.split(r"(?<=[.!?])\s+", plain(" ".join((summ.group(1) if summ else "").split())))
    rec = re.search(r"(?m)^>\s*\*\*Khuyến nghị:\*\*\s*(.+)$", md)
    out = [" ".join(sents[:2]).strip()] + ([plain("Nên làm trước: " + rec.group(1))] if rec else []) + (["Công trình gần nhất: " + ", ".join(near) + "."] if near else []) + ["Báo cáo đầy đủ ở tệp đính kèm."]
    return "\n".join(l for l in out if l and not LEAK.search(l)) + "\n"

# ---------- report language (v11) ----------
# Reports are written and checked in Vietnamese; localize() delivers REPORT.md/.html in work/lang.txt's language and keeps
# the checked original in work/REPORT.vi.md, which later scripts edit and check (canon_md).
LANG_NAMES = {"vi": "Vietnamese", "en": "English", "zh": "Chinese", "ja": "Japanese", "ko": "Korean", "fr": "French",
              "de": "German", "es": "Spanish", "pt": "Portuguese", "th": "Thai", "id": "Indonesian", "ru": "Russian"}
def lang_name(code): return LANG_NAMES.get(code or "vi", code)
_ASK = [("en", r"english|tiếng anh|tieng anh"), ("vi", r"vietnamese|tiếng việt|tieng viet"), ("zh", r"chinese|tiếng trung|中文"),
        ("ja", r"japanese|tiếng nhật|日本語"), ("ko", r"korean|tiếng hàn|한국어"), ("fr", r"french|tiếng pháp|français"),
        ("de", r"german|tiếng đức|deutsch"), ("es", r"spanish|tiếng tây ban nha|español")]
def asked_lang(text):
    """The language the text explicitly asks for ("viết bằng tiếng Anh", "answer in English", "dịch sang tiếng Nhật"), else None."""
    t = str(text or "").lower()
    for code, pat in _ASK:
        if re.search(r"\b(?:in|into|bằng|sang)\s+(?:the\s+)?(?:" + pat + r")", t): return code
    return None
def topic_lang(d):
    try: return open(os.path.join(d, "work", "lang.txt"), encoding="utf-8").read().strip() or "vi"
    except OSError: return "vi"
def pick_lang(q, planned=None, inherited=None):
    a = asked_lang(q)
    if a: return a
    if inherited: return inherited
    if VI & set(str(q).lower()): return "vi"
    p = re.sub(r"[^a-z]", "", str(planned or "").lower())[:2]
    return p if p in LANG_NAMES else ("en" if p else "vi")
def canon_md(d):
    p = os.path.join(d, "work", "REPORT.vi.md")
    return p if os.path.exists(p) else os.path.join(d, "REPORT.md")
def drop_canon(d):
    try: os.remove(os.path.join(d, "work", "REPORT.vi.md"))
    except OSError: pass
def _vi_share(t):
    letters = [c for c in str(t).lower() if c.isalpha()]
    return sum(c in VI for c in letters) / max(1, len(letters))
def to_lang(text, lang):
    if not str(text or "").strip() or (lang or "vi") == "vi": return text
    out = claude(f"Translate this message from Vietnamese into {lang_name(lang)}. Keep its line breaks, numbers, names and links. "
                 f"Plain text. Return ONLY the translation.\n\n{text}", model=WRITER, timeout=120).strip()
    return out + "\n" if out else text
_NUMRE = re.compile(r"\d[\d.,]*\d|\d")
def _numset(t): return {re.sub(r"[.,]", "", n) for n in _NUMRE.findall(re.sub(r"\]\([^)]*\)", "]", t))}
def _urls(t): return sorted(re.findall(r"\]\((https?://[^)\s]+)\)", t))
def _shape(t): return (re.findall(r"(?m)^#{1,4} ", t), sorted(re.findall(r"\{\{FIGURE:[\w-]+\}\}", t)), sum(1 for l in t.splitlines() if l.lstrip().startswith("|")))
def _tr_part(part, lang, aud):
    if not part.strip() or not (VI & set(part.lower())): return part, None
    prompt = (f"Translate this Markdown part of a research report from Vietnamese into {lang_name(lang)}, plain and natural for {aud}.\n"
              "Keep the Markdown exactly: the same headings, list items, table rows and columns, bold labels and blockquotes. "
              "Keep every link URL unchanged (translate the link text only when it is not a paper, model, dataset or code name), "
              "every {{FIGURE:...}} placeholder unchanged, and every number, unit, model, dataset, metric and method name unchanged "
              "(decimal and thousands separators may follow the target language). Return ONLY the translated Markdown.\n\n" + part)
    for k in range(2):
        out = claude(prompt + ("\n" * k), model=WRITER, timeout=360).strip()
        out = re.sub(r"^```(?:markdown|md)?\s*\n|\n```\s*$", "", out).strip()
        if out and _urls(out) == _urls(part) and _shape(out) == _shape(part.strip()) and {n for n in _numset(part) if len(n) > 1} <= _numset(out):  # "1 GPU" may become "one GPU"
            return out + ("\n\n" if part.endswith("\n") else ""), None
    note_err("localize: a section stayed in Vietnamese")
    return part, part.split("\n", 1)[0][:80]
def _tr_strings(strs, lang):
    import concurrent.futures as cf
    m, strs = {}, list(dict.fromkeys(s for s in strs if s.strip()))
    def run(chunk):  # wrong length: retry in halves
        out = js(claude(f"Translate each Vietnamese string into {lang_name(lang)}. Keep numbers, names and symbols. "
                        "Return ONLY a JSON list of strings, same length and order.\n" + json.dumps(chunk, ensure_ascii=False), model=WRITER, timeout=240), [])
        if isinstance(out, list) and len(out) == len(chunk):
            return {a: b.strip() for a, b in zip(chunk, out) if isinstance(b, str) and b.strip()}
        if len(chunk) == 1: return {}
        h = len(chunk) // 2
        return {**run(chunk[:h]), **run(chunk[h:])}
    with cf.ThreadPoolExecutor(4) as pool:
        for r in pool.map(run, [strs[i:i + 40] for i in range(0, len(strs), 40)]): m.update(r)
    return m
def _fig_strings(o, acc):
    if isinstance(o, str):
        if VI & set(o.lower()): acc.append(o)
    elif isinstance(o, list):
        for x in o: _fig_strings(x, acc)
    elif isinstance(o, dict):
        for k, x in o.items():
            if k == "svg" and isinstance(x, str):  # a freestyle drawing: only the words between tags, never the markup
                acc += [t.strip() for t in re.findall(r">([^<>]+)<", x) if VI & set(t.lower())]
            else: _fig_strings(x, acc)
    return acc
def _fig_sub(o, m):
    if isinstance(o, str): return m.get(o, o)
    if isinstance(o, list): return [_fig_sub(x, m) for x in o]
    if isinstance(o, dict): return {k: (re.sub(r">([^<>]+)<", lambda g: ">" + m.get(g.group(1).strip(), g.group(1)) + "<", v) if k == "svg" and isinstance(v, str) else _fig_sub(v, m)) for k, v in o.items()}
    return o
_SEG = re.compile(r"[^<>\"'`{}\n\\]+")
def localize(d, lang, here, aud="researcher"):
    import concurrent.futures as cf, sys
    lang = (lang or "vi").strip() or "vi"
    w = os.path.join(d, "work"); os.makedirs(w, exist_ok=True)
    rp, vp, fd, fv = os.path.join(d, "REPORT.md"), os.path.join(w, "REPORT.vi.md"), os.path.join(d, "figures"), os.path.join(w, "figs_vi")
    open(os.path.join(w, "lang.txt"), "w", encoding="utf-8").write(lang)
    src = open(rp, encoding="utf-8").read()
    if os.path.exists(vp) and _vi_share(src) < 0.01: src = open(vp, encoding="utf-8").read()
    kept = []
    if lang == "vi":
        open(rp, "w", encoding="utf-8").write(src); drop_canon(d)
    else:
        open(vp, "w", encoding="utf-8").write(src)
        parts = re.split(r"(?m)^(?=## )", src)
        with cf.ThreadPoolExecutor(6) as pool: res = list(pool.map(lambda p: _tr_part(p, lang, aud), parts))
        heads = {}
        for p, (t, _) in zip(parts, res):
            a, b = p.split("\n", 1)[0], t.split("\n", 1)[0]
            if a.startswith("## ") and b.startswith("## "): heads[a[3:].strip()] = b[3:].strip()
        json.dump(heads, open(os.path.join(w, "lang_heads.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        kept = [x for _, x in res if x]
        open(rp, "w", encoding="utf-8").write("".join(t for t, _ in res))
    figs, todo = {}, []
    for fid in dict.fromkeys(re.findall(r"\{\{FIGURE:([\w-]+)\}\}", src)):
        p, q = os.path.join(fd, fid + ".json"), os.path.join(fv, fid + ".json")
        try: cur = json.load(open(p, encoding="utf-8"))
        except Exception: continue
        if _fig_strings(cur, []) or not os.path.exists(q):  # fresh Vietnamese spec
            os.makedirs(fv, exist_ok=True); json.dump(cur, open(q, "w", encoding="utf-8"), ensure_ascii=False); figs[fid] = cur
        else:
            try: figs[fid] = json.load(open(q, encoding="utf-8"))
            except Exception: figs[fid] = cur
        if lang != "vi": todo += _fig_strings(figs[fid], [])
    fm = _tr_strings(todo, lang) if todo else {}
    for fid, spec in figs.items():
        p = os.path.join(fd, fid + ".json")
        json.dump(_fig_sub(spec, fm) if lang != "vi" else spec, open(p, "w", encoding="utf-8"), ensure_ascii=False)
        subprocess.run([sys.executable, os.path.join(here, "fig.py"), p, os.path.join(fd, fid + ".svg")], capture_output=True, text=True)
    b = subprocess.run([sys.executable, os.path.join(here, "build_html.py"), d], capture_output=True, text=True)
    nleft = 0
    if b.returncode: note_err("localize: build_html failed"); return (b.stdout or "") + (b.stderr or "")[-800:] + f"\nLOCALIZE_FAIL lang={lang} build_html exit {b.returncode}\n"
    if lang != "vi" and os.path.exists(os.path.join(d, "REPORT.html")):
        hp = os.path.join(d, "REPORT.html"); h = open(hp, encoding="utf-8").read()
        segs = [s for s in dict.fromkeys(x.strip() for x in _SEG.findall(h)) if 1 < len(s) < 400 and VI & set(s.lower())]
        hm = _tr_strings(segs, lang) if segs else {}
        for a in sorted(hm, key=len, reverse=True): h = h.replace(a, hm[a])
        open(hp, "w", encoding="utf-8").write(h); nleft = len(segs) - len(hm)
    return (b.stdout or "").strip() + f"\nLOCALIZE lang={lang} sections_kept_vi={len(kept)} figures={len(figs)} labels_left_vi={nleft}\n"
```

## Quick answer script (quick.py)
A short or technical question (compare two methods, analyse one paper, "is there a paper on X") answered in about a minute with sources; suggests a full survey only when the question needs one.

```python
# surveyor-script quick v2
# A short or technical question ("FLy là gì?", "EAGLE-3 khác Medusa chỗ nào?", "dataset nào để đo X?") gets a direct answer
# in about a minute instead of a full survey: a few searches, an answer with sources, every link checked to exist.
# If a report already exists in the topic folder, it is used first. Prints QUICK_ANSWER then the answer; suggests a full survey
# only when the question really needs one (QUICK_SUGGEST_SURVEY).
# Usage: python3 quick.py "<question>" [topic-dir]
import concurrent.futures as cf, json, os, re, sys, time, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import svlib
from svlib import COST, claude, js, clip, tidy
Q = sys.argv[1]; D = os.path.abspath(sys.argv[2]) if len(sys.argv) > 2 else None
T0 = time.time()
ctx = ""
_ql = svlib.asked_lang(Q) or ("vi" if svlib.VI & set(Q.lower()) else None)
QLANG = f"plain {svlib.lang_name(_ql)}" if _ql else "the language the question is written in"
if D and os.path.exists(os.path.join(D, "REPORT.md")):
    ctx = "Existing report in this topic (use it first, cite its links):\n" + open(svlib.canon_md(D), encoding="utf-8").read()[:12000]
ans = claude(f"""Answer this question directly in {QLANG} for a reader who may be new to the topic: {Q}
{ctx}
Use WebSearch (at most 4 searches) for anything the report does not cover; prefer primary sources (papers, official docs, repos). If the question names or links a specific paper, read it with WebFetch (arXiv abs/html page) before answering.
Shape the answer to the ask: comparing works -> a small table (purpose, method, setting, best result with source) then which to pick when; analysing one paper -> what problem, core idea, main results with setting, limits/weak points, closest prior works and what is really new; "is there any paper on X" -> a list of 3-8 real papers (title, year, link, one line each), newest first, and say plainly if few exist.
Rules: start with the direct answer in 1-3 sentences; then only what the question needs (a short list or a small table is fine); every fact and number ends with its source as [short name](url);
say which model/dataset/hardware a number comes from; a number without a source (also in tables: same row) must be removed, not kept as a rule of thumb; if sources disagree say so; never invent a source. At most 300 words (450 when analysing a paper or listing papers).
After the answer, on its own last line, write SURVEY_NEEDED: yes if a good answer really needs a full literature survey (many works to compare, open research gaps, new directions), else SURVEY_NEEDED: no.""",
             model=svlib.WRITER, tools=["WebSearch", "WebFetch"], turns=10, timeout=300)
need = re.search(r"SURVEY_NEEDED:\s*yes", ans or "", re.I) is not None
ans = re.sub(r"\n?SURVEY_NEEDED:.*$", "", ans or "", flags=re.I | re.S).strip()
def alive(u):  # drop links that do not resolve
    try:
        req = urllib.request.Request(u, method="HEAD", headers={"User-Agent": "Mozilla/5.0 research-surveyor/3"})
        return u, urllib.request.urlopen(req, timeout=12).status < 400
    except urllib.error.HTTPError as e: return u, e.code in (403, 405, 429)  # exists but blocks bots
    except Exception: return u, False
urls = sorted(set(re.findall(r"\]\((https?://[^)\s]+)\)", ans)))
with cf.ThreadPoolExecutor(8) as pool: dead = [u for u, ok in pool.map(alive, urls) if not ok]
for u in dead: ans = re.sub(r"\[([^\]]+)\]\(" + re.escape(u) + r"\)", r"\1 (link không mở được)", ans)
ans = tidy(ans)
if D:
    with open(os.path.join(D, "QA.md"), "a", encoding="utf-8") as f: f.write(f"\n## {time.strftime('%Y-%m-%d %H:%M')} — {Q}\n\n{ans}\n")
print("QUICK_ANSWER\n" + ans)
if need: print("QUICK_SUGGEST_SURVEY")
print(f"QUICK_DONE {time.time() - T0:.0f}s links={len(urls)} dead={len(dead)} survey_needed={need} cost=${sum(COST.values()):.2f}")
```

## Audit script (audit.py)
Save as research/scripts/audit.py. The heartbeat's AUDIT line runs it on a delivered report: code checks (report check, dead links, broken figures, missing key works, new papers), then focused checklist calls in parallel — (a) every comparison states both sides, (b) comparisons across different model sizes or architectures are flagged, numbers match evidence, the answer has the shape the question asks — and small in-place edits with a backup in versions/ and a CHANGELOG.md entry. Cost cap AUDIT_MAX_USD (default 0.6).

```python
# surveyor-script audit v2
# Heartbeat audit of a delivered report: deterministic checks + a checklist review, then small in-place fixes.
# Usage: python3 research/scripts/audit.py <topic-dir>     Prints AUDIT_DONE and, for owner-relevant changes, MATERIAL lines.
import concurrent.futures as cf, datetime, glob, json, os, re, shutil, subprocess, sys, time, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); D = os.path.abspath(sys.argv[1]); W = os.path.join(D, "work")
sys.path.insert(0, HERE); import svlib
FAST, WRITER = os.environ.get("SURVEYOR_FAST_MODEL", "haiku"), os.environ.get("SURVEYOR_WRITER_MODEL", "sonnet")
SUB = {}
T0 = time.time(); COST = [0.0]; MAX_USD = float(os.environ.get("AUDIT_MAX_USD", "0.6"))
def rd(p, default=""):
    try: return open(p, encoding="utf-8").read()
    except OSError: return default
def claude(prompt, model=FAST, tools=None, turns=1, timeout=180):
    cmd = ["claude", "-p", "--model", model, "--output-format", "text", "--max-turns", str(max(turns, 2) if tools else 1),
           "--strict-mcp-config", "--tools", ",".join(tools or []),
           "--system-prompt", "You are a precise research report auditor. Output exactly the requested format, no preamble."]
    env = dict(os.environ, CLAUDE_CODE_DISABLE_BACKGROUND_TASKS="1", MAX_THINKING_TOKENS="0")
    cmd[cmd.index("text")] = "json"
    try: r = subprocess.run(cmd, input=prompt, capture_output=True, text=True, timeout=timeout, env=env)
    except subprocess.TimeoutExpired: return ""
    try: d = json.loads(r.stdout)
    except Exception: return ""
    COST[0] += float(d.get("total_cost_usd") or 0)
    return str(d.get("result") or "").strip()
def js(text, default):
    for pat in (r"`{3}(?:json)?\s*(\{.*?\}|\[.*?\])\s*`{3}", r"(\{.*\}|\[.*\])"):
        m = re.search(pat, text or "", re.S)
        if m:
            try: return json.loads(m.group(1))
            except Exception: pass
    return default
def snippet(q, limit=10):
    body = json.dumps({"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "snippet_search", "arguments": {"query": q, "limit": limit}}}).encode()
    hdr = {"content-type": "application/json", "accept": "application/json, text/event-stream"}
    if os.environ.get("ASTA_API_KEY"): hdr["x-api-key"] = os.environ["ASTA_API_KEY"]
    url = "https://asta-tools.allen.ai/mcp/v1" if os.environ.get("ASTA_API_KEY") else "https://api.semanticscholar.org/mcp"
    try:
        raw = urllib.request.urlopen(urllib.request.Request(url, data=body, headers=hdr), timeout=40).read().decode()
        data = json.loads(json.loads([l for l in raw.splitlines() if l.startswith("data:")][-1][5:])["result"]["content"][0]["text"])
        return [{"title": d.get("paper", {}).get("title"), "year": str(d.get("paper", {}).get("year") or ""), "cid": str(d.get("paper", {}).get("corpusId")),
                 "text": " ".join(str((d.get("snippet") or {}).get("text", "")).split())[:600]} for d in data.get("data", [])]
    except Exception: return []
def link_ok(u):
    try:
        req = urllib.request.Request(u, method="HEAD", headers={"User-Agent": "Mozilla/5.0 (research report link check)"})
        return urllib.request.urlopen(req, timeout=8).status < 400
    except urllib.error.HTTPError as e: return e.code in (403, 405, 429)  # publishers often block HEAD; only 404/410-style errors count
    except Exception: return True  # network trouble is not proof of a dead link
md_path = os.path.join(D, "REPORT.md"); md = rd(svlib.canon_md(D))
if not md: print("AUDIT_SKIP no REPORT.md"); sys.exit(0)
Q = (re.search(r"(?m)^Question:\s*(.+)$", rd(os.path.join(W, "brief.md"))) or re.search(r"(?m)^# (.+)$", md)).group(1)
ev = [json.loads(l) for l in rd(os.path.join(W, "evidence.jsonl")).splitlines() if l.strip().startswith("{")]
state = js(rd(os.path.join(W, "audit_state.json")), {}) or {}
findings = []
# ---------- 1. deterministic checks ----------
chk = subprocess.run([sys.executable, os.path.join(HERE, "check_report.py"), D], capture_output=True, text=True).stdout
for l in chk.splitlines():
    if "one-sided comparison" in l: findings.append({"check": "a_two_sided", "text": l.split(": ", 1)[1]})
    elif "different model sizes" in l: findings.append({"check": "b_unequal_conditions", "text": l.split(": ", 1)[1]})
    elif l.startswith("- "): findings.append({"check": "report_check", "text": l[2:]})
links = sorted(set(re.findall(r"\]\((https?://[^)\s]+)\)", md)))
with cf.ThreadPoolExecutor(16) as pool: dead = [u for u, ok in zip(links, pool.map(link_ok, links)) if not ok]
findings += [{"check": "dead_link", "text": u} for u in dead]
for svg in glob.glob(os.path.join(D, "figures", "*.svg")):
    body = rd(svg)
    if len(body) < 600 or body.count("<text") < 4 or body.count("<rect") + body.count("<circle") + body.count("<path") < 3:
        findings.append({"check": "broken_figure", "text": os.path.basename(svg)})
# ---------- 2. recall: key works and new papers not in the report ----------
in_report = md.lower()
key = [t for t in rd(os.path.join(W, "key_works.txt")).splitlines() if t.strip()][:8]
def tok(t): return set(re.findall(r"[a-z0-9]+", (t or "").lower()))
missing = []
with cf.ThreadPoolExecutor(10) as pool:
    for t, hits in zip(key, pool.map(lambda t: snippet(t, 5), key)):
        for h in hits:
            a, b = tok(t), tok(h["title"])
            if a and len(a & b) / len(a) >= 0.7 and (h["title"] or "").lower()[:40] not in in_report:
                missing.append(h); break
    year = str(datetime.date.today().year)
    qs = [q for q in rd(os.path.join(W, "queries.txt")).splitlines() if q.strip()][:4]
    fresh = [h for res in pool.map(lambda q: snippet(q, 15), qs) for h in res if h["year"] >= year and (h["title"] or "").lower()[:40] not in in_report]
seen = set(); fresh = [h for h in fresh if not (h["title"] in seen or seen.add(h["title"]))][:8]
findings += [{"check": "missing_key_work", "text": h["title"], "evidence": h["text"]} for h in missing]
# ---------- 3. checklist review: small focused calls in parallel (Haiku), one Sonnet call only for novelty ----------
secs = re.split(r"(?m)^(?=## )", md)
body = "".join(x for x in secs if not x.startswith("## Tài liệu tham khảo"))
def ev_for(text):  # only the evidence rows this text links to keeps each call small
    urls = set(re.findall(r"\]\((https?://[^)\s]+)\)", text))
    return json.dumps([{k: e.get(k) for k in ("title", "url", "key_numbers", "abstract")} for e in ev if e.get("url") in urls], ensure_ascii=False)[:12000]
EDIT = ('Return ONLY JSON: {"status": "ok|fixed|issue", "note": "≤20 words", "edits": [{"old": "exact substring (whole sentence, table row or bullet)", '
        '"new": "replacement, same style, links kept", "why": "≤15 words", "material": false}]}. At most 4 edits; never touch headings or fig blocks.')
cmp_lines = [x for x in re.split(r"(?<=[.!?])\s+|\n", body) if re.search(r"(?i)\b(so với|vs\.?|hơn|kém|nhanh gấp|cao hơn|thấp hơn|vượt|thua)\b", x) and re.search(r"\d", x)]
jobs = {
 "a_two_sided": ("Check (a): every comparison must state BOTH sides with the same metric and dataset. Rewrite any comparison that gives only one side, using the other side's number from the evidence; if the evidence lacks it, rephrase so it is not a comparison.\n"
                 + "Sentences:\n" + "\n".join(cmp_lines[:40]) + "\nEvidence:\n" + ev_for("\n".join(cmp_lines)), FAST),
 "b_unequal_conditions": ("Check (b): a comparison between models/systems that differ in size, architecture or training setup must carry \"(không cùng điều kiện)\" and must not be used as proof that a method is better or worse. Fix the ones that are not flagged or that overclaim.\n"
                 + "Sentences:\n" + "\n".join(cmp_lines[:40]) + "\nEvidence:\n" + ev_for("\n".join(cmp_lines)), FAST),
 "numbers": ("Every number in this text must match the evidence; a section/table locator is allowed only when the evidence shows it. Fix wrong numbers or drop unsupported locators.\nText:\n" + body[:14000] + "\nEvidence:\n" + ev_for(body[:14000]), FAST),
 "shape_balance": (f"Question: {Q}\nCheck: (1) the top of the report answers this exact question in the shape it asks (e.g. strengths/weaknesses table); (2) strengths and weaknesses are balanced; (3) no internal metrics, file names or pipeline jargon; (4) counts are consistent. Fix with small edits.\nReport top and headings:\n" + body[:9000] + "\nHeadings: " + " | ".join(re.findall(r"(?m)^#{2,3} .+$", body)), FAST),
}
results = {}
with cf.ThreadPoolExecutor(5) as pool:
    futs = {k: pool.submit(lambda pr, m: js(claude(pr + "\n" + EDIT, model=m, timeout=120), {}), pr, m) for k, (pr, m) in jobs.items()}
    for k, f in futs.items(): results[k] = f.result() or {}
# novelty: only when something new or missing could change the verdict, and only within budget
lead = next((x for x in secs if x.startswith("## Dự án khuyến nghị") or x.startswith("## Kết luận")), "")
cands = [{"title": f["text"], "evidence": f.get("evidence", "")[:400]} for f in findings if f["check"] == "missing_key_work"] + [{"title": h["title"], "evidence": h["text"][:400]} for h in fresh]
if cands and lead and COST[0] < MAX_USD:
    results["novelty"] = js(claude(f"Recommended project section:\n{lead[:6000]}\nPapers not yet in the report:\n{json.dumps(cands, ensure_ascii=False)}\n"
                                   "Does any of them already do the recommended idea (same mechanism on the same object) or change a conclusion? If yes, rewrite the closest-work / novelty sentences (material=true) and add the paper as a link. "
                                   + EDIT, model=WRITER, timeout=150), {})
review = {"checklist": [{"item": k, "status": v.get("status", "issue" if not v else "ok"), "note": v.get("note", "no answer")} for k, v in results.items()],
          "edits": [dict(e, why=f"[{k}] " + str(e.get("why", ""))) for k, v in results.items() for e in (v.get("edits") or []) if isinstance(e, dict)]}
# ---------- 4. apply in place (backup first), rebuild, log ----------
edits = [e for e in review["edits"] if e.get("old") and e.get("new") and e["old"] in md and e["old"] != e["new"]][:10]
material = []
if edits:
    os.makedirs(os.path.join(D, "versions"), exist_ok=True)
    stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M")
    shutil.copy(md_path, os.path.join(D, "versions", f"REPORT-{stamp}.md"))
    for e in edits:
        md = md.replace(e["old"], e["new"], 1)
        if e.get("material"): material.append(e.get("why", ""))
    svlib.drop_canon(D); open(md_path, "w", encoding="utf-8").write(md)
    subprocess.run([sys.executable, os.path.join(HERE, "build_html.py"), D], capture_output=True, text=True)
    if svlib.topic_lang(D) != "vi": svlib.localize(D, svlib.topic_lang(D), HERE)
    chk = subprocess.run([sys.executable, os.path.join(HERE, "check_report.py"), D], capture_output=True, text=True).stdout
for b in [{"note": f"audit {c['item']}: {c['note']}", "gain": 3} for c in review["checklist"] if c.get("status") == "issue"]:
    if isinstance(b, dict) and b.get("note"):
        subprocess.run([sys.executable, os.path.join(HERE, "rs.py"), "backlog", os.path.basename(D), "add", "--type", "audit", "--gain", str(b.get("gain", 3)), "--note", b["note"][:200]], capture_output=True, text=True)
now = datetime.datetime.now().isoformat(timespec="minutes")
log = f"\n## Audit {now}\n" + "".join(f"- [{c.get('status')}] {c.get('item')}: {c.get('note')}\n" for c in review.get("checklist") or []) + \
      "".join(f"- edit: {e.get('why')}\n" for e in edits) + "".join(f"- new paper seen: {h['title']}\n" for h in fresh[:5]) + "".join(f"- dead link: {u}\n" for u in dead)
open(os.path.join(D, "CHANGELOG.md"), "a", encoding="utf-8").write(log)
state = dict(state, audits=state.get("audits", 0) + 1, last=now, last_edits=len(edits), last_cost=round(COST[0], 3))
open(os.path.join(W, "audit_state.json"), "w").write(json.dumps(state))
print(f"AUDIT_DONE {round(time.time() - T0)}s findings={len(findings)} edits={len(edits)} new_papers={len(fresh)} check={'OK' if 'REPORT_CHECK OK' in chk else 'FAIL'} cost=${COST[0]:.2f}")
for m in material: print("MATERIAL " + m)
```
