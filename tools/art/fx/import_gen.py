# GRAFT: bring an image-generator sprite (flat magenta background) onto the game's texel grid.
# Keys out the magenta, samples each texel cell by the majority palette colour of its middle, snaps everything
# to the game ramps (so the glow layer still finds the cores, flames and lamps), then rebuilds a clean 1-texel outline.
import os
import numpy as np
from PIL import Image
from possessed import Canvas, OL, DARK, STEEL, FLESH, CORE, AMBER, outline, grow, shrink, shift, lump
from layered import CYAN
from fleet import PLUME, GEM

PAL = [OL, DARK] + STEEL + FLESH + CORE + PLUME[:4] + [AMBER, CYAN]
NBASE = len(PAL)
PAL = PAL + GEM                  # the amber gem ramp (cores like the needler's and bloom's), used only when asked for
GE_I = list(range(NBASE, len(PAL)))
PAL_RGB = np.array([p[:3] for p in PAL], np.float32)
W8 = np.array([0.30, 0.59, 0.11], np.float32) ** 0.5

def snap(rgb, n=NBASE):
    d = (((rgb[..., None, :] - PAL_RGB[:n]) * W8) ** 2).sum(-1)
    return d.argmin(-1)

def grid(src, lo=8, hi=24):
    """the generator's own pixel pitch and phase, from where its colour steps fall"""
    best = None
    for ax in (1, 0):
        g = np.abs(np.diff(src, axis=ax)).sum(-1).sum(axis=1 - ax if ax == 0 else 0)
        g = g - g.mean(); n = np.arange(len(g))
        for p in np.arange(lo, hi, 0.02):
            v = (g * np.exp(2j * np.pi * n / p)).sum()
            if best is None or abs(v) > best[0]: best = (abs(v), p)
    pitch = best[1]
    ph = []
    for ax in (1, 0):
        g = np.abs(np.diff(src, axis=ax)).sum(-1).sum(axis=1 - ax if ax == 0 else 0)
        n = np.arange(len(g)); v = (g * np.exp(2j * np.pi * n / pitch)).sum()
        ph.append((np.angle(v) / (2 * np.pi) * pitch) % pitch + 0.5)   # a step sits between two source pixels
    return pitch, ph[0], ph[1]

PAL_INDEX_CORE_HI = 2 + len(STEEL) + len(FLESH) + 4
CO_I = list(range(2 + len(STEEL) + len(FLESH), 2 + len(STEEL) + len(FLESH) + len(CORE)))
FL_I = np.arange(2 + len(STEEL), 2 + len(STEEL) + len(FLESH))
def snap_in(rgb, allowed):
    d = (((PAL_RGB[allowed] - rgb) * W8) ** 2).sum(-1); return d.argmin()

