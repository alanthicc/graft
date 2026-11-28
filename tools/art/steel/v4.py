from steellib import *
F = RAMPS['flesh']; C = RAMPS['cyan']
def player4(p=1.0):
    s = Spr(40, 56); cx = 20
    s.p(ell(20, 34, 6, 13), 'flesh', 2, rim=False)                                         # tissue underlayer
    s.sym([(15, 39), (5.5, 50), (6, 52.5), (10, 51), (15.5, 47)], 'steel', 4)              # rear swept fins
    s.sym([(14.2, 41), (8.6, 48.2), (10.4, 49), (14.6, 45)], 'steel', 6)
    s.sym([(14.5, 24), (2.5, 39), (2, 42), (7.5, 42), (14.5, 36)], 'steel', 5)             # main swept wings
    s.sym([(13.6, 27.5), (5.5, 38.5), (8, 39.8), (13.6, 33.5)], 'steel', 7)                # wing inset plate
    s.sym([(14.2, 37), (9, 41.6), (11.5, 41.8), (14.4, 39.5)], 'steel', 3)                 # trailing flap
    s.sym(ell(17, 49, 2.3, 5), 'steel', 4)                                                 # engine pods
    s.sym([(15, 47), (17, 45.8), (19, 47), (17, 46.6)], 'steel', 7)
    s.sym(bez((18.4, 19), (14.2, 24), (14.2, 33), 8) + [(14.6, 44), (17.2, 47.5), (20, 47.5), (20, 19)], 'steel', 6)   # body
    s.sym([(20, 16.5), (15.6, 23), (16.2, 25), (20, 20.6)], 'steel', 8)                    # collar chevron
    s.sym([(20, 0), (20, 21), (18.4, 21), (18.9, 7)], 'steel', 7)                          # needle nose
    s.p([(19.4, 6.5), (20.6, 6.5), (20.9, 17.5), (19.1, 17.5)], 'cyan', 3)                 # cockpit strip
    for y in (39.5, 42.8):                                                                  # vertebrae down the back
        s.sym([(20, y), (17.5, y - 2.2), (17.8, y - 0.6), (20, y + 1.6)], 'steel', 8)
    sec = sector(4.2, 6.0, math.pi * 0.52, math.pi * 1.48, 10, 0.18)
    s.sym([(cx + x, 31 + y * 1.25) for x, y in sec], 'steel', 7)                            # ribcage frame
    s.p(ell(20, 31, 4.2, 5.4), 'flesh', 1, rim=False)                                      # heart chamber
    s.p(ell(20, 31.4, 2.9 * p, 3.5 * p), 'flesh', 4)                                       # the heart
    s.p(ell(19.2, 30.2, 1.15 * p, 1.35 * p), 'flesh', 5, rim=False)
    for y in (26.6, 34.6):
        s.sym(bez((16, y), (17.6, y - 0.7), (18.6, y + 0.4), 4) + [(18.6, y + 1.2), (16, y + 1.0)], 'steel', 8, rim=False)
    s.line([(19.6, 8), (19.6, 15)], C[5], None)                                            # cockpit glint
    s.line([(14, 24.8), (3.2, 38.6)], F[5], F[4], mirror=True)                             # glowing graft edge strips
    s.line([(14.6, 39.4), (6.2, 50)], F[5], F[4], mirror=True)
    s.line(bez((16.2, 31), (15.4, 30.4), (14.4, 29.6), 3), F[4], F[3], mirror=True)
    for x in (16, 17, 18): s.dot(x, 54, C[4], C[3] if p > 1 else C[2], 0, mirror=True)
    s.dot(19.5, 31.5, C[5], F[5] if p > 1.05 else F[4], 0); s.dot(20.5, 31.5, C[5], None, 0)   # hitbox core
    return s
