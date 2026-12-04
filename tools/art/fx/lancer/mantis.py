# Dec 3 (Pat): the Mantis, the fourth ship (Options, SHIP 3): a joined nose cone, and on each side an arm carrying a
# hub with four blades fanned out. On focus the arms swing in, then the blades fold down, outer blade first, so the
# ship reads as a capital M. Its gun is Shears (short range). Painted from Pat's Gemini picture
# art/gen/switch_gemini_v2_armored.jpg (art/gen/switch_gemini_v2_focused.jpg is the focused check); its mint green
# lights are kept as Gemini drew them, and its trim differs from the other ships (cyan Lancer, gold Gull, violet Halo).
# The game keeps the slot count per ring (3, 6, 9 a side): ring 0 is the nose half, the arm and the body with its
# tail boom; ring 1 the hub and the two middle blades (2 and 3 panels); ring 2 the outer blades (5 and 4 panels).
# Each piece is rigid: the arm and hub turn about the arm's pivot, each blade turns about the moving hub.
# Unlike the other ships, each plate's shape is the picture's own: every picture pixel is given to one piece (hub,
# blade, arm, nose, body), and a plate shows only its own piece's pixels inside its panel, so the blades keep
# Gemini's outline wherever they turn. The jet's own core shows through a hole in the body, as on every ship.
# Writes art/pixel/sm_lp{lv}_{p}, sm_lpm{lv}_{p}, sm_lpr_{p} with manifest entries, and src/game/06c5-mantis-plates.js.
# Run from the repo root: python3 tools/art/fx/lancer/mantis.py
import os, sys, json, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import numpy as np
from PIL import Image, ImageDraw
import armour5 as A
import gemini_plates as GP
import gemini_heliostat as GHS
from mutate_plates import mutate, kind_of
from rival import recolor
from possessed import hx
ROOT = os.path.join(HERE, '..', '..', '..', '..'); OUT = os.path.join(ROOT, 'art', 'pixel'); GEN = os.path.join(ROOT, 'art', 'gen')
PIC = os.path.join(GEN, 'switch_gemini_v2_armored.jpg')
A.CW, A.CH = 104, 120; A.TRIM = hx('#5cf0b0'); A.BEAD = False
U = 35.652173913043484 / 41; OX, OY = 0.087, -2.511; LV = 6
# Dec 3 (Pat: "tiny next to the Lancer"): SCALE grows the armour about the core, 16 / SCALE picture px per ship texel;
# the picture's centre line (x 600) on the ship's, its core (600, 445) on the jet's socket. BLADE_W widens each blade
# across its centre line ("make the blades wider a bit").
SCALE, BLADE_W = 1.2, 1.3
PPT = 16.0 / SCALE                 # picture px per texel
BOX = (104 - 600 / PPT * 2, 123 - 445 / PPT * 2, 104 + 600 / PPT * 2, 123 + (896 - 445) / PPT * 2); GP.BOX = BOX
CX = 600

# ---- the pieces, in picture px on the left half (x < 600) ----
PIV = (548, 560); HUB = (411, 446)
HUB_R = 70                      # the hub's octagon with its bezel
CORE = ((600, 445), 60 / SCALE) # the hole where the jet's core shows (the jet's core keeps its size)
# Dec 3 (Pat: the nose cut looked off): the nose runs down round the core to its centre line, wrapping the core's
# collar, and the body starts there
NOSE = [(600, -6), (556, 38), (530, 100), (506, 190), (488, 300), (484, 372), (470, 420), (472, 445), (600, 445)]
BODY = [(600, 445), (472, 445), (474, 505), (516, 548), (500, 586), (466, 612), (468, 676), (516, 668), (516, 884), (545, 908), (568, 884), (568, 700),
        (580, 745), (600, 755)]
