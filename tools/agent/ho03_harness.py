#!/usr/bin/env python3
"""HO-03 anti-camp + telegraph regression harness for High Orbit (#17).

Uses only existing test hooks (--bot/--seed/--secs/--gun/--camp, plus the
HIGH ORBIT summary lines game.gd already prints). No shared-runtime edits.

Modes:
  --self-test                 parser/threshold checks on synthetic logs
  --audit-source [ROOT]       static telegraph audit against ho03_spec.json
  --dry-run                   print the run matrix, run nothing
  (default)                   run the camp matrix with Godot, judge deltas
  --parse-log FILE            judge one captured run log instead of running

Exit codes: 0 clean, 2 camp flags for human review, 1 harness/run errors.
Bot evidence is not proof of human readability; Pat's flight decides.
"""
import argparse, itertools, json, os, re, shutil, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SPEC = json.loads((HERE / "ho03_spec.json").read_text())

KV = re.compile(r"(\w+)=(-?[\d.]+(?:/\d+)?)")
CAMP = re.compile(r"HIGH ORBIT CAMP x=(-?\d+) y=(-?\d+) secs=(\d+) deaths=(\d+) grafts=(\d+) broken=(\d+) plates=(\d+)")
STAGE = re.compile(r"HIGH ORBIT STAGE t=([\d.]+) events=(\d+)/(\d+) section=(.*?) skipped=(\{.*\})")
BOSS = re.compile(r"HIGH ORBIT BOSS (.+?) ([\d.]+) s")
ATTACKS = re.compile(r"HIGH ORBIT ATTACKS \[(.*)\]")
CLEAR = re.compile(r"HIGH ORBIT CLEAR t=([\d.]+) boss=([\d.]+) ships=(\d+)")


def parse_log(text):
    out = {"bot": {}, "camp": None, "stage": None, "bosses": {}, "attacks": [], "clear": None}
    for line in text.splitlines():
        if line.startswith("HIGH ORBIT BOT"):
            out["bot"] = {k: float(v.split("/")[0]) for k, v in KV.findall(line)}
        m = CAMP.search(line)
        if m:
            x, y, secs, deaths, grafts, broken, plates = m.groups()
            out["camp"] = {"x": int(x), "y": int(y), "secs": int(secs), "deaths": int(deaths),
                           "grafts": int(grafts), "broken": int(broken), "plates": int(plates)}
        m = STAGE.search(line)
        if m:
            out["stage"] = {"t": float(m.group(1)), "events": int(m.group(2)),
                            "events_total": int(m.group(3)), "section": m.group(4).strip(),
                            "skipped": m.group(5)}
        m = BOSS.search(line)
        if m:
            out["bosses"][m.group(1).strip()] = float(m.group(2))
        m = ATTACKS.search(line)
        if m and m.group(1).strip():
            out["attacks"] = re.findall(r'\["([^"]+)", (true|false), (\d+)\]', m.group(1))
        m = CLEAR.search(line)
        if m:
            out["clear"] = {"t": float(m.group(1)), "boss": float(m.group(2)), "ships": int(m.group(3))}
    return out


def judge_windows(rows):
    """rows: dicts with seed/gun/x/window/camp/stage. Deltas vs previous window
    for the same seed/gun/position. Returns (verdicts, flags)."""
    th = SPEC["thresholds"]
    order = {w["name"]: i for i, w in enumerate(SPEC["windows"])}
    verdicts, flags, prev = [], [], {}
    for r in sorted(rows, key=lambda r: (r["seed"], r["gun"], r["x"], order[r["window"]])):
        key = (r["seed"], r["gun"], r["x"])
        if not r.get("camp"):
            verdicts.append({**r, "verdict": "NO_RESULT"})
            flags.append(f"NO_RESULT {r['window']} seed={r['seed']} gun={r['gun']} x={r['x']}")
            continue
        p = prev.get(key, {"deaths": 0, "broken": 0})
        d_deaths = r["camp"]["deaths"] - p["deaths"]
        d_broken = r["camp"]["broken"] - p["broken"]
        prev[key] = r["camp"]
        trivial = (d_deaths <= th["camp_flag_deaths_delta_max"]
                   and d_broken <= th["camp_flag_broken_delta_max"]
                   and r["camp"]["plates"] >= th["camp_flag_min_plates"])
        verdict = "FLAG_CAMP_SAFE" if trivial else "PRESSURED"
        verdicts.append({**r, "d_deaths": d_deaths, "d_broken": d_broken, "verdict": verdict})
        if trivial:
            flags.append(f"FLAG {r['window']} seed={r['seed']} gun={r['gun']} x={r['x']} "
                         f"d_deaths={d_deaths} d_broken={d_broken} plates={r['camp']['plates']} "
                         f"section={r.get('stage', {}).get('section', '?') if r.get('stage') else '?'}")
    return verdicts, flags


def judge_transitions(parsed):
    """Death/reset/phase-transition checks from one full bot log."""
    problems = []
    names = [a[0] for a in parsed["attacks"]]
    expected = SPEC["expected_attacks_in_order"]
    idx = [expected.index(n) for n in names if n in expected]
    if idx != sorted(idx):
        problems.append(f"attack order regressed: {names}")
    for boss, (lo, hi) in SPEC["thresholds"]["boss_duration_ranges_s"].items():
        if boss in parsed["bosses"] and not lo <= parsed["bosses"][boss] <= hi:
            problems.append(f"{boss} duration {parsed['bosses'][boss]}s outside {lo}-{hi}s")
    if parsed["stage"] and parsed["stage"]["skipped"] not in ("{ }", "{}"):
        problems.append(f"timeline events skipped: {parsed['stage']['skipped']}")
    return problems


