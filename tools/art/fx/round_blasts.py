#!/usr/bin/env python3.11
"""Round explosions (Pat Dec 19: "More round maybe instead of a splat shape"). Mockup stage: three styles beside
today's blast, nothing written into the game yet.

  A ball:    one round fireball that swells and burns from white at the core to a red rim, then cools to smoke
  B cluster: a big ball with smaller round balls popping round it, each a little later
  C ring:    the ball with a thin hot shock ring racing out ahead of it
Colours in hard bands from the shared fire and smoke ramps (onramps.py), one frame = one sprite, so a blast costs one
draw per frame however big it is.

  python3.11 tools/art/fx/round_blasts.py OUT_DIR
"""
import math, os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from onramps import R as RAMPS
FIRE = [np.array(c) for c in reversed(RAMPS['fire'])]      # white-hot first
SMOKE = [np.array(c) for c in RAMPS['smoke']]               # dark to light
def _rgb(c):
    if isinstance(c, str): return np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float)
    return np.array(c[:3], float)
FIRE = [_rgb(c) for c in FIRE]; SMOKE = [_rgb(c) for c in SMOKE]

N, NF = 200, 22          # the 'h' blast: canvas in art px, frames

def noise(rng, scale):
    g = rng.random((N // scale + 3, N // scale + 3)).astype(np.float32)
    a = np.asarray(Image.fromarray((g * 255).astype(np.uint8)).resize((g.shape[1] * scale, g.shape[0] * scale), Image.BICUBIC), np.float32)[:N, :N] / 255
    return (a - a.min()) / (a.max() - a.min())

yy, xx = np.mgrid[:N, :N].astype(np.float32)

def ball(cx, cy, rmax, u, n1, n2, lumpy=0.035):
    """temperature field (nan outside) of one round fireball at run share u (0..1)"""
    if u <= 0: return None
    grow = 1 - (1 - min(1.0, u * 1.25)) ** 3
    r = rmax * (0.22 + 0.78 * grow)
    dx, dy = (xx - cx) / r, (yy - cy) / r
    q = np.sqrt(dx * dx + dy * dy)
    # billows sampled in the ball's own frame, so they swell with it; a slow turn keeps them alive
    th = 0.35 * u
    sx = (dx * math.cos(th) - dy * math.sin(th)) * N * 0.3 + N / 2; sy = (dx * math.sin(th) + dy * math.cos(th)) * N * 0.3 + N / 2
    b1 = map_coordinates(n1, [sy, sx], order=1, mode='wrap'); b2 = map_coordinates(n2, [sy, sx], order=1, mode='wrap')
    edge = 1 + lumpy * (b2 - 0.5) * 2
    inside = q < edge
    s = np.sqrt(np.clip(1 - (q / edge) ** 2, 0, 1))          # round: hottest in the middle, cooler toward the rim
    T = 0.62 * s + 0.38 * b1 + 0.42 - 1.35 * u ** 1.25
    # late on the smoke tears open from within (holes where the second noise is low)
    gone = (u > 0.62) & (b2 < (u - 0.62) * 2.6)
    T = np.where(inside & ~gone, T, np.nan)
    return T, s, b2

def paint(T, s, extra=None):
    out = np.zeros((N, N, 4), np.uint8)
    m = ~np.isnan(T)
    t = np.nan_to_num(T, nan=-9)
    fire = m & (t > 0.16)
    k = np.clip(((1.0 - t) / 0.84) * len(FIRE), 0, len(FIRE) - 1).astype(int)
    for i, c in enumerate(FIRE):
        sel = fire & (k == i); out[sel, :3] = c; out[sel, 3] = 255
    sm = m & ~fire
    ks = np.clip((s * 0.6 + np.clip(t + 0.5, 0, 0.6)) * len(SMOKE), 0, len(SMOKE) - 1).astype(int)
    for i, c in enumerate(SMOKE):
        sel = sm & (ks == i); out[sel, :3] = c; out[sel, 3] = 255
    return out

def flash():
    out = np.zeros((N, N, 4), np.uint8); c = N / 2
    d = np.sqrt((xx - c) ** 2 + (yy - c) ** 2)
    for rr, i in ((14, 2), (10, 1), (7, 0)):
        sel = d < rr; out[sel, :3] = FIRE[i]; out[sel, 3] = 255
    return out

def merge(fields):
    """several balls: the hotter one shows where they overlap"""
    T = np.full((N, N), np.nan, np.float32); S = np.zeros((N, N), np.float32)
    for f in fields:
        if f is None: continue
        t, s, _ = f
        take = ~np.isnan(t) & (np.isnan(T) | (t > T))
        T[take] = t[take]; S[take] = s[take]
    return T, S

def style(name, var=0):
    rng = np.random.default_rng(7 + var)
    n1, n2 = noise(rng, 14), noise(rng, 9)
    c = N / 2; Rm = N * 0.36
    sats = [(math.cos(a) * Rm * 0.75, math.sin(a) * Rm * 0.75, 0.42, d) for a, d in
            zip(rng.uniform(0, math.tau, 4), (0.08, 0.16, 0.24, 0.32))]
    frames = []
    for f in range(NF):
        u = f / (NF - 1)
        if f == 0: frames.append(flash()); continue
        if name == 'B':
            fl = [ball(c, c, Rm * 0.8, u, n1, n2)]
            for dx, dy, sz, d in sats:
                v = (u - d) / (1 - d)
                fl.append(ball(c + dx, c + dy, Rm * sz, v, n1, n2) if v > 0 else None)
            T, S = merge(fl)
        else:
            T, S = merge([ball(c, c, Rm, u, n1, n2)])
        img = paint(T, S)
        if name == 'C' and u < 0.45:
            k = u / 0.45; rr = N * 0.12 + N * 0.36 * (1 - (1 - k) ** 2); w = 2.5 * (1 - k) + 1
            d = np.sqrt((xx - c) ** 2 + (yy - c) ** 2)
            ring = (np.abs(d - rr) < w) & (img[..., 3] == 0)
            img[ring, :3] = FIRE[min(len(FIRE) - 1, int(k * 4))]; img[ring, 3] = 255
        frames.append(img)
    return [Image.fromarray(a) for a in frames]

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for nm in 'ABC':
        for i, im in enumerate(style(nm)): im.save(f'{out}/{nm}_{i:02d}.png')
    print('ok')
