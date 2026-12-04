# Dec 4: brings the Spire's Blender renders (tools/art/spire/model.py, 9.2 px a game unit) down to the game's 2.3 px a
# unit in the game's painted style: the steel quantized to the Lancer's own blue-grey ramp, a dark ink line between
# every pair of parts (from the flat-colour id render beside each picture), a lit rim on each panel's upper-left edge
# and a shaded one on its lower-right, the glowing parts kept in their colour, and the ink outline round the ship.
import os, sys, json
import numpy as np
from PIL import Image, ImageFilter
RAMP = np.array([(36, 42, 54), (48, 58, 72), (58, 72, 88), (68, 86, 104), (80, 98, 116), (94, 112, 130), (112, 130, 148)])
INK = np.array((14, 18, 26))
GEM = np.array([(110, 18, 36), (180, 36, 58), (228, 66, 88), (250, 120, 132), (255, 200, 205)])
def pixelate(src, k=4, only=None):
    """only: a test on part names; the rest is left out, so one plate or one drone comes out alone with its own ink"""
    im = Image.open(src).convert('RGBA'); W, H = im.width // k, im.height // k
    a = np.array(im).astype(np.float64); al = a[..., 3:] / 255
    pre = Image.fromarray(np.dstack([a[..., :3] * al, a[..., 3:]]).clip(0, 255).astype(np.uint8), 'RGBA').resize((W, H), Image.BOX)
    p = np.array(pre).astype(np.float64); A = p[..., 3] > 110
    rgb = np.where(p[..., 3:] > 0, p[..., :3] * 255 / np.maximum(p[..., 3:], 1), 0)
    ida = np.array(Image.open(src[:-4] + '_id.png').convert('RGBA'))[k // 2::k, k // 2::k][:H, :W]
    gl = json.load(open(src[:-4] + '_id.json'))
    key = ida[..., 0].astype(int) * 65536 + ida[..., 1].astype(int) * 256 + ida[..., 2]
    key[ida[..., 3] < 128] = -1
    glowk = {int(r) * 65536 + int(g) * 256 + int(b) for c, v in gl.items() if v[0] == 'glow' for r, g, b in [c.split(',')]}
    corek = {int(r) * 65536 + int(g) * 256 + int(b) for c, v in gl.items() if v[0] == 'core' for r, g, b in [c.split(',')]}
    darkk = {int(r) * 65536 + int(g) * 256 + int(b) for c, v in gl.items() if v[0] == 'dark' for r, g, b in [c.split(',')]}
    # ids come back within a step or two of the colour set, so match glow ids loosely
    def near(kk, ks):
        r, g, b = kk >> 16, (kk >> 8) & 255, kk & 255
        return any(abs(r - (q >> 16)) + abs(g - ((q >> 8) & 255)) + abs(b - (q & 255)) < 6 for q in ks)
    glow = np.zeros((H, W), bool); dark = np.zeros((H, W), bool); core = np.zeros((H, W), bool)
    for kk in np.unique(key):
        if kk >= 0 and near(int(kk), glowk): glow |= key == kk
        if kk >= 0 and near(int(kk), darkk): dark |= key == kk
        if kk >= 0 and near(int(kk), corek): core |= key == kk; glow |= key == kk
    if only:
        okk = {int(r) * 65536 + int(g) * 256 + int(b) for c, v in gl.items() if only(v[1]) for r, g, b in [c.split(',')]}
        keep = np.zeros((H, W), bool)
        for kk in np.unique(key):
            if kk >= 0 and near(int(kk), okk): keep |= key == kk
        A &= keep; key[~keep] = -1
    glow &= A
    # each facet lit from its own normal (the normal render beside the picture), flat and noiseless, from the upper
    # left like every sprite in the game, then banded into the Lancer's steel ramp; the jet's dark steel a step down
    n = np.array(Image.open(src[:-4] + '_n.png').convert('RGB'))[k // 2::k, k // 2::k][:H, :W].astype(float) / 127.5 - 1
    ld = np.array([-0.5, 0.55, 0.67]); ld /= np.linalg.norm(ld)
    d = (n @ ld).clip(0, 1)
    idx = np.searchsorted([0.3, 0.45, 0.6, 0.78, 0.9, 0.97], d) - dark
    pad = lambda m, v: np.pad(m, 1, constant_values=v)
    kp = pad(key, -1); c = kp[1:-1, 1:-1]
    up, dn, lf, rt = kp[:-2, 1:-1], kp[2:, 1:-1], kp[1:-1, :-2], kp[1:-1, 2:]
    gp = pad(glow, False)
    ink = A & ~glow & (((rt != c) & ~gp[1:-1, 2:]) | ((dn != c) & ~gp[2:, 1:-1]))
    lit = A & ~glow & ~ink & ((up != c) | (lf != c)); shade = A & ~glow & ~ink & ~lit & ((dn != c) | (rt != c))
    idx = np.where(lit, idx + 1, np.where(shade, idx - 1, idx)).clip(0, len(RAMP) - 1)
    o = np.zeros((H, W, 4), np.uint8); o[..., :3] = RAMP[idx]; o[..., 3] = np.where(A, 255, 0)
    o[ink, :3] = INK; o[glow, :3] = rgb[glow].clip(0, 255)
    # the core is the same red gem as on every ship, shaded from its own normals with a hot highlight
    ci = np.searchsorted([0.35, 0.6, 0.8, 0.93], d); o[core, :3] = GEM[ci[core]]
    m = A; mp = pad(m, False); ring = (mp[:-2, 1:-1] | mp[2:, 1:-1] | mp[1:-1, :-2] | mp[1:-1, 2:]) & ~m
    o[ring] = (*INK, 255)
    return o
if __name__ == '__main__':
    for f in sys.argv[2:]: Image.fromarray(pixelate(f), 'RGBA').save(os.path.join(sys.argv[1], 'px_' + os.path.basename(f)))
