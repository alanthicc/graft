import math
from configs import LANCER
L1 = LANCER[:3]; LANCE_A = LANCER[3]; CANARD = LANCER[4]; BOOM = LANCER[7]; FIN = LANCER[8]
LANCE_B = LANCER[9]; SPUR = LANCER[10]; FWD = LANCER[11]; BOOM_X = LANCER[14]; TAILB = LANCER[15]; KEEL = LANCER[16]
WING1 = LANCER[5]; WING2 = LANCER[6]
def bez(p0, pc, p1, t): return ((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * pc[0] + t * t * p1[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * pc[1] + t * t * p1[1])
def blade(p0, pc, p1, t0, t1, w0, w1, n=10):
    """a curved band along a bezier from t0 to t1, its width easing from w0 to w1 (a scythe segment)"""
    top, bot = [], []
    for i in range(n + 1):
        t = t0 + (t1 - t0) * i / n; x, y = bez(p0, pc, p1, t); x2, y2 = bez(p0, pc, p1, min(1, t + 0.01)); x1, y1 = bez(p0, pc, p1, max(0, t - 0.01))
        dx, dy = x2 - x1, y2 - y1; d = math.hypot(dx, dy) or 1; nx, ny = -dy / d, dx / d; w = w0 + (w1 - w0) * i / n
        top.append((x + nx * w * 0.5, y + ny * w * 0.5)); bot.append((x - nx * w * 0.5, y - ny * w * 0.5))
    return top + bot[::-1]
def mid(poly): return (sum(x for x, _ in poly) / len(poly), sum(y for _, y in poly) / len(poly))
LONGWING = L1 + [LANCE_A, CANARD,
  (1, [(8, -1), (26, 10), (25, 13), (10, 6)], (10, 2)),
  (1, [(10, 7), (23, 12), (19, 14), (9, 11)], (10, 9)), BOOM, FIN,
  LANCE_B, SPUR, FWD,
  (2, [(22, 9), (42, 20.5), (40.5, 22.5), (21, 13)], (23, 11)),
  (2, [(18, 12), (38, 22.5), (35, 24.5), (17, 15)], (19, 14)),
  (2, [(39, 19), (47, 23.5), (43.5, 25.5), (38.5, 22.5)], (40, 21)),
  BOOM_X, TAILB, KEEL]
DOUBLE = L1 + [LANCE_A,
  (1, [(4, -12.5), (18, -6.5), (17, -3), (5, -6)], (5, -9)),
  WING1, WING2, BOOM, FIN,
  LANCE_B, SPUR,
  (2, [(16, -7.5), (33, -1.5), (32, 2), (15, -3)], (17, -5)),
  (2, [(31, -2.5), (38, 0), (33, 3)], (31.5, 0)),
  (2, [(20, 8), (35, 16.5), (33, 18.5), (19, 12)], (20, 10)),
  (2, [(14, 12), (29, 17.5), (27, 20.5), (13, 15)], (15, 14)),
  BOOM_X, TAILB, KEEL]
FORWARD = L1 + [LANCE_A, CANARD,
  (1, [(8, 4), (20, -4), (22, -1), (10, 8.5)], (9, 5)),
  (1, [(9, 9), (20, 3), (20, 7.5), (10, 12)], (10, 10)), BOOM, FIN,
  LANCE_B, SPUR,
  (2, [(19.5, -3.5), (33, -14.5), (34, -10.5), (21.5, 0.5)], (20.5, -1.5)),
  (2, [(32, -13.5), (37.5, -20), (36, -11)], (33, -13)),
  (2, [(19, 3.5), (31, -5), (32, -1), (20, 7.5)], (19.5, 5.5)),
  (2, [(6, -9), (12.5, -10), (10.5, -5), (7, -4)], (7, -6.5)),
  BOOM_X, TAILB, KEEL]
XWING = L1 + [LANCE_A, CANARD,
  (1, [(7, -3.5), (18, -12.5), (19.5, -9), (9, 1)], (8, -1)),
  (1, [(9, 4), (21.5, 13), (19.5, 15.5), (9, 9)], (10, 6)), BOOM, FIN,
  LANCE_B, SPUR,
  (2, [(17, -11.5), (30, -22.5), (31.5, -18.5), (18.5, -8)], (18, -10)),
  (2, [(29.5, -21.5), (34, -28), (32.5, -19)], (30.5, -20.5)),
  (2, [(20, 12), (33, 23), (31, 25.5), (18, 15)], (20, 13.5)),
  (2, [(32, 22), (39, 27), (33.5, 27.5)], (32, 24)),
  BOOM_X, TAILB, KEEL]
SC = ((9, 2), (32, 0), (37, 28))
S1 = blade(*SC, 0.0, 0.36, 4.5, 4.0); S2 = blade(*SC, 0.34, 0.7, 4.0, 3.0); S3 = blade(*SC, 0.68, 1.0, 3.0, 0.6)
SI = blade((10, 9), (24, 10), (25, 30), 0.0, 1.0, 3.6, 0.6)
SCYTHE = L1 + [LANCE_A, CANARD,
  (1, S1, bez(*SC, 0.05)),
  (1, [(10, 7), (20, 11), (16, 13), (9, 11)], (10, 9)), BOOM, FIN,
  LANCE_B, SPUR,
  (2, S2, bez(*SC, 0.37)), (2, S3, bez(*SC, 0.7)), (2, SI, (10.5, 9.5)),
  FWD, BOOM_X, TAILB, KEEL]
VARIANTS = [('Lancer, as before', LANCER), ('Long wings: thin blades twice as wide as the old shell', LONGWING), ('Double wings: a forward pair and a main pair', DOUBLE),
            ('Forward-swept: the wings reach ahead of you', FORWARD), ('X-wing: four blades, two forward and two back', XWING), ('Scythe: long curved wings that hook back', SCYTHE)]
