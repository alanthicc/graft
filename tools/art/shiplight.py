# Dec 7 Lancer top-to-bottom finish (Pat: "take one of the others that is in a better state like the Lancer or Spire
# and do a top to bottom fix including lighting and line redrawn on it"). Runs on a whole fold level (or the jet) after
# its colours are on the shared families (shipfinish.finish), before the level is cut into plates, so every seam agrees.
#   lines(a): the ink. Specks of 1-2 px inside a panel go; a panel line that stops a pixel short of another line or of
#     the outline is joined to it; a 1 px ink outline is closed round the whole silhouette (art rule 3), outside it,
#     so no steel is lost and the ship stays its size. Lit trim may stay as its own edge (rule 3, player trim).
#   light(a, pre): light from the top left (art rule 4). Each panel (steel between ink lines) is read as a raised plate
#     with a chamfered rim: its height is its distance from its own edge, capped, and the slope of that height is lit
#     from the top left. Rims facing up-left step lighter, rims facing down-right step darker, flat tops keep their
#     colour, so the Gemini detail stays but every plate is now lit from one side. Steps move along the colour's own
#     shared family (a grey stays on grey, a slate on slate), so it stays 100% on the families.
import os, sys
import numpy as np
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from onramps import FAM, oklab
from shipfinish import INK, BASE, TRIM, snap

def is_ink(a): return (a[..., 3] > 0) & (a[..., :3].astype(int).sum(-1) <= sum(INK))

def glow(a):
    """lit trim, the core's white bars and anything else bright and coloured: neither lit nor outlined"""
    c = a[..., :3].astype(int); mx, mn = c.max(-1), c.min(-1)
    return (a[..., 3] > 0) & (((mx > 120) & (mx - mn > 0.3 * mx)) | (mn > 200))

def lines(a, outline=True):
    a = a.copy(); op = a[..., 3] > 0; H, W = op.shape
    ink = is_ink(a)
    # specks: ink blobs of 1-2 px that touch no other ink and not the outside
    lab, n = nd.label(ink, np.ones((3, 3)))
    if n:
        size = nd.sum(np.ones_like(lab), lab, range(1, n + 1))
        out_n = nd.binary_dilation(~op, np.ones((3, 3)))
        touch = nd.maximum(out_n.astype(int), lab, range(1, n + 1))
        kill = np.zeros(n + 1, bool); kill[1:] = (size <= 2) & (touch == 0); km = kill[lab]
        for y, x in zip(*np.nonzero(km)):
            cs = [tuple(a[yy, xx, :3]) for yy in range(max(0, y - 1), min(H, y + 2)) for xx in range(max(0, x - 1), min(W, x + 2))
                  if op[yy, xx] and not km[yy, xx] and not ink[yy, xx]]
            if cs: a[y, x, :3] = max(set(cs), key=cs.count)
        ink = is_ink(a)
    # gaps: a line's end that stops one pixel short of more ink (or of the outside) is joined across
    nb = nd.convolve(ink.astype(int), np.ones((3, 3), int), mode='constant') - ink
    ends = ink & (nb == 1)
    add = []
    for y, x in zip(*np.nonzero(ends)):
        ny, nx = [(y + dy, x + dx) for dy in (-1, 0, 1) for dx in (-1, 0, 1) if (dy or dx) and 0 <= y + dy < H and 0 <= x + dx < W and ink[y + dy, x + dx]][0]
        dy, dx = y - ny, x - nx; gy, gx = y + dy, x + dx
        if not (0 <= gy < H and 0 <= gx < W) or not op[gy, gx] or ink[gy, gx] or glow(a[gy:gy + 1, gx:gx + 1])[0, 0]: continue
        # what lies past the gap pixel, away from the line's end: more ink or the outside
        far = [(gy + ey, gx + ex) for ey in (-1, 0, 1) for ex in (-1, 0, 1) if (ey or ex)
               and abs(gy + ey - y) + abs(gx + ex - x) >= 2 and max(abs(gy + ey - y), abs(gx + ex - x)) == 2]
        hit = any(not (0 <= py < H and 0 <= px < W) or not op[py, px] or ink[py, px] for py, px in far
                  if (py - y) * dy + (px - x) * dx >= 1)
        if hit: add.append((gy, gx))
    for y, x in add: a[y, x, :3] = INK
    # the outline: 1 px of ink round the silhouette, outside it (4-connected), where the edge is not already ink or glow
    if outline:
        op = a[..., 3] > 0; ink = is_ink(a); gl = glow(a)
        ring = nd.binary_dilation(op, np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]])) & ~op
        # only where the steel itself meets the outside (an ink edge already outlines; glow keeps its own edge)
        bare = op & ~ink & ~gl
        need = ring & nd.binary_dilation(bare, np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]]))
        a[need, :3] = INK; a[need, 3] = 255
    return a