def from_native(path, pad=1, mid=0.5, flesh_k=0.4, steel_k=0.92, relit=True, body_k=0.6, vein_k=0.3, flesh_lift=1.12, gem=False):
    """sample one texel per generator pixel: the cleanest import, when its grid is even"""
    src = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    r, g, b = src[..., 0], src[..., 1], src[..., 2]
    bg = (r - g > 90) & (b - g > 90) & (r > 150) & (b > 150)
    pitch, fx, fy = grid(src)
    ys, xs = np.where(~bg)
    i0 = int(np.floor((xs.min() - fx) / pitch)); i1 = int(np.ceil((xs.max() - fx) / pitch))
    j0 = int(np.floor((ys.min() - fy) / pitch)); j1 = int(np.ceil((ys.max() - fy) / pitch))
    tw, th = i1 - i0, j1 - j0
    w, h = tw + 2 * pad, th + 2 * pad
    w += w % 2; h += h % 2
    idx = snap(src * steel_k, len(PAL) if gem else NBASE); cv = Canvas(w, h); m0 = (1 - mid) / 2
    fmask = np.zeros((h, w), bool); alt = np.zeros((h, w), int); ffrac = np.zeros((h, w), np.float32); fmean = np.zeros((h, w, 3), np.float32); fhi = np.zeros((h, w), np.float32)
    for j in range(th):
        for i in range(tw):
            sx0 = fx + (i0 + i) * pitch; sy0 = fy + (j0 + j) * pitch
            a, bb = int(sy0 + pitch * m0), int(sy0 + pitch * (1 - m0)) + 1
            c, d = int(sx0 + pitch * m0), int(sx0 + pitch * (1 - m0)) + 1
            a, c = max(a, 0), max(c, 0)
            k = idx[a:bb, c:d][~bg[a:bb, c:d]]
            if k.size < max(1, (bb - a) * (d - c)) * 0.5: continue
            v = np.bincount(k, minlength=len(PAL)).argmax()
            # flesh is painted off the grid, so a flesh cell takes the mean of its whole flesh area instead of a vote
            A, B, C, D = int(sy0), int(sy0 + pitch) + 1, int(sx0), int(sx0 + pitch) + 1
            A, C = max(A, 0), max(C, 0)
            cell_i = idx[A:B, C:D]; cell_bg = bg[A:B, C:D]
            fl = np.isin(cell_i, FL_I) & ~cell_bg
            cs = src[A:B, C:D]; red = (cs[..., 0] > cs[..., 1] + 45) & (cs[..., 0] > cs[..., 2] + 25) & (cs[..., 1] < cs[..., 0] * 0.6) & ((cs[..., 2] > cs[..., 1] * 0.5 - 10) if gem else True) & ~cell_bg
            is_core = v in CO_I or v in GE_I
            ffrac[pad + j, pad + i] = 0 if is_core else red.mean()
            if red.any():
                fmean[pad + j, pad + i] = cs[red].mean(0)
                fhi[pad + j, pad + i] = (cs[red].sum(-1) > 480).mean()
            if fl.mean() >= flesh_k:
                v = FL_I[snap_in(src[A:B, C:D][fl].mean(0) * 1.05, FL_I)]
                hi = np.isin(cell_i[fl], FL_I[4:]) | np.isin(cell_i[fl], [PAL_INDEX_CORE_HI])
                if hi.mean() > 0.22: v = FL_I[4]          # keep the generator's wet highlights
                fmask[pad + j, pad + i] = True
            cv.px[pad + j, pad + i] = PAL[v]; cv.solid[pad + j, pad + i] = True
            alt[pad + j, pad + i] = np.bincount(k[~np.isin(k, FL_I)], minlength=len(PAL)).argmax() if (~np.isin(k, FL_I)).any() else v
    if relit:
        # the generator paints flesh off the grid, so redraw it with the game's own flesh: give every flesh texel back
        # to the metal under it, then light the main growth as one wet mass and lay the thinner runs as veins
        for y, x in zip(*np.where(fmask | (ffrac >= vein_k))):
            if alt[y, x] not in CO_I and alt[y, x] not in GE_I: cv.px[y, x] = PAL[alt[y, x]]
        sm = ffrac.copy(); sm = (sm * 4 + sum(np.roll(sm, s, a) for s in (1, -1) for a in (0, 1))) / 8
        body = sm >= body_k
        body = shrink(grow(body)) & cv.solid            # close the small holes so it lights as one mass
        body = grow(shrink(body)) & body                # and drop one-texel spurs
        vein = (ffrac >= vein_k) & ~body & cv.solid
        nb = sum(np.roll(vein | body, s, a) for s in (1, -1) for a in (0, 1))
        vein &= nb > 0
        cv.put(shift(vein, 0, 1) & cv.solid & ~vein & ~body, FLESH[0])
        cv.put(vein, FLESH[2]); cv.put(vein & (ffrac >= (vein_k + body_k) / 2), FLESH[3])
        # the growth keeps the generator's own shading (mean colour per texel), a dark rim where it meets the metal,
        # and its wet highlights
        for y, x in zip(*np.where(body)):
            cv.px[y, x] = PAL[FL_I[1:][snap_in(fmean[y, x] * flesh_lift, FL_I[1:])]]
        cv.put(body & (fhi >= 0.18), FLESH[4]); cv.put(body & (fhi >= 0.45) & shrink(body), FLESH[5])
        rim = body & ~shrink(body)
        cv.put(rim & shift(~body, 1, 0) | rim & shift(~body, 0, -1) & False, FLESH[1])
        cv.put(rim & (shift(~body, -1, 0) | shift(~body, 0, -1)), FLESH[0])
    else:
        # a lone flesh texel with no flesh beside it reads as noise: give it back to the metal under it
        nb = sum(np.roll(fmask, s, a) for s in (1, -1) for a in (0, 1))
        lone = fmask & (nb == 0)
        for y, x in zip(*np.where(lone)): cv.px[y, x] = PAL[alt[y, x]]
    ol = np.all(cv.px[..., :3] == OL[:3], -1) & cv.solid
    strip = ol & cv.solid & grow(~cv.solid)
    cv.px[strip] = 0; cv.solid &= ~strip
    outline(cv)
    return cv, pitch

