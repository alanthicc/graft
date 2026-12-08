# GRAFT: Stage 1's bloom, redrawn (Dec 8 6:07 AM, Pat's Gemini picture art/gen/bloom_gemini_v3.jpg from the "Bloom
# Gemini Prompt" page: a small spinning rotor mine, six armour blades swept one way round a hub with the amber core,
# light flesh infection; drawn to match the new drone, art/gen/drone_gemini_v2.jpg).
# Cut the way gemini_drone2.py cuts the drone (area-sampled at 1.25x today's bloom on screen, steel on Gemini's own
# median-cut steps, flesh on FLESH, the core on GLOW), then turned at art size into the spin frames (rotsprite, art
# rule 1) and only then given its one ink outline, so every frame's outline is clean.
#   python3 tools/art/fx/gemini_bloom3.py [out.png]      (8x preview of frame 0 and an eighth of a turn)
import os, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import import_gen as IG
import gemini_drone2 as GD2
import gemini_needler3 as GN3

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
SRC = os.path.join(ROOT, 'art', 'gen', 'bloom_gemini_v3.jpg')
INK, FLESH, GLOW = GD2.INK, GD2.FLESH, GD2.GLOW
W = 52          # art pixels across: 1.25x today's bloom on screen (32.3 design units)
CAP = 32        # a small enemy (rule 7)
STEPS = 14
_C = {}

def flat(w=W):
    """the rotor on the grid, no outline, centred on a square canvas with room to turn"""
    if w in _C: return _C[w]
    src_ = GN3.SRC; GN3.SRC = SRC
    try: col, op, cx, to_px = GN3.sample(w)
    finally: GN3.SRC = src_
    h = op.shape[0]
    lab = GD2._lab(col.reshape(-1, 3)).reshape(h, w, 3)
    L, A, B = lab[..., 0], lab[..., 1], lab[..., 2]
    C = np.hypot(A, B); hue = np.degrees(np.arctan2(B, A)) % 360
    op &= ~(op & (A > 0.1) & (B < -0.05))
    ink = op & (L < 0.24) & (C < 0.05)
    glow = op & (C > 0.09) & (hue > 52) & (hue < 110) & (L > 0.6)
    from scipy import ndimage
    lb, _ = ndimage.label(glow)
    glow &= np.isin(lb, np.unique(lb[glow & (L > 0.68) & (C > 0.12)]))
    red = op & ~glow & (C > 0.05) & ((hue < 75) | (hue > 330))
    out = np.zeros((h, w, 4), np.uint8)
    st = op & ~ink & ~glow & ~red
    q = Image.fromarray(col[st].reshape(1, -1, 3)).quantize(STEPS, method=Image.Quantize.MEDIANCUT, kmeans=4)
    spal = np.array(q.getpalette()[:STEPS * 3]).reshape(-1, 3)
    sidx = np.asarray(Image.fromarray(col).quantize(palette=q, dither=Image.Dither.NONE))
    for y, x in zip(*np.where(op)):
        if ink[y, x]: c = INK
        elif glow[y, x]: c = GD2._near(lab[y, x], GLOW)
        elif red[y, x]: c = GD2._near(lab[y, x], FLESH)
        else: c = tuple(int(v) for v in spal[min(sidx[y, x], STEPS - 1)])
        out[y, x, :3] = c; out[y, x, 3] = 255
    # Gemini's ink lines stay (the seams and the hub rim); each frame is re-outlined after turning
    GD2._cap(out, CAP - 1)
    # the hub's centre (the core) goes on the canvas centre, so the rotor turns about its core
    cr, cc = to_px(512, 512)
    s = int(np.ceil(np.hypot(h, w))) + 4; s += s % 2
    q = np.zeros((s, s, 4), np.uint8)
    oy, ox = int(round(s / 2 - cr)), int(round(s / 2 - cc))
    ys, xs = np.where(out[..., 3] > 0); q[ys + oy, xs + ox] = out[ys, xs]
    _C[w] = q
    return q

def _outline(px):
    return IG._reoutline(IG._cv(px)).px

def frame(deg, w=W):
    p = flat(w)
    return _outline(IG.rotsprite(p, deg) if deg else p.copy())

def glow(px): return GD2.glow(px)

if __name__ == '__main__':
    for d in (0, 30):
        p = frame(d); a = p[..., 3] > 0; ys, xs = np.where(a)
        print('deg', d, 'canvas', p.shape, 'extent', xs.max() - xs.min() + 1, ys.max() - ys.min() + 1, 'colours', len(np.unique(p[a][:, :3], axis=0)))
        bg = Image.new('RGBA', (p.shape[1] * 8, p.shape[0] * 8), (20, 24, 32, 255))
        bg.alpha_composite(Image.fromarray(p, 'RGBA').resize((p.shape[1] * 8, p.shape[0] * 8), Image.NEAREST))
        bg.save((sys.argv[1] if len(sys.argv) > 1 else '/tmp/bloom3') + f'_{d}.png')
