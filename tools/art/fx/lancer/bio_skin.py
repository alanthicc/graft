# Dec 2 (Pat): the GROWN skin, a second look for the player's ship chosen in Options (SHIP SKIN).
# Pat's Gemini picture (art/gen/ship_bio_gemini.jpg) was drawn over a flat outline of the ship at full graft, with
# the plates open, framed like the plate references (BOX on the 208x240 plate canvas). Every plate at every fold
# step is painted straight from it: each sprite pixel is carried back to the open plate, and the picture is averaged
# over that pixel's footprint there, using only the part of the picture where that plate was the one on top.
# Hidden parts are filled from the plate's visible paint. The picture's flat bone and brown are graded into a living
# palette: oxblood chitin on the shadow faces, ivory bone and a glossy top, and brighter pink in the seams.
# The bare jet takes the picture where it shows and its own shading, graded the same way, where plates hid it.
# Writes art/pixel/sb_lp{lv}_{p}, sb_lpm{lv}_{p}, sb_ship, sb_ship_glow and sb_ship_r1..12, with manifest entries.
#   python3 tools/art/fx/lancer/bio_skin.py   (after export.py and gemini_plates.py)
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'steel'))
import numpy as np
from PIL import Image, ImageFilter
import gemini_plates as GP
import gemini_heliostat as GHS
import roll
OUT, GEN, BOX, LV = GP.OUT, GP.GEN, GP.BOX, GP.LV
PIC = 'ship_bio_gemini.jpg'
SHIP_AT = (62, 64)          # where the jet sits on the plate canvas (sprite pixels)
BIO = np.array([(26, 8, 14), (64, 16, 28), (112, 36, 46), (164, 86, 80), (214, 182, 154), (238, 228, 204), (252, 248, 238)], float)
SEAM = np.array([(110, 20, 46), (210, 64, 110), (255, 140, 176)], float)
BONE = np.array([(150, 136, 112), (204, 192, 166), (236, 228, 206), (252, 248, 236)], float)

def ramp(R, t):
    t = np.clip(t, 0, 1) * (len(R) - 1); i = np.minimum(np.floor(t).astype(int), len(R) - 2); f = (t - i)[..., None]
    return R[i] * (1 - f) + R[i + 1] * f

def lum(c): return (0.3 * c[..., 0] + 0.59 * c[..., 1] + 0.11 * c[..., 2]) / 255

def seam_of(c): return (c[..., 0] > c[..., 1] + 50) & (c[..., 2] > c[..., 1] + 15)

def grade(c):
    """flat paint into living colour: shadow faces sink to oxblood, lit faces stay bone, seams glow pink"""
    c = c.astype(float); L = lum(c); out = ramp(BIO, L ** 1.15)
    s = seam_of(c); out[s] = ramp(SEAM, np.minimum(1, L[s] * 1.7))
    return out.astype(np.uint8)

def source():
    a = np.array(Image.open(os.path.join(GEN, PIC)).convert('RGB')).astype(np.int64)
    ok = GHS.keyed(a.astype(np.int16)) & ~((a[..., 0] > a[..., 1] + 60) & (a[..., 2] > a[..., 1] + 60) & (a[..., 1] < 80)) & (a.sum(-1) > 110)
    S = np.zeros((a.shape[0] + 1, a.shape[1] + 1, 3), np.int64); N = np.zeros((a.shape[0] + 1, a.shape[1] + 1), np.int64)
    S[1:, 1:] = np.cumsum(np.cumsum(a * ok[..., None], 0), 1); N[1:, 1:] = np.cumsum(np.cumsum(ok, 0), 1)
    return S, N, a.shape[1] / (BOX[2] - BOX[0]), a.shape[0] / (BOX[3] - BOX[1])

def sample(src, X, Y):
    """the picture's average colour over a canvas pixel's footprint at canvas position X, Y (arrays)"""
    S, N, kx, ky = src; H, W = N.shape[0] - 1, N.shape[1] - 1
    gx = (X - BOX[0]) * kx; gy = (Y - BOX[1]) * ky
    x0 = np.clip(np.round(gx - kx / 2).astype(int), 0, W); x1 = np.clip(np.round(gx + kx / 2).astype(int), 0, W)
    y0 = np.clip(np.round(gy - ky / 2).astype(int), 0, H); y1 = np.clip(np.round(gy + ky / 2).astype(int), 0, H)
    n = N[y1, x1] - N[y0, x1] - N[y1, x0] + N[y0, x0]
    tot = S[y1, x1] - S[y0, x1] - S[y1, x0] + S[y0, x0]
    rgb = np.zeros(X.shape + (3,), np.uint8); good = n > kx * ky * 0.35
    rgb[good] = (tot[good] / n[good][:, None]).astype(np.uint8)
    return rgb, good

def owners():
    """which plate (or the jet, 99) is on top at each canvas pixel in the picture's layout"""
    own = np.full((240, 208), -1, int)
    def put(i, im, c):
        a = im[..., 3] > 0; ys, xs = np.nonzero(a); ys = ys + c[1]; xs = xs + c[0]
        k = (ys >= 0) & (ys < 240) & (xs >= 0) & (xs < 208); own[ys[k], xs[k]] = i
    for grp in (range(18, 36), range(6, 18)):
        for i in grp: im, c, *_ = GP.render(i, 0); put(i, im, c)
    put(99, np.array(Image.open(os.path.join(OUT, 'st_ship.png')).convert('RGBA')), SHIP_AT)
    for i in range(6): im, c, *_ = GP.render(i, 0); put(i, im, c)
    return own

