# The storm High Orbit races over after the Ossuary (Pat, Dec 27: "a fast stretch ... speeding past it while fighting").
# Bakes one patch of cloud that repeats both ways, 1024 x 1024: red = height, green = the sun on it, blue = how open it is to the sky;
# and the cities under it, 512 x 512, laid out from the planet's own painted lights (bio_pl_00). scripts/skim.gd flies over them.
# Run from the repository's top folder: python3 tools/godot/storm_deck.py
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

N = 1024
Y, X = np.mgrid[0:N, 0:N].astype(np.float32)

def noise(seed, lo, hi, beta, size=N):
    r = np.random.default_rng(seed)
    f = np.fft.rfft2(r.standard_normal((size, size)))
    k = np.hypot(np.fft.fftfreq(size)[:, None], np.fft.rfftfreq(size)[None]); k[0, 0] = 1
    a = k ** (-beta / 2) * np.exp(-(k * lo) ** 2) * (1 - np.exp(-(k * hi) ** 2)); a[0, 0] = 0
    n = np.fft.irfft2(f * a, s=(size, size))
    return (n / n.std() / 2.2).astype(np.float32)

def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def heap(h, xs, ys, rs, sink):
    "round billows stacked on what is there"
    for x, y, r in zip(xs, ys, rs):
        k = int(r) + 1; x0, y0 = int(x), int(y)
        d = np.arange(-k, k + 1); q = r * r - d[:, None] ** 2 - d[None] ** 2
        iy, ix = np.ix_((y0 + d) % N, (x0 + d) % N)
        z = h[y0 % N, x0 % N] - sink * r + np.sqrt(np.clip(q, 0, None))
        h[iy, ix] = np.where(q > 0, np.maximum(h[iy, ix], z), h[iy, ix])

r = np.random.default_rng(12)
big = noise(51, 90, 520, 2.6)
bank = ss(-0.45, 0.65, big)                    # where the storm stands; between the banks the ground shows
h = (4 + 46 * bank).astype(np.float32)
for n, lo, hi, sink, need in ((170, 40, 84, .30, .42), (900, 18, 38, .14, .24), (3400, 9, 17, .16, .12)):
    xs, ys = r.random(n) * N, r.random(n) * N
    keep = bank[ys.astype(int), xs.astype(int)] > need + .25 * r.random(n)
    heap(h, xs[keep], ys[keep], r.uniform(lo, hi, keep.sum()), sink)
h = gaussian_filter(h, 1.7, mode='wrap')
h *= 200 / h.max()

# one low sun, ahead and to the left, like the planet's
s = np.array([-0.80, -0.42, 0.34]); s /= np.linalg.norm(s); xy = np.hypot(s[0], s[1])
shade = np.ones_like(h); t = 2.0
while t < 420:
    q = np.roll(h, (-round(s[1] / xy * t), -round(s[0] / xy * t)), (0, 1))
    shade = np.minimum(shade, np.clip(.5 + .5 * 3.0 * (h + s[2] / xy * t - q) / t, 0, 1)); t = t * 1.07 + 1
gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2
sun = np.clip((-gx * s[0] - gy * s[1] + s[2]) / np.sqrt(gx * gx + gy * gy + 1), 0, 1) * gaussian_filter(shade, .8, mode='wrap')
opening = np.zeros_like(h)
for a in np.arange(10) * 2 * np.pi / 10:
    b = np.zeros_like(h); t = 3.0
    while t < 120:
        b = np.maximum(b, (np.roll(h, (-round(np.sin(a) * t), -round(np.cos(a) * t)), (0, 1)) - h) / t); t *= 1.6
    opening += (1 - b / np.sqrt(1 + b * b)) / 10
print('height', h.min(), h.max(), 'under 20:', (h < 20).mean())
out = np.dstack([np.clip(h / 200, 0, 1), np.clip(gaussian_filter(sun, .7, mode='wrap'), 0, 1), opening ** 1.4])
Image.fromarray((out * 255 + .5).astype(np.uint8)).save('godot/art/skim/deck.png')

C = 512
src = np.asarray(Image.open('godot/art/bio_pl_00.png').convert('RGB').resize((450, 640), Image.NEAREST)).max(2)
cuts = [src[514:580, 335:407], src[584:640, 354:410], src[508:588, 400:449]]
ground = np.zeros((C, C), np.uint8)
for i, (x, y) in enumerate(((40, 30), (270, 70), (420, 200), (120, 210), (300, 300), (30, 390), (210, 440), (430, 420))):
    p = np.rot90(cuts[i % 3], i); p = p[:, ::-1] if i % 2 else p
    iy, ix = np.ix_((y + np.arange(p.shape[0])) % C, (x + np.arange(p.shape[1])) % C)
    ground[iy, ix] = np.maximum(ground[iy, ix], np.where(p > 40, p, 0))
Image.fromarray(ground).save('godot/art/skim/cities.png')
