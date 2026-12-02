# Dec 2 (Pat): the sower redrawn by Gemini with no reference ("designed, not detailed"): a core pod with the red eye
# and two arc shields, which Gemini left well apart. The three pieces are found as the three big blobs, sampled
# down together on one grid by majority per texel (so they stay registered for the game's swing about the centre),
# and each gets its own outline.
import os, numpy as np
from PIL import Image, ImageFilter
from gemini_moth import blocks, lum
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
SRC = os.path.join(ROOT, 'art', 'gen', 'sower_gemini_v2.png')
OL = (8, 10, 16)
_CACHE = {}
MODE = 9

def components(m):
    # 4-connected labels of the mask's three largest blobs: 0 the middle one (core), 1 left shield, 2 right; -1 the rest
    from collections import deque
    H, W = m.shape; L = np.full((H, W), -1, np.int32); sizes = []; n = 0
    for y0 in range(0, H, 2):
        for x0 in range(0, W, 2):
            if not m[y0, x0] or L[y0, x0] >= 0: continue
            q = deque([(y0, x0)]); L[y0, x0] = n; cnt = 0; sx = 0
            while q:
                y, x = q.popleft(); cnt += 1; sx += x
                for yy, xx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                    if 0 <= yy < H and 0 <= xx < W and m[yy, xx] and L[yy, xx] < 0: L[yy, xx] = n; q.append((yy, xx))
            sizes.append((cnt, sx / cnt, n)); n += 1
    big = sorted(sizes, reverse=True)[:3]; big.sort(key=lambda t: t[1])
    out = np.full((H, W), -1, np.int8)
    for k, (_, _, i) in zip((1, 0, 2), big): out[L == i] = k
    return out

def parts(tw=66, ncol=18):
    if tw in _CACHE: return _CACHE[tw]
    a = np.array(Image.open(SRC).convert('RGB')).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bg = ((r - g > 90) & (b - g > 90) & (r > 150) & (b > 150)) | ((b > g + 45) & (r > 120) & (b > 0.6 * r) & (r - g > 70))
    m = np.array(Image.fromarray((~bg * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))) > 127
    # which piece each pixel is: the three biggest connected blobs, ordered left to right
    H0, W0 = m.shape
    lab = components(m)
    ys, xs = np.nonzero(m); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    cx = (x0 + x1) // 2
    # a square crop round the centre so the canvas centre is the swing centre
    half = max(cx - x0, x1 - cx, (y1 - y0) // 2 + 1)
    cy = (y0 + y1) // 2
    X0, Y0, S = cx - half, cy - half, 2 * half
    rgb = np.array(Image.fromarray(a.astype(np.uint8)).filter(ImageFilter.MedianFilter(3)))
    def crop(z, fill):
        out = np.full((S, S) + z.shape[2:], fill, z.dtype)
        sx0, sy0 = max(0, X0), max(0, Y0); sx1, sy1 = min(W0, X0 + S), min(H0, Y0 + S)
        out[sy0 - Y0:sy1 - Y0, sx0 - X0:sx1 - X0] = z[sy0:sy1, sx0:sx1]; return out
    rgb, lab = crop(rgb, 0), crop(lab, -1)
    q = Image.fromarray(rgb[lab >= 0][::4].reshape(1, -1, 3)).quantize(ncol, method=Image.Quantize.MEDIANCUT, kmeans=4)
    pal = np.array(q.getpalette()[:ncol * 3]).reshape(-1, 3)
    idx = np.minimum(np.array(Image.fromarray(rgb).quantize(palette=q, dither=Image.Dither.NONE)), ncol - 1)
    # the thin interior lines and noise sit well under a texel; a mode filter keeps the big masses clean
    idx = np.array(Image.fromarray(idx.astype(np.uint8)).filter(ImageFilter.ModeFilter(MODE)))
    out = {k: np.zeros((tw, tw, 4), np.uint8) for k in (0, 1, 2)}
    for j, (p0, p1) in enumerate(blocks(S, tw)):
        for i, (c0, c1) in enumerate(blocks(S, tw)):
            L = lab[p0:p1, c0:c1]; n = L.size
            for k in (0, 1, 2):
                sel = L == k
                if sel.sum() < 0.45 * n: continue
                out[k][j, i, :3] = pal[np.bincount(idx[p0:p1, c0:c1][sel], minlength=ncol).argmax()]; out[k][j, i, 3] = 255
    res = {}
    for k, name in ((0, 'core'), (1, 'plL'), (2, 'plR')):
        c = np.zeros((tw + 4, tw + 4, 4), np.uint8); c[2:-2, 2:-2] = out[k]
        al = c[..., 3] > 0; p = np.pad(al, 1)
        ring = (~al) & (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:])
        c[ring, :3] = OL; c[ring, 3] = 255
        res[name] = c
    _CACHE[tw] = res
    return res

