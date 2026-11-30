# GRAFT v36: the talk-bar portraits pixelated from Pat's painted 80s-anime busts (art/portrait-src/<who>.png).
# The flat background is flooded out from the edges, the painting is cut to the cel flats (a small palette per face),
# then brought down to 144 x 144 pixels (two to a game unit, so a 72 x 72 unit square): each pixel takes the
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
TW, TH = 144, 144   # v36: square portraits (72 x 72 game units)
# per face: the crop box in the source (x0, y0, x1, y1), aspect 144:264, and the palette size
CROP = {'wren': (0, 60, 928, 988), 'maro': (0, 60, 896, 956)}   # the whole width: head, shoulders and chest
# the frame spots below were measured on the old tall 144 x 264 crops; they are mapped onto the square crop
OLD_CROP = {'wren': (100, 30, 638, 1170), 'maro': (120, 25, 638, 1170)}
NCOL = 22
TOL = {'wren': 34, 'maro': 11}   # Maro's silver hair is only a little greyer than the backdrop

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

# where the eyes and the mouth land on the 144 x 264 image: eye boxes (x0, x1, y0, y1, lid row), the skin sample
# point, the mouth line (x0, x1, y) and the mood touches
FACE = {
    # v36b: Pat's second Wren (younger, angrier, red suit) is measured straight on the 144 x 144 square ('sq')
    'wren': dict(sq=True, eyes=[(72, 83, 55, 61, 58), (96, 104, 56, 63, 61)], skin=(75, 66), mouth=(75, 86, 79), teeth=True),
    'maro': dict(eyes=[(32, 44, 85, 94, 90), (70, 87, 84, 94, 90)], skin=(60, 115), mouth=(49, 62, 124)),
}
INKC = (22, 16, 26); LIPC = (110, 34, 40)

def remap(who):
    if FACE[who].get('sq'): return dict(FACE[who], fx=lambda x: x, fy=lambda y: y)
    ox, oy, ow, oh = OLD_CROP[who]; x0, y0, x1, y1 = CROP[who]
    fx = lambda x: int(round((ox + (x + 0.5) * ow / 144 - x0) * TW / (x1 - x0) - 0.5))
    fy = lambda y: int(round((oy + (y + 0.5) * oh / 264 - y0) * TH / (y1 - y0) - 0.5))
    F = FACE[who]
    return dict(eyes=[(fx(a), fx(b), fy(c), fy(d), fy(e)) for (a, b, c, d, e) in F['eyes']], skin=(fx(F['skin'][0]), fy(F['skin'][1])),
                mouth=(fx(F['mouth'][0]), fx(F['mouth'][1]), fy(F['mouth'][2])), fx=fx, fy=fy)

def frame(base, who, mouth, blink, mood):
    im = base.copy(); F = remap(who); fx, fy = F['fx'], F['fy']
    sk = tuple(int(v) for v in im[F['skin'][1], F['skin'][0], :3])
    def px(x, y, c): im[y, x, :3] = c; im[y, x, 3] = 255
    if blink:
        for (x0, x1, y0, y1, ly) in F['eyes']:
            for y in range(y0, y1 + 1):
                for x in range(x0, x1 + 1):
                    if im[y, x, 3]: px(x, y, sk)
            for x in range(x0, x1 + 1):   # bits of white left above the box join the upper lash
                if F.get("sq") and im[y0 - 1, x, 3] and im[y0 - 1, x, :3].mean() > 200: px(x, y0 - 1, INKC)
            for x in range(x0, x1 + 1):   # the closed lid: a line that dips in the middle
                mid = x0 + 2 < x < x1 - 2
                px(x, ly + (1 if mid else 0), INKC)
                if mid: px(x, ly, INKC)
    mx0, mx1, my = F['mouth']
    if mouth and F.get('teeth'):   # gritted teeth part: the lower row drops a pixel with a dark gap above it
        for x in range(mx0 + 1, mx1): px(x, my, INKC); px(x, my + 1, INKC)
        for x in range(mx0 + 2, mx1 - 1): px(x, my + 2, (236, 232, 222))
        px(mx0 + 1, my + 2, INKC); px(mx1 - 1, my + 2, INKC)
        for x in range(mx0 + 3, mx1 - 2): px(x, my + 3, (196, 120, 96))
    elif mouth:
        w = mx1 - mx0
        for x in range(mx0 + 2, mx1 - 1): px(x, my + 1, LIPC)
        for x in range(mx0 + 3, mx1 - 2): px(x, my + 2, LIPC)
        for x in range(mx0 + w // 4 + 1, mx1 - w // 4): px(x, my + 3, INKC)
    if mood:
        if who == 'wren':   # fury: a deep crease between the brows and a snarl line from the nose
            for y in (51, 52, 53): px(93, y, INKC)
            px(92, 50, INKC); px(94, 54, INKC)
            for (x, y) in ((92, 73), (91, 74), (90, 75)): px(x, y, (196, 120, 96))
        else:               # afraid: a bead of sweat at the temple
            drop = [(97, 70), (96, 71), (97, 71), (98, 71), (95, 72), (96, 72), (97, 72), (98, 72), (99, 72), (95, 73), (96, 73), (97, 73), (98, 73), (99, 73), (96, 74), (97, 74), (98, 74)]
            dx, dy = fx(97) - 97, fy(72) - 72
            for (x, y) in drop: px(x + dx, y + dy, (159, 216, 255))
            for (x, y) in [(97, 69), (96, 70), (98, 70), (95, 71), (99, 71), (94, 72), (100, 72), (94, 73), (100, 73), (95, 74), (99, 74), (96, 75), (97, 75), (98, 75)]: px(x + dx, y + dy, INKC)
            px(96 + dx, 72 + dy, (255, 255, 255))
    return im

def frames():
    res = {}
    for who in ('wren', 'maro'):
        base = pixelate(who)
        for k in (0, 2, 4, 6):   # v36b (Pat): no talking frames, so only the even (mouth shut) indices are made
            res[(who, k)] = Image.fromarray(frame(base, who, False, bool(k & 2), bool(k & 4)), 'RGBA')
    return res

if __name__ == '__main__':
    if sys.argv[1] == '--install':
        out = os.path.join(ROOT, 'art', 'pixel'); man_p = os.path.join(out, 'manifest.json'); man = json.load(open(man_p))
        for (who, k), im in frames().items():
            im.save(os.path.join(out, f'pf_{who}_{k}.png')); man[f'pf_{who}_{k}'] = {'w': 72, 'h': 72, 'px': 0, 'py': 0}
        json.dump(man, open(man_p, 'w'), indent=1, sort_keys=True); print('installed')
    else:
        od = sys.argv[1]
        for (who, k), im in frames().items(): im.save(os.path.join(od, f'src_{who}_{k}.png'))
        print('ok')