# each blade: a point on its centre line, its direction (degrees, y down), its length from the hub to past the tip,
# and the direction it folds to (pointing down, fanned a little); measured from the picture
BLADES = [((225, 230), -133.4, -264.0), ((152, 334), -155.6, -266.5), ((127, 458), -177.7, -269.0), ((188, 603), 154.9, -271.5)]
HALF0 = 42; HALF = HALF0 * BLADE_W   # each blade's half width: as drawn, and widened
BLADE_TIP = [135, 124, 119, 111]   # where each blade's tip ends along its centre line
ARM_TURN = 28.7                 # the arm swings in about its pivot so the hub ends beside the nose

def ease(u): u = max(0.0, min(1.0, u)); return u * u * (3 - 2 * u)
def rot(P, C, deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a); x, y = P[0] - C[0], P[1] - C[1]
    return (C[0] + x * c - y * s, C[1] + x * s + y * c)
def frame(d):
    a = math.radians(d); u = (math.cos(a), math.sin(a)); return u, (-u[1], u[0])
def blade_geo(i):
    """the blade's frame (c, u, n), where it leaves the hub and where it ends, along u from c"""
    c, d, _ = BLADES[i]; u, n = frame(d)
    sh = (HUB[0] - c[0]) * u[0] + (HUB[1] - c[1]) * u[1]; th = (HUB[0] - c[0]) * n[0] + (HUB[1] - c[1]) * n[1]
    s0 = sh + math.sqrt(max(0.0, (HUB_R - 8) ** 2 - th * th))
    return c, u, n, s0, 150
def bq(i, s, t):
    c, u, n, _, _ = blade_geo(i); return (c[0] + u[0] * s + n[0] * t, c[1] + u[1] * s + n[1] * t)

# ---- the fold ----
def arm_angle(f): return ARM_TURN * ease(f / 0.45)
def hub_at(f): return rot(HUB, PIV, arm_angle(f))
def blade_turn(i, f):
    _, d0, d1 = BLADES[i]
    return (d1 - (d0 if d0 < 0 else d0 - 360)) * ease((f - 0.4 - 0.07 * i) / 0.39)   # outer blade first
def move_arm(P, f): return rot(P, PIV, arm_angle(f))
def move_blade(P, i, f):
    h = hub_at(f); Q = (P[0] - HUB[0] + h[0], P[1] - HUB[1] + h[1]); return rot(Q, h, blade_turn(i, f))

# ---- picture px (left half) to ship texels on the right side (the game mirrors it) ----
def T(P): return ((CX - P[0]) / PPT, (P[1] - 445) / PPT + 1.5)
def TT(poly): return [T(p) for p in poly]
def mid(a, b): return ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)

def octagon(c, r, rot0=22.5): return [(c[0] + r * math.cos(math.radians(rot0 + 45 * k)), c[1] + r * math.sin(math.radians(rot0 + 45 * k))) for k in range(8)]
def bar(p0, p1, w):
    dx, dy = p1[0] - p0[0], p1[1] - p0[1]; L = math.hypot(dx, dy); u = (dx / L, dy / L); n = (-u[1], u[0])
    P = lambda s, t: (p0[0] + u[0] * s + n[0] * t, p0[1] + u[1] * s + n[1] * t)
    return [P(-24, -w / 2), P(L, -w / 2), P(L, w / 2), P(-24, w / 2)]
ARM = bar(PIV, HUB, 120)

def blade_panels(i, k):
    """blade i cut into k panels from the hub outward (picture px, open pose)"""
    _, _, _, s0, s1 = blade_geo(i); out = []
    for j in range(k):
        a, b = s0 + (s1 + 20 - s0) * j / k, s0 + (s1 + 20 - s0) * (j + 1) / k
        out.append([bq(i, a, -HALF), bq(i, b, -HALF), bq(i, b, HALF), bq(i, a, HALF)])
    return out

