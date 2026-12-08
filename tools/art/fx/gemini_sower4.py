# GRAFT: Stage 1's sower, redrawn (Dec 7 9:52 PM, Pat's Gemini picture art/gen/sower_gemini_v4.jpg from the "Sower Gemini
# Prompt" page: a heavy seed-layer built round a round seed chamber, six armour petals on bracket arms, light flesh
# infection, amber core; drawn to match the new drone, art/gen/drone_gemini_v2.jpg).
# Cut the way gemini_drone2.py cuts the drone (area-sampled at 1.25x today's sower on screen, steel on Gemini's own
# median-cut steps, flesh on FLESH, the core on GLOW, one ink outline). The petals are split off at their hinges on the
# chamber rim and folded at art size: each petal lifts about its hinge, so seen from above it shortens toward the rim
# (cos of its lift). FRAMES composites run shut (0, petals raised) to open (6, as Gemini drew it), as the old sower's.
#   python3 tools/art/fx/gemini_sower4.py [out]      (8x previews of the open and shut frames)
import os, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import import_gen as IG
import gemini_drone2 as GD2
import gemini_needler3 as GN3

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
SRC = os.path.join(ROOT, 'art', 'gen', 'sower_gemini_v4.jpg')
INK, FLESH, GLOW = GD2.INK, GD2.FLESH, GD2.GLOW
W = 90          # art pixels across the petals: 1.25x today's open sower on screen (72 art px)
CAP = 48
STEPS = 22
CORE = (256, 270)                  # the chamber's centre in the picture (the amber core)
RIM = 112                          # picture px from the core to the petal hinges (the arms' roots on the chamber ring)
HALF = 56                          # half a petal's width, picture px
PETALS = [(115, 165), (62, 272), (115, 385)]       # each left petal's middle in the picture; the right ones mirror
FRAMES = 7
LIFT = [70, 60, 48, 36, 24, 12, 0]                 # degrees each petal is lifted, frame 0 (shut) to 6 (open)
_C = {}

def _src_mask():
    """which picture pixels belong to each petal: past the hinge along the petal's axis, within its width"""
    yy, xx = np.mgrid[0:512, 0:512].astype(float)
    out = []
    for (px, py) in PETALS:
        for mx in (px, 2 * CORE[0] - px):
            d = np.array([mx - CORE[0], py - CORE[1]], float); d /= np.hypot(*d); n = np.array([-d[1], d[0]])
            rx, ry = xx - CORE[0], yy - CORE[1]
            s = rx * d[0] + ry * d[1]; t = rx * n[0] + ry * n[1]
            out.append(((s > RIM) & (np.abs(t) < HALF), d))
    return out

def _flat(w=W):
    GN3_src = GN3.SRC
    GN3.SRC = SRC
    try:
        col, op, cx, to_px = GN3.sample(w)
    finally:
        GN3.SRC = GN3_src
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
    GD2._cap(out, CAP - 1)
    # each art pixel's centre back in the picture, to sort it onto a petal
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    r0, c0 = to_px(0, 0); r1, c1 = to_px(1, 1); k = 1 / (c1 - c0)
    sx = (xx + 0.5 - c0) * k; sy = (yy + 0.5 - r0) * k
    masks = []
    for m, d in _src_mask():
        mi = m[np.clip(sy.astype(int), 0, 511), np.clip(sx.astype(int), 0, 511)]
        hr, hc = to_px(CORE[0] + d[0] * RIM, CORE[1] + d[1] * RIM)
        masks.append((mi & op, d, (hr, hc)))
    cr, cc = to_px(*CORE)
    return out, masks, (cr, cc)

def _outline(px, pad=1):
    h, w = px.shape[:2]; q = np.zeros((h + 2 * pad, w + 2 * pad, 4), np.uint8); q[pad:-pad, pad:-pad] = px
    return IG._reoutline(IG._cv(q)).px

def _fold(p, d, hinge, lift):
    """a petal lifted by `lift` degrees about its hinge line: each pixel's distance past the hinge, along the axis d,
    shrinks by cos(lift). Done backwards at art size (each target pixel samples where it came from), nearest pixel."""
    if not lift: return p
    c = np.cos(np.radians(lift)); h, w = p.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    ry, rx = yy + 0.5 - hinge[0], xx + 0.5 - hinge[1]
    s = rx * d[0] + ry * d[1]; t = rx * -d[1] + ry * d[0]
    s0 = np.where(s > 0, s / c, s)
    sx = hinge[1] + s0 * d[0] - t * d[1]; sy = hinge[0] + s0 * d[1] + t * d[0]
    ix, iy = np.floor(sx).astype(int), np.floor(sy).astype(int)
    ok = (s > 0) & (ix >= 0) & (iy >= 0) & (ix < w) & (iy < h)
    q = np.zeros_like(p); q[ok] = p[iy[ok], ix[ok]]
    return q

