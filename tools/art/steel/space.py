# v26 backdrops for the stages above the sky, each as seamless 360 x 640 tiles (720 x 1280 pixels) plus props.
#   space_far:   Stage 2, high orbit. Black space, three depths of stars, a faint violet and teal nebula (slow)
#   space_near:  drifting hive debris: shattered carapace rock with veins, along both edges (fast, transparent)
#   space_glow:  the veins of space_near alone, pulsed additively by the game
#   planet:      the world you climbed out of, its curve seen from orbit, with the blue rim of its air
#   sun_far:     Stage 3, the face of a dying red star: granules, dark filaments and hot cracks (slow)
#   sun_near:    the hive's comb nest drifting between you and the star, dark against its light (fast)
#   sun_glow:    the comb's lit cells
#   vein_far:    Stage 4, the inside of the hive's heart: arterial walls under a red tide of cells (slow)
#   vein_near:   muscle and sinew along both edges, with the steel of old grafts grown through it (fast)
#   vein_glow:   the near layer's open vessels
#   python3 tools/art/steel/space.py
import json, math, os, sys, random
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from steellib import RAMPS, bez, blade, ell, hx
from hull import Plates, spine_plates
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT = os.path.join(ROOT, 'art', 'pixel')
F = RAMPS['flesh']

def pnoise(h, w, scale, seed, octaves=4):
    """Periodic fractal noise in 0..1: white noise low-passed in the frequency domain, so it tiles both ways."""
    rng = np.random.default_rng(seed); out = np.zeros((h, w)); amp = 1.0; tot = 0
    fy = np.fft.fftfreq(h)[:, None]; fx = np.fft.fftfreq(w)[None, :]
    for o in range(octaves):
        s = scale / (2 ** o)
        n = rng.standard_normal((h, w))
        g = np.exp(-((fy * s) ** 2 + (fx * s) ** 2) * 2)
        f = np.real(np.fft.ifft2(np.fft.fft2(n) * g))
        f = (f - f.mean()) / (f.std() + 1e-9)
        out += f * amp; tot += amp; amp *= 0.5
    out /= tot
    return np.clip(0.5 + out * 0.28, 0, 1)

def posterize(a, step=6): return np.round(a / step) * step

def stars(img, rng, n, bright, big=0):
    W, H = img.shape[1], img.shape[0]
    for _ in range(n):
        x, y = rng.integers(0, W), rng.integers(0, H)
        tint = rng.choice([(255, 255, 255), (200, 220, 255), (255, 230, 200), (255, 200, 220)])
        c = np.array(tint) * bright * rng.uniform(0.5, 1)
        img[y, x] = np.maximum(img[y, x], c)
    for _ in range(big):
        x, y = rng.integers(2, W - 2), rng.integers(2, H - 2)
        c = np.array([235, 240, 255]) * rng.uniform(0.7, 1)
        img[y, x] = c
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): img[(y + dy) % H, (x + dx) % W] = np.maximum(img[(y + dy) % H, (x + dx) % W], c * 0.55)

# ---------------- Stage 2: orbit ----------------
def space_far():
    W, T = 360, 640; rng = np.random.default_rng(26)
    a = np.zeros((T, W, 3))
    a[:] = (4, 5, 12)
    n1 = pnoise(T, W, 90, 1); n2 = pnoise(T, W, 60, 2); n3 = pnoise(T, W, 24, 3, 3)
    neb = np.clip((n1 - 0.52) * 3.2, 0, 1) ** 1.6
    neb2 = np.clip((n2 - 0.55) * 3.0, 0, 1) ** 1.8
    dust = np.clip((n3 - 0.5) * 2, 0, 1)
    a += neb[..., None] * np.array([46, 18, 70]) * (0.6 + 0.6 * dust[..., None])
    a += neb2[..., None] * np.array([10, 40, 52]) * (0.6 + 0.6 * dust[..., None])
    # dark lanes cut through the glow
    lanes = np.clip((pnoise(T, W, 40, 4) - 0.6) * 4, 0, 1)
    a *= (1 - 0.6 * lanes[..., None])
    a = posterize(a, 4)
    stars(a, rng, 900, 0.35); stars(a, rng, 260, 0.7); stars(a, rng, 60, 1.0, big=14)
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert('RGBA').resize((W * 2, T * 2), Image.NEAREST)
    return im

