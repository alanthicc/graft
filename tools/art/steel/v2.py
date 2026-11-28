from steellib import *
F = RAMPS['flesh']; C = RAMPS['cyan']
def mir(pts, cx): return [(2 * cx - x, y) for x, y in pts]
def player(p=1.0):
    s = Spr(42, 48); cx = 21
    s.p(ell(21, 27, 8, 14), 'flesh', 2, rim=False)                                         # tissue underlayer
    s.sym(blade((16, 19), (16.5, 31), (1.5, 11), (6, 13), (5, 29)), 'steel', 5)            # wing feather 1
    s.sym(blade((16, 23), (16.5, 34), (4.5, 22), (9, 21), (8, 33)), 'steel', 6)            # wing feather 2
    s.sym(blade((16.5, 28), (17.5, 39), (8.5, 35), (11.5, 29), (12, 39)), 'steel', 7)      # wing feather 3
    s.sym(ell(16.2, 39, 2.6, 5.5), 'steel', 4)                                             # engine pod
    s.sym([(13.6, 38), (16.2, 36.5), (18.8, 38), (16.2, 37.6)], 'steel', 7)                # pod ring segment
    s.sym(bez((21, 0), (17.6, 9), (18, 20), 8) + bez((18, 20), (17.6, 34), (19.5, 43), 8)[1:] + [(21, 44)], 'steel', 6)  # spine
    for k in range(3):                                                                      # stacked nose segments
        y = 3 + k * 4.2
        s.sym([(21, y), (18.7 - k * 0.15, y + 4.4), (19.3, y + 5.6), (21, y + 2.6)], 'steel', 8 - k)
    sec = sector(4.6, 6.6, math.pi * 0.52, math.pi * 1.48, 10, 0.18)
    s.sym([(cx + x, 25 + y * 1.25) for x, y in sec], 'steel', 7)                            # ribcage frame
    s.p(ell(21, 25, 4.8, 6.2), 'flesh', 1, rim=False)                                      # heart chamber
    s.p(ell(21, 25.4, 3.3 * p, 4.0 * p), 'flesh', 4)                                       # the heart
    s.p(ell(20.1, 24.1, 1.3 * p, 1.5 * p), 'flesh', 5, rim=False)
    for y in (20.6, 29.2):                                                                  # two ribs at the chamber's ends
        s.sym(bez((16.6, y), (18.4, y - 0.8), (19.4, y + 0.5), 4) + [(19.4, y + 1.3), (16.6, y + 1.1)], 'steel', 8, rim=False)
    s.sym([(21, 31), (19.4, 33), (19.4, 37), (21, 38)], 'gun', 3)                          # dorsal vent
    s.line(bez((16.5, 25), (14, 24.5), (10.5, 22), 5), F[4], F[3], mirror=True)            # veins out of the heart
    for x in (15, 16, 17): s.dot(x, 45, C[4], C[3] if p > 1 else C[2], 0, mirror=True)
    s.dot(20.5, 25.5, C[5], F[5] if p > 1.05 else F[4], 0)                                  # hitbox core in the heart
    s.dot(21.5, 25.5, C[5], None, 0)
    return s
def drone():
    s = Spr(36, 36)
    s.p(ell(18, 15, 5, 11), 'flesh', 2, rim=False)
    s.sym(blade((15, 8), (16, 19), (0.5, 0.5), (6, 3), (7, 15)), 'steel', 4)
    s.sym(blade((15, 13), (16, 24), (4.5, 12.5), (9, 11), (10, 22)), 'steel', 6)
    s.sym(blade((15.5, 19), (16.5, 28), (9, 25), (12, 20), (13, 28)), 'steel', 7)
    s.sym(bez((18, 0), (14.5, 7), (15, 17), 8) + bez((15, 17), (15.6, 27), (18, 35), 8)[1:], 'steel', 6)
    for k, y in enumerate((8, 13, 25, 30)):
        s.sym([(18, y), (15.6, y - 3.6), (16, y - 2), (18, y + 1.4)], 'steel', 8 if k < 2 else 7)
    s.p(ell(18, 19.5, 2.2, 2.6), 'flesh', 4)
    s.line(bez((16, 18), (11, 14), (5, 5), 6), F[4], F[3], mirror=True)
    s.dot(18, 19, F[6], F[5], 1)
    s.dot(15.5, 1, F[5], F[4], 0, mirror=True)
    return s
def sower():
    s = Spr(48, 48); c = 24
    s.p(ell(c, c, 7, 17), 'flesh', 1, rim=False)
    s.p(ell(c, c, 5.5, 7), 'flesh', 3)
    for (a0, a1, lv) in ((0.55, 0.88, 5), (0.84, 1.16, 6), (1.12, 1.45, 5)):
        sec = sector(12, 22, math.pi * a0, math.pi * a1, 10, 0.12)
        s.sym([(c + x, c + y) for x, y in sec], 'steel', lv)
        ins = sector(14.5, 19, math.pi * (a0 + 0.04), math.pi * (a1 - 0.04), 8, 0.2)
        s.sym([(c + x, c + y) for x, y in ins], 'steel', lv + 2)
    for k in range(3):
        y = 1 + k * 3.2
        s.sym([(c, y), (c - 4 + k * 0.6, y + 2), (c - 3 + k * 0.6, y + 3.6), (c, y + 2.2)], 'steel', 8 - k)
        y2 = 46 - k * 3.2
        s.sym([(c, y2), (c - 4 + k * 0.6, y2 - 2), (c - 3 + k * 0.6, y2 - 3.6), (c, y2 - 2.2)], 'steel', 6 - k)
    s.line([(c, 9), (c, 16)], F[5], F[4]); s.line([(c, 32), (c, 39)], F[5], F[4])
    s.line(bez((c - 6, c), (c - 10, c - 8), (c - 16, c - 12), 6), F[4], F[3], mirror=True)
    s.dot(c, c, hx('#ffe48a'), hx('#ffb347'), 2)
    return s
