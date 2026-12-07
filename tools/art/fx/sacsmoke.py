# Stage 2: the smoke out of the Matriarch's torn sac, as drawn pixel frames (Dec 7, Pat: "smoke effects look like
# bubbles when the egg sac is destroyed, needs work").
# The old smoke was round discs with a pale disc on top, which reads as froth. Each puff here is a cluster of lobes
# with a ragged, noise-cut edge that swells, churns and then tears apart into holes, the way the explosions' smoke does
# (explosions.py): hard colour bands lit from the top left (rule 4), a dark rim so it keeps its shape, no translucency.
# Colours are shared ramps (rule 5): bile green, olive and the bruised smoke greys for the three smokes Pat asked for
# on Dec 2 ("sickly, diseased smoke... bile green and bruised yellow"), and the deep flesh reds for the blood mist.
# The wide haze and the mist are thin veils: they keep a checker of every other pixel (pixel-art see-through) instead
# of being drawn half transparent, so every pixel on screen is still a ramp colour.
#   python3 tools/art/fx/sacsmoke.py      (writes art/pixel/ss_<colour><size><variant>_<frame>.png, merges manifest.json)
import json, math, os, sys
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from onramps import R
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT = os.path.join(ROOT, 'art', 'pixel')

# dark to light; the first step is the rim
COLS = {'g': R['bile'][0:6], 'y': R['olive'][0:4], 'b': R['smoke'][0:5], 'r': R['flesh_deep'][0:6]}
# size: canvas in art px (1 art px = 1 game unit); the game picks the nearest to a puff's reach (SS_SIZES in 11b4)
SIZES = {'s': 44, 'm': 64, 'l': 84, 'h': 112}
NF, VARIANTS = 14, 2
JOBS = [(c, s, v, False) for c in 'gyb' for s in 'sml' for v in range(VARIANTS)] + \
       [(c, 'h', 0, True) for c in 'gyb'] + [('r', 's', v, True) for v in range(VARIANTS)]
B4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16

def noise(rng, n, scale):
    g = rng.random((n // scale + 3, n // scale + 3)).astype(np.float32)
    a = np.asarray(Image.fromarray((g * 255).astype(np.uint8)).resize((g.shape[1] * scale, g.shape[0] * scale), Image.BICUBIC), np.float32)[:n, :n] / 255
    return (a - a.min()) / max(1e-6, a.max() - a.min())

def puff(col, size, var, veil):
    N = SIZES[size]; ramp = [tuple(int(x) for x in c) for c in COLS[col]]
    rng = np.random.default_rng(ord(col) * 1000 + N * 10 + var)
    c = N / 2; RR = N * 0.42
    nl = 6 if not veil else 5
    lobes = [(0.0, 0.0, 0.6, 0.0, 0.0)]
    for i in range(nl - 1):
        a = i / (nl - 1) * 2 * math.pi + rng.uniform(-0.4, 0.4); d = rng.uniform(0.35, 0.6)
        lobes.append((a, d, rng.uniform(0.38, 0.55), rng.uniform(0.0, 0.25), rng.uniform(-0.25, 0.25)))
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float32) + 0.5
    n1 = noise(rng, N, max(3, N // 9)); n2 = noise(rng, N, max(2, N // 22))
    tear = 0.6 * n1 + 0.4 * n2
    th = np.tile(B4, (N // 4 + 1, N // 4 + 1))[:N, :N]
    frames = []
    for f in range(NF):
        u = f / (NF - 1)
        dens = np.zeros((N, N), np.float32); lt = np.zeros((N, N), np.float32)
        for (a, d, rr, dl, spin) in lobes:
            k = max(0.0, (u - dl) / (1 - dl)) if dl < 1 else 0
            if u < dl * 0.6: continue
            grow = 1 - (1 - min(1, k * 1.6)) ** 3                  # swells fast, then hangs
            an = a + spin * u * 2                                   # the lobes churn slowly round each other
            lx = c + math.cos(an) * d * RR * (0.55 + 0.45 * grow); ly = c + math.sin(an) * d * RR * 0.8 * (0.55 + 0.45 * grow) - u * N * 0.04
            rad = RR * rr * (0.45 + 0.55 * grow) * (1 + 0.15 * u)
            ang = np.arctan2(yy - ly, xx - lx)
            wob = 1 + 0.14 * np.sin(ang * 4 + a * 7 + u * 2) + 0.3 * (n2 - 0.5)   # ragged, not round
            dd = 1 - np.hypot(xx - lx, yy - ly) / (rad * wob)
            # each lobe lit on its own top-left shoulder and shaded under, so the cloud reads as billows over billows
            # (not one ball with pale spots, which is what read as bubbles)
            l1 = 0.55 * dd + 0.5 * ((lx - xx) + (ly - yy)) / (rad * 1.6)
            win = dd > dens; lt = np.where(win, l1, lt); dens = np.maximum(dens, dd)
        inside = dens > 0
        erode = max(0.0, (u - 0.5) / 0.5) ** 1.3                  # holes open where the noise is low, wider as it thins
        alive = inside & (tear + dens * 0.7 > erode * 1.35)
        if veil:                                                   # see-through: every other pixel, thinner toward the edge
            alive &= th < np.clip(0.35 + dens * 0.9, 0, 0.5)
        lit = lt + 0.25 * ((c - xx) + (c - yy)) / N + 0.1 * (n2 - 0.5) + 0.12 - 0.2 * u
        n = len(ramp) - 1
        lv = 1 + np.clip((lit * n * 1.1).astype(np.int32), 0, n - 1)
        md = np.asarray(Image.fromarray(lv.astype(np.uint8)).filter(ImageFilter.ModeFilter(3)), np.int32)   # bands, not speckle
        lv = np.where(md > 0, md, lv)
        im = np.zeros((N, N, 4), np.uint8)
        for i, cc in enumerate(ramp): im[alive & (lv == i)] = cc + (255,)
        if not veil:
            rim = alive & ~(np.roll(alive, 1, 0) & np.roll(alive, -1, 0) & np.roll(alive, 1, 1) & np.roll(alive, -1, 1))
            im[rim] = ramp[0] + (255,)
            op = im[..., 3] > 0
            nb = np.roll(op, 1, 0).astype(int) + np.roll(op, -1, 0) + np.roll(op, 1, 1) + np.roll(op, -1, 1)
            im[op & (nb == 0)] = 0
        frames.append(im)
    return frames

def main():
    mp = os.path.join(OUT, 'manifest.json'); man = json.load(open(mp))
    for k in [k for k in man if k.startswith('ss_')]: del man[k]
    for fn in os.listdir(OUT):
        if fn.startswith('ss_') and fn.endswith('.png'): os.remove(os.path.join(OUT, fn))
    n = 0
    for col, size, var, veil in JOBS:
        for f, im in enumerate(puff(col, size, var, veil)):
            name = 'ss_%s%s%d_%d' % (col, size, var, f)
            Image.fromarray(im, 'RGBA').save(os.path.join(OUT, name + '.png'), optimize=True)
            man[name] = {'w': im.shape[1], 'h': im.shape[0], 'px': 0.0, 'py': 0.0}; n += 1
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
    print(n, 'sac smoke frames')
if __name__ == '__main__': main()
