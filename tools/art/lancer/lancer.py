# The Lancer, the first ship (SHIP 0), rebuilt Dec 6 the Spire way from Pat's Gemini pictures.
# The shell is a hand graft of his two Gemini Lancers (tools/art/fx/lancer/lancer2_swap.py, art/gen/
# ship_lancer2_swap.png): picture 2's body with picture 1's tail blades flipped up as the wings (Pat Dec 6: "Yes!").
# The jet is his Gemini jet (art/gen/ship_lancer2_jet_gemini.png): rails beside the nose and pylons on the wings.
# The fold keeps the Lancer's: the blades fold in about their roots and the prongs slide back into their housings.
# The shell is drawn so its core matches the other ships' (cores in scale, Pat Dec 4): NAT picture px a unit, shrunk
# keeping its ink lines to S sprite px a unit. The jet sits core on core, its core the size of the other jets'.
# Each fold level is drawn whole and cut into the 36 plates: every pixel goes to the plate whose part is on top there.
# A side's plates: ring 0 the body (3, its lowest holds the thrusters, which fire once it is on), ring 1 the nose (2)
# and prong (4), ring 2 the blade (9), each part cut from the core outward.
# Writes art/pixel/sv_ship, sv_lp{lv}_{p}, sv_lpm{lv}_{p}, sv_lpr_{p} with manifest entries, and
# src/game/06c3-vl-plates.js. Run from the repo root: python3 tools/art/lancer/lancer.py [--preview dir]
import os, sys, json, math
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'pike')); sys.path.insert(0, os.path.join(HERE, '..', 'spire', 'gemini'))
sys.path.insert(0, os.path.join(HERE, '..', 'fx')); sys.path.insert(0, os.path.join(HERE, '..', 'fx', 'lancer'))
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..')); OUT = os.path.join(ROOT, 'art', 'pixel'); GEN = os.path.join(ROOT, 'art', 'gen')
C = 182.04                # the shell picture's centre column
OX, OY = 181.9, 353.7     # its core's centre (picture px)
PINK = 14.1               # its core's pink radius
NAT = PINK / (9 / 2.8)    # picture px a unit: the core then matches the other ships'
S = 2.3                   # sprite px a unit
JPINK = 43.0              # the jet picture's core (the same measure as the Halo jet's 42.7 at JK 0.35 on NAT 6.03)
JOX, JOY = 447.8, 625.5   # the jet picture's core
LV = 6
HOLE = 3.75 * NAT         # the core opening's radius (picture px)
# The fold, as the old Lancer's (Pat Dec 6: "I want the fold like the old lancer"): the blades slide back along
# themselves into their holsters under the shoulders, and the prongs lean in and slide back so their tips close round
# the nose, which is drawn over them.
BL_BACK = 130             # how far the blades slide in (picture px along the blade)
BL_MOUTH = 70             # past this along the blade (from its middle) it is inside the holster
PR_ROT, PR_BACK = 7.0, 70    # the prongs lean in till their tips meet (degrees), and slide straight back (picture px)
PR_PIV = (150, 247)       # the left prong leans about its foot
KEEL = (6, 425, 505)      # a dark keel fills the slot between the thrusters, so the jet's tail never shows
PRONG = (125, 162, 248)   # the left prong: columns x0..x1, above row y
NOSE = (19.5, 330)        # the nose: within this of the centre line, above this row
CUT = {'body': 3, 'nose': 2, 'prong': 4, 'blade': 9}
RING = [[('body', k) for k in range(3)],
        [('nose', k) for k in range(2)] + [('prong', k) for k in range(4)],
        [('blade', k) for k in range(9)]]

