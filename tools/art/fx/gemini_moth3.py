# Art step 4 (Dec 6): the Moth from Pat's Gemini image (art/gen/moth_gemini_v3.png, made from the step 4 prompt page),
# put on the art rules. Gemini drew it as chunky pixels about 12.6 px a block, 90 x 52 blocks, which is the Moth's
# canvas (92 x 52 art px) almost exactly, so each Gemini block becomes one art pixel with no resampling:
#   1. key off the magenta, mirror the left half (the master) so it's exactly symmetric
#   2. find Gemini's own pixel grid (pitch and phase) and take each block's majority colour from its middle
#   3. every pixel onto the shared ramps by hue then lightness: steel (spars, helm, plates), graft flesh 0-4 and its wine
#      half-steps (wings, veins; the top two pinks are the enemy bullets'), amber (eye, tip lights); near-black is the ink #0c0e12
#   4. the 1 px ink outline all round; tidy lone pixels
#   5. the wing beat as three frames drawn at art size: wing columns pulled in toward the body (100, 90, 80% wide),
#      the body untouched, re-outlined; plus the amber glow layer
#   python3 tools/art/fx/gemini_moth3.py [outdir]     (default art/pixel; writes st_moth, st_moth_f0-2, st_moth_glow)
import os, sys, json
import numpy as np
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, os.path.join(HERE, '..'))
sys.path.insert(0, os.path.join(HERE, '..', 'steel'))
from onramps import R, oklab
from steellib import OUTLINE
SRC = os.path.join(ROOT, 'art', 'gen', 'moth_gemini_v3.png')
W, H, CX = 92, 52, 46          # the Moth's canvas in art px (same as before, so the manifest and anchor stay)
CXS = 656                      # the body's mirror line in the source
BODY = 6                       # art px either side of the centre that are body, not wing (they don't move in the beat)
FRAMES = (1.0, 0.9, 0.8)
STEEL, FLESH, AMBER = R['steel'], R['flesh_deep'], R['amber']   # flesh_deep: flesh and its wine half-steps (Dec 6, Pat)

def keyed():
    a = np.array(Image.open(SRC).convert('RGB')).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mag = (r > 150) & (b > 150) & (g < 110) & (np.abs(r - b) < 90)
    m = np.array(Image.fromarray((~mag * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))) > 127
    w = min(CXS, a.shape[1] - CXS)
    # not mirrored here: the graft veins on the body grow differently on each side, and that's kept (see sym)
    return a[:, CXS - w:CXS + w].astype(np.uint8), m[:, CXS - w:CXS + w]

def grid(rgb, m):
    """Gemini's own pixel grid: the pitch and phase whose blocks are flattest inside"""
    Lf = rgb.astype(float).mean(-1)
    best = None
    for p in np.arange(12.45, 12.80, 0.025):
        for phx in np.arange(0, p, 0.5):
          for phy in np.arange(0, p, 0.5):
            cs = np.arange(phx + p / 2, Lf.shape[1], p).astype(int); rs = np.arange(phy + p / 2, Lf.shape[0], p).astype(int)
            # within-block spread, sampled at the block centre against points a third of a block away
            d = int(p / 3); v = 0
            for dy, dx in ((d, 0), (-d, 0), (0, d), (0, -d)):
                yy = np.clip(rs + dy, 0, Lf.shape[0] - 1); xx = np.clip(cs + dx, 0, Lf.shape[1] - 1)
                v += np.abs(Lf[np.ix_(rs, cs)] - Lf[np.ix_(yy, xx)]).mean()
            if best is None or v < best[0]: best = (v, p, phx, phy)
    return best[1:]

