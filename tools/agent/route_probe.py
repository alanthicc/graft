#!/usr/bin/env python3
"""Route probe for High Orbit's named attacks (HO-06/07 fairness evidence, #17 Dec 19).

Reads a --routedump file (game.gd: every lethal circle and beam each 1/120 s step of a named attack, with the
kill radius the collision code uses) and asks, on a 1 px grid of heart positions over the whole field the ship
can reach (x -80..440, y 90..626), whether any time-connected path survives at the ship's real speeds:

  conservative  60 Hz steps; a cell counts as safe only if it is clear at BOTH 120 Hz substeps, and the ship
                moves at most v/60 per step on the grid (which under-reads speed a little). Passing this means
                a real route exists.
  permissive    60 Hz steps; safe at the sampled substep only, the ship moves up to v/60 + 0.75 px. Failing this
                means no route exists.

Speeds: normal 225 px/s; Focus 225 x 0.55 (the slowest gun's Focus). Starts: (all) every safe cell when the
attack starts; (near) cells within 40 px of where the bot actually was. Aimed shots aim at the bot's own path,
which is a limit of any replay-based check. Grazes and red plate cracks are not deaths and are ignored.

Report per attack segment: min over time of the reachable set's widest spot (2 x its largest distance to danger,
px), the time it happens, min reachable area, and whether the set ever empties.

  python3 tools/agent/route_probe.py DUMP [DUMP ...]
"""
import sys
import numpy as np
from scipy import ndimage

X0, X1, Y0, Y1 = -80, 440, 90, 626
WID, HEI = X1 - X0 + 1, Y1 - Y0 + 1
GX, GY = np.meshgrid(np.arange(X0, X1 + 1, dtype=np.float32), np.arange(Y0, Y1 + 1, dtype=np.float32))
SPEED, FOCUS = 225.0, 0.55


def disk(r):
    n = int(np.floor(r))
    yy, xx = np.mgrid[-n:n + 1, -n:n + 1]
    return (xx * xx + yy * yy) <= r * r + 1e-6


def parse(path):
    segs = []
    cur = None
    for line in open(path):
        parts = line.rstrip("\n").split(" ;")
        hdr = parts[0][2:]
        tt, rest = hdr.split(" ", 1)
        name, xy, fo = rest.split("|")
        px, py = map(float, xy.split())
        t = float(tt)
        circ, beams = [], []
        for p in parts[1:]:
            k = p[0]
            v = list(map(float, p[2:].split()))
            if k == "l": beams.append(v)
            else: circ.append(v)
        if cur is None or cur["name"] != name or t - cur["t"][-1] > 0.05:
            cur = {"name": name, "t": [], "pos": [], "c": [], "l": []}
            segs.append(cur)
        cur["t"].append(t); cur["pos"].append((px, py))
        cur["c"].append(np.array(circ, dtype=np.float32).reshape(-1, 3)); cur["l"].append(beams)
    return segs


def _stamp(d, circ):
    if not len(circ): return
    for r in np.unique(np.ceil(circ[:, 2])):
        sel = circ[np.ceil(circ[:, 2]) == r]
        n = int(r) + 1
        oy, ox = np.mgrid[-n:n + 1, -n:n + 1]
        ox = ox.ravel(); oy = oy.ravel()
        cx = np.floor(sel[:, 0])[:, None] + ox[None, :]
        cy = np.floor(sel[:, 1])[:, None] + oy[None, :]
        hit = (cx - sel[:, 0:1]) ** 2 + (cy - sel[:, 1:2]) ** 2 < sel[:, 2:3] ** 2
        ix = (cx - X0).astype(np.int32); iy = (cy - Y0).astype(np.int32)
        ok = hit & (ix >= 0) & (ix < WID) & (iy >= 0) & (iy < HEI)
        d[iy[ok], ix[ok]] = True


def danger(circ, beams):
    d = np.zeros((HEI, WID), dtype=bool)
    _stamp(d, circ)
    for x0, y0, x1, y1, w in beams:
        # a beam is the set of points within w of its segment: stamp circles every 0.4 px along it (the gaps
        # between stamps shave at most 0.02 px off its edge)
        L = max(1.0, float(np.hypot(x1 - x0, y1 - y0)))
        u = np.linspace(0.0, 1.0, int(L / 0.4) + 2, dtype=np.float32)
        pts = np.stack([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, np.full_like(u, w)], axis=1)
        pts = pts[(pts[:, 0] > X0 - 20) & (pts[:, 0] < X1 + 20) & (pts[:, 1] > Y0 - 20) & (pts[:, 1] < Y1 + 20)]
        _stamp(d, pts)
    return d


MARGINS = [0, 4, 8, 12, 16, 24, 32]
SPEEDS = (("normal", SPEED), ("focus", SPEED * FOCUS))


def probe(seg, start):
    """Route margin: for each margin m, does a time-connected path exist that keeps the heart more than m px
    beyond every kill radius at every 120 Hz substep (conservative: clear at both substeps of each 60 Hz move,
    moving at most v/60 on the 1 px grid). Returns the largest surviving m per speed, and when the next margin
    up dies."""
    n = len(seg["t"])
    px, py = seg["pos"][0]
    near = (GX - px) ** 2 + (GY - py) ** 2 <= 40 * 40
    D_prev = ndimage.distance_transform_edt(~danger(seg["c"][0], seg["l"][0]))
    sets = {}
    for lab, spd in SPEEDS:
        k = disk(spd / 60.0)
        for m in MARGINS:
            R = D_prev > m
            if start == "near": R &= near
            sets[(lab, m)] = {"R": R, "k": k, "dead": None if R.any() else seg["t"][0]}
    i = 1
    while i + 1 < n:
        Da = ndimage.distance_transform_edt(~danger(seg["c"][i], seg["l"][i]))
        Db = ndimage.distance_transform_edt(~danger(seg["c"][i + 1], seg["l"][i + 1]))
        D = np.minimum(Da, Db)
        for (lab, m), s_ in sets.items():
            if s_["dead"] is not None: continue
            s_["R"] = ndimage.binary_dilation(s_["R"], structure=s_["k"]) & (D > m)
            if not s_["R"].any(): s_["dead"] = seg["t"][i + 1]
        i += 2
    out = {}
    for lab, _ in SPEEDS:
        best, nxt = -1, None
        for m in MARGINS:
            if sets[(lab, m)]["dead"] is None: best = m
            elif nxt is None: nxt = (m, sets[(lab, m)]["dead"])
        out[lab] = (best, nxt)
    return out


def main():
    import os
    for path in sys.argv[1:]:
        print("==", os.path.basename(path))
        for seg in parse(path):
            dur = seg["t"][-1] - seg["t"][0]
            if dur < 1.0: continue
            peak = max(len(c) for c in seg["c"])
            line = "%-22s t %6.1f-%6.1f (%4.1f s, peak hazards %3d)" % (seg["name"], seg["t"][0], seg["t"][-1], dur, peak)
            for start in ("near",):
                r = probe(seg, start)
                for lab, _ in SPEEDS:
                    best, nxt = r[lab]
                    line += " | %s margin %s" % (lab, ("NO ROUTE" if best < 0 else ">%d px" % best))
                    if nxt: line += " (>%d dies @%.1f)" % nxt
            print(line)
            sys.stdout.flush()


if __name__ == "__main__":
    main()
