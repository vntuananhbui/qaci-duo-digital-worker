---
name: surveyor-scripts-v2
title: Surveyor folder manager script (rs.py)
description: The exact source of research/scripts/rs.py. Read only when `rs.py` is missing or its first line is not the expected version; never read during a heartbeat beat.
triggers: rs.py missing, install rs.py, surveyor scripts
tags: research, scripts
license: MIT
author: QACI Duo
---

# Surveyor folder manager script (rs.py)

Save the block below exactly as written to `research/scripts/rs.py` (create the folder), then run `python3 research/scripts/rs.py doctor`. Never edit it by hand; a newer skill version replaces it whole. Commands are listed at the top of the file.

```python
# surveyor-script rs v17 — folder manager and proactive heartbeat for research/ (settings: research/heartbeat.md).
# Root = the research/ folder this script lives under. Commands:
#   doctor                                  which shared scripts are missing or outdated
#   find "<words>"                          existing topics that match (reuse one instead of a new id)
#   open <topic> --thread T --question Q    claim a topic for this thread: TOPIC_DIR, ARCHIVED or BUSY
#   close <topic> --thread T                after delivery: score quality, prune work files, release lock, rebuild INDEX
#   backlog <topic> add --type K --gain 1-5 --cost MIN --note "..."     record one concrete improvement
#   backlog <topic> done <id> --result "..." --improved yes|no          record what an improvement achieved
#   backlog <topic> list                    open items, best first
#   watch <topic> on|off                    proactive heartbeat for this topic (on by default after delivery)
#   heartbeat init|show                     create research/heartbeat.md from the template / print the settings in force
#   quality <topic>                         recompute the topic's measured quality
#   tick                                    one heartbeat beat: NOTHING NEW, or WORK lines (code decides, the model acts)
#   gc                                      storage hygiene: versions, full texts, logs, size cap
#   index                                   rebuild INDEX.md
import datetime as dt, json, os, re, shutil, subprocess, sys, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPTS = os.path.join(ROOT, "scripts")
EXPECTED = {"search.py": "search v8", "fetch.py": "fetch v5", "fig.py": "fig v8", "build_html.py": "build v4", "check_report.py": "check v8", "fast.py": "fast v5", "audit.py": "audit v1"}
STALL_MIN = 25               # an in-progress run with no file change in its topic folder for this long is stalled
LOCK_STALE_MIN = 45          # a lock this old with no progress belongs to a dead run
KEEP_WORK = {"evidence.jsonl", "ideas.jsonl", "decisions.md", "field_map.md", "search_log.md", "review.md", "queries.txt",
             "anchors.txt", "idea_queries.txt", "backlog.jsonl", "check.txt", "new_items.jsonl"}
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
def doctor():
    bad = [f"{n} (want '# surveyor-script {t}' on line 1)" for n, t in EXPECTED.items()
           if t not in (open(os.path.join(SCRIPTS, n), encoding="utf-8").readline() if os.path.exists(os.path.join(SCRIPTS, n)) else "")]
    print("DOCTOR OK" if not bad else "DOCTOR MISSING_OR_OLD " + "; ".join(bad) + "\nrun the one-line install command from research-surveyor-v2 (Install the scripts); never Read a skill to copy a script or write one by hand")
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
    keep_root = {"REPORT.html", "REPORT.md", "REPORT.pdf", "SUMMARY.md", "brief.md", "state.json", "progress.json", ".lock", "figures", "work", "versions"}
    for base, keep in ((d, keep_root), (w, KEEP_WORK)):
        for n in (os.listdir(base) if os.path.isdir(base) else []):
            if n not in keep: freed += size(os.path.join(base, n)); rm(os.path.join(base, n))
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
def close(t, thread, bump=False, result=None):
    d = os.path.join(ROOT, t)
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
    st["delivered_at"] = iso(now()); st.setdefault("watch", {"enabled": True})  # proactive by default; the owner can turn it off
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
            if new:
                wjl(os.path.join(wd, "new_items.jsonl"), new[:40]); work.append(f"WEEKLY {n} {len(new)} new items in work/new_items.jsonl — screen, add worthwhile ones to the backlog, send one digest")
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
    elif cmd == "backlog": backlog(a[1], a[2:] or ["list"], opt)
    elif cmd == "quality": quality(a[1])
    elif cmd == "watch":
        d = os.path.join(ROOT, a[1]); st = st_of(d); st["watch"] = {**(st.get("watch") or {}), "enabled": a[2] == "on"}
        wr(os.path.join(d, "state.json"), st); index(); print(f"WATCH {a[1]} {a[2]}")
    elif cmd == "heartbeat":  # heartbeat init | show
        p = os.path.join(ROOT, "heartbeat.md")
        if (a[1:] or ["show"])[0] == "init" and not os.path.exists(p): open(p, "w", encoding="utf-8").write(HB_TEMPLATE); print("HEARTBEAT_FILE created")
        c = hb(); print(json.dumps({k: v for k, v in c.items()}, ensure_ascii=False))
    elif cmd == "tick": tick()
    elif cmd == "gc": gc()
    else: index(); print("INDEX OK")
```

## Fast pipeline script (fast.py)
Save as research/scripts/fast.py. It runs the whole quick survey in parallel workers (`claude -p`, Haiku for search/reading, Sonnet for ideas and the five report parts) and reads full-text passages from the Semantic Scholar / Asta corpus (`snippet_search`, keyless; set ASTA_API_KEY for higher limits) and needs the other shared scripts next to it.

