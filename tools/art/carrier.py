"""The launch carrier, drawn as pixel art at 2 pixels per game unit (run: python3 tools/art/carrier.py).

A sleek, blended-wing flying carrier seen from above: graphite hull with pale armour plating, a cyan magnetic
launch rail down the centreline, two side rails for wingmen, swept wings carrying anti-gravity rings, a glass
bridge blister to starboard and a bank of four plasma engines aft. Writes art/pixel/carrier.png, the additive
light layer carrier_glow.png (rails, rings, engines, which the game pulses), carrier_shadow.png, and adds all
three to art/pixel/manifest.json. Polygons are filled without anti-aliasing, so every edge is a pixel edge.
"""
import json, os
import numpy as np
from PIL import Image, ImageDraw

PXS = 2
X0, X1, Y0, Y1 = -142, 142, -282, 334            # sprite bounds in game units (origin = the launch spot)
W, H = (X1 - X0) * PXS, (Y1 - Y0) * PXS
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'art', 'pixel')
def P(x, y): return ((x - X0) * PXS, (y - Y0) * PXS)
def hexc(h): return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (255,)
def mirror(pts): return pts + [(-x, y) for x, y in reversed(pts)]
def mask(fn):
    im = Image.new('L', (W, H), 0); fn(ImageDraw.Draw(im)); return np.array(im) > 0
def poly(pts): return mask(lambda d: d.polygon([P(*p) for p in pts], fill=255))
def ell(cx, cy, rx, ry): return mask(lambda d: d.ellipse([*P(cx - rx, cy - ry), *P(cx + rx, cy + ry)], fill=255))
def rect(x0, y0, x1, y1): return mask(lambda d: d.rectangle([*P(x0, y0), *(np.array(P(x1, y1)) - 1)], fill=255))
def shift(m, dx, dy): return np.roll(np.roll(m, dy, 0), dx, 1)
def edges(m, d=1):
    """pixels of m on its upper-left rim (lit) and lower-right rim (shaded)"""
    return m & ~shift(m, d, d), m & ~shift(m, -d, -d)

C = {k: hexc(v) for k, v in dict(
    out='0b0e16', g0='1a1f2b', g1='262c3a', g2='343c4d', g3='465063', p0='5d6779', p1='7d889b', p2='a7b2c3', p3='dbe3ee',
    pa='667083', pb='535c6d', cy0='0f4d6e', cy1='1f9fd0', cy2='6fe7ff', cy3='d6fbff', or0='9a4e12', or1='ffb347', rd='ff4a5a', gl0='12364d').items()}

img = np.zeros((H, W, 4), np.uint8)
glow = np.zeros((H, W, 4), np.uint8)
def paint(m, c, layer=None): (img if layer is None else layer)[m] = c

# --- shapes ---
hull = poly(mirror([(0, -276), (18, -250), (36, -206), (52, -150), (64, -80), (72, 10), (76, 120), (74, 220), (64, 290), (46, 322)]))
wingR = poly([(70, -6), (118, 30), (140, 64), (138, 128), (122, 152), (74, 170)])
wingL = poly([(-x, y) for x, y in [(70, -6), (118, 30), (140, 64), (138, 128), (122, 152), (74, 170)]])
canR = poly([(52, -150), (88, -128), (96, -108), (60, -96)]); canL = poly([(-52, -150), (-88, -128), (-96, -108), (-60, -96)])
body = hull | wingR | wingL | canR | canL
deck = poly(mirror([(0, -262), (14, -240), (30, -200), (44, -146), (54, -80), (60, 10), (62, 120), (60, 220), (52, 280), (36, 300)]))

# --- base hull, outline, bevels ---
paint(shift(body, 0, 0) & ~body, C['out'])
paint(body, C['g1'])
lit, shd = edges(body, 2)
paint(lit, C['g3']); paint(shd, C['g0'])
for w in (wingR, wingL, canR, canL):
    l, s = edges(w, 2); paint(l & ~deck, C['g3']); paint(s & ~deck, C['out'])
    paint(w & ~shift(w, 0, -6) & ~deck, C['g2'])          # leading-edge panel
# outline ring around everything
o = (shift(body, 1, 0) | shift(body, -1, 0) | shift(body, 0, 1) | shift(body, 0, -1)) & ~body
paint(o, C['out'])

