# The Mantis, the fourth ship (SHIP 3), rebuilt Dec 5 the Spire way from Pat's Gemini pictures.
# The shell is Pat's Horns B shell (art/gen/ship_mantis_shell_gemini.png) with its tail fins trimmed, read back to one
# cell a pixel (art/gen/ship_mantis_shell_native.png). The jet is his third jet with the forward prongs, its waist
# bulked by hand and its swept wings flipped forward and lowered over the prong tips (art/gen/ship_mantis_jet_native.png;
# Pat: "flip the wings upside down on the jet... I think it will hide the wings in focus mode").
# The fold Pat settled (preview https://claude.ai/artifact/UrL3X7AQCXqeKWMg2GwLMZ): the blades make a short slide
# forward till their inner shoulders reach the top of the air vents beside the nose cone, then move in till they line
# up with the jet's wings, "a smidge wider". The nose, body and tail stay put; the jet's dark wings show under the
# blades in Focus.
# The shell is drawn so its core matches the Pike's (cores in scale, Pat Dec 4): NAT picture px a unit, then shrunk
# keeping its ink lines to S sprite px a unit (one sprite px 2 screen px at SHIP_S 1.15). The jet sits core on core
# at JK of the shell picture's size, as in the preview.
# Each fold level is drawn whole at the picture's size and cut into the 36 plates: every pixel goes to the plate whose
# part is on top there, so the plates never overlap. A side's plates: ring 0 the body (3, its lowest holds the engine
# pods, whose nozzles fire once it is on), ring 1 the nose (2) and tail fin (4), ring 2 the blade (9), each part cut
# from the core outward.
# Writes art/pixel/sm_ship, sm_lp{lv}_{p}, sm_lpm{lv}_{p}, sm_lpr_{p} with manifest entries, and
# src/game/06c5-mantis-plates.js. Run from the repo root: python3 tools/art/mantis/mantis.py [sheet dir]
import os, sys, json, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'pike')); sys.path.insert(0, os.path.join(HERE, '..', 'spire', 'gemini'))
sys.path.insert(0, os.path.join(HERE, '..', 'fx')); sys.path.insert(0, os.path.join(HERE, '..', 'fx', 'lancer'))
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..')); OUT = os.path.join(ROOT, 'art', 'pixel'); GEN = os.path.join(ROOT, 'art', 'gen')
NAT = 2.8        # shell picture px a unit: its core (pink r 9 px, ring to 14.5) then matches the Pike's (r 6, ring 10.5 at 2)
S = 1.15          # sprite px a unit, the shared jet's: at SHIP_S 1.15 one sprite px is 2 screen px (Dec 6, art rule 1; was 2.3)
JK = 0.85        # the jet against the shell picture (as in the preview)
LV = 6           # fold levels
C = 73           # the shell picture's centre column
OX, OY = 72.7, 124.4      # its core's centre (picture px)
JOX, JOY = 57.4, 96.8     # the jet picture's core
HOLE = 3.75 * NAT         # the core opening's radius (picture px): the Pike's 7.5 px at 2 a unit
SLIDE = 108 - 68          # the blades' inner shoulder (row 108) rises to the top outer corner of the nose vents (row 68)
INW = 24 - 8 - 3          # in till the blades' outer edges (x 8) line up with the jet wings' (x 24), less a smidge
CUT = {'body': 3, 'nose': 2, 'fin': 4, 'wing': 9}
RING = [[('body', k) for k in range(3)],
        [('nose', k) for k in range(2)] + [('fin', k) for k in range(4)],
        [('wing', k) for k in range(9)]]

def ss(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)

def load():
    a = np.array(Image.open(os.path.join(GEN, 'ship_mantis_shell_native.png')).convert('RGBA'))
    H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]
    a[(yy >= 200) & (np.abs(xx - C) < 18)] = 0     # the drawn engine flames under the pods: the game draws its own
    return a

def parts(a):
    H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]; dx = np.abs(xx - C); op = a[..., 3] > 0
    aft = op & (((yy >= 172) & (dx >= 13)) | ((yy >= 188) & (dx >= 6)))
    m = {}
    wing = op & ~aft & (yy >= 50) & ((dx >= 24) | ((yy >= 108) & (dx >= 21.5)))
    fin = aft & ((yy < 188) | (dx >= 18))                # the swept tail fins; the engine pods stay with the body
    nose = op & ~wing & ~fin & (yy < 88)                 # the nose cone and its vents
    body = op & ~wing & ~fin & ~nose
    side = np.where(xx >= C, 1, -1)
    for nm, mm in (('wing', wing), ('fin', fin), ('nose', nose), ('body', body)):
        m[nm, -1] = mm & (side < 0); m[nm, 1] = mm & (side > 0)
    return m, xx, yy

