# v26 sprites for the stages above the sky, in the same steel-and-veins style. v19.py exports them.
# Every part points toward +y (down the screen, at the player) unless noted.
import math
from steellib import ell, bez, blade, sector, RAMPS, hx
from boss22 import _spine, carapace, underlay, vein_along

RAMPS['gold'] = [hx(c) for c in ['#2a1204', '#4a2206', '#7a3a0a', '#b05a10', '#e08a20', '#ffc04a', '#fff0b0']]
RAMPS['sail'] = [hx(c) for c in ['#1a0a08', '#3a1610', '#5c2414', '#86381a', '#b05424', '#d87a3a']]

# ---------------- Stage 2 ----------------
def rock(K, F, G):
    # 48 x 40: a shard of drifting hive rock that a turret has grown into
    s = K(48, 40, 2); cx, cy = 24, 20
    pts = [(2, 22), (7, 9), (17, 3), (31, 2), (42, 8), (47, 19), (44, 31), (33, 38), (18, 39), (7, 33)]
    s.p(pts, 'steel', 1)
    s.p([(cx + (x - cx) * 0.78 - 1, cy + (y - cy) * 0.74 - 1) for x, y in pts], 'steel', 2)
    s.p([(9, 18), (16, 9), (25, 7), (21, 16)], 'steel', 4); s.p([(36, 12), (43, 18), (38, 22)], 'steel', 3)
    s.p([(12, 29), (20, 34), (14, 35)], 'steel', 2)
    s.line(bez((5, 24), (14, 30), (22, 27), 8), F[3], F[5]); s.line(bez((30, 33), (38, 28), (44, 22), 8), F[3], F[5])
    s.dot(9, 27, F[5], F[4], 1); s.dot(40, 26, F[5], F[4], 1)
    return s

# ---------------- Stage 3: the corona ----------------
def moth(K, F, G):
    # 56 x 34, anchor (28, 14): a solar-sail drone. Two great sails of membrane on steel spars, a scaled body
    s = K(56, 34, 2); cx = 28
    for sd in (-1, 1):
        root = (cx + sd * 3, 12)
        tips = [(cx + sd * 27, 3), (cx + sd * 26, 16), (cx + sd * 20, 29)]
        s.p([root] + bez(tips[0], (cx + sd * 30, 10), tips[1], 6) + bez(tips[1], (cx + sd * 25, 24), tips[2], 6)[1:] + [(cx + sd * 4, 20)], 'sail', 2, rim=False)
        s.p([(cx + sd * 6, 13)] + bez((cx + sd * 22, 7), (cx + sd * 24, 14), (cx + sd * 18, 22), 6) + [(cx + sd * 6, 18)], 'sail', 3, rim=False)
        for tp in tips:
            s.p([(root[0], root[1] - 1.2), (tp[0], tp[1] - 0.6), (tp[0], tp[1] + 0.6), (root[0], root[1] + 1.2)], 'steel', 6)
            s.dot(tp[0], tp[1], hx('#ffc04a'), hx('#ff8a20'), 0.8)
    sp = _spine((cx, 1), (cx + 0.4, 14), (cx, 31))
    wf = lambda t: 4.6 * math.sin(math.pi * (0.15 + 0.7 * t)) + 0.6
    underlay(s, sp, wf, 1.3, 2)
    carapace(s, sp, wf, 4, lv=4, bulge=0.5, F=F)
    s.dot(cx, 15, hx('#fff0b0'), hx('#ffb347'), 1.4)
    s.line([(cx, 4), (cx, 12)], F[5], F[4])
    return s