_FAMI = {}
def fam_index(pre):
    """every shared colour the ship may use -> (its family, its step), and the families sorted dark to light"""
    if pre not in _FAMI:
        fams = {}
        for k in [k for k in BASE if not (pre == 'sh' and k == 'smoke')] + TRIM[pre]:
            cs = sorted({tuple(int(v) for v in c) for c in FAM[k]}, key=lambda c: oklab(np.array([c], float))[0, 0])
            fams[k] = cs
        idx = {}
        for k in fams:
            for i, c in enumerate(fams[k]): idx.setdefault(c, (k, i))
        _FAMI[pre] = (fams, idx)
    return _FAMI[pre]

def shade_of(steel, cap, sig):
    h = np.minimum(nd.distance_transform_edt(steel), cap)
    hs = nd.gaussian_filter(h, sig)
    gy, gx = np.gradient(hs)
    L = np.array([-1.0, -1.0, 1.1]); L /= np.linalg.norm(L)
    nz = np.ones_like(gx); nn = np.sqrt(gx ** 2 + gy ** 2 + nz ** 2)
    return (-gx * L[0] - gy * L[1] + nz * L[2]) / nn - L[2]

def smooth_steel(a, pre, steel):
    """each steel pixel takes the median step of its 3x3 steel neighbours in its own family: Gemini's mottle goes,
    facets of 2 px and more stay"""
    fams, idx = fam_index(pre); out = a.copy(); H, W = steel.shape
    fi = {}; 
    for y, x in zip(*np.nonzero(steel)):
        v = idx.get(tuple(int(c) for c in a[y, x, :3]))
        if v: fi[y, x] = v
    for (y, x), (f, i) in fi.items():
        ns = [fi[yy, xx][1] for yy in range(y - 1, y + 2) for xx in range(x - 1, x + 2) if (yy, xx) in fi and fi[yy, xx][0] == f]
        if len(ns) >= 5: out[y, x, :3] = fams[f][int(np.median(ns))]
    return out

def light(a, pre, cap=2.5, k=3.2, lim=3, big=0, kb=0.0, sm=False, rim=0.0):
    a = a.copy(); op = a[..., 3] > 0; ink = is_ink(a); gl = glow(a)
    steel = op & ~ink & ~gl
    for _ in range(int(sm)): a = smooth_steel(a, pre, steel)
    if rim:   # crisp: a 1 px lit rim where the panel's edge faces up or left, a dark one where it faces down or right
        ns = ~steel; sh = lambda dy, dx: np.roll(np.roll(ns, dy, 0), dx, 1)
        shade = (sh(1, 0).astype(float) + sh(0, 1) - sh(-1, 0) - sh(0, -1) + 0.5 * (sh(1, 1).astype(float) - sh(-1, -1))) * rim
    else: shade = shade_of(steel, cap, 0.6) * k
    if big: shade = shade + shade_of(steel, big, 1.5) * kb
    step = np.clip(np.round(shade), -lim, lim).astype(int)
    fams, idx = fam_index(pre)
    out = a.copy()
    for y, x in zip(*np.nonzero(steel & (step != 0))):
        c = tuple(int(v) for v in a[y, x, :3]); fi = idx.get(c)
        if fi is None: continue
        f, i = fi; cs = fams[f]; out[y, x, :3] = cs[int(np.clip(i + step[y, x], 0, len(cs) - 1))]
    return out

def finish_light(a, pre, outline=True, lit=True):
    """lit=False for art that already has its light drawn in (a Gemini redraw lit from the top left): lines only"""
    a = snap(a, pre)
    a = lines(a, outline)
    if lit: a = light(a, pre, rim=1.5, lim=3, sm=2, big=7, kb=3.0)   # mottle out, a crisp rim, and a gentle roll across each panel
    return snap(a, pre)
