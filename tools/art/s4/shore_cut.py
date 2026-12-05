# Cut the Stage 4 flesh tile out of Pat's Gemini shore concept (Dec 5, "glow veins").
# Usage: python3 tools/art/s4/shore_cut.py art/gen/s4_shore_concept.png art/pixel
# Saves s4flesh.png, 256x128: the left half is the tissue with its veins dimmed (the base the game tiles),
# (veins taken out, so the tile repeat doesn't show), the right half is only the light the veins add at the peak of a beat (the game adds it with 'lighter').
import sys
import numpy as np
from PIL import Image, ImageFilter

src, out = sys.argv[1], sys.argv[2]
A = np.asarray(Image.open(src).convert('RGB').resize((360, 645), Image.LANCZOS)).astype(np.float32)
T, K = 128, 24

def seamless(a):   # crossfade the last K rows/columns over the first K so the tile wraps
    n = a.shape[0] - K; b = a[:n].copy(); w = (np.arange(K) / K)[:, None, None]
    b[:K] = a[n:] * (1 - w) + a[:K] * w
    n = b.shape[1] - K; c = b[:, :n].copy(); w = (np.arange(K) / K)[None, :, None]
    c[:, :K] = b[:, n:] * (1 - w) + b[:, :K] * w
    return c

def blur(x, r):
    return np.asarray(Image.fromarray(np.clip(x, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)

a = seamless(A[186:186 + T + K, 40:40 + T + K])
lum = a[..., 1] * 0.6 + a[..., 0] * 0.3 + a[..., 2] * 0.1
r1 = np.maximum(a[..., 0], 1)
tan = np.clip((a[..., 1] / r1 - 0.42) / 0.2, 0, 1) * np.clip(((a[..., 0] - a[..., 2]) / r1 - 0.3) / 0.15, 0, 1)
m = (np.clip((lum - blur(lum, 4) - 8) / 22, 0, 1) * tan)
m = np.asarray(Image.fromarray((255 * m).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))).astype(np.float32) / 255   # catch the veins' soft edges too
grey = np.clip((0.3 - (a[..., 0] - a[..., 2]) / r1) / 0.1, 0, 1) * (lum > 25)   # bits of wreck in the crop: painted over with the flesh around them
grey = np.asarray(Image.fromarray((255 * grey).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))).astype(np.float32) / 255
mm = np.maximum(m, grey)[..., None]; m = m[..., None]
bgw = blur(255 * (1 - mm[..., 0]), 5)[..., None] / 255
bg = np.stack([blur(a[..., i] * (1 - mm[..., 0]), 5) for i in range(3)], -1) / np.maximum(bgw, 0.03)
base = np.minimum((a * (1 - mm) + bg * mm) * 0.7, 105)            # a touch darker than the concept: bullets stay brightest
halo = blur(255 * m[..., 0], 2.5)[..., None] / 255
glow = np.array([200, 170, 110], np.float32) * m * (1 - grey[..., None]) + np.array([110, 45, 20], np.float32) * np.clip(halo * 1.6 - m, 0, 1) * 0.8
img = np.concatenate([base, glow], 1)
Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(f'{out}/s4flesh.png', optimize=True)
print('ok', img.shape)
