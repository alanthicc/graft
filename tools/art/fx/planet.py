# GRAFT v35: Stage 3's ground, the scorched planet under the dying star, as one seamless 360x640 pixel tile.
# Seen from straight above: dark basalt ridges and plateaus cut by canyons, lit low and red from the top of the
# screen, where the star hangs. The hive has grown into the rock: conduits run along the canyon floors and duck
# under the stone, facades with lit windows are set into the canyon walls, pylons stand on the ridges with
# cables slung between them across the gorges, and old machines lie half buried on the plateaus.
# One texel = one game unit; the PNG is saved at 2x (720x1280). The tile repeats top to bottom.
#   python3 tools/art/fx/planet.py [out.png]      (default: art/pixel/bg_planet.png and its manifest entry)
import json, math, os, sys
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
W, H = 360, 640
rng = np.random.default_rng(3303)

def hexc(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32)
# rock, shadow to lit crest: dark maroon basalt that stays well under the brightness of any bullet
ROCK = [hexc(c) for c in ('#090406', '#140809', '#200c0b', '#2e110d', '#3e1710', '#521e13', '#6a2716', '#86341b')]
EMBER = [hexc(c) for c in ('#4a160c', '#7a2a12', '#a8441a')]
STEEL = [hexc(c) for c in ('#0b0b0f', '#18191f', '#2a2c34', '#424650', '#5e6370')]
LAMP = hexc('#e8963a'); LAMP_DIM = hexc('#9a5622'); BEACON = hexc('#ff5a3a')
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], np.float32) / 16 + 1 / 32

yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

# ---------- tileable value noise ----------
def vnoise(gx, gy, seed):
    r = np.random.default_rng(seed).random((gy, gx + 1)).astype(np.float32)
    fx = xx / W * gx; fy = yy / H * gy
    x0 = np.floor(fx).astype(int); y0 = np.floor(fy).astype(int)
    tx = fx - x0; ty = fy - y0
    tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty)
    x1 = np.minimum(x0 + 1, gx); y0m = y0 % gy; y1 = (y0 + 1) % gy
    a = r[y0m, x0]; b = r[y0m, x1]; c = r[y1, x0]; d = r[y1, x1]
    return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty

def fbm(g, oct_, seed, gain=0.5):
    s = np.zeros((H, W), np.float32); amp = 1; tot = 0
    for o in range(oct_):
        s += amp * vnoise(g * 2 ** o, int(g * 16 / 9) * 2 ** o, seed + o * 17); tot += amp; amp *= gain
    return s / tot

def ridged(g, oct_, seed):
    s = np.zeros((H, W), np.float32); amp = 1; tot = 0
    for o in range(oct_):
        n = vnoise(g * 2 ** o, int(g * 16 / 9) * 2 ** o, seed + o * 31)
        s += amp * (1 - np.abs(2 * n - 1)) ** 2; tot += amp; amp *= 0.5
    return s / tot

# ---------- the land ----------
base = fbm(3, 5, 11)
# long ridges: ridged noise stretched along a slant and warped, so the crests run in chains rather than bumps
wx = (vnoise(5, 9, 61) - 0.5) * 60; wy = (vnoise(5, 9, 62) - 0.5) * 60
def ridged_w(g, oct_, seed):
    s = np.zeros((H, W), np.float32); amp = 1; tot = 0
    X = (xx + wx) ; Y = (yy + wy)
    for o in range(oct_):
        gx, gy = g * 2 ** o, int(g * 16 / 9) * 2 ** o
        r = np.random.default_rng(seed + o * 31).random((gy, gx + 1)).astype(np.float32)
        fx = (X % W) / W * gx; fy = (Y % H) / H * gy
        x0 = np.floor(fx).astype(int); y0 = np.floor(fy).astype(int); tx = fx - x0; ty = fy - y0
        tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty)
        x1 = (x0 + 1) % gx; x0 = x0 % gx; y0m = y0 % gy; y1 = (y0 + 1) % gy
        n = (r[y0m, x0] + (r[y0m, x1] - r[y0m, x0]) * tx) * (1 - ty) + (r[y1, x0] + (r[y1, x1] - r[y1, x0]) * tx) * ty
        s += amp * (1 - np.abs(2 * n - 1)) ** 3; tot += amp; amp *= 0.45
    return s / tot