```python
# surveyor-script fast v5
# One-call research pipeline: plan -> parallel search (APIs + web workers) -> screen -> focused reading by parallel
# Haiku workers -> ideas + prior-art kill search -> one report draft -> figures, HTML, check. Target: under 5 minutes.
# Usage (from anywhere): python3 research/scripts/fast.py <topic-dir> "<question>" [window-start YYYY-MM-DD]
import concurrent.futures as cf, datetime, json, os, re, subprocess, sys, time
HERE = os.path.dirname(os.path.abspath(__file__))
D = os.path.abspath(sys.argv[1]); Q = sys.argv[2]
SINCE = sys.argv[3] if len(sys.argv) > 3 else (datetime.date.today() - datetime.timedelta(days=365)).isoformat()
W = os.path.join(D, "work"); os.makedirs(os.path.join(W, "fulltext"), exist_ok=True); os.makedirs(os.path.join(D, "figures"), exist_ok=True)
T0 = time.time(); TIMING = {}
FAST, WRITER = os.environ.get("SURVEYOR_FAST_MODEL", "haiku"), os.environ.get("SURVEYOR_WRITER_MODEL", "sonnet")
def log(stage):
    TIMING[stage] = round(time.time() - T0, 1); print(f"[{TIMING[stage]:6.1f}s] {stage}", flush=True)
import threading
COST, COST_LOCK = {}, threading.Lock()
def claude(prompt, model=FAST, tools=None, turns=1, timeout=240):
    cmd = ["claude", "-p", "--model", model, "--output-format", "json", "--max-turns", str(max(turns, 2) if tools else 1),
           "--strict-mcp-config", "--tools", ",".join(tools or []),
           "--system-prompt", "You are a precise research assistant. Use tools only if given. Output exactly the requested format, no preamble."]
    env = dict(os.environ, CLAUDE_CODE_DISABLE_BACKGROUND_TASKS="1", MAX_THINKING_TOKENS="0")
    try:
        r = subprocess.run(cmd, input=prompt, capture_output=True, text=True, timeout=timeout, env=env)
        try: d = json.loads(r.stdout)
        except Exception: d = {"result": r.stdout}
        with COST_LOCK: COST[model] = COST.get(model, 0) + float(d.get("total_cost_usd") or 0)
        out = str(d.get("result") or "").strip()
        if r.returncode or not out:
            open(os.path.join(W, "worker_errors.log"), "a").write(f"--- {model} rc={r.returncode}\n{r.stdout[-300:]}\n{r.stderr[-300:]}\n")
        return out
    except subprocess.TimeoutExpired:
        return ""
def js(text, default):
    for pat in (r"`{3}(?:json)?\s*(\{.*?\}|\[.*?\])\s*`{3}", r"(\{.*\}|\[.*\])"):
        m = re.search(pat, text or "", re.S)
        if m:
            try: return json.loads(m.group(1))
            except Exception: pass
    return default
def jl(path): return [json.loads(l) for l in open(path, encoding="utf-8") if l.strip().startswith("{")] if os.path.exists(path) else []
def wr(name, text): open(os.path.join(W, name), "w", encoding="utf-8").write(text)

# ---------- 1. plan (one fast call); the question itself is searched in full text meanwhile ----------
plan = js(claude(f"""You plan a literature search. Research question (may be Vietnamese): {Q}
Window: papers since {SINCE}. Return ONLY JSON:
{{"topic_en": "...", "mode": "survey if the user asks to describe/compare/assess a field (strengths and weaknesses, state of the art, overview, how X compares to Y); proposal if they ask for gaps, new ideas or a research plan",
 "facets": [{{"name": "short Vietnamese name of an aspect the answer must cover", "side": "strength|weakness|neutral", "query": "one full-sentence full-text search query in English"}}],
 "angles": ["4-6 angles: task, mechanism, competing method, failure mode, adjacent field, strongest novelty counterargument"],
 "queries": ["10 API queries, 3-6 words of field terminology each; at least 3 must use the question's own key terms literally (e.g. its mechanism words), the rest synonyms per angle"],
 "web": ["8 web queries in different words, each ending with arXiv {datetime.date.today().year}"],
"nl": ["12 full-sentence descriptions of what a relevant paper would say (problem, mechanism, failure mode, benchmark, competing approach), for full-text semantic search"],
 "key_works": ["6-10 exact titles of the most important papers INSIDE the window that directly address the question (top methods, defenses, benchmarks practitioners would expect to see)"],
 "seeds": ["4-6 exact titles of well-known papers/benchmarks this area builds on or that first studied it"],
 "anchors": ["3-5 foundational methods or datasets (older than the window) by name"]}}
facets: 6-10 items. For strengths/weaknesses or comparison questions, cover BOTH sides evenly and include the commonly cited ones of the field (e.g. for a model family: speed, quality, controllability, editing/infilling, self-correction, scaling, cost) even if you expect weak evidence."""), {})
if not plan.get("queries"):  # one retry with a shorter prompt
    plan = js(claude(f'Return ONLY JSON {{"angles":[5 strings],"queries":[10 short field-term queries],"web":[8 web queries ending arXiv {datetime.date.today().year}],"seeds":[5 exact paper titles],"anchors":[4 foundational methods]}} for: {Q}'), {})
for k in ("queries", "web", "seeds", "anchors", "nl", "facets", "key_works"): plan.setdefault(k, [])
MODE = "survey" if str(plan.get("mode", "")).lower().startswith("survey") else "proposal"
FACETS = [f for f in plan["facets"] if isinstance(f, dict) and f.get("name")][:10]
wr("mode.txt", MODE); wr("key_works.txt", "\n".join(t for t in plan["key_works"] if isinstance(t, str))); wr("facets.json", json.dumps(FACETS, ensure_ascii=False))
if not plan["nl"]: plan["nl"] = [Q[:300]] + plan["queries"][:8]
if not plan["queries"]: plan["queries"] = [Q[:80]]
wr("queries.txt", "\n".join(plan["queries"])); wr("seeds.txt", "\n".join(plan["seeds"])); wr("anchors.txt", "\n".join(plan["anchors"]))
wr("brief.md", f"# Brief\n\nQuestion: {Q}\n\nWindow start: {SINCE}\n\nAngles:\n" + "\n".join("- " + a for a in plan.get("angles", [])))
log("plan")

# ---------- 2. search: APIs + snowball + anchors + web workers, all at once ----------
def api(qfile, since, out, seeds=None):
    args = [sys.executable, os.path.join(HERE, "search.py"), os.path.join(W, qfile), since] + ([os.path.join(W, seeds)] if seeds else [])
    r = subprocess.run(args, capture_output=True, text=True, cwd=D, timeout=200)
    open(os.path.join(W, out), "w").write(r.stdout); return r.stderr
import urllib.request, threading
SNIPS = {}; SNIP_LOCK = threading.Lock()  # corpusId -> {"title", "year", "url", "snips": [...]}
def asta(tool, args):
    body = json.dumps({"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": tool, "arguments": args}}).encode()
    hdr = {"content-type": "application/json", "accept": "application/json, text/event-stream"}
    if os.environ.get("ASTA_API_KEY"): hdr["x-api-key"] = os.environ["ASTA_API_KEY"]
    url = "https://asta-tools.allen.ai/mcp/v1" if os.environ.get("ASTA_API_KEY") else "https://api.semanticscholar.org/mcp"
    for attempt in range(2):
        try:
            raw = urllib.request.urlopen(urllib.request.Request(url, data=body, headers=hdr), timeout=40).read().decode()
            return json.loads(json.loads([l for l in raw.splitlines() if l.startswith("data:")][-1][5:])["result"]["content"][0]["text"])
        except Exception:
            time.sleep(1.5)
    return {}
def add_paper(pp, txt="", hit=1):
    cid = str(pp.get("corpusId") or pp.get("paperId") or "")
    if not cid or not pp.get("title"): return None
    ext = pp.get("externalIds") or {}
    url = f"https://arxiv.org/abs/{ext['ArXiv']}" if ext.get("ArXiv") else (pp.get("url") or f"https://www.semanticscholar.org/p/{cid}")
    with SNIP_LOCK:
        e = SNIPS.setdefault(cid, {"title": pp.get("title"), "year": str(pp.get("publicationDate") or pp.get("year") or "")[:10], "url": url, "snips": [], "hits": 0})
        e["hits"] += hit
        if not e.get("authors"): e["authors"] = names(pp.get("authors"))
        if txt and txt not in e["snips"] and len(e["snips"]) < 4: e["snips"].append(txt[:1200])
    return cid
def names(authors):  # the corpus gives authors as [{"name": ...}] or as plain names; keep the first three
    return [a.get("name", "") if isinstance(a, dict) else str(a) for a in (authors or []) if a][:3]
def relevance(q):
    d = asta("search_papers_by_relevance", {"keyword": q, "limit": 30, "fields": "title,abstract,year,publicationDate,externalIds,url,authors",
                                            "publication_date_range": SINCE + ":"})
    return [add_paper(pp, " ".join(str(pp.get("abstract") or "").split())[:1000]) for pp in (d.get("data") or [])]
def cites(cid):
    d = asta("get_citations", {"paper_id": f"CorpusId:{cid}", "limit": 60, "fields": "title,abstract,year,publicationDate,externalIds,url,authors",
                               "publication_date_range": SINCE + ":"})
    return [add_paper(c.get("citingPaper", c), " ".join(str(c.get("citingPaper", c).get("abstract") or "").split())[:1000], hit=2) for c in (d.get("data") or [])]
def snippet(q, limit=40):
    body = json.dumps({"jsonrpc": "2.0", "id": 1, "method": "tools/call",
                       "params": {"name": "snippet_search", "arguments": {"query": q, "limit": limit}}}).encode()
    hdr = {"content-type": "application/json", "accept": "application/json, text/event-stream"}
    if os.environ.get("ASTA_API_KEY"): hdr["x-api-key"] = os.environ["ASTA_API_KEY"]
    url = "https://asta-tools.allen.ai/mcp/v1" if os.environ.get("ASTA_API_KEY") else "https://api.semanticscholar.org/mcp"
    for attempt in range(2):
        try:
            raw = urllib.request.urlopen(urllib.request.Request(url, data=body, headers=hdr), timeout=40).read().decode()
            data = json.loads([l for l in raw.splitlines() if l.startswith("data:")][-1][5:])["result"]["content"][0]["text"]
            out = []
            for d in json.loads(data).get("data", []):
                pp = d.get("paper", {}); cid = str(pp.get("corpusId"))
                txt = " ".join(str((d.get("snippet") or {}).get("text", "")).split())
                m = re.search(r"https?://\S+?(?=,|\s|$)", str((pp.get("openAccessInfo") or {}).get("disclaimer", "")))
                with SNIP_LOCK:
                    e = SNIPS.setdefault(cid, {"title": pp.get("title"), "year": str(pp.get("year") or pp.get("publicationDate") or "")[:10],
                                               "url": m.group(0) if m else f"https://www.semanticscholar.org/p/{cid}", "snips": [], "hits": 0})
                    e["hits"] += 1; e["score"] = max(e.get("score", 0), float(d.get("score") or 0))
                    if not e.get("authors"): e["authors"] = names(pp.get("authors"))
                    if txt and txt not in e["snips"] and len(e["snips"]) < 4: e["snips"].append(txt[:1200])
                out.append(cid)
            return out
        except Exception:
            time.sleep(1.5)
    return []
def web(q):
    out = claude(f"Use WebSearch for: {q}\nReturn ONLY a JSON list (max 8) of research papers found: "
                 '[{"title":"...","url":"...","date":"YYYY-MM or empty","snippet":"one line on what it does"}]', tools=["WebSearch"], turns=3, timeout=90)
    return [dict(r, source="web", query=q) for r in js(out, []) if isinstance(r, dict) and r.get("title")]
with cf.ThreadPoolExecutor(16) as pool:
    f_q = [pool.submit(snippet, Q[:400], 100)]
    f_rel = [pool.submit(relevance, q) for q in plan["queries"][:8]]
    f_api = pool.submit(api, "queries.txt", SINCE, "candidates_free.jsonl", "seeds.txt")
    f_anc = pool.submit(api, "anchors.txt", "2010-01-01", "candidates_anchor.jsonl")
    f_web = [pool.submit(web, q) for q in plan["web"][:8]]
    f_key = [pool.submit(snippet, t, 8) for t in plan["key_works"][:10] if isinstance(t, str)]
    f_snip = [pool.submit(snippet, q) for q in plan["nl"][:12]] + [pool.submit(snippet, f.get("query") or f["name"], 40) for f in FACETS]
    [f.result() for f in f_snip + f_q + f_rel]
    def _tok(t): return set(re.findall(r"[a-z0-9]+", (t or "").lower()))
    for t, fk in zip([t for t in plan["key_works"][:10] if isinstance(t, str)], f_key):
        for cid in fk.result() or []:
            v = SNIPS.get(cid); a, b = _tok(t), _tok(v["title"] if v else "")
            if v and a and len(a & b) / len(a) >= 0.7: v["key"] = True
    web_rows = [r for f in f_web for r in f.result()]
    health = f_api.result(); f_anc.result()
with open(os.path.join(W, "candidates_web.jsonl"), "w") as f:
    for r in web_rows: f.write(json.dumps(r, ensure_ascii=False) + "\n")
wr("search_log.md", "# Search log\n\n" + "\n".join(l for l in health.splitlines() if l.startswith(("SEARCH", "SCREEN"))) + f"\nweb rows: {len(web_rows)}\n")
log("search")

# ---------- 2b. second wave without an LLM: expand from the most-hit papers (citations + their own wording) ----------
def table(rows_tsv, web_rows):
    return rows_tsv + "\n" + "\n".join(f"w{i}\t{r.get('date','')}\t{r['title'][:140]}\t{r.get('url','')}\t{r.get('snippet','')[:200]}" for i, r in enumerate(web_rows))
tsv1 = open(os.path.join(W, "screen_queries.tsv"), encoding="utf-8").read() if os.path.exists(os.path.join(W, "screen_queries.tsv")) else ""
def _rank0(v):
    title = (v["title"] or "").lower(); keys = {w for w in re.findall(r"[a-z]{5,}", Q.lower())} - {"agent", "agents", "large", "language", "models"}
    return 10 * v.get("score", 0.3) + 2.5 * sum(w in title for w in keys) + math.log1p(v["hits"])
import math
top = [cid for cid, v in sorted(SNIPS.items(), key=lambda kv: -_rank0(kv[1])) if (v["year"] or "9999") >= SINCE[:4]][:8]
with cf.ThreadPoolExecutor(14) as pool:
    jobs = [pool.submit(cites, cid) for cid in top] + [pool.submit(snippet, SNIPS[cid]["title"], 30) for cid in top]
    [j.result() for j in jobs]
open(os.path.join(W, "seeds2.txt"), "w").write("\n".join(SNIPS[c]["title"] for c in top))
json.dump(SNIPS, open(os.path.join(W, "snippets.json"), "w"), ensure_ascii=False)
log(f"wave2 (papers in full-text index pool: {len(SNIPS)})")

# ---------- 3. screen (one fast call over compact tables) ----------
screen = tsv1 + "\n" + "\n".join(("v" + l) for l in (open(os.path.join(W, "screen_queries2.tsv"), encoding="utf-8").read().splitlines()[1:] if os.path.exists(os.path.join(W, "screen_queries2.tsv")) else []))
webtab = "\n".join(f"w{i}\t{r.get('date','')}\t{r['title'][:140]}\t{r.get('url','')}\t{r.get('snippet','')[:200]}" for i, r in enumerate(web_rows))
anchor_rows = jl(os.path.join(W, "candidates_anchor.jsonl"))[:15]
import math
KEY = {w for w in re.findall(r"[a-z]{5,}", (Q + " " + " ".join(plan.get("queries", []))).lower())} - {"agent", "agents", "large", "language", "models", "model", "based"}
def rank(v):
    text = ((v["title"] or "") + " " + " ".join(v["snips"][:2])).lower(); title = (v["title"] or "").lower()
    return (8 if v.get("key") else 0) + 10 * v.get("score", 0.3) + 2.5 * sum(w in title for w in KEY) + 0.4 * sum(w in text for w in KEY) + math.log1p(v["hits"]) + (1 if (v["year"] or "0") >= SINCE[:4] else -2)
seen_title, snip_rank = set(), []
for cid, v in sorted(SNIPS.items(), key=lambda kv: -rank(kv[1])):
    t = re.sub(r"\W", "", (v["title"] or "").lower())[:60]
    if t and t not in seen_title: seen_title.add(t); snip_rank.append((cid, v))
snip_rank = snip_rank[:150]
sniptab = "\n".join(f"s{cid}\t{v['year'][:4]}\t{(v['title'] or '')[:120]}\t{v['snips'][0][:120] if v['snips'] else ''}" for cid, v in snip_rank)
anctab = "\n".join(f"a{i}\t{r.get('date','')}\t{(r.get('title') or '')[:120]}" for i, r in enumerate(anchor_rows))
sel = js(claude(f"""Screen candidates for this question: {Q}
API table (cid, score, date, type, sources, title, abstract):\n{screen}\nWeb table (wid, date, title, url, snippet):\n{webtab}\nFull-text snippet hits (sid, year, title, passage):\n{sniptab}\nFoundational anchors (aid, date, title):\n{anctab}
Return ONLY JSON: {{"keep": ["30-45 ids (s../c../vc../w..) of on-topic papers, best first, covering every angle; merge duplicates across tables (prefer the c id)"],
 "read": ["the 14 ids to read: the closest prior works first, then the strongest competing methods and benchmarks; prefer arXiv papers"],
 "closest": ["the 3 ids closest to the question"], "anchors": ["2-4 aid ids that are real foundations"],
 "code": ["0-4 c ids of type code/model/dataset worth citing"]}}""", timeout=150), {})
cand = {r["cid"]: r for r in jl(os.path.join(W, "candidates_free.jsonl")) if r.get("cid")}
cand.update({"v" + r["cid"]: dict(r, cid="v" + r["cid"]) for r in jl(os.path.join(W, "candidates_wave2.jsonl")) if r.get("cid")})
cand.update({f"w{i}": dict(r, cid=f"w{i}", source_type="paper") for i, r in enumerate(web_rows)})
cand.update({f"a{i}": dict(r, cid=f"a{i}", in_window=False) for i, r in enumerate(anchor_rows)})
cand.update({f"s{cid}": {"cid": f"s{cid}", "title": v["title"], "date": v["year"], "url": v["url"], "source_type": "paper", "authors": v.get("authors") or [],
                         "abstract": " … ".join(v["snips"])[:1500], "snips": v["snips"]} for cid, v in SNIPS.items()})
keep = [i for i in sel.get("keep", []) if i in cand] or list(cand)[:25]
kept_titles = {re.sub(r"\W", "", (cand[i].get("title") or "").lower())[:60] for i in keep}
for cid, v in [kv for kv in snip_rank if kv[1].get("key")] + sorted(snip_rank[:60], key=lambda kv: -kv[1]["hits"])[:12]:  # key works and papers hit by many queries are never dropped
    t = re.sub(r"\W", "", (v["title"] or "").lower())[:60]
    if t not in kept_titles and f"s{cid}" in cand and (v["hits"] >= 3 or v.get("key")): keep.append(f"s{cid}"); kept_titles.add(t)
read = [i for i in sel.get("read", []) if i in cand]
read = sorted(read, key=lambda i: 0 if re.search(r"\d{4}\.\d{4,5}", str(cand[i].get("url", "")) + str(cand[i].get("arxiv", ""))) else 1)[:14]
wr("shortlist.tsv", "\n".join(f"{i}\t{cand[i].get('title','')[:120]}" for i in keep))
log("screen")

# ---------- 4. focused reading: fetch 8 papers, 8 parallel extraction workers ----------
def aid(r):
    m = re.search(r"(\d{4}\.\d{4,5})", " ".join(str(r.get(k, "")) for k in ("url", "doi", "id")))
    return m.group(1) if m else None
wanted = [{"id": i, "title": cand[i].get("title"), "url": cand[i].get("url"), "oa_url": cand[i].get("oa_url")} for i in read]
with open(os.path.join(W, "fulltext_wanted.jsonl"), "w") as f:
    for r in wanted: f.write(json.dumps(r, ensure_ascii=False) + "\n")
focus = " ".join(plan.get("angles", []))[:300]
subprocess.run([sys.executable, os.path.join(HERE, "fetch.py"), os.path.join(W, "fulltext_wanted.jsonl"), os.path.join(W, "fulltext"), "6000", focus],
               capture_output=True, text=True, timeout=120)
def extract(i):
    r = cand[i]; p = os.path.join(W, "fulltext", f"{i}.txt")
    text = open(p, encoding="utf-8").read() if os.path.exists(p) else ""
    depth = "full" if text else "abstract"
    if not text and r.get("snips"):  # full-text passages from the snippet index stand in for the HTML
        text = "\n\n".join(r["snips"]); depth = "snippet"
    if not text:  # no HTML full text: let the worker read the page itself
        out = claude(f"Read this paper with WebFetch: {r.get('url')}\nTitle: {r.get('title')}\n" + EXTRACT, tools=["WebFetch"], turns=3, timeout=120)
        depth = "full" if out else "abstract"
    else:
        out = claude(f"Paper: {r.get('title')}\nURL: {r.get('url')}\nExcerpt (abstract, key results, limitations):\n{text}\n\n" + EXTRACT, timeout=120)
    e = js(out, {})
    if text and isinstance(e.get("key_numbers"), list): e["key_numbers"] = verify_numbers(e["key_numbers"], text)
    return dict(e, id=i, title=r.get("title"), url=r.get("url"), date=r.get("date"), authors=r.get("authors") or [],
                read_depth=depth if e else "abstract", source_type="paper", in_window=in_window(r.get("date")),
                snips=[x[:500] for x in r.get("snips", [])[:2]])
def in_window(date): return not date or str(date)[:len(SINCE)] >= SINCE[:len(str(date)[:10])]
def verify_numbers(nums, text):
    # A number the excerpt does not contain is dropped; a locator ("Table 3", "Section 4.2") the excerpt does not show
    # is blanked, so the report never cites a number in the wrong table (the excerpt keeps "[TABLE] Table 3: …" blocks).
    flat = " ".join(text.split()).lower(); out = []
    for n in nums:
        if not isinstance(n, dict): continue
        v = str(n.get("value", "")).strip()
        digits = re.findall(r"\d+(?:[.,]\d+)?", v)
        if not digits or not all(re.search(r"(?<![\d.,])" + re.escape(d) + r"(?!\d|[.,]\d)", flat) for d in digits): continue
        loc = str(n.get("locator") or "").strip()
        m = re.match(r"(?i)(table|tab\.|figure|fig\.|section|sec\.|§)\s*(\d+(?:\.\d+)*)", loc)
        if m:  # "Section 4.2" also matches a "## 4.2 Results" heading, as arXiv HTML numbers its sections
            shown = re.search(r"(?i)\b" + m.group(1)[:3] + r"[a-z.]*\s*" + re.escape(m.group(2)) + r"\b", flat) or (
                m.group(1)[:1].lower() in "s§" and re.search(r"(?m)^## " + re.escape(m.group(2)) + r"\b", text))
            if not shown: n = dict(n, locator="")
        elif loc and loc.lower() not in flat: n = dict(n, locator="")
        out.append(n)
    return out
EXTRACT = f"""Research question: {Q}
Return ONLY JSON: {{"problem": "...", "method": "how it works in 2 sentences", "data_metric": "datasets/benchmarks and metrics",
"key_numbers": [{{"value": "...", "metric": "...", "dataset": "...", "setting": "model, size and split it was measured on", "vs": "the number it is compared with, if any", "locator": "the heading or '[TABLE] Table N' label exactly as in the excerpt, empty if the excerpt shows none"}}], "limitations": "author-stated limits",
"gap_left": "what it does NOT do relative to the research question", "relation": "closest-competitor | method | benchmark | background"}}
Only facts present in the text; numbers verbatim."""
with cf.ThreadPoolExecutor(14) as pool:
    deep = list(pool.map(extract, read))
ev = deep + [dict(id=i, title=cand[i].get("title"), url=cand[i].get("url"), date=cand[i].get("date"), read_depth="snippet" if cand[i].get("snips") else "abstract",
                  authors=cand[i].get("authors") or [], source_type=cand[i].get("source_type", "paper"), in_window=cand[i].get("in_window", in_window(cand[i].get("date"))),
                  abstract=(cand[i].get("abstract") or cand[i].get("snippet") or "")[:400]) for i in keep if i not in read]
ev += [dict(id=i, title=cand[i].get("title"), url=cand[i].get("url"), date=cand[i].get("date"), authors=cand[i].get("authors") or [], read_depth="abstract", in_window=False,
            source_type="paper", relation="foundational") for i in sel.get("anchors", []) if i in cand]
code_ids = [i for i in sel.get("code", []) if i in cand and cand[i].get("source_type") in ("code", "model", "dataset")] or [i for i, c in cand.items() if c.get("source_type") in ("code", "model", "dataset")][:3]
ev += [dict(id=i, title=cand[i].get("title"), url=cand[i].get("url"), read_depth="metadata", source_type=cand[i].get("source_type", "code"),
            abstract=cand[i].get("abstract")) for i in code_ids]
with open(os.path.join(W, "evidence.jsonl"), "w") as f:
    for e in ev: f.write(json.dumps(e, ensure_ascii=False) + "\n")
log("read")

# ---------- 5. ideas + prior-art kill search ----------
digest = json.dumps([{k: e.get(k) for k in ("id", "title", "date", "read_depth", "method", "key_numbers", "limitations", "gap_left", "relation", "abstract", "snips")}
                     for e in ev], ensure_ascii=False)
ANGLES = ["a new mechanism that fixes the closest works' stated limitation", "a benchmark/evaluation the field is missing (measurable failure)",
          "a different setting or object the closest works leave out (scale, modality, multi-agent, continuous drift)"]
def ideate(k):
    return js(claude(f"""Research question: {Q}
Evidence (deep = read_depth full; others abstract-level):\n{digest[:45000]}
Propose ONE research idea from this angle: {ANGLES[k]}. Consider 3 options and keep the strongest; be concise (each field ≤40 words).
Return ONLY JSON: {{"id": "I{k+1}", "title": "...", "mechanism": "...", "closest_prior_work": ["evidence ids"], "proposed_difference": "...",
"falsification_test": "...", "first_experiment": "...", "risks": "...", "novelty": "1-5 + reason", "feasibility": "1-5 + reason",
"kill_queries": ["3 web queries in different words, no paper names"], "rejected": [{{"title": "...", "reason": "≤15 words"}}]}}""", model=WRITER, timeout=150), {})
with cf.ThreadPoolExecutor(3) as pool:
    got = [i for i in pool.map(ideate, range(3)) if i.get("title")] if MODE == "proposal" else []
ideas = {"ideas": got, "screened_out": [r for i in got for r in i.pop("rejected", [])]}
def kill(idea):
    mq = js(claude(f"Mechanism: {idea.get('mechanism')}\nWrite 3 short search queries naming the core TECHNIQUE generically (e.g. 'taint tracking LLM agent', 'information flow control agents'), not the idea's name. Return ONLY a JSON list of strings.", timeout=40), [])
    qs = (idea.get("kill_queries", [])[:2] + [q for q in mq if isinstance(q, str)][:3])
    with cf.ThreadPoolExecutor(6) as kp:
        hits = [r for res in kp.map(web, qs) for r in res]
        sn = [d for res in kp.map(lambda q: snippet(q, 20) or [], [q for q in mq if isinstance(q, str)][:2]) for d in (res if isinstance(res, list) else [])]
    words = {w for w in re.findall(r"[a-z]{5,}", (idea.get("mechanism", "") + " " + " ".join(mq if isinstance(mq, list) else [])).lower())}
    with SNIP_LOCK: pool_vals = list(SNIPS.values())
    pool_hits = sorted(pool_vals, key=lambda v: -sum(w in ((v["title"] or "") + " " + " ".join(v["snips"][:1])).lower() for w in words))[:15]
    lst = "\n".join(f"- {h['title']} | {h.get('url','')} | {h.get('snippet','')}" for h in hits[:25])
    lst += "\nFull-text matches from the paper pool:\n" + "\n".join(f"- {v['title']} | {v['url']} | {(v['snips'][0] if v['snips'] else '')[:200]}" for v in pool_hits)
    lst += "\nAlso in our evidence pool:\n" + "\n".join(f"- {e.get('title')} | {e.get('url')} | {(e.get('method') or e.get('abstract') or '')[:160]}" for e in ev[:35])
    v = js(claude(f"Idea: {idea.get('title')}: {idea.get('mechanism')}\nProposed difference: {idea.get('proposed_difference')}\n"
                  f"Search hits:\n{lst}\nDid any listed paper already do this idea (same mechanism on the same object)? Be strict: verdict clear only if none shares the core mechanism. Return ONLY JSON: "
                  '{"verdict": "clear|overlap|scooped", "closest": [{"title": "...", "url": "...", "shared": "...", "not_done": "..."}], "narrowed_difference": "..."}',
                  timeout=90), {"verdict": "overlap", "closest": []})
    return dict(idea, prior_art=v)
with cf.ThreadPoolExecutor(3) as pool:
    ideas["ideas"] = [] if MODE == "survey" else list(pool.map(kill, ideas.get("ideas", [])[:3]))
with open(os.path.join(W, "ideas.jsonl"), "w") as f:
    for i in ideas["ideas"]: f.write(json.dumps(i, ensure_ascii=False) + "\n")
pa = "# Prior-art kill search\n\n"
for i in ideas["ideas"]:
    v = i.get("prior_art", {})
    pa += f"## {i.get('id')} {i.get('title')}\n" + "".join(f"- [{c.get('title')}]({c.get('url')}): shares {c.get('shared')}; does not {c.get('not_done')}\n" for c in v.get("closest", [])) + f"verdict: {v.get('verdict', 'overlap')}\n\n"
wr("prior_art.md", pa if MODE == "proposal" else "# Prior-art kill search\n\nverdict: n/a (survey question, no new idea proposed)\n")
wr("decisions.md", "# Decisions\n\n" + "\n".join(f"- dropped {s.get('title')}: {s.get('reason')}" for s in ideas.get("screened_out", []))
   + "\n" + "\n".join(f"- {i.get('id')} {i.get('prior_art', {}).get('verdict')}" + (" (scooped: dropped or narrowed)" if i.get("prior_art", {}).get("verdict") == "scooped" else "") for i in ideas["ideas"]))
log("ideas")

# ---------- 6. write the report in parallel sections ----------
RULES = 'Rules for the report (follow exactly):\n- Audience: a researcher deciding what to work on. Answer first, plain Vietnamese, English technical terms in parentheses once. ~1,900 words body.\n- Start: `# <title>`, then a 1–2 sentence lede with the answer, then exactly 3 lines `{{STAT: <value> | <label> | <short context>}}` (values from the evidence numbers or the counts given), then `> **Nên làm:** <recommendation in one sentence>`.\n- Section headings use `##` without numbers. The report is assembled from parts written separately: write only your part, do not repeat other parts, do not add a references list.\n- Mở đầu: the core question, why it matters, 3–5 key numbers with linked sources.\n- Bức tranh nghiên cứu: first a `timeline` figure (5–8 milestone works by date, last event the proposal with kind proposed); then a table `| Công trình | Năm | Cơ chế chính | Phát hiện / số liệu | Còn thiếu gì |` with 10–14 rows, every name a markdown link, closest works first; then one paragraph on foundations containing the word "nền tảng" and naming the anchors with links; then synthesis (what the strands agree/disagree on), followed by a `quadrant` figure placing 5–8 closest works on two axes that matter for the gap, with the proposal as kind proposed. If the ledger has code/model/dataset rows, add `### Ngoài paper` with a small table.\n- Các ý tưởng: table `| Ý tưởng | Cơ chế một câu | Độ mới | Khả thi | Công trình gần nhất | Kết luận kill search |`, then a `cards` figure comparing the 3 ideas (tag = verdict, 2–3 points each, chosen idea kind proposed), then one line "Đã cân nhắc nhưng loại:" with the screened-out ideas.\n- Dự án khuyến nghị: proposed paper title; problem; closest work and the precise difference (use the prior-art verdict: on overlap state only the narrowed difference); how it works (3–5 sentences); a `flow` figure of the mechanism; a `radar` figure (5–6 capability axes, 3 closest works + the proposal kind proposed, 0–5 scores justified by the evidence); a worked example; `> **Rủi ro:** ...` with mitigation.\n- Kế hoạch thực nghiệm: table `| RQ | Dữ liệu / tách tập | Baseline | Metric | Kết quả bác bỏ |` with 3 rows; baselines include a simple non-learning one; datasets must be real and named in the ledger.\n- Mức độ chắc chắn: two-column table "Đã kiểm chứng (đọc toàn văn)" vs "Giả thuyết"; then "Điều gì sẽ đổi khuyến nghị".\n- Tài liệu tham khảo: numbered list of every cited source with link, year, and "(chỉ đọc tóm tắt)" when read_depth is not full.\n- Novelty wording: never "chưa ai", "không công trình nào", "duy nhất", "đầu tiên"; write "trong N nguồn đã đọc, chưa thấy …" and name the closest work.\n- Comparisons: every comparison gives both sides with the same metric and dataset; if the compared systems differ in size, architecture or setup, say "(không cùng điều kiện)". Present strengths and weaknesses of the field in balance, not only the negative side.\n- Never invent numbers, papers or URLs; numbers only from key_numbers or abstracts in the ledger, with the link.\n- Figure variety: the report must look varied; every figure uses a DIFFERENT type. Besides the figure assigned to your part, add ONE data chart when the ledger key_numbers allow it (published numbers only, cite the source): `scatter` when 4+ systems have two comparable metrics (e.g. speed vs accuracy, cost vs ASR), `line` when a metric is reported at 3+ settings (steps, scale, time), `heatmap` when 3+ systems × 3+ benchmarks have numbers, `bars` for one metric across 4+ systems; `tree` for a taxonomy of approach families. Head part prefers scatter/bars, Bức tranh part prefers tree/heatmap, other parts line. Never draw a data chart from guessed numbers.\n- More figure types you may use when they fit: `donut` (share of kept papers per approach family: {\"type\":\"donut\",\"title\":\"...\",\"items\":[{\"label\":\"...\",\"value\":12}],\"center\":\"bài\"}), `sankey` (challenge → technique → application, 3 columns: {\"type\":\"sankey\",\"title\":\"...\",\"cols\":[\"Thách thức\",\"Kỹ thuật\",\"Ứng dụng\"],\"links\":[[\"a\",\"b\",2]]}), `roadmap` (open problems by horizon: {\"type\":\"roadmap\",\"title\":\"...\",\"horizons\":[{\"tag\":\"Ngắn hạn\",\"title\":\"...\",\"text\":\"...\"}]}). The search funnel and papers-per-year charts are added automatically: do not draw them.\n- Figures: write each as a fenced block whose info string is `fig <id>` containing JSON, placed where the figure belongs:\n  venn: {"type":"venn","title":"...","subtitle":"...","sets":[{"label":"...","sub":"2-3 paper names"}],"center":{"label":"Khoảng trống","sub":"..."},"note":"..."}\n  flow: {"type":"flow","title":"...","subtitle":"...","nodes":[{"id":"a","label":"Tên — mô tả ngắn","kind":"input|existing|proposed|data|risk"}],"edges":[["a","b","nhãn"]],"legend":{"proposed":"phần đề xuất"}} (≤8 nodes, ≤3 per row)\n  matrix: {"type":"matrix","title":"...","subtitle":"...","rows":["capability"],"cols":["Paper A","Paper B","Đề xuất"],"cells":[["✓","—","✓"]],"note":"✓ có · một phần · — không thấy trong nguồn đã đọc"}\n  timeline: {"type":"timeline","title":"...","events":[{"date":"2024-03","label":"Paper","sub":"what it added (≤5 words)","kind":"existing|proposed"}]}\n  quadrant: {"type":"quadrant","title":"...","x":{"label":"...","low":"...","high":"..."},"y":{"label":"...","low":"...","high":"..."},"quadrants":["top-left","top-right","bottom-left","bottom-right"],"points":[{"label":"Paper","x":0.3,"y":0.8}]}\n  cards: {"type":"cards","title":"...","cards":[{"title":"...","tag":"...","points":["..."],"kind":"existing|proposed"}]}\n  radar: {"type":"radar","title":"...","axes":["..."],"series":[{"label":"Paper","values":[0,5,3,2,4]}],"max":5,"note":"..."}\n  scatter: {\"type\":\"scatter\",\"title\":\"...\",\"x\":{\"label\":\"...\"},\"y\":{\"label\":\"...\"},\"frontier\":true,\"points\":[{\"label\":\"System\",\"x\":40,\"y\":78}],\"source\":\"...\"}\n  line: {\"type\":\"line\",\"title\":\"...\",\"x\":{\"label\":\"...\"},\"y\":{\"label\":\"...\"},\"series\":[{\"label\":\"...\",\"points\":[[64,40],[256,60.9]]}],\"source\":\"...\"}\n  heatmap: {\"type\":\"heatmap\",\"title\":\"...\",\"rows\":[\"system\"],\"cols\":[\"benchmark\"],\"values\":[[78,null]],\"unit\":\"%\",\"higher_better\":true,\"source\":\"...\"}\n  tree: {\"type\":\"tree\",\"title\":\"...\",\"root\":\"...\",\"children\":[{\"label\":\"family\",\"children\":[{\"label\":\"paper\"}]}]}\n  bars (published comparable numbers only): {"type":"bars","title":"...","unit":"%","items":[{"label":"...","value":75.1}],"source":"..."}\n'
evtab = json.dumps([{k: e.get(k) for k in ("id", "title", "url", "date", "read_depth", "method", "key_numbers", "limitations", "gap_left", "relation", "abstract", "source_type", "in_window")}
                    for e in ev], ensure_ascii=False)
