# Dec 2 (Pat): the Lancer's 36 graft plates repainted by Gemini to match the new ship, one picture per layer
# (art/gen/plates_gemini_L1..3.jpg, made from references that showed that layer's plates on the new ship).
# Each picture is area-sampled onto the plate canvas, then every plate sprite keeps its own shape and ink rim
# and takes its colours from the picture. Folded plates (levels 1-5) map back onto the open plate by the
# affine fit between the open and folded polygons, so the paint folds with the plate.
# Run after export.py (it keeps the geometry), then python3 tools/art/fx/mutate_plates.py and rival.py.
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import numpy as np
from PIL import Image
import armour5 as A, fold, fan as FN
import hand_plates as HP
import gemini_heliostat as GHS
from possessed import hx
ROOT = os.path.join(HERE, '..', '..', '..', '..'); OUT = os.path.join(ROOT, 'art', 'pixel'); GEN = os.path.join(ROOT, 'art', 'gen')
A.CW, A.CH = 104, 120; A.TRIM = hx('#ff5a6e'); A.BEAD = False
# the fan blades (Dec 2): their own Gemini picture, art/gen/plates_gemini_blades.jpg, made on the blade reference.
# Until it exists they are drawn in the hull's steel. The rear hull plate that moved rings keeps its old paint.
A.RAMPS['hull'] = [hx(c) for c in ('#1a1f27', '#38414d', '#5a6878', '#879aab', '#b4c8d6', '#e2ecf2')]
BLADE_PL = {2 * e + s for e in FN.PIECE for s in (0, 1)}
MOVED_PL = {2 * e + s: 2 * j + s for e, j in FN.MOVED.items() for s in (0, 1)}
BLADE_PIC = 'plates_gemini_blades.png'
LV = 6
# where the reference pictures sat on the plate canvas (sprite pixels, the canvas is 2 x CW by 2 x CH)
BOX = (29, 22, 179, 222)
LAYER = lambda i: 1 if i < 6 else 2 if i < 18 else 3
OLC = np.array(A.OL)[:3]

def texture(L):
    """the layer's picture on the plate canvas: RGB plus a mask of where Gemini drew something"""
    a = np.array(Image.open(os.path.join(GEN, L if isinstance(L, str) else 'plates_gemini_L%d.jpg' % L)).convert('RGB')).astype(np.int16)
    m = GHS.keyed(a)
    H, W = a.shape[:2]
    px, = GHS.area(a.astype(np.uint8), [m], (0, 0, W, H), (BOX[2] - BOX[0], BOX[3] - BOX[1]), 28, 60)
    T = np.zeros((2 * A.CH, 2 * A.CW, 4), np.uint8); T[BOX[1]:BOX[3], BOX[0]:BOX[2]] = px
    return T

def render(i, lv, painted=False, ramp='gun'):
    """the plate as export.py draws it: the cropped canvas at 2x, and the crop's corner in canvas pixels.
    painted: the open layout Pat's pictures were made on (before the Dec 2 bell and wing changes)"""
    if painted: fold.use_painted()
    else: fold.use(lv / (LV - 1))
    cv = A.draw({i}, ramp, ship=False)
    a = cv.px[..., 3] > 0; ys, xs = np.nonzero(a); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    im = np.array(Image.fromarray(cv.px[y0:y1 + 1, x0:x1 + 1], 'RGBA').resize(((x1 - x0 + 1) * 2, (y1 - y0 + 1) * 2), Image.NEAREST))
    return im, (2 * x0, 2 * y0), [tuple(q) for q in A.PL[i][1]], cv.w, cv.h

def fill(rgb, have, want):
    """spread the colours in have over want, one pixel ring at a time"""
    rgb = rgb.astype(np.int32).copy(); have = have.copy()
    for _ in range(40):
        todo = want & ~have
        if not todo.any(): break
        acc = np.zeros(rgb.shape, np.int32); n = np.zeros(have.shape, np.int32)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            h = np.roll(have, (dy, dx), (0, 1)); c = np.roll(rgb, (dy, dx), (0, 1))
            acc += c * h[..., None]; n += h
        got = todo & (n > 0)
        rgb[got] = acc[got] // n[got][:, None]; have |= got
    return rgb.astype(np.uint8)

def flesh(im):
    """the flesh roots tying the plate to the hull: kept as the generator drew them"""
    c = im[..., :3].astype(int)
    return (im[..., 3] > 0) & (c[..., 0] > c[..., 1] + 20) & (c[..., 0] > c[..., 2] + 5) & (c[..., 0] < 200)

