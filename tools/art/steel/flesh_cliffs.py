# Stage 4 backdrop (Dec 2, Pat: "flesh cliffs and a sea of some kinda fluid with the ship wreckage in there", plus the
# artery current running through the canyons). One long hand-laid map seen from above, like a classic scrolling
# shooter's: you come in over the bile sea, sea cliffs of flesh rise, you cross mesas of meat split by canyons with
# rivers of blood rushing along their floors and pouring off the cliffs into the sea, then you drop back out over the
# sea for the boss. The sea, the rivers, the falls and the wrecks in the sea are drawn live in the game; this bakes
# only the land.
#   s4m_0 .. s4m_N   the land, 360 x 640 each, bottom (start) first. Sea and river channels are transparent.
#   s4g_0 .. s4g_N   what glows on the beat: cysts, veins, the lamps of the wrecks wedged in the canyons (additive)
#   s4_wreck0..3     wrecks half sunk in the sea, for the game to bob in the swell
#   src/game/11d0-s4map.js   the map for gameplay: the height grid, the rivers, spots for ground enemies, sea wrecks
# With --angled it writes only the land for the angled view (Dec 5, Pat: "Strong angle"), where the game draws the
# cliff faces itself in perspective: no faces or side walls baked in.
#   s4t_0 .. s4t_N   the land tops, 360 x 640 each, sea and river channels transparent
#   s4h_0 .. s4h_N   the height of each texel in game units (grey, 0 sea .. 104 high mesa)
# One texel = one game unit, like the Stage 3 planet. Saved at 1x (the game draws them at 360 x 640).
#   python3 tools/art/steel/flesh_cliffs.py
import json, math, os, sys
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(__file__))
import graveyard as GY

ANGLED = '--angled' in sys.argv
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT = os.path.join(ROOT, 'art', 'pixel')
W, CH = 360, 640
NCH = 13
L = CH * NCH                       # map length; m (flight distance) = L - 1 - row
COAST_IN, COAST_OUT = 300, 8000
# heights in units: the sea, a river, a canyon floor, the low mesa, the high mesa. A cliff face shows FACE_K of the
# drop between two heights, on the side toward you
H_SEA, H_RIV, H_FLOOR, H_LOW, H_HIGH = 0, 40, 48, 80, 104
FACE_K = 0.7

def hexc(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32)
# kept dark and a little desaturated so bullets own the screen
TOP = np.array([hexc(c) for c in ('#18050a', '#22070e', '#2e0a14', '#3c0e1a', '#4c1420', '#5e1a28', '#722432', '#88303c', '#a0424a')])
FACE = np.array([hexc(c) for c in ('#12030a', '#1e0610', '#2a0a16', '#380e1c', '#481424', '#5a1a2c', '#6c2234')])
FAT = np.array([hexc(c) for c in ('#3a2018', '#52301e', '#6a4428', '#7e5632')])      # pale fat strata in the cliffs
FLOOR = np.array([hexc(c) for c in ('#0c0306', '#140409', '#1e070d', '#2a0a12', '#380e18', '#4a1620', '#5e222a')])
VEIN = hexc('#14030a'); VEIN_LIT = hexc('#c2384a'); LIP = hexc('#c86a6a'); FOAM = hexc('#c8dc8c'); FOAM2 = hexc('#88a85a')
CYST = [hexc(c) for c in ('#2a0610', '#7a2a3a', '#b85a68', '#e8a8a0')]
BAY = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], np.float32) + 0.5) / 16

rows = np.arange(L, dtype=np.float32)[:, None]; cols = np.arange(W, dtype=np.float32)[None, :]
MM = (L - 1 - rows) + 0 * cols; XX = cols + 0 * rows

# ---------- noise (value noise on a lattice; the map does not tile) ----------
def vnoise(sx, sy, seed):
    gw, gh = int(W / sx) + 3, int(L / sy) + 3
    r = np.random.default_rng(seed).random((gh, gw)).astype(np.float32)
    fx = XX / sx; fy = MM / sy
    x0 = np.floor(fx).astype(int); y0 = np.floor(fy).astype(int); tx = fx - x0; ty = fy - y0
    tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty)
    a = r[y0, x0]; b = r[y0, x0 + 1]; c = r[y0 + 1, x0]; d = r[y0 + 1, x0 + 1]
    return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty
def fbm(s, oct_, seed, gain=0.5, ky=1.0):
    acc = np.zeros((L, W), np.float32); amp = 1; tot = 0
    for o in range(oct_):
        acc += amp * vnoise(s / 2 ** o, s * ky / 2 ** o, seed + o * 31); tot += amp; amp *= gain
    return acc / tot
def n1(x, s, seed):
    r = np.random.default_rng(seed).random(int(W / s) + 3); f = x / s; i = np.floor(f).astype(int); u = f - i; u = u * u * (3 - 2 * u)
    return r[i] + (r[i + 1] - r[i]) * u
def dither(v, n):
    b = np.tile(BAY, (L // 4 + 1, W // 4 + 1))[:L, :W]
    return np.clip(np.floor(v * (n - 1) + b * 0.9), 0, n - 1).astype(int)

# ---------- the plan: coasts, mesas, canyons, fjords, sinkholes, sea stacks ----------
xs = np.arange(W, dtype=np.float32)
cin = COAST_IN + 46 * (n1(xs, 60, 11) - 0.5) + 18 * (n1(xs, 17, 12) - 0.5)
cout = COAST_OUT + 46 * (n1(xs, 60, 13) - 0.5) + 18 * (n1(xs, 17, 14) - 0.5)
land = (MM > cin[None, :]) & (MM < cout[None, :])
plateau = fbm(260, 4, 21, ky=1.3)
hmap = np.where(plateau > 0.5, H_HIGH, H_LOW).astype(np.float32)
# a few broad terraces of high mesa where the gorge and the coasts want walls
hmap[(MM < COAST_IN + 260) & (plateau > 0.42)] = H_HIGH
hmap[(MM > COAST_OUT - 260) & (plateau > 0.42)] = H_HIGH

def smooth(pts, step=2.0):
    """Catmull-Rom through the control points, resampled every step units"""
    P = [pts[0]] + list(pts) + [pts[-1]]; out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = (np.array(P[j], float) for j in (i - 1, i, i + 1, i + 2))
        n = max(2, int(np.linalg.norm(p2 - p1) / step))
        for k in range(n):
            u = k / n
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3))
    out.append(np.array(pts[-1], float))
    return np.array(out)

# each river: control points from its source to its mouth (x, m), canyon half width, kind
#   'river': a canyon with blood running along its floor; 'fjord': an arm of the sea reaching into the land
RIVERS = [
    ('A', 'river', [(338, 2140), (300, 1820), (246, 1520), (272, 1250), (204, 1010), (150, 800), (176, 600), (124, 430), (112, 230)], 30),
    ('B', 'river', [(-30, 2930), (80, 2760), (180, 2712), (262, 2600), (304, 2330), (338, 2140)], 24),
    ('C1', 'river', [(150, 3450), (60, 3600), (-30, 3700)], 22),
    ('C0', 'river', [(390, 3400), (262, 3500), (150, 3450)], 22),
    ('C2', 'river', [(100, 4720), (132, 4420), (88, 4110), (162, 3850), (204, 3600), (150, 3450)], 20),
    ('C3', 'river', [(390, 4320), (292, 4210), (240, 3950), (204, 3600)], 19),
    ('G', 'river', [(186, 6640), (152, 6320), (212, 6010), (170, 5710), (204, 5410), (160, 5110), (120, 4960), (40, 4860), (-40, 4800)], 58),
    ('D', 'river', [(56, 6930), (120, 7210), (200, 7360), (232, 7650), (258, 7880), (250, 8120)], 26),
    ('F1', 'fjord', [(80, 690), (52, 560), (62, 400), (40, 200)], 20),
    ('F2', 'fjord', [(318, 7740), (300, 7900), (322, 8120)], 20),
]
SINK = [(84, 1240, 15), (300, 1120, 11), (56, 3020, 17), (300, 5020, 15), (296, 6820, 19), (108, 7600, 12), (280, 2980, 12), (70, 5560, 14)]
STACKS = [(250, 120, 16, H_HIGH), (60, 70, 11, H_LOW), (176, 200, 9, H_LOW), (100, 8180, 15, H_HIGH), (226, 8250, 10, H_LOW), (330, 8130, 12, H_LOW)]

