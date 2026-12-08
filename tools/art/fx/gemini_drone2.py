# GRAFT: Stage 1's drone, redrawn (Dec 7 9:01 PM, Pat's Gemini picture art/gen/drone_gemini_v2.jpg from the
# "Drone Gemini Prompt" page: same swept-wing drone, semi-realistic hardware, light flesh infection, amber core).
# Gemini drew it as a clean illustration, not pixel art, so it can be sampled at any size (the Halberd lesson): each art
# pixel is the area mean of its square of the picture, sharpened, then every colour goes onto the shared families
# (steel on grey + steel_blue, flesh on flesh without the two bullet pinks, lights on amber/fire without the steps next
# to pickup gold). The cyan wingtip light becomes amber (rule 6: cyan is the player's). One clean ink outline (rule 3);
# up to 48 colours (rule 7, mid-size).
#   python3 tools/art/fx/gemini_drone2.py [width] [out.png]      (8x preview; export.py calls cut())
import os, sys
import numpy as np
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import import_gen as IG
from onramps import FAM, oklab

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
SRC = os.path.join(ROOT, 'art', 'gen', 'drone_gemini_v2.jpg')
hx = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))
INK = (12, 14, 18)
STEEL = FAM['grey'] + FAM['steel_blue']
FLESH = [c for c in FAM['flesh'] if c not in (hx('#ff5a6e'), hx('#ffb0b8'))]   # bullet pink stays off (rule 6)
GLOW = [c for c in FAM['amber'] + FAM['fire'] if c not in (hx('#ffc865'), hx('#f29a2a'))]
W = 64          # art pixels across the wings: 1.25x today's drone on screen (50.8 design units), on the grid
CAP = 48
STEPS = 22     # steel steps
LIGHTS = [(136, 203), (887, 203)]   # the wingtip lights in the picture (orange left, cyan right)
_C = {}

def _lab(c): return oklab(np.asarray(c, float).reshape(-1, 3))

def _near(lab, fam, lw=1.6):
    fl = _lab(fam); d = (((fl - lab) * [lw, 1, 1]) ** 2).sum(1)
    return tuple(int(v) for v in fam[int(d.argmin())])

def sample(w=W, sharp=80):
    src = np.asarray(Image.open(SRC).convert('RGB')).astype(np.int16)
    r, g, b = src[..., 0], src[..., 1], src[..., 2]
    bg = (r - g > 70) & (b - g > 70) & (r > 140) & (b > 140)
    ys, xs = np.where(~bg)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    k = (x1 - x0) / (w - 2)                                    # source pixels per art pixel (the outline takes one each side)
    h = int(np.ceil((y1 - y0) / k)) + 2
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    box = (cx - w / 2 * k, cy - h / 2 * k, cx + w / 2 * k, cy + h / 2 * k)
    m = (~bg).astype(np.float32)
    pre = Image.fromarray((src * m[..., None]).clip(0, 255).astype(np.uint8)).resize((w, h), Image.BOX, box=box)
    cov = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((w, h), Image.BOX, box=box)).astype(float) / 255
    col = (np.asarray(pre).astype(float) / np.maximum(cov[..., None], 1e-3)).clip(0, 255).astype(np.uint8)
    col = np.asarray(Image.fromarray(col).filter(ImageFilter.UnsharpMask(1, sharp, 1)))
    sample.to_px = lambda sx, sy: (int((sy - box[1]) / k), int((sx - box[0]) / k))   # a picture pixel to (row, col)
    return col, cov > 0.5, k