def label(m, shape):
    """each part side cut into its pieces from the core outward"""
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

def put(out, lab, a, L, mm, dx, dy):
    ys, xs = np.nonzero(mm); ny, nx = ys + dy, xs + dx; H, W = out.shape[:2]
    ok = (ny >= 0) & (ny < H) & (nx >= 0) & (nx < W)
    out[ny[ok], nx[ok]] = a[ys[ok], xs[ok]]; lab[ny[ok], nx[ok]] = L[ys[ok], xs[ok]]

def frame(a, m, L, u):
    """fold level u (0 open, 1 Focus): the whole shell and, for each pixel, which piece is on top"""
    out = np.zeros_like(a); lab = np.full(a.shape[:2], -1)
    s = ss(u / 0.55); w = ss((u - 0.45) / 0.55)           # the short slide forward, then in
    for sd in (-1, 1): put(out, lab, a, L, m['wing', sd], -sd * round(INW * w), -round(SLIDE * s))
    for nm in ('fin', 'nose', 'body'):                    # the rest stays put, over the blades
        for sd in (-1, 1):
            k = m[nm, sd]; out[k] = a[k]; lab[k] = L[k]
    return out, lab

def level(a, m, L, u):
    from clean import clean
    from crisp import crisp, thin_ink
    out, lab = frame(a, m, L, u)
    cl = clean(out, flames=False)                         # the magenta fringe off, the outline closed in ink
    k = S / NAT; sm = thin_ink(crisp(cl, k, 0.3, 26, glow=True)); h, w = sm.shape[:2]
    # Dec 7 ship touch-up: the whole level on the shared families and its mottled Gemini steel smoothed before the cut,
    # so the plates' seams agree (tools/art/shipfinish.py)
    sys.path.insert(0, os.path.join(HERE, '..')); from shipfinish import finish; sm = finish(sm, 'sm', smooth=True)
    yy, xx = np.mgrid[0:h, 0:w]
    sm[np.hypot((xx + 0.5) / k - OX, (yy + 0.5) / k - OY) < HOLE] = 0   # the core opening
    # each sprite pixel takes the piece under its centre, or the nearest piece's
    sy = np.clip(((yy + 0.5) / k).astype(int), 0, lab.shape[0] - 1); sx = np.clip(((xx + 0.5) / k).astype(int), 0, lab.shape[1] - 1)
    have = lab >= 0; _, (iy, ix) = nd.distance_transform_edt(~have, return_indices=True)
    l2 = lab[iy, ix][sy, sx]; l2[sm[..., 3] == 0] = -1
    return sm, l2

def jet_flames(j):
    """the jet's drawn engine flames off (the game draws its own): blue-white inside the bells goes to ink, below them
    to nothing. The mint trim (green over blue) stays."""
    j = j.copy(); H, W = j.shape[:2]; yy = np.mgrid[0:H, 0:W][0]
    r, g, b = [j[..., c].astype(int) for c in range(3)]
    fl = (j[..., 3] > 0) & (yy >= 150) & (((b - r > 40) & (b >= g)) | ((r > 200) & (g > 200) & (b > 200)))
    j[fl & (yy <= 157)] = (14, 18, 26, 255); j[fl & (yy > 157)] = 0
    return j