dist = np.full((L, W), 1e9, np.float32); wid = np.zeros((L, W), np.float32); rid = np.full((L, W), -1, np.int16); kindf = np.zeros((L, W), np.int8)
wall_n = (fbm(14, 2, 41) - 0.5) * 7
paths = []
for i, (nm, kind, pts, w) in enumerate(RIVERS):
    S = smooth(pts)
    # the canyon breathes wider and narrower along its length
    ww = w * (0.8 + 0.4 * np.array([0.5 + 0.5 * math.sin(k * 0.021 + i) * math.sin(k * 0.0073 + 2 * i) for k in range(len(S))]))
    if kind == 'fjord': ww = w * np.linspace(1.0, 0.45, len(S))[::-1] * 1.0
    paths.append((nm, kind, S, ww))
    for (px, pm), wk in zip(S, ww):
        r = int(wk + 9); x0, x1 = max(0, int(px) - r), min(W, int(px) + r + 1)
        if x1 <= x0: continue
        y0, y1 = int(L - 1 - (pm + r)), int(L - 1 - (pm - r)) + 1
        y0, y1 = max(0, y0), min(L, y1)
        if y1 <= y0: continue
        d = np.hypot(XX[y0:y1, x0:x1] - px, MM[y0:y1, x0:x1] - pm) / wk
        sl = (slice(y0, y1), slice(x0, x1)); m = d < dist[sl]
        dist[sl][m] = d[m]; wid[sl][m] = wk; rid[sl][m] = i; kindf[sl][m] = 1 if kind == 'river' else 2
edge_d = dist + wall_n / np.maximum(wid, 1)
canyon = land & (edge_d < 1.0) & (kindf == 1)
fjord = (edge_d < 1.0) & (kindf == 2)
river = canyon & (dist < 0.36)
h = np.where(land, hmap, H_SEA)
h[canyon] = H_FLOOR; h[river] = H_RIV; h[fjord] = H_SEA
for x, m, r in SINK:
    s = land & ((np.hypot(XX - x, (MM - m) * 1.25) + 3 * wall_n / 7) < r); h[s] = H_FLOOR
for x, m, r, hh in STACKS:
    s = (np.hypot(XX - x, (MM - m) * 1.2) + 4 * wall_n / 7) < r; h[s] = hh
sea = h <= H_SEA + 0.5
riv = (h == H_RIV)

# ---------- cliff faces: the nearest higher ground above (farther along) whose face reaches down to here ----------
face_dd = np.zeros((L, W), np.int16); face_top = np.zeros((L, W), np.float32); found = np.zeros((L, W), bool)
MAXF = int((H_HIGH - H_SEA) * FACE_K) + 1
for j in range(1, MAXF + 1):
    q = np.full((L, W), -1.0, np.float32); q[j:] = h[:-j]
    hit = ~found & (q > h + 0.5)
    ok = hit & (j <= (q - h) * FACE_K)
    face_dd[ok] = j; face_top[ok] = q[ok]
    found |= hit
face = face_dd > 0
if ANGLED: face[:] = False; face_dd[:] = 0
FH = (face_top - h) * FACE_K
# the river pours over the cliff where it meets lower ground: those face texels are water, not flesh
fall = face & (dist < 0.36) & (kindf == 1) & (face_top == H_RIV)

img = np.zeros((L, W, 3), np.float32); alpha = np.zeros((L, W), bool); glow = np.zeros((L, W, 4), np.float32)

