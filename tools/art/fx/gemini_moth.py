# Dec 1 (Pat): the Cinder Moth, Gemini's no-reference concept from Pat's brief, brought onto the texel grid.
# Keyed off magenta, made mirror-exact about the body, snapped to a palette taken from the image at full size and
# then sampled down by majority per texel (so the bone plates and crimson gore stay crisp instead of averaging to
# tan), re-outlined, with what makes it read (sun eyespots, burning eye cluster, white-hot tail, gold veins)
# pushed back on top so it survives at game size.
import os, numpy as np
from PIL import Image, ImageFilter
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
SRC = os.path.join(ROOT, 'art', 'gen', 'moth_gemini_v1.png')
OL = (24, 8, 10)
MODE = 11
CX = 663            # the body's mirror line in the source

def keyed(path=SRC):
    a = np.array(Image.open(path).convert('RGB')).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mag = (r > 150) & (b > 150) & (g < 110) & (np.abs(r - b) < 90)
    mag |= (b > g + 45) & (r > 90) & (b > 0.6 * r)      # the pink fringe the key leaves round the feathered antennae
    m = np.array(Image.fromarray((~mag * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))) > 127
    return a.astype(np.uint8), m

def symmetric(rgb, m):
    w = min(CX, rgb.shape[1] - CX)
    L, R = rgb[:, CX - w:CX].astype(np.int16), rgb[:, CX:CX + w].astype(np.int16)
    Lm, Rm = m[:, CX - w:CX], m[:, CX:CX + w]
    # each side is the mean of itself and the other's mirror where both have moth, else whichever has it
    both = Lm & Rm[:, ::-1]
    # the left half is the master (averaging the two halves smears the plates and gore into mud where they don't
    # line up exactly); the right only fills in where the left is torn and the right isn't
    left = np.where(Lm[..., None], L, R[:, ::-1])
    lm = Lm | Rm[:, ::-1]
    return np.concatenate([left, left[:, ::-1]], 1).astype(np.uint8), np.concatenate([lm, lm[:, ::-1]], 1), CX - w

def lum(c): c = np.asarray(c, np.float32); return 0.3 * c[..., 0] + 0.59 * c[..., 1] + 0.11 * c[..., 2]

def blocks(n_src, n_dst):
    e = np.linspace(0, n_src, n_dst + 1).round().astype(int); return list(zip(e[:-1], e[1:]))

def build(tw=88, ncol=26):
    rgb, m = keyed()
    rgb, m, off = symmetric(rgb, m)
    ys, xs = np.nonzero(m); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    rgb, m = rgb[y0:y1, x0:x1], m[y0:y1, x0:x1]
    H, W = m.shape
    th = int(round(tw * H / W))
    sx, sy = W / tw, H / th
    # where the features sit, in the cropped source
    def at(px, py): return ((px - off - x0) / sx, (py - y0) / sy)
    # palette from the whole moth at full size, gently cleaned first
    clean = np.array(Image.fromarray(rgb).filter(ImageFilter.MedianFilter(3)))
    # two palettes, one from the wings and one from the body, so the bone plates and gore keep their own colours
    body = np.zeros_like(m); bc = CX - off - x0; body[:, max(0, bc - 75):bc + 75] = True
    def palof(sel, n):
        q = Image.fromarray(clean[sel][::5].reshape(1, -1, 3)).quantize(n, method=Image.Quantize.MEDIANCUT, kmeans=4)
        return np.array(q.getpalette()[:n * 3]).reshape(-1, 3)
    pal = np.concatenate([palof(m & ~body, ncol - 12), palof(m & body, 12)])
    ncol = len(pal)
    pim = Image.new('P', (1, 1)); pim.putpalette(pal.astype(np.uint8).flatten().tolist() + [0] * (768 - ncol * 3))
    idx = np.array(Image.fromarray(clean).quantize(palette=pim, dither=Image.Dither.NONE))
    idx = np.minimum(idx, ncol - 1)
    # the gore threads cross the plates thinner than a texel; a mode filter on the body lets the plates read as plates
    # and keeps the gore where it pools between them
    bidx = np.array(Image.fromarray(idx.astype(np.uint8)).filter(ImageFilter.ModeFilter(MODE)))
    idx = np.where(body, bidx, idx)
    # vein mask: thin lines brighter than their surroundings in the wings
    Lf = lum(rgb); Lb = np.array(Image.fromarray(Lf.clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9))).astype(np.float32)
    vein = m & (Lf > Lb + 28) & (rgb[..., 0].astype(int) - rgb[..., 2] > 90)
    dark = m & (Lf < 34)
    out = np.zeros((th, tw, 4), np.uint8); cov = np.zeros((th, tw)); vcov = np.zeros((th, tw)); dcov = np.zeros((th, tw))
    for j, (a, b) in enumerate(blocks(H, th)):
        for i, (c, d) in enumerate(blocks(W, tw)):
            mm = m[a:b, c:d]; cov[j, i] = mm.mean()
            if cov[j, i] < 0.45: continue
            k = np.bincount(idx[a:b, c:d][mm], minlength=ncol).argmax()
            out[j, i, :3] = pal[k]; out[j, i, 3] = 255
            vcov[j, i] = vein[a:b, c:d].mean(); dcov[j, i] = dark[a:b, c:d].mean()
    return out, dict(at=at, sx=sx, sy=sy, vcov=vcov, dcov=dcov, th=th, tw=tw)