def cut(w=W):
    if w in _C: return _C[w]
    col, op, _ = sample(w)
    h = op.shape[0]
    lab = _lab(col.reshape(-1, 3)).reshape(h, w, 3)
    L, A, B = lab[..., 0], lab[..., 1], lab[..., 2]
    C = np.hypot(A, B); hue = np.degrees(np.arctan2(B, A)) % 360
    fringe = op & (A > 0.1) & (B < -0.05)                       # magenta left on the rim by the key
    op &= ~fringe
    ink = op & (L < 0.24) & (C < 0.05)
    glow = op & (C > 0.09) & (hue > 52) & (hue < 110) & (L > 0.6)                # the amber core, the orange wingtip
    # a glow is only where Gemini drew a light: keep the patches that hold a hot seed (the flesh/steel edge rings orange)
    from scipy import ndimage
    lab_, n_ = ndimage.label(glow)
    seed = glow & (L > 0.68) & (C > 0.12)
    keep = np.isin(lab_, np.unique(lab_[seed]))
    glow &= keep
    cyan = op & (C > 0.1) & (hue > 185) & (hue < 228) & (L > 0.6)              # the cyan wingtip: amber instead
    red = op & ~glow & (C > 0.05) & ((hue < 75) | (hue > 330))
    out = np.zeros((h, w, 4), np.uint8)
    lit = GLOW[9]
    # the steel keeps Gemini's own blue-grey, cut to a few flat steps, as the Halberd fleet's hull does (one fleet)
    st = op & ~ink & ~glow & ~cyan & ~red
    q = Image.fromarray(col[st].reshape(1, -1, 3)).quantize(STEPS, method=Image.Quantize.MEDIANCUT, kmeans=4)
    spal = np.array(q.getpalette()[:STEPS * 3]).reshape(-1, 3)
    sidx = np.asarray(Image.fromarray(col).quantize(palette=q, dither=Image.Dither.NONE))
    for y, x in zip(*np.where(op)):
        if ink[y, x]: c = INK
        elif cyan[y, x]: c = lit
        elif glow[y, x]: c = _near(lab[y, x], GLOW)
        elif red[y, x]: c = _near(lab[y, x], FLESH)
        else: c = tuple(int(v) for v in spal[min(sidx[y, x], STEPS - 1)])
        out[y, x, :3] = c; out[y, x, 3] = 255
    # the wingtip lights, both amber (the cyan one is the player's colour), put back on the grid: 1 x 2 each, lit end up
    for (sx, sy) in LIGHTS:
        r0, c0 = sample.to_px(sx, sy - 6)
        for dr, cc in ((0, GLOW[10]), (1, GLOW[8])):
            if op[r0 + dr, c0]: out[r0 + dr, c0, :3] = cc; out[r0 + dr, c0, 3] = 255
    _cap(out)
    pad = 1; q = np.zeros((h + 2 * pad, w + 2 * pad, 4), np.uint8); q[pad:-pad, pad:-pad] = out
    px = IG._reoutline(IG._cv(q)).px
    _C[w] = px
    return px

def _cap(px, cap=CAP - 1):
    a = px[..., 3] > 0
    while True:
        u, n = np.unique(px[a][:, :3], axis=0, return_counts=True)
        if len(u) <= cap: return
        k = n.argmin(); lu = _lab(u)
        d = ((lu - lu[k]) ** 2).sum(1); d[k] = 9
        m = a & np.all(px[..., :3] == u[k], -1); px[m, :3] = u[d.argmin()]

def glow(px):
    """the core and the wingtip lights glow (the amber/fire steps), nothing else"""
    rgb = px[..., :3]; a = px[..., 3] > 0
    hot = np.zeros(a.shape, bool)
    for c in GLOW[7:]: hot |= np.all(rgb == c, -1)
    hot &= a
    g = np.zeros_like(px); g[hot] = px[hot]; return g, hot.any()

# Dec 7 (Pat: "Add flames"): the twin engines' exhaust, two flicker frames, in the Halberd fleet's engine blue (the
# same blues st_hf uses), drawn as pixels on the grid behind the nozzles. 14 x 6 art pixels; the bottom row meets the
# nozzle tops (steelDrone places it).
FL = {'d': (47, 98, 232), 'm': (106, 168, 255), 'l': (170, 205, 255), 'w': (235, 244, 255)}
FLAME = (['..d.', '.dm.', '.mm.', 'dmld', 'mllm', 'mwwm'],
         ['....', '.d..', '.md.', 'dmmd', 'mllm', 'mwwm'])

def flames(f):
    px = np.zeros((6, 14, 4), np.uint8)
    for x0, flip in ((1, False), (10, True)):
        for y, row in enumerate(FLAME[f]):
            for x, ch in enumerate(row[::-1] if flip else row):
                if ch != '.': px[y, x0 + x, :3] = FL[ch]; px[y, x0 + x, 3] = 255
    return px

if __name__ == '__main__':
    w = int(sys.argv[1]) if len(sys.argv) > 1 else W
    p = cut(w); a = p[..., 3] > 0
    print('size', p.shape[1], p.shape[0], 'colours', len(np.unique(p[a][:, :3], axis=0)))
    Image.fromarray(p, 'RGBA').resize((p.shape[1] * 8, p.shape[0] * 8), Image.NEAREST).save(sys.argv[2] if len(sys.argv) > 2 else '/tmp/drone2.png')
