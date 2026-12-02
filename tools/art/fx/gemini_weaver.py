# Dec 2 (Pat): the weaver redrawn by Gemini with no reference (a solar wasp shaped like a weaving shuttle, the
# glowing spinneret at its tail). Pat: "Add to it if you think its lacking anything. Bulk and whatnot", so on
# Gemini's own pixel grid the legs are thickened and the body is widened before it comes down to game size.
import os, numpy as np
from PIL import Image, ImageFilter
import gemini_heliostat as GHS
_C = {}
SRC = 'weaver_gemini_v1.png'

def _disc(r):
    y, x = np.mgrid[-r:r + 1, -r:r + 1]; return (x * x + y * y) <= r * r

def _morph(m, r, op):
    from numpy.lib.stride_tricks import sliding_window_view as sw
    k = _disc(r); p = np.pad(m, r, constant_values=op == 'erode')
    w = sw(p, k.shape)[..., k]
    return w.all(-1) if op == 'erode' else w.any(-1)

def bulked(leg_grow=3, widen=1.26):
    """Gemini's grid with the legs grown and the body widened; returns (rgb, mask)"""
    if 'b' in _C: return _C['b']
    G, M, _ = GHS.native(SRC, 4)
    H, W = M.shape
    ys, xs = np.nonzero(M); cx = (xs.min() + xs.max() + 1) / 2
    body = _morph(_morph(M, 5, 'erode'), 5, 'dilate') & M
    col = np.abs(np.arange(W)[None, :] + 0.5 - cx)
    # the antennae and the spinneret's flame are thin too, but they sit on the centre line: they stay with the body
    legs = M & ~body & (col > 13)
    body = M & ~legs
    # legs: redrawn as flat plates (Gemini's leg colour, a light edge to the top left), grown thicker, with
    # Gemini's own gold trim and joint lines kept on top, then edged again
    lum = G.astype(int) @ np.array([3, 6, 1]) // 10
    core = legs & (lum > 70)
    base = np.median(G[core], axis=0); lite = np.minimum(base * 1.28 + 10, 255); dark = base * 0.7
    lm = _morph(legs, leg_grow, 'dilate') & ~body
    lc = np.zeros(G.shape, np.int32); lc[lm] = base
    tl = lm & ~np.roll(lm, (1, 1), (0, 1)); lc[tl] = lite          # facing the light
    br = lm & ~np.roll(lm, (-1, -1), (0, 1)); lc[br] = dark        # away from it
    Gi = G.astype(int); gold = (Gi[..., 0] > 150) & (Gi[..., 1] > 100) & (Gi[..., 2] < 100)
    pink = (Gi[..., 0] - Gi[..., 1] > 45) & (Gi[..., 2] - Gi[..., 1] > 45)
    inner = legs & _morph(legs, 1, 'erode') & ((lum < 50) | gold) & ~pink
    lc[inner] = G[inner]
    # the flesh at the shoulder stays as Gemini drew it
    flesh = legs & (Gi[..., 0] > Gi[..., 1] + 40) & (Gi[..., 0] < 200) & (Gi[..., 2] < 0.7 * Gi[..., 0])
    lc[flesh] = G[flesh]
    edge = lm & ~_morph(lm, 1, 'erode')
    lc[edge] = GHS.OL
    # body: stretched sideways about the centre line (nearest texel), drawn over the legs
    src_x = np.clip(((np.arange(W) + 0.5 - cx) / widen + cx).astype(int), 0, W - 1)
    bm = body[:, src_x]; bc = G[:, src_x]
    rgb = np.where(bm[..., None], bc, lc).astype(np.uint8); m = bm | lm
    # the plates a shade darker and harder, so the bone and gunmetal read against each other at game size
    f = rgb.astype(float) / 255; hot = (rgb[..., 0] > 200) & (rgb[..., 2] < 120)
    rgb = np.where(hot[..., None], rgb, (np.clip(f ** 1.3, 0, 1) * 255)).astype(np.uint8)
    _C['b'] = (rgb, m)
    return _C['b']

def _body(th):
    """Gemini's body alone (its legs left out, the shoulder flesh kept), widened, on a box th texels tall, with
    the box's grid-to-texel transform"""
    G, M, _ = GHS.native(SRC, 4)
    H, W = M.shape; ys, xs = np.nonzero(M); cx = (xs.min() + xs.max() + 1) / 2
    body = _morph(_morph(M, 5, 'erode'), 5, 'dilate') & M
    col = np.abs(np.arange(W)[None, :] + 0.5 - cx)
    legs = M & ~body & (col > 13)
    Gi = G.astype(int)
    flesh = legs & (Gi[..., 0] > Gi[..., 1] + 40) & (Gi[..., 0] < 200) & (Gi[..., 2] < 0.7 * Gi[..., 0])
    body = (M & ~legs) | _morph(flesh, 1, 'dilate') & M
    src_x = np.clip(((np.arange(W) + 0.5 - cx) / 1.26 + cx).astype(int), 0, W - 1)
    bm = body[:, src_x]; bc = G[:, src_x]
    f = bc.astype(float) / 255; hot = (bc[..., 0] > 200) & (bc[..., 2] < 120)
    bc = np.where(hot[..., None], bc, np.clip(f ** 1.3, 0, 1) * 255).astype(np.uint8)
    ys, xs = np.nonzero(bm); cy = (ys.min() + ys.max() + 1) / 2
    k = th / (ys.max() + 1 - ys.min()); hw = 50 / k; hh = (ys.max() + 1 - ys.min()) / 2
    n = (100, th)
    px, = GHS.area(bc, [bm], (cx - hw, cy - hh, cx + hw, cy + hh), n, 24, 70)
    # where the leg sockets are, in texels: the shoulder at the chest's widest, the hip at the waist below it
    to = lambda gx, gy: ((gx - (cx - hw)) * k, (gy - (cy - hh)) * k)
    return px, to, cx