def from_image(path, w=56, h=66, inner_h=None, mid=0.6):
    src = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    r, g, b = src[..., 0], src[..., 1], src[..., 2]
    bg = (r - g > 90) & (b - g > 90) & (r > 150) & (b > 150)
    ys, xs = np.where(~bg)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    inner_h = inner_h or h - 2
    cell = (y1 - y0) / inner_h
    tw = int(round((x1 - x0) / cell))
    if tw > w - 2: cell = (x1 - x0) / (w - 2); tw = w - 2
    th = int(round((y1 - y0) / cell))
    idx = snap(src)
    cv = Canvas(w, h)
    ox, oy = (w - tw) // 2, (h - th) // 2
    m0 = (1 - mid) / 2
    for j in range(th):
        for i in range(tw):
            sx0, sy0 = x0 + i * cell, y0 + j * cell
            a, bb = int(sy0 + cell * m0), int(sy0 + cell * (1 - m0)) + 1
            c, d = int(sx0 + cell * m0), int(sx0 + cell * (1 - m0)) + 1
            k = idx[a:bb, c:d][~bg[a:bb, c:d]]
            if k.size < (bb - a) * (d - c) * 0.5: continue
            v = np.bincount(k, minlength=len(PAL)).argmax()
            cv.px[oy + j, ox + i] = PAL[v]; cv.solid[oy + j, ox + i] = True
    # strip the generator's own outline from the silhouette edge, then draw ours
    ol = np.all(cv.px[..., :3] == OL[:3], -1) & cv.solid
    edge = cv.solid & grow(~cv.solid)
    strip = ol & edge
    cv.px[strip] = 0; cv.solid &= ~strip
    outline(cv)
    return cv

if __name__ == '__main__':
    import sys
    cv, p = from_native(sys.argv[1]); print('pitch', p, 'size', cv.w, cv.h)
    Image.fromarray(cv.px, 'RGBA').resize((cv.w * 8, cv.h * 8), Image.NEAREST).save(sys.argv[2])

# ---------------- Dec 1 (Pat): Gemini needler and bloom ----------------
def _cv(px):
    cv = Canvas(px.shape[1], px.shape[0]); cv.px[:] = px; cv.solid[:] = px[..., 3] > 0; return cv

def _reoutline(cv):
    ol = np.all(cv.px[..., :3] == OL[:3], -1) & cv.solid
    strip = ol & grow(~cv.solid)
    cv.px[strip] = 0; cv.solid &= ~strip
    outline(cv); return cv

NEEDLER_SPLIT = 24      # wing texels are x <= this on the left (mirrored on the right); the hinge knuckles stay on the body
NEEDLER_HINGE = (25.5, 20.5)
def needler_parts(path):
    """the Gemini needler cut at its wing hinges: body, left wing, right wing, all on the same canvas, plus each
    hinge's offset from the canvas centre in texels (the game turns each wing about its hinge)"""
    if path in _NEEDLER: return _NEEDLER[path]
    cv, _ = from_native(path, gem=True)
    px = cv.px.copy(); h, w = px.shape[:2]; x = np.arange(w)[None, :].repeat(h, 0)
    a = px[..., 3] > 0; ys, xs = np.where(a); cx = (xs.min() + xs.max()) / 2
    right = int(round(2 * cx - NEEDLER_SPLIT))
    out = {}
    for k, m in (('wL', x <= NEEDLER_SPLIT), ('wR', x >= right), ('body', (x > NEEDLER_SPLIT) & (x < right))):
        p = px.copy(); p[~m] = 0; out[k] = _reoutline(_cv(p)).px
    hy = NEEDLER_HINGE[1] - h / 2
    hinge = {'wL': (NEEDLER_HINGE[0] - w / 2, hy), 'wR': (2 * cx - NEEDLER_HINGE[0] - w / 2, hy)}
    _NEEDLER[path] = (out, hinge); return _NEEDLER[path]
