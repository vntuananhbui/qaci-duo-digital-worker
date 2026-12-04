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
# surveyor-script rs v11 — folder manager and proactive heartbeat for research/ (settings: research/heartbeat.md).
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
EXPECTED = {"search.py": "search v6", "fetch.py": "fetch v3", "fig.py": "fig v5", "build_html.py": "build v3", "check_report.py": "check v6"}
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
    print("DOCTOR OK" if not bad else "DOCTOR MISSING_OR_OLD " + "; ".join(bad) + "\nsave each listed file from its skill's script block, exactly as written; never edit one by hand")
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