# mesa tops: lumpy flesh with sinews and pores, a bright lip along the edge toward you, a dark rim at the far edge
top = ~sea & ~riv & ~face
lump = fbm(46, 4, 101); fine = fbm(9, 2, 103)
# the flesh is folded like muscle under skin: a ridged field plus broad lumps, lit from the upper left
folds = 1 - np.abs(2 * fbm(34, 3, 105) - 1)
bump = 0.55 * folds ** 1.5 + 0.45 * lump + 0.08 * fine
gx_ = np.roll(bump, -1, 1) - np.roll(bump, 1, 1); gy_ = np.roll(bump, -1, 0) - np.roll(bump, 1, 0)
lit = np.clip(0.5 - 9.0 * (gx_ * 0.6 + gy_ * 0.8), 0, 1)
tv = 0.08 + 0.5 * lit + 0.28 * bump
crease = folds < 0.06
tv = np.where(crease, tv - 0.18, tv)
tv = tv + np.where(h >= H_HIGH, 0.12, np.where(h >= H_LOW, 0.04, -0.2))
below = np.roll(h, -1, 0); above = np.roll(h, 1, 0)
lip = top & (below < h - 0.5); lip2 = top & (np.roll(h, -2, 0) < h - 0.5) & ~lip
rim = top & (above > h + 0.5)
tv = np.where(lip2, tv + 0.25, tv); tv = np.where(rim, tv - 0.25, tv)
# canyon floors: wet and dark, darker still at the foot of the walls
floorm = top & (h == H_FLOOR)
fl_ao = np.clip(1 - np.minimum(dist, 1.2), 0, 1)
fv = 0.06 + 0.5 * lit + 0.2 * bump - 0.22 * (np.roll(face, -1, 0) | np.roll(face, -2, 0) | np.roll(face, -3, 0)) - 0.25 * fl_ao * (dist > 0.5)
ti = dither(np.clip(tv, 0, 1), len(TOP)); fi = dither(np.clip(fv, 0, 1), len(FLOOR))
img[top] = TOP[ti][top]; img[floorm] = FLOOR[fi][floorm]; img[lip] = LIP
alpha |= top

# cliff faces: strata by absolute height, so the bands run level along every cliff; vertical fibres; dark at the foot
z = face_top - face_dd / FACE_K
zw = z + 5 * (fbm(30, 2, 120) - 0.5)
band = np.floor(zw / 6).astype(int) % 5
fibre = (np.sin(XX * 1.7 + 3 * fbm(20, 2, 122) * 6) > 0.55)
fk = 1 - 0.75 * (face_dd / np.maximum(FH, 1))
fv2 = np.clip(0.2 + 0.7 * fk - 0.18 * fibre + 0.1 * (fbm(8, 2, 124) - 0.5), 0, 1)
fidx = dither(fv2, len(FACE)); fatidx = dither(np.clip(fv2 * 0.9, 0, 1), len(FAT))
fcol = FACE[fidx]; fat = (band == 2) & face
fcol[fat] = FAT[fatidx][fat] * 0.85
img[face & ~fall] = fcol[face & ~fall]; alpha |= face & ~fall
SIDE_K = 0.22
sd = np.zeros((L, W), np.int16); sdir = np.zeros((L, W), np.int8); stop = np.zeros((L, W), np.float32); sfound = np.zeros((L, W), np.int8)
for j in range(1, int((H_HIGH - H_SEA) * SIDE_K) + 1):
    for dirn in (1, -1):
        q = np.full((L, W), -1.0, np.float32)
        if dirn > 0: q[:, :-j] = h[:, j:]      # higher ground j to the right
        else: q[:, j:] = h[:, :-j]             # higher ground j to the left
        bit = 1 if dirn > 0 else 2
        hit = ((sfound & bit) == 0) & (q > h + 0.5)
        ok = hit & (j <= (q - h) * SIDE_K) & (sd == 0)
        sd[ok] = j; sdir[ok] = dirn; stop[ok] = q[ok]
        sfound[hit] |= bit
side = (sd > 0) & ~face & ~fall & ~(riv & (sd > 0) & (stop <= H_FLOOR))
sz = stop - sd / SIDE_K
sband = (np.floor((sz + 5 * (fbm(30, 2, 120) - 0.5)) / 6).astype(int) % 5) == 2
skv = np.where(sdir > 0, 0.75, 0.3) - 0.25 * (sd / np.maximum((stop - h) * SIDE_K, 1))
sidx = dither(np.clip(skv, 0, 1), len(FACE)); scol = FACE[sidx]
scol[sband] = FAT[dither(np.clip(skv * 0.9, 0, 1), len(FAT))][sband] * 0.85
if ANGLED: side[:] = False
img[side] = scol[side]; alpha |= side
# the foot of a sea cliff: a band of foam, lighter where the swell breaks
foot = sea & ~face & np.roll(face, 1, 0) & ~np.roll(fall, 1, 0)
seaw = sea & ~face
foam = foot | (seaw & np.roll(foot, 1, 0) & (fbm(5, 1, 130) > 0.45)) | (seaw & np.roll(foot, 2, 0) & (fbm(4, 1, 131) > 0.72))
img[foam] = np.where((fbm(6, 1, 132) > 0.5)[foam][:, None], FOAM, FOAM2); alpha |= foam