def plate(i, lv, src, own):
    im, c, p, cw, ch = GP.render(i, lv); _, _, p0, _, _ = GP.render(i, 0)
    h, w = im.shape[:2]; a = im[..., 3] > 0; ink = GP.rim(a)
    M = GP.affine(p, p0) if len(p) == len(p0) else np.array([[1, 0, 0], [0, 1, 0]], float)
    yy, xx = np.mgrid[0:h, 0:w]
    tx = (c[0] + xx + 0.5) / 2 - cw / 2; ty = (c[1] + yy + 0.5) / 2 - ch / 2
    sx = M[0, 0] * tx + M[0, 1] * ty + M[0, 2]; sy = M[1, 0] * tx + M[1, 1] * ty + M[1, 2]
    X = (sx + cw / 2) * 2; Y = (sy + ch / 2) * 2
    xi = np.clip(X.astype(int), 0, 207); yi = np.clip(Y.astype(int), 0, 239)
    rgb, good = sample(src, X, Y)
    have = a & ~ink & good & (own[yi, xi] == i)
    if not have.any(): have = a & ~ink & good
    rgb = GP.fill(rgb, have, a & ~ink)
    out = np.zeros_like(im); out[a, :3] = grade(rgb)[a]; out[a, 3] = 255; out[ink, :3] = GP.OLC
    return out

def ship(src, own):
    st = np.array(Image.open(os.path.join(OUT, 'st_ship.png')).convert('RGBA')); h, w = st.shape[:2]
    a = st[..., 3] > 0; ink = GP.rim(a); yy, xx = np.mgrid[0:h, 0:w]
    X = SHIP_AT[0] + xx + 0.5; Y = SHIP_AT[1] + yy + 0.5
    rgb, good = sample(src, X, Y)
    vis = a & ~ink & good & (own[np.clip(Y.astype(int), 0, 239), np.clip(X.astype(int), 0, 207)] == 99)
    g = grade(rgb)
    # where plates hid the jet: its own shading, graded into the same palette (dark steel holes stay dark)
    L = lum(st[..., :3].astype(float)); own_c = ramp(BIO, np.clip(L * 1.05, 0, 1) ** 1.1).astype(np.uint8)
    out = st.copy(); body = a & ~ink
    out[body, :3] = own_c[body]; out[vis, :3] = g[vis]; out[ink, :3] = GP.OLC
    return out

def glow(px):
    c = px[..., :3].astype(int); a = px[..., 3] > 0
    s = a & seam_of(c)
    g = np.zeros(px.shape, np.uint8); g[s] = (255, 90, 140, 255)
    im = np.array(Image.fromarray(g).filter(ImageFilter.GaussianBlur(1.6))).astype(np.float32)
    im[..., 3] = np.minimum(255, im[..., 3] * 2.0)
    out = Image.fromarray(im.astype(np.uint8))
    old = np.array(Image.open(os.path.join(OUT, 'st_ship_glow.png')).convert('RGBA'))
    cyan = (old[..., 2].astype(int) > old[..., 0] + 20) & (np.arange(old.shape[0])[:, None] > 95)
    oc = old.copy(); oc[~cyan] = 0; out.alpha_composite(Image.fromarray(oc))
    return out

def calcify(px):
    """a held plate turning to bone, as on the steel skin: bleached toward bone, ink and alpha kept"""
    out = px.copy(); a = px[..., 3] > 0; c = px[..., :3].astype(float)
    ink = (np.abs(c - GP.OLC).sum(-1) < 6)
    b = ramp(BONE, lum(c) * 1.1); m = a & ~ink
    out[m, :3] = (c[m] * 0.3 + b[m] * 0.7).astype(np.uint8)
    return out

def main():
    src = source(); own = owners()
    man_p = os.path.join(OUT, 'manifest.json'); man = json.load(open(man_p))
    for i in range(36):
        for lv in range(LV):
            px = plate(i, lv, src, own); k = 'lp%d_%d' % (lv, i)
            Image.fromarray(px, 'RGBA').save(os.path.join(OUT, 'sb_' + k + '.png')); man['sb_' + k] = dict(man['st_' + k])
            Image.fromarray(calcify(px), 'RGBA').save(os.path.join(OUT, 'sb_lpm%d_%d.png' % (lv, i))); man['sb_lpm%d_%d' % (lv, i)] = dict(man['st_lpm%d_%d' % (lv, i)])
    sp = ship(src, own); Image.fromarray(sp, 'RGBA').save(os.path.join(OUT, 'sb_ship.png')); man['sb_ship'] = dict(man['st_ship'])
    glow(sp).save(os.path.join(OUT, 'sb_ship_glow.png')); man['sb_ship_glow'] = dict(man['st_ship_glow'])
    srcim = Image.fromarray(sp, 'RGBA'); pal = roll.palette(srcim)
    for r in range(1, roll.N + 1):
        roll.frame(srcim, r * roll.STEP, pal).save(os.path.join(OUT, 'sb_ship_r%d.png' % r)); man['sb_ship_r%d' % r] = dict(man['st_ship_r%d' % r])
    json.dump(man, open(man_p, 'w'), indent=1, sort_keys=True)
    print('grown skin: %d plate sprites, the jet and its roll frames' % (36 * LV * 2))

if __name__ == '__main__': main()