ideas_js = json.dumps(ideas, ensure_ascii=False)
lead = next((i for i in ideas["ideas"] if i.get("prior_art", {}).get("verdict") != "scooped"), (ideas["ideas"] or [{}])[0])
SECTIONS = [
    ("head", "the title line `# ...`, the lede (≤45 words, one plain sentence that answers the question), the 3 STAT lines and the `> **Nên làm:**` callout (about the lead idea below), then `## Trả lời nhanh` that answers the user's EXACT question in the shape it asks (strengths/weaknesses → a two-column table; comparison → a comparison table; how/what-to-do → numbered steps; open research direction → 4–6 bullet findings), then `## Mở đầu` with 2–3 sentences of background a newcomer needs (definitions, threat model or setting) and why it matters (≤320 words total; a bars figure only if 3+ comparable published numbers exist)"),
    ("land", "`## Bức tranh nghiên cứu` only (timeline figure, linked table of 10–14 works, foundations paragraph with \"nền tảng\", synthesis, quadrant figure, optional `### Ngoài paper`) (≤450 words)"),
    ("ideas", "`## Các ý tưởng` (ideas table + cards figure + \"Đã cân nhắc nhưng loại:\" line) and `## Các hướng khác` (the 2 non-lead ideas, one short paragraph each) (≤300 words)"),
    ("lead", "`## Dự án khuyến nghị: <name>` only, for the lead idea (flow figure, radar figure, worked example, `> **Rủi ro:**`) (≤450 words)"),
    ("plan", "`## Kế hoạch thực nghiệm`, `## Mức độ chắc chắn` and `## Kết luận` (≤450 words)"),
]
if MODE == "survey":
    fl = "; ".join(f"{f['name']} ({f.get('side', 'neutral')})" for f in FACETS)
    h = (len(FACETS) + 1) // 2
    fa = "; ".join(f"{f['name']} ({f.get('side', 'neutral')})" for f in FACETS[:h]); fb = "; ".join(f"{f['name']} ({f.get('side', 'neutral')})" for f in FACETS[h:])
    SECTIONS = [SECTIONS[0][0:1] + (SECTIONS[0][1].replace("(about the lead idea below)", "(practical advice: which approach to use when)"),), SECTIONS[1],
        ("facets", f"`## Phân tích theo khía cạnh` heading, then one `###` per facet ONLY for these facets in this order: {fa}. Each facet: 2–4 sentences with the strongest evidence for BOTH sides and numbers with both sides of every comparison, ending with a bold verdict `**Đánh giá:** mạnh | yếu | còn tranh cãi | chưa đủ bằng chứng`. If the ledger has no evidence for a facet, say so in one sentence instead of skipping it. Then a `cards` figure (3 cards: Điểm mạnh đã kiểm chứng / Điểm yếu đã kiểm chứng / Còn tranh cãi) (≤420 words)"),
        ("facets2", f"NO `##` heading (this continues the previous part): one `###` per facet ONLY for these facets in this order: {fb}. Each facet: 2–4 sentences with the strongest evidence for BOTH sides and numbers with both sides of every comparison, ending with a bold verdict `**Đánh giá:** mạnh | yếu | còn tranh cãi | chưa đủ bằng chứng`. If the ledger has no evidence for a facet, say so in one sentence instead of skipping it. Then a `radar` figure comparing 3–4 approach families on 5–6 facets of the whole list: {fl} (≤420 words)"),
        ("open", "`## Câu hỏi còn mở` only: 3–5 bullets, each an open question with the papers that disagree or the missing experiment, and a `roadmap` figure grouping these open problems by horizon (≤250 words)"),
        ("plan", "`## Mức độ chắc chắn` (two-column table) and `## Kết luận` (3–4 sentences answering the question directly) (≤300 words)")]