# --- a boss built from parts that rearrange between phases ---
INNER = [(-math.pi / 2 + math.pi / 8 + i * math.pi / 4) for i in range(8)]
def seg_poly(r0, r1, span, a):
    return sector(r0, r1, a - span / 2, a + span / 2, 10, 0.2)
def place(poly, ang, dx, dy):
    c0 = cen(poly); return xf([(x - c0[0], y - c0[1]) for x, y in poly], ang, dx, dy)
def armour(s, poly, lv):
    s.p(poly, 'steel', lv)
    c0 = cen(poly); s.p([(c0[0] + (x - c0[0]) * 0.62, c0[1] + (y - c0[1]) * 0.62) for x, y in poly], 'steel', lv + 2)
def heart(s, x, y, r, open_):
    s.p(ell(x, y, r * 1.25, r * 1.4), 'flesh', 1, rim=False)
    s.p(ell(x, y + 0.5, r, r * 1.15), 'flesh', 4); s.p(ell(x - r * 0.3, y - r * 0.35, r * 0.4, r * 0.45), 'flesh', 5, rim=False)
    s.dot(x, y, F[6], F[5], 2 if open_ else 1)
def turret(s, x, y, ang):
    s.p(ell(x, y, 9, 9), 'gun', 2)
    for k in range(4): s.p(place(sector(6, 9, k * math.pi / 2 + 0.2, (k + 1) * math.pi / 2 - 0.2, 5, 0.1), 0, 0, 0) and [(x + px, y + py) for px, py in sector(6, 9, k * math.pi / 2 + 0.2, (k + 1) * math.pi / 2 - 0.2, 5, 0.1)], 'steel', 6)
    s.p(ell(x, y, 4, 4), 'steel', 8)
    for side in (-1, 1):
        base = [(-1.3, 0), (1.3, 0), (0.6, 16), (-0.6, 16)]
        s.p(xf([(px + side * 2.4, py) for px, py in base], ang, x, y), 'gun', 4, rim=False)
def boss(phase):
    s = Spr(170, 170); cx, cy = 85, 70
    if phase == 1:
        heart(s, cx, cy, 6, False)
        for i, a in enumerate(INNER):
            armour(s, [(cx + x, cy + y) for x, y in seg_poly(10, 30, math.pi / 4 - 0.1, a)], 4 + (i % 2))
        for i, a in enumerate(INNER):
            a2 = a + math.pi / 8
            if math.sin(a2) < -0.8: continue
            armour(s, [(cx + x, cy + y) for x, y in seg_poly(32, 44, math.pi / 5, a2)], 5)
        turret(s, cx - 56, cy + 4, 0.1); turret(s, cx + 56, cy + 4, -0.1)
        for a in INNER: s.line([(cx + 10 * math.cos(a + math.pi / 8), cy + 10 * math.sin(a + math.pi / 8)), (cx + 30 * math.cos(a + math.pi / 8), cy + 30 * math.sin(a + math.pi / 8))], F[4], F[3])
    elif phase == 2:
        heart(s, cx, cy, 10, True)
        for i, a in enumerate(INNER):
            fan = a + (0.35 if math.cos(a) > 0 else -0.35) * math.sin(a)
            poly = seg_poly(10, 30, math.pi / 4 - 0.1, a); c0 = cen(poly)
            dx, dy = cx + c0[0] + 26 * math.cos(fan), cy + c0[1] * 0.7 + 18 * math.sin(fan)
            pp = place(poly, fan - a, dx, dy); armour(s, pp, 4 + (i % 2))
            s.line(bez((cx, cy), (cx + (dx - cx) * 0.4, cy + (dy - cy) * 0.9), (dx, dy), 8), F[5], F[4])
        for side in (-1, 1):
            for k in range(3):
                a = math.pi / 2 + side * (0.55 + k * 0.3)
                pp = [(cx + side * 40 + x, cy + 34 + k * 10 + y) for x, y in place(seg_poly(30, 42, math.pi / 5, -math.pi / 2), side * (0.9 + k * 0.25), 0, 0)]
                armour(s, pp, 5)
        turret(s, cx - 74, cy + 18, 0.5); turret(s, cx + 74, cy + 18, -0.5)
    else:
        heart(s, cx, 26, 9, True)
        turret(s, cx - 22, 30, 0.45); turret(s, cx + 22, 30, -0.45)
        pts = [(cx, 26)]
        for i in range(8):
            y = 46 + i * 15; x = cx + (3 if i % 2 else -3)
            if i in (1, 4):
                for side in (-1, 1):
                    fin = place(seg_poly(30, 42, math.pi / 5, -math.pi / 2), side * 1.0, x + side * 21, y - 4)
                    armour(s, fin, 5)
            poly = seg_poly(10, 30 - i, math.pi / 4 - 0.1, math.pi / 2)
            armour(s, place(poly, (0.12 if i % 2 else -0.12), x, y), 4 + (i % 2)); pts.append((x, y))
        s.line(pts, F[5], F[4])
    return s