# --- the flight deck: pale armour plates with seams ---
paint(deck, C['p0'])
dl, ds = edges(deck, 2); paint(dl, C['p2']); paint(ds, C['g2'])
for yy in range(-220, 300, 34):
    seam = rect(-70, yy, 70, yy + 0.5) & deck; paint(seam, C['g3'])
for xx in (-24, 24):
    seam = rect(xx, -200, xx + 0.5, 290) & deck; paint(seam, C['g3'])
rng = np.random.default_rng(11)
for yy in range(-220, 300, 34):                                 # a few plates a shade lighter or darker
    for x0, x1 in ((-60, -24), (-24, 24), (24, 60)):
        if rng.random() < 0.4: paint(rect(x0 + 0.5, yy + 0.5, x1, yy + 34) & deck & ~dl & ~ds, C['pa'] if rng.random() < 0.5 else C['pb'])
# a lighter strip down each side of the deck (catches the light), darker on the right
paint(rect(-58, -120, -48, 280) & deck & ~shift(deck, 10, 0) | (rect(-52, -150, -40, 280) & deck & ~shift(deck, 8, 0)), C['p1'])
paint(rect(40, -150, 64, 280) & deck & ~shift(deck, -8, 0), C['g3'])
# white trim chevrons at the bow
for i in range(3):
    y = -232 + i * 14
    paint(poly([(0, y - 6), (16, y + 6), (16, y + 9), (0, y - 3), (-16, y + 9), (-16, y + 6)]) & deck, C['p3'])

# --- launch rails ---
rail = rect(-5, -262, 5, 34); paint(rail, C['out']); paint(rect(-3.5, -260, 3.5, 32), C['g0'])
paint(rect(-1, -258, 1, 30), C['cy0']); paint(rect(-1, -258, 1, 30), C['cy1'], glow)
for x in (-30, 30):
    paint(rect(x - 3, -118, x + 3, 120), C['out']); paint(rect(x - 2, -116, x + 2, 118), C['g0'])
    paint(rect(x - 0.5, -116, x + 0.5, 118), C['or0']); paint(rect(x - 0.5, -116, x + 0.5, 118), C['or0'], glow)
# rail emitters every 22 units (lit in the glow layer so the game can chase them)
for i in range(13):
    y = 24 - i * 22
    paint(rect(-8, y, -6, y + 3), C['g3']); paint(rect(6, y, 8, y + 3), C['g3'])

# --- anti-gravity rings on the wings ---
for sx in (-1, 1):
    cx, cy = 104 * sx, 92
    paint(ell(cx, cy, 25, 25), C['out']); paint(ell(cx, cy, 23, 23), C['g2'])
    l, s = edges(ell(cx, cy, 23, 23), 2); paint(l, C['p1']); paint(s, C['g0'])
    paint(ell(cx, cy, 18, 18), C['out']); paint(ell(cx, cy, 16, 16), C['gl0'])
    ring = ell(cx, cy, 15, 15) & ~ell(cx, cy, 12, 12); paint(ring, C['cy1']); paint(ring, C['cy2'], glow)
    core = ell(cx, cy, 5, 5); paint(core, C['g3']); paint(ell(cx - 1, cy - 1, 2, 2), C['p2'])
    for a in range(0, 360, 45):                                       # field vanes
        r = np.radians(a); x, y = cx + np.cos(r) * 9, cy + np.sin(r) * 9
        paint(rect(x - 1, y - 1, x + 1, y + 1), C['cy0'])
# small canard lights
for sx in (-1, 1): paint(rect(90 * sx - 1.5, -118, 90 * sx + 1.5, -115), C['rd'] if sx < 0 else hexc('5cff9a'))

# --- bridge blister to starboard ---
br = ell(56, -10, 10, 30); paint(ell(56, -10, 12, 32), C['out']); paint(br, C['g2'])
l_, s_ = edges(br, 2); paint(l_, C['p1']); paint(s_, C['g0'])
glass = ell(55, -18, 6, 16); paint(glass, C['cy0']); paint(ell(53, -24, 2.5, 6), C['cy1']); paint(ell(52, -27, 1.5, 2.5), C['cy3'])
paint(rect(50, 8, 62, 10), C['p2']); paint(rect(55, 12, 57, 16), C['rd'])

# --- engine bank aft ---
for x in (-42, -14, 14, 42):
    paint(rect(x - 10, 296, x + 10, 330), C['out']); paint(rect(x - 9, 297, x + 9, 328), C['g2'])
    paint(rect(x - 9, 297, x - 7, 328), C['g3'])
    noz = rect(x - 6, 312, x + 6, 328); paint(noz, C['gl0']); paint(rect(x - 4, 316, x + 4, 328), C['cy1'])
    paint(rect(x - 4, 316, x + 4, 328), C['cy2'], glow); paint(rect(x - 2, 320, x + 2, 328), C['cy3'], glow)

