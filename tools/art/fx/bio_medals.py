"""Bio Stage 2 medals: Pat's Gemini star medals (art/gen/bioarmour/medal_stars_gemini_v1.png) cut to
16 turn frames each, bm_<tier>_<k> (0 bronze, 1 silver, 2 gold).
The ribbon stays still and the star turns on its ring under it. Filtered shrink of the rendered picture
(premultiplied alpha), one palette per tier, 1 px ink outline, back side mirrored and darker.
Sprite centre = star centre (manifest py), so the game's corner brackets sit around the star."""
import json, math, os
import numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(__file__), '..', '..', '..')
SRC = os.path.join(ROOT, 'art/gen/bioarmour/medal_stars_gemini_v1.png')
OUT = os.path.join(ROOT, 'art/pixel')
K = 0.074            # art px per source px
SPLIT = 342          # narrowest row between ribbon and ring: above = ribbon, below = ring + star
CUT = (200, 260)     # straight ribbon rows taken out so the medal is not too tall
SPIN = 16
INK = (12, 14, 18)
MAG = np.array([255, 0, 255], float)

def keyed(a):
    """RGBA float from a magenta-backed crop: alpha by distance to magenta, magenta unmixed from edges."""
    d = np.abs(a - MAG).sum(2)
    al = np.clip((d - 40) / 160.0, 0, 1)
    rgb = a.copy()
    m = al > 0.02
    rgb[m] = np.clip((a[m] - (1 - al[m, None]) * MAG) / al[m, None], 0, 255)
    return np.dstack([rgb, al])

def shrink(rgba, w, h):
    """premultiplied filtered shrink to w x h, then a hard alpha edge"""
    pm = rgba.copy(); pm[..., :3] *= pm[..., 3:4]
    chans = [np.array(Image.fromarray(pm[..., i].astype(np.float32), 'F').resize((w, h), Image.LANCZOS)) for i in range(4)]
    out = np.dstack(chans)
    al = np.clip(out[..., 3], 0, 1)
    rgb = np.where(al[..., None] > 0.01, out[..., :3] / np.maximum(al[..., None], 1e-3), 0)
    return np.clip(rgb, 0, 255), al >= 0.5

def outline(rgb, solid):
    H, W = solid.shape
    ink = np.zeros_like(solid)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        s = np.zeros_like(solid)
        s[max(0, dy):H + min(0, dy), max(0, dx):W + min(0, dx)] = solid[max(0, -dy):H + min(0, -dy), max(0, -dx):W + min(0, -dx)]
        ink |= s
    ink &= ~solid
    return ink

def main():
    a = np.array(Image.open(SRC).convert('RGB')).astype(float)
    d = np.abs(a - MAG).sum(2) > 90
    cols = np.nonzero(d.any(0))[0]
    segs, s, p = [], cols[0], cols[0]
    for c in cols[1:]:
        if c > p + 5: segs.append((s, p)); s = c
        p = c
    segs.append((s, p))
    man = json.load(open(os.path.join(OUT, 'manifest.json')))
    for tier, (x0, x1) in enumerate(segs):
        rows = np.nonzero(d[:, x0:x1 + 1].any(1))[0]; y0, y1 = rows[0], rows[-1]
        crop = keyed(a[y0:y1 + 1, x0 - 2:x1 + 3])
        sp = SPLIT - y0
        rib = np.concatenate([crop[:CUT[0] - y0], crop[CUT[1] - y0:sp]])
        star = crop[sp:]
        sw = round(star.shape[1] * K) | 1; sh = round(star.shape[0] * K)
        rw = round(rib.shape[1] * K); rh = round(rib.shape[0] * K)
        # ribbon only covers its own columns: trim to its opaque width before shrinking
        rcols = np.nonzero((rib[..., 3] > 0.5).any(0))[0]
        rib = rib[:, rcols[0]:rcols[-1] + 1]; rw = round(rib.shape[1] * K)
        rrgb, rsol = shrink(rib, rw, rh)
        W, H = sw + 2, rh + sh + 2          # +1 px ink each side
        cx = W // 2
        frames = []
        for k in range(SPIN):
            c = math.cos(k / SPIN * 2 * math.pi)
            w = max(2, round(sw * abs(c)))
            if (sw - w) % 2: w += 1 if w < sw else -1
            st = star if c >= 0 else star[:, ::-1]
            srgb, ssol = shrink(st, w, sh)
            if c < 0: srgb = srgb * 0.78 + np.array([30, 26, 34]) * 0.22
            img = np.zeros((H, W, 3)); sol = np.zeros((H, W), bool)
            rx = cx - rw // 2
            img[1:1 + rh, rx:rx + rw][rsol] = rrgb[rsol]; sol[1:1 + rh, rx:rx + rw] |= rsol
            sx = cx - w // 2
            reg = (slice(1 + rh, 1 + rh + sh), slice(sx, sx + w))
            img[reg][ssol] = srgb[ssol]; sol[reg] |= ssol
            frames.append((img, sol))
        # one palette per tier, from every frame
        allpx = np.concatenate([f[0][f[1]] for f in frames]).astype(np.uint8)
        pal_im = Image.fromarray(allpx.reshape(1, -1, 3)).quantize(colors=40, method=Image.MEDIANCUT, dither=Image.NONE)
        for k, (img, sol) in enumerate(frames):
            q = np.array(Image.fromarray(img.astype(np.uint8)).quantize(palette=pal_im, dither=Image.NONE).convert('RGB'))
            ink = outline(img, sol)
            out = np.zeros((H, W, 4), np.uint8)
            out[sol, :3] = q[sol]; out[sol, 3] = 255
            out[ink, :3] = INK; out[ink, 3] = 255
            big = Image.fromarray(out, 'RGBA').resize((W * 2, H * 2), Image.NEAREST)
            name = f'bm_{tier}_{k}'
            big.save(os.path.join(OUT, name + '.png'))
            # star centre: the star's own middle row
            scy = 1 + rh + sh * 0.52
            man[name] = {'w': float(W), 'h': float(H), 'px': 0.0, 'py': round(scy - H / 2, 2)}
        print('tier', tier, 'size', W, H, 'star', sw, sh, 'ribbon', rw, rh)
    json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1, sort_keys=True)

if __name__ == '__main__':
    main()