def rock(P, cx, cy, r, rnd, lv=2, veins=True):
    """An irregular shard of hive carapace: a jagged outline, facets inside it, and a vein or two."""
    n = rnd.randint(7, 10); pts = []
    a0 = rnd.uniform(0, 6.28)
    for i in range(n):
        a = a0 + i * 2 * math.pi / n + rnd.uniform(-0.2, 0.2); rr = r * rnd.uniform(0.62, 1.0)
        pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr * 0.8))
    P.p(pts, 'steel', lv)
    # facets: shrink toward a point up and left of centre, so the lit face reads
    for k, s in ((1, 0.68), (2, 0.38)):
        fx, fy = cx - r * 0.18, cy - r * 0.2
        P.p([(fx + (x - fx) * s + rnd.uniform(-1, 1), fy + (y - fy) * s + rnd.uniform(-1, 1)) for x, y in pts], 'steel', lv + k + 1)
    if veins:
        for _ in range(rnd.randint(1, 2)):
            a = rnd.uniform(0, 6.28); b = a + rnd.uniform(1.6, 3.0)
            p0 = (cx + math.cos(a) * r * 0.6, cy + math.sin(a) * r * 0.5); p2 = (cx + math.cos(b) * r * 0.6, cy + math.sin(b) * r * 0.5)
            P.line(bez(p0, (cx + rnd.uniform(-4, 4), cy + rnd.uniform(-4, 4)), p2, 8), F[3], F[5])
        P.dot(cx + rnd.uniform(-r * 0.3, r * 0.3), cy + rnd.uniform(-r * 0.3, r * 0.3), F[4], F[5], 1.5)

def space_near():
    W, T = 720, 1280; rnd = random.Random(31)
    P = Plates(W, T, 160)
    # drifts of debris along both edges, the big pieces at the very edge, small ones scattered further in
    for side in (-1, 1):
        x0 = 0 if side < 0 else W
        for k in range(9):
            y = k * T / 9 + rnd.uniform(-30, 30)
            r = rnd.uniform(38, 70)
            rock(P, x0 - side * rnd.uniform(-6, 40), y, r, rnd, 1)
            for j in range(rnd.randint(1, 3)):
                rock(P, x0 - side * rnd.uniform(60, 150), y + rnd.uniform(-60, 60), rnd.uniform(8, 20), rnd, 2, veins=j == 0)
    # a few loose chips out in the open
    for i in range(10):
        rock(P, rnd.uniform(180, 540), rnd.uniform(0, T), rnd.uniform(3, 7), rnd, 3, veins=False)
    im, glow = P.render()
    return im, glow

def planet():
    # the top of a world seen from orbit: a 720 x 1000 limb, tall enough to fill the screen below the curve.
    # Sea and cloud below the edge, the blue line of the air above it, and hive-red blight spreading across the sea.
    W, H = 720, 1000; R = 1500.0; cx, cy = W / 2, 150 + R
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float64)
    d = np.hypot(xx - cx, yy - cy)
    inside = d <= R
    z = np.sqrt(np.clip(R * R - (xx - cx) ** 2 - (yy - cy) ** 2, 0, None)) / R        # 0 at the limb, up toward 1
    # texture coordinates that squeeze toward the limb, so the clouds read as lying on a curve
    u = (xx - cx) / R; v = np.clip((d - (R - 300)) / 300, 0, 1)
    tex_h, tex_w = 420, 720
    cl = pnoise(tex_h, tex_w, 34, 7, 5); bl = pnoise(tex_h, tex_w, 70, 8, 4); land = pnoise(tex_h, tex_w, 110, 9, 4)
    ty = np.clip((1 - v) * 0.0 + (yy - 150) * 1.6 / (0.25 + z * 2.2), 0, tex_h - 1).astype(int) % tex_h
    tx = ((u * 900 + 360) % tex_w).astype(int)
    c = np.zeros((H, W, 3))
    sea = np.array([14, 34, 74]); deep = np.array([6, 16, 40]); green = np.array([34, 46, 34])
    L = land[ty, tx]
    c[:] = deep + (sea - deep) * np.clip(z * 3, 0, 1)[..., None]
    c = np.where((L > 0.64)[..., None], green * (0.6 + 0.8 * np.clip(z * 3, 0, 1))[..., None], c)
    # the blight: the hive's red stain on the land and sea
    B = np.clip((bl[ty, tx] - 0.55) * 4, 0, 1)
    c = c * (1 - 0.7 * B[..., None]) + np.array([96, 18, 36]) * 0.7 * B[..., None]
    C = np.clip((cl[ty, tx] - 0.47) * 3.2, 0, 1)
    c = c * (1 - C[..., None]) + np.array([170, 180, 196]) * C[..., None] * (0.5 + 0.5 * np.clip(z * 2.5, 0, 1))[..., None]
    # light from the upper left; the limb darkens
    shade = 0.55 + 0.45 * np.clip(-(xx - cx) / W * 1.2 + 0.5, 0, 1)
    c *= (0.35 + 0.65 * np.clip(z * 5, 0, 1))[..., None] * shade[..., None]
    a = np.zeros((H, W, 4)); a[..., :3] = c; a[..., 3] = np.where(inside, 255, 0)
    # the air: a thin bright rim and a soft blue haze over and outside the limb
    rim = np.exp(-((d - R) / 5.0) ** 2); haze = np.exp(-np.clip(d - R, 0, None) / 26.0) * (d > R - 2)
    inner = np.exp(-np.clip(R - d, 0, None) / 16.0) * inside
    air = np.array([110, 170, 255])
    a[..., :3] = a[..., :3] * (1 - 0.6 * inner[..., None]) + air * (0.6 * inner + 0.9 * rim)[..., None]
    outa = np.clip(haze * 200 + rim * 255, 0, 255)
    a[..., 3] = np.where(inside, 255, outa)
    a[..., :3] = np.where(inside[..., None], a[..., :3], air * 0.9)
    a[..., :3] = posterize(a[..., :3], 6)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')

