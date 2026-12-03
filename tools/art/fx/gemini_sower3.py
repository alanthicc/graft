# Dec 3 (Pat): the third Sower, drawn by Gemini from a guided prompt (not round, moving parts): a seed drill whose
# four blades open like a flower round a red seed cluster. Pat sent two pictures: the drill shut and open
# (sower_gemini_v3_poses.jpg), and the open one beside its loose pieces (sower_gemini_v3_parts.jpg).
# The open drill is split into the body (with its arms and the seed cluster), the two outer blades and the two
# inner blades (the loose inner blades are laid back over the open picture to find where they sat, and cut away).
# Each blade turns about its own bolt; shut, the outer blades cross over the eye like a visor and the inner ones
# meet in a beak with the drill tip (the loose cone piece) on its point. The frames are turned at Gemini's own
# size, so the pixels stay clean, then brought down to the texel grid together on one palette.
import os, numpy as np
from collections import deque
from PIL import Image, ImageFilter
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
SRC = os.path.join(ROOT, 'art', 'gen', 'sower_gemini_v3_parts.jpg')
OL = (8, 10, 16)
FRAMES = 7                       # open amount 0, 1/6 .. 1
SPT = 8                          # Gemini pixels per texel
PIV = {'ouL': (732, 320), 'ouR': (1067, 320), 'inL': (782, 460), 'inR': (1015, 460)}   # each blade's bolt
SHUT = {'ouL': -78, 'ouR': 78, 'inL': -34.5, 'inR': 34.5}                              # degrees from open to shut
EYE = (900, 440)
INNER_AT = {6: (664, 431), 5: (999, 425)}   # where the loose inner blades sit in the open picture

def _label(m):
    H, W = m.shape; L = np.full((H, W), -1, np.int32); comps = []
    for y0 in range(H):
        for x0 in np.nonzero(m[y0] & (L[y0] < 0))[0]:
            if L[y0, x0] >= 0: continue
            n = len(comps); q = deque([(y0, x0)]); L[y0, x0] = n; cnt = 0; xa = xb = x0; ya = yb = y0
            while q:
                y, x = q.popleft(); cnt += 1; xa = min(xa, x); xb = max(xb, x); ya = min(ya, y); yb = max(yb, y)
                for yy, xx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                    if 0 <= yy < H and 0 <= xx < W and m[yy, xx] and L[yy, xx] < 0: L[yy, xx] = n; q.append((yy, xx))
            comps.append((cnt, xa, xb + 1, ya, yb + 1))
    return L, comps

