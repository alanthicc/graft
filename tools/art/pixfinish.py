# Pixel finisher (Dec 7, Pat 4:39 PM: "build the tools we need or what will take us to the next level"). A pixel artist's
# cleanup pass for any sprite that is already on the shared colour families (onramps.FAM), so Gemini cuts and our own
# cutters come out looking hand-placed. Steps, each one its own switch:
#   orphans   a lone pixel unlike every neighbour takes the colour most of its neighbours agree on (same family only)
#   islands   a 1-2 px fleck of one shade inside a panel of the same family merges into the panel (clean clusters)
#   jaggies   a 1 px ink line that steps in an L ("doubles") loses its corner pixel, so lines run in clean steps
#   clusters  a pixel in a different family from the panel round it (a bluish fleck in grey steel) joins the panel's family
#             at its own lightness, then each pixel takes the median step of its same-family neighbours: Gemini's mottle
#             goes, facets of 2 art px and more stay
#   light     each panel between ink lines is lit from the top left: rims facing up-left climb its own family,
#             rims facing down-right sink, and a gentle roll crosses the panel (art rule 4)
#   specular  the most lit spot of each big panel goes to the top of its family: the crisp highlight
# Glow (lit trim, lights, eyes) and ink are never relit; the outline is never moved, so a sprite keeps its size and
# its hit areas. Every colour stays on the shared families (rule 5), so palcheck stays at 100%.
# usage: python3 tools/art/pixfinish.py key [key ...] [--out dir] [--only orphans,islands,...] [--report]
#   (no --out: art/pixel is rewritten; run it once per sprite, after its cutter: it is not meant to be stacked)
import os, sys, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from onramps import FAM, oklab
PIX = os.path.join(HERE, '..', '..', 'art', 'pixel')
STEPS = ['orphans', 'islands', 'jaggies', 'clusters', 'light']   # specular only on request (--only ...,specular): a lone top-step pixel read as a fleck in tests
N8 = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]

_F = None
def fams():
    """every shared colour -> (family, step), families sorted dark to light; nearest lookup for anything off them"""
    global _F
    if _F is None:
        fs, idx = {}, {}
        for k, cs in FAM.items():
            cs = sorted({tuple(int(v) for v in c) for c in cs}, key=lambda c: oklab(np.array([c], float))[0, 0]); fs[k] = cs
            for i, c in enumerate(cs): idx.setdefault(c, (k, i))
        allc = np.array(list(idx), float)
        _F = (fs, idx, allc, oklab(allc))
    return _F

def classify(a):
    op = a[..., 3] > 0; c = a[..., :3].astype(int); mx, mn = c.max(-1), c.min(-1)
    ink = op & (c.sum(-1) <= 70)
    glow = op & ~ink & (((mx > 120) & (mx - mn > 0.45 * mx)) | (mn > 215))
    return op, ink, glow, op & ~ink & ~glow

def index_map(a, body):
    """(family id, step) per body pixel; -1 elsewhere"""
    fs, idx, allc, allL = fams(); names = list(fs)
    F = np.full(a.shape[:2], -1, int); S = np.full(a.shape[:2], -1, int); cache = {}
    for y, x in zip(*np.nonzero(body)):
        t = tuple(int(v) for v in a[y, x, :3])
        if t not in cache:
            fi = idx.get(t)
            if fi is None: fi = idx[tuple(int(v) for v in allc[((oklab(np.array([t], float)) - allL) ** 2).sum(-1).argmin()])]
            cache[t] = (names.index(fi[0]), fi[1])
        F[y, x], S[y, x] = cache[t]
    return F, S, names

def paint(a, F, S, body, names, F0=None, S0=None):
    """only pixels a step changed are repainted: a colour that is not exactly on the families keeps its own value"""
    fs = fams()[0]; out = a.copy(); ch = body if F0 is None else body & ((F != F0) | (S != S0))
    for y, x in zip(*np.nonzero(ch)):
        cs = fs[names[F[y, x]]]; out[y, x, :3] = cs[int(np.clip(S[y, x], 0, len(cs) - 1))]
    return out

def orphans(F, S, body):
    H, W = F.shape; n = 0; F2, S2 = F.copy(), S.copy()
    for y, x in zip(*np.nonzero(body)):
        nb = [(F[y + dy, x + dx], S[y + dy, x + dx]) for dy, dx in N8 if 0 <= y + dy < H and 0 <= x + dx < W and body[y + dy, x + dx]]
        if len(nb) < 6 or (F[y, x], S[y, x]) in nb: continue
        vals, cnt = np.unique(np.array(nb), axis=0, return_counts=True); best = vals[cnt.argmax()]
        if cnt.max() >= 5 and best[0] == F[y, x] and abs(best[1] - S[y, x]) <= 2: F2[y, x], S2[y, x] = best; n += 1
    return F2, S2, n

