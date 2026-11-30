# Stage 2's opening world as real pixel art: one game unit per pixel, a small fixed palette and ordered
# dithering, saved 2x nearest so it lines up with the other pixel layers.
#   python3 tools/art/fx/orbit_world.py            -> art/pixel/planet_px.png (800 x 1120, drawn at 400 x 560)
#   python3 tools/art/fx/orbit_world.py --preview  -> a still and an animated dogfight preview in the scratchpad
import os, sys, math, random
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'steel'))
from space import pnoise

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
W, H = 400, 560          # game units; drawn at x = -20
LIMB = 56                # top of the curve
R = 1100.0

def hx(s): s = s.lstrip('#'); return np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)], float)
RAMP = {
    'sea':   [hx(c) for c in ('03070f', '061023', '0a1a38', '102852', '183a6c')],
    'land':  [hx(c) for c in ('080f09', '0f1a0e', '172614', '22341b', '304624')],
    'coast': [hx(c) for c in ('1e2618', '343c26', '4e5036')],
    'blight':[hx(c) for c in ('12040a', '240913', '3a101f', '52182b', '6c2338')],
    'cloud': [hx(c) for c in ('1a2134', '2e384f', '4a5670', '6c7892', '929eb4')],
}
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0

def ramp_pick(ramp, b, yy, xx):
    n = len(ramp); th = BAYER[yy % 4, xx % 4]
    i = np.clip(np.floor(b * (n - 1) + th), 0, n - 1).astype(int)
    out = np.zeros(b.shape + (3,))
    for k in range(n): out[i == k] = ramp[k]
    return out

def world():
    yy, xx = np.mgrid[0:H, 0:W]
    cx, cy = W / 2, LIMB + R
    d = np.hypot(xx - cx, yy - cy); inside = d <= R
    z = np.sqrt(np.clip(R * R - (xx - cx) ** 2 - (yy - cy) ** 2, 0, None)) / R
    # surface texture coordinates squeezed toward the limb so the land lies on a curve
    TH, TW = 520, 640
    land = pnoise(TH, TW, 90, 21, 5); blt = pnoise(TH, TW, 70, 22, 4); cl = pnoise(TH, TW, 34, 23, 5)
    cl2 = pnoise(TH, TW, 12, 24, 3); vein = pnoise(TH, TW, 14, 25, 3)
    ty = (np.clip((yy - LIMB), 0, None) * 0.8 / (0.12 + z * 2.0)).astype(int) % TH
    tx = (((xx - cx) / R * 420 + TW / 2) % TW).astype(int)
    L = land[ty, tx]; B = blt[ty, tx]; C = 0.7 * cl[ty, tx] + 0.3 * cl2[ty, tx]
    # light from the upper left; the limb and the right side fall into night
    lit = 0.72 * np.clip(0.85 - (xx - cx) / W * 1.2, 0.08, 1.0) * np.clip(z * 4, 0.3, 1.0)
    img = np.zeros((H, W, 3))
    isLand = L > 0.62; coast = (L > 0.605) & ~isLand
    sea = ramp_pick(RAMP['sea'], np.clip(lit * 0.85 + (L - 0.5) * 0.6, 0, 1), yy, xx)
    lnd = ramp_pick(RAMP['land'], np.clip(lit * 0.8 + (L - 0.6) * 1.5, 0, 1), yy, xx)
    cst = ramp_pick(RAMP['coast'], np.clip(lit, 0, 1), yy, xx)
    img[:] = sea; img[isLand] = lnd[isLand]; img[coast] = cst[coast]
    # the hive's blight spreading over land and sea, with darker veins
    isB = B > 0.675
    vb = np.abs(vein[ty, tx] - 0.5) < 0.03
    bl = ramp_pick(RAMP['blight'], np.clip(lit * 0.75 + (B - 0.6) * 1.8 - vb * 0.35, 0, 1), yy, xx)
    img[isB] = bl[isB]
    edgeB = (B > 0.655) & ~isB
    img[edgeB] = img[edgeB] * 0.55 + RAMP['blight'][2] * 0.45
    # cloud shadows a few pixels below-right of the clouds, then the clouds
    isC = C > 0.6
    sh = np.zeros_like(isC); sh[3:, 2:] = isC[:-3, :-2]
    img[sh & ~isC] *= 0.6
    cb = np.clip(lit * 0.8 + (C - 0.6) * 2.5, 0, 1)
    cimg = ramp_pick(RAMP['cloud'], cb, yy, xx)
    thin = (C > 0.575) & ~isC
    img[isC] = cimg[isC]
    img[thin & (BAYER[yy % 4, xx % 4] > 0.5)] = RAMP['cloud'][1]
    # night side: city lights on land, fires in the blight
    rng = np.random.default_rng(7)
    rnd = rng.random((H, W))
    night = lit < 0.42
    cities = night & isLand & ~isC & (rnd < 0.012)
    img[cities] = hx('ffc860')
    fires = isB & ~isC & (rnd > 0.9985)
    img[fires] = hx('ff7a30')
    # haze thickening toward the horizon, dithered
    hzn = np.clip(1 - (yy - LIMB) / 70.0, 0, 1) * inside
    hm = BAYER[yy % 4, xx % 4] < hzn * 0.8
    img[hm] = img[hm] * 0.45 + hx('1e3c70') * 0.55
    # atmosphere: the inner glow along the limb, a bright one-pixel rim and a dithered haze above
    a = np.where(inside, 255, 0).astype(float)
    inner = inside & (R - d < 3.5)
    img[inner] = img[inner] * 0.4 + hx('5a9cf0') * 0.6
    rim = (d > R - 1.2) & (d <= R + 0.8)
    img[rim] = hx('b8deff'); a[rim] = 255
    hz = (d > R + 0.8) & (d < R + 9)
    hd = (d - R) / 9
    hzk = hz & (BAYER[yy % 4, xx % 4] > hd * 1.15)
    img[hzk] = hx('3c78d8'); a[hzk] = np.clip(200 - hd[hzk] * 160, 40, 255)
    rgba = np.dstack([np.clip(img, 0, 255), a]).astype(np.uint8)
    return Image.fromarray(rgba, 'RGBA')