rid = ridged_w(3, 4, 51)
h = 0.4 * base + 0.6 * rid
# plateaus: flatten the high ground into mesas with a soft step
h = np.where(h > 0.56, 0.56 + (h - 0.56) * 0.35, h)

# canyons: meandering gorges whose paths are periodic in y so the tile wraps
TAUf = 2 * math.pi
def path(x0, a1, k1, p1, a2, k2, p2):
    return lambda y: x0 + a1 * np.sin(TAUf * k1 * y / H + p1) + a2 * np.sin(TAUf * k2 * y / H + p2)
CAN = [
    dict(c=path(112, 30, 1, 0.4, 10, 3, 1.9), w=lambda y: 30 + 6 * np.sin(TAUf * 2 * y / H + 0.7), d=0.55),
    dict(c=path(272, 24, 1, 2.6, 12, 2, 0.2), w=lambda y: 24 + 5 * np.sin(TAUf * 3 * y / H + 2.1), d=0.48),
]
carve = np.zeros((H, W), np.float32); cdist = np.full((H, W), 9.0, np.float32); cid = np.full((H, W), -1)
warp = (vnoise(18, 32, 77) - 0.5) * 7
for i, C in enumerate(CAN):
    cx = C['c'](yy) + warp; w = C['w'](yy)
    u = np.abs(xx - cx) / w                      # 0 at the floor's middle, 1 at the rim
    # terraced walls: three ledges of strata, a flat floor
    prof = np.clip(1 - u, 0, 1)
    ter = np.floor(prof * 4) / 4 + 0.25 * np.clip((prof * 4 % 1 - 0.75) * 4, 0, 1)
    ter = np.where(prof > 0.72, 1.0, ter)
    cv = C['d'] * ter
    take = cv > carve
    carve = np.maximum(carve, cv); cid = np.where(take & (prof > 0), i, cid); cdist = np.minimum(cdist, u)
# side gullies feeding the gorges
for (gx0, gy0, ang, ln, wd) in [(40, 90, 0.25, 70, 6), (330, 380, -0.3, 60, 5), (200, 560, 2.9, 55, 5), (25, 470, 0.1, 80, 6)]:
    dx, dy = math.cos(ang), math.sin(ang)
    t = (xx - gx0) * dx + (yy - gy0) * dy; n = -(xx - gx0) * dy + (yy - gy0) * dx
    n = n + 4 * np.sin(t / 9)
    m = (t > 0) & (t < ln)
    u = np.abs(n) / (wd * (1 - 0.6 * np.clip(t / ln, 0, 1)))
    carve = np.maximum(carve, np.where(m, 0.07 * np.clip(1 - u, 0, 1) * np.clip(1 - t / ln, 0, 1) ** 0.5, 0))
h = h - carve

# craters
CR = [(60, 250, 13), (205, 120, 9), (320, 520, 16), (180, 420, 7), (310, 210, 6), (90, 600, 8)]
for (cx, cy, r) in CR:
    for oy in (-H, 0, H):
        d = np.hypot(xx - cx, yy - cy - oy) / r
        bowl = np.where(d < 1, -0.16 * (1 - d * d), 0)
        rim = 0.07 * np.exp(-((d - 1.05) / 0.18) ** 2)
        h = h + bowl + rim

# fine grain so the rock never looks smooth
h += (fbm(40, 2, 91) - 0.5) * 0.035

# ---------- light: low and red from the top of the screen, a little from the left ----------
SC = 70.0
gy_, gx_ = np.gradient(h * SC)
L = np.array([-0.35, -0.75, 0.56]); L /= np.linalg.norm(L)
nz = 1 / np.sqrt(gx_ ** 2 + gy_ ** 2 + 1)
lam = np.clip((-gx_ * L[0] - gy_ * L[1] + L[2]) * nz, 0, 1)
# cast shadows: march toward the light; something taller in the way shades this texel
sh = np.zeros((H, W), bool); tanE = L[2] / math.hypot(L[0], L[1]); ux, uy = L[0] / math.hypot(L[0], L[1]), L[1] / math.hypot(L[0], L[1])
hs = h * SC
for k in range(1, 40):
    ox, oy = int(round(ux * k)), int(round(uy * k))
    hh = np.roll(np.roll(hs, -oy, 0), -ox, 1)
    sh |= hh > hs + k * tanE