def ss(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def jk(nat): return 0.35 * (42.7 / JPINK) * (nat / 6.03)   # the jet against the shell picture

def load():
    """the shell and which layer of the graft each pixel came from (blade or body)"""
    import lancer2_swap as SW
    a = np.array(Image.open(os.path.join(GEN, 'ship_lancer2_swap.png')).convert('RGB')).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; H, W = a.shape[:2]; yy = np.mgrid[0:H, 0:W][0]
    out = np.zeros((H, W, 4), np.uint8); out[..., :3] = a; out[..., 3] = 255
    out[(r - g > 60) & (b - g > 60)] = 0                                         # the magenta ground
    out[(yy > 480) & (((b - r > 40) & (g > 120)) | ((r > 190) & (g > 190) & (b > 190)))] = 0   # the drawn thruster glow
    xx = np.mgrid[0:H, 0:W][1]
    keel = (np.abs(xx + 0.5 - C) <= KEEL[0]) & (yy > KEEL[1]) & (yy <= KEEL[2]) & (out[..., 3] == 0)
    out[keel] = (34, 38, 48, 255)
    # the blade layer, placed as lancer2_swap places it (rx 120, by 312, 60 rows above the picture)
    bl = np.zeros((H, W), bool); rx, by, pad = 120, 312, 60
    for sd in (0, 1):
        m = SW.blade[..., 3] > 0
        if sd: m = m[:, ::-1]
        x = rx - SW.bw if sd == 0 else int(round(2 * SW.C)) - rx; y = by - SW.bh + pad
        bl[y:y + SW.bh, x:x + SW.bw] |= m
    body = np.zeros((H, W), bool); body[pad:pad + SW.H] = SW.body
    blade = bl & ~body & (out[..., 3] > 0)
    return out, blade

def parts(a, blade):
    H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]; op = a[..., 3] > 0; side = np.where(xx >= C, 1, -1)
    body = op & ~blade; ax = np.abs(xx + 0.5 - C)
    prong = body & (ax >= C - PRONG[1]) & (ax <= C - PRONG[0]) & (yy < PRONG[2])
    nose = body & ~prong & (ax < NOSE[0]) & (yy < NOSE[1])
    rest = body & ~prong & ~nose
    m = {}
    for nm, mm in (('blade', blade), ('prong', prong), ('nose', nose), ('body', rest)):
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

def moves(u): return BL_BACK * ss(u / 0.8), PR_ROT * ss(u / 0.7), PR_BACK * ss((u - 0.2) / 0.8)

def axis(mm):
    """a part's long axis (pointing down) and middle"""
    ys, xs = np.nonzero(mm); P = np.stack([xs, ys], 1).astype(float); mu = P.mean(0)
    ax = np.linalg.svd(P - mu, full_matrices=False)[2][0]
    return (ax if ax[1] > 0 else -ax), mu

def frame(a, m, L, u):
    out = np.zeros_like(a); lab = np.full(a.shape[:2], -1)
    bb, pr, pb = moves(u); H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]
    for sd in (-1, 1):   # the blades first, under everything: they slide in along themselves, into the holster
        mm = m['blade', sd]; ax, mu = axis(mm)
        t = (xx - mu[0]) * ax[0] + (yy - mu[1]) * ax[1]
        put(out, lab, a, L, mm & (t + bb <= BL_MOUTH), round(ax[0] * bb), round(ax[1] * bb))
    for sd in (-1, 1):   # the prongs lean in about their feet and slide back under the nose and the body
        piv = PR_PIV if sd < 0 else (2 * C - PR_PIV[0], PR_PIV[1])
        put(out, lab, a, L, m['prong', sd], 0, round(pb), -sd * pr, piv)
    for nm in ('nose', 'body'):
        for sd in (-1, 1):
            k = m[nm, sd]; out[k] = a[k]; lab[k] = L[k]
    return out, lab

def cover(a, m, nat):
    """steel over any of the jet's wing that would peep past the shoulders' lower corners (Pat Dec 6: "I don't want
    the underlying jet exposed in armored mode")"""
    j = np.array(Image.open(os.path.join(GEN, 'ship_lancer2_jet_gemini.png')).convert('RGBA'))
    r, g, b = [j[..., k].astype(int) for k in range(3)]; jm = ~((r - g > 60) & (b - g > 60) & (b > 170)) & (j[..., 3] > 0)
    H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]; kj = jk(nat)
    jx = np.round((xx + 0.5 - OX) / kj + JOX).astype(int); jy = np.round((yy + 0.5 - OY) / kj + JOY).astype(int)
    ok = (jx >= 0) & (jx < j.shape[1]) & (jy >= 0) & (jy < j.shape[0])
    under = np.zeros((H, W), bool); under[ok] = jm[jy[ok], jx[ok]]
    under = nd.binary_dilation(under, iterations=3)
    band = (yy > 340) & ((np.abs(xx + 0.5 - C) > 50) | (yy > 440))
    op = a[..., 3] > 0
    fill = nd.binary_closing((under & band) | op, iterations=2) & ~op & band
    seams = nd.binary_fill_holes(op) & ~op & (np.hypot(xx + 0.5 - OX, yy + 0.5 - OY) > HOLE + 4)   # pinholes in the plating
    fill |= seams
    if not fill.any(): return a, m
    a = a.copy(); a[fill] = (34, 38, 48, 255)
    edge = fill & ~nd.binary_erosion(fill | (a[..., 3] > 0) & ~fill, iterations=2)
    a[edge] = (14, 18, 26, 255)
    m = dict(m); side = np.where(xx >= C, 1, -1)
    for sd in (-1, 1): m['body', sd] = m['body', sd] | (fill & (side == sd))
    return a, m

