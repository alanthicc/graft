# GRAFT: Stage 1's needler, redrawn (Dec 7 9:30 PM, Pat's bolder Gemini picture art/gen/needler_gemini_v3.jpg from the
# "Needler Gemini Prompt" page: a lean sniper built round a long rail gun, folding swept wings on hinge knuckles, light
# flesh infection, amber core; drawn to match the new drone, art/gen/drone_gemini_v2.jpg).
# Cut the way gemini_drone2.py cuts the drone (area-sampled at 1.25x today's needler on screen, steel on Gemini's own
# median-cut steps, flesh on FLESH, the core on GLOW, one ink outline), then split into body and two wings at the hinge
# knuckles. The game used to turn the wings freely; now each wing has FOLD frames turned about its hinge at art size
# (art rule 1), and steelNeedler picks the nearest one.
#   python3 tools/art/fx/gemini_needler3.py [out.png]      (8x preview of the body and both wings)
import os, sys
import numpy as np
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import import_gen as IG
import gemini_drone2 as GD2
from onramps import oklab

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
SRC = os.path.join(ROOT, 'art', 'gen', 'needler_gemini_v3.jpg')
INK, FLESH, GLOW = GD2.INK, GD2.FLESH, GD2.GLOW
W = 84          # art pixels across the wings: 1.25x today's needler on screen (51.5 design units)
CAP = 48
STEPS = 22
HINGE = (173, 183)                 # the left wing's knuckle in the picture; the right one is its mirror
WING_Y = (118, 316)                # picture rows the wings span (keeps the tail fins and lower strakes on the body)
FLESH_X = 150                      # flesh right of this column grows on the hull, so it stays with the body
# wing fold frames, radians: positive spreads the blades out level (bracing to aim), negative tucks them in along the
# gun (the dive); the blades sweep forward at rest, so a tuck closes them toward the nose
FOLD = [-0.4, -0.3, -0.2, -0.1, -0.04, 0.0, 0.04, 0.08, 0.14, 0.2]
_C = {}

def sample(w=W, sharp=80):
    src = np.asarray(Image.open(SRC).convert('RGB')).astype(np.int16)
    r, g, b = src[..., 0], src[..., 1], src[..., 2]
    bg = (r - g > 70) & (b - g > 70) & (r > 140) & (b > 140)
    ys, xs = np.where(~bg)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    k = (x1 - x0) / (w - 2)
    h = int(np.ceil((y1 - y0) / k)) + 2
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    box = (cx - w / 2 * k, cy - h / 2 * k, cx + w / 2 * k, cy + h / 2 * k)
    m = (~bg).astype(np.float32)
    pre = Image.fromarray((src * m[..., None]).clip(0, 255).astype(np.uint8)).resize((w, h), Image.BOX, box=box)
    cov = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((w, h), Image.BOX, box=box)).astype(float) / 255
    col = (np.asarray(pre).astype(float) / np.maximum(cov[..., None], 1e-3)).clip(0, 255).astype(np.uint8)
    col = np.asarray(Image.fromarray(col).filter(ImageFilter.UnsharpMask(1, sharp, 1)))
    to_px = lambda sx, sy: ((sy - box[1]) / k, (sx - box[0]) / k)        # picture pixel -> (row, col), fractional
    return col, cov > 0.5, cx, to_px

def _flat(w=W):
    """the whole needler on the grid before the outline, plus its masks"""
    col, op, cx, to_px = sample(w)
    h = op.shape[0]
    lab = GD2._lab(col.reshape(-1, 3)).reshape(h, w, 3)
    L, A, B = lab[..., 0], lab[..., 1], lab[..., 2]
    C = np.hypot(A, B); hue = np.degrees(np.arctan2(B, A)) % 360
    op &= ~(op & (A > 0.1) & (B < -0.05))                          # magenta fringe from the key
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
    # the wings: left of the left knuckle (right of the right one), within the wing rows; hull flesh stays on the body
    hr, hc = to_px(*HINGE); hr2, hc2 = to_px(2 * cx - HINGE[0], HINGE[1])
    r0, _ = to_px(0, WING_Y[0]); r1, _ = to_px(0, WING_Y[1])
    _, fx = to_px(FLESH_X, 0); _, fx2 = to_px(2 * cx - FLESH_X, 0)
    yy, xx = np.mgrid[0:h, 0:w]
    rows = (yy >= r0) & (yy <= r1)
    wl = rows & (xx < hc) & ~(red & (xx >= fx))
    wr = rows & (xx > hc2) & ~(red & (xx <= fx2))
    return out, wl, wr, (hr, hc), (hr2, hc2)

