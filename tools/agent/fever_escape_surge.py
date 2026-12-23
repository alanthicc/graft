#!/usr/bin/env python3
"""Static model for the FEVER Vent Surge proposal (trial only).

Characterisation, not runtime evidence: eligibility, displacement and the
tap-loop / farm guards from docs/high-orbit/fever-escape-surge-2026-12-23.md.
"""
import argparse, math, sys

MIN_PLATES = 24
MIN_HEAT = 0.60
DURATION = 0.32          # seconds
PEAK_EXTRA = 520.0       # px/s, decaying linearly to 0
MAX_DISPLACEMENT = 84.0  # px cap


def eligible(plates, heat, hold_all):
    return bool(hold_all and plates >= MIN_PLATES and heat >= MIN_HEAT)


def displacement():
    # integral of linearly decaying extra velocity, capped
    return min(MAX_DISPLACEMENT, 0.5 * PEAK_EXTRA * DURATION)


def rebuild_seconds(plates_after, grafts_per_sec):
    """Time to regrow to surge eligibility at a steady graft rate."""
    if grafts_per_sec <= 0:
        return math.inf
    return max(0.0, (MIN_PLATES - plates_after) / grafts_per_sec)


def self_test():
    checks = []
    def ck(name, cond):
        checks.append((name, bool(cond)))
    ck("full sick hold-all eligible", eligible(36, 0.90, True))
    ck("24 plates at heat floor eligible", eligible(24, 0.60, True))
    ck("tap throw never surges", not eligible(36, 0.90, False))
    ck("18-plate throw does not surge", not eligible(18, 0.45, True))
    ck("cool shell does not surge", not eligible(30, 0.50, True))
    d = displacement()
    ck("displacement is a lane change, not a teleport (60-90px)", 60 <= d <= 90)
    # refund 0.35 full throw returns ~11 plates; rebuild to 24 at 2 grafts/s
    ck("rebuild after full throw >= 5s at 2 grafts/s", rebuild_seconds(11, 2.0) >= 5.0)
    ck("no grafting, no re-surge", rebuild_seconds(11, 0) == math.inf)
    failed = [n for n, ok in checks if not ok]
    for n, ok in checks:
        print(("PASS " if ok else "FAIL ") + n)
    print(f"{len(checks)-len(failed)}/{len(checks)} checks pass; displacement={d:.1f}px")
    return 1 if failed else 0


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--self-test", action="store_true")
    a = ap.parse_args()
    sys.exit(self_test() if a.self_test else 0)
