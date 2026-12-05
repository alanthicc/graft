# Cut the Stage 4 flesh tile out of Pat's Gemini flesh-floor picture (Dec 5: "the flesh ground is bland").
# Usage: python3 tools/art/s4/flesh_cut.py art/gen/s4_flesh_gemini.jpg art/pixel
# The picture is landscape; turned on its side it is one screen of ground, so the tile is a whole screen tall and
# the repeat is hard to see. The four wrecks in it are filled with flesh from elsewhere in the picture (best match
# around each hole, flipped if that fits better; the game draws its own wreckage), then the edges are crossfaded so it wraps.
# Saves s4flesh.png, (3*TW)xTH, three panels: the tissue with its veins dimmed (the base the game tiles), the light the
# gold veins give (added with 'lighter', brightest on the beat), and the wet glints on the lumps (added with 'lighter', shimmering).
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd

src, out = sys.argv[1], sys.argv[2]
K = 28                      # rows/columns crossfaded so the tile wraps
TW = 360                    # one screen wide
im = Image.open(src).convert('RGB').transpose(Image.ROTATE_270)
im = im.resize((TW + K, round(im.height * (TW + K) / im.width)), Image.LANCZOS)
A = np.asarray(im).astype(np.float32); H, W, _ = A.shape
r, g, b = A[..., 0], A[..., 1], A[..., 2]
lum = g * 0.6 + r * 0.3 + b * 0.1
gr = g / np.maximum(r, 1)

def blur(x, rad):
    return np.asarray(Image.fromarray(np.clip(x, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(rad))).astype(np.float32)

# ---- the wrecks (outlined by hand on the turned, shrunk picture) ----
WRECKS = [[(85, 48), (138, 50), (156, 118), (154, 180), (64, 190), (40, 150)],
          [(193, 80), (382, 84), (380, 152), (330, 166), (203, 156), (196, 120)],
          [(22, 368), (94, 372), (94, 444), (62, 474), (32, 448), (22, 400)],
          [(55, 458), (132, 486), (178, 548), (184, 624), (148, 634), (84, 594), (52, 520)],
          [(208, 496), (258, 474), (382, 546), (382, 606), (344, 624), (204, 550)]]
vein0 = (lum > 110) & (gr > 0.55)
masks = []
for P in WRECKS:
    mi = Image.new('L', (W, H), 0); ImageDraw.Draw(mi).polygon(P, fill=255); masks.append(np.asarray(mi) > 0)
bad = nd.binary_dilation(np.any(masks, 0), iterations=6)
flip = lambda a, f: (a[:, ::-1] if f & 1 else a)[::-1] if f & 2 else (a[:, ::-1] if f & 1 else a)
C = A.copy()
for m in masks:
    ring = nd.binary_dilation(m, iterations=6) & ~m
    ys, xs = np.nonzero(m | ring); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    bh, bw = y1 - y0, x1 - x0
    M, R, T = m[y0:y1, x0:x1], ring[y0:y1, x0:x1], C[y0:y1, x0:x1]
    best = None
    for f in range(4):
        sa, sb, sv = flip(A, f), flip(bad, f), flip(vein0, f)
        for dy in range(0, H - bh, 3):
            for dx in range(0, W - bw, 3):
                if sb[dy:dy + bh, dx:dx + bw][M | R].any(): continue
                D = sa[dy:dy + bh, dx:dx + bw]
                c = ((D[R] - T[R]) ** 2).mean() + 400 * sv[dy:dy + bh, dx:dx + bw][M].mean()   # fit the edges, bring few veins
                if best is None or c < best[0]: best = (c, f, dy, dx)
    _, f, dy, dx = best
    D = flip(A, f)[dy:dy + bh, dx:dx + bw]
    fe = blur(255 * nd.binary_dilation(M, iterations=3), 2)[..., None] / 255
    C[y0:y1, x0:x1] = T * (1 - fe) + D * fe

# ---- the veins: bright gold to cream, minus the small glints on the lumps ----
r, g, b = C[..., 0], C[..., 1], C[..., 2]
lum = g * 0.6 + r * 0.3 + b * 0.1; gr = g / np.maximum(r, 1)
v = np.clip((lum - 80) / 60, 0, 1) * np.clip((gr - 0.45) / 0.2, 0, 1) * np.clip((lum - blur(lum, 5) + 6) / 20, 0, 1)
lab, n = nd.label(v > 0.3)
size = nd.sum(np.ones_like(v), lab, np.arange(1, n + 1))
keep = np.isin(lab, 1 + np.nonzero(size >= 14)[0])
keep = nd.binary_dilation(keep, iterations=1)
vein = v * keep
cut = np.clip(np.asarray(Image.fromarray((255 * vein).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))).astype(np.float32) / 255 * 1.4, 0, 1)
wgt = blur(255 * (1 - cut), 4) / 255
fill = np.stack([blur(C[..., i] * (1 - cut), 4) for i in range(3)], -1) / np.maximum(wgt, 0.02)[..., None]
wgt2 = blur(255 * (1 - cut), 9) / 255
fill2 = np.stack([blur(C[..., i] * (1 - cut), 9) for i in range(3)], -1) / np.maximum(wgt2, 0.02)[..., None]
fill = np.where((wgt < 0.2)[..., None], fill2, fill)
DIM = 0.7                   # how much of each vein is taken out of the base: at rest they glow faintly
base = C * (1 - DIM * cut[..., None]) + fill * DIM * cut[..., None]
base = np.minimum(base * 0.72, 118)            # a touch darker than the picture: bullets stay brightest
halo = np.clip(blur(255 * vein, 3) / 255 * 1.5 - vein, 0, 1)
glow = np.array([215, 180, 120], np.float32) * vein[..., None] + np.array([120, 50, 22], np.float32) * halo[..., None]

def seamless(a):   # crossfade the last K rows/columns over the first K (smoothstep weights) so the tile wraps
    s = (lambda u: u * u * (3 - 2 * u))(np.arange(K) / K)
    n = a.shape[0] - K; o = a[:n].copy(); o[:K] = a[n:] * (1 - s[:, None, None]) + a[:K] * s[:, None, None]
    n = o.shape[1] - K; p = o[:, :n].copy(); p[:, :K] = o[:, n:] * (1 - s[None, :, None]) + o[:, :K] * s[None, :, None]
    return p

# the wet look: the glints on the lumps, kept apart so the game can make them shimmer as you fly over
bl = base[..., 1] * 0.6 + base[..., 0] * 0.3 + base[..., 2] * 0.1
spec = np.clip((bl - blur(bl, 4) - 6) / 22, 0, 1) * np.clip((bl - 40) / 30, 0, 1) * (1 - np.clip(cut * 2, 0, 1))
spec = np.array([255, 205, 185], np.float32) * spec[..., None]
base, glow, spec = seamless(base), seamless(glow), seamless(spec)
img = np.concatenate([base, glow, spec], 1)
q = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).quantize(128, Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)   # pixel art: a palette keeps the file small
q.save(f'{out}/s4flesh.png', optimize=True)
print('ok', base.shape)
