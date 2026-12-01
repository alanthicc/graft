# GRAFT v36: roll frames for the player's ship, made from the hull art itself.
# The flat top-down hull is given a body: a thin wing and a raised spine (the fuselage swells toward the
# centreline), with a plated belly underneath. That shape is turned about the ship's long axis in 15 degree
# steps from level to belly-up, lit from the upper left, drawn with a depth test so the near wing hides the far
# one, outlined in ink and snapped back to a small palette so each frame reads as hand pixels.
# The game mirrors a frame for the other roll direction. The first few steps are the banks (30, 45, 60 degrees
# in play), and the whole set is the corkscrew at the end of a stage.
#   python3 tools/art/steel/roll.py [outdir]   (no outdir: writes art/pixel/<ship>_r1..12.png and the manifest)
#   python3 tools/art/steel/roll.py --rival    (the rival's st_rival_r1..4, the banks only)
import json, math, os, sys
from PIL import Image
import numpy as np

ROOT = os.path.join(os.path.dirname(__file__), '..', '..', '..')
PIX = os.path.join(ROOT, 'art', 'pixel')
SHIPS = ['st_ship', 'st_ship_s2', 'st_ship_s3', 'st_ship_s4', 'st_ship_s5']
STEP = 15
N = 12                       # frames 1..12 cover 15..180 degrees; frame 0 is the hull art
INK = np.array([11, 13, 18], float)
LIGHT = np.array([-0.45, -0.35, 0.82]); LIGHT /= np.linalg.norm(LIGHT)
SS = 4                       # sub-samples per source pixel along each axis

def lum(c): return 0.3 * c[..., 0] + 0.59 * c[..., 1] + 0.11 * c[..., 2]

def body(a):
    """Heights of the top and bottom surfaces for every source pixel, and the slope of the top across x."""
    h, w = a.shape[:2]; cx = w / 2
    xs = (np.arange(w) + 0.5 - cx)[None, :].repeat(h, 0)
    # the fuselage is the run of solid pixels round the centreline in each row; its half-width sets the swell
    solid = a[..., 3] > 0
    fw = np.zeros(h)
    for y in range(h):
        x0 = int(cx); r = 0
        while x0 + r < w and x0 - r - 1 >= 0 and solid[y, x0 + r] and solid[y, x0 - r - 1]: r += 1
        fw[y] = min(max(r, 3), 9)
    fw = np.convolve(np.pad(fw, 4, mode='edge'), np.ones(9) / 9, mode='valid')[:, None]
    g = np.exp(-(xs / (fw * 0.8)) ** 2)
    top = 1.3 + 6.5 * g * (fw / 9)
    bot = -(1.0 + 4.0 * g * (fw / 9))
    dtop = 6.5 * (fw / 9) * g * (-2 * xs / (fw * 0.8) ** 2)
    return xs, top, bot, dtop

def belly_of(rgb):
    """The underside: the same panels in a darker, cooler, plated steel, the open chamber closed over."""
    L = lum(rgb)
    red = (rgb[..., 0] > rgb[..., 2] + 8) & (rgb[..., 0] > rgb[..., 1] + 10)
    b = np.stack([L * 0.62 + 6, L * 0.66 + 8, L * 0.74 + 14], -1)
    # the chamber is closed over by belly plating; graft growth that reaches through shows as dark red veins
    b[red & (L < 70)] = [52, 58, 70]
    b[red & (L >= 70)] = [96, 40, 50]
    hot = (rgb[..., 0] > 200) & (rgb[..., 1] < 140)            # the red stripes become dull marker lines
    b[hot] = [128, 56, 66]
    return np.clip(b, 0, 255)

