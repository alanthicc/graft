# Dec 2 (Pat): the new Lancer (VL), done the way the Gull was. Pat picked it from the ship sketches: a wide capital V
# whose point sits at the tail, a short centre nose with two longer prongs past it like a fork, and two thrusters at
# the back. On focus everything pulls in: the arms fold against the hull and the prongs slide back behind the nose.
# The game keeps the slot count per ring (3, 6, 9 a side), so each piece is cut into panels that grow from the hull
# outward: ring 0 is the two-panel prong and the nose; ring 1 the thruster pods (2) and the inner V arm (2 x 2);
# ring 2 the outer V arm (3 along x 3 across). Each panel has an open and a focused polygon with the same corners,
# blended at each fold step.
# Painted from Pat's Gemini picture art/gen/ship_vl_gemini.jpg (made on the VL outline, framed 10 texels taller than
# the Gull's so the prongs fit).
# Writes art/pixel/sv_lp{lv}_{p}, sv_lpm{lv}_{p}, sv_lpr_{p} with manifest entries, and src/game/06c3-vl-plates.js.
# Run from the repo root: python3 tools/art/fx/lancer/vl.py
import os, sys, json, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import numpy as np
from PIL import Image
import armour5 as A
import gemini_plates as GP
import gemini_heliostat as GHS
from mutate_plates import mutate, kind_of
from rival import recolor
from possessed import hx
ROOT = os.path.join(HERE, '..', '..', '..', '..'); OUT = os.path.join(ROOT, 'art', 'pixel'); GEN = os.path.join(ROOT, 'art', 'gen')
PIC = os.path.join(GEN, 'ship_vl_gemini.jpg')
A.CW, A.CH = 104, 120; A.TRIM = hx('#ff5a6e'); A.BEAD = False
U = 35.652173913043484 / 41; OX, OY = 0.087, -2.511; LV = 6
BOX = (GP.BOX[0], GP.BOX[1] - 10, GP.BOX[2], GP.BOX[3]); GP.BOX = BOX   # blade_paint reads GP.BOX

def lp(a, b, t): return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
def mid(a, b): return lp(a, b, 0.5)
def span(q, n):
    """a quad a, b, c, d whose edges a-b and d-c run out along its length, cut into n panels from a-d outward"""
    a, b, c, d = q; out = []
    for k in range(n):
        t0, t1 = k / n, (k + 1) / n
        out.append([lp(a, b, t0), lp(a, b, t1), lp(d, c, t1), lp(d, c, t0)])
    return out
def fin(p, n):
    """the 5-corner fin (base a0, b0; sides up to a1, b1; tip) cut into n - 1 panels along the sides and its tip"""
    a0, b0, b1, tip, a1 = p
    return span([a0, a1, b1, b0], n - 1) + [[a1, tip, b1]]
def grid(q):
    """a quad cut 2 x 2"""
    a, b, c, d = q; m = lambda u, v: lp(lp(a, b, u), lp(d, c, u), v)
    return [[m(u, v), m(u + .5, v), m(u + .5, v + .5), m(u, v + .5)] for u in (0, .5) for v in (0, .5)]

# open / focused outlines from the VL sketch (ship texels, x right, y down, right side only)
def blade6(p0, p1, w0, w1, tip=4):
    dx, dy = p1[0] - p0[0], p1[1] - p0[1]; L = math.hypot(dx, dy); u = (dx / L, dy / L); n = (-u[1], u[0])
    P = lambda s, t: (p0[0] + u[0] * s + n[0] * t, p0[1] + u[1] * s + n[1] * t)
    return [P(0, -w0 / 2), P(L * 0.6, -(w0 + w1) / 4 - 0.5), P(L - tip, -w1 / 2), P(L, 0), P(L - tip * 0.6, w1 / 2), P(0, w0 / 2)]
