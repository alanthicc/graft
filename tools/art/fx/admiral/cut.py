"""Pale Admiral art ingestion (Dec 14, Pat's Gemini parts).

Sources: art/gen/bioarmour/admiral/pale-admiral-*-pat-2026-12-14.png (dark plain backgrounds).
Keys the background by luminance distance from near-black, crops to the subject, shrinks to art
size (1 art px = 1 game unit, spr(k, x, y, 1) like the other bio sprites), palette-quantizes to
keep the single-file test page lean, writes art/pixel/bio_adm_*.png + manifest entries.

  bio_adm       hero flagship (act 2)        bio_adm_dmg   damaged flagship (act 3 hull)
  bio_adm_keel  keel underside (act 1)       bio_adm_head  mask-face head
  bio_adm_bay   open lens bay interior       bio_adm_heart chest figure (the heart)
  bio_adm_bite  tendril with fanged mask     bio_adm_fringe cloth/hair trim layer

Usage: python3 tools/art/fx/admiral/cut.py
"""
import json, os
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
SRC = os.path.join(ROOT, 'art', 'gen', 'bioarmour', 'admiral')
OUT = os.path.join(ROOT, 'art', 'pixel')

# name -> (source file, target width in art px, key threshold lo/hi luminance)
PARTS = {
    'bio_adm':        ('pale-admiral-hero-pat-2026-12-14.png',         330, 10, 46),
    'bio_adm_dmg':    ('pale-admiral-damaged-pat-2026-12-14.png',      330, 10, 46),
    'bio_adm_keel':   ('pale-admiral-keel-pat-2026-12-14.png',         300, 10, 46),
    'bio_adm_head':   ('pale-admiral-mask-head-pat-2026-12-14.png',    180, 10, 46),
    'bio_adm_bay':    ('pale-admiral-lens-bay-open-pat-2026-12-14.png', 128, 12, 52),
    'bio_adm_heart':  ('pale-admiral-chest-figure-pat-2026-12-14.png', 140, 12, 52),
    'bio_adm_bite':   ('pale-admiral-tendril-face-pat-2026-12-14.png', 230, 10, 46),
    'bio_adm_fringe': ('pale-admiral-fringe-pat-2026-12-14.png',       220, 6, 24),
}


def key(im, lo, hi):
    from scipy import ndimage
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    lum = a.max(-1)
    # background = dark, low-saturation pixels connected to the border (the pictures sit on a
    # near-black vignette; a plain luminance key leaves a rectangular halo, flood-fill doesn't)
    sat = lum - a.min(-1)
    cand = (lum < hi + 34) & (sat < 42)
    lab, _ = ndimage.label(cand)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(border))
    # soft edge: alpha from luminance inside the subject, zero in the background, feathered 2px
    alpha = np.clip((lum - lo) / (hi - lo), 0, 1)
    alpha = np.where(bg, 0, np.maximum(alpha, 0.85))
    alpha = ndimage.gaussian_filter(alpha, 1.2)
    alpha = np.where(bg & (alpha < 0.4), 0, alpha)
    rgb = np.clip(a / np.maximum(alpha[..., None], 0.4), 0, 255)
    out = np.dstack([rgb, np.clip(alpha, 0, 1) * 255]).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


def main():
    mp = os.path.join(OUT, 'manifest.json')
    man = json.load(open(mp))
    for name, (f, tw, lo, hi) in PARTS.items():
        im = key(Image.open(os.path.join(SRC, f)), lo, hi)
        bbox = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
        im = im.crop(bbox)
        th = round(im.height * tw / im.width)
        im = im.resize((tw * 2, th * 2), Image.LANCZOS)
        im = im.filter(ImageFilter.UnsharpMask(radius=2, percent=90, threshold=2))
        im = im.resize((tw, th), Image.LANCZOS)
        # harden alpha a little so edges read at game size, keep a 1px soft rim
        a = np.asarray(im).astype(np.float32)
        a[..., 3] = np.clip((a[..., 3] / 255 - 0.18) / 0.64, 0, 1) * 255
        im = Image.fromarray(a.astype(np.uint8), 'RGBA')
        q = im.quantize(colors=160, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
        path = os.path.join(OUT, name + '.png')
        q.save(path, optimize=True)
        man[name] = {'w': float(tw), 'h': float(th), 'px': 0.0, 'py': 0.0}
        print(name, im.size, os.path.getsize(path) // 1024, 'KB')
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)


if __name__ == '__main__':
    main()