def section(sec):
    key, what = sec
    return key, claude(f"""You write ONE part of a Vietnamese research report answering: {Q}
Write exactly this part and nothing else: {what}.
Lead idea (the recommendation): {json.dumps(lead, ensure_ascii=False)[:4000] if MODE == "proposal" else "none: this is a survey question; answer it directly, do not propose new research ideas"}
Facets the report must cover: {json.dumps(FACETS, ensure_ascii=False)}
{RULES}
Evidence ledger (cite only these; every paper name is a markdown link to its url):\n{evtab[:60000]}
All ideas with prior-art verdicts:\n{ideas_js[:15000]}
Counts: {len(ev)} sources, {sum(e.get('read_depth') == 'full' for e in ev)} read in full.
Output ONLY the Markdown of this part.""", model=WRITER, timeout=200)
with cf.ThreadPoolExecutor(len(SECTIONS)) as pool:
    parts = dict(pool.map(section, SECTIONS))
for k, v in parts.items(): wr(f"section_{k}.md", v)  # a weak part can be rewritten alone
def ref_line(e):
    a = [x for x in (e.get("authors") or []) if x]
    who = (a[0].split()[-1] + (" et al." if len(a) > 1 else "") + " ") if a else ""
    d = str(e.get("date") or ""); when = f"{d[5:7]}/{d[:4]}" if re.match(r"\d{4}-\d{2}", d) else d[:4]
    return f"{who}({when}). [{e.get('title')}]({e.get('url')})"
