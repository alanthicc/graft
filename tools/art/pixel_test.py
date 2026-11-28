"""Pixel-art test: turn Pat's keyed art into 1-pixel-per-game-unit sprites on one shared palette, then mock up a screen."""
import sys, math, numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, '/home/claude/graft/tools/art')
from key import key
SRC = '/home/claude/graft/art/source/'; OUT = sys.argv[1]; D = int(sys.argv[2]) if len(sys.argv) > 2 else 1

def downs(rgba, box, W, H):
    x0, y0, x1, y1 = box; c = rgba[y0:y1, x0:x1]
    pm = np.dstack([c[..., :3] * c[..., 3:4], c[..., 3]])
    W, H = W * D, H * D
    im = Image.fromarray((pm * 255).astype(np.uint8), 'RGBA').resize((W * 4, H * 4), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(radius=3, percent=160, threshold=2)).resize((W, H), Image.BOX)
    a = np.asarray(im).astype(np.float32) / 255
    rgb = np.where(a[..., 3:] > 0.01, a[..., :3] / np.maximum(a[..., 3:], 0.01), 0)
    return np.dstack([np.clip(rgb, 0, 1), a[..., 3]])

def punch(rgba, amt=1.25):
    """more contrast and saturation, so small sprites read"""
    rgb = rgba[..., :3]; m = rgb.mean(-1, keepdims=True)
    rgb = np.clip((rgb - 0.5) * amt + 0.5, 0, 1); rgb = np.clip(m + (rgb - m) * 1.25, 0, 1)
    return np.dstack([rgb, rgba[..., 3]])

ship = key(SRC + 'ship_whole.jpg'); parts = key(SRC + 'needler_parts.jpg')
S_SHIP = punch(downs(ship, (70, 34, 954, 944), 37, 38))
N_BODY = punch(downs(parts, (392, 8, 618, 1016), 8, 34))
N_WING = punch(downs(parts, (16, 283, 369, 423), 12, 5), 1.1)

# one shared palette for everything: from the sprites themselves plus fixed sky, glow and outline colours
FIXED = ['120c18', '2a1f36', 'ffffff', 'ff3b6e', 'ff8fc4', '6ef2ff', '2a9bd6', 'ffd27a',
         '1b2e52', '28477a', '3a6aa6', '5d93cc', '8fc0e8', 'cfe6f7', 'f2d6c4', 'e89a8a']
def hexrgb(h): return [int(h[i:i + 2], 16) for i in (0, 2, 4)]
sheet = np.concatenate([x[..., :3][x[..., 3] > 0.5] for x in (S_SHIP, N_BODY, N_WING)])
q = Image.fromarray((sheet[None] * 255).astype(np.uint8), 'RGB').quantize(16, method=Image.MEDIANCUT)
pal = np.array(q.getpalette()[:48]).reshape(-1, 3).tolist() + [hexrgb(h) for h in FIXED]
PAL = np.array(pal, np.float32) / 255

def topal(rgb):
    d = ((rgb[..., None, :] - PAL[None, None]) ** 2).sum(-1); return PAL[d.argmin(-1)]

def pixelize(rgba, outline=True, alpha_levels=(0, 1)):
    a = rgba[..., 3]; rgb = topal(rgba[..., :3])
    lv = np.array(alpha_levels); A = lv[np.abs(a[..., None] - lv[None, None]).argmin(-1)]
    out = np.dstack([rgb, A])
    if outline:
        o = A > 0; n = np.zeros_like(o)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): n |= np.roll(np.roll(o, dy, 0), dx, 1)
        edge = n & ~o; out[edge] = list(PAL[len(pal) - len(FIXED)]) + [1]   # darkest fixed colour
    return out

def pad(x, p=1): return np.pad(x, ((p, p), (p, p), (0, 0)))
P_SHIP = pixelize(pad(S_SHIP)); P_BODY = pixelize(pad(N_BODY)); P_WING = pixelize(pad(N_WING), outline=False, alpha_levels=(0, 0.55, 1))

def img(x): return Image.fromarray((np.clip(x, 0, 1) * 255).astype(np.uint8), 'RGBA')