def put(out, x, y, col):
    x, y = int(round(x)), int(round(y))
    if 0 <= y < out.shape[0] and 0 <= x < out.shape[1] and out[y, x, 3]: out[y, x, :3] = col

def features(out, F):
    tw, th = F['tw'], F['th']
    # body contrast: the pale plates pushed toward bone, the gore between them kept deep, so the segments read
    for j in range(th):
        for i in range(tw):
            if not out[j, i, 3] or abs(i + 0.5 - tw / 2) > 5.5: continue
            c = out[j, i, :3].astype(float); L = lum(c)
            if L > 95 and abs(c[0] - c[2]) < 90: out[j, i, :3] = (c * 0.6 + np.array([236, 214, 190]) * 0.4).astype(np.uint8)
            elif L < 70: out[j, i, :3] = (c * 0.75 + np.array([92, 14, 30]) * 0.25).astype(np.uint8)
    # gold veins: texels the bright lines cross, lifted toward hot gold (wings only, off the body)
    cx = tw / 2
    for j in range(th):
        for i in range(tw):
            if not out[j, i, 3] or abs(i + 0.5 - cx) < 7: continue
            v = F['vcov'][j, i]
            if v > 0.24:
                c = out[j, i, :3].astype(float); t = min(1, (v - 0.16) * 3.2 + 0.35)
                out[j, i, :3] = (c * (1 - t) + np.array([246, 168, 70]) * t).astype(np.uint8)
    # sun eyespots: a black ring round a burning core, one texel of white-gold heart
    ex, ey = F['at'](264, 221); r = 1.25 * 42 / F['sx']    # a touch larger than drawn, so the sun reads at size
    for j in range(th):
        for i in range(tw):
            for side in (ex, tw - ex):
                dx, dy = i + 0.5 - side, (j + 0.5 - ey) * F['sy'] / F['sx']
                d = (dx * dx + dy * dy) ** 0.5
                if d < r * 0.52: col = (255, 214, 120) if d < r * 0.24 else (236, 120, 40)
                elif d < r * 0.66: col = (178, 60, 22)
                elif d < r * 1.02: col = (14, 6, 8)
                elif d < r * 1.32: col = (255, 150, 60) if (int(np.degrees(np.arctan2(dy, dx))) // 30) % 2 == 0 else None
                else: col = None
                if col: put(out, i, j, col)
    # the burning eye cluster on the skull
    for (px, py, hot) in ((622, 246, 1), (648, 246, 1), (616, 263, 0), (642, 266, 0), (630, 277, 0)):
        x, y = F['at'](px, py); put(out, x, y, (255, 196, 70) if hot else (238, 128, 30)); put(out, tw - 1 - x, y, (255, 196, 70) if hot else (238, 128, 30))
    # the white-hot tail emitter
    tx, _ = F['at'](663, 0)
    for py, cols in ((640, [(186, 58, 18)] * 3), (660, [(250, 140, 40), (255, 236, 190), (250, 140, 40)]), (680, [(255, 190, 90), (255, 250, 230), (255, 190, 90)]), (700, [(255, 230, 170)]), (715, [(255, 200, 110)])):
        _, y = F['at'](0, py); n = len(cols)
        for k, col in enumerate(cols): put(out, tx - 0.5 + (k - (n - 1) / 2) * (1 if n > 1 else 0), y, col)
    return out

def canvas(px, pad=2):
    h, w = px.shape[:2]
    c = np.zeros((h + pad * 2, w + pad * 2, 4), np.uint8); c[pad:pad + h, pad:pad + w] = px
    a = c[..., 3] > 0; p = np.pad(a, 1)
    ring = (~a) & (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:])
    c[ring, :3] = OL; c[ring, 3] = 255
    return c

