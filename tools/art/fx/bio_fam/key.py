#!/usr/bin/env python3
"""Key a Gemini picture on any flat background colour (Dec 12: the hive carrier and laser carrier came back on
crimson, not magenta): the background is the median of the picture's border, alpha ramps with the distance to it,
and the background is unmixed from soft edges. Writes an RGBA PNG that tools/art/blender/bank_frames.py takes as is.
  python3 key.py IN.png OUT.png [--ragged-top N] [--no-pink-top N]   (--ragged-top: tear the top N rows into a ragged edge, for fur
  that runs off the top of the picture)"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32) / 255; H, W, _ = a.shape
b = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
bg = np.median(b, 0); d = np.sqrt(((a - bg) ** 2).sum(-1)) * 255
al = np.clip((d - 38) / 70, 0, 1)
a3 = np.maximum(al[..., None], 0.05); rgb = np.clip((a - bg * (1 - a3)) / a3, 0, 1)
if '--ragged-top' in sys.argv:
    n = int(sys.argv[sys.argv.index('--ragged-top') + 1]); rng = np.random.default_rng(7)
    edge = n + gaussian_filter(rng.normal(0, 1, W), 3) * n * 2.2 + gaussian_filter(rng.normal(0, 1, W), 12) * n * 1.5
    yy = np.arange(H)[:, None]; al = al * np.clip((yy - edge[None, :]) / 6, 0, 1)
if '--no-pink-top' in sys.argv:   # thruster glows that came out pink (pink is for enemy bullets): drop them
    n = int(sys.argv[sys.argv.index('--no-pink-top') + 1]); r, g, bb = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    pk = (r > g + 0.2) & (bb > g + 0.1) & (r > 0.5); pk[n:] = False; al[pk] = 0
    top = np.zeros_like(al, bool); top[:n] = True
    al[top & (al < 0.85)] = 0   # the soft glow halos round them
    tint = top & (r > g + 0.06) & (bb > g + 0.02); lum = rgb @ np.array([0.3, 0.59, 0.11]); rgb[tint] = lum[tint][:, None] * np.array([1.0, 0.98, 0.96])
Image.fromarray((np.dstack([rgb, al]) * 255).astype(np.uint8), 'RGBA').save(sys.argv[2])
print('bg', (bg * 255).round(), 'kept', (al > .5).sum())