def trim_rim(a, ok, thr=50, n=40):
    """Dec 4 (Pat: "a lot of black pixels framing the Gull and Halo"): the picture's own thick dark outline taken off
    the edge of the usable pixels, a layer at a time from the outside in, so a plate stops at the steel and keeps only
    the game's one-pixel ink rim; dark seams inside the steel are not touched"""
    dark = a[..., :3].max(-1) < thr; ok = ok.copy()
    for _ in range(n):
        p = np.pad(ok, 1); edge = ok & dark & ~(p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:])
        if not edge.any(): break
        ok &= ~edge
    return ok

def rim(a):
    p = np.pad(a, 1); return a & ~(p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:])

def paint_open(im, corner, T):
    """the open plate: Gemini's colours inside its shape, its own ink rim kept"""
    h, w = im.shape[:2]; x0, y0 = corner
    t = T[y0:y0 + h, x0:x0 + w]
    a = im[..., 3] > 0; ink = rim(a)
    have = a & ~ink & (t[..., 3] > 0)
    # Gemini's own outline pixels just inside the rim read as a doubled rim: let the plate's colour reach the rim
    tc = t[..., :3].astype(int); dark = tc.sum(-1) < 90
    have &= ~(dark & rim(a & ~ink))
    # the magenta key bleeding into Gemini's edges reads as a purple fringe: let the plate's own colour cover it
    have &= ~((tc[..., 0] > tc[..., 1] + 30) & (tc[..., 2] > tc[..., 1] + 30))
    rgb = fill(t[..., :3], have, a & ~ink)
    out = np.zeros_like(im); out[a, :3] = rgb[a]; out[a, 3] = 255; out[ink, :3] = OLC
    fl = flesh(im); out[fl] = im[fl]
    return out

def affine(src, dst):
    """least-squares affine taking src points to dst points: returns M (2x3)"""
    S = np.array([[x, y, 1] for x, y in src], float); D = np.array(dst, float)
    M, *_ = np.linalg.lstsq(S, D, rcond=None); return M.T

def blade_source():
    """Pat's blade picture at full size, with summed tables for fast box averages of the drawn, unkeyed pixels"""
    a = np.array(Image.open(os.path.join(GEN, BLADE_PIC)).convert('RGB')).astype(np.int64)
    ok = GHS.keyed(a.astype(np.int16)) & ~((a[..., 0] > a[..., 1] + 30) & (a[..., 2] > a[..., 1] + 30))
    S = np.zeros((a.shape[0] + 1, a.shape[1] + 1, 3), np.int64); N = np.zeros((a.shape[0] + 1, a.shape[1] + 1), np.int64)
    S[1:, 1:] = np.cumsum(np.cumsum(a * ok[..., None], 0), 1); N[1:, 1:] = np.cumsum(np.cumsum(ok, 0), 1)
    return S, N, a.shape[1] / (BOX[2] - BOX[0]), a.shape[0] / (BOX[3] - BOX[1])

def blade_paint(im, c, p, cw, ch, p0, src):
    """a blade piece at any fold step painted straight from the full-size picture: each sprite pixel is carried back
    to the open blade by the piece's own rigid turn, then averaged over its footprint there, so thin lines like the
    gold spine stay whole at every angle instead of breaking up as a resampled sprite would"""
    S, N, kx, ky = src
    h, w = im.shape[:2]; a = im[..., 3] > 0; ink = rim(a)
    M = affine(p, p0); yy, xx = np.mgrid[0:h, 0:w]
    tx = (c[0] + xx + 0.5) / 2 - cw / 2; ty = (c[1] + yy + 0.5) / 2 - ch / 2
    sx = M[0, 0] * tx + M[0, 1] * ty + M[0, 2]; sy = M[1, 0] * tx + M[1, 1] * ty + M[1, 2]
    gx = ((sx + cw / 2) * 2 - BOX[0]) * kx; gy = ((sy + ch / 2) * 2 - BOX[1]) * ky
    H, W = N.shape[0] - 1, N.shape[1] - 1
    x0 = np.clip(np.round(gx - kx / 2).astype(int), 0, W); x1 = np.clip(np.round(gx + kx / 2).astype(int), 0, W)
    y0 = np.clip(np.round(gy - ky / 2).astype(int), 0, H); y1 = np.clip(np.round(gy + ky / 2).astype(int), 0, H)
    n = N[y1, x1] - N[y0, x1] - N[y1, x0] + N[y0, x0]
    tot = S[y1, x1] - S[y0, x1] - S[y1, x0] + S[y0, x0]
    have = a & ~ink & (n > (kx * ky) * 0.35)
    rgb = np.zeros((h, w, 3), np.uint8); rgb[have] = (tot[have] / n[have][:, None]).astype(np.uint8)
    rgb = fill(rgb, have, a & ~ink)
    out = np.zeros_like(im); out[a, :3] = rgb[a]; out[a, 3] = 255; out[ink, :3] = OLC
    fl = flesh(im); out[fl] = im[fl]
    return out

