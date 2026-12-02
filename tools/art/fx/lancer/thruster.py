# the forward-swept Lancer with one big thruster bell in place of the two centre spikes at the tail
import math, numpy as np
import armour5 as A
from lancers import FORWARD, KEEL
from possessed import hx, shrink, grow, OL
# Dec 2 (Pat): "remove or shrink down the bell end" -- the bell at BK of its old size, scaled about its top
BK = 0.65
_sb = lambda x, y: (round(x * BK, 3), round(18 + (y - 18) * BK, 3))
BELL = (2, [_sb(*q) for q in [(0.0, 18), (4.3, 18.5), (5.2, 22), (7.4, 29.5), (6.8, 32), (0.0, 32)]], _sb(1.5, 21))
MOUTH_Y, MOUTH_RX, MOUTH_RY = 18 + 13 * BK, 6.4 * BK, 1.5 * BK
# Dec 2 (Pat): the long forward wings "are kinda curved somehow, can we straighten them out". The tip piece angled
# up more steeply than its blade, and the inner blade ran a few degrees flatter than the outer one: the tip is turned
# about the blade's end onto the blade's own line, and the inner blade is turned about its root to lie parallel.
def _rot(pts, c, a):
    co, si = math.cos(a), math.sin(a)
    return [(round(c[0] + (x - c[0]) * co - (y - c[1]) * si, 3), round(c[1] + (x - c[0]) * si + (y - c[1]) * co, 3)) for x, y in pts]
_OUT = [(19.5, -3.5), (33, -14.5), (34, -10.5), (21.5, 0.5)]
_AX = math.atan2(-12.5 + 1.5, 33.5 - 20.5)          # the outer blade's axis, root middle to end middle
def _straight(e):
    l, p, r = e
    if p == [(32, -13.5), (37.5, -20), (36, -11)]:   # the tip
        c = (33.5, -12.5); a = _AX - math.atan2(-20 + 12.5, 37.5 - 33.5)
        return (l, _rot(p, c, a), _rot([r], c, a)[0])
    if p == [(19, 3.5), (31, -5), (32, -1), (20, 7.5)]:   # the inner blade
        c = (19.5, 5.5); a = _AX - math.atan2(-3 - 5.5, 31.5 - 19.5)
        return (l, _rot(p, c, a), _rot([r], c, a)[0])
    return e
LANCER_T = [BELL if x is KEEL else _straight(x) for x in FORWARD]
# the layout Pat's Gemini plate pictures were painted on (the big bell, the bent wings): gemini_plates.py samples
# the pictures on this one and carries the paint onto LANCER_T
BELL0 = (2, [(0.0, 18), (4.3, 18.5), (5.2, 22), (7.4, 29.5), (6.8, 32), (0.0, 32)], (1.5, 21))
LANCER_0 = [BELL0 if x is KEEL else x for x in FORWARD]
KI = [i for i, x in enumerate(LANCER_T) if x is BELL][0] * 2  # right half; left half is KI + 1
FIRE = [hx(c) for c in ('#061a4a', '#0c5ac8', '#3aa8ff', '#a8e4ff', '#f0fbff')]
def nozzle(cv, grown, state, ripe):
    """when both halves of the bell have grown: bands round the bell and a glowing mouth at its foot"""
    have = [i for i in (KI, KI + 1) if i in grown and state.get(i) != 'gone']
    if not have: return
    xs = 0 if len(have) == 2 else (1 if KI in have else -1)
    for yy, c in ((18 + 4.5 * BK, A.RAMPS['gun'][0]), (18 + 9 * BK, A.RAMPS['gun'][0])):
        band = cv.cover(lambda X, Y: (np.abs(Y - yy) < 0.5) & (np.abs(X) < (3.8 + (18 + (yy - 18) / BK - 20) * 0.35) * BK)) & cv.solid & (np.sign(cv.x) * xs >= 0 if xs else True)
        cv.put(band, c)
    mouth = cv.cover(lambda X, Y: ((X / MOUTH_RX) ** 2 + ((Y - MOUTH_Y) / MOUTH_RY) ** 2) <= 1) & (np.sign(cv.x) * xs >= 0 if xs else True)
    cv.put(mouth, OL); cv.put(shrink(mouth), FIRE[1]); cv.put(shrink(mouth) & (np.abs(cv.x) < 3.8 * BK), FIRE[3])
def use():
    A.use(LANCER_T); A.POST = nozzle
