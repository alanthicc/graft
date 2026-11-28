# v23 Stage 2 sprites: the hive's own ships, in the same steel-and-veins carapace style as boss22.py.
# Every part points toward +y (down the screen, at the player) unless noted, so the game rotates by heading - pi/2.
import math
from steellib import ell, bez, blade
from boss22 import _spine, _at, carapace, underlay, vein_along

def lam_head(K, F, G):
    # 24 x 28: the lamprey's head. Scaled crown, two hooked mandibles in front, a pair of lit eyes
    s = K(24, 28, 2); cx = 12
    s.p(ell(cx, 13, 8.8, 10.5, 30), 'flesh', 1, rim=False)
    for sd in (-1, 1):
        jaw = blade((cx + sd * 2.6, 17), (cx + sd * 7.8, 13.5), (cx + sd * 1.0, 27.4), (cx + sd * 9.2, 22.5), (cx + sd * 4.2, 22.8), 8)
        s.p([(x, y + 0.6) for x, y in jaw], 'flesh', 2, rim=False); s.p(jaw, 'steel', 5)
        s.line(bez((cx + sd * 5.6, 16), (cx + sd * 6.6, 21), (cx + sd * 2.6, 25.6), 5), (58, 65, 77))
    sp = _spine((cx, 1.2), (cx + 0.6, 10), (cx, 19.5))
    wf = lambda t: 7.8 * math.sin(math.pi * (0.22 + 0.62 * t)) + 0.6
    underlay(s, sp, wf, 1.2, 2)
    carapace(s, sp, wf, 4, lv=4, bulge=0.5, thorn=1.6, F=F)
    s.p(ell(cx, 20.6, 3.4, 2.4, 16), 'flesh', 3)
    for sd in (-1, 1): s.dot(cx + sd * 3.8, 16.4, F[6], F[5], 0.8)
    s.line([(cx, 3), (cx, 14)], F[5], F[4])
    return s
def lam_seg(K, F, lv):
    # 20 x 16: one body ring. A ribbed shell over flesh, side spines raked back toward -y
    s = K(20, 16, 2); cx = 10
    s.p(ell(cx, 8, 9, 6.6, 28), 'flesh', 2, rim=False)
    for sd in (-1, 1):
        sp = blade((cx + sd * 5.4, 8.4), (cx + sd * 6.8, 11.6), (cx + sd * 9.7, 1.0), (cx + sd * 8.8, 8.8), (cx + sd * 9.4, 5), 6)
        s.p(sp, 'steel', lv)
    body = bez((cx - 7.2, 9.6), (cx - 7.6, 1.6), (cx, 1.4), 8) + bez((cx, 1.4), (cx + 7.6, 1.6), (cx + 7.2, 9.6), 8)[1:] + bez((cx + 7.2, 9.6), (cx, 15.4), (cx - 7.2, 9.6), 10)[1:-1]
    s.p(body, 'steel', lv)
    for i in range(3):
        yy = 3.6 + i * 3.4; ww = 6.2 - abs(i - 1) * 0.8
        s.p(bez((cx - ww, yy + 1.6), (cx, yy - 0.8), (cx + ww, yy + 1.6), 6) + bez((cx + ww * 0.82, yy + 2.8), (cx, yy + 1.0), (cx - ww * 0.82, yy + 2.8), 6), 'steel', lv + 2 + (i % 2))
    s.line([(cx, 2.4), (cx, 13.6)], F[5], F[4])
    for sd in (-1, 1): s.dot(cx + sd * 4.6, 11.4, F[5], F[4])
    return s
def tur_base(K, F, G):
    # 32 x 32: a mount grown into the hull. A ring of hooked plates around a pulsing flesh well
    s = K(32, 32, 2); c = 16
    s.p(ell(c, c, 15.4, 15.4, 40), 'gun', 2)
    P = lambda r, a: (c + r * math.cos(a), c + r * math.sin(a))
    for k in range(9):
        a0 = k * 2 * math.pi / 9; aw = 2 * math.pi / 9 * 1.1
        s.p(blade(P(8.4, a0), P(8.6, a0 + aw), P(15, a0 + aw * 0.75 + 0.35), P(13.6, a0 + 0.1), P(13.2, a0 + aw), 6), 'steel', 4 + (k % 2))
        s.dot(*P(14.2, a0 + 0.2), (58, 65, 77))
    s.p(ell(c, c, 8.6, 8.6, 30), 'flesh', 2, rim=False)
    for k in range(7):
        a = k * 2 * math.pi / 7 + 0.2
        s.line(bez(P(3.6, a), P(6, a + 0.4), P(8.4, a + 0.2), 4), F[3])
    s.p(ell(c, c, 4.6, 4.6, 22), 'steel', 6)
    return s