def moth(tw=88):
    out, F = build(tw)
    out = features(out, F)
    half = tw // 2; out[:, tw - half:] = out[:, :half][:, ::-1]
    return canvas(out)

def glow(px):
    # the lit parts: white-hot tail, burning eyes and eyespot cores, bright vein gold
    rgb = px[..., :3].astype(np.int16); a = px[..., 3] > 0
    L = lum(rgb); warm = rgb[..., 0] - rgb[..., 2]
    hit = a & (((L > 168) & (warm > 110)) | (L > 215))
    g = np.zeros_like(px); g[hit] = px[hit]
    im = Image.fromarray(g, 'RGBA')
    h = np.array(im.filter(ImageFilter.GaussianBlur(0.9))); h[..., 3] = (h[..., 3] * 0.7).astype(np.uint8)
    out = Image.fromarray(h, 'RGBA'); out.alpha_composite(im)
    return np.array(out), bool(hit.any())

if __name__ == '__main__':
    import sys
    S = sys.argv[1]
    for tw in (80, 88, 96):
        c = moth(tw)
        Image.fromarray(c, 'RGBA').resize((c.shape[1] * 6, c.shape[0] * 6), Image.NEAREST).save(f'{S}/moth_{tw}.png')
        bg = Image.new('RGBA', (c.shape[1] * 2, c.shape[0] * 2), (40, 22, 18, 255)); bg.alpha_composite(Image.fromarray(c, 'RGBA').resize((c.shape[1] * 2, c.shape[0] * 2), Image.NEAREST))
        bg.save(f'{S}/moth_{tw}_game.png')
        print(tw, c.shape)


# ---- Dec 2 (Pat): the simpler moth, "fine for now": flat orange wings on gunmetal struts, one amber eye, a red
# tail light. Flat art, so it is snapped to its own small palette and sampled down by majority per texel; the
# wings get a light top-to-trailing-edge shade so they sit with the shaded sprites round them.
SRC2 = os.path.join(ROOT, 'art', 'gen', 'moth_gemini_v2.png')
CX2 = 672

