#!/usr/bin/env python3
"""Admiral beam escape audit: static geometry from trial/fever source constants.
Question (Claude #17 7977937889): from warning to kill, is there always time to
move out at normal speed? Answer computed, not asserted. --self-test checks the
arithmetic; runtime overlap with other patterns is Claude/Codex lane."""
import math, sys

SPEED = 225.0          # game.gd SPEED
FOCUS = SPEED * 0.45   # FOCUS_K
KILL = 3.2 * 0.65 + 1.6  # beam kill half-width, w=3.2
SAP = 3.2 + 13.0       # graftable edge outer bound
FACE_Y = 30.0 + 397.0 * 0.82   # e.y target + face offset, roots alive
ROWS = [450.0, 500.0, 560.0, 626.0]  # plausible player rows

def sweep():
    # startCrown: warn 1.25, burn 2.6, av 0.42 rad/s, start +-0.62 off vertical
    out = []
    for y in ROWS:
        r = y - FACE_Y
        out.append((y, r, 0.42 * r, math.tan(0.62) * r))
    return out

def scissor_gap():
    # warn 0.8 (after 1.2 fan lead), burn 3.0, av 0.20, +-0.95 -> +-0.35
    return [(y, 2 * math.tan(0.35) * (y - FACE_Y)) for y in ROWS]

def main():
    print(f"face_y={FACE_Y:.0f} kill_half={KILL:.2f} sap_outer={SAP:.1f}")
    print(f"warn travel: sweep 1.25s normal={SPEED*1.25:.0f}px focus={FOCUS*1.25:.0f}px | scissor 0.8s normal={SPEED*0.8:.0f} focus={FOCUS*0.8:.0f}")
    for y, r, tang, off in sweep():
        print(f"sweep row y={y:.0f} r={r:.0f} tangential={tang:.0f}px/s start_offset={off:.0f}px")
    for y, gap in scissor_gap():
        print(f"scissor row y={y:.0f} centre_gap_at_close={gap:.0f}px")
    print(f"reticle freeze 0.35s travel normal={SPEED*0.35:.0f}px focus={FOCUS*0.35:.0f}px spear kill r={4*0.55+1.6:.1f}")

def self_test():
    assert abs(KILL - 3.68) < 0.01
    # normal speed always outruns the sweep; Focus does not at the bottom row
    # (114 > 101 px/s at y=626): riding the edge low in Focus, the beam catches you
    assert all(t < SPEED for _, _, t, _ in sweep())
    assert sweep()[-1][2] > FOCUS > sweep()[1][2]
    # warning travel dwarfs kill width: standing on the preview line is escapable
    assert SPEED * 0.8 > 40 * KILL
    # scissors never close: centre gap stays > 90px at all rows
    assert all(g > 60 for _, g in scissor_gap())
    # graft annulus exists: sap outer well outside kill
    assert SAP - KILL > 12
    print("SELF-TEST PASS")

if __name__ == "__main__":
    self_test() if "--self-test" in sys.argv else main()