_NEEDLER = {}

def rotsprite(px, deg, k=8):
    """turn pixel art without smearing it: blow it up, turn it nearest-neighbour, and take each cell's most common
    colour back down (transparent wins only if it holds most of the cell)"""
    h, w = px.shape[:2]
    big = Image.fromarray(px, 'RGBA').resize((w * k, h * k), Image.NEAREST).rotate(-deg, Image.NEAREST, center=(w * k / 2, h * k / 2))
    b = np.asarray(big).reshape(h, k, w, k, 4).transpose(0, 2, 1, 3, 4).reshape(h, w, k * k, 4)
    out = np.zeros_like(px)
    key = (b[..., 0].astype(np.int64) << 24) | (b[..., 1].astype(np.int64) << 16) | (b[..., 2].astype(np.int64) << 8) | b[..., 3]
    for y in range(h):
        for x in range(w):
            vals, cnt = np.unique(key[y, x], return_counts=True)
            op = vals & 255 > 0
            if cnt[op].sum() * 2 < k * k: continue
            v = vals[op][cnt[op].argmax()]
            out[y, x] = [(v >> 24) & 255, (v >> 16) & 255, (v >> 8) & 255, 255]
    return _reoutline(_cv(out)).px

_BLOOM = {}
def bloom_frame(path, deg):
    if path not in _BLOOM:
        cv, _ = from_native(path, gem=True)
        p = cv.px; s = max(p.shape[:2]) + 6; s += s % 2
        q = np.zeros((s, s, 4), np.uint8); oy, ox = (s - p.shape[0]) // 2, (s - p.shape[1]) // 2
        q[oy:oy + p.shape[0], ox:ox + p.shape[1]] = p      # room to turn without clipping a blade
        _BLOOM[path] = q
    return _BLOOM[path] if deg == 0 else rotsprite(_BLOOM[path], deg)

def sower_parts(path):
    """the Gemini sower cut into its core and two shields: Gemini left a one-pixel gap between them on most rows,
    so each row is cut at the gap nearest the core (rows where they touch borrow the cut from the row beside them).
    All three stay on the same canvas: the game swings the shields about the sower's centre"""
    if path in _SOWER: return _SOWER[path]
    src = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    r, g, b = src[..., 0], src[..., 1], src[..., 2]
    bg = (r - g > 90) & (b - g > 90) & (r > 150) & (b > 150)
    pitch, fx, fy = grid(src)
    ys, xs = np.where(~bg)
    i0 = int(np.floor((xs.min() - fx) / pitch)); j0 = int(np.floor((ys.min() - fy) / pitch))
    cv, _ = from_native(path)
    px = cv.px.copy(); h, w = px.shape[:2]
    def solid(i, j):
        cx, cy = int(fx + (i + 0.5) * pitch), int(fy + (j + 0.5) * pitch)
        return 0 <= cx < src.shape[1] and 0 <= cy < src.shape[0] and not bg[cy, cx]
    a = px[..., 3] > 0; yy, xx = np.where(a); mid = (xx.min() + xx.max()) / 2
    cuts = {}
    for y in range(h):
        j = y - 1 + j0
        row = [solid(x - 1 + i0, j) for x in range(w)]
        L = [x for x in range(int(mid - 20), int(mid - 2)) if not row[x]]
        R = [x for x in range(int(mid + 3), int(mid + 21)) if 0 <= x < w and not row[x]]
        if L and R: cuts[y] = (max(L), min(R))
    ks = sorted(cuts)
    lab = np.zeros((h, w), int)
    for y in range(h):
        cl, cr = cuts[min(ks, key=lambda k: abs(k - y))]
        lab[y, :cl] = 1; lab[y, cr + 1:] = 2
        lab[y, cl] = 1 if y in cuts else lab[y, cl]; lab[y, cr] = 2 if y in cuts else lab[y, cr]
    out = {}
    for k, v in (('core', 0), ('plL', 1), ('plR', 2)):
        p = px.copy(); p[lab != v] = 0; out[k] = _reoutline(_cv(p)).px
    _SOWER[path] = out; return out
_SOWER = {}