def frames(w=W):
    """the FRAMES composites (outlined, padded 1), and the core's offset from the canvas centre in art px (x, y)"""
    if w in _C: return _C[w]
    out, masks, (cr, cc) = _flat(w)
    body = out.copy()
    for m, _, _ in masks: body[m] = 0
    fs = []
    for lift in LIFT:
        cv = np.zeros_like(out)
        for m, d, hg in masks:
            p = out.copy(); p[~m] = 0
            f = _fold(p, d, hg, lift); a = f[..., 3] > 0
            cv[a] = f[a]
        a = body[..., 3] > 0; cv[a] = body[a]                 # the hull and the arms' roots sit over the petals
        fs.append(_outline(cv))
    H, Wd = fs[0].shape[:2]
    _C[w] = (fs, (cc + 1 - Wd / 2, cr + 1 - H / 2))
    return _C[w]

def glow(px): return GD2.glow(px)

def _to_px(w=W):
    GN3_src = GN3.SRC; GN3.SRC = SRC
    try: return GN3.sample(w)[3]
    finally: GN3.SRC = GN3_src

# the four engines' exhaust, the fleet's blue as the drone's and the needler's (two flicker frames): the two big
# nozzles get a 6-wide flame, the small outer ones the drone's 4-wide one. Same canvas as a frame plus FL_TOP rows on
# top, so export gives it py = FL_TOP / 2 art px to keep it on the body.
NOZZLES = [(202, 27, 6), (310, 27, 6), (157, 54, 4), (355, 54, 4)]     # each nozzle top in the picture, flame width
FL_TOP = 6
FLAME6 = (['...d..', '..dm..', '.dmmd.', '.mllm.', 'dmllmd', 'mlwwlm'],
          ['......', '..d...', '.dmm..', '.mlld.', 'dmllmd', 'mlwwlm'])

def flames(f, w=W):
    fr = frames(w)[0][0]; H, Wd = fr.shape[:2]
    to_px = _to_px(w)
    px = np.zeros((H + FL_TOP, Wd, 4), np.uint8)
    for (sx, sy, fw) in NOZZLES:
        r, c = to_px(sx, sy)
        pat = (FLAME6 if fw == 6 else GD2.FLAME)[f]
        if sx > CORE[0]: pat = [row[::-1] for row in pat]
        bot = int(r) + 1 + FL_TOP + 1                      # one row tucked behind the nozzle lip
        c0 = int(round(c + 1 - fw / 2))
        for y, row in enumerate(pat):
            for x, ch in enumerate(row):
                if ch != '.': px[bot - 6 + y, c0 + x, :3] = GD2.FL[ch]; px[bot - 6 + y, c0 + x, 3] = 255
    return px

if __name__ == '__main__':
    fs, core = frames()
    for i in (6, 3, 0):
        if i == 6:
            fl = flames(0); bg = Image.new('RGBA', (fl.shape[1] * 8, fl.shape[0] * 8), (20, 24, 32, 255))
            bg.alpha_composite(Image.fromarray(fl, 'RGBA').resize((fl.shape[1] * 8, fl.shape[0] * 8), Image.NEAREST))
            bg.alpha_composite(Image.fromarray(fs[6], 'RGBA').resize((fs[6].shape[1] * 8, fs[6].shape[0] * 8), Image.NEAREST), (0, FL_TOP * 8))
            bg.save((sys.argv[1] if len(sys.argv) > 1 else '/tmp/sower4') + '_flames.png')
        p = fs[i]; a = p[..., 3] > 0
        print('frame', i, p.shape[1], p.shape[0], 'colours', len(np.unique(p[a][:, :3], axis=0)), 'core', core)
        bg = Image.new('RGBA', (p.shape[1] * 8, p.shape[0] * 8), (20, 24, 32, 255))
        bg.alpha_composite(Image.fromarray(p, 'RGBA').resize((p.shape[1] * 8, p.shape[0] * 8), Image.NEAREST))
        bg.save((sys.argv[1] if len(sys.argv) > 1 else '/tmp/sower4') + f'_f{i}.png')