# veins across the mesa tops, branching: dark channels with a few that glow on the beat
vn = np.abs(fbm(70, 3, 140) - 0.5); vn2 = np.abs(fbm(34, 3, 141) - 0.5)
vein = top & (h >= H_LOW) & ~lip & (((vn < 0.007) & (fbm(150, 2, 143) > 0.5)) | ((vn2 < 0.005) & (lump > 0.6)))
img[vein] = VEIN
vlit = vein & (fbm(90, 2, 142) > 0.6)
glow[vlit, :3] = VEIN_LIT; glow[vlit, 3] = 150

# cysts and pores on the mesas: a few big glossy ones that swell with light on the beat, many small dark pores
rng = np.random.default_rng(77)
spots = {'mesa': [], 'floor': []}
def put_cyst(x, m, r, big):
    y = int(L - 1 - m); x0, x1 = max(0, int(x - r - 2)), min(W, int(x + r + 3)); y0, y1 = max(0, int(y - r - 2)), min(L, int(y + r + 3))
    gx, gy = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1))
    d = np.hypot((gx - x) / r, (gy - y) / (r * 0.82))
    sl = (slice(y0, y1), slice(x0, x1)); ok = top[sl]
    sh = (np.hypot((gx - x - 1) / r, (gy - y - r * 0.4) / (r * 0.7)) < 1) & ok & (d >= 1)
    img[sl][sh] = img[sl][sh] * 0.55
    body = (d < 1) & ok
    k = np.clip(1 - d, 0, 1)
    if big:
        c = np.where((k > 0.55)[..., None], CYST[2], np.where((k > 0.2)[..., None], CYST[1], CYST[0]))
        img[sl][body] = c[body]
        hl = body & (np.hypot((gx - x + r * 0.3) / r, (gy - y + r * 0.35) / r) < 0.22)
        img[sl][hl] = CYST[3]
        g = body & (k > 0.25); glow[sl][g, :3] = hexc('#ff6a7a'); glow[sl][g, 3] = (90 * k[g] + 40)
    else:
        img[sl][body] = CYST[0] * (0.8 + 0.4 * k[body][:, None])
for n in range(900):
    x = rng.random() * W; m = COAST_IN + rng.random() * (COAST_OUT - COAST_IN)
    y = int(L - 1 - m)
    if not (0 <= y < L): continue
    if not top[y, int(x)] or h[y, int(x)] < H_LOW: continue
    big = n % 6 == 0
    put_cyst(x, m, 3 + rng.random() * 4 if big else 1 + rng.random() * 1.6, big)

# wrecks of the swallowed fleet wedged across the canyon floors, overgrown where they meet the walls
METAL_DIM = 0.75
CANYON_WRECKS = [('st_ship', 'A', 0.30, 1.0, 40, (0.6, 1), 0.1, False), ('st_hb_hull', 'A', 0.63, 0.34, -60, (0.55, 1, 0.3), 0.12, False),
                 ('st_bg_cruiser', 'B', 0.5, 0.42, 20, (0.5, -1), 0.1, True), ('st_wing', 'C2', 0.45, 1.0, 70, None, 0.15, False),
                 ('st_bg_cap_bow', 'G', 0.22, 0.6, -20, None, 0.05, False), ('st_carrier', 'G', 0.58, 0.24, 160, (0.45, 1, -0.2), 0.1, True),
                 ('st_ship', 'G', 0.82, 0.9, -130, (0.55, -1), 0.0, True), ('st_hb_hull', 'D', 0.4, 0.3, 100, (0.5, -1), 0.1, False)]
wreck_lamps = []
for k, (spr, rn, u, sc, ang, cut, holes, flip) in enumerate(CANYON_WRECKS):
    try:
        rgb, body, lamp = GY.ship_wreck(spr, sc, math.radians(ang), 500 + k, cut, holes, flip)
    except FileNotFoundError:
        continue
    nm, kind, S, ww = next(p for p in paths if p[0] == rn)
    px, pm = S[int(u * (len(S) - 1))]
    hh, wwid = body.shape; y0 = int(L - 1 - pm) - hh // 2; x0 = int(px) - wwid // 2
    for j in range(hh):
        y = y0 + j
        if not (0 <= y < L): continue
        for i_ in range(wwid):
            x = x0 + i_
            if not (0 <= x < W) or not body[j, i_]: continue
            # under the canyon walls the flesh has grown back over the hull
            if h[y, x] > H_FLOOR or face[y, x]: continue
            img[y, x] = rgb[j, i_] * METAL_DIM; alpha[y, x] = True
            if lamp[j, i_]: glow[y, x, :3] = (255, 180, 90); glow[y, x, 3] = 220; wreck_lamps.append((x, L - 1 - y))
    # a dark wet shadow round the hull on the floor