def level(a, m, L, u, nat=NAT):
    a, m = cover(a, m, nat)
    from clean import clean
    from crisp import crisp
    out, lab = frame(a, m, L, u)
    cl = clean(out, flames=False)
    k = S / nat; sm = crisp(cl, k, 0.3, 26); h, w = sm.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    rr = np.hypot((xx + 0.5) / k - OX, (yy + 0.5) / k - OY)
    op = sm[..., 3] > 0; pin = nd.binary_fill_holes(op) & ~op & (rr > 3.75 * nat + 2 / k)
    sm[pin] = (14, 18, 26, 255)   # pinholes the shrink left in the seams would show the jet
    sm[rr < 3.75 * nat] = 0   # the core opening
    sy = np.clip(((yy + 0.5) / k).astype(int), 0, lab.shape[0] - 1); sx = np.clip(((xx + 0.5) / k).astype(int), 0, lab.shape[1] - 1)
    have = lab >= 0; _, (iy, ix) = nd.distance_transform_edt(~have, return_indices=True)
    l2 = lab[iy, ix][sy, sx]; l2[sm[..., 3] == 0] = -1
    return sm, l2

def jet(nat=NAT):
    from clean import clean
    from crisp import crisp
    j = np.array(Image.open(os.path.join(GEN, 'ship_lancer2_jet_gemini.png')).convert('RGBA'))
    r, g, b = [j[..., k].astype(int) for k in range(3)]; j[(r - g > 60) & (b - g > 60) & (b > 170)] = 0
    jt = clean(j, flames=True)
    kj = jk(nat) * S / nat; js = crisp(jt, kj, 0.3, 26); h, w = js.shape[:2]
    return js, w / jt.shape[1], h / jt.shape[0]

def sheet(path, nat=NAT):
    """the six fold levels over the jet, and the plates tinted, for a look before the game takes it"""
    a, blade = load(); m = parts(a, blade); L, ids = label(m, a.shape[:2])
    js, kx, ky = jet(nat); k = S / nat; ox, oy = OX * k, OY * k
    imgs = [level(a, m, L, lv / (LV - 1), nat) for lv in range(LV)]
    sh = imgs[0][0].shape; out = Image.new('RGBA', (sh[1] * (LV + 1), sh[0] * 2), (42, 45, 56, 255))
    out.alpha_composite(Image.fromarray(js), (round(ox - JOX * kx), round(oy - JOY * ky)))
    for lv, (cl, lab) in enumerate(imgs):
        x0 = (lv + 1) * sh[1]
        out.alpha_composite(Image.fromarray(js), (round(x0 + ox - JOX * kx), round(oy - JOY * ky)))
        out.alpha_composite(Image.fromarray(cl), (x0, 0))
        tint = np.zeros_like(cl); hue = (lab * 47 % 360); op = lab >= 0
        rgb = np.stack([128 + 100 * np.cos(np.radians(hue + o)) for o in (0, 120, 240)], -1)
        tint[op, :3] = rgb[op].astype(np.uint8); tint[op, 3] = 255
        out.alpha_composite(Image.fromarray(tint), (x0, sh[0]))
    out.save(path); return imgs, js

if __name__ == '__main__' and len(sys.argv) > 2 and sys.argv[1] == '--preview':
    sheet(os.path.join(sys.argv[2], 'lancer_sheet.png'))
