# Dec 2 (Pat chose it): the fan blade graft layout. Each wing grows straight blades from one hinge, one blade per
# graft ring: blade A in ring 0, blade B in ring 1, blade C and the two blade tips in ring 2. Flying normally they
# fan open; on focus they snap shut, outer blade first, into one knife along the hull (fold.py).
# The 18 entries keep the Lancer's slot count per ring (3, 6, 9), so the game's plate indices still hold.
import math, thruster as T
from lancers import FORWARD as F
def _pts(h, ang, segs):
    a = math.radians(ang); u = (math.cos(a), math.sin(a)); n = (-u[1], u[0])
    return [(round(h[0] + u[0] * s + n[0] * t, 3), round(h[1] + u[1] * s + n[1] * t, 3)) for s, t in segs]
# hinge, open angle (degrees, 0 = straight out, negative = forward), folded angle, length, width
BLADES = {'A': ((8.5, 2.5), -58, 78, 20.0, 4.6), 'B': ((9.5, 5.5), -32, 80, 19.0, 4.4), 'C': ((9.5, 8.5), -8, 82, 19.5, 4.2)}
TIP = 6.5
def blade(k, ang):
    """a flat blade, straight spine on the forward edge, its end bevelled; C, which has no tip, ends in a point"""
    h, _, _, L, w = BLADES[k]; cut = 4.2 if k == 'C' else 1.4
    return _pts(h, ang, [(-1.5, -w / 2), (L, -w / 2), (L - cut, w / 2), (-1.5, w / 2)]), _pts(h, ang, [(0, 0)])[0]
def tip(k, ang):
    """the point that caps blades A and B at full graft"""
    h, _, _, L, w = BLADES[k]; w2 = w * 0.92
    return _pts(h, ang, [(L - 2.4, -w2 / 2), (L + TIP, -w2 / 2), (L + TIP - 4.6, w2 / 2), (L - 3.6, w2 / 2)]), _pts(h, ang, [(L - 1.5, 0)])[0]
# entry -> what it is: blade pieces are drawn from BLADES at their angle; the rest are the Lancer's own plates
PIECE = {2: ('blade', 'A', 0), 5: ('blade', 'B', 1), 11: ('blade', 'C', 2), 12: ('tip', 'A', 2), 13: ('tip', 'B', 2)}
MOVED = {6: 2}        # the old ring 0 rear hull plate moves to ring 1, into the slot an old wing plate left
def layout(angles):
    """the 18 entries with each blade at angles[k]"""
    out = []
    for e, x in enumerate(T.LANCER_T):
        if e in PIECE:
            kind, k, l = PIECE[e]; p, r = (blade if kind == 'blade' else tip)(k, angles[k]); out.append((l, p, r))
        elif e in MOVED:
            l, p, r = F[MOVED[e]]; out.append((1, p, r))
        else: out.append(x)
    return out
OPEN = {k: v[1] for k, v in BLADES.items()}
SHUT = {k: v[2] for k, v in BLADES.items()}
