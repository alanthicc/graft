# The Mantis, the fourth ship (Options, SHIP 3), with Shears (a short-range gun) and mint trim.
# Dec 4 (Pat): repainted from art/gen/ship_mantis2_gemini.jpg, with a new focus fold: the wings (each with its hub)
# slide down and in, the four blades on each side swing back about the hub and stay fanned like feathers, and the two
# nose prongs come down just far enough that their outer edges run flush with the shoulders' hard edge.
# Each piece is rigid, and every picture pixel belongs to one piece (prong, wing, a blade, nose or body); a plate
# shows only its own piece's pixels inside its panel, so each piece keeps Gemini's outline wherever it moves. The
# jet's own core shows through a hole in the body, as on every ship.
# The game keeps the slot count per ring (3, 6, 9 a side) and draws the Mantis's rings 2, 1, 0 over the hull, so the
# pieces stack as in the preview: ring 2 the prong and blades 0 and 1 (top two, 4 panels each), ring 1 blades 2 and 3
# (3 panels each), ring 0 the wing, then the nose and body over everything.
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
PIC = os.path.join(GEN, 'ship_mantis2_gemini.jpg')
A.CW, A.CH = 104, 132; A.TRIM = hx('#5cf0b0'); A.BEAD = False
U = 35.652173913043484 / 41; OX, OY = 0.087, -2.511; LV = 6
# picture px per ship texel: the ship about as wide as the Gull and Halo; the picture's centre line (x 432) on the ship's, its
# core (432, 600) on the jet's core (texel y 2.9)
PPT = 11.0; CX, CY, CORE_Y = 432, 600, 2.9
BOX = (A.CW - 2 * CX / PPT, A.CH - 2 * CY / PPT + 2 * CORE_Y, A.CW + 2 * (864 - CX) / PPT, A.CH + 2 * (1210 - CY) / PPT + 2 * CORE_Y); GP.BOX = BOX
HUB = (237, 603)                                  # the hub the blades turn on (left half)
CORE_R = 42                                       # the core's hole: the jet's core keeps its size
BLADE_A = [246, 221, 180, 136]                    # each blade's direction from the hub, open (deg, y down, 180 = out)
BLADE_F = [128, 117, 106, 95]                     # and folded: swung back, fanned like feathers (90 = straight back)
CUTS = [233.5, 200.5, 158]
WING_MOVE = (62, 150)                             # the wing (and its hub and blades) slides in and down
PRONG_MOVE = (-8, 220)                            # Dec 4 (Pat): the prongs come down only to the shoulders' hard edge
LABELS = ['nose', 'body', 'wing', 'prong', 'b0', 'b1', 'b2', 'b3']

def ease(u): u = max(0.0, min(1.0, u)); return u * u * (3 - 2 * u)
def rot(P, C, deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a); x, y = P[0] - C[0], P[1] - C[1]
    return (C[0] + x * c - y * s, C[1] + x * s + y * c)

# ---- the fold: the wings first, the blades swinging back as they arrive, the prongs alongside ----
def fw(f): return ease(f / 0.6)
def fb(f): return ease((f - 0.25) / 0.75)
def fp(f): return ease(f / 0.8)
def hub_at(f): return (HUB[0] + WING_MOVE[0] * fw(f), HUB[1] + WING_MOVE[1] * fw(f))
def move(P, mv, f):
    if mv == 'wing': return (P[0] + WING_MOVE[0] * fw(f), P[1] + WING_MOVE[1] * fw(f))
    if mv == 'prong': return (P[0] + PRONG_MOVE[0] * fp(f), P[1] + PRONG_MOVE[1] * fp(f))
    if isinstance(mv, int):
        h = hub_at(f); Q = (P[0] - HUB[0] + h[0], P[1] - HUB[1] + h[1])
        da = ((BLADE_F[mv] - BLADE_A[mv] + 180) % 360) - 180
        return rot(Q, h, da * fb(f))
    return P

# ---- picture px (left half) to ship texels on the right side (the game mirrors it) ----
def T(P): return ((CX - P[0]) / PPT, (P[1] - CY) / PPT + CORE_Y)
def TT(poly): return [T(p) for p in poly]
def mid(a, b): return ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)

def labels():
    """the picture keyed and mirrored, and each left-half pixel given to its piece"""
    a = np.array(Image.open(PIC).convert('RGB')).astype(np.int64); H, W = a.shape[:2]
    a[:, CX:] = a[:, :CX][:, ::-1][:, :W - CX]    # one side, mirrored, so both halves match exactly
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; yy, xx = np.mgrid[0:H, 0:W]
    key = (r > 150) & (b > 150) & (g < 120) & (np.abs(r - b) < 90)
    flame = (g > 150) & (g > r + 40) & (yy > 1025)                    # the drawn flames: the game draws its own
    pink = (r > 120) & (b > 110) & (g < r - 40)                        # the magenta fringe
    ok = ~key & ~flame & ~pink & (yy < 1046)
    X = np.where(xx < CX, xx, 2 * CX - 1 - xx)
    dist = np.hypot(X - HUB[0], yy - HUB[1]); ang = (np.degrees(np.arctan2(yy - HUB[1], X - HUB[0])) + 360) % 360
    spine = (np.abs(xx - CX) < np.clip((yy - 195) * 0.55, 0, 34)) & (yy >= 195)
    prong = (yy < 472) & (X >= 283) & ~spine
    blade = (X < 300) & (dist >= 80) & (ang >= 110) & (ang <= 278) & ~prong
    bl = np.where(ang > CUTS[0], 0, np.where(ang > CUTS[1], 1, np.where(ang > CUTS[2], 2, 3)))
    wing = ~prong & ~blade & (X < 326) & ((dist < 80) | ((yy > 470) & (yy < 790)))
    lab = np.full((H, W), -1, np.int8)
    lab[ok] = np.where(yy[ok] < 560, LABELS.index('nose'), LABELS.index('body'))
    lab[ok & prong] = LABELS.index('prong'); lab[ok & wing] = LABELS.index('wing')
    for k in range(4): lab[ok & blade & (bl == k)] = LABELS.index('b%d' % k)
    lab[np.hypot(xx - CX, yy - CY) <= CORE_R] = -1
    return a, lab