def no_glow(px): return np.zeros_like(px), False

def glow(px):
    # the red eye, the amber lamps, and a touch of the gold trim
    rgb = px[..., :3].astype(np.int16); a = px[..., 3] > 0
    red = (rgb[..., 0] > 200) & (rgb[..., 1] < 110) & (rgb[..., 2] < 110)
    amber = (rgb[..., 0] > 210) & (rgb[..., 1] > 120) & (rgb[..., 2] < 90)
    hit = a & (red | amber)
    g = np.zeros_like(px); g[hit] = px[hit]
    im = Image.fromarray(g, 'RGBA')
    h = np.array(im.filter(ImageFilter.GaussianBlur(0.9))); h[..., 3] = (h[..., 3] * 0.7).astype(np.uint8)
    o = Image.fromarray(h, 'RGBA'); o.alpha_composite(im)
    return np.array(o), bool(hit.any())

if __name__ == '__main__':
    import sys
    S = sys.argv[1]
    for tw in (60, 66, 72):
        P = parts(tw)
        comp = Image.new('RGBA', P['core'].shape[1::-1], (0, 0, 0, 0))
        for k in ('plL', 'plR', 'core'): comp.alpha_composite(Image.fromarray(P[k], 'RGBA'))
        comp.resize((comp.width * 6, comp.height * 6), Image.NEAREST).save(f'{S}/sower_{tw}.png')
        print(tw, comp.size)


def native(sub=2):
    """the sower on Gemini's own pixel grid (about 8 source pixels a texel), then halved by majority in 2x2 blocks,
    which keeps lines whole where an uneven ratio would break them"""
    import import_gen as IG
    a = np.array(Image.open(SRC).convert('RGB')).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bg = ((r - g > 90) & (b - g > 90) & (r > 150) & (b > 150)) | ((b > g + 45) & (r > 120) & (b > 0.6 * r) & (r - g > 70))
    m = np.array(Image.fromarray((~bg * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))) > 127
    lab = components(m)
    pitch, fx, fy = IG.grid(a.astype(np.float32)); pitch /= sub
    fx %= pitch; fy %= pitch
    nx, ny = int((a.shape[1] - fx) // pitch), int((a.shape[0] - fy) // pitch)
    med = np.array(Image.fromarray(a.astype(np.uint8)).filter(ImageFilter.MedianFilter(3)))
    G = np.zeros((ny, nx, 3), np.uint8); L = np.full((ny, nx), -1, np.int8)
    for j in range(ny):
        for i in range(nx):
            cx, cy = int(fx + (i + 0.5) * pitch), int(fy + (j + 0.5) * pitch)
            G[j, i] = med[cy, cx]; L[j, i] = lab[cy, cx]
    return G, L

def halve(G, L, ncol=20):
    q = Image.fromarray(G[L >= 0].reshape(1, -1, 3)).quantize(ncol, method=Image.Quantize.MEDIANCUT, kmeans=4)
    pal = np.array(q.getpalette()[:ncol * 3]).reshape(-1, 3)
    idx = np.minimum(np.array(Image.fromarray(G).quantize(palette=q, dither=Image.Dither.NONE)), ncol - 1)
    ys, xs = np.nonzero(L >= 0)
    # centre the 2x2 blocks on the sower's middle so the halves match the swing centre
    cx = (xs.min() + xs.max() + 1) / 2; cy = (ys.min() + ys.max() + 1) / 2
    half = int(np.ceil(max(cx - xs.min(), xs.max() + 1 - cx, cy - ys.min(), ys.max() + 1 - cy) / 2)) + 1
    x0, y0 = int(round(cx)) - 2 * half, int(round(cy)) - 2 * half
    n = 2 * half
    out = {k: np.zeros((n, n, 4), np.uint8) for k in (0, 1, 2)}
    for j in range(n):
        for i in range(n):
            ys_ = slice(max(0, y0 + 2 * j), max(0, y0 + 2 * j + 2)); xs_ = slice(max(0, x0 + 2 * i), max(0, x0 + 2 * i + 2))
            Lb, Ib = L[ys_, xs_], idx[ys_, xs_]
            for k in (0, 1, 2):
                sel = Lb == k
                if sel.sum() < 2: continue
                v = np.bincount(Ib[sel], minlength=ncol).astype(float)
                # ties go to the more striking colour (darker lines, the eye, flesh, gold) so features don't drop out
                Lp = lum(pal); sat = pal.max(1) - pal.min(1)
                v += 0.01 * (sat / 255) + 0.005 * (1 - Lp / 255)
                out[k][j, i, :3] = pal[v.argmax()]; out[k][j, i, 3] = 255
    res = {}
    for k, name in ((0, 'core'), (1, 'plL'), (2, 'plR')):
        c = np.zeros((n + 4, n + 4, 4), np.uint8); c[2:-2, 2:-2] = out[k]
        al = c[..., 3] > 0; p = np.pad(al, 1)
        ring = (~al) & (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:])
        c[ring, :3] = OL; c[ring, 3] = 255
        res[name] = c
    return res


