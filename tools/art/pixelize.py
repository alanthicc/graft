"""Turn every hi-res sprite in art/sprites into pixel art in art/pixel: PXS pixels per game unit,
one shared palette, a dark 1-pixel outline. Also bakes the scrolling pixel sky tiles.
Run after tools/art/import.py (and tools/render/models.py): python3 tools/art/pixelize.py
The build uses art/pixel when it exists (node tools/build.mjs --painted uses art/sprites)."""
import json, os, numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
SRC, OUT = os.path.join(ROOT, 'art', 'sprites'), os.path.join(ROOT, 'art', 'pixel')
PXS = 2
FIXED = ['120c18', '2a1f36', 'ffffff', 'ff3b6e', 'ff8fc4', '6ef2ff', '2a9bd6', 'ffd27a', 'ffb347',
         '0c1a33', '13284a', '1b3a63', '24507e', '3a6aa6', '5d93cc', '8fc0e8', 'cfe6f7', 'f2d6c4']
NO_OUTLINE = ('_glow', 'ship_organ', 'needler_wing')
SOFT_ALPHA = ('needler_wing',)
# the scale each sprite is drawn at in the game, so the pixels land 1:1 on the screen's pixel grid
GAME_SCALE = {'drone': 0.62, 'sower': 0.85, 'needler': 0.78, 'bloom': 0.75, 'husk': 1.05, 'warden_heart': 1.05, 'warden_hot': 1.05,
              'warden_calc': 1.05, 'warden_knot': 0.9, 'needler_body': 0.9, 'needler_body_glow': 0.9, 'needler_wing': 0.9}
hexrgb = lambda h: [int(h[i:i + 2], 16) for i in (0, 2, 4)]

def load(name):
    im = np.asarray(Image.open(os.path.join(SRC, name + '.png')).convert('RGBA')).astype(np.float32) / 255
    return im

def downs(rgba, W, H):
    pm = np.dstack([rgba[..., :3] * rgba[..., 3:4], rgba[..., 3]])
    im = Image.fromarray((pm * 255).astype(np.uint8), 'RGBA').resize((W * 4, H * 4), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(radius=3, percent=150, threshold=2)).resize((W, H), Image.BOX)
    a = np.asarray(im).astype(np.float32) / 255
    rgb = np.where(a[..., 3:] > 0.01, a[..., :3] / np.maximum(a[..., 3:], 0.01), 0)
    return np.dstack([np.clip(rgb, 0, 1), a[..., 3]])

def punch(rgba, amt=1.2):
    rgb = rgba[..., :3]; m = rgb.mean(-1, keepdims=True)
    rgb = np.clip((rgb - 0.5) * amt + 0.5, 0, 1); rgb = np.clip(m + (rgb - m) * 1.2, 0, 1)
    return np.dstack([rgb, rgba[..., 3]])

def main():
    os.makedirs(OUT, exist_ok=True)
    man = json.load(open(os.path.join(SRC, 'manifest.json')))
    small = {}
    for k, d in man.items():
        k_ = GAME_SCALE.get(k, 1)
        W, H = max(1, round(d['w'] * PXS * k_)), max(1, round(d['h'] * PXS * k_))
        small[k] = punch(downs(load(k), W, H), 1.05 if k.endswith('_glow') else 1.2)
    sheet = np.concatenate([v[..., :3][v[..., 3] > 0.5] for k, v in small.items() if not k.endswith('_glow')])
    q = Image.fromarray((sheet[None] * 255).astype(np.uint8), 'RGB').quantize(40, method=Image.MEDIANCUT)
    PAL = np.array(np.array(q.getpalette()[:120]).reshape(-1, 3).tolist() + [hexrgb(h) for h in FIXED], np.float32) / 255
    dark = PAL[40]
    out_man = {}
    for k, v in small.items():
        rgb = PAL[((v[..., :3][..., None, :] - PAL[None, None]) ** 2).sum(-1).argmin(-1)]
        a = v[..., 3]
        if k.endswith('_glow'): A = np.round(a * 3) / 3                      # glow keeps a few soft steps
        elif k.startswith(SOFT_ALPHA): A = np.select([a > 0.75, a > 0.2], [1.0, 0.55], 0)
        else: A = (a > 0.5).astype(np.float32)
        img = np.dstack([rgb, A])
        if not k.endswith(NO_OUTLINE) and not k.startswith(NO_OUTLINE):
            img = np.pad(img, ((1, 1), (1, 1), (0, 0))); o = img[..., 3] > 0; n = np.zeros_like(o)
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): n |= np.roll(np.roll(o, dy, 0), dx, 1)
            img[n & ~o] = list(dark) + [1]
            pad = 1 / PXS
        else: pad = 0
        png8(Image.fromarray((img * 255 + 0.5).astype(np.uint8), 'RGBA'), os.path.join(OUT, k + '.png'))
        k_ = GAME_SCALE.get(k, 1)
        e = dict(man[k]); e['w'] = round(img.shape[1] / PXS / k_, 3); e['h'] = round(img.shape[0] / PXS / k_, 3)
        out_man[k] = e
    sky(PAL)
    out_man['sky_sea'] = dict(w=360, h=640)
    for k in ('sky_far', 'sky_near'): out_man[k] = dict(w=360, h=640 * fluffy_stretch())
    json.dump(out_man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1, sort_keys=True)
    print('pixel sprites:', len(out_man))