# ---------------- preview: tiny dogfights over the surface ----------------
SHIP_F = ['..#..', '.###.', '#####', '..#..']          # a friendly delta, pointing up, scaled by depth
SHIP_H = ['#...#', '.###.', '.###.', '..#..']          # a hive fighter, forked
def rot_pts(rows, ang):
    pts = []
    h, w = len(rows), len(rows[0])
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            if ch == '#': pts.append((i - (w - 1) / 2, j - (h - 1) / 2))
    c, s = math.cos(ang), math.sin(ang)
    return [(x * c - y * s, x * s + y * c) for x, y in pts]

class Fight:
    def __init__(s, rnd, t0, limb_y, bottom):
        s.rnd = rnd; s.reset(t0, limb_y, bottom)
    def reset(s, t0, limb_y, bottom):
        r = s.rnd
        s.cy = r.uniform(limb_y + 12, bottom - 10); s.cx = r.uniform(14, 346)
        s.dep = (s.cy - limb_y) / (bottom - limb_y)                  # 0 at the horizon, 1 at the bottom
        s.rad = (9 + 14 * r.random()) * (0.4 + 0.8 * s.dep)
        s.sq = 0.35 + 0.25 * s.dep
        s.w = r.choice([-1, 1]) * r.uniform(1.6, 2.6); s.ph = r.uniform(0, 6.28)
        s.t0 = t0; s.kill = t0 + r.uniform(2.0, 5.0); s.boom = None; s.n = r.choice([2, 2, 3])
        s.lag = r.uniform(0.55, 0.9); s.trail = []
    def pos(s, t, k):
        a = s.ph + s.w * (t - s.t0) - k * s.lag
        return s.cx + math.cos(a) * s.rad, s.cy + math.sin(a) * s.rad * s.sq, a

def draw_px(img, x, y, c, a=1.0):
    x, y = int(round(x)), int(round(y))
    if 0 <= x < img.shape[1] and 0 <= y < img.shape[0]:
        img[y, x] = img[y, x] * (1 - a) + np.array(c, float) * a