# canyon depth darkens the floor (the light reaches it last)
depth = np.clip(carve / 0.55, 0, 1)
v = 0.04 + 0.78 * lam * np.where(sh, 0.3, 1.0)
v *= 1 - 0.4 * depth
v += (fbm(60, 1, 123) - 0.5) * 0.10
v = np.clip(v, 0, 1)

img = np.zeros((H, W, 3), np.float32)
lv = v * (len(ROCK) - 1)
lo = np.floor(lv).astype(int); f = lv - lo
th = np.tile(BAYER, (H // 4, W // 4))
q = np.clip(lo + (f > th), 0, len(ROCK) - 1)
for i, c in enumerate(ROCK): img[q == i] = c

# the hottest crests: one notch brighter where a ridge faces the star head on
crest = (lam > 0.92) & (~sh) & (h > 0.5)
img[crest & (q >= len(ROCK) - 2)] = hexc('#9c3e1f')

# ember seams: thin cracks of dull heat on the canyon floors and in crater bowls
seam = ridged(10, 2, 201)
floor = (cdist < 0.25) | np.zeros_like(cdist, bool)
for (cx, cy, r) in CR:
    for oy in (-H, 0, H): floor |= np.hypot(xx - cx, yy - cy - oy) < r * 0.45
em = floor & (seam > 0.86)
img[em] = EMBER[0]; img[em & (seam > 0.93)] = EMBER[1]; img[em & (seam > 0.975)] = EMBER[2]

# ---------- the hive's machinery ----------
lights = []
def put(x, y, c):
    x = int(round(x)); y = int(round(y)) % H
    if 0 <= x < W: img[y, x] = c
def rect(x0, y0, w, hgt, c):
    for y in range(int(y0), int(y0 + hgt)):
        for x in range(int(x0), int(x0 + w)): put(x, y, c)
def shade_px(x, y, k=0.55):
    x = int(round(x)); y = int(round(y)) % H
    if 0 <= x < W: img[y, x] *= k
bury = vnoise(30, 54, 333)  # where this is high, rock has drifted over the steel

# conduits on the canyon floors: two pipes side by side, banded, ducking under the stone now and then
for ci, C in enumerate(CAN):
    for (off, wd) in ((-6, 3), (4, 2)):
        prev = None
        for y in range(H):
            x = float(C['c'](np.float32(y)) + warp[y, int(np.clip(C['c'](np.float32(y)), 0, W - 1))]) + off
            if bury[y, int(np.clip(x, 0, W - 1))] > 0.72: continue
            xi = int(round(x))
            # shadow to the lower right, then the pipe: rim, body, a lit line on the side toward the star
            shade_px(xi + wd, y + 1, 0.5)
            for k in range(wd):
                c = STEEL[1] if k == wd - 1 else STEEL[2]
                put(xi + k, y, c)
            put(xi - 1, y, STEEL[0]); put(xi + wd, y, STEEL[0])
            put(xi, y, STEEL[3])
            if (y + ci * 5 + off) % 11 == 0:   # a clamp
                for k in range(-1, wd + 1): put(xi + k, y, STEEL[1])
                put(xi - 1, y - 1, STEEL[3]); put(xi + wd, y - 1, STEEL[2])
            if wd == 3 and (y + ci * 37) % 97 == 0:  # a junction box with a lamp on it
                rect(xi - 3, y - 3, wd + 6, 7, STEEL[1]); rect(xi - 2, y - 2, wd + 4, 5, STEEL[2])
                for k in range(wd + 4): put(xi - 2 + k, y - 2, STEEL[3])
                put(xi + 1, y, LAMP_DIM); lights.append([xi + 1.5, y + 0.5, 0])

# facades set into the canyon walls: ribbed panels with rows of lit windows, facing in across the gorge
for ci, C in enumerate(CAN):
    for y0 in range(20 + ci * 35, H, 74):
        yc = np.float32(y0 + 10)
        cx = float(C['c'](yc)); w = float(C['w'](yc))
        for side in (-1, 1):
            if (y0 // 74 + side + ci) % 3 == 0: continue
            ln = 16 + (y0 * 7 + ci) % 10
            for y in range(y0, y0 + ln):
                xr = int(round(float(C['c'](np.float32(y))) + side * float(C['w'](np.float32(y))) * 0.5))
                for k in range(6):
                    x = xr + side * k
                    rib = (y - y0) % 3 == 0
                    c = STEEL[0] if k == 5 else (STEEL[3] if rib and k == 0 else STEEL[2] if rib else STEEL[1])
                    put(x, y, c)
                if (y - y0) % 4 == 2 and 2 < y - y0 < ln - 2:
                    put(xr + side * 2, y, LAMP_DIM); put(xr + side * 3, y, LAMP_DIM)
                    if (y + ci) % 8 == 2: put(xr + side * 2, y, LAMP); put(xr + side * 3, y, LAMP); lights.append([xr + side * 2.5 + 0.5, y + 0.5, 1])
            # cap at each end
            for yE in (y0 - 1, y0 + ln):
                xr = int(round(float(C['c'](np.float32(yE))) + side * float(C['w'](np.float32(yE))) * 0.5))
                for k in range(7): put(xr + side * k, yE, STEEL[0])

# pylons on the high ground, cables slung between them across the gorges
hm = h.copy(); hm[cdist < 1.25] = -1
cand = []
for _ in range(4000):
    x, y = rng.integers(14, W - 14), rng.integers(0, H)
    cand.append((hm[y, x], x, y))
cand.sort(reverse=True)
pyl = []
for hv, x, y in cand:
    if hv < 0.3: break
    if all(min(abs(y - py), H - abs(y - py)) ** 2 + (x - px) ** 2 > 56 ** 2 for px, py in pyl): pyl.append((int(x), int(y)))
    if len(pyl) >= 13: break
pyl.sort(key=lambda p: p[1])
def line(x0, y0, x1, y1, c, shadow=True):
    n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
    for i in range(n + 1):
        u = i / max(n, 1); x = x0 + (x1 - x0) * u; y = y0 + (y1 - y0) * u
        if shadow: shade_px(x + 3, y + 4, 0.6)
        put(x, y, c)
# cables first (under the pylons): each to the next by y, and wrapping past the tile's end
for i in range(len(pyl)):
    a = pyl[i]; b = pyl[(i + 1) % len(pyl)]
    by = b[1] + (H if i == len(pyl) - 1 else 0)
    if math.hypot(b[0] - a[0], by - a[1]) < 140: line(a[0], a[1], b[0], by, STEEL[1])
    if i % 3 == 0 and i + 2 < len(pyl) and math.hypot(pyl[i + 2][0] - a[0], pyl[i + 2][1] - a[1]) < 140: c2 = pyl[i + 2]; line(a[0] + 1, a[1], c2[0] + 1, c2[1], STEEL[0])
for i, (x, y) in enumerate(pyl):
    # long shadow down and to the right, then a lattice footing, the mast's crown and a beacon
    for k in range(1, 11): shade_px(x + 1 + k * 0.45, y + 1 + k, 0.45); shade_px(x + 2 + k * 0.45, y + 1 + k, 0.55)
    rect(x - 3, y - 3, 7, 7, STEEL[0]); rect(x - 2, y - 2, 5, 5, STEEL[1])
    for k in range(-2, 3): put(x + k, y + k, STEEL[3]); put(x + k, y - k, STEEL[2])
    put(x - 3, y - 3, STEEL[2]); put(x + 3, y - 3, STEEL[2]); put(x - 3, y + 3, STEEL[1]); put(x + 3, y + 3, STEEL[1])
    rect(x - 1, y - 1, 2, 2, STEEL[4]); put(x, y, BEACON)
    lights.append([x + 0.5, y + 0.5, 2])

# old machines half buried on the plateaus: a great hatch, a dish, and a length of ribbed hull
def buried(x, y, thr):
    return bury[int(y) % H, int(np.clip(x, 0, W - 1))] > thr
def hatch(cx, cy, r):
    for y in range(cy - r - 2, cy + r + 3):
        for x in range(cx - r - 2, cx + r + 3):
            d = math.hypot(x - cx, y - cy)
            if d > r + 1.5 or buried(x, y, 0.62 + 0.1 * (d / r)): continue
            a = math.atan2(y - cy, x - cx)
            if d > r - 0.5: c = STEEL[0]
            elif d > r - 2.5: c = STEEL[3] if math.sin(a) < -0.2 else STEEL[2]
            elif d > r - 3.5: c = STEEL[0]
            elif int((a / TAUf) * 16 + 16) % 2 == 0 and d > r * 0.4: c = STEEL[1]
            elif d > r * 0.4: c = STEEL[2]
            elif d > r * 0.25: c = STEEL[0]
            else: c = STEEL[3] if (x - cx) + (y - cy) < 0 else STEEL[2]
            put(x, y, c)
    for k in range(6):
        a = k / 6 * TAUf + 0.3; x, y = cx + math.cos(a) * (r - 1.5), cy + math.sin(a) * (r - 1.5)
        if not buried(x, y, 0.62): put(x, y, LAMP_DIM)
    lights.append([cx + 0.5, cy + 0.5, 3])
def dish(cx, cy, r):
    for y in range(cy - r - 1, cy + r + 2):
        for x in range(cx - r - 1, cx + r + 2):
            d = math.hypot(x - cx, y - cy)
            if d > r + 0.6: continue
            if d > r - 0.6: c = STEEL[0]
            else:
                # a bowl: dark on the side toward the star, lit on the far side
                lit = ((x - cx) * 0.35 + (y - cy) * 0.75) / r
                c = STEEL[1] if lit < -0.3 else STEEL[2] if lit < 0.35 else STEEL[3]
            put(x, y, c)
    for k in range(3):
        a = k / 3 * TAUf + 0.5; line(cx, cy, cx + math.cos(a) * r * 0.8, cy + math.sin(a) * r * 0.8, STEEL[0], False)
    rect(cx - 1, cy - 1, 3, 3, STEEL[4]); put(cx, cy, LAMP); lights.append([cx + 0.5, cy + 0.5, 4])
def hull(x0, y0, ln, ang):
    dx, dy = math.cos(ang), math.sin(ang)
    for i in range(ln):
        for j in range(-5, 6):
            x, y = x0 + dx * i - dy * j, y0 + dy * i + dx * j
            if buried(x, y, 0.55 + 0.25 * i / ln): continue
            aj = abs(j)
            c = STEEL[0] if aj == 5 else STEEL[1] if i % 5 == 0 else STEEL[3] if j == -3 else STEEL[2] if aj < 4 else STEEL[1]
            put(x, y, c); put(x, y + 0.5, c)
# pick plateau spots away from canyons and pylons
def spot(r, tries=3000):
    best = None
    for _ in range(tries):
        x, y = int(rng.integers(r + 6, W - r - 6)), int(rng.integers(0, H))
        if cdist[y, x] < 1.8: continue
        if any(math.hypot(x - px, min(abs(y - py), H - abs(y - py))) < r + 16 for px, py in pyl): continue
        if best is None or h[y, x] > best[0]: best = (h[y, x], x, y)
    return best[1], best[2]
hx, hy = spot(18); hatch(hx, hy, 17); pyl.append((hx, hy))
dx_, dy_ = spot(9); dish(dx_, dy_, 9); pyl.append((dx_, dy_))
ux_, uy_ = spot(12); hull(ux_ - 20, uy_, 44, 0.35)

# a last pass of grit over everything so the steel sits in the rock and not on top of it
grit = vnoise(120, 213, 919) > 0.88
img[grit] *= 0.82

out = np.clip(img, 0, 255).astype(np.uint8)
im = Image.fromarray(out, 'RGB').resize((W * 2, H * 2), Image.NEAREST)
dst = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'art', 'pixel', 'bg_planet.png')
im.save(dst)
if len(sys.argv) <= 1:
    mp = os.path.join(ROOT, 'art', 'pixel', 'manifest.json'); man = json.load(open(mp))
    man['bg_planet'] = {'w': W, 'h': H, 'lights': [[round(a, 1), round(b, 1), k] for a, b, k in lights]}
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
print('wrote', dst, len(lights), 'lights')