# ---------------- Stage 3: the corona ----------------
def sun_far():
    W, T = 360, 640; rng = np.random.default_rng(33)
    g = pnoise(T, W, 13, 11, 3); g2 = pnoise(T, W, 30, 12, 4); fil = pnoise(T, W, 46, 13, 3); cr = pnoise(T, W, 16, 14, 3)
    heat = 0.55 * g + 0.45 * g2
    a = np.zeros((T, W, 3))
    ramp = np.array([[40, 6, 4], [92, 16, 6], [150, 40, 10], [200, 80, 18], [240, 140, 40], [255, 214, 120]], float)
    idx = np.clip(heat * 1.25 - 0.12, 0, 0.999) * (len(ramp) - 1)
    i0 = idx.astype(int); fr = (idx - i0)[..., None]
    a = ramp[i0] * (1 - fr) + ramp[np.minimum(i0 + 1, len(ramp) - 1)] * fr
    # granule cells: darken the lanes between them
    cells = np.abs(g - 0.5) < 0.035
    a[cells] *= 0.6
    # dark filaments snaking across
    f = np.exp(-((fil - 0.5) / 0.018) ** 2)
    a *= (1 - 0.75 * f[..., None])
    # hot cracks
    k = np.exp(-((cr - 0.5) / 0.01) ** 2) * np.clip((g2 - 0.45) * 4, 0, 1)
    a += k[..., None] * np.array([120, 90, 40])
    a = a * 0.5 + np.array([6, 0, 0])   # keep it down so bullets read on top
    a = posterize(a, 6)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert('RGBA').resize((W * 2, T * 2), Image.NEAREST)

def comb(P, cx, cy, r, rnd, n=7):
    """A chunk of hive comb: hexagonal cells of carapace, some lit from inside."""
    lit = []
    for q in range(-3, 4):
        for s in range(-3, 4):
            x = cx + (q + s * 0.5) * r * 1.74; y = cy + s * r * 1.5
            if math.hypot(x - cx, (y - cy) * 1.1) > r * n * 0.55 + rnd.uniform(-r, r): continue
            hexp = [(x + r * math.cos(a), y + r * math.sin(a)) for a in [math.pi / 6 + i * math.pi / 3 for i in range(6)]]
            P.p(hexp, 'steel', 1 + rnd.randint(0, 1))
            inner = [(x + r * 0.62 * math.cos(a), y + r * 0.62 * math.sin(a)) for a in [math.pi / 6 + i * math.pi / 3 for i in range(6)]]
            if rnd.random() < 0.35: P.p(inner, 'flesh', 3, rim=False); lit.append((x, y))
            else: P.p(inner, 'gun', 1, rim=False)
    for x, y in lit: P.dot(x, y, F[5], F[6], 2)

def sun_near():
    W, T = 720, 1280; rnd = random.Random(37)
    P = Plates(W, T, 160)
    for side in (-1, 1):
        x0 = 0 if side < 0 else W
        for k in range(5):
            y = k * T / 5 + rnd.uniform(-40, 40) + (0 if side < 0 else 128)
            comb(P, x0 - side * rnd.uniform(10, 50), y, rnd.uniform(10, 14), rnd)
            # strands of hive silk trailing in toward the middle
            for j in range(2):
                sy = y + rnd.uniform(-50, 50)
                pts = bez((x0 - side * 40, sy), (x0 - side * rnd.uniform(120, 200), sy + rnd.uniform(-40, 40)), (x0 - side * rnd.uniform(200, 300), sy + rnd.uniform(40, 120)), 16)
                P.line(pts, (70, 40, 34), (150, 60, 30), 1)
    im, glow = P.render()
    return im, glow

