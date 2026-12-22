#!/usr/bin/env python3
"""Is there always a way through a Split Shell pair at Focus speed? (Muse's split_shell_spec.json, corridor-camp)
Floods every spot the ship could be in, 0.05 s at a time, through bullets written by the real fight:
  godot --headless --path godot -- --test --shelldump=/tmp/shell.json && python3 tools/agent/shell_corridor.py /tmp/shell.json
Red darts were aimed at a parked ship, so this proves room in the pattern, not that it is easy to read. Exit 1 = no way through."""
import json, sys
import numpy as np
FOCUS = 225.0 * float(sys.argv[2]) if len(sys.argv) > 2 else 225.0 * .5
d = json.load(open(sys.argv[1])); dt = d['dt']; C = 2.0; X = np.arange(10, 351, C); Y = np.arange(330, 621, C); gx, gy = np.meshgrid(X, Y); bad = 0
R = FOCUS * dt / C; k = int(np.ceil(R)); moves = [(a, b) for a in range(-k, k + 1) for b in range(-k, k + 1) if a * a + b * b <= R * R]
for name, rows in d['runs'].items():
    ok = np.zeros(gx.shape, bool); sx = int(name.split('x')[-1]); ok[np.argmin(abs(Y - 540)), np.argmin(abs(X - sx))] = True; low = 1.0; at = 0
    for n, r in enumerate(rows):
        g = np.zeros_like(ok)
        P = np.pad(ok, k)                                   # the screen edge is a wall
        for a, b in moves: g |= P[k - b:k - b + ok.shape[0], k - a:k - a + ok.shape[1]]
        for x, y, rad, red in r:
            if y > 300: g &= (gx - x) ** 2 + (gy - y) ** 2 >= (rad * .55 + 1.6 + 1.0) ** 2
        ok = g; f = ok.mean()
        if n * dt > 2.5 and f < low: low, at = f, n * dt
        if not ok.any(): break
    print(f"{'OK  ' if ok.any() else 'STUCK'} {name}: tightest moment {low * 100:.0f}% of the lower screen reachable at {at:.1f} s, bullets peak {max(map(len, rows))}"); bad |= not ok.any()
sys.exit(int(bad))