def mine(K, F, G):
    # 26 x 26: a spore mine, a scaled pod with eight hooked spines and a hot seed inside
    s = K(26, 26, 2); c = 13
    for k in range(8):
        a = k * math.pi / 4 + 0.2
        P = lambda r, da=0: (c + math.cos(a + da) * r, c + math.sin(a + da) * r)
        s.p(blade(P(6, -0.25), P(6, 0.25), P(12.6, 0.12), P(10, -0.2), P(10.4, 0.3), 6), 'steel', 5 + k % 2)
    s.p(ell(c, c, 7.4, 7.4, 30), 'gun', 3)
    for k in range(6):
        a0 = k * math.pi / 3
        s.p([(c + x, c + y) for x, y in sector(3.2, 7.0, a0 + 0.1, a0 + math.pi / 3 - 0.1, 6, 0.2)], 'steel', 5 + k % 2)
    s.p(ell(c, c, 2.8, 2.8, 16), 'gold', 5)
    s.dot(c, c, hx('#fff0b0'), hx('#ffb347'), 1.2)
    return s
def weaver(K, F, G):
    # 22 x 24, anchor (11, 10): a small craft that spins a burning thread. An arrowhead of scales around an emitter
    s = K(22, 24, 2); cx = 11
    for sd in (-1, 1):
        s.p(blade((cx + sd * 2, 4), (cx + sd * 3, 14), (cx + sd * 10.6, 20), (cx + sd * 8, 6), (cx + sd * 7, 16), 6), 'steel', 5 if sd < 0 else 4)
    sp = _spine((cx, 1), (cx, 10), (cx, 23))
    wf = lambda t: 3.6 * math.sin(math.pi * (0.2 + 0.6 * t)) + 0.5
    underlay(s, sp, wf, 1.3, 2)
    carapace(s, sp, wf, 3, lv=5, bulge=0.5, F=F)
    s.p(ell(cx, 10, 3.2, 3.2, 18), 'gun', 2); s.p(ell(cx, 10, 1.9, 1.9, 12), 'gold', 5)
    s.dot(cx, 10, hx('#fff0b0'), hx('#ffb347'), 1)
    return s
def loom_ring(K, F, G):
    # 80 x 80: the Loom's frame, a ring of scaled arcs with four hooked spinnerets pointing in (the game turns it)
    s = K(80, 80, 2); c = 40
    for k in range(8):
        a0 = k * math.pi / 4
        s.p([(c + x, c + y) for x, y in sector(29, 37, a0 + 0.05, a0 + math.pi / 4 - 0.05, 10, 0.15)], 'steel', 4 + k % 2)
        s.p([(c + x, c + y) for x, y in sector(31.5, 35, a0 + 0.12, a0 + math.pi / 4 - 0.12, 8, 0.2)], 'steel', 6 + k % 2)
    for k in range(4):
        a = k * math.pi / 2
        P = lambda r, da=0: (c + math.cos(a + da) * r, c + math.sin(a + da) * r)
        s.p(blade(P(30, -0.12), P(30, 0.12), P(16, 0.18), P(22, -0.12), P(22, 0.2), 8), 'steel', 5)
        s.p(ell(*P(15.5, 0.18), 2.6, 2.6, 14), 'gun', 2)
        s.dot(*P(15.5, 0.18), hx('#ffc04a'), hx('#ff8a20'), 1.2)
        s.dot(*P(33, math.pi / 4), F[5], F[4], 1)
    return s
def loom_core(K, F, G):
    # 32 x 32: the Loom's heart, a lidded eye of molten gold in a cage of hooks
    s = K(32, 32, 2); c = 16
    s.p(ell(c, c, 13, 13, 36), 'flesh', 1, rim=False)
    for k in range(6):
        a = k * math.pi / 3 + 0.3
        P = lambda r, da=0: (c + math.cos(a + da) * r, c + math.sin(a + da) * r)
        s.p(blade(P(8, -0.4), P(8, 0.4), P(15.4, 0.3), P(13, -0.3), P(12.6, 0.6), 6), 'steel', 5 + k % 2)
    s.p(ell(c, c, 7.6, 7.6, 28), 'gun', 2)
    s.p(ell(c, c, 5.6, 5.0, 24), 'gold', 4); s.p(ell(c, c, 3, 4.4, 18), 'gold', 6)
    s.p(ell(c, c, 0.9, 3.4, 10), 'gun', 0, rim=False)
    return s