# the 18 pieces of a side: (ring, piece label, open polygon in picture px, how it moves)
PIECES = [(0, 'nose', NOSE, None), (0, 'arm', ARM, 'arm'), (0, 'body', BODY, None),
          (1, 'hub', octagon(HUB, HUB_R + 6), 'arm')]
PIECES += [(1, 'b1', q, 1) for q in blade_panels(1, 2)] + [(1, 'b2', q, 2) for q in blade_panels(2, 3)]
PIECES += [(2, 'b0', q, 0) for q in blade_panels(0, 5)] + [(2, 'b3', q, 3) for q in blade_panels(3, 4)]
LABELS = ['nose', 'arm', 'body', 'hub', 'b0', 'b1', 'b2', 'b3']

def panels(f):
    out = []
    for ring, lab, poly, mv in PIECES:
        if mv is None: q = poly
        elif mv == 'arm': q = [move_arm(p, f) for p in poly]
        else: q = [move_blade(p, mv, f) for p in poly]
        if lab == 'nose': root = (CX - 40, 400)
        elif lab == 'body': root = (CX - 40, 470)
        elif lab == 'arm': root = move_arm(PIV, f)
        elif lab == 'hub': root = hub_at(f)
        else: root = mid(q[0], q[-1])
        out.append((ring, TT(q), T(root)))
    assert [l for l, _, _ in out] == [0] * 3 + [1] * 6 + [2] * 9
    return out

# ---- every picture pixel given to one piece ----
MINT, MINT_HI = (92, 240, 176), (216, 255, 238)
def redesign(a):
    """Dec 3 (Pat): "too many lights on the blades... just one at the rotating wing circle where the blades connect,
    and then maybe one light on the blade tips", and the nose was "very plain". Gemini's green strips on the blades,
    the hub's bezel pads and the nose stripe turn to steel; one light sits in each hub's centre and one near each blade
    tip; the nose gets facets, two chevron seams and three vents, drawn big enough to live through the shrink to the
    game's texels. Left half only (it is mirrored after)."""
    a = a.copy(); H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]
    r, g, b = a[..., 0].astype(int), a[..., 1].astype(int), a[..., 2].astype(int)
    green = (g - r > 45) & (g - b > 10)
    hubd = np.hypot(xx - HUB[0], yy - HUB[1])
    blade = np.zeros((H, W), bool)
    for i in range(4):
        c, u, n, s0, s1 = blade_geo(i)
        s = (xx - c[0]) * u[0] + (yy - c[1]) * u[1]; t = np.abs((xx - c[0]) * n[0] + (yy - c[1]) * n[1])
        blade |= (s > s0 - 20) & (s < s1 + 30) & (t < HALF)
    nose = (xx < CX) & (xx > 470) & (yy < 330) & (np.abs(xx - CX) < 70)
    off = green & (xx < CX) & ((hubd <= HUB_R + 6) | blade | nose)
    L = (r * 0.3 + g * 0.45 + b * 0.25) * 0.62
    a[off] = np.stack([L * 0.86, L * 0.96, L * 1.08], -1)[off].clip(0, 255).astype(a.dtype)
    im = Image.fromarray(a.astype(np.uint8)); d = ImageDraw.Draw(im)
    # the nose: a lit inner face, a shaded outer face, chevron seams and vents
    ar = np.array(im).astype(np.int16)
    inner = np.zeros((H, W), bool); edge = lambda y: CX - (CX - 556) * min(1, max(0, (y - 10) / 330)) - 0
    for y in range(12, 440):
        x0 = int(CX - (CX - 560) * min(1, (y - 10) / 300)); inner[y, x0:CX - 4] = True
    lit = inner & ~((ar[..., 0] > ar[..., 1] + 30) & (ar[..., 2] > ar[..., 1] + 30)) & (ar.sum(-1) > 120) & (yy < 372)
    ar[lit] = (ar[lit] + 22).clip(0, 255)
    shade = (xx < CX) & (xx > 470) & (yy < 372) & ~inner & (ar.sum(-1) > 120) & ~((ar[..., 0] > ar[..., 1] + 30) & (ar[..., 2] > ar[..., 1] + 30))
    ar[shade] = (ar[shade] - 16).clip(0, 255)
    im = Image.fromarray(ar.astype(np.uint8)); d = ImageDraw.Draw(im)
    dark = (22, 24, 30)
    d.line([(CX, 140), (512, 192)], fill=dark, width=9); d.line([(CX, 242), (494, 296)], fill=dark, width=9)
    d.line([(CX - 2, 154), (516, 203)], fill=(150, 162, 176), width=4); d.line([(CX - 2, 256), (498, 307)], fill=(150, 162, 176), width=4)
    for k in range(3):
        y = 316 + k * 18
        d.line([(512, y + 10), (540, y)], fill=dark, width=9); d.line([(514, y + 17), (540, y + 8)], fill=(146, 158, 172), width=4)
    # the lights: one in each hub's centre, one near each blade tip
    dot = lambda x, y, r, col: d.ellipse([x - r / SCALE, y - r / SCALE, x + r / SCALE, y + r / SCALE], fill=col)   # same size in game
    dot(*HUB, 26, dark); dot(*HUB, 19, MINT); dot(*HUB, 8, MINT_HI)
    for i in range(4):
        x, y = bq(i, BLADE_TIP[i] - 38, 0)
        dot(x, y, 13, dark); dot(x, y, 9, MINT); dot(x, y, 3, MINT_HI)
    return np.array(im).astype(a.dtype)