# a pass of grit over the land so nothing reads as flat colour
grit = (fbm(3, 1, 150) > 0.86) & alpha & ~foam
img[grit] *= 0.84

# ---------- wrecks half sunk in the sea, drawn live so they can bob ----------
SEA_W = [('st_ship', 1.1, 35, (0.62, 1), 0.08, False), ('st_hb_hull', 0.42, -50, (0.55, 1, 0.3), 0.1, False),
         ('st_bg_cruiser', 0.5, 140, (0.5, -1), 0.1, True), ('st_carrier', 0.3, -25, (0.4, 1, -0.2), 0.1, True)]
SEA_TINT = hexc('#1c3418')
sea_wrecks = []
for k, (spr, sc, ang, cut, holes, flip) in enumerate(SEA_W):
    try:
        rgb, body, lamp = GY.ship_wreck(spr, sc, math.radians(ang), 700 + k, cut, holes, flip)
    except FileNotFoundError:
        continue
    hh, ww = body.shape
    gy, gx = np.mgrid[0:hh, 0:ww].astype(np.float32)
    # the waterline: a wavy cut across the hull; below it the metal fades into the murk
    wl = hh * 0.55 + (gx - ww / 2) * math.sin(k * 1.3) * 0.4 + 2 * np.sin(gx * 0.4 + k)
    under = gy > wl
    depth = np.clip((gy - wl) / (hh * 0.35), 0, 1)
    col = rgb * METAL_DIM
    col[under] = col[under] * (1 - 0.75 * depth[under][:, None]) + SEA_TINT * 0.75 * depth[under][:, None]
    a = np.where(body, np.where(under, 255 * (1 - depth) ** 1.5, 255), 0)
    line = body & (np.abs(gy - wl) < 1.0)
    col[line] = FOAM2
    im = np.dstack([np.clip(col, 0, 255), a]).astype(np.uint8)
    Image.fromarray(im, 'RGBA').save(os.path.join(OUT, 's4_wreck%d.png' % k))
    lamps = [(round(float(x - ww / 2), 1), round(float(y - hh / 2), 1)) for y, x in zip(*np.nonzero(lamp & ~under))][:3]
    sea_wrecks.append({'k': 's4_wreck%d' % k, 'w': int(ww), 'h': int(hh), 'lamps': lamps})

# ---------- write the chunks ----------
man = json.load(open(os.path.join(OUT, 'manifest.json')))
if ANGLED:
    for c in range(NCH):
        y1 = L - c * CH; y0 = y1 - CH
        rgba = np.dstack([np.clip(img[y0:y1], 0, 255), alpha[y0:y1] * 255]).astype(np.uint8)
        rgba[alpha[y0:y1] == 0, :3] = 0
        Image.fromarray(rgba, 'RGBA').save(os.path.join(OUT, 's4t_%d.png' % c), optimize=True)
        Image.fromarray(np.clip(h[y0:y1], 0, 255).astype(np.uint8), 'L').save(os.path.join(OUT, 's4h_%d.png' % c), optimize=True)
        man['s4t_%d' % c] = {'w': W, 'h': CH}; man['s4h_%d' % c] = {'w': W, 'h': CH}
    json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1, sort_keys=True)
    print('flesh cliffs, angled:', NCH, 'chunks of tops and heights')
    sys.exit(0)
for c in range(NCH):
    y1 = L - c * CH; y0 = y1 - CH
    rgba = np.dstack([np.clip(img[y0:y1], 0, 255), alpha[y0:y1] * 255]).astype(np.uint8)
    Image.fromarray(rgba, 'RGBA').save(os.path.join(OUT, 's4m_%d.png' % c), optimize=True)
    g = glow[y0:y1]
    Image.fromarray(np.clip(g, 0, 255).astype(np.uint8), 'RGBA').save(os.path.join(OUT, 's4g_%d.png' % c), optimize=True)
    man['s4m_%d' % c] = {'w': W, 'h': CH}; man['s4g_%d' % c] = {'w': W, 'h': CH}
