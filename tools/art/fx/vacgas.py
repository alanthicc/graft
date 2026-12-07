# Stage 2: the gas out of the Matriarch's torn sac, as it behaves in a vacuum (Dec 7, Pat on v161: "smoke needs work,
# and i might need to see how dust and smoke behave in space").
# With no air there is nothing to billow against: gas let out into space flies apart at the speed it left with and never
# slows, rises or curls. Every part keeps its own speed, so the cloud keeps its shape and simply grows, like a picture
# being enlarged, while it thins out fast (the same gas over a volume growing as the cube of its size). So each cloud
# here has a fixed, lumpy pattern (clumps stretched outward, the way a burst throws them) that scales up frame by frame;
# its fill thins from solid to every other pixel to a scatter of single pixels and is gone, which is pixel-art
# see-through, never blended. Sunlight comes from the top left (rule 4): the lit side takes the ramp's lighter steps,
# the far side the darkest, with no ink rim (gas has no edge to outline).
# Colours: shared bile green, olive and the bruised smoke greys (Pat, Dec 2: "sickly, diseased smoke").
#   python3 tools/art/fx/vacgas.py      (writes art/pixel/vg_<colour><size><variant>_<frame>.png, merges manifest.json)
import json, math, os, sys
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from onramps import R
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT = os.path.join(ROOT, 'art', 'pixel')

COLS = {'g': R['bile'][2:8], 'y': R['olive'][1:6], 'b': R['smoke'][0:5]}
# size: canvas in art px, start and end radius (the cloud's growth is drawn into the frames; it moves at constant speed in
# the game); 'c' the main cloud out of the tear, 's' the smaller clots flung out ahead of it
SIZES = {'c': (208, 30, 100), 's': (88, 9, 42)}
NF, VARIANTS = 16, 3
B8 = np.array([[0, 32, 8, 40, 2, 34, 10, 42], [48, 16, 56, 24, 50, 18, 58, 26], [12, 44, 4, 36, 14, 46, 6, 38],
               [60, 28, 52, 20, 62, 30, 54, 22], [3, 35, 11, 43, 1, 33, 9, 41], [51, 19, 59, 27, 49, 17, 57, 25],
               [15, 47, 7, 39, 13, 45, 5, 37], [63, 31, 55, 23, 61, 29, 53, 21]]) / 64

def noise(rng, n, scale):
    g = rng.random((n // scale + 3, n // scale + 3)).astype(np.float32)
    a = np.asarray(Image.fromarray((g * 255).astype(np.uint8)).resize((g.shape[1] * scale, g.shape[0] * scale), Image.BICUBIC), np.float32)[:n, :n] / 255
    return (a - a.min()) / max(1e-6, a.max() - a.min())

def cloud(col, size, var):
    N, r0, r1 = SIZES[size]; ramp = [tuple(int(x) for x in c) for c in COLS[col]]
    rng = np.random.default_rng(ord(col) * 7919 + N * 31 + var)
    c = N / 2
    # the pattern in the cloud's own coordinates (radius 1), so it only scales: lumps, and streaks along the radius
    M = 96
    yy, xx = (np.mgrid[0:M, 0:M].astype(np.float32) + 0.5) / M * 2 - 1
    rr = np.hypot(xx, yy); th = np.arctan2(yy, xx)
    lump = 0.65 * noise(rng, M, 12) + 0.35 * noise(rng, M, 5)
    streak = np.zeros_like(rr)
    for k in range(rng.integers(7, 12)):                       # clumps thrown outward, stretched along their path
        a = rng.uniform(-math.pi, math.pi); w = rng.uniform(0.09, 0.2)
        d = np.angle(np.exp(1j * (th - a)))
        streak = np.maximum(streak, np.exp(-(d / w) ** 2) * rng.uniform(0.5, 1.0))
    shape = 0.85 + 0.2 * (lump - 0.5) + 0.3 * streak            # the edge: lumpy, pushed out where a clump flies
    dens0 = np.clip(1 - (rr / shape) ** 2, 0, 1) * (0.7 + 0.5 * lump) * (0.85 + 0.3 * streak)
    lit0 = np.clip(0.5 - 0.5 * (xx + yy) / 1.2 + 0.08 * (lump - 0.5), 0, 1)   # sunlit top left, far side dark
    frames = []
    for f in range(NF):
        u = f / (NF - 1)
        r = r0 + (r1 - r0) * u
        thin = (r0 / r) ** 1.15                                 # the fill thins as the cloud grows
        # sample the fixed pattern at this size
        Y, X = np.mgrid[0:N, 0:N].astype(np.float32) + 0.5
        sx = ((X - c) / r + 1) / 2 * M; sy = ((Y - c) / r + 1) / 2 * M
        ok = (sx >= 0) & (sy >= 0) & (sx < M) & (sy < M)
        ix = np.clip(sx.astype(int), 0, M - 1); iy = np.clip(sy.astype(int), 0, M - 1)
        dn = np.where(ok, dens0[iy, ix], 0) * thin * 2.4
        lt = np.where(ok, lit0[iy, ix], 0)
        th8 = np.tile(B8, (N // 8 + 1, N // 8 + 1))[:N, :N]
        alive = dn > th8 * 0.9 + 0.04
        n = len(ramp)
        lv = np.clip((lt * n * (0.75 + 0.4 * min(1, dn.max()))).astype(int), 0, n - 1)
        lv = np.clip(lv - int(u * 2.4), 0, n - 1)                  # it dims as it thins
        md = np.asarray(Image.fromarray(lv.astype(np.uint8)).filter(ImageFilter.ModeFilter(5)), np.int32)   # bands, not speckle
        lv = np.where(alive, md, lv)
        im = np.zeros((N, N, 4), np.uint8)
        for i, cc in enumerate(ramp): im[alive & (lv == i)] = cc + (255,)
        frames.append(im)
    return frames

def main():
    mp = os.path.join(OUT, 'manifest.json'); man = json.load(open(mp))
    for k in [k for k in man if k.startswith('vg_')]: del man[k]
    for fn in os.listdir(OUT):
        if fn.startswith('vg_') and fn.endswith('.png'): os.remove(os.path.join(OUT, fn))
    n = 0
    for col in COLS:
        for size in SIZES:
            for var in range(VARIANTS):
                for f, im in enumerate(cloud(col, size, var)):
                    name = 'vg_%s%s%d_%d' % (col, size, var, f)
                    Image.fromarray(im, 'RGBA').save(os.path.join(OUT, name + '.png'), optimize=True)
                    man[name] = {'w': im.shape[1], 'h': im.shape[0], 'px': 0.0, 'py': 0.0}; n += 1
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
    print(n, 'vacuum gas frames')
if __name__ == '__main__': main()