def sample(rgb, m, p, phx, phy):
    """each block's majority colour, from its middle (edges blur), and whether it's moth"""
    nx = int((rgb.shape[1] - phx) // p); ny = int((rgb.shape[0] - phy) // p)
    out = np.zeros((ny, nx, 3), np.uint8); op = np.zeros((ny, nx), bool)
    for j in range(ny):
        for i in range(nx):
            y0, x0 = phy + j * p, phx + i * p
            a, b, c, d = int(y0 + p * 0.25), int(y0 + p * 0.75), int(x0 + p * 0.25), int(x0 + p * 0.75)
            mm = m[a:b, c:d]
            if mm.mean() < 0.5: continue
            px = rgb[a:b, c:d][mm].reshape(-1, 3)
            q = (px // 12).astype(int); k = q[:, 0] * 10000 + q[:, 1] * 100 + q[:, 2]
            v, cnt = np.unique(k, return_counts=True); sel = px[k == v[cnt.argmax()]]
            out[j, i] = sel.mean(0); op[j, i] = True
    return out, op

def nearest(ramp, Lv):
    pl = oklab(np.array(ramp, float))[:, 0]
    return np.array(ramp)[np.abs(Lv[:, None] - pl[None]).argmin(1)]

def to_rules(rgb, op):
    """each pixel's ramp by hue, its step by lightness"""
    lab = oklab(rgb.reshape(-1, 3).astype(float)); Lv, A, B = lab[:, 0], lab[:, 1], lab[:, 2]
    c = rgb.reshape(-1, 3).astype(int); r, g, b = c[:, 0], c[:, 1], c[:, 2]
    out = np.zeros_like(c)
    amber = (r > 150) & (g > 80) & (b < 110) & (r - b > 110) & (g > b + 30)
    # the wings' dark wine is flesh, not ink: only a dark pixel with little red in it is ink
    red = ~amber & (A > 0.03) & (A > -B * 0.6) & (Lv > 0.13)
    ink = ~amber & ~red & (Lv < 0.24)
    steel = ~amber & ~red & ~ink
    out[amber] = nearest(AMBER[3:], Lv[amber])
    out[red] = nearest(FLESH, Lv[red])
    out[steel] = nearest(STEEL[1:], Lv[steel])
    out[ink] = OUTLINE
    return out.reshape(rgb.shape).astype(np.uint8)

def outline(a):
    """1 px ink outline: every opaque pixel touching the outside gets ink beside it, or becomes ink at the canvas edge"""
    op = a[..., 3] > 0; o = a.copy(); h, w = op.shape
    for y in range(h):
        for x in range(w):
            if not op[y, x] or tuple(a[y, x, :3]) == tuple(OUTLINE): continue
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                yy, xx = y + dy, x + dx
                if not (0 <= yy < h and 0 <= xx < w): o[y, x, :3] = OUTLINE; break
                if not op[yy, xx]: o[yy, xx] = (*OUTLINE, 255)
    return o

def tidy(a):
    """a lone pixel unlike its four neighbours, where three agree, takes theirs (amber lights and flesh veins kept)"""
    o = a.copy(); h, w = a.shape[:2]
    keep = {tuple(c) for c in AMBER + FLESH[6:]}
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            me = tuple(a[y, x])
            if me[3] == 0 or me[:3] in keep: continue
            nb = [tuple(a[y + dy, x + dx]) for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1))]
            if me in nb: continue
            for c in set(nb):
                if nb.count(c) >= 3 and c[3] == 255: o[y, x] = c; break
    return o

