# GRAFT v36: Stage 1 sky layers redone as hard-edged pixel bands.
# The old tiles shaded with checker dither, which reads soft and painterly next to the steel sprites. Here each layer
# is blurred (wrapping, so it still tiles), then snapped to a few flat tones with no dither, cleaned of lone pixels,
# and given a one-pixel light rim along the top edge of each band, like hand-pixelled cloud. The sea's stars are kept.
#   python3 tools/art/fx/sky_bands.py [outdir]   (no outdir: rewrites art/pixel/sky_sea, sky_far, sky_near)
import os, sys
from PIL import Image
import numpy as np
ROOT = os.path.join(os.path.dirname(__file__), '..', '..', '..')
PIX = os.path.join(ROOT, 'art', 'pixel')
SRC = os.path.join(ROOT, 'art', 'sky-src')          # the original dithered tiles are kept here as the source

def blur(a, r):
    for ax in (0, 1):
        acc = np.zeros_like(a)
        for d in range(-r, r + 1): acc += np.roll(a, d, axis=ax)
        a = acc / (2 * r + 1)
    return a

def majority(idx, n, passes=2):
    for _ in range(passes):
        cnt = np.zeros(idx.shape + (n,), np.int16)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                sh = np.roll(np.roll(idx, dy, 0), dx, 1)
                for k in range(n): cnt[..., k] += (sh == k)
        best = cnt.argmax(-1); keep = cnt.max(-1) >= 5
        idx = np.where(keep, best, idx)
    return idx

def bands(im, tones, alpha_levels=None, rim=1.18, r=4):
    a = np.asarray(im.convert('RGBA'), float) / 255
    al = a[..., 3]; pre = a[..., :3] * al[..., None]
    al_b = blur(blur(al, r), r); pre_b = blur(blur(pre, r), r)
    col = pre_b / np.maximum(al_b[..., None], 1e-4)
    lum = 0.3 * col[..., 0] + 0.59 * col[..., 1] + 0.11 * col[..., 2]
    # tones: the flat colours from dark to light, picked from where the old tile sat by brightness
    qs = np.quantile(lum[al_b > 0.05] if (al_b > 0.05).any() else lum, np.linspace(0.08, 0.92, tones))
    pal = np.array([col[np.abs(lum - q) < 0.01].mean(0) if (np.abs(lum - q) < 0.01).any() else col.reshape(-1, 3).mean(0) for q in qs])
    idx = np.abs(lum[..., None] - qs[None, None, :]).argmin(-1)
    if alpha_levels is not None:
        lv = np.array(alpha_levels); ai = np.abs(al_b[..., None] - lv[None, None, :] * al.max()).argmin(-1)
        idx = idx + tones * ai
        idx = majority(idx, tones * len(lv))
        ai = idx // tones; idx = idx % tones
        A = lv[ai] * al.max()
    else:
        idx = majority(idx, tones); A = np.ones_like(al)
    out = pal[idx]
    # light rim: a band pixel whose upper neighbour is a darker band (or more see-through) catches the light
    up = np.roll(idx, 1, 0); upA = np.roll(A, 1, 0)
    edge = (idx > up) | (A > upA + 1e-3)
    out[edge] = np.minimum(1, out[edge] * rim + 0.02)
    o = np.zeros(a.shape); o[..., :3] = out; o[..., 3] = A
    return Image.fromarray((o * 255).round().astype(np.uint8), 'RGBA')

def main():
    out = sys.argv[1] if len(sys.argv) > 1 else PIX
    os.makedirs(SRC, exist_ok=True)
    for k in ('sky_sea', 'sky_far', 'sky_near'):
        src = os.path.join(SRC, k + '.png')
        if not os.path.exists(src): Image.open(os.path.join(PIX, k + '.png')).save(src)
        im = Image.open(src).convert('RGBA')
        if k == 'sky_sea':
            res = bands(im, 4, None, rim=1.12, r=5)
            a = np.asarray(im, float); lum = a[..., :3].mean(-1)
            star = lum > lum.mean() + 60                                       # keep the stars as single pixels
            o = np.asarray(res).copy(); o[star] = np.asarray(im)[star]; res = Image.fromarray(o, 'RGBA')
        else:
            res = bands(im, 3, [0, 0.4, 0.7, 1.0], rim=1.15, r=4)
        res.save(os.path.join(out, k + '.png'))
        print(k)

if __name__ == '__main__':
    main()
