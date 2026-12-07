# The Halo, the third ship (SHIP 2), rebuilt Dec 6 the Spire way from Pat's Gemini pictures.
# The shell is Pat's Gemini Halo (art/gen/ship_halo_shell_gemini.jpg): a stout jet with side pods whose prongs lean
# in, low clipped wings and blade arcs from the wingtips to beside the nose. The jet is his Gemini jet tinted deep
# violet (art/gen/ship_halo_jet_violet.png; Pat Dec 6: "Yes" to the tint).
# The fold Pat approved Dec 5 (https://claude.ai/artifact/G4HVn79TqGCCJFpohG2B3z) as built on the new pictures Dec 6
# (https://claude.ai/artifact/ADim3ahF81bRQ3zvxQUXoL, "Looks good"): the pods slide in under the body till the
# prongs meet the nose cone; the wings ride forward along the pods and turn a touch in, so the blade tips join into
# one ring ahead of the nose. The game draws a pulsing violet sight at the join (HALO_SIGHT, 17-draw-ship.js).
# The shell is drawn so its core matches the Pike's (cores in scale, Pat Dec 4): NAT picture px a unit, shrunk keeping
# its ink lines to S sprite px a unit. The jet sits core on core at JK of the shell picture's size, as in the preview,
# which hides it under the armour and keeps its core the size of the other jets'.
# Each fold level is drawn whole and cut into the 36 plates: every pixel goes to the plate whose part is on top there.
# A side's plates: ring 0 the body (3, its lowest holds the engines, whose nozzles fire once it is on), ring 1 the nose
# (2) and pod (4), ring 2 the wing and blade (9), each part cut from the core outward.
# Writes art/pixel/sh_ship, sh_lp{lv}_{p}, sh_lpm{lv}_{p}, sh_lpr_{p} with manifest entries, and
# src/game/06c4-halo-plates.js. Run from the repo root: python3 tools/art/halo/halo.py [sheet dir]
import os, sys, json, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'pike')); sys.path.insert(0, os.path.join(HERE, '..', 'spire', 'gemini'))
sys.path.insert(0, os.path.join(HERE, '..', 'fx')); sys.path.insert(0, os.path.join(HERE, '..', 'fx', 'lancer'))
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..')); OUT = os.path.join(ROOT, 'art', 'pixel'); GEN = os.path.join(ROOT, 'art', 'gen')
PAD = 24                  # rows added above the picture: the blade tips rise past its top in Focus
C = 190.8                 # the shell picture's centre column
OX, OY = 190.8, 269.8 + PAD   # its core's centre (picture px)
PINK = 19.4               # its core's pink radius
NAT = PINK / (9 / 2.8)    # picture px a unit: the core then matches the Mantis's and the Pike's
S = 1.15                   # sprite px a unit, the shared jet's: at SHIP_S 1.15 one sprite px is 2 screen px (Dec 6, art rule 1; was 2.3)
JK = 0.35                 # the jet picture against the shell picture (as in the preview)
JOX, JOY = 480.3, 592.9   # the jet picture's core
LV = 6
HOLE = 3.75 * NAT         # the core opening's radius (picture px): the Pike's 7.5 px at 2 a unit
POD_IN, WING_IN, FWD, ROT = 22, 22, 60, 3.0   # the fold, picture px and degrees (the preview's)
PIV = (100, 400 + PAD)    # the left wing turns about its root's foot
TIP = (150, 58 + PAD)     # the left blade's tip
CUT = {'body': 3, 'nose': 2, 'pod': 4, 'wing': 9}
RING = [[('body', k) for k in range(3)],
        [('nose', k) for k in range(2)] + [('pod', k) for k in range(4)],
        [('wing', k) for k in range(9)]]
INK = (14, 18, 26, 255)

def ss(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)

