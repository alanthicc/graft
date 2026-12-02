# focus fold: one smooth warp so attached plates stay attached. Everything beyond the hull is drawn in toward
# the spine and swept back, more the further out it is: the forward-swept wings swing back like a swing-wing jet.
import math, thruster as T, armour5 as A, fan as FN
TRIM_W = 0.14  # shortens the wings by up to this fraction (Pat: tips shouldn't reach the nose)
SWING = 0.34  # radians: swings the open wings in toward the nose (Pat: spread a bit too far)
def swing(x, y, a):
    w = min(1, max(0, (x - 5) / 10)) * min(1, max(0, (12 - y) / 6))
    if not w or not a: return x, y
    th = -a * w; k = 1 - TRIM_W * w; dx, dy = (x - 8) * k, (y - 2) * k; c, s = math.cos(th), math.sin(th)
    return 8 + dx * c - dy * s, 2 + dx * s + dy * c
def base(src=None):
    straight = src is None
    src = src or T.LANCER_T
    out = [(l, [swing(x, y, SWING) for x, y in p], swing(*r, SWING)) if l != 2 or p not in (T.BELL[1], T.BELL0[1]) else (l, p, r) for l, p, r in src]
    return align(out) if straight else out
# Dec 2 (Pat): the wings still "look like bent fingers ... the dark grey part of the wing, the second lower half. It
# bends at the center". The swing warp bends the wing (its weight changes along the wing), and the two layer 1 wing
# plates under the blades ran 7 to 12 degrees off the blades. After the swing every wing piece is turned about its
# root onto the outer blade's axis, and the pieces mounted on a plate's end follow that end.
def _rot(pts, c, a):
    co, si = math.cos(a), math.sin(a)
    return [(c[0] + (x - c[0]) * co - (y - c[1]) * si, c[1] + (x - c[0]) * si + (y - c[1]) * co) for x, y in pts]
def _mid(a, b): return ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
def _ang(a, b): return math.atan2(b[1] - a[1], b[0] - a[0])
def _move(e, d): l, p, r = e; return (l, [(x + d[0], y + d[1]) for x, y in p], (r[0] + d[0], r[1] + d[1]))
def _turn(e, c, a): l, p, r = e; return (l, _rot(p, c, a), _rot([r], c, a)[0])
GAP, REACH = 4.2, 2.5
def align(out):
    out = list(out); P = lambda i: out[i][1]
    ax = _ang(_mid(P(11)[0], P(11)[3]), _mid(P(11)[1], P(11)[2]))
    for plate, blade_ in ((5, 11), (6, 13)):
        root, end = _mid(P(plate)[0], P(plate)[3]), _mid(P(plate)[1], P(plate)[2])
        out[plate] = _turn(out[plate], root, ax - _ang(root, end))
        e2 = _mid(P(plate)[1], P(plate)[2]); d = (e2[0] - end[0], e2[1] - end[1])
        out[blade_] = _move(out[blade_], d)
        if blade_ == 11: out[12] = _move(out[12], d)
    br, be = _mid(P(13)[0], P(13)[3]), _mid(P(13)[1], P(13)[2])
    out[13] = _turn(out[13], br, ax - _ang(br, be))
    # keep the lower blade its own finger's width off the upper one (it sat GAP off the axis before), sliding the
    # lower plate out with it and reaching its root back to the hull
    n, u = (-math.sin(ax), math.cos(ax)), (math.cos(ax), math.sin(ax))
    a0 = _mid(P(11)[0], P(11)[3]); off = lambda q: (q[0] - a0[0]) * n[0] + (q[1] - a0[1]) * n[1]
    k = GAP - off(_mid(P(13)[0], P(13)[3])); d = (n[0] * k, n[1] * k)
    out[13] = _move(out[13], d); out[6] = _move(out[6], d)
    l, p, r = out[6]; p = list(p)
    for j in (0, 3): p[j] = (p[j][0] - u[0] * REACH, p[j][1] - u[1] * REACH)
    out[6] = (l, p, r)
    tb = _mid(P(12)[0], P(12)[2])
    out[12] = _turn(out[12], tb, ax - _ang(tb, P(12)[1]))
    return out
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
    """src given: the old two-blade layout (the one Pat's plate pictures were painted on). Otherwise the fan blades"""
    if src is None: return fan_r(f)
    out = []
    for e, (l, p, r) in enumerate(base(src)):
        if l == 2 and p in (T.BELL[1], T.BELL0[1]): out.append((l, p, r)); continue
        if e in WINGS: out.append((l, [blade(x, y, f) for x, y in p], blade(*r, f))); continue
        q = [warp(x, y, f) for x, y in p]
        if r[1] < -8 and r[0] < 2.5: q = [(x, y + 3 * f) for x, y in q]   # nose lances pull back a touch
        out.append((l, q, warp(*r, f)))
    return out
# the fan's fold: each blade turns about its hinge from open to shut, the outer blade (A) starting first so the fan
# snaps shut like a knife; the hull plates draw in as before
STAGGER = {'A': 0.0, 'B': 0.12, 'C': 0.24}
def fan_r(f):
    ang = {k: FN.OPEN[k] + (FN.SHUT[k] - FN.OPEN[k]) * ease(min(1, max(0, (f - STAGGER[k]) / (1 - 0.24)))) for k in FN.BLADES}
    src = FN.layout(ang); out = []
    for e, (l, p, r) in enumerate(src):
        if e in FN.PIECE or (l == 2 and p == T.BELL[1]): out.append((l, p, r)); continue
        p = [swing(x, y, SWING) for x, y in p]; r = swing(*r, SWING)
        q = [warp(x, y, f) for x, y in p]
        if r[1] < -8 and r[0] < 2.5: q = [(x, y + 3 * f) for x, y in q]
        out.append((l, q, warp(*r, f)))
    return out
def use(f):
    A.use(fold_r(f)); A.POST = T.nozzle
