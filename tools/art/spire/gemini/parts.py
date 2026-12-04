import numpy as np
from PIL import Image
from clean import clean, shrink
from seg import segment, NAMES, CX, CY
K = 0.85
def ring(a):
    op = a[..., 3] > 0; p = np.pad(op, 1); r = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~op
    a = a.copy(); a[r] = (14, 18, 26, 255); return a
def pad(a, n=3): return np.pad(a, ((n, n), (n, n), (0, 0)))
def parts():
    nat = np.array(Image.open('shell_nat.png')); g = segment(nat); cl = np.array(Image.open('shell_clean.png'))
    out = {}
    for name in NAMES:
        for s in 'RL':
            a = cl.copy(); a[g != name + s] = 0
            ys, xs = np.where(a[..., 3] > 0); x0, y0 = xs.min(), ys.min()
            sub = pad(a[y0:ys.max() + 1, x0:xs.max() + 1])
            sm = ring(shrink(sub, K))
            # the plate's place: its box corner from the core, in shrunk pixels
            out[name + s] = dict(img=sm, ox=(x0 - 3 - CX) * K, oy=(y0 - 3 - CY) * K)
            d = ring(shrink(sub, K * 0.55)); ys2, xs2 = np.where(d[..., 3] > 0)
            top = ys2.min(); xm = int(round(xs2[ys2 == top].mean()))
            d = np.pad(d, ((3, 0), (0, 0), (0, 0)))
            d[0:3, xm] = (232, 240, 255, 255); d[1, xm - 1] = d[1, xm + 1] = (150, 170, 210, 255)   # pearl muzzle
            out[name + s]['drone'] = d
    core = cl.copy(); core[g != 'core'] = 0; ys, xs = np.where(core[..., 3] > 0)
    out['core'] = dict(img=ring(shrink(pad(core[ys.min():ys.max() + 1, xs.min():xs.max() + 1]), K)), ox=(xs.min() - 3 - CX) * K, oy=(ys.min() - 3 - CY) * K)
    full = shrink(cl, K); out['full'] = dict(img=full, ox=-CX * K, oy=-CY * K)
    return out
if __name__ == '__main__':
    P = parts()
    c = Image.new('RGBA', (400, 200), (11, 14, 26, 255)); x = 4
    for k in ['noseR', 'shoulderR', 'flankR', 'wingR', 'tailR']:
        im = Image.fromarray(P[k]['img']); c.alpha_composite(im, (x, 4)); dr = Image.fromarray(P[k]['drone']); c.alpha_composite(dr, (x, 150)); x += im.width + 6
    c.resize((1600, 800), Image.NEAREST).save('parts.png')