# Dec 4 (Pat: "you can see through to the background between the sections" where the wings meet the core): pieces
# that are drawn under a neighbour reach in under it, so the two overlap instead of meeting edge to edge. The wing
# reaches under the nose and body, each blade under the wing. The reach is only on the side that stays covered
# through the fold (the wing slides in under the body, the blades turn about the hub the wing carries).
UNDER = {'wing': ('nose', 'body'), 'b0': ('wing',), 'b1': ('wing',), 'b2': ('wing',), 'b3': ('wing',)}
REACH = 17                                        # picture px, about a texel and a half
def grow(m, n):
    for _ in range(n):
        p = np.pad(m, 1); m = m | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    return m
def masks(lab):
    """each piece's pixels, with the reach under the pieces drawn over it"""
    out = {}
    for k, name in enumerate(LABELS):
        m = lab == k
        if name in UNDER:
            over = np.isin(lab, [LABELS.index(o) for o in UNDER[name]])
            m = m | (grow(m, REACH) & over)
        out[name] = m
    return out

def boxes(M):
    """each piece's extent on the left half, for its panels"""
    out = {}
    for name in LABELS:
        ys, xs = np.nonzero(M[name][:, :CX]); out[name] = (xs.min() - 6, xs.max() + 6, ys.min() - 6, ys.max() + 6, xs, ys)
    return out

def rect(x0, x1, y0, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def blade_panels(k, n, bx):
    """blade k cut into n panels from the hub out, each a quad across the blade, in its own frame about the hub"""
    _, _, _, _, xs, ys = bx['b%d' % k]
    d = math.radians(BLADE_A[k]); u = (math.cos(d), math.sin(d)); v = (-u[1], u[0])
    s = (xs - HUB[0]) * u[0] + (ys - HUB[1]) * u[1]; t = (xs - HUB[0]) * v[0] + (ys - HUB[1]) * v[1]
    s0, s1, t0, t1 = s.min() - 6, s.max() + 6, t.min() - 6, t.max() + 6
    P = lambda a, b: (HUB[0] + u[0] * a + v[0] * b, HUB[1] + u[1] * a + v[1] * b)
    return [[P(s0 + (s1 - s0) * j / n, t0), P(s0 + (s1 - s0) * (j + 1) / n, t0), P(s0 + (s1 - s0) * (j + 1) / n, t1), P(s0 + (s1 - s0) * j / n, t1)] for j in range(n)]

def pieces(bx):
    """the 18 pieces of a side: (ring, label, open polygon in picture px, how it moves), in ring and draw order"""
    R = lambda n: rect(*bx[n][:4])
    P = [(0, 'wing', R('wing'), 'wing'), (0, 'nose', R('nose'), None), (0, 'body', R('body'), None)]
    P += [(1, 'b2', q, 2) for q in blade_panels(2, 3, bx)] + [(1, 'b3', q, 3) for q in blade_panels(3, 3, bx)]
    P += [(2, 'prong', R('prong'), 'prong')] + [(2, 'b0', q, 0) for q in blade_panels(0, 4, bx)] + [(2, 'b1', q, 1) for q in blade_panels(1, 4, bx)]
    assert [r for r, _, _, _ in P] == [0] * 3 + [1] * 6 + [2] * 9
    return P

def panels(f):
    out = []
    for ring, lab, poly, mv in PIECES:
        q = [move(p, mv, f) for p in poly]
        if lab == 'wing': root = hub_at(f)
        elif lab in ('nose', 'body', 'prong'): root = (sum(x for x, _ in q) / 4, sum(y for _, y in q) / 4)
        else: root = mid(q[0], q[-1])
        out.append((ring, TT(q), T(root)))
    return out

def tables(a, m):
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
    global PIECES
    a, lab = labels(); M = masks(lab); PIECES = pieces(boxes(M))
    man = json.load(open(os.path.join(OUT, 'manifest.json')))
    for k in [k for k in man if k.startswith('sm_lp')]: del man[k]
    data = [[None] * 36 for _ in range(LV)]
    for k, name in enumerate(LABELS):
        tab = tables(a, M[name])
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
                # every panel, so only the wing plate keeps one, sat in its hub; the tip lights are Gemini's own.
                # Dec 4 (Pat: the left hub had no light): the odd plates are the mirrored side, so its hub's x flips
                hb = T(hub_at(f)); hb = (-hb[0] if i % 2 else hb[0], hb[1])
                data[lv][i][2:4] = g(*hb) if name == 'wing' else [None, None]
    json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1, sort_keys=True)
    import jetpaint; jetpaint.finish('sm', kind_of)   # steel to the jet's gunmetal; makes the mutated and rival twins
    js = ('// ---------- the Mantis armour: plate data (generated by tools/art/fx/lancer/mantis.py; do not edit) ----------\n'
          '// LP_M[level][plate] = [centre x, y, bead x, y, root x, y, radius], laid out like LP (06c-lancer-plates.js).\n'
          'const LP_M = %s;\n' % json.dumps(data, separators=(',', ':')))
    open(os.path.join(ROOT, 'src', 'game', '06c5-mantis-plates.js'), 'w').write(js)
    print('painted', 36 * LV, 'mantis plates')

if __name__ == '__main__': main()