# ---- pixel sky: dithered bands and blobby clouds, 360x640
W, H = 360 * D, 640 * D
bayer = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
sky = [hexrgb(h) for h in ['1b2e52', '28477a', '3a6aa6', '5d93cc', '8fc0e8']]
yy, xx = np.mgrid[0:H, 0:W]
f = yy / H * (len(sky) - 1); i0 = np.floor(f).astype(int); fr = f - i0
idx = np.clip(i0 + (fr > bayer[yy % 4, xx % 4]), 0, len(sky) - 1)
bg = np.array(sky, np.float32)[idx] / 255
rng = np.random.default_rng(3)
def noise(sc):
    g = rng.random((H // sc + 2, W // sc + 2)); return np.asarray(Image.fromarray((g * 255).astype(np.uint8)).resize((W + 2 * sc, H + 2 * sc), Image.BICUBIC))[:H, :W] / 255
n = noise(60 * D) * 0.65 + noise(22 * D) * 0.25 + noise(7 * D) * 0.1
for thr, col in ((0.66, 'cfe6f7'), (0.71, 'ffffff')):
    m = (n + (yy / H) * 0.12 + (bayer[yy % 4, xx % 4] - 0.5) * 0.04) > thr
    bg[m] = np.array(hexrgb(col)) / 255
shade = ((n + yy / H * 0.12) > 0.66) & ((np.roll(n, -3 * D, 0) + yy / H * 0.12) <= 0.66)
bg[shade] = np.array(hexrgb('8fc0e8')) / 255
scene = img(np.dstack([bg, np.ones((H, W))]))

def put(sp, cx, cy, flip=False, rot=0):
    im = img(sp)
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    if rot: im = im.rotate(math.degrees(rot), resample=Image.NEAREST, expand=True)
    scene.alpha_composite(im, (int(cx - im.width / 2), int(cy - im.height / 2)))

def needler(cx, cy):
    # wings at rest angles, rotated on the pixel grid
    for flip, sx in ((False, -1), (True, 1)):
        for ry, ang, ln in ((-8, 0.47, 1.0), (-7, -0.32, 0.85)):
            w = P_WING if ln == 1 else pixelize(pad(punch(downs(parts, (16, 283, 369, 423), 10, 4), 1.1)), False, (0, 0.55, 1))
            a = -ang if not flip else ang
            put(w, cx + sx * (4 * D + w.shape[1] / 2 * math.cos(ang) - 1), cy + ry * D - abs(math.sin(ang)) * w.shape[1] / 2 * (1 if ang > 0 else -1), flip, a)
    put(P_BODY, cx, cy)

def flame(cx, cy, ln):
    cols = ['ffffff', '6ef2ff', '2a9bd6']
    for k in range(ln):
        c = np.array(hexrgb(cols[min(2, k * 3 // ln)]) + [255], np.uint8)
        wdt = 2 if k < ln * 0.5 else 1
        for dx in range(-wdt // 2, (wdt + 1) // 2 + (1 if wdt == 2 else 0)):
            if 0 <= cx + dx < W: scene.putpixel((cx + dx - (1 if wdt == 2 else 0), cy + k), tuple(c))

def bullet(cx, cy, col='ff3b6e'):
    c = hexrgb(col); core = hexrgb('ffffff')
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            d = dx * dx + dy * dy
            if d <= 5: scene.putpixel((cx + dx, cy + dy), tuple((core if d <= 1 else c) + [255]))

for x, y in ((110, 190), (250, 230), (180, 140)): needler(x * D, y * D)
for x, y in ((160, 300), (175, 330), (200, 360), (215, 395), (130, 420), (240, 440), (190, 470)): bullet(x * D, y * D)
flame(180 * D - 5 * D, 560 * D + 15 * D, 9 * D); flame(180 * D + 6 * D, 560 * D + 15 * D, 9 * D)
# seeds grafted onto the inner ring
for k in range(6):
    a = k * math.tau / 6 + 0.3; bullet(int(180 * D + math.cos(a) * 16 * D), int(560 * D + math.sin(a) * 16 * D), 'ffd27a')
put(P_SHIP, 180 * D, 560 * D)

crop = scene.crop((60 * D, 100 * D, 300 * D, 620 * D))
crop.resize((crop.width * 3 // D, crop.height * 3 // D), Image.NEAREST).save(OUT + '/pixel_screen%d.png' % D)
img(P_SHIP).save(OUT + '/pship%d.png' % D); img(P_BODY).save(OUT + '/pbody%d.png' % D)
print('done', D)