def load():
    a = np.array(Image.open(os.path.join(GEN, 'ship_halo_shell_gemini.jpg')).convert('RGB')).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; H, W = a.shape[:2]; yy = np.mgrid[0:H, 0:W][0]
    out = np.zeros((H, W, 4), np.uint8); out[..., :3] = a; out[..., 3] = 255
    out[(r - g > 70) & (b - g > 70)] = 0                                   # the magenta ground
    out[(yy > 440) & (((b - r > 40) & (g > 120)) | ((r > 190) & (g > 190) & (b > 190)))] = 0   # the drawn engine flames: the game draws its own
    return np.concatenate([np.zeros((PAD, W, 4), np.uint8), out])

def parts(a):
    H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]; op = a[..., 3] > 0; y0 = yy - PAD
    m = {}
    for sd in (-1, 1):
        x = xx if sd < 0 else 2 * C - xx
        edge = np.where(y0 < 292, 95, 100)
        wing = op & ((x < edge) | ((y0 < 108) & (x < 160)))
        pod = op & (x >= edge) & (x < 146) & (y0 >= 108)
        # bits of the blade caught in the pod's box go back to the wing
        lab, n = nd.label(pod); sz = nd.sum(np.ones_like(lab), lab, range(1, n + 1))
        stray = pod & (lab != int(np.argmax(sz)) + 1); pod &= ~stray; wing |= stray
        m['wing', sd] = wing; m['pod', sd] = pod
    cen = op & ~(m['wing', -1] | m['wing', 1] | m['pod', -1] | m['pod', 1])
    side = np.where(xx >= C, 1, -1)
    for nm, mm in (('nose', cen & (y0 < 178)), ('body', cen & (y0 >= 178))):
        m[nm, -1] = mm & (side < 0); m[nm, 1] = mm & (side > 0)
    return m