_BOX = {}
def boxed(n=76, ncol=24, sharp=90):
    if (n, ncol, sharp) not in _BOX: _BOX[(n, ncol, sharp)] = _boxed(n, ncol, sharp)
    return _BOX[(n, ncol, sharp)]

def _boxed(n, ncol, sharp):
    """the clean grid area-sampled to n texels across (each piece on its own so they never bleed), sharpened a
    touch, then snapped back to a palette taken from the clean grid so the colours stay flat"""
    G, L = native()
    ys, xs = np.nonzero(L >= 0)
    cx = (xs.min() + xs.max() + 1) / 2; cy = (ys.min() + ys.max() + 1) / 2
    half = max(cx - xs.min(), xs.max() + 1 - cx, cy - ys.min(), ys.max() + 1 - cy) + 1
    box = (cx - half, cy - half, cx + half, cy + half)
    q = Image.fromarray(G[L >= 0].reshape(1, -1, 3)).quantize(ncol, method=Image.Quantize.MEDIANCUT, kmeans=4)
    pal = np.array(q.getpalette()[:ncol * 3]).reshape(-1, 3)
    res = {}
    for k, name in ((0, 'core'), (1, 'plL'), (2, 'plR')):
        m = (L == k)
        pm = Image.fromarray((G * m[..., None]).astype(np.uint8)).resize((n, n), Image.BOX, box=box)
        cov = np.array(Image.fromarray((m * 255).astype(np.uint8)).resize((n, n), Image.BOX, box=box)).astype(float) / 255
        col = (np.array(pm).astype(float) / np.maximum(cov[..., None], 1e-3)).clip(0, 255).astype(np.uint8)
        col = np.array(Image.fromarray(col).filter(ImageFilter.UnsharpMask(1, sharp, 1)))
        idx = np.minimum(np.array(Image.fromarray(col).quantize(palette=q, dither=Image.Dither.NONE)), ncol - 1)
        out = np.zeros((n, n, 4), np.uint8); a = cov > 0.5
        out[..., :3] = pal[idx]; out[..., 3] = a * 255; out[~a] = 0
        c = np.zeros((n + 4, n + 4, 4), np.uint8); c[2:-2, 2:-2] = out
        al = c[..., 3] > 0; p = np.pad(al, 1)
        ring = (~al) & (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:])
        c[ring, :3] = OL; c[ring, 3] = 255
        res[name] = c
    return res