def widen(a):
    """each blade stretched BLADE_W times across its centre line (left half, before the redesign paints its lights):
    a pixel inside the widened strip takes the drawn blade's pixel at t / BLADE_W, where that is blade; elsewhere the
    picture is kept"""
    H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W].astype(np.float64)
    ok = GHS.keyed(a) & ~((a[..., 0] > a[..., 1] + 30) & (a[..., 2] > a[..., 1] + 30))
    keep = np.ones((H, W), bool)
    im = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(im); dr.polygon(BODY, fill=1); dr.polygon(NOSE, fill=1)
    keep &= np.array(im) == 0; keep &= np.hypot(xx - HUB[0], yy - HUB[1]) > HUB_R
    out = a.copy(); best = np.full((H, W), 1e9)
    for i in range(4):
        c, u, n, s0, s1 = blade_geo(i)
        s = (xx - c[0]) * u[0] + (yy - c[1]) * u[1]; t = (xx - c[0]) * n[0] + (yy - c[1]) * n[1]
        m = (xx < CX) & (s > s0 - 14) & (s < s1 + 24) & (np.abs(t) < HALF) & (np.abs(t) < best) & keep
        ts = t / BLADE_W
        sx = np.clip(np.round(c[0] + u[0] * s + n[0] * ts).astype(int), 0, W - 1); sy = np.clip(np.round(c[1] + u[1] * s + n[1] * ts).astype(int), 0, H - 1)
        src = m & ok[sy, sx] & keep[sy, sx]
        out[src] = a[sy[src], sx[src]]; best[src] = np.abs(t[src])
    return out