def label(m, shape):
    L = np.full(shape, -1); ids = {}
    for (nm, sd), mm in m.items():
        ys, xs = np.nonzero(mm); X = xs + 0.5 - OX; Yv = ys + 0.5 - OY
        mx, my = X.mean(), Yv.mean(); Ln = math.hypot(mx, my) or 1
        t = X * mx / Ln + Yv * my / Ln; n = CUT[nm]; tv = np.sort(t)
        cuts = [tv[len(tv) * k // n] for k in range(1, n)]
        piece = np.searchsorted(cuts, t, side='right')
        for k in range(n): ids[nm, sd, k] = len(ids)
        L[ys, xs] = [ids[nm, sd, int(q)] for q in piece]
    return L, ids

def put(out, lab, a, L, mm, dx, dy, rot=0.0, piv=None):
    """lay a part over out at a shift, turned rot degrees (clockwise on screen) about piv"""
    src = a.copy(); src[~mm] = 0; ls = np.where(mm, L + 1, 0).astype(np.int32)
    if rot:
        src = np.array(Image.fromarray(src).rotate(-rot, resample=Image.NEAREST, center=piv))
        ls = np.array(Image.fromarray(ls, 'I').rotate(-rot, resample=Image.NEAREST, center=piv))
    ys, xs = np.nonzero(src[..., 3] > 0); ny, nx = ys + dy, xs + dx; H, W = out.shape[:2]
    ok = (ny >= 0) & (ny < H) & (nx >= 0) & (nx < W) & (ls[ys, xs] > 0)
    out[ny[ok], nx[ok]] = src[ys[ok], xs[ok]]; lab[ny[ok], nx[ok]] = ls[ys[ok], xs[ok]] - 1

def moves(u):
    e = ss(u); return POD_IN * ss(u / 0.6), WING_IN * e, FWD * e, ROT * ss((u - 0.35) / 0.65)

def frame(a, m, L, u):
    out = np.zeros_like(a); lab = np.full(a.shape[:2], -1)
    pin, win, wf, rot = moves(u)
    for sd in (-1, 1):   # the wings first, under everything
        piv = PIV if sd < 0 else (2 * C - PIV[0], PIV[1])
        put(out, lab, a, L, m['wing', sd], -sd * round(win), -round(wf), sd * -rot, piv)
    for sd in (-1, 1): put(out, lab, a, L, m['pod', sd], -sd * round(pin), 0)   # the pods slide in under the body
    for nm in ('nose', 'body'):
        for sd in (-1, 1):
            k = m[nm, sd]; out[k] = a[k]; lab[k] = L[k]
    return out, lab

def level(a, m, L, u):
    from clean import clean
    from crisp import crisp, thin_ink
    out, lab = frame(a, m, L, u)
    cl = clean(out, flames=False)
    k = S / NAT; sm = thin_ink(crisp(cl, k, 0.3, 26, glow=True)); h, w = sm.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    sm[np.hypot((xx + 0.5) / k - OX, (yy + 0.5) / k - OY) < HOLE] = 0   # the core opening
    sy = np.clip(((yy + 0.5) / k).astype(int), 0, lab.shape[0] - 1); sx = np.clip(((xx + 0.5) / k).astype(int), 0, lab.shape[1] - 1)
    have = lab >= 0; _, (iy, ix) = nd.distance_transform_edt(~have, return_indices=True)
    l2 = lab[iy, ix][sy, sx]; l2[sm[..., 3] == 0] = -1
    return sm, l2

def tip_at(u):
    """the left blade tip's place at fold level u (picture px)"""
    pin, win, wf, rot = moves(u); th = math.radians(rot); vx, vy = TIP[0] - PIV[0], TIP[1] - PIV[1]
    return PIV[0] + vx * math.cos(th) - vy * math.sin(th) + win, PIV[1] + vx * math.sin(th) + vy * math.cos(th) - wf

def main():
    from clean import clean
    from crisp import crisp
    from mutate_plates import mutate, kind_of
    from rival import recolor
    a = load(); m = parts(a); L, ids = label(m, a.shape[:2])
    lv_img = [level(a, m, L, lv / (LV - 1)) for lv in range(LV)]
    k = S / NAT; ox, oy = OX * k, OY * k
    man = json.load(open(os.path.join(OUT, 'manifest.json')))
    for key in [key for key in man if key.startswith('sh_')]: del man[key]
    for f in os.listdir(OUT):
        if f.startswith('sh_') and f.endswith('.png'): os.remove(os.path.join(OUT, f))
    def save(nm, img, cx, cy):
        Image.fromarray(img, 'RGBA').save(os.path.join(OUT, nm + '.png'))
        man[nm] = {'w': img.shape[1] / S, 'h': img.shape[0] / S, 'px': round(-cx / S, 3), 'py': round(-cy / S, 3)}
    # the jet, its core on the ship's centre
    jt = clean(np.array(Image.open(os.path.join(GEN, 'ship_halo_jet_violet.png')).convert('RGBA')), flames=True)
    kj = JK * S / NAT; js = crisp(jt, kj, 0.3, 26, glow=True); h, w = js.shape[:2]; kx, ky = w / jt.shape[1], h / jt.shape[0]
    save('sh_ship', js, w / 2 - JOX * kx, h / 2 - JOY * ky)
    rows = [[None] * 36 for _ in range(LV)]; empty = []
    base = [0, 6, 18]
    for ri in range(3):
        for jj, (nm, kk) in enumerate(RING[ri]):
            for side, sd in ((0, 1), (1, -1)):
                i = base[ri] + 2 * jj + side; pid = ids[nm, sd, kk]
                for lv in range(LV):
                    cl, lab = lv_img[lv]; mk = lab == pid
                    if not mk.any():
                        empty.append((lv, i)); save('sh_lp%d_%d' % (lv, i), np.zeros((1, 1, 4), np.uint8), 0, 0)
                        continue
                    ys, xs = np.nonzero(mk); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
                    sub = cl[y0:y1 + 1, x0:x1 + 1].copy(); sub[~mk[y0:y1 + 1, x0:x1 + 1]] = 0
                    save('sh_lp%d_%d' % (lv, i), sub, (x0 + x1 + 1) / 2 - ox, (y0 + y1 + 1) / 2 - oy)
                    X = xs + 0.5 - ox; Yv = ys + 0.5 - oy; j = np.argmin(np.hypot(X, Yv))
                    rad = max(1.0, math.sqrt(min(len(xs) / S / S, 260) / math.pi))
                    g = lambda x, y: [round(x / S, 2), round(y / S, 2)]
                    rows[lv][i] = g(X.mean(), Yv.mean()) + [None, None] + g(X[j], Yv[j]) + [round(rad, 2)]
                for lv in range(LV):
                    im = Image.open(os.path.join(OUT, 'sh_lp%d_%d.png' % (lv, i))).convert('RGBA')
                    mm = mutate(im, kind_of(i)) if im.size != (1, 1) else im
                    mm.save(os.path.join(OUT, 'sh_lpm%d_%d.png' % (lv, i))); man['sh_lpm%d_%d' % (lv, i)] = dict(man['sh_lp%d_%d' % (lv, i)])
                im = Image.open(os.path.join(OUT, 'sh_lp0_%d.png' % i)).convert('RGBA')
                recolor(im).save(os.path.join(OUT, 'sh_lpr_%d.png' % i)); man['sh_lpr_%d' % i] = dict(man['sh_lp0_%d' % i])
    for lv, i in empty:
        near = min((abs(l2 - lv), l2) for l2 in range(LV) if rows[l2][i] is not None)[1]; rows[lv][i] = rows[near][i]
    json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1, sort_keys=True)
    # the sight: where the blade tips meet in Focus (units from the core), and the plates that hold the two tips
    tx, ty = tip_at(1); sight = [0, round((ty + 3 - OY) / NAT, 2)]
    tipx, tipy = TIP[0], TIP[1]
    tips = [base[2] + 2 * jj + side for jj, (nm, kk) in enumerate(RING[2]) for side, sd in ((0, 1), (1, -1))
            if ids[nm, sd, kk] in (L[tipy + 2, tipx - 2], L[tipy + 2, round(2 * C - tipx + 2)])]
    src = ('// ---------- the Halo armour: plate data (generated by tools/art/halo/halo.py; do not edit) ----------\n'
           '// LP_H[level][plate] = [centre x, y, bead x, y, root x, y, radius], laid out like LP (06c-lancer-plates.js).\n'
           'const LP_H = %s;\n'
           '// the violet sight where the blade tips meet in Focus (units from the core), and the plates holding the tips\n'
           'const HALO_SIGHT = %s, HALO_TIPS = %s;\n' % (json.dumps(rows, separators=(',', ':')), json.dumps(sight), json.dumps(tips)))
    open(os.path.join(ROOT, 'src', 'game', '06c4-halo-plates.js'), 'w').write(src)
    # Dec 7 ship touch-up: every sprite of the ship on the shared families (tools/art/shipfinish.py)
    sys.path.insert(0, os.path.join(HERE, '..')); from shipfinish import finish_ship; finish_ship('sh')
    print('halo: jet', js.shape[1], 'x', js.shape[0], '; shell', lv_img[0][0].shape[1], 'x', lv_img[0][0].shape[0],
          ';', 36 * LV, 'plates; sight', sight, 'tips', tips, '; hidden at some level:', sorted(empty))
    sh = lv_img[0][0].shape; sheet = Image.new('RGBA', (sh[1] * LV, sh[0] * 2), (42, 45, 56, 255))
    for lv, (cl, lab) in enumerate(lv_img):
        sheet.alpha_composite(Image.fromarray(js), (round(lv * sh[1] + ox - JOX * kx), round(oy - JOY * ky)))
        sheet.alpha_composite(Image.fromarray(cl), (lv * sh[1], 0))
        tint = np.zeros_like(cl); hue = (lab * 47 % 360); op = lab >= 0
        rgb = np.stack([128 + 100 * np.cos(np.radians(hue + o)) for o in (0, 120, 240)], -1)
        tint[op, :3] = rgb[op].astype(np.uint8); tint[op, 3] = 255
        sheet.alpha_composite(Image.fromarray(tint), (lv * sh[1], sh[0]))
    sheet.save(os.path.join(sys.argv[1] if len(sys.argv) > 1 else '/tmp', 'halo_sheet.png'))

if __name__ == '__main__': main()