_L = {}
def layers():
    if _L: return _L
    a = np.array(Image.open(SRC).convert('RGB')).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bg = (r - g > 90) & (b - g > 90) & (r > 150) & (b > 150)
    m = np.array(Image.fromarray((~bg * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))) > 127
    # the jpeg bleeds magenta into the dark outline: those pink-purple edge pixels go too
    spill = (r - g > 45) & (b - g > 45) & (b > 0.55 * r)
    a[spill & m] = (10, 12, 18)
    L, c = _label(m)
    big = [i for i, t in enumerate(c) if t[0] > 5000]
    def find(x, y): return min(big, key=lambda i: abs((c[i][1] + c[i][2]) / 2 - x) + abs((c[i][3] + c[i][4]) / 2 - y))
    H, W = 1100, 1800
    def place(i, at=None):
        _, x0, x1, y0, y1 = c[i]; at = at or (x0, y0)
        out = np.zeros((H, W, 4), np.uint8)
        out[at[1]:at[1] + y1 - y0, at[0]:at[0] + x1 - x0, :3] = a[y0:y1, x0:x1]
        out[at[1]:at[1] + y1 - y0, at[0]:at[0] + x1 - x0, 3] = (L[y0:y1, x0:x1] == i) * 255
        return out
    open_ = find(900, 436); cone = find(572, 717)
    inL, inR = place(find(143, 634), INNER_AT[6]), place(find(421, 634), INNER_AT[5])
    core = place(open_)
    cut = np.array(Image.fromarray((((inL[..., 3] > 0) | (inR[..., 3] > 0)) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))) > 0
    core[cut, 3] = 0
    Lc, cc = _label(core[..., 3] > 0); k = int(np.argmax([t[0] for t in cc])); core[Lc != k, 3] = 0
    _L.update(core=core, inL=inL, inR=inR, ouL=place(find(684, 394)), ouR=place(find(1116, 394)), cone=place(cone, (900 - (c[cone][2] - c[cone][1]) // 2, 780)))
    return _L

def frame_src(op):
    """the drill at open amount op (0 shut, 1 open), at Gemini's size on a transparent canvas"""
    Ly = layers(); s = 1 - op
    cv = Image.new('RGBA', Ly['core'].shape[1::-1], (0, 0, 0, 0))
    # the drill tip sits on the beak's point while it's shut and pulls back as the blades part
    if op < 0.2:
        cone = Image.fromarray(Ly['cone']); cv.alpha_composite(cone, (0, -int(op * 260)))
    def turn(k): return Image.fromarray(Ly[k]).rotate(-SHUT[k] * s, Image.BICUBIC, center=PIV[k]) if s else Image.fromarray(Ly[k])
    for k in ('inL', 'inR'): cv.alpha_composite(turn(k))
    cv.alpha_composite(Image.fromarray(Ly['core']))
    for k in ('ouL', 'ouR'): cv.alpha_composite(turn(k))
    return np.array(cv)

_F = {}
def frames(ncol=24, sharp=80):
    """all the frames on one texel grid and one palette; returns (list of RGBA arrays, eye offset from the canvas
    centre in texels)"""
    if _F: return _F['f'], _F['eye']
    src = [frame_src(i / (FRAMES - 1)) for i in range(FRAMES)]
    al = np.any([f[..., 3] > 0 for f in src], axis=0); ys, xs = np.nonzero(al)
    half = max(EYE[0] - xs.min(), xs.max() + 1 - EYE[0]); half = int(np.ceil(half / SPT)) * SPT
    y0 = int(np.floor(ys.min() / SPT)) * SPT; y1 = int(np.ceil((ys.max() + 1) / SPT)) * SPT
    box = (EYE[0] - half, y0, EYE[0] + half, y1); n = (2 * half // SPT, (y1 - y0) // SPT)
    opq = np.concatenate([f[..., :3][f[..., 3] > 128][::7] for f in src])
    q = Image.fromarray(opq.reshape(1, -1, 3)).quantize(ncol, method=Image.Quantize.MEDIANCUT, kmeans=4)
    pal = np.array(q.getpalette()[:ncol * 3]).reshape(-1, 3)
    out = []
    for f in src:
        cov8 = (f[..., 3] > 128)
        pm = Image.fromarray((f[..., :3] * cov8[..., None]).astype(np.uint8)).resize(n, Image.BOX, box=box)
        cov = np.array(Image.fromarray((cov8 * 255).astype(np.uint8)).resize(n, Image.BOX, box=box)).astype(float) / 255
        col = (np.array(pm).astype(float) / np.maximum(cov[..., None], 1e-3)).clip(0, 255).astype(np.uint8)
        col = np.array(Image.fromarray(col).filter(ImageFilter.UnsharpMask(1, sharp, 1)))
        idx = np.minimum(np.array(Image.fromarray(col).quantize(palette=q, dither=Image.Dither.NONE)), ncol - 1)
        o = np.zeros((n[1], n[0], 4), np.uint8); a = cov > 0.5
        o[..., :3] = pal[idx]; o[..., 3] = a * 255; o[~a] = 0
        c = np.zeros((n[1] + 4, n[0] + 4, 4), np.uint8); c[2:-2, 2:-2] = o
        aa = c[..., 3] > 0; p = np.pad(aa, 1)
        ring = (~aa) & (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:])
        c[ring, :3] = OL; c[ring, 3] = 255
        out.append(c)
    H = out[0].shape[0]
    eye = (0.0, (EYE[1] - y0) / SPT + 2 - H / 2)       # the eye sits on the centre line; this far below the middle
    _F.update(f=out, eye=eye)
    return out, eye

def glow(px):
    # the eye and the bright flesh
    rgb = px[..., :3].astype(np.int16); a = px[..., 3] > 0
    hit = a & (rgb[..., 0] > 200) & (rgb[..., 1] < 110) & (rgb[..., 2] < 110)
    g = np.zeros_like(px); g[hit] = px[hit]
    im = Image.fromarray(g, 'RGBA')
    h = np.array(im.filter(ImageFilter.GaussianBlur(0.9))); h[..., 3] = (h[..., 3] * 0.7).astype(np.uint8)
    o = Image.fromarray(h, 'RGBA'); o.alpha_composite(im)
    return np.array(o), bool(hit.any())

if __name__ == '__main__':
    import sys
    S = sys.argv[1]
    fs, eye = frames(); print('frame', fs[0].shape, 'eye', eye)
    W = fs[0].shape[1]; sheet = Image.new('RGBA', (W * len(fs), fs[0].shape[0]), (20, 22, 30, 255))
    for i, f in enumerate(fs): sheet.alpha_composite(Image.fromarray(f), (i * W, 0))
    sheet.resize((sheet.width * 4, sheet.height * 4), Image.NEAREST).save(f'{S}/sower3_frames.png')