def build_refs(body, ev, since):
    # Numbered: every cited source inside the window. Background: foundational or older sources, unnumbered, one per
    # line, each line marked " — làm nền" (" — làm nền, ngoại lệ theo yêu cầu của bạn" for one the owner asked for).
    cited = [e for e in ev if e.get("url") and (e["url"] in body or (e.get("title") or "@@")[:40] in body)]
    old = lambda e: e.get("relation") == "foundational" or e.get("in_window") is False or (str(e.get("date") or "9999")[:4] < since[:4])
    main = [e for e in cited if not old(e)]; base = [e for e in cited if old(e)]
    out = "## Tài liệu tham khảo\n\n" + "\n".join(f"{n}. {ref_line(e)}" + ("" if e.get("read_depth") == "full" else " (chỉ đọc tóm tắt)") for n, e in enumerate(main, 1))
    if base: out += "\n\n**Nền tảng (ngoài khoảng năm, không tính vào nguồn khảo sát):**\n\n" + "\n".join(
        f"- {ref_line(e)} — làm nền" + (", ngoại lệ theo yêu cầu của bạn" if e.get("requested_by_owner") else "") for e in base)
    return out
def unwrap(t):
    t = t.strip()
    m = re.match(r"^`{3}(?:markdown|md)?\s*\n(.*)\n`{3}$", t, re.S)
    return m.group(1).strip() if m else t