def labels():
    a = np.array(Image.open(PIC).convert('RGB')).astype(np.int16)
    a = widen(a)
    a = redesign(a)
    a[:, CX:] = a[:, :CX][:, ::-1]                 # one side, mirrored, so both halves match exactly
    ok = GHS.keyed(a) & ~((a[..., 0] > a[..., 1] + 30) & (a[..., 2] > a[..., 1] + 30))
    H, W = ok.shape; yy, xx = np.mgrid[0:H, 0:W].astype(np.float64)
    X = np.where(xx < CX, xx, 2 * CX - 1 - xx); Y = yy   # fold to the left half
    lab = np.full((H, W), -1, np.int8)
    def inpoly(poly):
        im = Image.new('L', (W, H), 0); ImageDraw.Draw(im).polygon([(p[0], p[1]) for p in poly] + [(2 * CX - 1 - p[0], p[1]) for p in poly[::-1]], fill=1)
        return np.array(im) > 0
    hub = np.hypot(X - HUB[0], Y - HUB[1]) <= HUB_R
    best = np.full((H, W), 1e9); bl = np.full((H, W), -1)
    for i in range(4):
        c, u, n, s0, s1 = blade_geo(i)
        s = (X - c[0]) * u[0] + (Y - c[1]) * u[1]; t = np.abs((X - c[0]) * n[0] + (Y - c[1]) * n[1])
        m = (s > s0 - 14) & (s < s1 + 24) & (t < HALF) & (t < best)
        best[m] = t[m]; bl[m] = i
    body = inpoly(BODY) & (np.hypot(X - CORE[0][0], Y - CORE[0][1]) > CORE[1])
    nose = inpoly(NOSE)
    c0, c1 = PIV, HUB; L = math.hypot(c1[0] - c0[0], c1[1] - c0[1]); u = ((c1[0] - c0[0]) / L, (c1[1] - c0[1]) / L)
    s = (X - c0[0]) * u[0] + (Y - c0[1]) * u[1]; t = np.abs(-(X - c0[0]) * u[1] + (Y - c0[1]) * u[0])
    arm = (s > -24) & (s < L) & (t < 58)
    order = [('arm', arm), ('nose', nose), ('body', body)]
    for name, m in order: lab[ok & m] = LABELS.index(name)
    for i in range(4): lab[ok & (bl == i) & ~body & ~nose] = LABELS.index('b%d' % i)
    lab[ok & hub] = LABELS.index('hub')
    lab[(np.hypot(X - CORE[0][0], Y - CORE[0][1]) <= CORE[1])] = -1
    return a.astype(np.int64), lab

def tables(a, lab, k):
    m = (lab == k)
    S = np.zeros((a.shape[0] + 1, a.shape[1] + 1, 3), np.int64); N = np.zeros((a.shape[0] + 1, a.shape[1] + 1), np.int64)
    S[1:, 1:] = np.cumsum(np.cumsum(a * m[..., None], 0), 1); N[1:, 1:] = np.cumsum(np.cumsum(m, 0), 1)
    return S, N

def render(i, f):
    A.use(panels(f)); A.POST = None
    cv = A.draw({i}, 'gun', ship=False)
    a = cv.px[..., 3] > 0; ys, xs = np.nonzero(a); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    im = np.array(Image.fromarray(cv.px[y0:y1 + 1, x0:x1 + 1], 'RGBA').resize(((x1 - x0 + 1) * 2, (y1 - y0 + 1) * 2), Image.NEAREST))
    return im, (2 * x0, 2 * y0), [tuple(q) for q in A.PL[i][1]], cv.w, cv.h, (x0, x1, y0, y1)

def paint(im, c, p, cw, ch, p0, tab, kx=PPT / 2, ky=PPT / 2):
    """the plate at a fold step: each sprite pixel carried back to the open pose by the piece's rigid turn, and given
    the average of its own piece's picture pixels there; pixels with too little of the piece are left clear"""
    S, N = tab; h, w = im.shape[:2]; a = im[..., 3] > 0
    M = GP.affine(p, p0); yy, xx = np.mgrid[0:h, 0:w]
    tx = (c[0] + xx + 0.5) / 2 - cw / 2; ty = (c[1] + yy + 0.5) / 2 - ch / 2
    sx = M[0, 0] * tx + M[0, 1] * ty + M[0, 2]; sy = M[1, 0] * tx + M[1, 1] * ty + M[1, 2]
    gx = ((sx + cw / 2) * 2 - BOX[0]) * kx; gy = ((sy + ch / 2) * 2 - BOX[1]) * ky
    Hh, Ww = N.shape[0] - 1, N.shape[1] - 1
    x0 = np.clip(np.round(gx - kx / 2).astype(int), 0, Ww); x1 = np.clip(np.round(gx + kx / 2).astype(int), 0, Ww)
    y0 = np.clip(np.round(gy - ky / 2).astype(int), 0, Hh); y1 = np.clip(np.round(gy + ky / 2).astype(int), 0, Hh)
    n = N[y1, x1] - N[y0, x1] - N[y1, x0] + N[y0, x0]
    tot = S[y1, x1] - S[y0, x1] - S[y1, x0] + S[y0, x0]
    have = a & (n > kx * ky * 0.45)
    out = np.zeros((h, w, 4), np.uint8)
    out[have, :3] = (tot[have] / n[have][:, None]).astype(np.uint8); out[have, 3] = 255
    ink = GP.rim(have); out[ink, :3] = GP.OLC
    return out