for s in sea_wrecks: man[s['k']] = {'w': s['w'], 'h': s['h']}
json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1, sort_keys=True)

# ---------- the map for gameplay ----------
# heights on a 4-unit grid, run-length coded per row from the start of the map: 0 sea, 1 river, 2 floor, 3 low, 4 high
code = np.select([h <= H_SEA + 0.5, h == H_RIV, h == H_FLOOR, h == H_LOW], [0, 1, 2, 3], 4).astype(np.int8)
G = 4; grid_rows = []
for gm in range(0, L, G):
    y = L - 1 - gm - G // 2
    row = code[y, G // 2::G]
    runs = []; cur = row[0]; n = 0
    def emit(v, n):
        while n > 26: runs.append('%dz' % v); n -= 26
        runs.append('%d%s' % (v, chr(96 + n)))
    for v in row:
        if v == cur: n += 1
        else: emit(cur, n); cur = v; n = 1
    emit(cur, n)
    grid_rows.append(''.join(runs))
# rivers for the live current: points every 6 units from source to mouth, half widths, where each meets the sea
rv = []
for nm, kind, S, ww in paths:
    if kind != 'river': continue
    idx = list(range(0, len(S), 3)) + [len(S) - 1]
    pts = [[round(float(S[i][0]), 1), round(float(S[i][1]), 1), round(float(ww[i]) * 0.36, 1)] for i in idx]
    # the mouth: the first point whose ground is sea or that leaves the map sideways
    mouth = None; fallh = 0
    for j, (x, m, _) in enumerate(pts):
        y = int(L - 1 - m)
        if 0 <= y < L and 0 <= x < W and (sea[y, int(x)] or fall[y, int(x)]): mouth = j; break
    if mouth is not None: fallh = round((H_RIV - H_SEA) * FACE_K)
    rv.append({'n': nm, 'p': pts, 'mouth': mouth, 'fall': fallh})
# spots for ground enemies: flat high ground away from cliff edges, and canyon floors beside the river
def flat(mask, r):
    k = mask.copy()
    for d in range(1, r + 1):
        k &= np.roll(mask, d, 0) & np.roll(mask, -d, 0) & np.roll(mask, d, 1) & np.roll(mask, -d, 1)
    return k
mesa_ok = flat(top & (h >= H_LOW) & ~vein, 12)
floor_ok = flat(floorm, 4)
def pick(mask, step, mlo, mhi, seed):
    r = np.random.default_rng(seed); out = []
    for m0 in range(mlo, mhi, step):
        cand = []
        for _ in range(60):
            m = m0 + r.random() * step; x = 30 + r.random() * (W - 60); y = int(L - 1 - m)
            if mask[y, int(x)]: cand.append((round(x), round(m)))
        out += cand[:4]
    return out
spots['mesa'] = pick(mesa_ok, 70, COAST_IN + 40, COAST_OUT - 30, 9)
spots['floor'] = pick(floor_ok, 70, COAST_IN + 40, COAST_OUT - 30, 10)
sw = [{'k': s['k'], 'lamps': s['lamps']} for s in sea_wrecks]
data = {'L': L, 'CH': CH, 'N': NCH, 'G': G, 'coastIn': COAST_IN, 'coastOut': COAST_OUT, 'grid': grid_rows, 'rivers': rv, 'spots': spots, 'seaWrecks': sw}
js = ('// Stage 4\'s map, made by tools/art/steel/flesh_cliffs.py with the s4m_ / s4g_ tiles. Do not edit by hand.\n'
      '// grid: heights every %d units along the flight, run-length coded across (digit = 0 sea 1 river 2 floor 3 low 4 high,\n'
      '// letter = run length a=1); rivers: [x, m, half width] from source to mouth; spots: [x, m] for ground enemies\n'
      'const S4MAP = %s;\n') % (G, json.dumps(data, separators=(',', ':')))
open(os.path.join(ROOT, 'src', 'game', '11d0-s4map.js'), 'w').write(js)
print('flesh cliffs:', NCH, 'chunks;', len(spots['mesa']), 'mesa spots;', len(spots['floor']), 'floor spots;', len(sea_wrecks), 'sea wrecks;', len(js) // 1024, 'KB map')