body_md = "\n\n".join(unwrap(parts.get(k, "")) for k, _ in SECTIONS)
md = body_md + "\n\n" + build_refs(body_md, ev, SINCE) + "\n"
extra = [e for e in ev if e.get("source_type", "paper") != "paper" and e.get("url")]
if extra and "ngoài paper" not in md.lower():
    tab = "### Ngoài paper\n\n| Nguồn | Loại | Ghi chú |\n|---|---|---|\n" + "\n".join(
        f"| [{(e.get('title') or '')[:70]}]({e['url']}) | {e.get('source_type')} | {str(e.get('claim') or e.get('summary') or '')[:120].replace('|', '/')} |" for e in extra[:6])
    md = md.replace("## Các ý tưởng", tab + "\n\n## Các ý tưởng", 1) if "## Các ý tưởng" in md else md + "\n\n" + tab
# two figures drawn from the pipeline's own counts (no model involved): search funnel and papers per year
yrs = {}
for v in SNIPS.values():
    y = (v.get("year") or "")[:4]
    if y.isdigit() and int(y) >= int(SINCE[:4]) - 2: yrs[y] = yrs.get(y, 0) + 1
auto = {}
if len(yrs) >= 3:
    ys = sorted(yrs); auto["auto_trend"] = json.dumps({"type": "trend", "title": "Số công trình liên quan theo năm", "subtitle": "đếm trong kho toàn văn mà pipeline thu được (năm hiện tại chưa trọn)", "years": ys, "counts": [yrs[y] for y in ys], "note": f"kho {len(SNIPS)} bài"}, ensure_ascii=False)