def _outline(px, pad=1):
    h, w = px.shape[:2]; q = np.zeros((h + 2 * pad, w + 2 * pad, 4), np.uint8); q[pad:-pad, pad:-pad] = px
    return IG._reoutline(IG._cv(q)).px

def parts(w=W):
    """body (outlined, padded 1), each wing's fold frames (outlined, hinge at the canvas centre), and each hinge's
    offset from the body canvas centre in art pixels (x, y)"""
    if w in _C: return _C[w]
    out, wl, wr, hl, hr = _flat(w)
    body = out.copy(); body[wl | wr] = 0
    body = _outline(body)
    H, Wd = body.shape[:2]
    frames, hinge = {}, {}
    for key, m, (r, c), sgn in (('wL', wl, hl, 1), ('wR', wr, hr, -1)):
        p = out.copy(); p[~m] = 0
        ys, xs = np.where(p[..., 3] > 0)
        R = int(np.ceil(np.hypot(np.abs(ys - r).max(), np.abs(xs - c).max()))) + 3
        S = 2 * R
        base = np.zeros((S, S, 4), np.uint8)               # the hinge sits on the canvas centre (R, R)
        oy, ox = int(round(R - r)), int(round(R - c))
        base[ys + oy, xs + ox] = p[ys, xs]
        frames[key] = [_outline(IG.rotsprite(base, np.degrees(a) * sgn) if a else base) for a in FOLD]
        # frame pixel j sits on padded-body pixel j - ox (both carry the 1 px outline pad), so the frame's centre,
        # which is the hinge to within half a pixel and what each frame turns about, is here from the body centre:
        hinge[key] = (-ox + (S + 2) / 2 - Wd / 2, -oy + (S + 2) / 2 - H / 2)
    _C[w] = (body, frames, hinge)
    return _C[w]

def glow(px): return GD2.glow(px)

def muzzle(w=W):
    """the gun's muzzle below the body canvas centre, in art pixels"""
    body = parts(w)[0]; a = body[..., 3] > 0
    return np.where(a.any(1))[0].max() - body.shape[0] / 2

# Dec 7: the twin engines' exhaust, as the drone's (gemini_drone2.flames: the fleet's engine blue, two flicker frames).
# Same canvas as the body plus FL_TOP rows on top, so export gives it py = FL_TOP / 2 art px to keep it on the body.
NOZZLES = [(223.5, 35), (287.5, 35)]       # the nozzle tops in the picture
FL_TOP = 6

def flames(f, w=W):
    body = parts(w)[0]; H, Wd = body.shape[:2]
    to_px = sample(w)[3]
    px = np.zeros((H + FL_TOP, Wd, 4), np.uint8)
    for i, (sx, sy) in enumerate(NOZZLES):
        r, c = to_px(sx, sy)
        bot = int(r) + 1 + FL_TOP                # the nozzle's first row on this canvas (tucked behind the body)
        c0 = int(round(c - 2)) + 1
        pat = GD2.FLAME[f] if i == 0 else [row[::-1] for row in GD2.FLAME[f]]
        for y, row in enumerate(pat):
            for x, ch in enumerate(row):
                if ch != '.': px[bot - 5 + y, c0 + x, :3] = GD2.FL[ch]; px[bot - 5 + y, c0 + x, 3] = 255
    return px

def nozzles(w=W):
    """each nozzle top from the body canvas centre, in art pixels (x, y)"""
    body = parts(w)[0]; H, Wd = body.shape[:2]; to_px = sample(w)[3]
    return [((lambda rc: (rc[1] + 1 - Wd / 2, rc[0] + 1 - H / 2))(to_px(sx, sy))) for sx, sy in NOZZLES]

if __name__ == '__main__':
    body, frames, hinge = parts()
    a = body[..., 3] > 0
    print('body', body.shape[1], body.shape[0], 'colours', len(np.unique(body[a][:, :3], axis=0)), 'hinges', hinge, 'muzzle', muzzle())
    H, Wd = body.shape[:2]; k = 8
    for fi in (FOLD.index(0.0), 0):
        cv = Image.new('RGBA', (Wd * k, H * k), (20, 24, 32, 255))
        for key in ('wL', 'wR'):
            f = frames[key][fi]; S = f.shape[0]
            x = int(round(Wd / 2 + hinge[key][0] - S / 2)); y = int(round(H / 2 + hinge[key][1] - S / 2))
            cv.alpha_composite(Image.fromarray(f, 'RGBA').resize((S * k, S * k), Image.NEAREST), (x * k, y * k))
        cv.alpha_composite(Image.fromarray(body, 'RGBA').resize((Wd * k, H * k), Image.NEAREST))
        cv.save((sys.argv[1] if len(sys.argv) > 1 else '/tmp/needler3') + f'_f{fi}.png')