def tur_gun(K, F, G):
    # 14 x 28, pivot (7, 7), muzzle toward +y: a knuckled housing and two long fangs that form the barrel
    s = K(14, 28, 2); x, y = 7, 7
    for sd in (-1, 1):
        fang = blade((x + sd * 0.8, y + 2), (x + sd * 4.6, y + 2.4), (x + sd * 1.4, 27.2), (x + sd * 0.2, 17), (x + sd * 5.2, 17), 8)
        s.p(fang, 'steel', 6)
        s.line(bez((x + sd * 2.6, y + 4), (x + sd * 3.4, y + 11), (x + sd * 1.6, 25.6), 6), (70, 78, 90))
    s.p(ell(x, y, 6, 6.2, 26), 'steel', 5)
    s.p(bez((x - 5, y - 1), (x, y - 5.4), (x + 5, y - 1), 6) + bez((x + 4, y + 0.8), (x, y - 3), (x - 4, y + 0.8), 6), 'steel', 7)
    s.p(ell(x, y + 1.4, 2.6, 2.4, 16), 'flesh', 4)
    s.dot(x, 26.6, F[5], F[4], 0.6); s.dot(x, y + 1, F[6], F[5])
    return s
def mite(K, F):
    # 16 x 16: a little dart. Two swept wings, a slim scaled body, one eye at the nose
    s = K(16, 16, 2); cx = 8
    for sd in (-1, 1):
        w = blade((cx + sd * 1.4, 6.4), (cx + sd * 2.2, 11), (cx + sd * 7.8, 1.6), (cx + sd * 5.6, 5.4), (cx + sd * 6.6, 9.6), 6)
        s.p([(x, y + 0.6) for x, y in w], 'flesh', 2, rim=False); s.p(w, 'steel', 5)
    sp = _spine((cx, 0.8), (cx, 8), (cx, 15.2))
    wf = lambda t: 2.9 * math.sin(math.pi * (0.2 + 0.7 * t)) + 0.4
    underlay(s, sp, wf, 1.3, 2)
    carapace(s, sp, wf, 3, lv=5, bulge=0.4, F=F)
    s.dot(cx, 12.8, F[6], F[5], 0.6)
    return s
def leech(K, F):
    # 16 x 24: a leech that grafts onto other ships. Ringed body tapering to a tail, a sucker of hooks at the front
    s = K(16, 24, 2); cx = 8
    sp = _spine((cx + 0.6, 1.0), (cx - 1.6, 11), (cx, 19.2))
    wf = lambda t: 3.6 * math.sin(math.pi * (0.12 + 0.72 * t)) + 0.5
    underlay(s, sp, wf, 1.35, 2)
    carapace(s, sp, wf, 5, lv=4, bulge=0.45, thorn=1.2, F=F)
    P = lambda r, a: (cx + r * math.cos(a), 20.2 + r * math.sin(a))
    for k in range(7):
        a = -0.25 + k * (math.pi + 0.5) / 6
        s.p(blade(P(1.6, a - 0.35), P(1.6, a + 0.35), P(4.4, a + 0.15), P(3.4, a - 0.3), P(3.6, a + 0.4), 4), 'steel', 6)
    s.p(ell(cx, 20.2, 2.4, 2.2, 16), 'flesh', 4)
    s.dot(cx, 20.4, F[6], F[5], 0.6)
    vein_along(s, sp, lambda t: wf(t) * 0.1, F, 0.1, 0.8)
    return s
