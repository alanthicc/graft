#!/usr/bin/env python3
"""FEVER braid / beam / extends analysis (Muse, 2026-12-22).

Static geometry from trial/fever abba5b1a source, read via connector:
- stage.gd braid(n): D=2.9, A=92, wait=i*0.22 (+0.11 right), pink seed
  speed 96 straight down on 2nd centre crossing, flier hp 2, value 150.
- game.gd FV: graft/shave/cure 0.025, wipe 20, top 6 pow 2, big 0.25,
  hit 0, echo_at 0.2; throw R=(50+4N)*(1+0.25*heat); LASER_EVERY 0.48;
  EXTRA_AT=[1e6,3e6,6e6]; W=360,H=640,START=(180,560),GRAZE_R=18.
No Godot binary here: this is geometry/arithmetic, not a runtime clear.
"""
import json, math, sys

W, H, GRAZE_R = 360.0, 640.0, 18.0
D, A = 2.9, 92.0

def braid_pos(sg, q):
    u = q / D
    if u < 0.62:
        v = u / 0.62
        return (W/2 + sg*A*math.sin(v*math.tau*1.5), -40 + 280*v)
    v2 = (u - 0.62) / 0.38
    return (W/2 + sg*(A*math.sin(math.tau*1.5) + 260*v2*v2), 240 - 300*v2)

def seed_events(n=4, heat=0.0):
    """2nd centre crossing: sin(v*3pi)=0 at v=2/3 -> q=0.62*D*2/3, y=146.7.
    heat_extra adds round(n*0.5*heat) fliers per side."""
    n += round(n * 0.5 * heat)
    q = 0.62 * D * 2/3
    out = []
    for sg in (-1.0, 1.0):
        for i in range(n):
            wait = i*0.22 + (0.11 if sg > 0 else 0.0)
            x, y = braid_pos(sg, q)
            out.append({"side": "L" if sg < 0 else "R", "i": i,
                        "t_fire": round(wait + q, 3), "x": round(x, 1),
                        "y": round(y, 1),
                        "t_at_560": round(wait + q + (560-y)/96.0, 3)})
    return sorted(out, key=lambda e: e["t_fire"])

def fliers_at(t, n=4, heat=0.0):
    n += round(n * 0.5 * heat)
    out = []
    for sg in (-1.0, 1.0):
        for i in range(n):
            wait = i*0.22 + (0.11 if sg > 0 else 0.0)
            q = t - wait
            if 0 <= q <= D:
                out.append(braid_pos(sg, q))
    return out

def throw_R(plates, heat):
    return (50 + 4*plates) * (1 + 0.25*heat)

def report():
    seeds = seed_events()
    # Seeds fire at x=180,y=147 speed 96: they reach the home row (560)
    # at 5.5-6.3s, after every flier has left (last exit wait+2.9=3.57s).
    # The only ride that meets the formation is up-field, y~240.
    py = 240
    t_early = seeds[0]["t_fire"] + (py - 146.7) / 96.0
    t_late = seeds[-1]["t_fire"] + (py - 146.7) / 96.0
    rows = {}
    for label, t, plates, heat in [
            ("early", t_early, 12, 0.30), ("delayed", t_late, 20, 0.50),
            ("delayed_full", t_late, 36, 0.90)]:
        for px in (90, 180, 270):
            inside = sum(1 for (x, y) in fliers_at(t)
                         if math.hypot(x-px, y-py) <= throw_R(plates, heat))
            rows[f"{label}@x{px}"] = {"t": round(t, 2), "R": round(throw_R(plates, heat)),
                                      "fliers_in_R": inside,
                                      "fliers_alive": len(fliers_at(t))}
    beam = {"pct_per_s": round(0.025/0.48*100, 2),
            "s_0_to_full": round(1.0/(0.025/0.48), 1),
            "s_half_to_full": round(0.5/(0.025/0.48), 1),
            "full_throw_cure_pct": 36*2.5}
    extends = {k: sum(1 for e in (1e6, 3e6, 6e6) if s >= e)
               for k, s in [("tiny", 2.08e6), ("ordinary", 3.80e6), ("greedy", 5.86e6)]}
    return {"seeds": seeds, "throws": rows, "beam": beam, "extends": extends,
            "seed_span_s": round(t_late - t_early, 2)}

if __name__ == "__main__":
    r = report()
    if "--self-test" in sys.argv:
        assert len(r["seeds"]) == 8
        assert abs(r["seeds"][0]["y"] - 146.7) < 0.1
        assert r["beam"]["s_0_to_full"] == 19.2
        assert r["extends"] == {"tiny": 1, "ordinary": 2, "greedy": 2}
        assert throw_R(36, 1.0) == 242.5
        print("self-test PASS")
    print(json.dumps(r, indent=1))