def _biggest(a):
    from collections import deque
    H, W = a.shape; lab = np.zeros((H, W), np.int32); n = 0; best = (0, 0)
    for y0, x0 in zip(*np.nonzero(a)):
        if lab[y0, x0]: continue
        n += 1; lab[y0, x0] = n; q = deque([(y0, x0)]); cnt = 0
        while q:
            y, x = q.popleft(); cnt += 1
            for yy, xx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if 0 <= yy < H and 0 <= xx < W and a[yy, xx] and not lab[yy, xx]: lab[yy, xx] = n; q.append((yy, xx))
        best = max(best, (cnt, n))
    return lab == best[1]

def _legs(shape, segs, base):
    """the old weaver's legs: thin jointed steel, a thigh and a straight shin, lit from the top left, a lamp at
    each knee, the shin tapering to a point"""
    Hh, Ww = shape
    ss = 4; yy, xx = (np.mgrid[0:Hh * ss, 0:Ww * ss] + 0.5) / ss
    m = np.zeros((Hh * ss, Ww * ss), bool); knees = []
    for (x0, y0), (x1, y1), (x2, y2) in segs:
        for (ax, ay), (bx, by), w0, w1 in (((x0, y0), (x1, y1), 5.0, 4.4), ((x1, y1), (x2, y2), 4.2, 2.6)):
            dx, dy = bx - ax, by - ay; L2 = dx * dx + dy * dy
            t = np.clip(((xx - ax) * dx + (yy - ay) * dy) / L2, 0, 1)
            d = np.hypot(xx - ax - t * dx, yy - ay - t * dy)
            m |= d <= (w0 + (w1 - w0) * t) / 2 + 0.25
        knees.append((x1, y1))
    m = m.reshape(Hh, ss, Ww, ss).mean((1, 3)) > 0.45
    lite = np.minimum(base * 1.35 + 12, 255); dark = base * 0.62
    c = np.zeros(shape + (4,), np.uint8); c[m, :3] = base; c[m, 3] = 255
    # edged in the outline colour, then inside it a light rim facing the top left and a dark one away from it
    edge = m & ~(np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1))
    c[edge, :3] = GHS.OL; mi = m & ~edge
    tl = mi & (~np.roll(mi, 1, 0) | ~np.roll(mi, 1, 1)); c[tl, :3] = lite
    br = mi & (~np.roll(mi, -1, 0) | ~np.roll(mi, -1, 1)) & ~tl; c[br, :3] = dark
    for kx, ky in knees:
        x, y = int(kx), int(ky)
        c[y - 1:y + 1, x - 1:x + 1, :3] = (120, 72, 30); c[y - 1:y + 1, x - 1:x + 1, 3] = 255
        c[y - 1, x - 1, :3] = (255, 196, 92)
    return c

def weaver(th=104):
    """Gemini's weaver body with legs drawn like the old weaver's (Pat), th texels tall"""
    if th in _C: return _C[th]
    body, to, cx = _body(th)
    # stray texels Gemini's legs left beside the body go
    body[~_biggest(body[..., 3] > 0)] = 0
    Hh, Ww = body.shape[:2]
    G, M, _ = GHS.native(SRC, 4)
    base = np.median(G[(G.astype(int) @ np.array([3, 6, 1]) // 10 > 70) & M & (np.abs(G[..., 0].astype(int) - G[..., 2]) < 18)], axis=0) * 1.02
    mx = Ww / 2
    sx, sy = to(cx, 84); hx, hy = to(cx, 112)
    segs = []
    for sgn in (-1, 1):
        # Dec 2 (Pat): the legs like the old weaver's. Forelegs: out and up to the knee, the shin straight up.
        segs.append(((mx + sgn * 16, sy + 1), (mx + sgn * 33, sy - 7), (mx + sgn * 34, sy - 22)))
        # hind legs: out and down from the waist to the knee, the shin straight down
        segs.append(((mx + sgn * 14, hy + 2), (mx + sgn * 36, hy + 24), (mx + sgn * 37, hy + 42)))
    L = _legs((Hh, Ww), segs, base)
    out = Image.fromarray(L, 'RGBA'); out.alpha_composite(Image.fromarray(body, 'RGBA'))
    px = np.array(out)
    a = px[..., 3] > 0
    r0 = min(np.argmax(a.any(1)), np.argmax(a.any(1)[::-1])); c0 = min(np.argmax(a.any(0)), np.argmax(a.any(0)[::-1]))
    _C[th] = GHS.outline(px[r0:Hh - r0, c0:Ww - c0])
    return _C[th]

def glow(px): return GHS._halo(px, GHS.hot(px), 0.8, 1.0)

if __name__ == '__main__':
    import sys
    S = sys.argv[1]
    for nm, img in (('wv', weaver()),):
        im = Image.new('RGBA', img.shape[1::-1], (40, 26, 30, 255)); im.alpha_composite(Image.fromarray(img, 'RGBA'))
        im.resize((im.width * 5, im.height * 5), Image.NEAREST).save(f'{S}/{nm}.png'); print(nm, im.size)
