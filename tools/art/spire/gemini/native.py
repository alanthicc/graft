import numpy as np
from PIL import Image
P = 5.74
def phase(a, axis):
    best = None
    for ph in np.arange(0, P, 0.25):
        idx = np.arange(ph + P / 2, a.shape[axis] - 3, P).astype(int)
        c = np.take(a, idx, axis); n1 = np.take(a, idx + 2, axis); n2 = np.take(a, idx - 2, axis)
        e = np.abs(c - n1).mean() + np.abs(c - n2).mean()
        if best is None or e < best[0]: best = (e, ph)
    return best[1]
def native(path):
    a = np.array(Image.open(path).convert('RGB')).astype(float)
    px, py = phase(a, 1), phase(a, 0)
    xs = np.arange(px + P / 2, a.shape[1] - 2, P); ys = np.arange(py + P / 2, a.shape[0] - 2, P)
    o = np.zeros((len(ys), len(xs), 4), np.uint8)
    for j, y in enumerate(ys):
        for i, x in enumerate(xs):
            blk = a[int(y) - 1:int(y) + 2, int(x) - 1:int(x) + 2].reshape(-1, 3); c = np.median(blk, 0)
            mag = c[0] > 170 and c[2] > 170 and c[1] < 110
            o[j, i, :3] = c; o[j, i, 3] = 0 if mag else 255
    # the magenta bleeds into the outline in the JPEG: drop any cell that is still mostly magenta
    m = o[..., 3] > 0; r, g, b = [o[..., k].astype(int) for k in range(3)]
    o[m & (r - g > 90) & (b - g > 90)] = 0
    ys_, xs_ = np.where(o[..., 3] > 0)
    return o[ys_.min():ys_.max() + 1, xs_.min():xs_.max() + 1], (px, py)
if __name__ == '__main__':
    for n in ['shell', 'jet']:
        o, ph = native(n + '_g.jpg'); print(n, o.shape, ph); Image.fromarray(o).save(n + '_nat.png')
    a = Image.open('shell_nat.png'); b = Image.open('jet_nat.png')
    c = Image.new('RGBA', (a.width + b.width + 30, max(a.height, b.height)), (11, 14, 26, 255))
    c.alpha_composite(a, (0, 0)); c.alpha_composite(b, (a.width + 30 + (a.width - b.width) // 2 * 0, 0))
    c.resize((c.width * 4, c.height * 4), Image.NEAREST).save('nat_pair.png')
