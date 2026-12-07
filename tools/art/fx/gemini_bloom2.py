# GRAFT: Pat's second Gemini bloom (Dec 7, "one enemy look per stage"): a hive bloom of graft flesh bursting out of
# a jet engine ring, so the bloom belongs to Stage 1's taken fleet. Brought onto the art grid on the art rules:
# one texel per Gemini block, every colour on the shared families (steel_blue plate, flesh growth, fire gem),
# Gemini's own top-left light kept, one clean ink outline, at most 32 colours (rule 7, small enemy).
#   python3 tools/art/fx/gemini_bloom2.py [out.png]      (writes an 8x preview; export.py calls cut())
import os, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import import_gen as IG
from onramps import FAM, oklab

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
SRC = os.path.join(ROOT, 'art', 'gen', 'bloom_gemini_v2.png')
INK = np.array([12, 14, 18], np.uint8)
hx = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))
STEEL = [c for c in FAM['steel_blue']]
FLESH = [c for c in FAM['flesh'] if c not in (hx('#ff5a6e'), hx('#ffb0b8'))]   # the two pinkest stay off: bullet pink (rule 6)
GEM = [c for c in FAM['fire'][:8]]                                               # no butter yellow: pickup gold (rule 6)
CAP = 32

def _lab(c): return oklab(np.array(c, float).reshape(-1, 3))

def _near(lab, fam, lw=1.6):
    """nearest step of a family, lightness weighted so Gemini's light and shade land on the right steps"""
    fl = _lab(fam); d = ((fl - lab) * [lw, 1, 1]) ** 2
    return fam[int(d.sum(1).argmin())]

def cells(path=SRC):
    src = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    r, g, b = src[..., 0], src[..., 1], src[..., 2]
    bg = (r - g > 90) & (b - g > 90) & (r > 150) & (b > 150)
    pitch, fx, fy = IG.grid(src, 16, 30)               # Gemini's real block (~21 px); 10.7 is its half-step harmonic
    ys, xs = np.where(~bg)
    i0 = int(np.floor((xs.min() - fx) / pitch)); i1 = int(np.ceil((xs.max() - fx) / pitch))
    j0 = int(np.floor((ys.min() - fy) / pitch)); j1 = int(np.ceil((ys.max() - fy) / pitch))
    w, h = i1 - i0, j1 - j0
    rgb = np.zeros((h, w, 3), np.float32); op = np.zeros((h, w), bool)
    for j in range(h):
        for i in range(w):
            x0, y0 = fx + (i0 + i) * pitch, fy + (j0 + j) * pitch
            a, bb = int(y0 + pitch * 0.25), int(y0 + pitch * 0.75) + 1
            c, d = int(x0 + pitch * 0.25), int(x0 + pitch * 0.75) + 1
            a, c = max(a, 0), max(c, 0)
            m = ~bg[a:bb, c:d]
            if m.size == 0 or m.mean() < 0.5: continue
            rgb[j, i] = np.median(src[a:bb, c:d][m], 0); op[j, i] = True
    return rgb, op, pitch

def cut(path=SRC):
    rgb, op, _ = cells(path)
    h, w = op.shape
    lab = _lab(rgb.reshape(-1, 3)).reshape(h, w, 3)
    L, A, B = lab[..., 0], lab[..., 1], lab[..., 2]
    C = np.hypot(A, B); hue = np.degrees(np.arctan2(B, A)) % 360
    ink = op & (L < 0.2) & (C < 0.05)
    gem = op & (C > 0.12) & (hue > 20) & (hue < 75)
    near = np.zeros_like(gem)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1): near |= np.roll(np.roll(gem, dy, 0), dx, 1)
    gem |= near & op & (L > 0.8)                         # the gem's white glint
    rim = near & op & ~gem & (C > 0.04) & (hue < 40)     # its dark red socket
    flesh = op & ~gem & ~rim & (C > 0.06) & ((hue < 40) | (hue > 330))
    out = np.zeros((h, w, 4), np.uint8)
    for y, x in zip(*np.where(op)):
        if ink[y, x]: continue
        fam = GEM if gem[y, x] or rim[y, x] else FLESH if flesh[y, x] else STEEL
        out[y, x, :3] = _near(lab[y, x], fam); out[y, x, 3] = 255
    # a lone flesh texel inside plate reads as noise: give it the plate step around it
    fl = np.isin(out[..., :3].view([('', np.uint8)] * 3).reshape(h, w), np.array([tuple(c) for c in FLESH], dtype=[('', np.uint8)] * 3))
    for y, x in zip(*np.where(fl)):
        nb = [(y + dy, x + dx) for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= y + dy < h and 0 <= x + dx < w]
        if not any(fl[p] for p in nb):
            st = [tuple(out[p][:3]) for p in nb if out[p][3] and tuple(out[p][:3]) in [tuple(c) for c in STEEL]]
            if st: out[y, x, :3] = max(set(st), key=st.count)
    _cap(out)
    pad = 1; q = np.zeros((h + 2 * pad, w + 2 * pad, 4), np.uint8); q[pad:-pad, pad:-pad] = out
    return IG._reoutline(IG._cv(q)).px

def _cap(px, cap=CAP - 1):
    """rule 7: the rarest colours fold into their nearest kept neighbour until the sprite is within budget (ink is the +1)"""
    a = px[..., 3] > 0
    while True:
        u, n = np.unique(px[a][:, :3], axis=0, return_counts=True)
        if len(u) <= cap: return
        k = n.argmin(); lu = _lab(u)
        d = ((lu - lu[k]) ** 2).sum(1); d[k] = 9
        m = a & np.all(px[..., :3] == u[k], -1); px[m, :3] = u[d.argmin()]

def glow(px):
    """the gem glows: the fire steps from orange-red up"""
    hot = np.zeros(px.shape[:2], bool)
    for c in GEM[4:]: hot |= np.all(px[..., :3] == c, -1)
    hot &= px[..., 3] > 0
    g = np.zeros_like(px); g[hot] = px[hot]; return g, hot.any()

_FR = {}
def frame(deg, path=SRC):
    if path not in _FR:
        p = cut(path); s = max(p.shape[:2]) + 6; s += s % 2
        q = np.zeros((s, s, 4), np.uint8); oy, ox = (s - p.shape[0]) // 2, (s - p.shape[1]) // 2
        q[oy:oy + p.shape[0], ox:ox + p.shape[1]] = p      # room to turn without clipping a petal
        _FR[path] = q
    return _FR[path] if deg == 0 else IG.rotsprite(_FR[path], deg)

if __name__ == '__main__':
    p = frame(0); a = p[..., 3] > 0
    print('size', p.shape[1], p.shape[0], 'colours', len(np.unique(p[a][:, :3], axis=0)))
    Image.fromarray(p, 'RGBA').resize((p.shape[1] * 8, p.shape[0] * 8), Image.NEAREST).save(sys.argv[1] if len(sys.argv) > 1 else '/tmp/bloom2.png')
