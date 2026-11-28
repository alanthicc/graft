"""v23 launch carrier, in the steel-and-veins style of the rest of the game (run: python3 tools/art/carrier23.py).

A heavy armoured flying carrier seen from above. A plated flight deck down the middle, flanks of overlapping
hooked armour scales like the bosses' carapaces, swept blade wings carrying lift wells ringed by hooked plates,
a twin-pronged ram at the bow, an angular bridge tower to starboard and a bank of four engines aft. Red conduit
veins run along the deck edges and pulse with the lift wells and engines (the glow layer). The cyan catapult
rail, the two wingman rails and the deck positions the game draws over are kept where they were.
Writes art/pixel/carrier.png, carrier_glow.png and carrier_shadow.png, and their manifest entries.
"""
import json, math, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'steel'))
from steellib import RAMPS, bez, blade, hx
from hull import Plates, spine_plates

PXS = 2
X0, X1, Y0, Y1 = -142, 142, -282, 334            # sprite bounds in game units (origin = the launch spot)
W, H = (X1 - X0) * PXS, (Y1 - Y0) * PXS
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'art', 'pixel')
def G(x, y): return ((x - X0) * PXS, (y - Y0) * PXS)
def g(pts): return [G(x, y) for x, y in pts]
def mir(pts): return [(-x, y) for x, y in pts]
def both(pts): return pts + [(-x, y) for x, y in reversed(pts)]
def rect(x0, y0, x1, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def cham(x0, y0, x1, y1, c=3): return [(x0 + c, y0), (x1 - c, y0), (x1, y0 + c), (x1, y1 - c), (x1 - c, y1), (x0 + c, y1), (x0, y1 - c), (x0, y0 + c)]
def circ(cx, cy, r, n=24, a0=0): return [(cx + r * math.cos(a0 + i * 2 * math.pi / n), cy + r * math.sin(a0 + i * 2 * math.pi / n)) for i in range(n)]
VEIN_DK, VEIN, VEIN_HI = hx('#3a0d16'), hx('#b3243a'), hx('#ff5a6e')
CY1, CY2, OR0, OR1 = hx('#1f9fd0'), hx('#6fe7ff'), hx('#9a4e12'), hx('#ffb347')

P = Plates(W, H, 0)
p = lambda pts, ramp, lv, rim=True: P.p(g(pts), ramp, lv, rim)

# --- the hull underneath everything: a dark keel, then the main body ---
hull = both([(0, -280), (14, -262), (30, -222), (46, -170), (58, -110), (70, -30), (76, 60), (78, 160), (74, 250), (62, 300), (48, 322)])
p(hull, 'gun', 2)

# --- blade wings, swept back, each two layered blades with a hooked tip ---
for s in (-1, 1):
    k = lambda pts: pts if s > 0 else mir(pts)
    p(k(blade((66, -20), (72, 160), (148, 150), (126, 10), (130, 120), 10)), 'steel', 2)
    p(k(blade((70, 0), (74, 140), (140, 138), (118, 30), (124, 116), 10)), 'steel', 4)
    p(k([(118, 108), (146, 132), (148, 156), (132, 146), (114, 126)]), 'steel', 3)            # the hook at the tip
    p(k(blade((60, -150), (64, -96), (104, -132), (80, -150), (90, -116), 6)), 'steel', 3)    # canards
    for j in range(3):                                                                          # trailing serrations
        y = 120 + j * 14
        p(k([(84 + j * 14, y), (98 + j * 14, y + 2), (92 + j * 14, y + 16)]), 'steel', 2)

# --- lift wells on the wings: a flesh-lit well ringed by eight hooked plates ---
for s in (-1, 1):
    cx, cy = 104 * s, 72
    p(circ(cx, cy, 24, 28), 'gun', 1)
    p(circ(cx, cy, 14, 24), 'flesh', 1, rim=False)
    p(circ(cx, cy, 9, 20), 'flesh', 3, rim=False)
    for i in range(8):
        a = i * math.pi / 4 + 0.2
        r0, r1, da = 15, 24, 0.34
        pts = [(cx + math.cos(a - da) * r0, cy + math.sin(a - da) * r0), (cx + math.cos(a - da * 0.8) * r1, cy + math.sin(a - da * 0.8) * r1),
               (cx + math.cos(a + da * 1.4) * (r1 + 3), cy + math.sin(a + da * 1.4) * (r1 + 3)),          # the hook, swept round
               (cx + math.cos(a + da) * r0, cy + math.sin(a + da) * r0)]
        p(pts, 'steel', 4 + (i % 2))

# --- flank carapace: overlapping hooked scales down both sides of the hull ---
for s in (-1, 1):
    sp = [(s * x, y) for x, y in [(30, -224), (46, -170), (60, -100), (70, -20), (76, 70), (77, 160), (73, 250), (60, 300)]]
    spine_plates(P, g(sp), lambda t: (6 + 5 * math.sin(math.pi * t)) * PXS, 16, 'steel', 3, thorn=7 * PXS, side=-s if s > 0 else s, bulge=0.7)

# --- the flight deck: chamfered armour plates in alternating tones ---
deck = both([(0, -262), (12, -242), (26, -204), (38, -158), (48, -104), (56, -50), (60, 20), (62, 120), (60, 220), (52, 282), (36, 298)])
p(deck, 'steel', 4)
rows = [(-236, -200, 16), (-198, -160, 28), (-158, -116, 38), (-114, -66, 46), (-64, -10, 54), (-8, 50, 58), (52, 110, 59), (112, 170, 59), (172, 230, 58), (232, 284, 50)]
for ri, (y0, y1, hw) in enumerate(rows):
    xs = [-hw, -hw / 3, hw / 3, hw] if hw > 30 else [-hw, 0, hw]
    for j in range(len(xs) - 1):
        a, b = xs[j] + 1.5, xs[j + 1] - 1.5
        if b - a < 6: continue
        p(cham(a, y0 + 1, b, y1 - 1, 3), 'steel', 5 if (ri + j) % 2 else 4)
# a darker strip down the deck's edges, under the conduits
for s in (-1, 1):
    p([(s * 56, -40), (s * 60, -40), (s * 62, 260), (s * 56, 270)], 'steel', 2)

# --- bow: a twin-pronged ram and armour chevrons ---
for s in (-1, 1):
    k = lambda pts: pts if s > 0 else mir(pts)
    p(k([(4, -262), (16, -246), (12, -282), (6, -276)]), 'steel', 5)
    p(k([(14, -238), (30, -212), (24, -268), (16, -258)]), 'steel', 4)
for i in range(3):
    y = -232 + i * 12
    for s in (-1, 1): p([(0, y), (s * 14, y + 8), (s * 14, y + 11), (0, y + 3)], 'steel', 7)

# --- catapult rail (cyan, kept on the centreline) and the two wingman rails ---
p(rect(-6, -262, 6, 36), 'gun', 1)
p(rect(-4, -260, 4, 34), 'gun', 3)
for x in (-30, 30):
    p(rect(x - 4, -118, x + 4, 122), 'gun', 1); p(rect(x - 2.5, -116, x + 2.5, 120), 'gun', 3)
for i in range(13):                                                     # rail emitter housings
    y = 24 - i * 22
    p(rect(-9, y - 1, -5, y + 4), 'steel', 6); p(rect(5, y - 1, 9, y + 4), 'steel', 6)

# --- bridge tower to starboard: stepped angular blocks with a red-lit window band ---
p([(46, -54), (66, -60), (70, 30), (50, 36)], 'steel', 3)
p([(50, -44), (64, -48), (66, 16), (52, 20)], 'steel', 5)
p([(54, -30), (62, -32), (63, 0), (55, 2)], 'gun', 2)
for s in (-1, 1): p([(58 + 4 * s, -60), (58 + 2 * s, -74), (58 + 6 * s, -62)], 'steel', 4)        # masts

# --- elevators with hazard edges, the scorch, engine housing ---
for (ex, ey) in ((-46, 150), (22, 200)):
    p(cham(ex, ey, ex + 24, ey + 30, 2), 'gun', 3)
p(cham(-54, 284, 54, 302, 4), 'steel', 3)
for x in (-42, -14, 14, 42):
    p(cham(x - 10, 296, x + 10, 332, 3), 'steel', 2)
    p(cham(x - 7, 306, x + 7, 330, 2), 'gun', 1)
    p(cham(x - 4, 314, x + 4, 330, 1), 'flesh', 2, rim=False)
p(circ(-34, 222, 13, 18), 'gun', 1, rim=False)
p(circ(-34, 222, 7, 14), 'gun', 0, rim=False)

# --- lines: conduit veins, rail light, hazard stripes, the bow number ---
L = lambda pts, col, glow=None, w=1: P.line(g(pts), col, glow, w)
L([(0, -258), (0, 30)], CY1, CY2, 2)
for x in (-30, 30): L([(x, -116), (x, 120)], OR0, OR0, 1)
for s in (-1, 1):
    vp = [(s * 58, -30), (s * 60, 60), (s * 61, 150), (s * 59, 240), (s * 52, 284)]
    L(vp, VEIN_DK, None, 4); L(vp, VEIN, VEIN, 2)
    # branches from the conduit into the lift wells and up the canards
    for a, b in (((s * 60, 60), (s * 82, 70)), ((s * 59, 40), (s * 70, -10)), ((s * 54, -90), (s * 78, -124))):
        L([a, b], VEIN_DK, None, 3); L([a, b], VEIN, VEIN, 1)
    for y in range(-20, 270, 36): P.dot(*G(s * 60, y), VEIN_HI, VEIN_HI, 1)
    P.dot(*G(s * 104, 72), VEIN_HI, VEIN_HI, 6)                                  # the lift well's heart
    P.dot(*G(s * 90, -122), hx('#ff4a5a') if s < 0 else hx('#5cff9a'), None, 2)  # nav lights
for x in (-42, -14, 14, 42): L([(x - 3, 322), (x + 3, 322)], OR1, OR1, 3)            # engine cores
for (ex, ey) in ((-46, 150), (22, 200)):
    for i in range(0, 24, 5): L([(ex + i, ey + 1), (ex + i + 2, ey + 1)], OR1, None, 2); L([(ex + i + 2, ey + 29), (ex + i + 4, ey + 29)], OR1, None, 2)
for (x0, y0, x1, y1) in ((-27, -140, -19, -140), (-27, -120, -19, -120), (-27, -140, -27, -120), (-19, -140, -19, -120),
                         (-16, -140, -7, -140), (-7, -140, -12, -120)):
    L([(x0, y0), (x1, y1)], hx('#e8edf2'), None, 3)
L([(54, -24), (62, -26)], VEIN_HI, VEIN_HI, 2); L([(55, -12), (62, -13)], VEIN_HI, VEIN_HI, 2)   # bridge windows

img, glow = P.render()
a = np.array(img); gl = np.array(glow)
os.makedirs(OUT, exist_ok=True)
def save(arr, name):
    Image.fromarray(arr, 'RGBA').quantize(colors=64, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(os.path.join(OUT, name + '.png'), optimize=True)
save(a, 'carrier')
gb = Image.fromarray(gl, 'RGBA').filter(__import__('PIL.ImageFilter', fromlist=['x']).GaussianBlur(1.2))
gl2 = np.maximum(np.array(gb), gl); save(gl2, 'carrier_glow')
sh = np.zeros((H, W, 4), np.uint8); sh[a[..., 3] > 0] = (0, 6, 16, 255); save(sh, 'carrier_shadow')
mp = os.path.join(OUT, 'manifest.json'); man = json.load(open(mp))
cx, cy = (X0 + X1) / 2, (Y0 + Y1) / 2
for k in ('carrier', 'carrier_glow', 'carrier_shadow'): man[k] = dict(w=X1 - X0, h=Y1 - Y0, px=-cx, py=-cy)
json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
print('carrier23', W, 'x', H)