def sp_core(K, F, G):
    # 40 x 40: the Spindle's drum. Pinwheel ribs around a three-lidded iris with a hot core
    s = K(40, 40, 2); c = 20
    P = lambda r, a: (c + r * math.cos(a), c + r * math.sin(a))
    s.p(ell(c, c, 19.4, 19.4, 44), 'flesh', 1, rim=False)
    for k in range(14):
        a0 = k * 2 * math.pi / 14; aw = 2 * math.pi / 14 * 1.2
        s.p(blade(P(10.5, a0), P(11, a0 + aw), P(19.4, a0 + aw * 0.3 - 0.25), P(16.5, a0 - 0.12), P(17.2, a0 + aw * 0.8), 6), 'steel', 4 + (k % 2))
        s.dot(*P(12.4, a0 + aw * 0.5), F[4])
    s.p(ell(c, c, 10.6, 10.6, 34), 'gun', 2)
    for k in range(3):
        a0 = -math.pi / 2 + k * 2 * math.pi / 3
        lid = blade(P(9.6, a0 - 0.9), P(9.6, a0 + 1.2), P(3.2, a0 + 0.55), P(7.4, a0 - 0.2), P(6.8, a0 + 1.4), 8)
        s.p(lid, 'steel', 6 + (k % 2))
        s.line(bez(P(8.4, a0 - 0.5), P(6.6, a0 + 0.3), P(4.4, a0 + 0.55), 5), (70, 78, 90))
    s.p(ell(c, c, 3.4, 3.4, 20), 'flesh', 4)
    s.dot(c, c, F[6], F[5], 1.2)
    return s
def sp_arm(K, F, G):
    # 18 x 46, pivot (9, 3), reaching toward +y: a curved, thorned limb with a gun pod at its tip
    s = K(18, 46, 2)
    sp = _spine((9, 3), (2.4, 22), (9, 38))
    wf = lambda t: 4.4 * (1 - 0.45 * t) + 0.4
    underlay(s, sp, wf, 1.3)
    carapace(s, sp, wf, 5, lv=4, thorn=2.2, side=-1, F=F)
    s.p(ell(9, 3.4, 3.4, 3.2, 18), 'gun', 3); s.p(ell(9, 3.4, 1.6, 1.6, 12), 'flesh', 3, rim=False)
    s.p(ell(9.4, 40.4, 5, 4.6, 24), 'steel', 5)
    for sd in (-1, 1): s.p(blade((9.4 + sd * 1.2, 42), (9.4 + sd * 4, 41), (9.4 + sd * 1.8, 45.6), (9.4 + sd * 0.6, 44), (9.4 + sd * 4.4, 44), 5), 'steel', 7)
    s.p(ell(9.4, 40.4, 2.2, 2, 14), 'flesh', 4)
    vein_along(s, sp, lambda t: wf(t) * 0.75, F, 0.08, 0.86)
    s.dot(9.4, 44.8, F[5], F[4], 0.5)
    return s
def m_body(K, F, G):
    # 88 x 70, pivot (44, 32): the Matriarch's carapace. Two swept crests of scales, a central dome of plates
    # running down to the maw socket, ribbed flanks and rows of lit pores
    s = K(88, 70, 2); cx = 44
    s.p(ell(cx, 34, 30, 26, 48), 'flesh', 1, rim=False)
    for sd in (-1, 1):
        crest = _spine((cx + sd * 8, 26), (cx + sd * 30, 2), (cx + sd * 42, 30))
        wf = lambda t: 8.6 * (1 - t) ** 0.7 + 0.6
        underlay(s, crest, wf, 1.3)
        carapace(s, crest, wf, 6, lv=4, thorn=3.2, side=-sd, F=F)
        vein_along(s, crest, lambda t: wf(t) * 0.55 * sd, F, 0.1, 0.85)
        flank = _spine((cx + sd * 12, 40), (cx + sd * 30, 46), (cx + sd * 32, 64))
        wf2 = lambda t: 5.4 * (1 - t) ** 0.6 + 0.5
        underlay(s, flank, wf2, 1.3, 2)
        carapace(s, flank, wf2, 5, lv=4, thorn=2.2, side=sd, F=F)
    dome = _spine((cx, 3), (cx + 1, 24), (cx, 46))
    wfd = lambda t: 13.5 * math.sin(math.pi * (0.18 + 0.62 * t)) + 1
    underlay(s, dome, wfd, 1.15, 2)
    carapace(s, dome, wfd, 6, lv=4, bulge=0.4, F=F)
    for sd in (-1, 1):                                                                       # mandibles round the maw
        jaw = blade((cx + sd * 7.4, 44), (cx + sd * 12.6, 47), (cx + sd * 3.4, 66), (cx + sd * 14.6, 58), (cx + sd * 7.6, 61), 8)
        s.p([(x, y + 0.8) for x, y in jaw], 'flesh', 2, rim=False); s.p(jaw, 'steel', 5)
        s.line(bez((cx + sd * 10, 48), (cx + sd * 10.6, 56), (cx + sd * 5, 63), 6), (58, 65, 77))
    s.p(ell(cx, 51, 9.6, 7.8, 32), 'gun', 1)
    for i in range(6): s.dot(cx - 13 + i * 5.2, 30 + abs(i - 2.5) * 1.2, F[5], F[4])
    s.line([(cx, 6), (cx, 40)], F[5], F[4])
    for sd in (-1, 1): s.dot(cx + sd * 5.4, 41, F[6], F[5], 1)
    return s
