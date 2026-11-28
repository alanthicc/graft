# v22 bosses: organic, alien parts. Carapace plates layered like scales along curved spines, hooked thorns,
# flesh showing in the gaps with lit veins, pores and fine ribs. Same names, sizes and anchors as v19 so the game's
# poses still fit; v19.py pulls these in over its older, blockier versions.
import math
from steellib import ell, bez, blade
def _spine(p0, p1, p2, n=40): return bez(p0, p1, p2, n)
def _norm(pts, i):
    a = pts[max(0, i - 1)]; b = pts[min(len(pts) - 1, i + 1)]
    dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy) or 1
    return (-dy / L, dx / L), (dx / L, dy / L)
def _at(pts, t):
    f = t * (len(pts) - 1); i = min(len(pts) - 2, int(f)); u = f - i
    return (pts[i][0] * (1 - u) + pts[i + 1][0] * u, pts[i][1] * (1 - u) + pts[i + 1][1] * u), _norm(pts, i + (1 if u > 0.5 else 0))
def carapace(s, sp, wfn, n, ramp='steel', lv=5, thorn=0, side=1, bulge=0.6, inner=True, ribs=True, F=None):
    """Plates along spine sp, tip first so each root-side plate overlaps the next, its lower edge bowed toward the tip."""
    for k in reversed(range(n)):
        t0, t1 = k / n, min(1, (k + 1) / n + 0.04)
        L, R = [], []
        for j in range(7):
            t = t0 + (t1 - t0) * j / 6; (x, y), ((nx, ny), _) = _at(sp, t); w = wfn(t)
            L.append((x + nx * w, y + ny * w)); R.append((x - nx * w * 0.85, y - ny * w * 0.85))
        (cx, cy), (_, (tx, ty)) = _at(sp, t1); w1 = wfn(t1)
        tipc = (cx + tx * w1 * bulge, cy + ty * w1 * bulge)
        poly = L + bez(L[-1], tipc, R[-1], 6)[1:-1] + list(reversed(R))
        s.p(poly, ramp, lv + (k % 2))
        if inner:
            c0 = ((L[2][0] + R[2][0] + L[5][0] + R[5][0]) / 4, (L[2][1] + R[2][1] + L[5][1] + R[5][1]) / 4)
            s.p([(c0[0] + (x - c0[0]) * 0.55, c0[1] + (y - c0[1]) * 0.55) for x, y in poly], ramp, lv + 2 + (k % 2))
        if thorn:
            (x, y), ((nx, ny), (tx, ty)) = _at(sp, t1 - 0.02); w = wfn(t1) * side
            bx, by = x + nx * w, y + ny * w
            s.p([(bx - tx * 1.2, by - ty * 1.2), (bx + nx * side * thorn + tx * thorn * 0.7, by + ny * side * thorn + ty * thorn * 0.7), (bx + tx * 1.0, by + ty * 1.0)], ramp, lv + 1)
        if ribs and F:
            (x, y), ((nx, ny), _) = _at(sp, (t0 + t1) / 2); w = wfn((t0 + t1) / 2)
            s.line([(x + nx * w * 0.5, y + ny * w * 0.5), (x - nx * w * 0.4, y - ny * w * 0.4)], RAMPS_STEEL_LO)
RAMPS_STEEL_LO = (42, 47, 56)
def underlay(s, sp, wfn, grow=1.4, lv=1):
    L = []; R = []
    for j in range(25):
        t = j / 24; (x, y), ((nx, ny), _) = _at(sp, t); w = wfn(t) * grow + 0.6
        L.append((x + nx * w, y + ny * w)); R.append((x - nx * w * 0.9, y - ny * w * 0.9))
    s.p(L + list(reversed(R)), 'flesh', lv, rim=False)
def vein_along(s, sp, off, F, t0=0.05, t1=0.92, glow=True):
    pts = []
    for j in range(16):
        t = t0 + (t1 - t0) * j / 15; (x, y), ((nx, ny), _) = _at(sp, t); pts.append((x + nx * off(t), y + ny * off(t)))
    s.line(pts, F[5], F[4] if glow else None)

def gate_blade(K, F):
    # 22 x 54, root at the top near the core, tip at the bottom: a hooked scythe of scales with a thorned back
    s = K(22, 54, 2)
    sp = _spine((11, 2.4), (0.5, 24), (12.5, 52.5))
    wf = lambda t: 5.2 * (1 - t) ** 0.8 + 0.5
    underlay(s, sp, wf, 1.35)
    carapace(s, sp, wf, 6, lv=4, thorn=2.6, side=1)
    s.p(ell(11, 4, 3.4, 3.2, 18), 'gun', 3); s.p(ell(11, 4, 1.8, 1.7, 12), 'flesh', 3, rim=False)   # root socket
    vein_along(s, sp, lambda t: -wf(t) * 0.95, F)
    for t in (0.22, 0.42, 0.62): (x, y), ((nx, ny), _) = _at(sp, t); s.dot(x - nx * wf(t) * 1.15, y - ny * wf(t) * 1.15, F[5], F[4])
    s.dot(11, 4, F[5], F[4], 0.6)
    return s
