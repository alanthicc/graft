#!/usr/bin/env python3
"""Bake Pat's Hunter hero painting into art/pixel/ui_hero.png (Dec 16).

Soft duotone: 55% ink-blue/bone blend over the original, red core centred
by the crop and capped short of intense, light bottom vignette for menu
legibility, 192-colour palette PNG at screen size (360x640).
Source: art/gen/ui/hunter-hero-pat-2026-12-16.png
"""
import numpy as np
from PIL import Image

SRC = "art/gen/ui/hunter-hero-pat-2026-12-16.png"
OUT = "art/pixel/ui_hero.png"

im = Image.open(SRC).convert("RGB")
a = np.asarray(im).astype(int)
score = a[:, :, 0] - np.maximum(a[:, :, 1], a[:, :, 2])
ys, xs = np.where(score > 120)
cw = int(im.height * 360 / 640)
left = max(0, min(im.width - cw, int(round(xs.mean() - cw / 2))))
im = im.crop((left, 0, left + cw, im.height)).resize((360, 640), Image.LANCZOS)

arr = np.asarray(im).astype(float)
lum = (0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]) / 255
shadow, mid, high = np.array([18, 28, 44.]), np.array([112, 132, 150.]), np.array([238, 232, 216.])
duo = np.zeros_like(arr)
for c in range(3):
    duo[:, :, c] = np.where(lum < .5,
                            shadow[c] + (mid[c] - shadow[c]) * (lum / .5),
                            mid[c] + (high[c] - mid[c]) * ((lum - .5) / .5))
out = arr * 0.45 + duo * 0.55

r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
red = np.clip((r - np.maximum(g, b) - 35) / 110, 0, 1)
cap = np.stack([np.clip(r * 0.82, 0, 205),
                np.clip(g * 0.9 + 18, 0, 150),
                np.clip(b * 0.9 + 18, 0, 150)], axis=2)
out = out * (1 - red[:, :, None] * 0.75) + cap * (red[:, :, None] * 0.75)
img = Image.fromarray(np.clip(out, 0, 255).astype("uint8"))

v = np.ones((640, 360))
for y in range(640):
    if y > 430:
        v[y, :] = 1 - 0.38 * ((y - 430) / 210) ** 1.5
img = Image.fromarray((np.asarray(img) * v[:, :, None]).astype("uint8"))
img.quantize(colors=192, method=Image.MEDIANCUT,
             dither=Image.FLOYDSTEINBERG).save(OUT, optimize=True)
print("wrote", OUT)