def m_claw(K, F, G):
    # 34 x 58, pivot (18, 4) at the shoulder: a jointed arm of scales ending in a hooked pincer (left arm;
    # the game mirrors it for the right)
    s = K(34, 58, 2)
    arm = _spine((18, 4), (4, 22), (15, 40))
    wf = lambda t: 6.6 * (1 - 0.35 * t) + 0.6
    underlay(s, arm, wf, 1.3)
    carapace(s, arm, wf, 6, lv=4, thorn=2.6, side=-1, F=F)
    s.p(ell(18, 4.4, 4.6, 4.2, 20), 'gun', 3); s.p(ell(18, 4.4, 2.2, 2, 12), 'flesh', 3, rim=False)
    s.p(ell(15.4, 41, 5.4, 4.8, 24), 'flesh', 2, rim=False)                                 # wrist joint
    outer = blade((11, 40), (17.6, 43), (5.2, 57.2), (6, 46), (11.6, 53), 10)
    inner = blade((15, 43.6), (20.6, 40.4), (29.6, 54.4), (21.6, 48), (25.8, 47), 10)
    for b in (outer, inner): s.p([(x, y + 0.8) for x, y in b], 'flesh', 2, rim=False)
    s.p(outer, 'steel', 5); s.p(inner, 'steel', 6)
    s.line(bez((12.6, 44), (9.6, 50), (6.6, 55.6), 6), (58, 65, 77)); s.line(bez((19, 44), (23.6, 47), (28, 53), 6), (58, 65, 77))
    vein_along(s, arm, lambda t: wf(t) * 0.7, F, 0.06, 0.9)
    s.dot(15.6, 42, F[6], F[5], 1)
    return s
def m_maw(K, F, kind):
    # 28 x 26: the maw. Closed, it is a whorl of talons; open, a ring of teeth around a hot throat
    s = K(28, 26, 2); x, y = 14, 13
    P = lambda r, a: (x + r * math.cos(a), y + r * 0.9 * math.sin(a))
    s.p(ell(x, y, 12.6, 11.4, 34), 'flesh', 1, rim=False)
    if kind == 'closed':
        for k in range(6):
            a0 = k * 2 * math.pi / 6
            s.p(blade(P(0.8, a0), P(1.2, a0 + 1.1), P(12, a0 + 0.8), P(8.6, a0 - 0.1), P(11, a0 + 1.3), 8), 'steel', 5 + (k % 2))
            s.p(blade(P(2.6, a0 + 0.25), P(2.8, a0 + 0.95), P(10, a0 + 0.75), P(7.2, a0 + 0.2), P(9, a0 + 1.05), 6), 'steel', 7 + (k % 2))
        s.dot(x, y, F[5], F[4], 1)
    else:
        s.p(ell(x, y, 10, 9, 30), 'flesh', 3)
        s.p(ell(x, y, 6.4, 5.8, 26), 'flesh', 4)
        for k in range(10):
            a = k * 2 * math.pi / 10
            s.p(blade(P(8.4, a - 0.22), P(8.4, a + 0.22), P(5, a + 0.08), P(7, a - 0.18), P(6.8, a + 0.24), 4), 'steel', 7)
        for k in range(5):
            a = k * 2 * math.pi / 5 + 0.3
            s.line(bez(P(1.6, a), P(3.4, a + 0.3), P(5.4, a + 0.1), 4), F[6])
        s.dot(x, y, F[6], F[5], 2.2)
    return s
