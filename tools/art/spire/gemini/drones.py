import numpy as np
from PIL import Image
from scipy import ndimage
from native import native
from clean import shrink
NAMES = ['nose', 'shoulder', 'flank', 'wing', 'tail']   # Gemini's row order: nose, shoulder, side, wing spike, tail
INK = (14, 18, 26)
def ring(a):
    op = a[..., 3] > 0; p = np.pad(op, 1); r = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~op
    a = a.copy(); a[r] = (*INK, 255); return a
def drones(K=0.85):
    o, _ = native('drones_g.png')
    # the shell's own steel, darkest to lightest, to repaint the drones by brightness rank
    sh = np.array(Image.open('shell_clean.png')); s = sh[sh[..., 3] > 0][:, :3].astype(int)
    sat = s.max(1) - s.min(1); s = s[(sat < 28) & (s[:, 2] >= s[:, 0])]; Ls = s @ np.array([30, 55, 15]) // 100; s = s[np.argsort(Ls)]
    lab, n = ndimage.label(o[..., 3] > 0); out = {}
    objs = sorted([(sl[1].start, i + 1, sl) for i, sl in enumerate(ndimage.find_objects(lab)) if (lab[sl] == i + 1).sum() > 60])
    for name, (_, i, sl) in zip(NAMES, objs):
        a = o[sl].copy(); a[lab[sl] != i] = 0
        a = np.pad(a, ((2, 2), (2, 2), (0, 0)))
        a = a[::-1].copy()   # Gemini drew the barrels pointing down: turn them to fire up
        m = a[..., 3] > 0; rgb = a[..., :3].astype(int)
        glow = m & (rgb.min(-1) > 150)   # the pearl muzzle
        L = (rgb @ np.array([30, 55, 15]) // 100).astype(float)
        body = m & ~glow
        lo, hi = np.percentile(L[body], 8), np.percentile(L[body], 99)
        t = ((L - lo) / max(hi - lo, 1)).clip(0, 1)
        # map the drone's own shading onto the shell's steel palette, darkest to lightest
        pal = np.unique((s // 6) * 6, axis=0); pl = pal @ np.array([30, 55, 15]) // 100
        pal = pal[np.argsort(pl)]; pl = np.sort(pl)
        tgt = pl[0] + t * (pl[-1] - pl[0])
        idx = np.abs(tgt[..., None] - pl[None, None]).argmin(-1)
        a[body, :3] = pal[idx[body]]
        a[body & (t < 0.1), :3] = (24, 28, 38)
        a = ring(shrink(a, K * 0.7))
        out[name] = a
    return out
if __name__ == '__main__':
    D = drones(); x = 4; c = Image.new('RGBA', (160, 70), (11, 14, 26, 255))
    for k in NAMES: c.alpha_composite(Image.fromarray(D[k]), (x, 4)); x += D[k].shape[1] + 6
    c.resize((c.width * 6, c.height * 6), Image.NEAREST).save('drones_px.png')
