# the forward-swept Lancer with one big thruster bell in place of the two centre spikes at the tail
import math, numpy as np
import armour5 as A
from lancers import FORWARD, KEEL
from possessed import hx, shrink, grow, OL
BELL = (2, [(0.0, 18), (4.3, 18.5), (5.2, 22), (7.4, 29.5), (6.8, 32), (0.0, 32)], (1.5, 21))
MOUTH_Y, MOUTH_RX, MOUTH_RY = 31.0, 6.4, 1.5
LANCER_T = [BELL if x is KEEL else x for x in FORWARD]
KI = [i for i, x in enumerate(LANCER_T) if x is BELL][0] * 2  # right half; left half is KI + 1
FIRE = [hx(c) for c in ('#061a4a', '#0c5ac8', '#3aa8ff', '#a8e4ff', '#f0fbff')]
def nozzle(cv, grown, state, ripe):
    """when both halves of the bell have grown: bands round the bell and a glowing mouth at its foot"""
    have = [i for i in (KI, KI + 1) if i in grown and state.get(i) != 'gone']
    if not have: return
    xs = 0 if len(have) == 2 else (1 if KI in have else -1)
    for yy, c in ((22.5, A.RAMPS['gun'][0]), (27.0, A.RAMPS['gun'][0])):
        band = cv.cover(lambda X, Y: (np.abs(Y - yy) < 0.5) & (np.abs(X) < 3.8 + (yy - 20) * 0.35)) & cv.solid & (np.sign(cv.x) * xs >= 0 if xs else True)
        cv.put(band, c)
    mouth = cv.cover(lambda X, Y: ((X / MOUTH_RX) ** 2 + ((Y - MOUTH_Y) / MOUTH_RY) ** 2) <= 1) & (np.sign(cv.x) * xs >= 0 if xs else True)
    cv.put(mouth, OL); cv.put(shrink(mouth), FIRE[1]); cv.put(shrink(mouth) & (np.abs(cv.x) < 3.8), FIRE[3])
def use():
    A.use(LANCER_T); A.POST = nozzle
