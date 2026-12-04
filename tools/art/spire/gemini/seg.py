import numpy as np
from PIL import Image
from scipy import ndimage
CX, CY, CR = 75, 119, 15
def which(dx, y):
    """the plate a point belongs to (right side; dx >= 0 from the centre line)"""
    if dx >= 40 and y >= 112: return 'wing'
    if y >= 133: return 'tail'
    if y >= 100: return 'flank'
    if dx >= 16 and y >= 40: return 'shoulder'
    return 'nose'
NAMES = ['nose', 'shoulder', 'flank', 'wing', 'tail']
def segment(a):
    H, W = a.shape[:2]; op = a[..., 3] > 0
    L = a[..., :3].astype(int) @ np.array([30, 55, 15]) // 100
    ink = op & (L < 40)
    yy, xx = np.mgrid[0:H, 0:W]; core = op & ((xx - CX) ** 2 + (yy - CY) ** 2 <= CR * CR)
    lab, n = ndimage.label(op & ~ink & ~core)
    grp = np.full((H, W), '', object)
    for i in range(1, n + 1):
        m = lab == i; ys, xs = np.where(m); cy = ys.mean()
        for side, sel in (('R', xs >= CX), ('L', xs < CX)):
            if not sel.any(): continue
            cx = np.abs(xs[sel] - CX + (0.5 if side == 'R' else -0.5)).mean()
            # a panel that straddles the centre line splits along it
            g = which(cx, cy) + side
            grp[ys[sel], xs[sel]] = g
    # ink goes to the neighbouring panel it borders most (so each plate keeps its own outline)
    for _ in range(3):
        todo = np.where((grp == '') & op & ~core)
        for y, x in zip(*todo):
            nb = [grp[j, i] for j, i in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)) if 0 <= j < H and 0 <= i < W and grp[j, i]]
            if nb: grp[y, x] = max(set(nb), key=nb.count)
    grp[core] = 'core'
    return grp
if __name__ == '__main__':
    a = np.array(Image.open('shell_nat.png')); g = segment(a)
    cols = {'nose': (90, 160, 255), 'shoulder': (255, 200, 80), 'flank': (255, 120, 60), 'wing': (120, 240, 160), 'tail': (200, 140, 255), 'core': (255, 80, 120)}
    o = a.copy()
    for k, c in cols.items():
        for s in ('R', 'L', ''):
            m = g == (k + s if k != 'core' else 'core')
            o[m, :3] = (o[m, :3] * 0.45 + np.array(c) * 0.55).astype(np.uint8)
    print({k: int((g == k).sum()) for k in set(g.flat)})
    Image.fromarray(o).resize((a.shape[1] * 4, a.shape[0] * 4), Image.NEAREST).save('seg.png')