def gate_petal(K, F):
    s = K(16, 30, 2)
    sp = _spine((8, 1.5), (5.5, 15), (8, 29))
    wf = lambda t: 5.6 * math.sin(math.pi * min(1, t * 1.15 + 0.08)) ** 0.7 + 0.4
    underlay(s, sp, wf, 1.2, 2)
    carapace(s, sp, lambda t: wf(t) * 0.9, 4, lv=4, bulge=0.5)
    s.line([(8, 4), (7, 12), (7.3, 20), (8, 26)], F[5], F[4])
    s.dot(7, 9, F[6], F[5]); s.dot(7.4, 17, F[6], F[5])
    return s
def gate_core(K, F, G):
    # 42 x 42: an iris of hooked talons spiralling around a slit-pupilled eye
    s = K(42, 42, 2); c = 21
    s.p(ell(c, c, 20.4, 20.4, 40), 'flesh', 1, rim=False)
    n = 11
    for i in range(n):
        a = i * 2 * math.pi / n; aw = 2 * math.pi / n * 1.25; sw = 0.75
        P = lambda r, ang: (c + r * math.cos(ang), c + r * math.sin(ang))
        root_a, root_b, tip = P(11, a), P(11.5, a + aw), P(20.2, a + aw * 0.5 + sw)
        s.p(blade(root_a, root_b, tip, P(18, a + 0.15), P(17.5, a + aw + 0.2), 8), 'steel', 4 + (i % 2))
        s.p(blade(P(12.5, a + 0.12), P(12.8, a + aw * 0.7), P(18.2, a + aw * 0.45 + sw * 0.8), P(16.5, a + 0.3), P(16, a + aw * 0.8), 6), 'steel', 7 + (i % 2))
        s.dot(*P(13.4, a + aw * 0.4), F[5], None)
    s.p(ell(c, c, 11.2, 11.2, 36), 'flesh', 2, rim=False)
    for i in range(12):
        a = i * math.pi / 6; s.line([(c + 7.8 * math.cos(a), c + 7.8 * math.sin(a)), (c + 10.6 * math.cos(a + 0.18), c + 10.6 * math.sin(a + 0.18))], F[3])
    s.p(ell(c, c + 0.3, 7.8, 8.6, 32), 'flesh', 4)
    s.p(ell(c - 2.6, c - 3, 3, 3.3), 'flesh', 5, rim=False)
    s.p([(c, c - 6.8), (c + 1.6, c - 2), (c + 1.8, c + 2.4), (c, c + 7.2), (c - 1.8, c + 2.4), (c - 1.6, c - 2)], 'gun', 0, rim=False)  # slit pupil
    s.dot(c - 0.4, c - 3.2, F[6], F[5])
    return s

def w_seg(K, F, lv):
    # 26 x 24, pointing outward along -y: a mandible claw. A ribbed body on a narrow neck, three long curved tines
    # with deep gaps between them, and a hooked barb on each flank. Flesh shows at the joints.
    w, h = 26, 24; s = K(w, h, 2); cx = 13
    body = bez((cx - 2.4, 23.4), (cx - 8.6, 18), (cx - 7.6, 10.4), 8) + bez((cx - 7.6, 10.4), (cx, 7.6), (cx + 7.6, 10.4), 8)[1:] + bez((cx + 7.6, 10.4), (cx + 8.6, 18), (cx + 2.4, 23.4), 8)[1:]
    s.p([(cx + (x - cx) * 1.15, y + 0.6) for x, y in body], 'flesh', 2, rim=False)
    for sd in (-1, 1):                                                                   # flank barbs, behind the body
        s.p(blade((cx + sd * 6.2, 16.5), (cx + sd * 7.8, 12.4), (cx + sd * 12.6, 7.6), (cx + sd * 10.6, 17), (cx + sd * 10.4, 11.6), 6), 'steel', lv)
    for sd in (-1, 1):                                                                   # side tines
        tine = blade((cx + sd * 0.6, 11), (cx + sd * 6.6, 11.6), (cx + sd * 9.6, 0.8), (cx + sd * 2.4, 4.2), (cx + sd * 8.6, 7.4), 8)
        s.p([(x, y + 0.8) for x, y in tine], 'flesh', 2, rim=False); s.p(tine, 'steel', lv + 1)
        s.line(bez((cx + sd * 3.6, 10.4), (cx + sd * 5.8, 6), (cx + sd * 8.8, 2), 5), (58, 65, 77))
    ctr = blade((cx - 2.6, 11), (cx + 2.6, 11), (cx, -0.2), (cx - 2.4, 4), (cx + 2.4, 4), 6)
    s.p(ctr, 'steel', lv + 2)
    s.p(body, 'steel', lv)
    for i in range(3):                                                                   # ribs across the body
        yy = 12.4 + i * 3.4; ww = 6.6 - i * 1.4
        s.p(bez((cx - ww, yy + 1.4), (cx, yy - 0.8), (cx + ww, yy + 1.4), 6) + bez((cx + ww * 0.8, yy + 2.6), (cx, yy + 1), (cx - ww * 0.8, yy + 2.6), 6), 'steel', lv + 2 + (i % 2))
    s.line([(cx, 22), (cx, 2)], F[5], F[4])
    for sd in (-1, 1): s.dot(cx + sd * 4.6, 19.6, F[5], F[4])
    return s