def islands(F, S, body, size=2):
    n = 0; S2 = S.copy(); key = np.where(body, F * 100 + S, -1)
    for v in np.unique(key[key >= 0]):
        lab, k = nd.label(key == v)
        for i in range(1, k + 1):
            m = lab == i
            if m.sum() > size: continue
            ring = nd.binary_dilation(m) & ~m
            rb = ring & body
            if rb.sum() < ring.sum() or rb.sum() < 4: continue      # touches ink, glow or the outside: a detail, keep it
            if (F[rb] != F[m][0]).any(): continue                   # a different family round it: a detail, keep it
            st, cnt = np.unique(S[rb], return_counts=True)
            if cnt.max() < 0.6 * rb.sum(): continue
            S2[m] = st[cnt.argmax()]; n += 1
    return S2, n

def jaggies(a, ink, body, F, S):
    """an interior 1 px ink line stepping in an L loses the corner pixel; the gap takes the panel colour beside it"""
    H, W = ink.shape; n = 0; out_ink = ink.copy(); op = a[..., 3] > 0
    for y, x in zip(*np.nonzero(ink)):
        if y < 1 or x < 1 or y >= H - 1 or x >= W - 1 or not op[y - 1:y + 2, x - 1:x + 2].all(): continue
        I = out_ink[y - 1:y + 2, x - 1:x + 2]
        if I.sum() != 3: continue     # exactly two ink neighbours: a plain line
        for d1, d2 in [((-1, 0), (0, 1)), ((0, 1), (1, 0)), ((1, 0), (0, -1)), ((0, -1), (-1, 0))]:
            if I[1 + d1[0], 1 + d1[1]] and I[1 + d2[0], 1 + d2[1]]:
                # the two arms touch diagonally without this pixel, so the line stays joined; the corner pixel joins
                # the panel on the outside of the bend
                ny, nx = y - d1[0] - d2[0], x - d1[1] - d2[1]
                if not body[ny, nx]: break
                out_ink[y, x] = False; body[y, x] = True; F[y, x], S[y, x] = F[ny, nx], S[ny, nx]; n += 1
                break
    return out_ink, body, F, S, n

def clusters(F, S, body, names):
    fs = fams()[0]; H, W = F.shape; F2, S2 = F.copy(), S.copy(); n = 0
    Lof = lambda f, i: oklab(np.array([fs[names[f]][i]], float))[0, 0]
    for y, x in zip(*np.nonzero(body)):
        nb = [F[y + dy, x + dx] for dy, dx in N8 if 0 <= y + dy < H and 0 <= x + dx < W and body[y + dy, x + dx]]
        if len(nb) < 7: continue
        v, c = np.unique(nb, return_counts=True); maj = v[c.argmax()]
        if maj == F[y, x] or c.max() < 7 or (np.array(nb) == F[y, x]).sum() > 1: continue   # a lone fleck, not a seam
        L = Lof(F[y, x], S[y, x]); cs = fs[names[maj]]
        d = [abs(Lof(maj, i) - L) for i in range(len(cs))]; j = int(np.argmin(d))
        if d[j] < 0.06: F2[y, x], S2[y, x] = maj, j; n += 1
    S3 = S2.copy()
    for y, x in zip(*np.nonzero(body)):
        ns = [S2[y + dy, x + dx] for dy, dx in N8 + [(0, 0)] if 0 <= y + dy < H and 0 <= x + dx < W and body[y + dy, x + dx] and F2[y + dy, x + dx] == F2[y, x]]
        if len(ns) >= 7:
            # speckle only: no neighbour shares this step and it sits 2+ steps off the median. Gradients, seams and
            # lines all have a neighbour on the same step, so the artist's shading stays
            m = int(np.median(ns)); same = sum(1 for v in ns if v == S2[y, x]) - 1
            if same == 0 and abs(m - S2[y, x]) >= 2: S3[y, x] = m; n += 1
    return F2, S3, n

def shade_of(m, cap, sig):
    h = np.minimum(nd.distance_transform_edt(m), cap); hs = nd.gaussian_filter(h, sig)
    gy, gx = np.gradient(hs); L = np.array([-1.0, -1.0, 1.1]); L /= np.linalg.norm(L)
    nn = np.sqrt(gx ** 2 + gy ** 2 + 1)
    return (-gx * L[0] - gy * L[1] + L[2]) / nn - L[2]

def lightness(F, S, body, names):
    fs = fams()[0]; L = np.zeros(F.shape); memo = {}
    for y, x in zip(*np.nonzero(body)):
        k = (F[y, x], int(S[y, x]))
        if k not in memo: memo[k] = oklab(np.array([fs[names[k[0]]][int(np.clip(k[1], 0, len(fs[names[k[0]]]) - 1))]], float))[0, 0]
        L[y, x] = memo[k]
    return L

