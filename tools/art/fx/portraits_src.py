# GRAFT v36: the talk-bar portraits pixelated from Pat's painted 80s-anime busts (art/portrait-src/<who>.png).
# The flat background is flooded out from the edges, the painting is cut to the cel flats (a small palette per face),
# then brought down to 144 x 264 pixels (two to a game unit, so 72 x 132 units like before): each pixel takes the
# flat colour most of its block shows, and any block with enough ink in it stays ink, so the line work survives the
# shrink. Mouth, blink and mood frames are painted onto the small image afterwards.
#   python3 tools/art/fx/portraits_src.py outdir         (writes src_<who>_<k>.png to look at)
#   python3 tools/art/fx/portraits_src.py --install      (writes pf_<who>_<k>.png into art/pixel + manifest)
import json, os, sys
import numpy as np
from PIL import Image
from PIL import ImageDraw, ImageFilter

def _erode(m, n=1):
    im = Image.fromarray((m * 255).astype(np.uint8))
    for _ in range(n): im = im.filter(ImageFilter.MinFilter(3))
    return np.array(im) > 127

def _dilate(m, n=1):
    im = Image.fromarray((m * 255).astype(np.uint8))
    for _ in range(n): im = im.filter(ImageFilter.MaxFilter(3))
    return np.array(im) > 127

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
TW, TH = 144, 264
# per face: the crop box in the source (x0, y0, x1, y1), aspect 144:264, and the palette size
CROP = {'wren': (100, 30, 100 + 638, 30 + 1170), 'maro': (150, 30, 150 + 638, 30 + 1170)}
NCOL = 22
TOL = {'wren': 34, 'maro': 15}   # Maro's silver hair is only a little greyer than the backdrop

def bg_mask(rgb, tol=34):
    """True where the flat blue backdrop is: flood from the border through pixels near the backdrop colour"""
    border = np.concatenate([rgb[:8].reshape(-1, 3), rgb[-8:].reshape(-1, 3), rgb[:, :8].reshape(-1, 3), rgb[:, -8:].reshape(-1, 3)])
    ref = np.median(border, axis=0)
    d = np.sqrt(((rgb.astype(float) - ref) ** 2).sum(-1))
    near = d < tol
    im = Image.fromarray((near * 255).astype(np.uint8)).copy(); H, W = near.shape
    for x in range(0, W, 16):
        for y in (0, H - 1):
            if im.getpixel((x, y)) == 255: ImageDraw.floodfill(im, (x, y), 128)
    for y in range(0, H, 16):
        for x in (0, W - 1):
            if im.getpixel((x, y)) == 255: ImageDraw.floodfill(im, (x, y), 128)
    m = np.array(im) == 128
    m = _dilate(_erode(m, 2), 2)
    return m, ref

def kmeans(px, k, it=12, seed=1):
    rng = np.random.default_rng(seed)
    c = px[rng.choice(len(px), k, replace=False)].astype(float)
    for _ in range(it):
        d = ((px[:, None, :] - c[None]) ** 2).sum(-1); a = d.argmin(1)
        for j in range(k):
            s = px[a == j]
            if len(s): c[j] = s.mean(0)
    return c

def pixelate(who):
    src = np.array(Image.open(os.path.join(ROOT, 'art', 'portrait-src', who + '.png')).convert('RGB'))
    x0, y0, x1, y1 = CROP[who]
    bg, ref = bg_mask(src, TOL[who])
    rgb = src[y0:y1, x0:x1].astype(float); bg = bg[y0:y1, x0:x1]
    H, W = bg.shape
    lum = rgb @ np.array([0.3, 0.59, 0.11])
    ink = (lum < 46) & ~bg
    # palette from the figure (ink excluded), at a sample
    fig = rgb[~bg & ~ink]
    pal = kmeans(fig[np.random.default_rng(0).choice(len(fig), min(40000, len(fig)), replace=False)], NCOL)
    lab = np.zeros((H, W), np.int16)
    flat = rgb.reshape(-1, 3)
    for s in range(0, len(flat), 200000):
        d = ((flat[s:s + 200000, None, :] - pal[None]) ** 2).sum(-1); lab.reshape(-1)[s:s + 200000] = d.argmin(1)
    out = np.zeros((TH, TW, 4), np.uint8)
    ys = np.linspace(0, H, TH + 1).astype(int); xs = np.linspace(0, W, TW + 1).astype(int)
    INK = np.array([22, 16, 26])
    for j in range(TH):
        for i in range(TW):
            b = bg[ys[j]:ys[j + 1], xs[i]:xs[i + 1]]
            if b.mean() > 0.5: continue
            k_ = ink[ys[j]:ys[j + 1], xs[i]:xs[i + 1]]
            if k_.mean() > 0.16: out[j, i, :3] = INK; out[j, i, 3] = 255; continue
            l = lab[ys[j]:ys[j + 1], xs[i]:xs[i + 1]][~b & ~k_]
            if not len(l): out[j, i, :3] = INK; out[j, i, 3] = 255; continue
            out[j, i, :3] = pal[np.bincount(l).argmax()].round(); out[j, i, 3] = 255
    # an ink line round the whole silhouette
    a = out[:, :, 3] > 0
    edge = a & ~_erode(a)
    out[edge, :3] = INK
    return out

if __name__ == '__main__':
    od = sys.argv[1]
    for who in ('wren', 'maro'):
        Image.fromarray(pixelate(who), 'RGBA').save(os.path.join(od, f'src_{who}_0.png'))
    print('ok')