def main():
    Ts = {L: texture(L) for L in (1, 2, 3)}
    TB = texture(BLADE_PIC) if os.path.exists(os.path.join(GEN, BLADE_PIC)) else None
    BS = blade_source() if TB is not None else None
    for i in range(36):
        # the paint, on the layout the pictures were made on
        if i in BLADE_PL:   # a fan blade piece: its own picture, painted on the fan's open layout
            if TB is None: im0, c0, p0, cw, ch = render(i, 0, ramp='hull'); open_ = im0
            else: im0, c0, p0, cw, ch = render(i, 0); open_ = paint_open(im0, c0, TB)
        elif i in MOVED_PL:  # moved rings: the paint it had in its old slot
            j = MOVED_PL[i]; im0, c0, p0, cw, ch = render(j, 0, painted=True)
            open_ = paint_open(im0, c0, Ts[LAYER(j)])
        else:
            im0, c0, p0, cw, ch = render(i, 0, painted=True)
            open_ = paint_open(im0, c0, Ts[LAYER(i)])
        if i in HP.HAND:   # the nose forks and the bell, painted by hand on the plate as it is now
            im0, c0, p0, cw, ch = render(i, 0); open_ = HP.paint(i, im0)
        if i in BLADE_PL and TB is not None:   # painted from the picture itself at every fold step
            _, _, p0, _, _ = render(i, 0)
            for lv in range(LV):
                im, c, p, cw, ch = render(i, lv)
                Image.fromarray(blade_paint(im, c, p, cw, ch, p0, BS), 'RGBA').save(os.path.join(OUT, 'st_lp%d_%d.png' % (lv, i)))
            continue
        if i in BLADE_PL and TB is None:   # unpainted: drawn fresh at every fold step, no resampling
            for lv in range(LV): Image.fromarray(render(i, lv, ramp='hull')[0], 'RGBA').save(os.path.join(OUT, 'st_lp%d_%d.png' % (lv, i)))
            continue
        a0 = open_[..., 3] > 0; ink0 = rim(a0)
        for lv in range(LV):
            im, c, p, _, _ = render(i, lv)
            h, w = im.shape[:2]; a = im[..., 3] > 0; ink = rim(a)
            # canvas pixels of each folded pixel's centre, back to texels about the centre, then onto the open plate
            M = affine(p, p0) if len(p) == len(p0) else np.array([[1, 0, 0], [0, 1, 0]], float)
            yy, xx = np.mgrid[0:h, 0:w]
            tx = (c[0] + xx + 0.5) / 2 - cw / 2; ty = (c[1] + yy + 0.5) / 2 - ch / 2
            sx = M[0, 0] * tx + M[0, 1] * ty + M[0, 2]; sy = M[1, 0] * tx + M[1, 1] * ty + M[1, 2]
            ox = np.floor((sx + cw / 2) * 2 - c0[0]).astype(int); oy = np.floor((sy + ch / 2) * 2 - c0[1]).astype(int)
            ok = (ox >= 0) & (oy >= 0) & (ox < open_.shape[1]) & (oy < open_.shape[0])
            src_ok = np.zeros((h, w), bool); rgb = np.zeros((h, w, 3), np.uint8)
            src_ok[ok] = a0[oy[ok], ox[ok]] & ~ink0[oy[ok], ox[ok]]
            rgb[src_ok] = open_[oy[src_ok], ox[src_ok], :3]
            rgb = fill(rgb, src_ok & a & ~ink, a & ~ink)
            out = np.zeros_like(im); out[a, :3] = rgb[a]; out[a, 3] = 255; out[ink, :3] = OLC
            fl = flesh(im); out[fl] = im[fl]
            Image.fromarray(out, 'RGBA').save(os.path.join(OUT, 'st_lp%d_%d.png' % (lv, i)))
    print('painted', 36 * LV, 'plate sprites')

if __name__ == '__main__': main()
