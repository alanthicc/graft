# crisp(): shrink pixel art keeping its ink lines (used for the Pike's jet; see pike.py)
import sys, numpy as np
from PIL import Image
sys.path.insert(0,'/home/claude/graft/tools/art/spire/gemini'); from clean import shrink
def crisp(a, k, ink_t=0.3, ink_l=40, glow=False):
    """downsample pixel art keeping its ink lines: a target pixel with enough dark ink under it becomes ink, the
    rest is the average of the non-ink pixels under it snapped to the picture's palette.
    glow=True (Dec 6, the ships on the 2 px grid, art rule 1): a shrink to about half size would average the thin
    lit seams and trim (cyan, pink core, gold, violet, mint, the Spire's pearl) into the steel, so a target pixel with a quarter of its
    area lit keeps its strongest lit colour, and a lone body pixel unlike its four agreeing neighbours takes theirs"""
    H, W = a.shape[:2]; h, w = round(H * k), round(W * k)
    f = a.astype(float); op = f[..., 3] > 0; lum = f[..., :3].mean(-1); ink = op & (lum < ink_l)
    mx, mn = f[..., :3].max(-1), f[..., :3].min(-1)
    lit = op & (((mx > 140) & (mx - mn > 0.4 * mx)) | (mn > 200)) if glow else np.zeros(op.shape, bool)   # trim, or pearl and highlights
    out = np.zeros((h, w, 4), np.uint8); isg = np.zeros((h, w), bool)
    pal = np.unique(a[op & ~ink][:, :3].astype(int) // 4 * 4, axis=0)
    for y in range(h):
        y0, y1 = y / k, (y + 1) / k
        for x in range(w):
            x0, x1 = x / k, (x + 1) / k
            ys = slice(int(y0), max(int(y0) + 1, int(np.ceil(y1)))); xs = slice(int(x0), max(int(x0) + 1, int(np.ceil(x1))))
            o = op[ys, xs]
            if o.mean() < 0.5: continue
            gl = lit[ys, xs]
            if glow and gl.sum() >= 0.25 * o.sum():
                blk = f[ys, xs][gl][:, :3]; c = blk[blk.max(1).argmax()]
                out[y, x, :3] = pal[((pal - c) ** 2).sum(1).argmin()]; out[y, x, 3] = 255; isg[y, x] = True; continue
            i = ink[ys, xs]
            if i.sum() >= ink_t * o.sum(): out[y, x] = (14, 18, 26, 255); continue
            m = o & ~i; c = f[ys, xs][m][:, :3].mean(0)
            out[y, x, :3] = pal[((pal - c) ** 2).sum(1).argmin()]; out[y, x, 3] = 255
    if glow:
        o2 = out.copy(); body = (out[..., 3] > 0) & ~isg & (out[..., :3].astype(int).sum(-1) > 3 * 40)
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                if not body[y, x]: continue
                nb = [out[y - 1, x], out[y + 1, x], out[y, x - 1], out[y, x + 1]]
                if all(n[3] > 0 for n in nb):
                    cs = [tuple(n[:3]) for n in nb]
                    if cs.count(cs[0]) >= 3 and cs[0] != tuple(out[y, x, :3]) and sum(int(v) for v in cs[0]) > 120: o2[y, x, :3] = cs[0]
        out = o2
    op2 = out[..., 3] > 0; p = np.pad(op2, 1); ring = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~op2
    out[ring] = (14, 18, 26, 255)
    return out

def thin_ink(sm):
    """the shrunk outline is often two ink px deep (the picture's own outline plus the ring crisp adds; Dec 6): an outer ink px
    whose opaque neighbours are all ink goes, so the outline is one px (art rule 3)"""
    op = sm[..., 3] > 0; ink = op & (sm[..., :3].astype(int).sum(-1) < 3 * 26)
    po, pi = np.pad(op, 1), np.pad(ink, 1)
    nb_o = [po[:-2, 1:-1], po[2:, 1:-1], po[1:-1, :-2], po[1:-1, 2:]]; nb_i = [pi[:-2, 1:-1], pi[2:, 1:-1], pi[1:-1, :-2], pi[1:-1, 2:]]
    edge = ink & ~(nb_o[0] & nb_o[1] & nb_o[2] & nb_o[3])
    allink = np.ones(op.shape, bool); anyop = np.zeros(op.shape, bool)
    for o, i in zip(nb_o, nb_i): allink &= ~o | i; anyop |= o
    sm = sm.copy(); sm[edge & allink & anyop] = 0
    return sm
