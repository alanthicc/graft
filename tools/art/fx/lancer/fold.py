# focus fold: one smooth warp so attached plates stay attached. Everything beyond the hull is drawn in toward
# the spine and swept back, more the further out it is: the forward-swept wings swing back like a swing-wing jet.
import math, thruster as T, armour5 as A
TRIM_W = 0.14  # shortens the wings by up to this fraction (Pat: tips shouldn't reach the nose)
SWING = 0.34  # radians: swings the open wings in toward the nose (Pat: spread a bit too far)
def swing(x, y, a):
    w = min(1, max(0, (x - 5) / 10)) * min(1, max(0, (12 - y) / 6))
    if not w or not a: return x, y
    th = -a * w; k = 1 - TRIM_W * w; dx, dy = (x - 8) * k, (y - 2) * k; c, s = math.cos(th), math.sin(th)
    return 8 + dx * c - dy * s, 2 + dx * s + dy * c
def base(src=None):
    src = src or T.LANCER_T
    return [(l, [swing(x, y, SWING) for x, y in p], swing(*r, SWING)) if l != 2 or p not in (T.BELL[1], T.BELL0[1]) else (l, p, r) for l, p, r in src]
def use_painted():
    """the open layout the Gemini plate pictures were made on"""
    A.use(fold_r(0, T.LANCER_0)); A.POST = T.nozzle
HULL = 3.0
def warp(x, y, f):
    d = max(0.0, x - HULL)
    sweep = 0.15 * f * d ** 1.5 * max(0.2, min(1, (16 - y) / 18))
    return HULL + d * (1 - 0.45 * f), y + sweep
# Dec 2 (Pat): "when you focus ... the wings folded back instead of in. like a switchblade knife coming out". The
# wing (the two layer 1 wing plates and the blades and tip on them) swings back as one rigid piece about a hinge at
# its root, so every plate on it stays attached; the rest of the shell draws in as before.
WINGS = (5, 6, 11, 12, 13)        # entries of LANCER_T (each a mirrored pair of plates)
HINGE = (9.0, 6.0)
FOLD_A = 2.2                      # radians the wing swings back at full focus
def ease(f): return f * f * (3 - 2 * f)
def blade(x, y, f):
    a = FOLD_A * ease(f); c, s = math.cos(a), math.sin(a); hx, hy = HINGE
    return hx + (x - hx) * c - (y - hy) * s, hy + (x - hx) * s + (y - hy) * c
def fold_r(f, src=None):
    out = []
    for e, (l, p, r) in enumerate(base(src)):
        if l == 2 and p in (T.BELL[1], T.BELL0[1]): out.append((l, p, r)); continue
        if e in WINGS: out.append((l, [blade(x, y, f) for x, y in p], blade(*r, f))); continue
        q = [warp(x, y, f) for x, y in p]
        if r[1] < -8 and r[0] < 2.5: q = [(x, y + 3 * f) for x, y in q]   # nose lances pull back a touch
        out.append((l, q, warp(*r, f)))
    return out
def use(f):
    A.use(fold_r(f)); A.POST = T.nozzle
