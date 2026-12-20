# ChatGPT's SHEAR sickle concepts (branch chatgpt/shear-art-ab, chatgpt-shear-family-source.png, top row = T1/T2/T3):
# cut each, turn it so its horns point +x and its convex cutting edge faces -x (the way energy.sickle_tex draws ours,
# so the spin and the hit points line up), square it and save a 64x64 master of luminance + alpha per tier.
# Usage: shear_sickle_art.py SRC OUTDIR
import sys
import numpy as np
from PIL import Image
src, outdir = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGBA')
boxes = [(60, 70, 330, 400), (420, 50, 790, 400), (815, 15, 1235, 400)]
for t, b in enumerate(boxes, 1):
    c = im.crop(b)
    a = np.asarray(c)[:, :, 3].astype(float)
    arr = np.asarray(c).astype(float)
    lum = 0.3 * arr[:, :, 0] + 0.59 * arr[:, :, 1] + 0.11 * arr[:, :, 2]
    m = (a > 200) & (lum > 40)
    ys, xs = np.where(m)
    pts = np.stack([xs, ys], 1).astype(float)
    # the two horn tips: the farthest-apart pair (from a sample)
    samp = pts[np.random.default_rng(1).choice(len(pts), min(1500, len(pts)), replace=False)]
    d = ((samp[:, None, :] - samp[None, :, :]) ** 2).sum(-1)
    i, j = np.unravel_index(d.argmax(), d.shape)
    mid = (samp[i] + samp[j]) / 2.0
    cen = pts.mean(0)
    v = cen - mid                     # points from the horns toward the convex edge
    ang = np.degrees(np.arctan2(v[1], v[0]))
    # rotate so v points to -x (180 deg); PIL rotates counter-clockwise for positive angles in image coords (y down)
    rot = c.rotate(ang - 180.0, resample=Image.BICUBIC, expand=True)
    ra = np.asarray(rot)[:, :, 3]
    yy, xx = np.where(ra > 60)
    rot = rot.crop((xx.min(), yy.min(), xx.max() + 1, yy.max() + 1))
    s = max(rot.size)
    sq = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    sq.paste(rot, ((s - rot.size[0]) // 2, (s - rot.size[1]) // 2))
    sq = sq.resize((64, 64), Image.LANCZOS)
    q = np.asarray(sq).astype(float)
    l = 0.3 * q[:, :, 0] + 0.59 * q[:, :, 1] + 0.11 * q[:, :, 2]
    l = np.clip(l / max(1.0, np.percentile(l[q[:, :, 3] > 60], 99)) * 255.0, 0, 255)
    o = np.zeros((64, 64, 4), np.uint8)
    o[:, :, 0] = l; o[:, :, 1] = l; o[:, :, 2] = l; o[:, :, 3] = q[:, :, 3]
    Image.fromarray(o, 'RGBA').save('%s/fx_shear_sickle_art%d.png' % (outdir, t))
    print('T%d cut, turned %.0f deg' % (t, ang - 180.0))