def audit_source(root):
    problems = []
    for item in SPEC["telegraph_audit"]:
        path = Path(root) / item["file"]
        if not path.exists():
            problems.append(f"missing {item['file']} ({item['label']})")
            continue
        if not re.search(item["pattern"], path.read_text(errors="replace")):
            problems.append(f"telegraph changed or gone: {item['label']} in {item['file']}")
        if item["warn_s"] < SPEC["thresholds"]["min_laser_warn_s"]:
            problems.append(f"warn below floor: {item['label']} {item['warn_s']}s")
    return problems


def matrix(args):
    seeds = args.seeds or SPEC["seeds"]
    guns = args.guns or [g["index"] for g in SPEC["guns"]]
    windows = [w for w in SPEC["windows"] if not args.windows or w["name"] in args.windows]
    return [(s, g, p, w) for s, g, p, w in itertools.product(seeds, guns, SPEC["positions"], windows)]


def find_godot(explicit):
    for c in [explicit, os.environ.get("GODOT"), "/root/godot/Godot_v4.8-stable_linux.x86_64", "godot", "godot4"]:
        if c and (Path(c).exists() or shutil.which(c)):
            return c
    return None


def run_matrix(args):
    godot = find_godot(args.godot)
    if not godot:
        print("FAIL no Godot found: set GODOT=/path/to/godot (4.8)")
        return 1
    root = Path(args.root)
    rows = []
    for seed, gun, pos, win in matrix(args):
        cmd = [godot, "--headless", "--path", str(root / "godot"), "--", "--bot",
               f"--seed={seed}", f"--secs={win['secs']}", f"--gun={gun}",
               f"--camp={pos['x']}:{pos['y']}"]
        try:
            text = subprocess.run(cmd, capture_output=True, text=True, timeout=600).stdout
        except subprocess.TimeoutExpired:
            text = ""
        parsed = parse_log(text)
        rows.append({"seed": seed, "gun": gun, "x": pos["x"], "window": win["name"],
                     "camp": parsed["camp"], "stage": parsed["stage"]})
        print(f"ran {win['name']} seed={seed} gun={gun} x={pos['x']}", flush=True)
    verdicts, flags = judge_windows(rows)
    for v in verdicts:
        print(f"{v['verdict']} {v['window']} seed={v['seed']} gun={v['gun']} x={v['x']}")
    print(f"HO03 {'FLAGS ' + str(len(flags)) if flags else 'OK'} ({len(verdicts)} probes)")
    return 2 if flags else 0


def self_test():
    log = """HIGH ORBIT BOT seed=6 secs=300 score=1 deaths=2 grafts=9 red_grazes=1 releases=0 thrown=0 kills=9 broken=3 peak_bullets=99 medals=0/0 best=0 sim_step_us=1.0 peak_parts=1 cap_drops=0/0
HIGH ORBIT STAGE t=92.8 events=52/52 section=RUN-IN skipped={ }
HIGH ORBIT CAMP x=180 y=540 secs=92 deaths=1 grafts=9 broken=3 plates=12
HIGH ORBIT BOSS OSSUARY 44.0 s
HIGH ORBIT ATTACKS [["BONE CURTAIN", true, 20000], ["MARROW SHELLS", false, 0]]
HIGH ORBIT CLEAR t=266.0 boss=80.0 ships=2"""
    p = parse_log(log)
    assert p["camp"]["plates"] == 12 and p["bosses"]["OSSUARY"] == 44.0, p
    assert judge_transitions(p) == [], judge_transitions(p)
    rows = [
        {"seed": 6, "gun": 0, "x": 180, "window": "zipper", "camp": {"deaths": 0, "broken": 0, "plates": 9}, "stage": {"section": "HOOK"}},
        {"seed": 6, "gun": 0, "x": 180, "window": "laser-school", "camp": {"deaths": 1, "broken": 4, "plates": 3}, "stage": {"section": "LASER SCHOOL"}},
        {"seed": 6, "gun": 0, "x": 40, "window": "zipper", "camp": None, "stage": None},
    ]
    verdicts, flags = judge_windows(rows)
    assert sorted(v["verdict"] for v in verdicts) == ["FLAG_CAMP_SAFE", "NO_RESULT", "PRESSURED"], verdicts
    assert len(flags) == 2
    print("HO03 SELF-TEST OK")
    return 0


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--self-test", action="store_true")
    ap.add_argument("--audit-source", nargs="?", const=".", metavar="ROOT")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--parse-log", metavar="FILE")
    ap.add_argument("--root", default=".")
    ap.add_argument("--godot")
    ap.add_argument("--seeds", type=int, nargs="+")
    ap.add_argument("--guns", type=int, nargs="+")
    ap.add_argument("--windows", nargs="+")
    args = ap.parse_args()
    if args.self_test:
        return self_test()
    if args.audit_source is not None:
        problems = audit_source(args.audit_source)
        for p in problems:
            print("FAIL", p)
        print("HO03 TELEGRAPH AUDIT", "FAIL" if problems else "OK")
        return 1 if problems else 0
    if args.parse_log:
        parsed = parse_log(Path(args.parse_log).read_text(errors="replace"))
        problems = judge_transitions(parsed)
        for p in problems:
            print("FAIL", p)
        print(json.dumps(parsed, indent=1))
        return 1 if problems else 0
    if args.dry_run:
        for seed, gun, pos, win in matrix(args):
            print(f"{win['name']} secs={win['secs']} seed={seed} gun={gun} camp={pos['x']}:{pos['y']}")
        print(f"{len(matrix(args))} probes; tiers unpinned (see spec known_gaps)")
        return 0
    return run_matrix(args)


if __name__ == "__main__":
    sys.exit(main())
