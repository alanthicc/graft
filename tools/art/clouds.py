"""Fluffy pixel cumulus for the Stage 1 sky: sky_far.png (a dim deck far below) and sky_near.png (big bright
clouds close under the ship). Each cloud is a cluster of round puffs with smaller billows on their rims, built
as a height field, lit from the upper left, banded into a few tones with an ordered dither, and given a soft
shadow cast down-right. Puffs wrap at the edges, so each 360x640 tile scrolls seamlessly.
Run: python3 tools/art/clouds.py   (tools/art/pixelize.py calls it too)"""
import os, numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = os.path.join(ROOT, 'art', 'pixel')
PXS = 2
W, H = 360 * PXS, 640 * PXS
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
YY, XX = np.mgrid[0:H, 0:W]
B = BAYER[YY % 4, XX % 4]
hexrgb = lambda h: [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]

def puffs_for(rng, cx, cy, R, flat):
    """one cumulus: a few big domes along a soft ellipse, then rings of smaller billows on their rims"""
    out = []
    n = rng.integers(4, 8)
    for i in range(n):
        a = rng.uniform(0, 2 * np.pi); d = rng.uniform(0, 1) ** 0.7 * R * 0.75
        x, y = cx + np.cos(a) * d * 1.35, cy + np.sin(a) * d * flat
        r = R * rng.uniform(0.42, 0.62) * (1 - 0.35 * d / R)
        out.append((x, y, r, R * 0.25 * (1 - d / R)))
    big = list(out)
    mid = []
    for (x, y, r, z) in big:
        for k in range(rng.integers(7, 12)):
            a = rng.uniform(0, 2 * np.pi); rr = r * rng.uniform(0.26, 0.42); d = r * rng.uniform(0.7, 0.92)
            mid.append((x + np.cos(a) * d, y + np.sin(a) * d, rr, z * 0.5 + r * 0.2))
        for k in range(rng.integers(2, 5)):                                # billows bulging out of the dome's top
            a = rng.uniform(0, 2 * np.pi); d = r * rng.uniform(0.2, 0.75); rr = r * rng.uniform(0.38, 0.55)
            surf = z + 0.6 * np.sqrt(max(r * r - d * d, 0))
            mid.append((x + np.cos(a) * d, y + np.sin(a) * d, rr, surf - 0.6 * rr * 0.6))
    out += mid
    for (x, y, r, z) in mid:                                           # small tufts on the billows' rims
        for k in range(rng.integers(1, 4)):
            a = rng.uniform(0, 2 * np.pi); rr = r * rng.uniform(0.3, 0.5)
            out.append((x + np.cos(a) * r * 0.9, y + np.sin(a) * r * 0.9, rr, z * 0.6))
    return out

def height(puffs):
    P = 220
    Hf = np.full((H + 2 * P, W + 2 * P), -1e9, np.float32)
    for (x, y, r, z) in puffs:
        x0, x1 = int(x - r) - 1, int(x + r) + 2; y0, y1 = int(y - r) - 1, int(y + r) + 2
        xs, ys = np.arange(x0, x1), np.arange(y0, y1)
        d2 = (xs[None] - x) ** 2 + (ys[:, None] - y) ** 2
        h = np.where(d2 < r * r, z + 0.6 * np.sqrt(np.maximum(r * r - d2, 0)), -1e9)
        sl = Hf[y0 + P:y1 + P, x0 + P:x1 + P]
        np.maximum(sl, h[:sl.shape[0], :sl.shape[1]], out=sl)
    core = Hf[P:P + H, P:P + W].copy()
    # fold the padding back over the opposite edges so the tile wraps
    for dy, sy in ((0, slice(P + H, P + H + P)), (H - P, slice(0, P))):
        np.maximum(core[dy:dy + P], Hf[sy, P:P + W], out=core[dy:dy + P])
    for dx, sx in ((0, slice(P + W, P + W + P)), (W - P, slice(0, P))):
        np.maximum(core[:, dx:dx + P], Hf[P:P + H, sx], out=core[:, dx:dx + P])
    return core

def fbm(rng, cx, cy):
    out = np.zeros((H, W), np.float32); amp = 0.55
    for k in range(4):
        g = rng.random((cy, cx)); g3 = np.tile(g, (3, 3))
        big = np.asarray(Image.fromarray((g3 * 255).astype(np.uint8)).resize((W * 3, H * 3), Image.BICUBIC)).astype(np.float32) / 255
        out += big[H:2 * H, W:2 * W] * amp; amp *= 0.5; cx *= 2; cy *= 2
    return out / 1.03

def blur(a, r):
    k = np.ones(2 * r + 1) / (2 * r + 1)
    a = np.apply_along_axis(lambda m: np.convolve(np.concatenate([m[-r:], m, m[:r]]), k, 'valid'), 0, a)
    return np.apply_along_axis(lambda m: np.convolve(np.concatenate([m[-r:], m, m[:r]]), k, 'valid'), 1, a)