def light(S, F, body, names, rim=1.0, roll=1.2, lim=1, flat=0.045):
    """lights panels that are still flat (a Gemini cut, a fill); a panel the artist already shaded is left alone, and
    the dark design lines between panels (darker than the 3x3 round them, not ink-dark) are never touched"""
    fs = fams()[0]; L = lightness(F, S, body, names)
    Lm = np.where(body, L, np.nan); med = nd.generic_filter(Lm, np.nanmedian, size=3, mode='constant', cval=np.nan)
    line = body & (L < med - 0.06)
    panel = body & ~line
    lab, k = nd.label(panel)                       # 4-connected: a diagonal line still splits two panels
    keep = np.zeros_like(panel)
    for i in range(1, k + 1):
        m = lab == i
        if m.sum() >= 12 and L[m].std() <= flat and nd.distance_transform_edt(m).max() >= 2.5: keep |= m   # thin rails and trim: left alone
    ns = ~panel; sh = lambda dy, dx: np.roll(np.roll(ns, dy, 0), dx, 1).astype(float)
    shade = (sh(1, 0) + sh(0, 1) - sh(-1, 0) - sh(0, -1) + 0.5 * (sh(1, 1) - sh(-1, -1))) * rim
    shade = shade + shade_of(panel, 7, 1.5) * roll
    step = np.clip(np.round(shade), -lim, lim).astype(int); step[~keep] = 0; S2 = S.copy()
    top = np.array([len(fs[names[f]]) - 1 if f >= 0 else 0 for f in F.ravel()]).reshape(F.shape)
    S2[body] = np.clip(S[body] + step[body], 0, top[body])
    return S2, np.where(keep, shade, -9), int((step[body] != 0).sum())

def specular(S, F, body, shade, names, big=60):
    fs = fams()[0]; lab, k = nd.label(body); n = 0; S2 = S.copy()
    for i in range(1, k + 1):
        m = lab == i
        if m.sum() < big: continue
        v = np.where(m, shade, -9); order = np.argsort(v[m])[::-1][:max(1, min(3, m.sum() // 80))]
        ys, xs = np.nonzero(m); spot = np.zeros_like(m); spot[ys[order], xs[order]] = True
        spot &= v >= 0.25
        for y, x in zip(*np.nonzero(spot)):
            S2[y, x] = len(fs[names[F[y, x]]]) - 1; n += 1
    return S2, n

def block(a):
    """the art pixel size inside the PNG (our sprites store each art pixel as a 2x2 block)"""
    h, w = a.shape[:2]
    for b in (4, 3, 2):
        if h % b == 0 and w % b == 0 and (a.reshape(h // b, b, w // b, b, 4) == a[::b, ::b][:, None, :, None]).all(): return b
    return 1

def finish(a, only=STEPS):
    b = block(a)
    if b > 1:
        out, rep = finish_art(a[::b, ::b].copy(), only)
        return np.repeat(np.repeat(out, b, 0), b, 1), dict(rep, block=b)
    return finish_art(a, only)

def finish_art(a, only=STEPS):
    a = a.copy(); op, ink, glow, body = classify(a); rep = {}
    F, S, names = index_map(a, body); F0, S0 = F.copy(), S.copy()
    if 'orphans' in only: F, S, rep['orphans'] = orphans(F, S, body)
    if 'islands' in only: S, rep['islands'] = islands(F, S, body)
    if 'jaggies' in only:
        ink, body, F, S, rep['jaggies'] = jaggies(a, ink, body.copy(), F, S)
    if 'clusters' in only: F, S, rep['clusters'] = clusters(F, S, body, names)
    shade = np.zeros(F.shape)
    if 'light' in only: S, shade, rep['lit'] = light(S, F, body, names)
    if 'specular' in only: S, rep['specular'] = specular(S, F, body, shade, names)
    out = paint(a, F, S, body, names, F0, S0)
    return out, rep

if __name__ == '__main__':
    args = sys.argv[1:]; out = None; only = STEPS
    if '--out' in args: i = args.index('--out'); out = args[i + 1]; del args[i:i + 2]
    if '--only' in args: i = args.index('--only'); only = args[i + 1].split(','); del args[i:i + 2]
    for k in [a for a in args if not a.startswith('--')]:
        a = np.array(Image.open(os.path.join(PIX, k + '.png')).convert('RGBA'))
        b, rep = finish(a, only)
        dst = os.path.join(out or PIX, k + '.png'); os.makedirs(os.path.dirname(dst), exist_ok=True)
        Image.fromarray(b, 'RGBA').save(dst)
        print(k, rep)