# --- bow number "07" in pixel strokes ---
def seg(x0, y0, x1, y1): paint(rect(x0, y0, x1, y1), C['p3'])
ox, oy = -27, -140
seg(ox, oy, ox + 8, oy + 3); seg(ox, oy + 17, ox + 8, oy + 20); seg(ox, oy, ox + 3, oy + 20); seg(ox + 5, oy, ox + 8, oy + 20)
ox += 11; seg(ox, oy, ox + 9, oy + 3); seg(ox + 6, oy, ox + 9, oy + 8); seg(ox + 4, oy + 8, ox + 7, oy + 14); seg(ox + 2, oy + 14, ox + 5, oy + 20)

# --- deck detail: plate tones, elevators with hazard edges, landing ring, vents, hull ribs, light strips ---
for (ex, ey) in ((-44, 150), (22, 200)):                       # aircraft elevators
    e = rect(ex, ey, ex + 24, ey + 30); paint(e, C['g2']); paint(rect(ex + 2, ey + 2, ex + 22, ey + 28), C['g1'])
    for i in range(0, 24, 4): paint(rect(ex + i, ey, ex + i + 2, ey + 1.5), C['or1']); paint(rect(ex + i + 2, ey + 28.5, ex + i + 4, ey + 30), C['or1'])
ring = ell(0, 10, 20, 20) & ~ell(0, 10, 18.5, 18.5); paint(ring & ~rail, C['p3'])       # a recovery ring around the catapult start
for i in range(5):                                              # intake vents along both flanks
    for sx in (-1, 1):
        y = 40 + i * 9; paint(rect(sx * 66 - 3, y, sx * 66 + 3, y + 5) & body, C['out']); paint(rect(sx * 66 - 2, y + 1, sx * 66 + 2, y + 2) & body, C['g3'])
for y in range(-110, 300, 14):                                  # armour ribs on the hull edge outside the deck
    paint(rect(-80, y, 80, y + 1) & body & ~deck & ~wingR & ~wingL, C['g0'])
for sx in (-1, 1):                                              # cyan light strips along the hull and wing leading edges
    strip = (hull & ~shift(hull, -2 * sx, 0) & ~deck) & rect(-80, -230, 80, 270)
    paint(strip, C['cy0']); paint(strip, C['cy1'], glow)
    w = wingR if sx > 0 else wingL
    le = w & ~shift(w, 0, -2) & rect(-150, -10, 150, 60); paint(le, C['cy1']); paint(le, C['cy2'], glow)
    for k in range(3):                                          # wing panel lines
        y = 104 + k * 16 + 30
        paint(rect(sx * 76 if sx > 0 else -134, y, 134 if sx > 0 else -76, y + 0.5) & w & ~ell(104 * sx, 92, 26, 26), C['g0'])
# engine housing and a dorsal heat-sink spine aft
eh = rect(-54, 284, 54, 300); paint(eh & body, C['g2']); paint(rect(-54, 284, 54, 285) & body, C['p1'])
for x in range(-48, 50, 6): paint(rect(x, 288, x + 3, 297), C['g0'])
# a scorch mark where the carrier has already been hit (the game adds fire and smoke)
sc = ell(-34, 222, 14, 9); paint(sc & deck, C['g1']); paint(ell(-34, 222, 8, 5) & deck, C['out'])

# --- write ---
os.makedirs(OUT, exist_ok=True)
def save(a, name):
    im = Image.fromarray(a, 'RGBA'); im.quantize(colors=64, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(os.path.join(OUT, name + '.png'), optimize=True)
save(img, 'carrier'); save(glow, 'carrier_glow')
sh = np.zeros((H, W, 4), np.uint8); sh[img[..., 3] > 0] = (0, 6, 16, 255); save(sh, 'carrier_shadow')
mp = os.path.join(OUT, 'manifest.json'); man = json.load(open(mp))
cx, cy = (X0 + X1) / 2, (Y0 + Y1) / 2
for k in ('carrier', 'carrier_glow', 'carrier_shadow'): man[k] = dict(w=X1 - X0, h=Y1 - Y0, px=-cx, py=-cy)
json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
print('carrier', W, 'x', H)
