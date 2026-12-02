# Dec 2 (Pat chose it): the fan blade graft layout. Each wing grows straight blades from one hinge, one blade per
# graft ring: blade A in ring 0, blade B in ring 1, blade C and the two blade tips in ring 2. Flying normally they
# fan open; on focus they snap shut, outer blade first, into one knife along the hull (fold.py).
# The 18 entries keep the Lancer's slot count per ring (3, 6, 9), so the game's plate indices still hold.
import math, thruster as T
from lancers import FORWARD as F
def _pts(h, ang, segs):
    a = math.radians(ang); u = (math.cos(a), math.sin(a)); n = (-u[1], u[0])
    return [(round(h[0] + u[0] * s + n[0] * t, 3), round(h[1] + u[1] * s + n[1] * t, 3)) for s, t in segs]
# hinge, open angle (degrees, 0 = straight out, negative = forward), folded angle (one for all, so they close into one knife), full length with its tip, width.
# Fitted to Pat's Gemini picture (art/gen/plates_gemini_blades_src.png): Gemini drew the blades broader and longer
# than the reference and set the bottom one flatter, and the shapes follow its paint.
BLADES = {'A': ((9.59, 3.2), -61.8, 80, 32.4, 5.9), 'B': ((9.65, 6.09), -34.1, 80, 29.9, 6.2), 'C': ((9.51, 6.17), -1.8, 80, 21.2, 5.0)}
TIP = 7.0
def blade(k, ang):
    """a flat blade, its straight spine on the forward edge; A and B end square where their tip goes on, C ends in
    its own chamfered point"""
    h, _, _, Lt, w = BLADES[k]
    if k == 'C': L, cut = Lt, 0.6 * w
    else: L, cut = Lt - TIP, 0.8
    return _pts(h, ang, [(-1.5, -w / 2), (L, -w / 2), (L - cut, w / 2), (-1.5, w / 2)]), _pts(h, ang, [(0, 0)])[0]
def tip(k, ang):
    """the chamfered point that caps blades A and B at full graft"""
    h, _, _, Lt, w = BLADES[k]; L = Lt - TIP
    return _pts(h, ang, [(L - 1.6, -w / 2), (Lt, -w / 2), (Lt - 0.6 * w, w / 2), (L - 2.4, w / 2)]), _pts(h, ang, [(L - 1, 0)])[0]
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
