# The Pike, the second ship (SHIP 1), which took the Gull's place on Dec 4 (Pat: "We did it! The Pike is done!").
# From Pat's Gemini pictures: the shell (art/gen/ship_pike_base_gemini.png) and his dart jet repainted in the Pike's
# gunmetal with deep gold panels (art/gen/ship_pike_jet_painted.png, from ship_pike_jet_gemini.png, via bronze.py).
# The fold Pat picked (preview https://claude.ai/artifact/1cSejun2SeFGviyLGaBMrA, fold B): the nose cone slides back
# under the core, the two prongs (which sit lower than the nose in the base form) ride forward and close into one
# point, the side wings bend back at the panels beside the core with copies of their root fanning out to fill the
# gap, and the tail fins turn inward.
# natlib.py reads Gemini's pixel grid back to one cell a pixel. The shell is laid out at that size (NS = 2 native px a
# unit), which stands it as tall as the Spire's shell; its core is cut open so the jet's beating heart shows, the same
# core every ship shows. The jet is drawn at 0.6, about the Lancer's jet height.
# Dec 6 (art rule 1, one pixel size): each fold level is then shrunk, keeping its ink and lit trim, to S = 1.15 sprite
# px a unit, one sprite px to 2 screen px at SHIP_S 1.15, like every ship and enemy (it was drawn at 2, a little finer).
# Each fold level is drawn whole (as in the preview) and cut into the 36 plates: every pixel goes to the plate whose
# part is on top there, so the plates never overlap. A side's plates: ring 0 the body (3), ring 1 the nose (2) and
# prong pod (4), ring 2 the wing (6, the fanned root copies go with its root piece) and tail fin (3), each part cut
# from the core outward.
# Writes art/pixel/pk_ship, pk_lp{lv}_{p}, pk_lpm{lv}_{p}, pk_lpr_{p} with manifest entries, and
# src/game/06c8-pike-plates.js. Run from the repo root: python3 tools/art/pike/pike.py
import os, sys, json, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, '..', 'spire', 'gemini'))
sys.path.insert(0, os.path.join(HERE, '..', 'fx')); sys.path.insert(0, os.path.join(HERE, '..', 'fx', 'lancer'))
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..')); OUT = os.path.join(ROOT, 'art', 'pixel'); GEN = os.path.join(ROOT, 'art', 'gen')
NS = 2.0         # native shell px per game unit (the layout below is in these)
S = 1.15         # sprite px per game unit, shell and jet: at SHIP_S 1.15 one sprite px is 2 screen px
K = S / NS       # native px to sprite px
JK = 0.6         # the jet's size against its picture
INK_T = 0.4      # a sprite px turns ink when 0.4 of its area is ink: the shrink is only 0.575, so a 0.3 share darkened every
                 # one-px panel line into a thick one
LV = 6           # fold levels
PAD = 4          # rows added above the picture so the closed prongs have room
CX = 93          # the picture's centre column
OX, OY = 92.76, 96.71 + PAD   # the core's centre (padded picture px)
HOLE = 7.5       # the core opening's radius (px)
PRONG_DROP = 18  # Dec 4, Pat: in the base form the prongs sit this much lower than the nose cone
CUT = {'body': 3, 'nose': 2, 'pod': 4, 'wing': 6, 'fin': 3}
RING = [[('body', k) for k in range(3)],
        [('nose', k) for k in range(2)] + [('pod', k) for k in range(4)],
        [('wing', k) for k in range(6)] + [('fin', k) for k in range(3)]]

def ss(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)

def load():
    from natlib import nat
    a, _ = nat(os.path.join(GEN, 'ship_pike_base_gemini.png'))
    return np.pad(a, ((PAD, 0), (0, 0), (0, 0)))

