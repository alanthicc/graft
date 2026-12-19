#!/usr/bin/env python3
"""Cut a Gemini explosion sheet (4 x 4 cells on flat magenta, Pat Dec 19) into frames.
The magenta is unmixed out of soft edges and see-through smoke: against #FF00FF, a grey or fire pixel's alpha is
1 - (B - G) / 255 (fire runs green above blue and stays solid), and its colour is what is left once the magenta share
is taken away. Each frame is centred on the fireball's centre (the first frames' mean), shrunk to art size.

The last five frames fade (Pat Dec 19: "the last few frames can become a little see through as it fades").

  python3 tools/art/fx/gemini_blast_cut.py SHEET OUT_DIR [diameter_art_px=130]
  python3 tools/art/fx/gemini_blast_cut.py SHEET --game     (godot/art/xp_{l,x,h}{0,1,2}_{0..15}: three sizes,
      eight looks by quarter turns and mirroring, manifest entries; old xp frames removed)
"""
import os, sys
import numpy as np
from PIL import Image

FADE = {11: 0.85, 12: 0.7, 13: 0.55, 14: 0.4, 15: 0.25}

def cut(sheet, out, diam=130, names=None):
    A = np.asarray(Image.open(sheet).convert('RGB')).astype(np.float32)
    H, W = A.shape[:2]; cw, ch = W // 4, H // 4
    M = np.array([255.0, 0.0, 255.0])
    a = np.clip(1 - (A[..., 2] - A[..., 1]) / 255.0, 0, 1)
    a = np.where(a < 0.06, 0, a)
    fg = np.clip((A - (1 - a[..., None]) * M) / np.maximum(a[..., None], 1e-3), 0, 255)
    cells = []
    for i in range(16):
        y0, x0 = (i // 4) * ch, (i % 4) * cw
        cells.append((fg[y0:y0 + ch, x0:x0 + cw], a[y0:y0 + ch, x0:x0 + cw]))
    # the centre: alpha-weighted centroid of the solid fireball in frames 2-8, kept for every frame (no jitter)
    cs = []
    for f, al in cells[1:8]:
        yy, xx = np.nonzero(al > 0.9); cs.append((xx.mean() - cw / 2, yy.mean() - ch / 2))
    ox, oy = np.mean(cs, 0)
    # the biggest frame's reach sets the scale: its solid part spans `diam` art px
    reach = 0
    for f, al in cells:
        yy, xx = np.nonzero(al > 0.5)
        if len(xx): reach = max(reach, xx.max() - xx.min(), yy.max() - yy.min())
    s = diam / reach
    N = int(round(max(cw, ch) * s)) | 1
    os.makedirs(out, exist_ok=True)
    for i, (f, al) in enumerate(cells):
        al = al * FADE.get(i, 1.0)
        rgba = np.dstack([f * al[..., None], al * 255]).astype(np.uint8)        # premultiplied so edges shrink clean
        im = Image.fromarray(rgba, 'RGBA').transform((cw, ch), Image.AFFINE, (1, 0, ox, 0, 1, oy), resample=Image.BILINEAR)
        im = im.resize((N, N), Image.LANCZOS)
        p = np.asarray(im).astype(np.float32); al2 = p[..., 3:] / 255
        col = np.where(al2 > 0, p[..., :3] / np.maximum(al2, 1e-3), 0)
        q = np.round(p[..., 3] / 255 * 8) / 8 * 255                               # alpha in 8 steps
        o = np.dstack([np.clip(col, 0, 255), q]).astype(np.uint8); o[q == 0] = 0
        im = Image.fromarray(o, 'RGBA')
        if names is None: im.save(os.path.join(out, 'g_%02d.png' % i))
        else:
            for v, nm in enumerate(names):   # eight looks: four quarter turns, each also mirrored (Pat: "rotate around and flip")
                r = im.rotate(90 * (v % 4), expand=True)
                (r.transpose(Image.FLIP_LEFT_RIGHT) if v >= 4 else r).save(os.path.join(out, nm % i))
    print('frames 16, canvas', N, 'scale', round(s, 3))
    return N

SIZES = {'l': 62, 'x': 104, 'h': 140}   # visible reach in art px; today's splats were 88/144/200 canvases

def game(sheet):
    import json, glob
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
    art = os.path.join(root, 'godot', 'art'); mp = os.path.join(art, 'manifest.json'); man = json.load(open(mp))
    for k in [k for k in man if k.startswith('xp_')]: del man[k]
    for f in glob.glob(os.path.join(art, 'xp_*.png')) + glob.glob(os.path.join(art, 'xp_*.png.import')): os.remove(f)
    for s, d in SIZES.items():
        N = cut(sheet, art, d, ['xp_%s%d_%%d.png' % (s, v) for v in range(8)])
        for v in range(8):
            for i in range(16): man['xp_%s%d_%d' % (s, v, i)] = {'w': N, 'h': N, 'px': 0.0, 'py': 0.0}
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)

if __name__ == '__main__':
    if sys.argv[2] == '--game': game(sys.argv[1])
    else: cut(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 130)