def w_outer(K, F):
    # 30 x 16: a horn of the outer crown, its top a row of hooked teeth, ribbed underneath
    w, h = 30, 16; s = K(w, h, 2)
    top = [(1, 14)]
    for i in range(6):
        x0 = 1.6 + i * 4.5; hgt = 2.4 + 2.2 * math.sin(math.pi * (i + 0.5) / 6)
        top += [(x0 + 0.6, 10 - hgt * 0.4), (x0 + 3.6, 7.8 - hgt * 1.5), (x0 + 2.6, 9.6 - hgt * 0.5), (x0 + 4.5, 10.4 - hgt * 0.35)]
    top += [(29, 14)]
    bot = bez((29, 14), (15, 10.6), (1, 14), 10)[1:-1]
    poly = top + bot
    s.p([(x, y + 1.3) for x, y in poly], 'flesh', 2, rim=False)
    s.p(poly, 'steel', 5)
    s.p(bez((3, 13.2), (15, 8.2), (27, 13.2), 10) + bez((25, 13.6), (15, 10.8), (5, 13.6), 10), 'steel', 7)
    s.line(bez((3.6, 13.6), (15, 9.6), (26.4, 13.6), 10), F[5], F[4])
    for i in range(6): s.dot(4.4 + i * 4.5, 10.2 - 1.6 * math.sin(math.pi * (i + 0.5) / 6), F[5])
    return s
def w_turret(K, F, G):
    # 24 x 32, pivot (12, 12), fangs toward +y: a ribbed pod with two curved fangs that meet at the muzzle
    s = K(24, 32, 2); x, y = 12, 12
    s.p(ell(x, y, 10, 10, 30), 'flesh', 1, rim=False)
    for k in range(7):
        a0 = k * 2 * math.pi / 7 - math.pi / 2; a1 = a0 + 2 * math.pi / 7 * 1.15
        P = lambda r, a: (x + r * math.cos(a), y + r * math.sin(a))
        s.p(blade(P(3.5, a0), P(3.5, a1), P(9.6, a0 + 0.9), P(9.4, a0 + 0.2), P(8, a1), 6), 'steel', 5 + (k % 2))
    s.p(ell(x, y, 4.2, 4.2, 20), 'steel', 8)
    for sd in (-1, 1):
        fang = blade((x + sd * 1.2, y + 4), (x + sd * 4.2, y + 4.5), (x + sd * 2.4, y + 19.5), (x + sd * 0.4, y + 12), (x + sd * 5.4, y + 12), 8)
        s.p(fang, 'steel', 6)
        s.line(bez((x + sd * 2.6, y + 6), (x + sd * 3.6, y + 12), (x + sd * 2.4, y + 18.5), 6), (70, 78, 90))
        s.dot(x + sd * 2.4, y + 19, F[5], F[4], 0)
    s.dot(x, y, F[5], F[4], 1)
    return s
def w_heart(K, F, kind):
    s = K(30, 30, 2); x, y = 15, 15
    r = 7 if kind == 'closed' else 9.5
    s.p(ell(x, y, r * 1.38, r * 1.5, 32), 'flesh', 1, rim=False)
    s.p(ell(x, y + 0.5, r, r * 1.15, 30), 'flesh', 4)
    s.p(ell(x - r * 0.3, y - r * 0.35, r * 0.4, r * 0.45), 'flesh', 5, rim=False)
    for i in range(7):                                                               # veins over the muscle
        a = i * 2 * math.pi / 7 + 0.3
        s.line(bez((x + r * 0.3 * math.cos(a), y + r * 0.3 * math.sin(a)), (x + r * 0.8 * math.cos(a + 0.35), y + r * 0.8 * math.sin(a + 0.35)), (x + r * 1.3 * math.cos(a + 0.2), y + r * 1.42 * math.sin(a + 0.2)), 5), F[2])
    if kind == 'seal':
        for k in range(5):
            a0 = k * 2 * math.pi / 5; P = lambda rr, a: (x + rr * math.cos(a), y + rr * 1.06 * math.sin(a))
            s.p(blade(P(1.2, a0), P(1.5, a0 + 1.3), P(12.8, a0 + 0.9), P(9, a0 - 0.1), P(11.6, a0 + 1.5), 8), 'steel', 5 + (k % 2))
            s.p(blade(P(3, a0 + 0.25), P(3.2, a0 + 1.05), P(10.6, a0 + 0.85), P(7.8, a0 + 0.2), P(9.6, a0 + 1.2), 6), 'steel', 7 + (k % 2))
        s.dot(x, y, F[5], F[4], 1)
    else:
        s.dot(x, y, F[6], F[5], 2 if kind == 'open' else 1)
    return s