PRONG = ([(3, -9), (7, -10), (7.5, -42), (5, -54), (3, -44)], [(2, -9), (4, -10), (4.5, -26), (3, -31), (2, -27)])
NOSE = ([(0, -36), (2.5, -28), (3.5, -14), (0, -10)], [(0, -36), (2.5, -28), (3.5, -14), (0, -10)])
POD = ([(3.5, 21), (8.5, 21), (9, 30), (6.5, 34), (3.5, 31)], [(2.5, 21), (6.5, 21), (7, 29), (5, 32), (2.5, 29)])
# folded, the inner arm sits just outside the jet's red core, which stays in view while you focus
INNER = (blade6((3, 22), (17.3, 1.1), 7.5, 8), blade6((6.5, 21), (7, 3), 4.4, 3.8))
OUTER = (blade6((14.7, 4.9), (29, -16), 8, 5.5), blade6((7.2, 2), (7.6, -15), 4.4, 3.2))

def rails(poly):
    """a blade6 arm as two rails from root to tip (one per side), each with its vertices' open arc-length params"""
    r1, r2 = [poly[0], poly[1], poly[2], poly[3]], [poly[5], poly[4], poly[3]]
    return r1, r2
def params(r):
    d = [0.0]
    for a, b in zip(r, r[1:]): d.append(d[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    return [x / d[-1] for x in d]
OPEN_P = [params(r) for r in rails(INNER[0])], [params(r) for r in rails(OUTER[0])]
def at_t(r, ps, t):
    for k in range(len(ps) - 1):
        if t <= ps[k + 1] + 1e-9: return lp(r[k], r[k + 1], (t - ps[k]) / max(1e-9, ps[k + 1] - ps[k]))
    return r[-1]
def arm(poly, ps, na, nc):
    """an arm cut na along (root first) x nc across; each cell's corners sit at params fixed from the open arm, so
    every fold step has the same corners in the same order"""
    r1, r2 = rails(poly); cuts = [k / na for k in range(na + 1)]
    T = sorted(set(cuts + ps[0] + ps[1])); out = []
    for k in range(na):
        ts = [t for t in T if cuts[k] - 1e-9 <= t <= cuts[k + 1] + 1e-9]
        L = [at_t(r1, ps[0], t) for t in ts]; R = [at_t(r2, ps[1], t) for t in ts]
        for j in range(nc):
            a = [lp(l, r, j / nc) for l, r in zip(L, R)]; b = [lp(l, r, (j + 1) / nc) for l, r in zip(L, R)]
            out.append((a + b[::-1], mid(a[0], b[0])))
    return out
def halves(p):
    """a 5-corner piece (base a, b; sides up to c, e; tip d) cut across its middle into a base quad and a tip"""
    a, b, c, d, e = p; m1, m2 = mid(a, e), mid(b, c)
    return [([a, b, m2, m1], mid(a, b)), ([m1, m2, c, d, e], mid(m1, m2))]
def panels(f):
    """the 18 entries (layer, polygon, root) at fold f: ring 0, then ring 1, then ring 2, each from the hull out;
    the prong comes before the nose so the nose is drawn over it as the prongs slide back"""
    g = f * f * (3 - 2 * f)
    def at(pair): return [lp(a, b, g) for a, b in zip(*pair)]
    out = [(0, q, r) for q, r in halves(at(PRONG))]
    nose = at(NOSE); out.append((0, nose, (1.0, lp(nose[3], nose[2], 0.3)[1])))
    out += [(1, q, r) for q, r in halves(at(POD))]
    out += [(1, q, r) for q, r in arm(at(INNER), OPEN_P[0], 2, 2)]
    out += [(2, q, r) for q, r in arm(at(OUTER), OPEN_P[1], 3, 3)]
    assert [l for l, _, _ in out] == [0] * 3 + [1] * 6 + [2] * 9
    return out

def to_pic(q, w, h):
    """ship-texel polygon -> pixel polygon on the Gemini picture"""
    kx, ky = w / (BOX[2] - BOX[0]), h / (BOX[3] - BOX[1])
    return [(((x + A.CW / 2) * 2 - BOX[0]) * kx, ((y + A.CH / 2) * 2 - BOX[1]) * ky) for x, y in q]
def even_arms(a):
    """Gemini drew the outer half of each V arm flatter and darker than the inner half: pull its tones (keeping the
    dark outline) up to the inner arm's, side by side, so the arm reads as one piece"""
    from PIL import ImageDraw
    h, w = a.shape[:2]
    def mask(q):
        m = Image.new('L', (w, h), 0); d = ImageDraw.Draw(m)
        for sgn in (1, -1): d.polygon([(x, y) for x, y in to_pic([(sgn * x, y) for x, y in q], w, h)], fill=255)
        return np.array(m) > 0
    keyed = ~((a[..., 0] > a[..., 1] + 30) & (a[..., 2] > a[..., 1] + 30))
    lum = a.sum(-1) / 3
    mo, mi = mask(OUTER[0]) & keyed, mask(INNER[0]) & keyed & ~mask(OUTER[0])
    body = lambda m: m & (lum > 45)   # leave the outline and the deepest seams alone
    o, i = a[body(mo)].astype(float), a[body(mi)].astype(float)
    sc = i.std(0) / np.maximum(1, o.std(0))
    b = a.astype(float); sel = body(mo)
    b[sel] = (b[sel] - o.mean(0)) * sc + i.mean(0)
    return np.clip(b, 0, 255).astype(np.int64)

PIECE_OF = [0, 0, 1, 2, 2, 3, 3, 3, 3] + [4] * 9   # panel -> piece (prong, nose, pod, inner arm, outer arm)
def pieces(f):
    g = f * f * (3 - 2 * f)
    def at(pair): return [lp(a, b, g) for a, b in zip(*pair)]
    return [(0, at(P), (0, 0)) for P in (PRONG, NOSE, POD, INNER, OUTER)]
def grow(a, n):
    for _ in range(n):
        p = np.pad(a, 1); a = a | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    return a
def piece_mask(i, f, box):
    """the whole piece panel i was cut from, at 2x over the panel's texel box padded by 1 (so 2 px at 2x)"""
    x0, x1, y0, y1 = box
    A.use(pieces(f)); A.POST = None
    cv = A.draw({2 * PIECE_OF[i // 2] + i % 2}, 'gun', ship=False)
    m = cv.px[y0 - 1:y1 + 2, x0 - 1:x1 + 2, 3] > 0
    A.use(panels(f))
    return np.repeat(np.repeat(m, 2, 0), 2, 1)
def paint(im, c, p, cw, ch, p0, src, i, f, box):
    """one panel painted from the picture with its dark outline only on the piece's own edge: where it meets the
    next panel of the same piece the picture runs on, with a soft seam, so a V arm reads as one arm, not cobbles"""
    pm = piece_mask(i, f, box)
    im = np.pad(im, ((2, 2), (2, 2), (0, 0))); c = (c[0] - 2, c[1] - 2)
    a = im[..., 3] > 0; a2 = grow(a, 2) & pm
    im2 = im.copy(); im2[a2 & ~a] = (90, 100, 116, 255)
    out = GP.blade_paint(im2, c, p, cw, ch, p0, src)
    out[~a] = 0
    seam = GP.rim(a) & ~GP.rim(pm) & pm
    out[seam, :3] = (out[seam, :3].astype(int) * 0.72).astype(np.uint8)
    return out[2:-2, 2:-2]

def source():
    a = even_arms(np.array(Image.open(PIC).convert('RGB')).astype(np.int64))
    ok = GHS.keyed(a.astype(np.int16)) & ~((a[..., 0] > a[..., 1] + 30) & (a[..., 2] > a[..., 1] + 30))
    S = np.zeros((a.shape[0] + 1, a.shape[1] + 1, 3), np.int64); N = np.zeros((a.shape[0] + 1, a.shape[1] + 1), np.int64)
    S[1:, 1:] = np.cumsum(np.cumsum(a * ok[..., None], 0), 1); N[1:, 1:] = np.cumsum(np.cumsum(ok, 0), 1)
    return S, N, a.shape[1] / (BOX[2] - BOX[0]), a.shape[0] / (BOX[3] - BOX[1])

def render(i, f):
    A.use(panels(f)); A.POST = None
    cv = A.draw({i}, 'gun', ship=False)
    a = cv.px[..., 3] > 0; ys, xs = np.nonzero(a); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    im = np.array(Image.fromarray(cv.px[y0:y1 + 1, x0:x1 + 1], 'RGBA').resize(((x1 - x0 + 1) * 2, (y1 - y0 + 1) * 2), Image.NEAREST))
    return im, (2 * x0, 2 * y0), [tuple(q) for q in A.PL[i][1]], cv.w, cv.h, (x0, x1, y0, y1)

def main():
    src = source(); man = json.load(open(os.path.join(OUT, 'manifest.json')))
    for k in [k for k in man if k.startswith('sv_lp')]: del man[k]
    data = []
    for lv in range(LV):
        f = lv / (LV - 1); rows = []
        for i in range(36):
            _, _, p0, _, _, _ = render(i, 0)
            im, c, p, cw, ch, (x0, x1, y0, y1) = render(i, f)
            im[..., 3] = np.where(GP.flesh(im), 255, im[..., 3]); im[GP.flesh(im), :3] = (90, 100, 116)   # no flesh roots: the plates lock on clean
            out = paint(im, c, p, cw, ch, p0, src, i, f, (x0, x1, y0, y1))
            name = 'sv_lp%d_%d' % (lv, i); Image.fromarray(out, 'RGBA').save(os.path.join(OUT, name + '.png'))
            cxT = (x0 + x1 + 1) / 2 - cw / 2; cyT = (y0 + y1 + 1) / 2 - ch / 2
            man[name] = {'w': out.shape[1] / 2.3, 'h': out.shape[0] / 2.3, 'px': round(-(OX + cxT * U), 3), 'py': round(-(OY + cyT * U), 3)}
            mutate(Image.fromarray(out, 'RGBA'), kind_of(i)).save(os.path.join(OUT, 'sv_lpm%d_%d.png' % (lv, i))); man['sv_lpm%d_%d' % (lv, i)] = dict(man[name])
            if lv == 0: recolor(Image.fromarray(out, 'RGBA')).save(os.path.join(OUT, 'sv_lpr_%d.png' % i)); man['sv_lpr_%d' % i] = dict(man[name])
            l, q, r = A.PL[i]
            cx = sum(x for x, _ in q) / len(q); cy = sum(y for _, y in q) / len(q)
            area = abs(sum(q[j][0] * q[j - 1][1] - q[j - 1][0] * q[j][1] for j in range(len(q)))) / 2
            bx, by = r[0] * 0.75 + cx * 0.25, r[1] * 0.75 + cy * 0.25
            g = lambda x, y: [round(OX + x * U, 2), round(OY + y * U, 2)]
            rows.append(g(cx, cy) + g(bx, by) + g(*r) + [round(max(1.0, math.sqrt(area / math.pi) * U), 2)])
        data.append(rows)
    json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1, sort_keys=True)
    js = ('// ---------- the new Lancer (VL) armour: plate data (generated by tools/art/fx/lancer/vl.py; do not edit) ----------\n'
          '// LP_V[level][plate] = [centre x, y, bead x, y, root x, y, radius], laid out like LP (06c-lancer-plates.js).\n'
          'const LP_V = %s;\n' % json.dumps(data, separators=(',', ':')))
    open(os.path.join(ROOT, 'src', 'game', '06c3-vl-plates.js'), 'w').write(js)
    print('painted', 36 * LV, 'VL plates')

if __name__ == '__main__': main()
