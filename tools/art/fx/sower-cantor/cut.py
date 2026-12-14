"""Sower + Cantor art ingestion (Dec 14, Pat's Gemini art, magenta-keyed).
Keys #FF00FF, crops, shrinks to art size, quantizes. Sower wing membranes tinted wine
(Pat). Hair/cloth fringe split into its own layer (bio_*_fringe, same canvas) so draw()
can sway it for flutter; body keeps a dark underlay where fringe was lifted.
Usage: python3 tools/art/fx/sower-cantor/cut.py
"""
import json, os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
SRC = os.path.join(ROOT, 'art', 'gen', 'bioarmour')
OUT = os.path.join(ROOT, 'art', 'pixel')
PARTS = {  # name -> (source, target width)
    'bio_sower': ('sower-pat-2026-12-14.png', 168),
    'bio_cantor': ('cantor-pat-2026-12-14.png', 118),
}

def key_magenta(im):
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    # magenta-ness: red+blue high, green low
    m = np.minimum(r, b) - g
    alpha = np.clip(1 - (m - 30) / 90, 0, 1)
    alpha = ndimage.gaussian_filter(alpha, 0.8)
    # despill: pull magenta fringe toward luminance
    spill = np.clip(m / 255, 0, 1) * (alpha < 0.98)
    lum = a.max(-1, keepdims=True)
    a = a * (1 - spill[..., None] * 0.7) + lum * spill[..., None] * 0.7
    return np.dstack([a, alpha * 255])

def finish(arr, tw):
    im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGBA')
    th = round(im.height * tw / im.width)
    im = im.resize((tw * 2, th * 2), Image.LANCZOS).filter(
        ImageFilter.UnsharpMask(radius=2, percent=80, threshold=2)).resize((tw, th), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32)
    a[..., 3] = np.clip((a[..., 3] / 255 - 0.15) / 0.7, 0, 1) * 255
    return a

def save(name, arr, man):
    im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGBA')
    q = im.quantize(colors=160, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
    path = os.path.join(OUT, name + '.png')
    q.save(path, optimize=True)
    man[name] = {'w': float(im.width), 'h': float(im.height), 'px': 0.0, 'py': 0.0}
    print(name, im.size, os.path.getsize(path) // 1024, 'KB')

def main():
    mp = os.path.join(OUT, 'manifest.json')
    man = json.load(open(mp))
    for name, (f, tw) in PARTS.items():
        arr = key_magenta(Image.open(os.path.join(SRC, f)))
        ys, xs = np.where(arr[..., 3] > 24)
        arr = arr[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        a = finish(arr, tw)
        h, w = a.shape[:2]
        yy, xx = np.mgrid[0:h, 0:w]
        fx, fy = xx / w, yy / h
        rgb, alpha = a[..., :3], a[..., 3]
        lum, sat = rgb.max(-1), rgb.max(-1) - rgb.min(-1)
        if name == 'bio_sower':
            # wine wing membranes: pale low-sat pixels in the wing zones
            wing = ((fx < 0.24) | (fx > 0.76)) & (fy > 0.30) & (fy < 0.74) & (lum > 85) & (sat < 70) & (alpha > 40)
            wine = np.array([122, 32, 48], np.float32)
            shade = (lum / 255)[..., None]
            rgb[wing] = (wine * (0.35 + 0.9 * shade))[wing]
            # fringe: dark hair mass at the top
            fringe = (fy < 0.30) & (lum < 95) & (alpha > 40)
        else:
            # fringe: dark hair/cloth masses on the flanks
            fringe = ((fx < 0.30) | (fx > 0.70)) & (fy > 0.10) & (fy < 0.64) & (lum < 80) & (sat < 60) & (alpha > 40)
        fringe = ndimage.binary_opening(fringe, np.ones((2, 2)))
        lay = np.zeros_like(a); lay[fringe] = a[fringe]
        body = a.copy()
        body[fringe, :3] *= 0.35  # dark underlay so sway never shows a hole
        save(name, body, man)
        save(name + '_fringe', lay, man)
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)

if __name__ == '__main__':
    main()
