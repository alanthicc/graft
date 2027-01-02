#!/usr/bin/env python3
"""Approach-to-first-fire audit for graft.encounter v1 samples.

For each member: spawn time, when its path first reaches y>=0 (on screen,
linear interpolation between waypoints), first emitter start bound to it,
and the exposed-before-first-fire window. A member a firing player can
kill inside that window never shows its pattern -- density changes cannot
fix a window problem. Static data audit only; no fun inference.
"""
import json, sys, glob, os

def on_screen_time(spawn, wps):
    for a, b in zip(wps, wps[1:]):
        if a["y"] < 0 <= b["y"]:
            f = (0 - a["y"]) / (b["y"] - a["y"])
            return spawn + a["t"] + f * (b["t"] - a["t"])
    return spawn + wps[0]["t"] if wps[0]["y"] >= 0 else None

def audit(path):
    d = json.load(open(path))
    first_fire = {}
    for e in d["emitters"]:
        k = (e["source"]["group"], e["source"]["member"])
        first_fire[k] = min(first_fire.get(k, 1e9), e["start_s"])
    rows = []
    for g in d["groups"]:
        spawn = g["spawn"]["at_s"]
        for m in g["members"]:
            on = on_screen_time(spawn, m["path"]["waypoints"])
            ff = first_fire.get((g["id"], m["id"]))
            rows.append({
                "sample": d["id"], "group": g["id"], "member": m["id"],
                "kind": m["kind"], "hp": m.get("hp"),
                "spawn_s": spawn,
                "on_screen_s": None if on is None else round(on, 2),
                "first_fire_s": ff,
                "exposed_before_fire_s": None if (on is None or ff is None)
                    else round(ff - on, 2),
            })
    return rows

if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    paths = [a for a in sys.argv[1:] if not a.startswith("--")] or sorted(glob.glob(os.path.join(here, "samples/*.json")))
    rows = [r for p in paths for r in audit(p)]
    if "--self-test" in sys.argv:
        assert rows and all(r["first_fire_s"] is not None for r in rows)
        print(f"self-test PASS ({len(rows)} members)")
    else:
        print(json.dumps(rows, indent=1))
