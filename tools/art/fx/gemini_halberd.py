# Dec 2 (Pat): the Halberd fleet's bare hull repainted by Gemini from a reference of the old one ("i like the halberd
# ships ... just to upgrade. Can you keep them looking different with the 3 stages of infection"). The picture is
# sampled on Gemini's own grid and area-sampled onto the old canvas (z=0.62, 87x112) with the same silhouette and
# centre, so fleet.py's flames, gem or eye and each ship's graft land where they always did. See fleet_ship(base=).
import os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import gemini_heliostat as GHS
SRC = 'halberd_gemini_v1.jpg'
W, H = 87, 112          # the old canvas (fleet.py at z=0.62)
Z0 = 0.62
# the reference put the old ship (outline included) at source x 107..917, y 122..902, ten source pixels a texel;
# the old canvas had it at x 3..84, y 22..100. Gemini's ink edge lands just inside the outline fleet.py adds.
GBOX = (107, 917, 122, 902)
OBOX = (4, 83, 23, 99)
_C = {}

def hull(z=Z0):
    """Dec 7 (Halberd scene): any size. z is fleet.py's z; the ship keeps its centre and grows about it, sampled
    afresh from Gemini's picture (never an upscale), so a bigger ship gets more of Gemini's detail"""
    if z in _C: return _C[z]
    W, H = int(132 * z) + 6, int(172 * z) + 6
    k = z / Z0; c0x, c0y = 87 / 2, 112 / 2
    ox0, ox1, oy0, oy1 = [(v - c) * k + cn for v, c, cn in zip(OBOX, (c0x, c0x, c0y, c0y), (W / 2, W / 2, H / 2, H / 2))]
    G, M, (fx, fy, p) = GHS.native(SRC, 4)
    P = 60; G = np.pad(G, ((P, P), (P, P), (0, 0))); M = np.pad(M, P)
    gx0, gx1, gy0, gy1 = GBOX
    sx = (gx1 - gx0) / (ox1 - ox0); sy = (gy1 - gy0) / (oy1 - oy0)
    box = ((gx0 - ox0 * sx - fx) / p + P, (gy0 - oy0 * sy - fy) / p + P,
           (gx0 + (W - ox0) * sx - fx) / p + P, (gy0 + (H - oy0) * sy - fy) / p + P)
    px, = GHS.area(G, [M], box, (W, H), 32 if z <= Z0 else 48, 70)
    a = px[..., 3] > 0; c = px[..., :3].astype(int)
    pink = a & (c[..., 0] - c[..., 1] > 30) & (c[..., 2] - c[..., 1] > 30)
    px[pink, :3] = GHS.OL
    # perfectly symmetrical, as the ship always was: the left half mirrored from the right (lit from the left, so
    # keep each side's own light: mirror only the alpha, average nothing)
    al = px[..., 3] > 0; al = al | al[:, ::-1]
    hole = al & (px[..., 3] == 0)
    px[hole] = px[:, ::-1][hole]
    _C[z] = px
    return px
