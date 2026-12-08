# GRAFT, Dec 8 (Pat: "is there a way to make the large turrets at the very least move a little?"): each big twin turret
# on the chase Dreadnought splits into a seat (the hull under it, barrels painted out) and a head (dome + barrels)
# turned at art size with rotsprite (art rule 1) in 5 degree steps out to 40 degrees either way. The game swings
# the head toward you and kicks it back when it fires (10b2-chase.js).
import os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import dn_parts as DP, import_gen as IG

STEP, SWING = 5, 40
# Dec 8 4:11 PM Pat on v172: the turrets swung so far out they fired off screen. Each head now turns inward, across the
# deck toward the player (out to INWARD degrees off its rest line) and only OUTWARD the other way. A left head rests
# pointing left, so inward is negative (toward down); a right head mirrors it.
INWARD, OUTWARD = 135, 20
LO = {'l': -INWARD, 'r': -OUTWARD}
def side(k): return 'r' if '_r' in k else 'l'
def degs(k): lo = LO[side(k)]; return list(range(lo, lo + INWARD + OUTWARD + 1, STEP))
FRAMES = degs('x_l')
R = 26                                                  # dome radius, art px
PIV = (60, 27)                                          # dome centre in a left-hand box (right-hand boxes mirror)

def pivot(k):
    x0, y0, x1, y1 = DP.PARTS[k][1]
    px = PIV[0] if '_r' not in k else (x1 - x0) - PIV[0]
    return x0 + px, y0 + PIV[1]

def head_canvas(c, k):
    """the head on a square canvas centred on the dome, taken from the whole hull so the dome isn't clipped"""
    x0, y0, x1, y1 = DP.PARTS[k][1]; cx, cy = pivot(k)
    s = 2 * 62 + 1; half = s // 2
    m = np.zeros(c.shape[:2], bool)
    sh = DP._shape('turret', k, x1 - x0, y1 - y0)
    m[y0:y1, x0:x1] = sh
    yy, xx = np.ogrid[:c.shape[0], :c.shape[1]]
    m |= (xx - cx) ** 2 + (yy - cy) ** 2 <= R * R
    out = np.zeros((s, s, 4), np.uint8)
    ys, xs = slice(cy - half, cy + half + 1), slice(cx - half, cx + half + 1)
    src = c[ys, xs].copy(); src[~m[ys, xs]] = 0
    out[:] = src
    return out

def seat(c, k):
    """the part's box with the barrels painted out: each barrel pixel outside the dome takes the nearest pixel in its
    column that isn't turret (hull plate, or sky where the barrels hung past the hull)"""
    x0, y0, x1, y1 = DP.PARTS[k][1]; cx, cy = pivot(k)
    box = c[y0:y1, x0:x1].copy(); h, w = box.shape[:2]
    m = DP.mask(k)
    yy, xx = np.ogrid[:h, :w]
    dome = (xx + x0 - cx) ** 2 + (yy + y0 - cy) ** 2 <= (R + 1) ** 2
    paint = m & ~dome
    for x in range(w):
        col = paint[:, x]
        if not col.any(): continue
        ok = np.where(~m[:, x])[0]
        if not len(ok): box[col, x] = 0; continue
        for y in np.where(col)[0]:
            box[y, x] = box[ok[np.abs(ok - y).argmin()], x]
    return box

def frames(c, k):
    hc = head_canvas(c, k)
    return {deg: (IG._reoutline(IG._cv(hc)).px if deg == 0 else IG.rotsprite(hc, deg)) for deg in degs(k)}