ncand = len(cand)
auto["auto_funnel"] = json.dumps({"type": "funnel", "title": "Quy trình tìm và sàng lọc", "subtitle": "số liệu thật của lần chạy này",
    "stages": [{"label": "Kho toàn văn + API + web", "n": len(SNIPS) + len(web_rows)}, {"label": "Ứng viên sau khử trùng", "n": ncand, "note": "bỏ trùng tên / ngoài khung năm"},
               {"label": "Giữ lại làm nguồn", "n": len(ev), "note": "loại vì lệch câu hỏi"}, {"label": "Đọc trọng tâm (toàn văn)", "n": sum(e.get("read_depth") == "full" for e in ev)}]}, ensure_ascii=False)
tag = "\n\n" + "\n\n".join("`" * 3 + f"fig {k}\n{v}\n" + "`" * 3 for k, v in auto.items()) + "\n\n"
md = re.sub(r"(?m)^(## Bức tranh nghiên cứu[^\n]*\n)", lambda m: m.group(1) + tag, md, count=1) if "## Bức tranh nghiên cứu" in md else md
figs = {}
def figrep(m):
    fid = re.sub(r"\W+", "_", m.group(1)); figs[fid] = m.group(2); return "{{FIGURE:" + fid + "}}"
md = re.sub(r"`{3}fig\s+([\w-]+)\s*\n(.*?)\n`{3}", figrep, md, flags=re.S)
nread = sum(e.get("read_depth") == "full" for e in ev)
md = re.sub(r"(?i)\b(chưa (có |thấy )?(công trình|bài|hệ thống|nghiên cứu|dòng|hướng|phương pháp|cơ chế) nào|không (có )?(công trình|bài|hệ thống|nghiên cứu|dòng|hướng|phương pháp|cơ chế) nào|chưa (có )?ai|chưa từng có ai)", f"trong {len(ev)} nguồn đã đọc, chưa thấy bài làm đúng điều này", md)
open(os.path.join(D, "REPORT.md"), "w", encoding="utf-8").write(md)
log("write")

