"""A ship's death, worked out from its own picture: where it splits, where the fire starts, how it runs along the body.
No numbers per enemy: everything comes from the painting's outline, its thickness and its dark seams."""
import numpy as np, heapq, cv2
from PIL import Image
from skimage.morphology import skeletonize
def geo(mask, start, cost=None):
    H, W = mask.shape; D = np.full((H, W), 1e9); y, x = start; D[y, x] = 0; pq = [(0, y, x)]
    while pq:
        d, y, x = heapq.heappop(pq)
        if d > D[y, x]: continue
        for dy, dx, l in ((0,1,1),(1,0,1),(0,-1,1),(-1,0,1),(1,1,1.41),(1,-1,1.41),(-1,1,1.41),(-1,-1,1.41)):
            a, b = y + dy, x + dx
            if 0 <= a < H and 0 <= b < W and mask[a, b]:
                n = d + l * (1 if cost is None else cost[a, b])
                if n < D[a, b] - 1e-6: D[a, b] = n; heapq.heappush(pq, (n, a, b))
    return D
def rig(im):
    s = np.asarray(im.convert('RGBA')).copy(); m = (s[..., 3] > 140).astype('u1'); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3), 'u1'))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8); m = (lab == 1 + st[1:, 4].argmax()).astype('u1'); H, W = m.shape
    P = np.pad(m, 1); R = cv2.distanceTransform(P, cv2.DIST_L2, 5)[1:-1, 1:-1]; ys, xs = np.where(m); area = m.sum()
    cy, cx = ys.mean(), xs.mean(); yy, xx = np.mgrid[:H, :W]; sc = R - .10 * np.hypot(yy - cy, xx - cx); core = np.unravel_index(np.where(m > 0, sc, -1e9).argmax(), m.shape)
    if m[:, ::-1][m > 0].mean() > .85: core = (core[0], int(round(cx)))          # a mirrored ship burns from its middle
    if not m[core]: core = min(zip(ys, xs), key=lambda q: (q[0]-core[0])**2 + (q[1]-core[1])**2)
    D = geo(m > 0, core); size = np.sqrt(area)
    # fires: along the spine of the shape, nearest the core first, each as wide as the body is there
    sk = skeletonize(m > 0) & (R > 1.6); K = sorted(zip(D[sk], *np.where(sk))); F = [(float(core[1]), float(core[0]), 0.0, float(max(R[core], size * .16)))]
    for d, y, x in K:
        r = max(float(R[y, x]), size * .055)
        if all(np.hypot(x - a, y - b) > .95 * (r + q) * .82 for a, b, _, q in F): F.append((float(x), float(y), float(d), r))
    far = max(D[m > 0].max(), 1); F = [(x, y, d / far, r) for x, y, d, r in F]
    # cuts: grow every piece from a bright plate; the borders fall in the painting's own dark seams
    lum = cv2.GaussianBlur(s[..., :3].astype('f4').mean(-1), (0, 0), 1.0); cost = 1 + 14 * np.clip((78 - lum) / 60, 0, 1); N = int(np.clip(round(size / 9), 3, 16)); seeds = [core]; best = geo(m > 0, core, cost)
    while len(seeds) < N:
        q = np.where((m > 0) & (best < 1e8), best * (.5 + np.clip(R / (size * .10), 0, 1)), -1); p = np.unravel_index(q.argmax(), q.shape)
        if q[p] <= 0: break
        seeds.append(p); best = np.minimum(best, geo(m > 0, p, cost))
    Ds = [geo(m > 0, p, cost) for p in seeds]
    for _ in range(12):          # no piece may keep more than its share: the big ones split again
        L = np.stack(Ds).argmin(0); L[m == 0] = -1; a = np.bincount(L[L >= 0], minlength=len(seeds)); i = a.argmax()
        if a[i] < 1.7 * area / N or len(seeds) > 20: break
        q = np.where(L == i, Ds[i], -1); q[(R < 2)] = -1; p = np.unravel_index(q.argmax(), q.shape)
        if q[p] <= 4: break
        seeds.append(p); Ds.append(geo(m > 0, p, cost))
    a = np.bincount(L[L >= 0], minlength=len(seeds)); keep = [i for i in range(len(seeds)) if a[i] > .025 * area]
    L = np.stack([Ds[i] for i in keep]).argmin(0); L[m == 0] = -1; seeds = [seeds[i] for i in keep]
    return dict(core=core, fires=F, lab=L, n=len(seeds), size=float(size), m=m)
if __name__ == '__main__':
    A = '/home/claude/ship/godot/art/'; o = Image.new('RGB', (1700, 640), (30, 34, 50)); x = 8; pal = np.random.default_rng(3).integers(90, 255, (20, 3))
    for k in ('bio_dv_k3','bio_pv_0','bio_r4_k3','bio_lc_k3','bio_r5n_L','bio_mg','bio_r5'):
        try: im = Image.open(A + k + '.png').convert('RGBA')
        except Exception as e: print(k, 'missing'); continue
        g = rig(im); a = np.asarray(im).copy(); v = a.copy(); v[..., :3] = np.where((g['lab'] >= 0)[..., None], (a[..., :3] * .35 + pal[g['lab'] % 20] * .65), a[..., :3]).astype('u1'); v = np.ascontiguousarray(v)
        z = 2 if im.height < 150 else 1.4
        b = Image.fromarray(v).resize((int(im.width*z), int(im.height*z)), 0); im2 = im.resize(b.size, 0); o.paste(im2, (x, 5), im2); w = np.array(b.convert('RGBA'))
        for X, Y, d, r in g['fires']: cv2.circle(w, (int(X*z), int(Y*z)), int(r*z), (255, int(255*(1-d)), 40, 255), 2)
        t = Image.fromarray(w); o.paste(t, (x, 325), t); print(k, im.size, 'pieces', g['n'], 'fires', len(g['fires']), 'size %.0f' % g['size']); x += b.width + 12
    o.save('/tmp/s.png')
