# Dec 7 player ship touch-up (Pat: "Player ships need a lot of help, lets see what kind of headway we can make on
# touching them up"). The five ships were cut from Pat's Gemini pictures with each picture's own palette, so their steel
# held hundreds of near-identical greys and their trims sat between the shared families (rule 7). Every pixel of a
# ship's jet, plates and drones now takes the nearest colour (OKLab, hue weighted so trims keep their hue) from the
# shared families that ship may use: the gunmetal and steel greys, the dark slate and dusk, steel blue, smoke, the
# flesh of the graft (grown plates) and its own trim family (cyan Lancer and Spire, gold Pike, violet Halo, mint Mantis); the Halo's jet keeps its muted
# violet-grey on the shared mauve family.
# Ink stays ink. Snapping to a palette is idempotent, so this can run again after any cutter.
# smooth=True (the Mantis shell, whose Gemini steel was mottled): stray ink blobs inside the shell go, then the steel's
# lightness is median-smoothed over 3x3 and put back on the grey family; run on the whole fold level before it is cut
# into plates, so the seams agree. The Spire's cutter (spire/gemini/spire.py) no longer reproduces its sprites, so its
# finish is run here on the saved sprites: python3 tools/art/shipfinish.py sp
# usage: python3 tools/art/shipfinish.py [sv pk sh sm sp]   (rewrites art/pixel/<pre>_ship, _lp*, _lpm*, _dr_*)
import os, sys, glob
import numpy as np
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from onramps import FAM, oklab
ROOT = os.path.abspath(os.path.join(HERE, '..', '..')); OUT = os.path.join(ROOT, 'art', 'pixel')
INK = (14, 18, 26)
BASE = ['grey', 'slate_dusk', 'dusk', 'steel_blue', 'smoke', 'flesh']
TRIM = {'sv': ['cyan', 'cyan_glow'], 'sp': ['cyan', 'cyan_glow'], 'pk': ['amber'], 'sh': ['violet', 'lilac', 'mauve'], 'sm': ['mint']}
W = np.array([1.0, 2.0, 2.0])
PINK = {(0xff, 0x5a, 0x6e), (0xff, 0xb0, 0xb8)}
_PAL = {}

def palette(pre):
    if pre not in _PAL:
        base = [k for k in BASE if not (pre == 'sh' and k == 'smoke')]   # the Halo's violet-grey went brown on smoke
        cs = sorted({tuple(int(v) for v in c) for k in base + TRIM[pre] for c in FAM[k]} - PINK)
        P = np.array(cs, float); _PAL[pre] = (P.astype(np.uint8), oklab(P) * W)
    return _PAL[pre]

def snap(a, pre):
    a = a.copy(); op = a[..., 3] >= 128; a[~op] = 0; a[op, 3] = 255
    rgb = a[..., :3].astype(int); ink = op & (rgb.sum(-1) <= sum(INK))
    m = op & ~ink
    if m.any():
        P, PK = palette(pre); u, inv = np.unique(a[m][:, :3], axis=0, return_inverse=True)
        K = oklab(u.astype(float)) * W; best = ((K[:, None] - PK[None]) ** 2).sum(-1).argmin(1)
        v = a[m]; v[:, :3] = P[best[inv.ravel()]]; a[m] = v
    a[ink, :3] = INK
    return a

def deblot(a, maxn=6):
    """stray ink blobs inside the shell (Gemini's dark grain read as ink when shrunk), up to maxn px and not touching
    the outline, take the commonest body colour around them; ink lines and the outline stay"""
    a = a.copy(); op = a[..., 3] > 0; ink = op & (a[..., :3].astype(int).sum(-1) <= sum(INK))
    edge = op & ~nd.binary_erosion(op, np.ones((3, 3)))
    lab, n = nd.label(ink, np.ones((3, 3)))
    if not n: return a
    idx = range(1, n + 1); size = nd.sum(np.ones_like(lab), lab, idx); touch = nd.maximum(edge.astype(int), lab, idx)
    kill = np.zeros(n + 1, bool); kill[1:] = (size <= maxn) & (touch == 0); km = kill[lab]
    H, Wd = op.shape
    for _ in range(4):
        if not km.any(): break
        nxt = km.copy()
        for y, x in zip(*np.nonzero(km)):
            cs = [tuple(a[y + dy, x + dx, :3]) for dy in (-1, 0, 1) for dx in (-1, 0, 1)
                  if (dy or dx) and 0 <= y + dy < H and 0 <= x + dx < Wd and op[y + dy, x + dx] and not km[y + dy, x + dx]
                  and int(a[y + dy, x + dx, :3].astype(int).sum()) > sum(INK)]
            if cs: a[y, x, :3] = max(set(cs), key=cs.count); nxt[y, x] = False
        km = nxt
    return a

def steel_smooth(a):
    """the steel's lightness, median of its 3x3 steel neighbours, back onto the grey family: the mottle goes, the
    panel lines (ink) and lit trim stay"""
    op = a[..., 3] > 0; s = a[..., :3].astype(int).sum(-1); mx, mn = a[..., :3].max(-1).astype(int), a[..., :3].min(-1).astype(int)
    body = op & (s > sum(INK)) & ~((mx > 140) & (mx - mn > 0.35 * mx))
    G = np.array(sorted({tuple(c) for c in FAM['grey']}), float); GL = oklab(G)[:, 0]
    Lc = oklab(a[..., :3].reshape(-1, 3).astype(float))[:, 0].reshape(op.shape); Lm = Lc.copy(); H, Wd = op.shape
    for y, x in zip(*np.nonzero(body)):
        y0, y1, x0, x1 = max(0, y - 1), min(H, y + 2), max(0, x - 1), min(Wd, x + 2)
        Lm[y, x] = np.median(Lc[y0:y1, x0:x1][body[y0:y1, x0:x1]])
    out = a.copy(); out[body, :3] = G[np.abs(Lm[body][:, None] - GL[None]).argmin(1)].astype(np.uint8)
    return out

def finish(a, pre, smooth=False):
    a = snap(a, pre)
    return snap(steel_smooth(deblot(a)), pre) if smooth else a

def files(pre):
    fs = glob.glob(os.path.join(OUT, pre + '_ship.png')) + glob.glob(os.path.join(OUT, pre + '_lp[0-9]_*.png'))
    fs += glob.glob(os.path.join(OUT, pre + '_lpm[0-9]_*.png')) + glob.glob(os.path.join(OUT, pre + '_dr_*.png'))
    return sorted(fs)

def finish_ship(pre):
    n = 0
    for f in files(pre):
        a = np.array(Image.open(f).convert('RGBA'))
        if a.shape[:2] == (1, 1): continue
        b = finish(a, pre)
        if not np.array_equal(a, b): Image.fromarray(b, 'RGBA').save(f); n += 1
    return n

if __name__ == '__main__':
    for pre in sys.argv[1:] or list(TRIM):
        print(pre, finish_ship(pre), 'sprites changed')
