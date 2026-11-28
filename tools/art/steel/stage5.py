# v28 sprites for Stage 5, THE ROOT: the hive's mind, grown as crystal through steel and meat. v19.py exports them.
# Every part points toward +y (down the screen, at the player) unless noted. Crystal facets are separate plates at
# different ramp levels, so the shading in steellib turns them into cut gems.
import math
from steellib import ell, bez, blade, sector, RAMPS, hx
from boss22 import _spine, carapace, underlay

RAMPS['xtal'] = [hx(c) for c in ['#120a2a', '#22124a', '#3a1e78', '#5a32b0', '#7f5ae0', '#a98bff', '#d6c8ff', '#f6f0ff']]
RAMPS['ice'] = [hx(c) for c in ['#0a1a2a', '#123050', '#1f5080', '#3478b0', '#5aa8e0', '#9ad8ff', '#e8fbff']]
X = RAMPS['xtal']

def gem(s, cx, cy, rx, ry, n, rot, ramp='xtal', lv=4):
    # a cut gem seen from above: a ring of facets around a table, each facet lit by which way it faces
    pts = [(cx + math.cos(rot + i * 2 * math.pi / n) * rx, cy + math.sin(rot + i * 2 * math.pi / n) * ry) for i in range(n)]
    tab = [(cx + (x - cx) * 0.45, cy + (y - cy) * 0.45) for x, y in pts]
    for i in range(n):
        a = rot + (i + 0.5) * 2 * math.pi / n
        face = -math.cos(a - (-2.3))   # facing up-left is lit
        s.p([pts[i], pts[(i + 1) % n], tab[(i + 1) % n], tab[i]], ramp, max(1, min(len(RAMPS[ramp]) - 2, lv + round(face * 1.6))), rim=False)
    s.p(tab, ramp, lv + 1, rim=True)
    return pts

def prism(K, F, G):
    # 32 x 36, anchor (16, 17): a crystal drone. A long gem held in a steel collar with two vanes, a vein at its heart
    s = K(32, 36, 2); cx, cy = 16, 17
    for sd in (-1, 1):
        s.p(blade((cx + sd * 5, 12), (cx + sd * 5, 22), (cx + sd * 15.5, 26), (cx + sd * 13, 12), (cx + sd * 11, 25), 6), 'steel', 5 if sd < 0 else 4)
    gem(s, cx, cy, 8, 15, 6, -math.pi / 2)
    s.p(sector(7.6, 9.6, -2.6, -0.55, 8, 0.2) and [(cx + x, cy + y) for x, y in sector(7.6, 9.6, -2.6, -0.55, 8, 0.2)], 'steel', 6)
    s.p([(cx + x, cy + y) for x, y in sector(7.6, 9.6, 0.55, 2.6, 8, 0.2)], 'steel', 4)
    s.dot(cx, cy + 1, F[6], F[5], 1.1)
    return s

def shard(K, F, G):
    # 14 x 26, anchor (7, 11): a crystal dart, a kite of four facets with a steel spine
    s = K(14, 26, 2); cx = 7
    top, l, r, tip = (cx, 1), (1.2, 9), (12.8, 9), (cx, 25)
    s.p([top, l, (cx, 11)], 'xtal', 6, rim=False); s.p([top, (cx, 11), r], 'xtal', 4, rim=False)
    s.p([l, tip, (cx, 11)], 'xtal', 4, rim=False); s.p([(cx, 11), tip, r], 'xtal', 2, rim=False)
    s.p([(cx - 1, 3), (cx + 1, 3), (cx + 0.8, 20), (cx - 0.8, 20)], 'steel', 6)
    s.dot(cx, 10, X[7], X[5], 0.6)
    return s

def seer(K, F, G):
    # 36 x 36: an eye of the hive mind. A steel octagon, a crystal lens of eight facets, a meat eye behind the glass
    s = K(36, 36, 2); c = 18
    oct_ = [(c + math.cos(i * math.pi / 4 + math.pi / 8) * 17, c + math.sin(i * math.pi / 4 + math.pi / 8) * 17) for i in range(8)]
    s.p(oct_, 'steel', 3)
    for i in range(8):
        a0 = i * math.pi / 4 + math.pi / 8
        s.p([(c + x, c + y) for x, y in sector(12.5, 16.4, a0 + 0.06, a0 + math.pi / 4 - 0.06, 3, 0.05)], 'steel', 4 + (1 if i in (4, 5, 6) else 0) - (1 if i in (0, 1) else 0))
    s.p(ell(c, c, 11.5, 11.5, 32), 'flesh', 1)
    s.p(ell(c, c + 1, 7, 9, 24), 'flesh', 3, rim=False)
    s.p(ell(c, c + 1, 2.2, 7, 14), 'flesh', 0, rim=False)
    gem(s, c, c, 11, 11, 8, math.pi / 8, 'ice', 3)
    s.dot(c - 4, c - 5, RAMPS['ice'][6], RAMPS['ice'][5], 1)
    return s

