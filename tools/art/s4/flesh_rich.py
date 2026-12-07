# Stage 4 flesh, richer and darker (Dec 7, Pat: "the deeper richer reds could go a long way toward making the flesh
# darker in the recesses. And id like to remove the green that sits within the gold veins").
# Usage: python3 tools/art/s4/flesh_rich.py            (all)   or   ... s4flesh s4vtopL ...
# Re-cuts every Stage 4 flesh texture from Pat's Gemini pictures (flesh_cut, vessel_cut, valve_floor_cut into a scratch
# folder), then maps each pixel itself, in place of onramps' JOBS and the colour review's reshade, so it reproduces:
#   - veins (yellow to olive hues) go onto the amber family by lightness, no olive left: the veins read gold, not green.
#     amber's #ffc865 is never used (it sits by pickup gold, rule 6), nor its orange #f29a2a: the lit veins run
#     dark amber, the shared vein gold #e8a83c, then cream #fff0c8 at the brightest cores.
#   - grey pixels (the walls' ribs and flecks) stay on the shared grey, as before.
#   - the rest is flesh, on every step of the flesh family plus two new deeper wine steps under #1e070c. Lightness is
#     pushed down where a pixel sits lower than its surroundings (the recesses), so the folds sink into wine black
#     while the lumps keep their reds. Kept below the bullet reds (rule 6): backgrounds stop at #981f31, walls at #b3243a.
import os, sys, shutil, subprocess, tempfile
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from onramps import FAM, oklab, tidy

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..'))
PIX = os.path.join(ROOT, 'art', 'pixel')
hx = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))

FLESH = [tuple(c) for c in FAM['flesh']]                     # 15 steps, darkest first, with the two new deep wines
AMBER = [c for c in map(tuple, FAM['amber']) if c not in (hx('#ffc865'), hx('#f29a2a'))]   # gold, not orange, at the top
GREY = [tuple(c) for c in FAM['grey']]
# key -> (cutter, its source picture, top flesh step allowed, walls get grey, panels: only the first of n is tissue)
JOBS = {
    's4flesh': ('flesh_cut.py', 's4_flesh_gemini.jpg', '#981f31', False, 3),
    **{k: ('vessel_cut.py', 's4_vessel_concept.png', '#b3243a', True, 1) for k in ['s4vtopL', 's4vtopR', 's4vfaceL', 's4vfaceR', 's4vflap']},
    's4vfloor': ('vessel_cut.py', 's4_vessel_concept.png', '#981f31', False, 1),
    's4vfloor2': ('valve_floor_cut.py', 's4_valvefloor_gemini.png', '#981f31', False, 1),
}
DEPTH = 1.1        # how far a pixel below its surroundings is pushed down again (1 = twice as deep as it was)
SINK = 0.035       # and every flesh pixel a touch darker, so the darkest steps get used
VEIN_UP = 0.03     # the veins a touch brighter, so their cores reach cream

def blur(x, r):
    return gaussian_filter(x.astype(np.float32), r, mode='wrap')

def nearest_L(L, pal):
    pl = oklab(np.array(pal, float))[:, 0]
    return np.abs(L[..., None] - pl).argmin(-1)

def remap(a, top, grey):
    op = a[..., 3] >= 128
    lab = oklab(a[..., :3].astype(float).reshape(-1, 3)).reshape(a.shape[:2] + (3,))
    L, A, B = lab[..., 0], lab[..., 1], lab[..., 2]
    C = np.hypot(A, B); h = np.degrees(np.arctan2(B, A))
    vein = op & (h > 33) & (h < 135) & (C > 0.025)   # the dimmed veins sit at 33-50 (amber-brown), the lit ones 50-110
    gry = op & ~vein & grey & (C / (L + 0.02) < 0.12)
    fl = op & ~vein & ~gry
    Lf = np.where(op, L, L[op].mean() if op.any() else 0)
    rec = Lf - (blur(Lf, 3) + blur(Lf, 8)) / 2              # below its surroundings < 0
    Lt = L + DEPTH * np.minimum(rec, 0) - SINK
    fpal = FLESH[:FLESH.index(hx(top)) + 1]
    pal = fpal + AMBER + GREY
    q = np.zeros(L.shape, int)
    q[fl] = nearest_L(Lt, fpal)[fl]
    q[vein] = len(fpal) + nearest_L(L + VEIN_UP, AMBER)[vein]
    q[gry] = len(fpal) + len(AMBER) + nearest_L(L, GREY)[gry]
    keep = np.array([False] * len(fpal) + [i >= len(AMBER) - 3 for i in range(len(AMBER))] + [False] * len(GREY))
    q = tidy(q, op, keep)
    out = np.zeros_like(a); out[..., :3] = np.array(pal, np.uint8)[q]; out[..., 3] = np.where(op, 255, 0)
    return out

def save(a, path):
    """as an exact palette PNG when it fits in 256 colours (smaller file, same pixels), else RGBA"""
    a = a.copy(); a[a[..., 3] == 0] = 0
    u, inv = np.unique(a.reshape(-1, 4), axis=0, return_inverse=True)
    if len(u) > 256: Image.fromarray(a, 'RGBA').save(path, optimize=True); return
    im = Image.fromarray(inv.reshape(a.shape[:2]).astype(np.uint8), 'P')
    im.putpalette(u[:, :3].astype(np.uint8).ravel().tolist())
    clear = [i for i, c in enumerate(u) if c[3] == 0]
    if clear: im.info['transparency'] = clear[0]
    im.save(path, optimize=True, **({'transparency': clear[0]} if clear else {}))

def main(keys):
    tmp = tempfile.mkdtemp(prefix='s4rich-')
    shutil.copy(os.path.join(PIX, 'manifest.json'), tmp)     # valve_floor_cut notes the tile's size there (a scratch copy)
    for cut, src in sorted({(j[0], j[1]) for k, j in JOBS.items() if k in keys}):
        subprocess.run([sys.executable, os.path.join(HERE, cut), os.path.join(ROOT, 'art', 'gen', src), tmp], check=True, stdout=subprocess.DEVNULL)
    for k in keys:
        _, _, top, grey, part = JOBS[k]
        a = np.asarray(Image.open(os.path.join(tmp, k + '.png')).convert('RGBA')).copy()
        w = a.shape[1] // part
        a[:, :w] = remap(a[:, :w], top, grey)
        save(a, os.path.join(PIX, k + '.png'))
        t = a[:, :w][a[:, :w, 3] > 0][:, :3]
        print(k, len(np.unique(t, axis=0)), 'colours in the mapped part')

if __name__ == '__main__':
    main(sys.argv[1:] or list(JOBS))