def frame(src, deg, pal):
    a = np.asarray(src, float); h, w = a.shape[:2]; cx = w / 2
    rgb = a[..., :3]; solid = a[..., 3] > 0
    xs, top, bot, dtop = body(a)
    belly = belly_of(rgb)
    th = math.radians(deg); c, s = math.cos(th), math.sin(th)
    col = np.zeros((h, w, 3)); zb = np.full((h, w), -1e9); hit = np.zeros((h, w), bool)
    ys, xs_i = np.nonzero(solid)
    offs = (np.arange(SS) + 0.5) / SS - 0.5

    def splat(dx, z, y, colr, nrm):
        # rotate about the long axis: x' = dx cos + z sin, depth = -dx sin + z cos
        X = cx + dx * c + z * s; Z = -dx * s + z * c
        nx, nz = nrm[..., 0] * c + nrm[..., 2] * s, -nrm[..., 0] * s + nrm[..., 2] * c
        shade = 0.42 + 0.58 * np.clip(nx * LIGHT[0] + nz * LIGHT[2] + 0.0 * LIGHT[1], 0, 1) / LIGHT[2]
        cc = np.clip(colr * shade[..., None], 0, 255)
        xi = np.floor(X).astype(int); yi = np.floor(y).astype(int)
        ok = (xi >= 0) & (xi < w) & (yi >= 0) & (yi < h)
        xi, yi, Z, cc = xi[ok], yi[ok], Z[ok], cc[ok]
        order = np.argsort(Z)                                   # far first, so the nearest write wins
        xi, yi, Z, cc = xi[order], yi[order], Z[order], cc[order]
        better = Z > zb[yi, xi] - 1e-6
        # resolve duplicates: numpy keeps the last write for repeated indices, which is the nearest
        zb[yi[better], xi[better]] = Z[better]; col[yi[better], xi[better]] = cc[better]; hit[yi[better], xi[better]] = True

    for oy in offs:
        for ox in offs:
            dx = xs[ys, xs_i] + ox; y = ys + 0.5 + oy
            t, b, d = top[ys, xs_i], bot[ys, xs_i], dtop[ys, xs_i]
            n_top = np.stack([-d, np.zeros_like(d), np.ones_like(d)], -1); n_top /= np.linalg.norm(n_top, axis=-1, keepdims=True)
            n_bot = np.stack([d * 0.6, np.zeros_like(d), -np.ones_like(d)], -1); n_bot /= np.linalg.norm(n_bot, axis=-1, keepdims=True)
            # side walls between the two surfaces, so the hull is solid when it is edge-on
            n_side = np.stack([np.sign(dx), np.zeros_like(dx), np.zeros_like(dx)], -1)
            for k in np.linspace(0, 1, 6)[1:-1]:
                splat(dx, b + (t - b) * k, y, rgb[ys, xs_i] * 0.78, n_side)
            splat(dx, b, y, belly[ys, xs_i], n_bot)
            splat(dx, t, y, rgb[ys, xs_i], n_top)

    # ink round the silhouette, then snap every colour to the palette
    out = np.zeros((h, w, 4), np.uint8)
    edge = hit & ~(np.roll(hit, 1, 0) & np.roll(hit, -1, 0) & np.roll(hit, 1, 1) & np.roll(hit, -1, 1))
    col[edge] = col[edge] * 0.25 + INK * 0.75
    q = col.reshape(-1, 3)
    idx = np.argmin(((q[:, None, :] - pal[None, :, :]) ** 2).sum(-1), 1)
    out[..., :3] = pal[idx].reshape(h, w, 3).astype(np.uint8)
    out[..., 3] = np.where(hit, 255, 0)
    return Image.fromarray(out, 'RGBA')

def palette(src):
    a = np.asarray(src, float); rgb = a[..., :3][a[..., 3] > 0]
    bel = belly_of(rgb[None])[0]
    pool = np.concatenate([rgb, bel, rgb * 0.6, rgb * 0.8, bel * 0.7, np.minimum(255, rgb * 1.12), INK[None]])
    img = Image.fromarray(pool[None].astype(np.uint8), 'RGB').quantize(40, method=Image.Quantize.MEDIANCUT)
    p = np.array(img.getpalette()[:40 * 3], float).reshape(-1, 3)
    return np.concatenate([p, INK[None]])

def main():
    # v45: --rival makes the black rival's bank frames (15..60 degrees; it never corkscrews)
    rival = '--rival' in sys.argv; args = [a for a in sys.argv[1:] if a != '--rival']
    out = args[0] if args else None
    man_p = os.path.join(PIX, 'manifest.json'); man = json.load(open(man_p))
    for k in (['st_rival'] if rival else SHIPS):
        p = os.path.join(PIX, k + '.png')
        if not os.path.exists(p): continue
        src = Image.open(p).convert('RGBA'); pal = palette(src)
        for i in range(1, (4 if rival else N) + 1):
            im = frame(src, i * STEP, pal); name = '%s_r%d' % (k, i)
            im.save(os.path.join(out or PIX, name + '.png'))
            if not out: man[name] = dict(man[k])
        print(k, 'done')
    if not out: json.dump(man, open(man_p, 'w'), indent=1)

if __name__ == '__main__':
    main()
