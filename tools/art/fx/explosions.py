# GRAFT v34 explosions: frame-by-frame pixel blasts in three sizes, a few variations each.
# Each blast is a cluster of lobes that swell, burn from white through yellow and orange to red, then cool into
# smoke that tears apart into holes. Colours come in hard bands from one fixed palette (no dither, no smoothing),
# so every frame reads as drawn pixel art at the game's 2 pixels per game unit.
#   python3 tools/art/fx/explosions.py [sizes]   (writes art/pixel/xp_<size><variant>_<frame>.png and merges manifest.json)
import json, math, os
import numpy as np
from PIL import Image, ImageFilter
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT = os.path.join(ROOT, 'art', 'pixel')
def hx(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
# Dec 6 (Pat: "i want vibrant explosions"): the shared fire and smoke ramps (tools/art/onramps.py R['fire'], R['smoke']),
# fire hot to cold, smoke dark to light. Frames are drawn at art size (1 px = 1 game unit = 2 screen px, rule 1).
import sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from onramps import R
FIRE = list(reversed(R['fire']))              # white-hot first
SMOKE = list(R['smoke'])
# size: (canvas px, frames, lobes); the game picks the size from the blast's strength (BLAST_SIZES in 07-helpers.js)
SIZES = {'s': (84, 14, 5), 'm': (112, 16, 7), 'l': (176, 18, 9),
         # Dec 11 (Pat: blasts "quite big and generous"): two bigger sizes for the Stage 1 new-look test (07-helpers.js BLAST_BIG)
         'x': (288, 20, 11), 'h': (400, 22, 13)}
VARIANTS = 3

def smooth_noise(rng, n, scale):
    """Value noise in 0..1 at roughly `scale` px per feature."""
    g = rng.random((n // scale + 3, n // scale + 3)).astype(np.float32)
    im = Image.fromarray((g * 255).astype(np.uint8)).resize((g.shape[1] * scale, g.shape[0] * scale), Image.BICUBIC)
    a = np.asarray(im, np.float32)[:n, :n] / 255.0
    return (a - a.min()) / max(1e-6, a.max() - a.min())

def blast(size, var):
    N, NF, NL = SIZES[size]
    N //= 2                                       # art pixels (the canvas sizes above are screen pixels)
    rng = np.random.default_rng({'s': 11, 'm': 23, 'l': 37, 'x': 53, 'h': 71}[size] * 100 + var)
    c = N / 2; R = N * 0.40                       # final reach of the lobes
    lobes = [(0.0, 0.0, 0.62, 0.0)]                # (dx, dy, radius as a share of R, start delay as a share of the run)
    for i in range(NL - 1):
        a = rng.uniform(0, 2 * math.pi); d = rng.uniform(0.25, 0.55)
        lobes.append((math.cos(a) * d, math.sin(a) * d * 0.9, rng.uniform(0.3, 0.48), rng.uniform(0.02, 0.22)))
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float32) + 0.5
    n1 = smooth_noise(rng, N, max(3, N // 14)); n2 = smooth_noise(rng, N, max(2, N // 28))
    tear = 0.6 * n1 + 0.4 * n2                    # where the smoke breaks up first (low values)
    ang = np.arctan2(yy - c, xx - c)
    frames = []
    for f in range(NF):
        u = f / (NF - 1)                          # 0 .. 1 through the run
        if f == 0:                                # the opening flash: a hard white star
            im = np.zeros((N, N, 4), np.uint8); r = N * 0.12
            d = np.hypot(xx - c, yy - c); arm = np.minimum(np.abs(xx - c), np.abs(yy - c))
            star = (d < r) | ((arm < 0.6) & (d < r * 2.8)) | ((np.abs(np.abs(xx - c) - np.abs(yy - c)) < 0.7) & (d < r * 1.8))
            im[star] = FIRE[2] + (255,); im[(d < r * 0.8) | ((arm < 0.6) & (d < r * 1.6))] = FIRE[1] + (255,); im[d < r * 0.5] = FIRE[0] + (255,)
            frames.append(im); continue
        dens = np.zeros((N, N), np.float32); core = np.zeros((N, N), np.float32)
        for (dx, dy, rr, dl) in lobes:
            k = max(0.0, (u - dl) / (1 - dl))
            if k <= 0: continue
            grow = 1 - (1 - k) ** 4               # swells fast, then hangs
            rad = R * rr * (0.5 + 0.6 * grow) * (1 + 0.2 * u)
            lx, ly = c + dx * R * (0.6 + 0.5 * grow), c + dy * R * (0.6 + 0.5 * grow) - u * N * 0.05   # smoke drifts up a little
            wob = 1 + 0.16 * np.sin(ang * 5 + dx * 9 + f * 0.2) + 0.22 * (n2 - 0.5)
            d = np.hypot(xx - lx, yy - ly) / (rad * wob)
            dens = np.maximum(dens, 1 - d)
            core = np.maximum(core, (1 - d) * (1 - 0.6 * k))
        inside = dens > 0
        heat = max(0.0, 1.38 - u * 1.6)           # how hot the whole blast still is (holds its colour a little longer)
        lit = ((c - xx) + (c - yy)) / N            # light from the top left (rule 4): that side of each lobe burns hotter
        temp = heat * (0.42 + 0.95 * core) + 0.12 * (n1 - 0.5) + 0.22 * heat * lit
        # holes: the smoke tears where the noise is low, more and more as it cools
        erode = max(0.0, (u - 0.38) / 0.62) ** 1.2
        alive = inside & (tear + dens * 0.6 > erode * 1.25)
        im = np.zeros((N, N, 4), np.uint8)
        TH = [1.2, 1.08, 0.9, 0.72, 0.58, 0.49, 0.42, 0.36, 0.3, 0.24, 0.19, 0.14]   # one band per fire step
        idx = np.full((N, N), -1, np.int32)
        for i, th in enumerate(TH):
            idx[(idx < 0) & (temp > th)] = i
        # bands, not speckle: each fire pixel takes the commonest step around it (the hard bands of drawn pixel art)
        md = np.asarray(Image.fromarray((idx + 1).astype(np.uint8)).filter(ImageFilter.ModeFilter(3)), np.int32) - 1
        idx = np.where(idx >= 0, np.where(md >= 0, md, idx), idx)
        # the two darkest fire steps cool straight into smoke: left in, they read as maroon paint over the smoke (Pat, 8:02 PM)
        idx[idx >= len(FIRE) - 2] = -1
        fire = alive & (idx >= 0)
        smoke = alive & (idx < 0)
        for i, col in enumerate(FIRE): im[fire & (idx == i)] = col + (255,)
        # smoke: lit from the upper left, shaded by how deep inside the cloud a pixel is
        lit = dens + 0.35 * ((c - xx) + (c - yy)) / N + 0.25 * (n2 - 0.5)
        lv = np.clip((lit * 5.2).astype(np.int32), 0, len(SMOKE) - 1)
        for i, col in enumerate(SMOKE): im[smoke & (lv == i)] = col + (255,)
        # a dark rim where smoke meets air, so the cloud keeps its shape against bright backgrounds
        a = alive.copy(); rim = a & ~(np.roll(a, 1, 0) & np.roll(a, -1, 0) & np.roll(a, 1, 1) & np.roll(a, -1, 1))
        im[rim & smoke] = SMOKE[0] + (255,)
        # tidy: drop lone pixels with no opaque neighbour
        op = im[..., 3] > 0
        nb = np.roll(op, 1, 0).astype(int) + np.roll(op, -1, 0) + np.roll(op, 1, 1) + np.roll(op, -1, 1)
        im[op & (nb == 0)] = 0
        frames.append(im)
    return frames

def main():
    mp = os.path.join(OUT, 'manifest.json'); man = json.load(open(mp))
    sizes = sys.argv[1:] or list(SIZES)          # e.g. `explosions.py x h` writes only those sizes
    for k in [k for k in man if k.startswith('xp_') and k[3] in sizes]: del man[k]
    n = 0
    for size in sizes:
        for v in range(VARIANTS):
            for f, im in enumerate(blast(size, v)):
                name = 'xp_%s%d_%d' % (size, v, f)
                Image.fromarray(im, 'RGBA').save(os.path.join(OUT, name + '.png'), optimize=True)
                N = im.shape[0]; man[name] = {'w': N, 'h': N, 'px': 0.0, 'py': 0.0}; n += 1
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
    print(n, 'explosion frames')
if __name__ == '__main__': main()