def cor_seg(K, F, G):
    # 40 x 28, anchor (20, 22) on the ring's line, outside toward -y: one armour segment of the Corona's ring
    s = K(40, 28, 2); cx, cy = 20, 46
    s.p([(cx + x, cy + y) for x, y in sector(22, 42, -math.pi / 2 - 0.42, -math.pi / 2 + 0.42, 12, 0.12)], 'flesh', 1, rim=False)
    s.p([(cx + x, cy + y) for x, y in sector(24, 40, -math.pi / 2 - 0.4, -math.pi / 2 + 0.4, 12, 0.12)], 'steel', 4)
    s.p([(cx + x, cy + y) for x, y in sector(28, 37, -math.pi / 2 - 0.32, -math.pi / 2 + 0.32, 10, 0.18)], 'steel', 6)
    for sd in (-1, 0, 1):
        a = -math.pi / 2 + sd * 0.28
        P = lambda r, da=0: (cx + math.cos(a + da) * r, cy + math.sin(a + da) * r)
        s.p([P(39, -0.05), P(46, 0.04), P(39, 0.07)], 'steel', 5)
    s.line([(cx + math.cos(-math.pi / 2 + u) * 31, cy + math.sin(-math.pi / 2 + u) * 31) for u in [i * 0.06 - 0.3 for i in range(11)]], F[5], F[4])
    s.dot(cx, cy - 26, hx('#ffc04a'), hx('#ff8a20'), 1.4)
    return s
def cor_core(K, F, G):
    # 60 x 60: a shard of the star caught in a cage of ribs. The game spins a glow behind it
    s = K(60, 60, 2); c = 30
    s.p(ell(c, c, 16, 16, 40), 'gold', 4)
    s.p(ell(c - 2, c - 3, 11, 11, 34), 'gold', 5, rim=False)
    s.p(ell(c - 4, c - 5, 5, 5, 20), 'gold', 6, rim=False)
    for k in range(8):
        a = k * math.pi / 4 + 0.15
        sp = _spine((c + math.cos(a) * 27, c + math.sin(a) * 27), (c + math.cos(a + 0.5) * 22, c + math.sin(a + 0.5) * 22), (c + math.cos(a + 0.8) * 13, c + math.sin(a + 0.8) * 13), 20)
        wf = lambda t: 2.4 * (1 - t) + 0.6
        carapace(s, sp, wf, 3, lv=4 + k % 2, bulge=0.5, inner=False)
    return s

# ---------------- Stage 4: the heart ----------------
def antibody(K, F, G):
    # 20 x 20: a hunter that eats grafts. Three hooked arms around a mouth
    s = K(20, 20, 2); c = 10
    for k in range(3):
        a = -math.pi / 2 + k * 2 * math.pi / 3 + math.pi
        P = lambda r, da=0: (c + math.cos(a + da) * r, c + math.sin(a + da) * r)
        s.p(blade(P(2, -0.6), P(2, 0.6), P(9.6, 0.5), P(7, -0.2), P(6.6, 0.8), 6), 'steel', 5 + k % 2)
    s.p(ell(c, c, 4.4, 4.4, 20), 'flesh', 3)
    s.p(ell(c, c, 2.2, 2.2, 12), 'flesh', 1, rim=False)
    s.dot(c, c, F[6], F[5], 0.6)
    return s