# ---------- 7. figures, HTML, check ----------
for fid, spec in figs.items():
    p = os.path.join(D, "figures", fid + ".json"); open(p, "w").write(spec)
    subprocess.run([sys.executable, os.path.join(HERE, "fig.py"), p, os.path.join(D, "figures", fid + ".svg")], capture_output=True, text=True)
b = subprocess.run([sys.executable, os.path.join(HERE, "build_html.py"), D], capture_output=True, text=True)
c = subprocess.run([sys.executable, os.path.join(HERE, "check_report.py"), D], capture_output=True, text=True)
bad = [l.split(": ", 1)[1] for l in c.stdout.splitlines() if ("one-sided comparison" in l or "different model sizes" in l) and ": " in l][:8]
if bad and time.time() - T0 < 290:  # one targeted rewrite of the flagged comparison sentences, then rebuild
    fx = js(claude("Fix these comparison sentences from a Vietnamese research report. Each must state both sides with the same metric and dataset; if the systems differ in size/architecture/setup add \"(không cùng điều kiện)\"; if the other side's number is not in the evidence, rephrase so it is not a comparison. Keep links and table pipes exactly.\n"
                   + "\n".join(f"{k}. {b}" for k, b in enumerate(bad)) + f"\nEvidence:\n{evtab[:30000]}\nReturn ONLY JSON: [{{\"i\": 0, \"new\": \"...\"}}]", timeout=45), [])
    md = open(os.path.join(D, "REPORT.md"), encoding="utf-8").read(); nfix = 0
    for f in fx if isinstance(fx, list) else []:
        try: old = bad[int(f["i"])]
        except Exception: continue
        if old in md and f.get("new"): md = md.replace(old, f["new"], 1); nfix += 1
    if nfix:
        open(os.path.join(D, "REPORT.md"), "w", encoding="utf-8").write(md)
        b = subprocess.run([sys.executable, os.path.join(HERE, "build_html.py"), D], capture_output=True, text=True)
        c = subprocess.run([sys.executable, os.path.join(HERE, "check_report.py"), D], capture_output=True, text=True)
    log(f"compare-fix ({nfix}/{len(bad)})")
wr("check.txt", c.stdout)
log("build")
json.dump(TIMING, open(os.path.join(W, "timing.json"), "w"))
print(b.stdout.strip()); print(c.stdout.strip())
TIMING["cost_usd"] = {k: round(v, 3) for k, v in COST.items()}; json.dump(TIMING, open(os.path.join(W, "timing.json"), "w"))
print(f"FAST_DONE {round(time.time() - T0)}s sources={len(ev)} full={sum(e.get('read_depth') == 'full' for e in ev)} figures={len(figs)} cost=${sum(COST.values()):.2f}")
```

## Audit script (audit.py)
Save as research/scripts/audit.py. The heartbeat's AUDIT line runs it on a delivered report: code checks (report check, dead links, broken figures, missing key works, new papers), then focused checklist calls in parallel — (a) every comparison states both sides, (b) comparisons across different model sizes or architectures are flagged, numbers match evidence, the answer has the shape the question asks — and small in-place edits with a backup in versions/ and a CHANGELOG.md entry. Cost cap AUDIT_MAX_USD (default 0.6).

```python
# surveyor-script audit v1
# Heartbeat audit of a delivered report: deterministic checks + a checklist review, then small in-place fixes.
# Usage: python3 research/scripts/audit.py <topic-dir>     Prints AUDIT_DONE and, for owner-relevant changes, MATERIAL lines.
import concurrent.futures as cf, datetime, glob, json, os, re, shutil, subprocess, sys, time, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); D = os.path.abspath(sys.argv[1]); W = os.path.join(D, "work")
FAST, WRITER = os.environ.get("SURVEYOR_FAST_MODEL", "haiku"), os.environ.get("SURVEYOR_WRITER_MODEL", "sonnet")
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
md_path = os.path.join(D, "REPORT.md"); md = rd(md_path)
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
    open(md_path, "w", encoding="utf-8").write(md)
    subprocess.run([sys.executable, os.path.join(HERE, "build_html.py"), D], capture_output=True, text=True)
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