def main():
    a, lab = labels()
    man = json.load(open(os.path.join(OUT, 'manifest.json')))
    for k in [k for k in man if k.startswith('sm_lp')]: del man[k]
    data = [[None] * 36 for _ in range(LV)]
    for k, name in enumerate(LABELS):
        tab = tables(a, lab, k)
        for i in range(36):
            if PIECES[i // 2][1] != name: continue
            _, _, p0, _, _, _ = render(i, 0)
            for lv in range(LV):
                f = lv / (LV - 1)
                im, c, p, cw, ch, (x0, x1, y0, y1) = render(i, f)
                out = paint(im, c, p, cw, ch, p0, tab)
                nm = 'sm_lp%d_%d' % (lv, i); Image.fromarray(out, 'RGBA').save(os.path.join(OUT, nm + '.png'))
                cxT = (x0 + x1 + 1) / 2 - cw / 2; cyT = (y0 + y1 + 1) / 2 - ch / 2
                man[nm] = {'w': out.shape[1] / 2.3, 'h': out.shape[0] / 2.3, 'px': round(-(OX + cxT * U), 3), 'py': round(-(OY + cyT * U), 3)}
                man['sm_lpm%d_%d' % (lv, i)] = dict(man[nm])
                if lv == 0: man['sm_lpr_%d' % i] = dict(man[nm])
                l, q, r = A.PL[i]
                cx = sum(x for x, _ in q) / len(q); cy = sum(y for _, y in q) / len(q)
                area = abs(sum(q[j][0] * q[j - 1][1] - q[j - 1][0] * q[j][1] for j in range(len(q)))) / 2
                bx, by = r[0] * 0.75 + cx * 0.25, r[1] * 0.75 + cy * 0.25
                g = lambda x, y: [round(OX + x * U, 2), round(OY + y * U, 2)]
                data[lv][i] = g(cx, cy) + g(bx, by) + g(*r) + [round(max(1.0, math.sqrt(min(area, 260) / math.pi) * U), 2)]
                # Dec 3 (Pat): lights only at the hub and the blade tips. The game's per-plate bead would put a light on
                # every panel, so only the hub plate keeps one, sat on the hub's painted light; the tip lights are painted.
                data[lv][i][2:4] = g(cx, cy) if name == 'hub' else [None, None]
    json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1, sort_keys=True)
    import jetpaint; jetpaint.finish('sm', kind_of)   # steel to the jet's gunmetal; makes the mutated and rival twins
    js = ('// ---------- the Mantis armour: plate data (generated by tools/art/fx/lancer/mantis.py; do not edit) ----------\n'
          '// LP_M[level][plate] = [centre x, y, bead x, y, root x, y, radius], laid out like LP (06c-lancer-plates.js).\n'
          'const LP_M = %s;\n' % json.dumps(data, separators=(',', ':')))
    open(os.path.join(ROOT, 'src', 'game', '06c5-mantis-plates.js'), 'w').write(js)
    print('painted', 36 * LV, 'mantis plates')

if __name__ == '__main__': main()