def tess_node(K, F, G):
    # 18 x 18: a corner of the Tesseract. A small octahedron of crystal pinned by four steel pins
    s = K(18, 18, 2); c = 9
    for i in range(4):
        a = i * math.pi / 2 + math.pi / 4
        P = lambda r, da=0: (c + math.cos(a + da) * r, c + math.sin(a + da) * r)
        s.p([P(5, -0.35), P(8.6, -0.12), P(8.6, 0.12), P(5, 0.35)], 'steel', 5 + (i % 2))
    gem(s, c, c, 6.5, 6.5, 4, 0, 'xtal', 4)
    s.dot(c, c, X[7], X[5], 0.7)
    return s

def tess_core(K, F, G):
    # 40 x 40: the Tesseract's heart, a fist of meat clamped in a crystal cage of six facets
    s = K(40, 40, 2); c = 20
    s.p(ell(c, c, 13, 13, 30), 'flesh', 2)
    s.p(ell(c - 2, c - 2, 8, 8, 24), 'flesh', 4, rim=False)
    for i in range(6):
        a = i * math.pi / 3
        P = lambda r, da=0: (c + math.cos(a + da) * r, c + math.sin(a + da) * r)
        s.p([P(10, -0.42), P(19, -0.2), P(19, 0.2), P(10, 0.42)], 'xtal', 5 if i in (3, 4) else 3 if i in (0, 1) else 4)
        s.line([P(11, 0), P(18, 0)], X[6])
    s.dot(c, c, F[6], F[5], 1.6)
    return s

def root_core(K, F, G):
    # 72 x 72: the Root, the seed the hive grew its mind from. A great twelve-faceted crystal over a heart, ringed
    # with steel, with veins running out under the glass
    s = K(72, 72, 2); c = 36
    s.p(ell(c, c, 34, 34, 48), 'steel', 2)
    for i in range(12):
        a0 = i * math.pi / 6
        s.p([(c + x, c + y) for x, y in sector(28, 34, a0 + 0.05, a0 + math.pi / 6 - 0.05, 4, 0.1)], 'steel', 4 + (1 if 6 <= i <= 9 else 0) - (1 if i <= 2 else 0))
    s.p(ell(c, c, 27, 27, 40), 'flesh', 1)
    for k in range(8):
        a = k * math.pi / 4 + 0.2
        s.line(bez((c + math.cos(a) * 6, c + math.sin(a) * 6), (c + math.cos(a + 0.4) * 16, c + math.sin(a + 0.4) * 16), (c + math.cos(a + 0.2) * 26, c + math.sin(a + 0.2) * 26), 10), F[4], F[5])
    s.p(ell(c, c + 2, 11, 12, 28), 'flesh', 3, rim=False)
    s.p(ell(c - 3, c - 2, 5, 5, 18), 'flesh', 5, rim=False)
    gem(s, c, c, 25, 25, 12, 0, 'xtal', 3)
    s.dot(c - 9, c - 11, X[7], X[6], 1.4)
    return s

def root_petal(K, F, G):
    # 26 x 60, anchor (13, 6) at its root: a blade of crystal grown out of a steel socket, pointing down (+y)
    s = K(26, 60, 2); cx = 13
    s.p([(cx - 6, 1), (cx + 6, 1), (cx + 7, 10), (cx - 7, 10)], 'steel', 4)
    s.p([(cx - 5, 2), (cx + 5, 2), (cx + 5.6, 6), (cx - 5.6, 6)], 'steel', 6)
    L = [(cx - 8, 10), (cx - 11, 30), (cx - 3, 58)]; R = [(cx + 8, 10), (cx + 11, 30), (cx + 3, 58)]
    s.p([L[0], L[1], (cx, 32), (cx, 10)], 'xtal', 5, rim=False)
    s.p([(cx, 10), (cx, 32), R[1], R[0]], 'xtal', 3, rim=False)
    s.p([L[1], L[2], (cx, 59), (cx, 32)], 'xtal', 4, rim=False)
    s.p([(cx, 32), (cx, 59), R[2], R[1]], 'xtal', 2, rim=False)
    s.line([(cx, 11), (cx, 56)], X[6])
    s.line(bez((cx - 2, 12), (cx - 6, 26), (cx - 3, 44), 8), F[4], F[5])
    s.dot(cx, 30, F[6], F[5], 0.8)
    return s