def clot(K, F, G):
    # 36 x 36: a clot of meat and steel scraps that splits when it breaks
    s = K(36, 36, 2); c = 18
    for (x, y, r) in ((18, 18, 14), (10, 14, 7), (26, 12, 8), (24, 26, 8), (11, 26, 7)):
        s.p(ell(x, y, r, r * 0.92, 28), 'flesh', 2, rim=False)
        s.p(ell(x - r * 0.2, y - r * 0.25, r * 0.6, r * 0.55, 20), 'flesh', 3, rim=False)
    for (a, r) in ((0.4, 12), (2.0, 13), (3.6, 11), (5.0, 12)):
        P = lambda rr, da=0: (c + math.cos(a + da) * rr, c + math.sin(a + da) * rr)
        s.p([P(r - 5, -0.3), P(r + 2, -0.1), P(r + 3, 0.2), P(r - 4, 0.35)], 'steel', 5)
    for (x, y) in ((14, 16), (22, 20), (17, 24)): s.dot(x, y, F[5], F[4], 0.8)
    return s
def valve(K, F, G):
    # 50 x 64, anchor (4, 32) on the wall: a muscle that clamps in from the left wall, teeth of old grafts on its lip
    s = K(50, 64, 2)
    body = bez((0, 2), (40, 6), (44, 32), 12) + bez((44, 32), (40, 58), (0, 62), 12)[1:]
    s.p(body, 'flesh', 2, rim=False)
    s.p([(x * 0.8, 32 + (y - 32) * 0.82) for x, y in body], 'flesh', 3, rim=False)
    for j in range(5):
        y = 10 + j * 11
        s.line(bez((2, y), (24, y + 2), (36, y + 4), 8), F[1])
    for j in range(6):
        y = 8 + j * 9.6
        x = 40 - abs(y - 32) * 0.35
        s.p(blade((x - 4, y - 3), (x - 4, y + 3), (x + 9, y + 1), (x + 3, y - 3), (x + 3, y + 4), 6), 'steel', 5 + j % 2)
    s.dot(30, 32, F[5], F[4], 1.5)
    return s
def choir_head(K, F, G):
    # 28 x 34, anchor (14, 12): one of the Choir's three heads, a hooded skull of scales with a singing maw
    s = K(28, 34, 2); cx = 14
    sp = _spine((cx, 1), (cx + 0.5, 14), (cx, 26))
    wf = lambda t: 10 * math.sin(math.pi * (0.25 + 0.55 * t)) + 0.8
    underlay(s, sp, wf, 1.2, 1)
    carapace(s, sp, wf, 4, lv=4, bulge=0.4, thorn=2, F=F)
    for sd in (-1, 1):
        s.p(blade((cx + sd * 3, 20), (cx + sd * 8, 18), (cx + sd * 2, 33), (cx + sd * 9, 26), (cx + sd * 4, 29), 8), 'steel', 6)
        s.dot(cx + sd * 4.4, 13, F[6], F[5], 0.9)
    s.p(ell(cx, 25, 4, 5, 20), 'flesh', 1, rim=False); s.p(ell(cx, 25, 2.4, 3.2, 14), 'flesh', 4)
    return s
def choir_body(K, F, G):
    # 80 x 44, anchor (40, 18): the body that carries the three heads, a yoke of scaled crests and a ribbed belly
    s = K(80, 44, 2); cx = 40
    s.p(ell(cx, 22, 30, 16, 40), 'flesh', 1, rim=False)
    for sd in (-1, 1):
        sp = _spine((cx + sd * 6, 18), (cx + sd * 26, 4), (cx + sd * 38, 24))
        wf = lambda t: 7 * (1 - t) ** 0.7 + 0.6
        underlay(s, sp, wf, 1.3)
        carapace(s, sp, wf, 5, lv=4, thorn=2.6, side=-sd, F=F)
        vein_along(s, sp, lambda t: wf(t) * 0.5 * sd, F, 0.1, 0.8)
    sp = _spine((cx, 6), (cx, 22), (cx, 42))
    wf = lambda t: 9 * math.sin(math.pi * (0.2 + 0.6 * t)) + 0.8
    underlay(s, sp, wf, 1.15, 2)
    carapace(s, sp, wf, 5, lv=4, bulge=0.4, F=F)
    for i in range(5): s.dot(cx - 12 + i * 6, 32, F[5], F[4])
    return s