def base():
    rgb, m = keyed()
    p, phx, phy = grid(rgb, m)
    s, op = sample(rgb, m, p, phx, phy)
    ys, xs = np.nonzero(op); s, op = s[ys.min():ys.max() + 1, xs.min():xs.max() + 1], op[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    # strip Gemini's own dark rim: it is redrawn as the ink outline
    col = to_rules(s, op)
    a = np.zeros(s.shape[:2] + (4,), np.uint8); a[..., :3] = col; a[..., 3] = op * 255
    h, w = op.shape
    canvas = np.zeros((H, W, 4), np.uint8)
    oy, ox = (H - h) // 2, CX - w // 2
    ys0, xs0 = max(0, -oy), max(0, -ox)
    canvas[max(0, oy):max(0, oy) + h - ys0, max(0, ox):max(0, ox) + w - xs0] = a[ys0:H - oy if oy < 0 else h, xs0:]
    return canvas, (p, phx, phy, w, h)

def eye(a):
    """Gemini's cross-shaped amber eye sits on the mirror line, so the grid halves it to two pixels; put the cross back,
    two pixels wide so it stays symmetric"""
    amb = np.zeros((H, W), bool)
    for c in AMBER: amb |= np.all(a[..., :3] == c, -1) & (a[..., 3] > 0)
    ys = [y for y in range(H) if amb[y, CX - 1] and amb[y, CX]]
    if not ys: return a
    y = ys[0]; o = a.copy()
    for yy, xs, lv in ((y - 1, (CX - 1, CX), 4), (y, (CX - 2, CX + 1), 4), (y, (CX - 1, CX), 5), (y + 1, (CX - 1, CX), 4)):
        for x in xs: o[yy, x] = (*AMBER[lv], 255)
    return o

BODYW = 7     # art px either side of the centre kept as Gemini drew them (the body's uneven graft veins)
def mirror(a):
    """the wings exactly symmetric about the canvas centre (left half is the master); the body's middle columns are
    left as drawn, so the flesh veins Gemini grew over the right of the thorax and tail aren't lost"""
    o = np.concatenate([a[:, :CX], a[:, :CX][:, ::-1]], 1)
    o[:, CX - BODYW:CX + BODYW] = a[:, CX - BODYW:CX + BODYW]
    return o

def flap(a, f):
    """wing beat at art size: each column beyond the body takes the column (|dx| - BODY) / f further out"""
    if f == 1.0: return a.copy()
    o = np.zeros_like(a)
    for x in range(W):
        dx = x + 0.5 - CX; ad = abs(dx)
        src = ad if ad <= BODY else BODY + (ad - BODY) / f
        sx = int(np.floor(CX + np.sign(dx) * src))
        if 0 <= sx < W: o[:, x] = a[:, sx]
    # pixels left with ink but now off the shape's edge get cleaned by re-outlining from the non-ink core
    core = o.copy(); edge = (core[..., 3] > 0) & np.all(core[..., :3] == OUTLINE, -1)
    nb = np.zeros_like(edge)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        sh = np.roll(np.roll(core[..., 3] == 0, dy, 0), dx, 1); nb |= sh
    core[edge & nb] = 0
    return mirror(outline(core))

def glow(a):
    am = np.zeros((H, W, 4), np.uint8)
    isamb = np.zeros((H, W), bool)
    for c in AMBER: isamb |= np.all(a[..., :3] == c, -1) & (a[..., 3] > 0)
    am[isamb] = (0xf2, 0x9a, 0x2a, 255)
    al = Image.fromarray(np.ascontiguousarray(am[..., 3].repeat(2, 0).repeat(2, 1))).filter(ImageFilter.GaussianBlur(4.4))
    g = np.zeros((H * 2, W * 2, 4), np.uint8); g[..., :3] = (0xf2, 0x9a, 0x2a)     # blur the alpha only, so no dark fringe
    g[..., 3] = np.minimum(255, np.asarray(al).astype(np.float32) * 2.2).astype(np.uint8); return Image.fromarray(g)

def save(a, path): Image.fromarray(np.ascontiguousarray(a.repeat(2, 0).repeat(2, 1)), 'RGBA').save(path)

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'art', 'pixel')
    a, info = base()
    a = eye(mirror(tidy(mirror(outline(a)))))
    for i, f in enumerate(FRAMES):
        fr = flap(a, f) if f != 1.0 else a
        save(fr, os.path.join(out, 'st_moth_f%d.png' % i))
        if i == 0: save(fr, os.path.join(out, 'st_moth.png')); glow(fr).save(os.path.join(out, 'st_moth_glow.png'))
    mp = os.path.join(out, 'manifest.json')
    if os.path.exists(mp):
        m = json.load(open(mp))
        for i in range(len(FRAMES)): m['st_moth_f%d' % i] = dict(m['st_moth'])
        json.dump(m, open(mp, 'w'), indent=1, sort_keys=True)
    cols = {tuple(c) for c in a[a[..., 3] > 0][:, :3]}
    print('grid pitch %.3f phase %.1f,%.1f, %d x %d blocks; %d colours; wrote to %s' % (*info, len(cols), out))