def fluffy_stretch():
    import clouds
    return clouds.STRETCH

def png8(im, path):
    """save as an indexed PNG when the sprite has 256 colours or fewer (it always should), else as full colour"""
    if len(set(im.get_flattened_data() if hasattr(im, "get_flattened_data") else im.getdata())) <= 256: im.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(path, optimize=True)
    else: im.save(path, optimize=True)

def sky(PAL):
    """three seamless tiles, 360x640 game units at PXS: the sea far below, a far cloud deck, near clouds"""
    W, H = 360 * PXS, 640 * PXS
    rng = np.random.default_rng(7)
    bayer = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
    yy, xx = np.mgrid[0:H, 0:W]; B = bayer[yy % 4, xx % 4]
    def noise(cells_x, cells_y):
        g = rng.random((cells_y, cells_x))
        g3 = np.tile(g, (3, 3))                                         # wrap so the tile is seamless
        big = np.asarray(Image.fromarray((g3 * 255).astype(np.uint8)).resize((W * 3, H * 3), Image.BICUBIC)).astype(np.float32) / 255
        return big[H:2 * H, W:2 * W]
    def save(name, rgba):
        png8(Image.fromarray((np.clip(rgba, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA'), os.path.join(OUT, name + '.png'))
    def cols(*hs): return np.array([hexrgb(h) for h in hs], np.float32) / 255
    # the sea: three deep blues, dithered, with a few sun glints
    n = noise(6, 10) * 0.6 + noise(18, 32) * 0.3 + noise(60, 100) * 0.1
    c = cols('081428', '0d1f3d', '132c52')
    f = np.clip((n - 0.3) / 0.4, 0, 0.999) * (len(c) - 1); i0 = np.floor(f).astype(int)
    idx = np.clip(i0 + ((f - i0) > B), 0, len(c) - 1)
    sea = np.dstack([c[idx], np.ones((H, W))])
    gl = (noise(90, 160) > 0.9) & (n > 0.6) & (rng.random((H, W)) > 0.9)
    sea[gl] = list(cols('3f6fa6')[0]) + [1]
    save('sky_sea', sea)
    # cloud layers: solid pale shapes with a lit top edge and a shadowed bottom edge
    def clouds(name, cx, cy, thr, tones, alpha=1.0):
        """banded pixel clouds: the noise is a height map, lit from the upper left; tones run dark to light and
        neighbouring bands are joined with a 4x4 ordered dither"""
        n = noise(cx, cy) * 0.64 + noise(cx * 3, cy * 3) * 0.28 + noise(cx * 9, cy * 9) * 0.08
        m = n > thr + (B - 0.5) * 0.012
        sh = PXS * 5
        grad = n - np.roll(np.roll(n, sh, 0), sh, 1)                     # brighter where the surface faces the light
        depth = np.clip((n - thr) / 0.12, 0, 1)
        v = np.clip(0.45 + grad * 9 + depth * 0.25, 0, 0.999)
        c = cols(*tones); f = v * (len(c) - 1); i0 = np.floor(f).astype(int)
        idx = np.clip(i0 + ((f - i0) > B), 0, len(c) - 1)
        img = np.zeros((H, W, 4), np.float32)
        img[..., :3] = c[idx]; img[..., 3] = m * alpha
        edge = m & ~np.roll(m, -PXS, 0)                                   # a dark underside line
        img[edge, :3] = c[0] * 0.8
        save(name, img)
    import clouds as fluffy                                             # the cloud layers live in clouds.py
    fluffy.main()

if __name__ == '__main__':
    main()