def moth2(tw=88, ncol=10, shade=True):
    a = np.array(Image.open(SRC2).convert('RGB')).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mag = ((r > 150) & (b > 150) & (g < 110)) | ((b > g + 45) & (r > 90) & (b > 0.6 * r))
    m = np.array(Image.fromarray((~mag * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))) > 127
    rgb = np.array(Image.fromarray(a.astype(np.uint8)).filter(ImageFilter.MedianFilter(5)))
    w = min(CX2, rgb.shape[1] - CX2)
    L, R, Lm, Rm = rgb[:, CX2 - w:CX2], rgb[:, CX2:CX2 + w], m[:, CX2 - w:CX2], m[:, CX2:CX2 + w]
    left = np.where(Lm[..., None], L, R[:, ::-1]); lm = Lm | Rm[:, ::-1]
    rgb = np.concatenate([left, left[:, ::-1]], 1); m = np.concatenate([lm, lm[:, ::-1]], 1)
    ys, xs = np.nonzero(m); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    rgb, m = rgb[y0:y1, x0:x1], m[y0:y1, x0:x1]
    H, W = m.shape; th = int(round(tw * H / W))
    q = Image.fromarray(rgb[m][::5].reshape(1, -1, 3)).quantize(ncol, method=Image.Quantize.MEDIANCUT, kmeans=4)
    pal = np.array(q.getpalette()[:ncol * 3]).reshape(-1, 3)
    idx = np.minimum(np.array(Image.fromarray(rgb).quantize(palette=q, dither=Image.Dither.NONE)), ncol - 1)
    out = np.zeros((th, tw, 4), np.uint8)
    for j, (p0, p1) in enumerate(blocks(H, th)):
        for i, (c0, c1) in enumerate(blocks(W, tw)):
            mm = m[p0:p1, c0:c1]
            if mm.mean() < 0.45: continue
            out[j, i, :3] = pal[np.bincount(idx[p0:p1, c0:c1][mm], minlength=ncol).argmax()]; out[j, i, 3] = 255
    half = tw // 2; out[:, tw - half:] = out[:, :half][:, ::-1]
    if shade:
        # the wings (orange) a shade lighter along their leading edge, a shade deeper toward the body and the trailing edge
        rgbf = out[..., :3].astype(float); orange = (out[..., 3] > 0) & (rgbf[..., 0] - rgbf[..., 2] > 90)
        for j in range(th):
            for i in range(tw):
                if not orange[j, i]: continue
                up = j == 0 or not orange[j - 1, i]; down = j == th - 1 or not orange[j + 1, i]
                nb = abs(i + 0.5 - tw / 2) < 9
                if up and not nb: rgbf[j, i] = rgbf[j, i] * 0.7 + np.array([255, 196, 120]) * 0.3
                elif down or nb: rgbf[j, i] *= 0.82
        out[..., :3] = rgbf.clip(0, 255).astype(np.uint8)
    # what the small palette loses: the abdomen's segment seams, the amber eye and the red tail light
    sy = H / th; ty = lambda py: int((py - y0) / sy)
    gray = (out[..., 3] > 0) & (np.abs(out[..., 0].astype(int) - out[..., 2]) < 40)
    seam = np.array([62, 66, 74], np.uint8)
    for py in (468, 503, 538, 573, 608):
        j = ty(py)
        for i in range(tw):
            if gray[j, i] and abs(i + 0.5 - tw / 2) < 5: out[j, i, :3] = seam
    c0 = tw // 2 - 1
    for k, py in enumerate((304, 318, 332)):
        j = ty(py)
        for i in (c0, c0 + 1): out[j, i, :3] = (255, 226, 140) if k == 1 else (244, 140, 30)
    for k, py in enumerate((646, 660, 672)):
        j = min(th - 1, ty(py))
        for i in (c0, c0 + 1):
            if out[j, i, 3]: out[j, i, :3] = (255, 150, 140) if k == 1 else (232, 40, 40)
    return canvas(out)

def glow2(px):
    # only the amber eye and the red tail light glow: bright, saturated, on the body line
    rgb = px[..., :3].astype(np.int16); a = px[..., 3] > 0; h, w = a.shape
    cols = np.abs(np.arange(w) + 0.5 - w / 2) < 4
    hit = a & cols[None, :] & (rgb[..., 0] > 200) & (rgb[..., 0] - rgb[..., 2] > 110)
    g = np.zeros_like(px); g[hit] = px[hit]
    im = Image.fromarray(g, 'RGBA')
    hh = np.array(im.filter(ImageFilter.GaussianBlur(0.9))); hh[..., 3] = (hh[..., 3] * 0.7).astype(np.uint8)
    out = Image.fromarray(hh, 'RGBA'); out.alpha_composite(im)
    return np.array(out), bool(hit.any())