def preview():
    S = os.environ.get('S', '/tmp/claude-0/-home-user/a9add708-c249-5f6e-8542-34356b815e88/scratchpad') + '/dogfight'
    os.makedirs(S, exist_ok=True)
    wp = np.array(world()).astype(float)
    SW, SH = 360, 640; top = 230
    rnd = random.Random(3)
    sky = np.zeros((SH, SW, 3)); sky[:] = hx('04050c')
    srng = np.random.default_rng(5)
    for _ in range(260):
        x, y = srng.integers(0, SW), srng.integers(0, SH); sky[y, x] = hx('dfe8ff') * srng.uniform(0.25, 0.9)
    base = sky.copy()
    pa = wp[..., 3:4] / 255
    reg = base[top:top + H, :, :]
    base[top:top + H] = reg * (1 - pa[: SH - top, 20:380]) + wp[: SH - top, 20:380, :3] * pa[: SH - top, 20:380]
    # the old world for comparison
    old = Image.open(os.path.join(ROOT, 'art', 'pixel', 'planet.png')).convert('RGBA').resize((400, 555), Image.BILINEAR)
    ob = sky.copy(); oa = np.array(old).astype(float); opa = oa[..., 3:4] / 255
    oh = min(555, SH - top)
    ob[top:top + oh] = ob[top:top + oh] * (1 - opa[:oh, 20:380]) + oa[:oh, 20:380, :3] * opa[:oh, 20:380]
    limb_y = top + LIMB + 6; bottom = SH - 4
    fights = [Fight(rnd, -rnd.uniform(0, 3), limb_y, bottom) for _ in range(18)]
    flak = []
    frames = []; FPS = 20; N = 100
    FR, HR, HD = hx('d8ecff'), hx('ff5a6a'), hx('6e1424')
    for f in range(N):
        t = f / FPS
        img = base.copy()
        # far ground flashes, as the game already has
        for i in range(5):
            ph = (t * 0.7 + i * 0.37) % 1
            if ph < 0.15:
                k = math.floor(t * 0.7 + i * 0.37)
                gx = (math.sin(k * 12.9 + i * 78.2) * 43758.5) % 1 * SW
                gy = limb_y + 20 + (math.sin(k * 3.1 + i * 5.7) * 9871.3) % 1 * (bottom - limb_y - 20)
                al = 1 - ph / 0.15
                for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
                    draw_px(img, gx + dx, gy + dy, hx('ffb060'), al * (1 if dx == dy == 0 else 0.5))
        for F in fights:
            if F.boom is None and t >= F.kill:
                x, y, _ = F.pos(t, 0); F.boom = (t, x, y, F.dep)
            if F.boom and t - F.boom[0] > 1.6:
                F.reset(t, limb_y, bottom)
            sc = 0.6 + 1.0 * F.dep
            for k in range(F.n):
                if F.boom and k == 0: continue                      # the one being chased is gone
                x, y, a = F.pos(t, k)
                # heading along the circle (screen space)
                vx = -math.sin(a) * F.w; vy = math.cos(a) * F.w * F.sq
                ang = math.atan2(vy, vx) + math.pi / 2
                # contrail: a few fading pixels behind
                for j in range(1, 16):
                    px, py, _ = F.pos(t - j * 0.03, k)
                    draw_px(img, px, py, hx('c8d4ea'), 0.6 * (1 - j / 16) * (0.6 + 0.4 * F.dep))
                col = HR if k == 0 else FR
                if sc < 0.75:
                    draw_px(img, x, y, col)
                    if sc > 0.6: draw_px(img, x - vx / abs(F.w) * 0.8, y - vy / abs(F.w) * 0.8, col, 0.6)
                else:
                    rows = SHIP_H if k == 0 else SHIP_F
                    for px, py in rot_pts(rows, ang):
                        draw_px(img, x + px * (sc - 0.35), y + py * (sc - 0.35), col)
                    draw_px(img, x, y, HD if k == 0 else hx('4aa8ff'))
                # tracers: the chasers fire short bursts at the one ahead
                if k > 0 and not F.boom and (t * 3 + k * 0.4 + F.ph) % 1 < 0.35:
                    tx, ty, _ = F.pos(t, k - 1)
                    for q in (0.3, 0.55, 0.8):
                        u = (q + t * 4) % 1
                        draw_px(img, x + (tx - x) * u, y + (ty - y) * u, hx('ffe27a'), 0.9)
                # the hive fighter shoots back now and then: red flecks
                if k == 0 and not F.boom and (t * 1.7 + F.ph) % 1 < 0.12:
                    draw_px(img, x + vx / abs(F.w) * 2, y + vy / abs(F.w) * 2, hx('ff7080'))
            if F.boom:
                bt = t - F.boom[0]; bx, by, dep = F.boom[1], F.boom[2], F.boom[3]
                s = 0.6 + 0.9 * dep
                if bt < 0.1:
                    for dx in range(-1, 2):
                        for dy in range(-1, 2):
                            if abs(dx) + abs(dy) < 2: draw_px(img, bx + dx, by + dy, hx('ffffff'))
                elif bt < 0.5:
                    rr = (1.5 + bt * 10) * s
                    core = max(0, 2.2 * s * (1 - bt * 2))
                    for dx in range(-3, 4):
                        for dy in range(-3, 4):
                            if dx * dx + dy * dy <= core * core: draw_px(img, bx + dx, by + dy, hx('ffd070') if dx * dx + dy * dy < core * core * 0.3 else hx('ff7a30'))
                    for i in range(14):
                        aa = i / 14 * 6.283
                        draw_px(img, bx + math.cos(aa) * rr, by + math.sin(aa) * rr * 0.8, hx('ffb040') if bt < 0.3 else hx('c0502a'), 1 - (bt - 0.1) / 0.4 * 0.6)
                    draw_px(img, bx, by, hx('fff0b0'), max(0, 1 - bt * 2.5))
                # smoke and falling debris
                if bt > 0.15:
                    for i in range(5):
                        r2 = random.Random(int(bx * 31 + by) + i)
                        ox = r2.uniform(-3, 3) * s; oy = r2.uniform(-2, 2) * s + bt * 2.5
                        draw_px(img, bx + ox, by + oy, hx('5a5866'), max(0, 0.7 - (bt - 0.15) * 0.5))
                    for i in range(3):
                        r2 = random.Random(int(bx * 7 + by) + i * 13)
                        draw_px(img, bx + r2.uniform(-1, 1) * bt * 6, by + bt * bt * 10 * s, hx('ff8040'), max(0, 1 - bt * 0.8))
        frames.append(Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)))
    crop = (0, 200, 360, 640)
    big = [fr.crop(crop).resize((720, 880), Image.NEAREST) for fr in frames]
    big[0].save(S + '/graft-stage2-dogfights.gif', save_all=True, append_images=big[1:], duration=1000 // FPS, loop=0, optimize=True)
    a = Image.fromarray(np.clip(ob, 0, 255).astype(np.uint8)).crop(crop).resize((720, 880), Image.NEAREST)
    b = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)).crop(crop).resize((720, 880), Image.NEAREST)
    comp = Image.new('RGB', (1460, 880), (20, 20, 26)); comp.paste(a, (0, 0)); comp.paste(b, (740, 0))
    comp.save(S + '/graft-stage2-world-compare.png')
    # a 4x close-up of the busiest patch, for detail
    frames[40].crop((90, 320, 270, 470)).resize((720, 600), Image.NEAREST).save(S + '/graft-stage2-dogfights-zoom.png')
    print('ok', S)

if __name__ == '__main__':
    if '--preview' in sys.argv: preview()
    else:
        import json
        im = world(); im.resize((W * 2, H * 2), Image.NEAREST).save(os.path.join(ROOT, 'art', 'pixel', 'planet_px.png'))
        mp = os.path.join(ROOT, 'art', 'pixel', 'manifest.json'); man = json.load(open(mp))
        man['planet_px'] = {'w': W, 'h': H}; json.dump(man, open(mp, 'w'), indent=1, sort_keys=True); print('saved')
