# focus fold: one smooth warp so attached plates stay attached. Everything beyond the hull is drawn in toward
# the spine and swept back, more the further out it is: the forward-swept wings swing back like a swing-wing jet.
import math, thruster as T, armour5 as A
BASE = T.LANCER_T
HULL = 3.0
def warp(x, y, f):
    d = max(0.0, x - HULL)
    sweep = 0.15 * f * d ** 1.5 * max(0.2, min(1, (16 - y) / 18))
    return HULL + d * (1 - 0.45 * f), y + sweep
def fold_r(f):
    out = []
    for l, p, r in BASE:
        if p is T.BELL[1]: out.append((l, p, r)); continue
        q = [warp(x, y, f) for x, y in p]
        if r[1] < -8 and r[0] < 2.5: q = [(x, y + 3 * f) for x, y in q]   # nose lances pull back a touch
        out.append((l, q, warp(*r, f)))
    return out
def use(f):
    A.use(fold_r(f)); A.POST = T.nozzle