def paste(out, lab, src, srcl, msk, piv, ang, off):
    """the masked pixels of src, turned ang degrees about piv and moved by off, into out; their labels (srcl) into lab"""
    H, W = out.shape[:2]; ys, xs = np.where(msk)
    if not len(xs): return
    c, s = np.cos(np.radians(ang)), np.sin(np.radians(ang)); piv = np.asarray(piv, float); off = np.asarray(off, float)
    P = np.stack([xs - piv[0], ys - piv[1]], 1).astype(float)
    Q = np.stack([P[:, 0] * c - P[:, 1] * s, P[:, 0] * s + P[:, 1] * c], 1) + piv + off
    x0, y0 = np.floor(Q.min(0)).astype(int) - 1; x1, y1 = np.ceil(Q.max(0)).astype(int) + 1
    gy, gx = np.mgrid[max(0, y0):min(H, y1 + 1), max(0, x0):min(W, x1 + 1)]
    acc = np.zeros(gx.shape + (3,)); cov = np.zeros(gx.shape); L = np.full(gx.shape, -1)
    offs = [(0, 0)] if ang == 0 else [(i / 3 - 1 / 3, j / 3 - 1 / 3) for i in range(3) for j in range(3)]
    for ox, oy in offs:
        R = np.stack([gx + ox - piv[0] - off[0], gy + oy - piv[1] - off[1]], -1)
        sx = np.rint(R[..., 0] * c + R[..., 1] * s + piv[0]).astype(int); sy = np.rint(-R[..., 0] * s + R[..., 1] * c + piv[1]).astype(int)
        ok = (sx >= 0) & (sx < W) & (sy >= 0) & (sy < H); ok[ok] = msk[sy[ok], sx[ok]]
        acc[ok] += src[sy[ok], sx[ok], :3]; cov[ok] += 1
        take = ok & ((L < 0) | ((ox, oy) == (0, 0))); L[take] = srcl[sy[take], sx[take]]
    hit = cov >= len(offs) / 2
    out[gy[hit], gx[hit], :3] = (acc[hit] / cov[hit][:, None]).astype(np.uint8); out[gy[hit], gx[hit], 3] = 255
    lab[gy[hit], gx[hit]] = L[hit]

def parts(a):
    H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]; op = a[..., 3] > 0; Y = lambda v: v + PAD
    m = {}
    m['nose'] = op & (np.abs(xx - CX) <= 7.5) & (yy < Y(44))
    m['pod', -1] = op & (xx >= 64) & (xx <= 85.5) & (yy <= Y(70)); m['pod', 1] = op & (xx >= 100.5) & (xx <= 122) & (yy <= Y(70))
    m['wing', -1] = op & (xx <= 66) & (yy >= Y(66)) & (yy <= Y(114)); m['wing', 1] = op & (xx >= 120) & (yy >= Y(66)) & (yy <= Y(114))
    m['fin', -1] = op & (xx <= 73) & (yy >= Y(114)); m['fin', 1] = op & (xx >= 113) & (yy >= Y(114))
    allp = m['nose'] | m['pod', -1] | m['pod', 1] | m['wing', -1] | m['wing', 1] | m['fin', -1] | m['fin', 1]
    m['body'] = op & ~allp
    side = np.where(xx >= CX, 1, -1)
    for nm in ('nose', 'body'):
        mm = m.pop(nm); m[nm, -1] = mm & (side < 0); m[nm, 1] = mm & (side > 0)
    return m, xx, yy