def layer(name, seed, count, Rr, flat, tones, shadow, rim):
    rng = np.random.default_rng(seed)
    puffs = []
    # spread clouds on a jittered grid so the sky has gaps between them
    gx, gy = count
    for j in range(gy):
        for i in range(gx):
            if rng.random() < 0.18: continue
            cx = (i + rng.uniform(0.15, 0.85)) * W / gx; cy = (j + rng.uniform(0.15, 0.85)) * H / gy
            puffs += puffs_for(rng, cx, cy, rng.uniform(*Rr) * PXS, flat)
    Hm = height(puffs)
    Hm = Hm + (fbm(rng, 4, 7) - 0.5) * 10 * PXS * (Hm > -1e8)        # lumpy, so no dome is a perfect sphere
    m = Hm > 0
    Hc = np.where(m, Hm, 0)
    gy_, gx_ = np.gradient(blur(Hc, 3))
    nz = 2.8
    L = np.array([-0.55, -0.65, 0.52]); L /= np.linalg.norm(L)
    nrm = np.sqrt(gx_ ** 2 + gy_ ** 2 + nz * nz)
    lam = np.clip((-gx_ * L[0] - gy_ * L[1] + nz * L[2]) / nrm, 0, 1)
    ao = np.clip((blur(Hc, 7) - Hc) / 34, 0, 1)                      # crevices between puffs go darker
    top = np.clip(Hc / (Hc.max() + 1e-6), 0, 1)
    v = np.clip(-0.2 + lam * 1.1 + top * 0.3 - ao * 0.7, 0, 0.999)
    c = np.array([hexrgb(t) for t in tones], np.float32)
    f = v * (len(c) - 1); i0 = np.floor(f).astype(int)
    idx = np.clip(i0 + ((f - i0) > B), 0, len(c) - 1)
    img = np.zeros((H, W, 4), np.float32)
    img[..., :3] = c[idx]; img[..., 3] = m
    # a bright sunlit rim on the upper-left edges
    ul = m & ~np.roll(np.roll(m, PXS, 0), PXS, 1)
    img[ul & (lam > 0.55), :3] = hexrgb(rim)
    # a dark outline under the lower-right edges
    lr = m & ~np.roll(np.roll(m, -1, 0), -1, 1)
    img[lr, :3] = c[0] * 0.85
    # soft cast shadow, down and to the right, onto whatever is underneath
    if shadow:
        sh = np.roll(np.roll(m, 7 * PXS, 0), 5 * PXS, 1) & ~m
        dith = B < 0.5
        img[sh & dith] = hexrgb(shadow) + [0.55]
        img[sh & ~dith] = hexrgb(shadow) + [0.4]
    q = Image.fromarray((np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA')
    q.quantize(colors=64, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(os.path.join(OUT, name + '.png'), optimize=True)

def wnoise(rng, cx, cy, octaves=4, gain=0.5):
    """seamless fbm stretched along y: cx cells across, cy cells down (few cells down = long streaks)"""
    out = np.zeros((H, W), np.float32); amp, tot = 1.0, 0.0
    for k in range(octaves):
        g = rng.random((cy, cx)); g3 = np.tile(g, (3, 3))
        big = np.asarray(Image.fromarray((g3 * 255).astype(np.uint8)).resize((W * 3, H * 3), Image.BICUBIC)).astype(np.float32) / 255
        out += big[H:2 * H, W:2 * W] * amp; tot += amp; amp *= gain; cx *= 2; cy *= 2
    return out / tot

def wisps(name, seed, count, Lr, Wr, tones, amax, ang):
    """long, stretched-out wisps of cloud lying across the sky (ang degrees from horizontal): each is a few soft
    ribbons that swell in the middle and fade to feathery tails, combed with fine lengthwise striations; kept dim
    so seeds and bullets stay readable over them"""
    rng = np.random.default_rng(seed)
    D = np.zeros((H, W), np.float32)
    for k in range(count):
        x0, y0 = rng.uniform(0, W), rng.uniform(0, H)
        L = rng.uniform(*Lr) * PXS; a = np.radians(ang + rng.uniform(-6, 6)); bend = rng.uniform(-10, 10) * PXS
        d = np.array([np.cos(a), np.sin(a)]); n = np.array([-d[1], d[0]])
        for r in range(rng.integers(3, 7)):                            # a few ribbons side by side
            off = rng.uniform(-14, 14) * PXS; sl = rng.uniform(-0.2, 0.2) * L
            Lr_ = L * rng.uniform(0.5, 1.0); wmax = rng.uniform(*Wr) * PXS; amp = rng.uniform(0.5, 1.0)
            cx, cy = x0 + d[0] * sl + n[0] * off, y0 + d[1] * sl + n[1] * off
            R = Lr_ / 2 + wmax * 3 + abs(bend)
            xs = np.arange(int(cx - R), int(cx + R)); ys = np.arange(int(cy - R * abs(d[1]) - wmax * 4 - abs(bend)), int(cy + R * abs(d[1]) + wmax * 4 + abs(bend)))
            X, Y = np.meshgrid(xs, ys)
            along = (X - cx) * d[0] + (Y - cy) * d[1]; u = np.clip(along / Lr_ + 0.5, 0, 1)
            inside = (along > -Lr_ / 2) & (along < Lr_ / 2)
            across = (X - cx) * n[0] + (Y - cy) * n[1] - bend * np.sin(np.pi * u)
            w = wmax * np.sin(np.pi * u) ** 0.5 + PXS * 0.5
            prof = np.where(inside, np.exp(-(across / w) ** 2) * np.sin(np.pi * u) ** 1.6 * amp, 0)
            np.add.at(D, (Y % H, X % W), prof)
    vert = abs(np.sin(np.radians(ang))) > 0.7
    comb = wnoise(rng, 60, 3, 3, 0.6) if vert else wnoise(rng, 2, 60, 3, 0.6)   # lengthwise striations
    fray = wnoise(rng, 8, 14, 3, 0.5)
    D = D * (0.25 + 1.1 * comb ** 1.3) * (0.6 + 0.6 * fray)
    al = np.clip((D - 0.1) / 0.75, 0, 1)
    lit = np.clip(al - np.roll(np.roll(al, 3 * PXS, 0), 2 * PXS, 1), -1, 1)
    v = np.clip(al * 0.85 + lit * 1.2, 0, 0.999)
    c = np.array([hexrgb(t) for t in tones], np.float32)
    f = v * (len(c) - 1); i0 = np.floor(f).astype(int)
    idx = np.clip(i0 + ((f - i0) > B), 0, len(c) - 1)
    A = np.floor(np.clip(al ** 0.8 * amax * 4 + B * 0.999, 0, 4)) / 4
    img = np.zeros((H, W, 4), np.float32)
    img[..., :3] = c[idx]; img[..., 3] = A
    q = Image.fromarray((np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA')
    q.quantize(colors=64, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(os.path.join(OUT, name + '.png'), optimize=True)

def main(style='wisps'):   # wisps run at the angle given: near-vertical since v23
    if style == 'puffs':
        layer('sky_far', 11, (4, 7), (26, 40), 0.75, ('162c52', '1d3a68', '27507f', '33639a', '4675ab'), '081428', '5a88bd')
        layer('sky_near', 23, (2, 5), (44, 66), 0.72, ('3a5f96', '5a83bb', '82a9d8', 'b2d2f0', 'e4f2fd'), '0a1830', 'ffffff')
    else:
        # v23: the clouds tower and stream down the screen, like the ship is diving through a battle's smoke
        wisps('sky_far', 5, 26, (220, 420), (4, 9), ('172f57', '1e3c69', '27497a', '33598c'), 0.8, 86)
        wisps('sky_near', 9, 12, (360, 620), (7, 15), ('25466f', '305a88', '3d6a9c', '4e7cae'), 0.62, 94)
    # Dec 12 (Pat, sky speed test "New"): the streaks run twice as long. Each tile is re-sampled at art size (one
    # art pixel = 2x2 screen pixels), stretched down the screen and snapped back to its own colours, so it stays on
    # the grid and still repeats top to bottom (now every 1280 game units).
    for k in ('sky_far', 'sky_near'): stretch_tile(k, STRETCH)
    print('clouds:', style)

STRETCH = 2
def stretch_tile(name, f):                                              # run once on the finished tiles: python3 -c 'import clouds as c; [c.stretch_tile(k, c.STRETCH) for k in ("sky_far","sky_near")]'
    path = os.path.join(OUT, name + '.png')
    a = np.array(Image.open(path).convert('RGBA'))[::PXS, ::PXS]
    h = a.shape[0]; Hn = int(h * f)
    pal = np.unique(a.reshape(-1, 4), axis=0).astype(np.float32)
    pre = a.astype(np.float32); pre[..., :3] *= pre[..., 3:] / 255
    ys = (np.arange(Hn) + 0.5) / f - 0.5; y0 = np.floor(ys).astype(int); t = (ys - y0)[:, None, None]
    C = pre[y0 % h] * (1 - t) + pre[(y0 + 1) % h] * t
    al = C[..., 3:]; C = np.concatenate([np.where(al > 0, C[..., :3] * 255 / np.maximum(al, 1e-6), 0), al], -1)
    out = np.empty(C.shape[:2] + (4,), np.uint8)
    for r in range(0, Hn, 64):                                         # nearest of the tile's own colours, alpha weighted
        d = ((C[r:r + 64, :, None, :] - pal[None, None]) ** 2 * np.array([1, 1, 1, 2.0], np.float32)).sum(-1)
        out[r:r + 64] = pal[d.argmin(-1)].astype(np.uint8)
    Image.fromarray(out, 'RGBA').resize((out.shape[1] * PXS, Hn * PXS), Image.NEAREST).save(path, optimize=True)

if __name__ == '__main__':
    main()
