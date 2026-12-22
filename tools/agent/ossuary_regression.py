#!/usr/bin/env python3
"""Ossuary phase/retarget regression (#17 7933469919, Muse).

Static half Muse can run without Godot: parse the OLD/NEW point tables out of
startOssuaryMid.gd, assert they match ossuary_spec.json, and print the
old->new retarget deltas + expected shot traces at left/centre/right.
Runtime half (actual spawn traces, camp matrix, captures) is Claude/Codex:
--camp-matrix prints the matched old/new HO-03 subset commands.

Modes:
  --audit-source [ROOT]   assert NEW points/HP/beats in source match spec
  --traces                expected origins/angles per beat, old vs new
  --camp-matrix           print matched old/new camp commands (run nothing)
  --self-test             parser checks on synthetic source

Exit 0 clean, 1 mismatch/error. Bot/static evidence only; Pat flies fairness.
"""
import argparse, json, math, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SPEC = json.loads((HERE / "ossuary_spec.json").read_text())
SRC = "godot/scripts/family/startOssuaryMid.gd"


def table(src, name):
    """Extract a const OLD/NEW dictionary literal as nested python via JSON-ish fixups."""
    m = re.search(r"const %s := \{(.*?)\n\}\n" % name, src, re.S)
    if not m:
        raise ValueError(f"const {name} not found")
    body = m.group(1)
    body = re.sub(r'"k":', '"k":', body)
    # GDScript dicts here are already JSON-shaped except trailing commas
    body = "{" + body + "}"
    for _ in range(4):
        body = re.sub(r",(\s*[}\]])", r"\1", body)
    return json.loads(body)


def audit(root):
    path = Path(root) / SRC
    if not path.exists():
        return [f"missing {SRC}"]
    src = path.read_text(errors="replace")
    problems = []
    try:
        new = table(src, "NEW")
        table(src, "OLD")
    except Exception as e:  # noqa: BLE001 - report, don't crash the audit
        return [f"table parse failed: {e}"]
    for sec, want in SPEC["expected_new_points"].items():
        got = new.get(sec)
        if json.dumps(got, sort_keys=True) != json.dumps(want, sort_keys=True):
            problems.append(f"NEW.{sec} drifted: {got} != spec {want}")
    for pat, label in [
        (r'const HP := \{"cl": 95\.0, "arm": 200\.0, "face": 600\.0\}', "HP table"),
        (r"const HPK := 0\.5", "HPK"),
        (r"const P1 := 5\.0", "P1 period"), (r"const P2 := 4\.8", "P2 period"),
        (r"const P3 := 5\.4", "P3 period"),
        (r"p1_cq >= 2\.0 and p1_cq < 2\.9", "lower-gun tracking telegraph"),
        (r"ln > 4", "P2 escalation counts all lost parts"),
        (r"note_ossuary_down\(g, fight_t\)", "bounty clock hook"),
    ]:
        if not re.search(pat, src):
            problems.append(f"missing/changed: {label}")
    return problems


def world(p):
    return (59 + p[0], -15.5 + p[1])


def traces(root):
    src = (Path(root) / SRC).read_text(errors="replace")
    old, new = table(src, "OLD"), table(src, "NEW")
    print("boss anchor (180,150); player probes y=560 x=60/180/300")
    for sec in ("CL", "ARM"):
        for k in old[sec]:
            o, n = old[sec][k], new[sec][k]
            print(f"{k} hit d=({n[0]-o[0]:+.1f},{n[1]-o[1]:+.1f}) "
                  f"muzzle world old={tuple(round(v,1) for v in world(o[2:]))} "
                  f"new={tuple(round(v,1) for v in world(n[2:]))}")
    for label, m in [("BL dart muzzle", "CL"), ("mouth", None)]:
        for tag, t in (("old", old), ("new", new)):
            p = world(t["CL"]["BL"][2:]) if m else world(t["MOUTH"])
            angs = [round(math.degrees(math.atan2(560 - p[1], x - p[0]) - math.pi / 2), 1)
                    for x in (60, 180, 300)]
            print(f"{label} {tag} origin={tuple(round(v,1) for v in p)} "
                  f"aim deg-from-down L/C/R={angs}")
    bands = [round(math.degrees(0.62 - b / 4 + 0.1), 1) for b in range(5)]
    print(f"TL curtain band centre angles deg-from-down (lost=0): {bands}; TR mirrored")
    print(f"CORE offset old={old['CORE']} new={new['CORE']} "
          f"(P3 hit circle r26 world new={(180 + new['CORE'][0], 150 + new['CORE'][1])})")
    for c in SPEC["trace_cases"]:
        print(f"case {c['id']}: {c['expect']}")
    return 0


def camp_matrix():
    cm = SPEC["camp_matrix"]
    n = 0
    for variant in cm["variants"]:
        for seed in cm["seeds"]:
            for gun in cm["guns"]:
                for pos in cm["positions"]:
                    extra = " --oldoss" if variant == "oldoss" else ""
                    print(f"godot --headless --path godot -- --bot --seed={seed} "
                          f"--secs={cm['window_secs']} --gun={gun} "
                          f"--camp={pos['x']}:{pos['y']}{extra}  # {variant} {pos['name']}")
                    n += 1
    print(f"{n} matched probes; judge per ho03_spec thresholds, ossuary window delta")
    return 0


def self_test():
    src = 'const OLD := {\n\t"CL": {"TL": [1, 2, 3, 4],},\n}\nconst NEW := {\n\t"CL": {"TL": [5, 6, 7, 8]},\n}\n'
    assert table(src, "OLD")["CL"]["TL"] == [1, 2, 3, 4]
    assert table(src, "NEW")["CL"]["TL"] == [5, 6, 7, 8]
    assert world([121, 165.5]) == (180, 150)
    print("OSSUARY SELF-TEST OK")
    return 0


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--audit-source", nargs="?", const=".", metavar="ROOT")
    ap.add_argument("--traces", nargs="?", const=".", metavar="ROOT")
    ap.add_argument("--camp-matrix", action="store_true")
    ap.add_argument("--self-test", action="store_true")
    args = ap.parse_args()
    if args.self_test:
        return self_test()
    if args.camp_matrix:
        return camp_matrix()
    if args.traces is not None:
        return traces(args.traces)
    problems = audit(args.audit_source or ".")
    for p in problems:
        print("FAIL", p)
    print("OSSUARY AUDIT", "FAIL" if problems else "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