# ---------------- Stage 4: the heart ----------------
def vein_far():
    W, T = 360, 640; rng = np.random.default_rng(44)
    n1 = pnoise(T, W, 26, 21, 4); n2 = pnoise(T, W, 8, 22, 3); n3 = pnoise(T, W, 60, 23, 3)
    a = np.zeros((T, W, 3)); a[:] = (16, 3, 6)
    # the arterial wall: folds of tissue, ridged
    ridge = np.abs(np.sin(n1 * 26)) ** 3
    a += ridge[..., None] * np.array([70, 12, 20])
    a += np.clip((n3 - 0.5) * 2, 0, 1)[..., None] * np.array([50, 10, 16])
    # capillaries: thin bright lines on the iso-contours of the fine noise
    cap = np.exp(-((n2 - 0.5) / 0.012) ** 2)
    a += cap[..., None] * np.array([90, 20, 28])
    a *= 0.7
    a = posterize(a, 5)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert('RGBA').resize((W * 2, T * 2), Image.NEAREST)

def vein_near():
    W, T = 720, 1280; rnd = random.Random(47)
    P = Plates(W, T, 160)
    for side, x0, ph in ((-1, 0, 0), (1, W, 160)):
        sx = lambda d: x0 - side * d
        # muscle bands bulging in from the wall
        for k in range(8):
            y = k * T / 8 + ph + rnd.uniform(-14, 14); reach = rnd.uniform(70, 130)
            body = bez((sx(0), y - 46), (sx(reach * 1.25), y - 10), (sx(reach * 0.9), y + 18), 12) + bez((sx(reach * 0.9), y + 18), (sx(reach * 0.5), y + 50), (sx(0), y + 54), 10)[1:]
            P.p(body, 'flesh', 1, rim=False)
            P.p([(sx(0) + (x - sx(0)) * 0.78, y + (yy - y) * 0.8) for x, yy in body], 'flesh', 2, rim=False)
            for j in range(4):
                fy = y - 30 + j * 18
                P.line(bez((sx(4), fy), (sx(reach * 0.6), fy + 6), (sx(reach * 0.85), fy + 14), 8), F[3])
            # old grafts: steel spurs grown through the muscle
            if rnd.random() < 0.6:
                by = y + rnd.uniform(-20, 20)
                P.p(blade((sx(10), by - 6), (sx(10), by + 6), (sx(reach + rnd.uniform(20, 50)), by + rnd.uniform(-14, 14)), (sx(reach * 0.6), by - 10), (sx(reach * 0.6), by + 10), 8), 'steel', 4)
        # an artery running down the wall
        vein = [(sx(30 + 10 * math.sin(i * 0.06 + ph)), i * 8) for i in range(T // 8 + 2)]
        P.line(vein, F[3], F[5], 3)
        for i in range(10):
            P.dot(sx(rnd.uniform(14, 60)), i * T / 10 + rnd.uniform(0, 40), F[4], F[6], 2)
    im, glow = P.render()
    return im, glow

def glowify(g, k=2.4, blur=2):
    gg = g.filter(ImageFilter.GaussianBlur(blur)); a = np.array(gg).astype(np.float32); a[..., 3] = np.minimum(255, a[..., 3] * k)
    return Image.fromarray(a.astype(np.uint8))

def main():
    man_add = {}
    space_far().save(os.path.join(OUT, 'space_far.png'))
    n, g = space_near(); n.save(os.path.join(OUT, 'space_near.png')); glowify(g).save(os.path.join(OUT, 'space_glow.png'))
    p = planet(); p.save(os.path.join(OUT, 'planet.png'))
    sun_far().save(os.path.join(OUT, 'sun_far.png'))
    n, g = sun_near(); n.save(os.path.join(OUT, 'sun_near.png')); glowify(g, 3).save(os.path.join(OUT, 'sun_glow.png'))
    vein_far().save(os.path.join(OUT, 'vein_far.png'))
    n, g = vein_near(); n.save(os.path.join(OUT, 'vein_near.png')); glowify(g, 2.6).save(os.path.join(OUT, 'vein_glow.png'))
    for k in ('space_far', 'space_near', 'space_glow', 'sun_far', 'sun_near', 'sun_glow', 'vein_far', 'vein_near', 'vein_glow'): man_add[k] = {'w': 360, 'h': 640}
    man_add['planet'] = {'w': 360, 'h': 500}
    mp = os.path.join(OUT, 'manifest.json'); man = json.load(open(mp)); man.update(man_add)
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
    print('space tiles written')
if __name__ == '__main__': main()
