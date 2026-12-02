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

def weaver(th=104):
    """the bulked weaver on a square box about its middle, th texels tall"""
    if th in _C: return _C[th]
    G, M = bulked()
    ys, xs = np.nonzero(M)
    cx = (xs.min() + xs.max() + 1) / 2; cy = (ys.min() + ys.max() + 1) / 2
    half = max(cx - xs.min(), xs.max() + 1 - cx, cy - ys.min(), ys.max() + 1 - cy) + 0.5
    k = th / (2 * (cy - ys.min() + 0.5)); n = int(round(2 * half * k))
    px, = GHS.area(G, [M], (cx - half, cy - half, cx + half, cy + half), (n, n), 24, 70)
    a = px[..., 3] > 0
    r0 = min(np.argmax(a.any(1)), np.argmax(a.any(1)[::-1])); c0 = min(np.argmax(a.any(0)), np.argmax(a.any(0)[::-1]))
    _C[th] = GHS.outline(px[r0:n - r0, c0:n - c0])
    return _C[th]

def glow(px): return GHS._halo(px, GHS.hot(px), 0.8, 1.0)

if __name__ == '__main__':
    import sys
    S = sys.argv[1]
    for nm, img in (('wv', weaver()),):
        im = Image.new('RGBA', img.shape[1::-1], (40, 26, 30, 255)); im.alpha_composite(Image.fromarray(img, 'RGBA'))
        im.resize((im.width * 5, im.height * 5), Image.NEAREST).save(f'{S}/{nm}.png'); print(nm, im.size)
