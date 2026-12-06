# Art step 3 (Dec 6, style guide rules 5 and 6): recolour pieces whose colours fight their stage, keeping each drawing.
# Each job names source colour groups (the old ramps a sprite was built from) and the shared ramp each moves to; a pixel
# in a group takes the target step nearest its lightness, so shading and form stay. Glow layers (drawn as light) get
# their hue moved instead, keeping their brightness. Pixels in no group (steel, ink) are left alone.
# usage: python3 tools/art/recolour.py [key ...]     (rewrites art/pixel; re-run after regenerating these sprites)
import sys, os
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from onramps import R, oklab, ramp
from steel.steellib import hx

def lab_inv(lab):
    l = lab @ np.linalg.inv(np.array([[0.2104542553, 1.9779984951, 0.0259040371], [0.7936177850, -2.4285922050, 0.7827717662], [-0.0040720468, 0.4505937099, -0.8086757660]]))
    c = (l ** 3) @ np.linalg.inv(np.array([[0.4122214708, 0.2119034982, 0.0883024619], [0.5363325363, 0.6806995451, 0.2817188376], [0.0514459929, 0.1073969566, 0.6299787005]]))
    c = np.clip(c, 0, 1); c = np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
    return np.clip(np.round(c * 255), 0, 255)

G = lambda *cs: [hx(c) for c in cs]
# the Choir's old ramps (tools/art/fx/choir.py, possessed.py, stage35.py)
ROBE = G('#12060e', '#2a0c1e', '#4a1634', '#6e2a50', '#9a4a74', '#d48aae')
SONG = G('#2a0618', '#6a1440', '#b0306e', '#ff6aa8', '#ffb4d8', '#fff0f8')
GOLD = G('#2a1606', '#5e3a0c', '#9c6614', '#d89a24', '#ffd060', '#fff4c0', '#ffe070', '#7a4a10', '#e0a020')
SEA = G('#04201c', '#0a4a40', '#167a68', '#2cb498', '#7ae8cc', '#e0fff6')
PFLESH = G('#240611', '#4e0d1c', '#801a2a', '#b62f40', '#e86672')
# Stage 5 crystals (stage35.py): the bright violet Halo's trim uses
CRYSTAL = G('#140a2e', '#2c1a5e', '#4a2e96', '#7656d0', '#a98bff')

def remap(a, groups, tol=10):
    """groups: list of (source colours, target ramp spec)"""
    out = a.copy(); rgb = a[..., :3].astype(int); op = a[..., 3] >= 128
    for src, tgt in groups:
        tc = np.array(ramp(tgt)[1], float); tl = oklab(tc)[:, 0]
        for c in src:
            m = op & (np.abs(rgb - c).sum(-1) <= tol)
            if not m.any(): continue
            out[m, :3] = tc[np.abs(tl - oklab(np.array([c], float))[0, 0]).argmin()].astype(np.uint8)
    return out

def hue_to(a, target, hues, keepC=0.8):
    """glow layers: pixels whose OKLab hue (degrees) falls in one of `hues` ranges take `target`'s hue, same lightness"""
    out = a.copy(); m = a[..., 3] > 0
    lab = oklab(a[m][:, :3].astype(float)); h = np.degrees(np.arctan2(lab[:, 2], lab[:, 1])) % 360; C = np.hypot(lab[:, 1], lab[:, 2])
    sel = np.zeros(len(h), bool)
    for lo, hi in hues: sel |= (h >= lo) & (h <= hi) if lo <= hi else (h >= lo) | (h <= hi)
    tl = oklab(np.array([target], float))[0]; th = np.arctan2(tl[2], tl[1])
    lab[sel, 1] = C[sel] * keepC * np.cos(th); lab[sel, 2] = C[sel] * keepC * np.sin(th)
    px = a[m].copy(); px[sel, :3] = lab_inv(lab[sel]).astype(np.uint8); out[m] = px
    return out

PINK = (330, 30); TEAL = (150, 200); VIOLETH = (270, 320)
CHOIR = [(ROBE, 'flesh:0-4'), (PFLESH, 'flesh:0-4'), (SONG, 'olive'), (GOLD, 'olive'), (SEA, 'olive')]
# Prism and Shard: the same crystal one ramp cooler, onto Stage 5's indigo (onramps.py), capped below Halo's lilac
JOBS = {
    **{k: CHOIR for k in ['st_ch_riser', 'st_ch_cantor', 'st_ch_cantor_o'] + [f'st_ch_head_{s}{o}' for s in 'abc' for o in ('', '_o')]},
    **{k: ('glow', hx('#d6c458'), [PINK, TEAL]) for k in ['st_ch_riser_glow', 'st_ch_cantor_glow', 'st_ch_cantor_o_glow']},
    **{k: [(CRYSTAL, 'indigo')] for k in ['st_prism', 'st_shard']},
    **{k: ('glow', hx('#3c5cae'), [VIOLETH]) for k in ['st_prism_glow', 'st_shard_glow']},
}

def run(a, job):
    if isinstance(job, tuple): return hue_to(a, job[1], job[2])
    return remap(a, job)

if __name__ == '__main__':
    root = os.path.join(os.path.dirname(__file__), '..', '..', 'art', 'pixel')
    for k in sys.argv[1:] or list(JOBS):
        p = os.path.join(root, k + '.png')
        if not os.path.exists(p): print(k, 'missing'); continue
        a = np.asarray(Image.open(p).convert('RGBA')); out = run(a, JOBS[k])
        Image.fromarray(out, 'RGBA').save(p); print(k, int((out != a).any(-1).sum()), 'pixels changed')
