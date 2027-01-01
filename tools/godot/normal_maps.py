# Normal maps for lit hulls (Pat picked "Lit hulls mockup", Dec 18 6:31 PM).
# A painted sprite has no 3D, so the depth is guessed from the paint itself:
#   - edge bevel: every part rises from its dark outline toward its middle (distance from the silhouette and from ink lines),
#   - paint relief: lighter paint stands a little higher, dark seams sink (the painter already lit it from the top left),
#   - Kagura's porcelain mask gets a dome on top, so light rolls across her face instead of hitting it flat.
# Output is a normal map the same size as the atlas (RGB = normal, OpenGL style, +Y up), for Godot's CanvasTexture.
#   python3 tools/godot/normal_maps.py in.png out_n.png [--cell W H] [--kagura]
#   python3 tools/godot/normal_maps.py --all     every enemy sprite -> godot/art/n/<key>.png, Kagura -> godot/art/rig/
# The game lights only sprites that have one (game.gd ltex): enemy hulls, never bullets, the background or the HUD.
import sys, os
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))

BEVEL = 6.0      # art pixels over which an edge rises to full height
RELIEF = 0.55    # how much the paint's own light and shade counts
STRENGTH = 2.6   # slope scale before normalising

def dist_in(m, cap):
    d = np.zeros(m.shape, float); cur = m.copy()
    for k in range(1, int(cap) + 1):
        d[cur] = k
        p = np.pad(cur, 1)
        cur = cur & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
        if not cur.any(): break
    return d

def blur(h, r):
    k = int(np.ceil(r * 3)); x = np.arange(-k, k + 1); w = np.exp(-x * x / (2 * r * r)); w /= w.sum()
    o = np.apply_along_axis(lambda v: np.convolve(np.pad(v, k, mode='edge'), w, 'valid'), 0, h)
    return np.apply_along_axis(lambda v: np.convolve(np.pad(v, k, mode='edge'), w, 'valid'), 1, o)

def cell_normals(c, kagura=False):
    a = c[..., 3] > 24
    rgb = c[..., :3].astype(float) / 255.0
    lum = (0.3 * rgb[..., 0] + 0.59 * rgb[..., 1] + 0.11 * rgb[..., 2])
    ink = a & (lum < 0.16)                      # dark outlines and seams split the hull into parts
    parts = a & ~ink
    h = 0.6 * np.sqrt(np.clip(dist_in(parts, BEVEL) / BEVEL, 0, 1))
    h += RELIEF * blur(np.where(a, lum, 0.0), 0.7)
    if kagura:
        import kagura_depth as kd
        M = kd.find_mask(c.astype(int), np.array([85, 99]), False)
        if M is not None and 300 < M.sum() < 1400:
            d = np.sqrt(np.clip(kd.dist_in(M, 9) / 9.0, 0, 1))
            h += 0.9 * blur(d, 1.0) * M
    h = np.where(a, h, 0.0)
    gy, gx = np.gradient(blur(h, 0.6))
    n = np.dstack([-gx * STRENGTH * 4, gy * STRENGTH * 4, np.ones_like(h)])   # +Y up for Godot
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    out = np.zeros(c.shape, np.uint8)
    out[..., :3] = np.clip((n * 0.5 + 0.5) * 255, 0, 255).astype(np.uint8)
    out[..., 3] = 255
    out[~a, :3] = (128, 128, 255)
    return out

def run(src, dst, cell=None, kagura=False):
    A = np.array(Image.open(src).convert('RGBA'))
    O = np.zeros_like(A)
    cw, ch = cell if cell else (A.shape[1], A.shape[0])
    for y0 in range(0, A.shape[0], ch):
        for x0 in range(0, A.shape[1], cw):
            O[y0:y0 + ch, x0:x0 + cw] = cell_normals(A[y0:y0 + ch, x0:x0 + cw], kagura)
    Image.fromarray(O, 'RGBA').save(dst)

# enemy hulls: lit. Glows, cores, hearts, irises and charge masks give their own light, so they stay as painted.
LIT = r'^(bio_(adm|dv|ff|lc|mg|os|pod|pv|r\d|sp[mab])|st_pod|st_vault)'
SKIP = r'glow|charge|core|iris|heart|knot'

def run_all():
    import json, re
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'godot', 'art'))
    man = json.load(open(os.path.join(root, 'manifest.json')))
    os.makedirs(os.path.join(root, 'n'), exist_ok=True)
    n = 0
    for k in sorted(man):
        if not re.match(LIT, k) or re.search(SKIP, k): continue
        src = os.path.join(root, k + '.png')
        if not os.path.exists(src): continue
        run(src, os.path.join(root, 'n', k + '.png')); n += 1
    rig = os.path.join(root, 'rig')
    run(os.path.join(rig, 'kagura_atlas.png'), os.path.join(rig, 'kagura_atlas_n.png'), (198, 210), True)
    for k in ('left', 'right', 'bell', 'link'):
        run(os.path.join(rig, 'kagura_%s.png' % k), os.path.join(rig, 'kagura_%s_n.png' % k)); n += 1
    print('normal maps: %d sprites + the Kagura atlas' % n)

if __name__ == '__main__':
    args = sys.argv[1:]
    if '--all' in args: run_all(); sys.exit(0)
    cell = None
    if '--cell' in args:
        i = args.index('--cell'); cell = (int(args[i + 1]), int(args[i + 2])); del args[i:i + 3]
    kag = '--kagura' in args
    args = [x for x in args if not x.startswith('--')]
    run(args[0], args[1], cell, kag)