def label(m, shape, vis=None):
    """each part side cut into its pieces from the core outward; returns the label map and the label of each
    (part, side, piece). With vis (the pixels that show in the open form) the cuts share out the pixels that show,
    so no plate grows on hidden: the low ends of the prongs, under the body while they sit low, go with the piece
    nearest the core."""
    L = np.full(shape, -1); ids = {}
    for (nm, sd), mm in m.items():
        ys, xs = np.nonzero(mm); X = xs + 0.5 - OX; Yv = ys + 0.5 - OY
        mx, my = X.mean(), Yv.mean(); Ln = math.hypot(mx, my) or 1
        t = X * mx / Ln + Yv * my / Ln; n = CUT[nm]
        tv = np.sort(t[vis[ys, xs]] if vis is not None and vis[ys, xs].any() else t)
        cuts = [tv[len(tv) * k // n] for k in range(1, n)]
        piece = np.searchsorted(cuts, t, side='right')
        for k in range(n): ids[nm, sd, k] = len(ids)
        L[ys, xs] = [ids[nm, sd, int(q)] for q in piece]
    return L, ids

def frame(a, m, L, ids, xx, u):
    """fold level u (0 open, 1 Focus): the whole shell and, for each pixel, which piece is on top"""
    out = np.zeros_like(a); lab = np.full(a.shape[:2], -1); Y = lambda v: v + PAD
    n = ss(u / 0.5)                                    # the nose slides back under the core
    for sd in (-1, 1): paste(out, lab, a, L, m['nose', sd], (0, 0), 0, (0, 38 * n))
    p = ss((u - 0.25) / 0.6); bump = np.sin(np.pi * min(1, max(0, (u - 0.8) / 0.2))) * 2
    for sd in (-1, 1):                                 # the prongs ride up out of their sleeves and close into a point
        piv = (CX + sd * 17, Y(70)); t = np.zeros_like(a); tl = np.full(lab.shape, -1); dn = PRONG_DROP * (1 - p)
        paste(t, tl, a, L, m['pod', sd], piv, -sd * 5 * p, (-sd * 6 * p, dn))
        paste(t, tl, a, L, m['pod', sd], piv, -sd * 5 * p, (-sd * 6 * p, dn - 10 * p - bump))
        if sd < 0: t[:, CX + 1:] = 0; tl[:, CX + 1:] = -1
        else: t[:, :CX + 1] = 0; tl[:, :CX + 1] = -1
        k = t[..., 3] > 0; out[k] = t[k]; lab[k] = tl[k]
    w = ss((u - 0.1) / 0.7)
    for sd in (-1, 1):                                 # the wings bend back; copies of the root fan out behind them
        piv = (CX + sd * 27, Y(84)); mm = m['wing', sd]
        root = mm & (np.abs(xx - (CX + sd * 27)) <= 7); rl = np.full(lab.shape, ids['wing', sd, 0])
        steps = max(1, int(52 * w / 4))
        for i in range(steps): paste(out, lab, a, rl, root, piv, sd * 52 * w * i / steps, (0, 0))
        paste(out, lab, a, L, mm, piv, sd * 52 * w, (0, 0))
    f = ss((u - 0.2) / 0.6)                            # the tail fins turn inward
    for sd in (-1, 1): paste(out, lab, a, L, m['fin', sd], (CX + sd * 21, Y(118)), sd * 18 * f, (0, 0))
    for sd in (-1, 1):
        k = m['body', sd]; out[k] = a[k]; lab[k] = L[k]
    return out, lab

def level(a, m, L, ids, xx, u):
    """level_nat shrunk to S: each sprite pixel takes the piece under its centre, or the nearest piece's"""
    from crisp import crisp
    cl, lab = level_nat(a, m, L, ids, xx, u)
    sm = crisp(cl, K, INK_T, 26, glow=True); h, w = sm.shape[:2]; yy, xs = np.mgrid[0:h, 0:w]
    from crisp import thin_ink
    sm = thin_ink(sm)
    sm[np.hypot((xs + 0.5) / K - OX, (yy + 0.5) / K - OY) < HOLE] = 0   # the core opening
    sy = np.clip(((yy + 0.5) / K).astype(int), 0, lab.shape[0] - 1); sx = np.clip(((xs + 0.5) / K).astype(int), 0, lab.shape[1] - 1)
    have = lab >= 0; _, (iy, ix) = nd.distance_transform_edt(~have, return_indices=True)
    l2 = lab[iy, ix][sy, sx]; l2[sm[..., 3] == 0] = -1
    return sm, l2

def level_nat(a, m, L, ids, xx, u):
    from clean import clean
    out, lab = frame(a, m, L, ids, xx, u)
    cl = clean(out)                                    # drops the drawn flames, closes the outline in ink
    cc, n = nd.label(cl[..., 3] > 0)                   # and any crumb the flames left behind
    if n > 1:
        sz = nd.sum(cl[..., 3] > 0, cc, range(1, n + 1)); cl[np.isin(cc, 1 + np.nonzero(sz < 20)[0])] = 0
    H, W = cl.shape[:2]; yy = np.mgrid[0:H, 0:W][0]
    cl[np.hypot(xx + 0.5 - OX, yy + 0.5 - OY) < HOLE] = 0   # the core opening
    op = cl[..., 3] > 0; have = lab >= 0
    _, (iy, ix) = nd.distance_transform_edt(~have, return_indices=True)
    lab2 = lab[iy, ix]; lab2[~op] = -1                 # ink ring pixels go to the nearest piece
    return cl, lab2

def main():
    from clean import shrink
    from mutate_plates import mutate, kind_of
    from rival import recolor
    a = load(); m, xx, yy = parts(a); L, ids = label(m, a.shape[:2])
    _, lab0 = level_nat(a, m, L, ids, xx, 0)               # what shows in the open form, back in the picture's place
    vis = np.zeros(lab0.shape, bool); H = lab0.shape[0]
    for (nm, sd), mm in m.items():
        ys, xs = np.nonzero(mm); dy = PRONG_DROP if nm == 'pod' else 0; ok = ys + dy < H
        vis[ys[ok], xs[ok]] = lab0[ys[ok] + dy, xs[ok]] == L[ys[ok], xs[ok]]
    L, ids = label(m, a.shape[:2], vis)
    lv_img = [level(a, m, L, ids, xx, lv / (LV - 1)) for lv in range(LV)]
    man = json.load(open(os.path.join(OUT, 'manifest.json')))
    for k in [k for k in man if k.startswith('pk_')]: del man[k]
    def save(nm, img, cx, cy):
        Image.fromarray(img, 'RGBA').save(os.path.join(OUT, nm + '.png'))
        man[nm] = {'w': img.shape[1] / S, 'h': img.shape[0] / S, 'px': round(-cx / S, 3), 'py': round(-cy / S, 3)}
    # the jet, its core on the ship's centre
    jt = np.array(Image.open(os.path.join(GEN, 'ship_pike_jet_painted.png')).convert('RGBA'))
    # shrunk keeping its ink lines (a box shrink smeared them), to S like the shell
    from crisp import crisp
    js = crisp(jt, JK * K, 0.3, 26, glow=True); h, w = js.shape[:2]; kx, ky = w / jt.shape[1], h / jt.shape[0]
    save('pk_ship', js, w / 2 - OX * kx, h / 2 - (OY - PAD) * ky)
    rows = [[None] * 36 for _ in range(LV)]; empty = []
    base = [0, 6, 18]
    for ri in range(3):
        for jj, (nm, kk) in enumerate(RING[ri]):
            for side, sd in ((0, 1), (1, -1)):
                i = base[ri] + 2 * jj + side; pid = ids[nm, sd, kk]
                for lv in range(LV):
                    cl, lab = lv_img[lv]; mk = lab == pid
                    if not mk.any():
                        empty.append((lv, i)); img = np.zeros((1, 1, 4), np.uint8); save('pk_lp%d_%d' % (lv, i), img, 0, 0)
                        continue
                    ys, xs = np.nonzero(mk); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
                    sub = cl[y0:y1 + 1, x0:x1 + 1].copy(); sub[~mk[y0:y1 + 1, x0:x1 + 1]] = 0
                    save('pk_lp%d_%d' % (lv, i), sub, (x0 + x1 + 1) / 2 - OX * K, (y0 + y1 + 1) / 2 - OY * K)
                    X = xs + 0.5 - OX * K; Yv = ys + 0.5 - OY * K; j = np.argmin(np.hypot(X, Yv))
                    rad = max(1.0, math.sqrt(min(len(xs) / S / S, 260) / math.pi))
                    g = lambda x, y: [round(x / S, 2), round(y / S, 2)]
                    rows[lv][i] = g(X.mean(), Yv.mean()) + [None, None] + g(X[j], Yv[j]) + [round(rad, 2)]
                for lv in range(LV):
                    im = Image.open(os.path.join(OUT, 'pk_lp%d_%d.png' % (lv, i))).convert('RGBA')
                    mm = mutate(im, kind_of(i)) if im.size != (1, 1) else im
                    mm.save(os.path.join(OUT, 'pk_lpm%d_%d.png' % (lv, i))); man['pk_lpm%d_%d' % (lv, i)] = dict(man['pk_lp%d_%d' % (lv, i)])
                im = Image.open(os.path.join(OUT, 'pk_lp0_%d.png' % i)).convert('RGBA')
                recolor(im).save(os.path.join(OUT, 'pk_lpr_%d.png' % i)); man['pk_lpr_%d' % i] = dict(man['pk_lp0_%d' % i])
    # a plate hidden under the others at some level keeps the place it has at the nearest level where it shows
    for lv, i in empty:
        near = min((abs(l2 - lv), l2) for l2 in range(LV) if rows[l2][i] is not None)[1]; rows[lv][i] = rows[near][i]
    json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1, sort_keys=True)
    js = ('// ---------- the Pike armour: plate data (generated by tools/art/pike/pike.py; do not edit) ----------\n'
          '// LP_P[level][plate] = [centre x, y, bead x, y, root x, y, radius], laid out like LP (06c-lancer-plates.js).\n'
          'const LP_P = %s;\n' % json.dumps(rows, separators=(',', ':')))
    open(os.path.join(ROOT, 'src', 'game', '06c8-pike-plates.js'), 'w').write(js)
    # Dec 7 ship touch-up: every sprite of the ship on the shared families (tools/art/shipfinish.py)
    sys.path.insert(0, os.path.join(HERE, '..')); from shipfinish import finish_ship; finish_ship('pk')
    print('pike: jet,', 36 * LV, 'plates; hidden at some level:', sorted(empty))
    # a check picture: every level whole, and the plates in alternating tints
    sh = lv_img[0][0].shape; sheet = Image.new('RGBA', (sh[1] * LV, sh[0] * 2), (11, 14, 26, 255))
    for lv, (cl, lab) in enumerate(lv_img):
        sheet.alpha_composite(Image.fromarray(cl), (lv * sh[1], 0))
        tint = np.zeros_like(cl); hue = (lab * 47 % 360); op = lab >= 0
        rgb = np.stack([128 + 100 * np.cos(np.radians(hue + o)) for o in (0, 120, 240)], -1)
        tint[op, :3] = rgb[op].astype(np.uint8); tint[op, 3] = 255
        sheet.alpha_composite(Image.fromarray(tint), (lv * sh[1], sh[0]))
    sheet.save(os.path.join(sys.argv[1] if len(sys.argv) > 1 else '/tmp', 'pike_sheet.png'))

if __name__ == '__main__': main()