def main():
    from clean import clean
    from crisp import crisp
    from mutate_plates import mutate, kind_of
    from rival import recolor
    a = load(); m, xx, yy = parts(a); L, ids = label(m, a.shape[:2])
    lv_img = [level(a, m, L, lv / (LV - 1)) for lv in range(LV)]
    k = S / NAT; ox, oy = OX * k, OY * k                   # the core in sprite px
    man = json.load(open(os.path.join(OUT, 'manifest.json')))
    for key in [key for key in man if key.startswith('sm_')]: del man[key]
    for f in os.listdir(OUT):
        if f.startswith('sm_') and f.endswith('.png'): os.remove(os.path.join(OUT, f))
    def save(nm, img, cx, cy):
        Image.fromarray(img, 'RGBA').save(os.path.join(OUT, nm + '.png'))
        man[nm] = {'w': img.shape[1] / S, 'h': img.shape[0] / S, 'px': round(-cx / S, 3), 'py': round(-cy / S, 3)}
    # the jet, its core on the ship's centre
    jt = clean(jet_flames(np.array(Image.open(os.path.join(GEN, 'ship_mantis_jet_native.png')).convert('RGBA'))), flames=False)
    kj = JK * S / NAT; js = crisp(jt, kj, 0.3, 26, glow=True); h, w = js.shape[:2]; kx, ky = w / jt.shape[1], h / jt.shape[0]
    save('sm_ship', js, w / 2 - JOX * kx, h / 2 - JOY * ky)
    rows = [[None] * 36 for _ in range(LV)]; empty = []
    base = [0, 6, 18]
    for ri in range(3):
        for jj, (nm, kk) in enumerate(RING[ri]):
            for side, sd in ((0, 1), (1, -1)):
                i = base[ri] + 2 * jj + side; pid = ids[nm, sd, kk]
                for lv in range(LV):
                    cl, lab = lv_img[lv]; mk = lab == pid
                    if not mk.any():
                        empty.append((lv, i)); save('sm_lp%d_%d' % (lv, i), np.zeros((1, 1, 4), np.uint8), 0, 0)
                        continue
                    ys, xs = np.nonzero(mk); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
                    sub = cl[y0:y1 + 1, x0:x1 + 1].copy(); sub[~mk[y0:y1 + 1, x0:x1 + 1]] = 0
                    save('sm_lp%d_%d' % (lv, i), sub, (x0 + x1 + 1) / 2 - ox, (y0 + y1 + 1) / 2 - oy)
                    X = xs + 0.5 - ox; Yv = ys + 0.5 - oy; j = np.argmin(np.hypot(X, Yv))
                    rad = max(1.0, math.sqrt(min(len(xs) / S / S, 260) / math.pi))
                    g = lambda x, y: [round(x / S, 2), round(y / S, 2)]
                    rows[lv][i] = g(X.mean(), Yv.mean()) + [None, None] + g(X[j], Yv[j]) + [round(rad, 2)]
                for lv in range(LV):
                    im = Image.open(os.path.join(OUT, 'sm_lp%d_%d.png' % (lv, i))).convert('RGBA')
                    mm = mutate(im, kind_of(i)) if im.size != (1, 1) else im
                    mm.save(os.path.join(OUT, 'sm_lpm%d_%d.png' % (lv, i))); man['sm_lpm%d_%d' % (lv, i)] = dict(man['sm_lp%d_%d' % (lv, i)])
                im = Image.open(os.path.join(OUT, 'sm_lp0_%d.png' % i)).convert('RGBA')
                recolor(im).save(os.path.join(OUT, 'sm_lpr_%d.png' % i)); man['sm_lpr_%d' % i] = dict(man['sm_lp0_%d' % i])
    # a plate hidden under the others at some level keeps the place it has at the nearest level where it shows
    for lv, i in empty:
        near = min((abs(l2 - lv), l2) for l2 in range(LV) if rows[l2][i] is not None)[1]; rows[lv][i] = rows[near][i]
    json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1, sort_keys=True)
    src = ('// ---------- the Mantis armour: plate data (generated by tools/art/mantis/mantis.py; do not edit) ----------\n'
           '// LP_M[level][plate] = [centre x, y, bead x, y, root x, y, radius], laid out like LP (06c-lancer-plates.js).\n'
           'const LP_M = %s;\n' % json.dumps(rows, separators=(',', ':')))
    open(os.path.join(ROOT, 'src', 'game', '06c5-mantis-plates.js'), 'w').write(src)
    # Dec 7 ship touch-up: every sprite of the ship on the shared families (tools/art/shipfinish.py)
    sys.path.insert(0, os.path.join(HERE, '..')); from shipfinish import finish_ship; finish_ship('sm')
    print('mantis: jet', js.shape[1], 'x', js.shape[0], '; shell', lv_img[0][0].shape[1], 'x', lv_img[0][0].shape[0],
          ';', 36 * LV, 'plates; hidden at some level:', sorted(empty))
    # a check picture: every level whole with the jet under it, and the plates in alternating tints
    sh = lv_img[0][0].shape; sheet = Image.new('RGBA', (sh[1] * LV, sh[0] * 2), (42, 45, 56, 255))
    for lv, (cl, lab) in enumerate(lv_img):
        sheet.alpha_composite(Image.fromarray(js), (round(lv * sh[1] + ox - JOX * kx), round(oy - JOY * ky)))
        sheet.alpha_composite(Image.fromarray(cl), (lv * sh[1], 0))
        tint = np.zeros_like(cl); hue = (lab * 47 % 360); op = lab >= 0
        rgb = np.stack([128 + 100 * np.cos(np.radians(hue + o)) for o in (0, 120, 240)], -1)
        tint[op, :3] = rgb[op].astype(np.uint8); tint[op, 3] = 255
        sheet.alpha_composite(Image.fromarray(tint), (lv * sh[1], sh[0]))
    sheet.save(os.path.join(sys.argv[1] if len(sys.argv) > 1 else '/tmp', 'mantis_sheet.png'))

if __name__ == '__main__': main()
