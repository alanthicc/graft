# GRAFT, Dec 1 (Pat): the Hollow Dreadnought phase 2, with plating borrowed from phase 1 over most of the gore.
# Pat: "if you needed to borrow a few panels from the phase 1 dreadnought art to cover some of the gore patches then do
# that. Be creative and blend them if possible. So that the entire thing isnt a pile of gore. Just gore in thoughtful
# places." The phase 1 image is fitted onto the phase 2 one by their silhouettes, and phase 2's own pixels show only
# where the hull was torn open: the chest round the turret sockets, a ring round each wing vent, and the lower canopy
# socket. Every tear gets a ragged edge: a dark gap, then a bright bent lip on the plate side.
#   python3 tools/art/gen/dread_p2_blend.py P1.png P2.png OUT.png [eye]
import sys
import numpy as np
from PIL import Image, ImageFilter

def silo(s):
    r, g, b = s[..., 0], s[..., 1], s[..., 2]
    bg = (r > g + 50) & (b > g + 50) & (r > 120) & (b > 120)
    return bg, (b > r + 60) & (b > g + 20)

def fit(p1, p2):
    def box(s):
        bg, pl = silo(s); ys, xs = np.where(~bg & ~pl); return xs.min(), xs.max(), ys.min(), ys.max()
    a, b = box(p1.astype(int)), box(p2.astype(int))
    sx, sy = (b[1] - b[0]) / (a[1] - a[0]), (b[3] - b[2]) / (a[3] - a[2])
    im = Image.fromarray(p1).transform((p2.shape[1], p2.shape[0]), Image.AFFINE,
                                       (1 / sx, 0, a[0] - b[0] / sx, 0, 1 / sy, a[2] - b[2] / sy), resample=Image.NEAREST)
    # fit the design anchors too: x is scaled about the left edge, so map the centre line through the same transform
    return np.asarray(im), (b[0] + b[1]) / 2, b[1] - b[0]

def noise(h, w, seed, blur):
    rng = np.random.default_rng(seed)
    n = Image.fromarray((rng.random((h, w)) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur))
    a = np.asarray(n).astype(np.float32); a = (a - a.mean()) / (a.std() + 1e-6); return a

def wounds(h, w, cx, span, eye):
    k = span / 1307.0                                     # the anchors were laid out on the 1307-wide phase 2 hull
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    F = np.full((h, w), -9.0, np.float32)
    # the chest: torn open round the five sockets, narrowing down the keel
    ys = np.array([222, 262, 300, 420, 500, 560, 602]); hw = np.array([0, 84, 146, 140, 90, 52, 0]) * k
    half = np.interp(yy, ys, hw, left=0, right=0)
    F = np.maximum(F, np.where(half > 0, 1 - np.abs(xx - cx) / np.maximum(half, 1), -9))
    # each wing vent sits in a ring of gore
    for dx, y, r in ((-470, 472, 56), (-291, 396, 56), (297, 396, 56), (472, 472, 56)):
        F = np.maximum(F, 1 - np.hypot(xx - (cx + dx * k), yy - y) / (r * k))
    # the lower canopy socket keeps a small tear (the top one is plated over: the fight uses six sockets)
    F = np.maximum(F, 1 - np.hypot(xx - cx, yy - 208) / (34 * k))
    if eye: F = np.maximum(F, 1 - np.hypot(xx - eye[0], yy - eye[1]) / eye[2])
    # ragged, chunky edges: worked out on a coarse grid at the art's own pixel size (5 px), with specks cleared
    C = 5; Fc = F[C // 2::C, C // 2::C]; ch, cw = Fc.shape
    m = (Fc + 0.22 * noise(ch, cw, 7, 1.6)) > 0
    m = despeck(despeck(m, 40), 60, invert=True)
    m = np.repeat(np.repeat(m, C, 0), C, 1)
    return np.pad(m, ((0, max(0, h - m.shape[0])), (0, max(0, w - m.shape[1]))), mode='edge')[:h, :w]

def despeck(m, n, invert=False):
    # drop islands (or holes, with invert) smaller than n coarse cells
    m = m.copy(); tgt = not invert; seen = np.zeros_like(m); H, W = m.shape
    for y0 in range(H):
        for x0 in range(W):
            if seen[y0, x0] or m[y0, x0] != tgt: continue
            st = [(y0, x0)]; seen[y0, x0] = True; comp = []
            while st:
                y, x = st.pop(); comp.append((y, x))
                for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                    if 0 <= yy < H and 0 <= xx < W and not seen[yy, xx] and m[yy, xx] == tgt: seen[yy, xx] = True; st.append((yy, xx))
            if len(comp) < n:
                for y, x in comp: m[y, x] = not tgt
    return m

def grow(m, n=1):
    for _ in range(n): m = m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
    return m

def blend(p1, p2, eye=None):
    w1, cx, span = fit(p1, p2)
    s1, s2 = w1.astype(np.float32), p2.astype(np.float32)
    bg1, pl1 = silo(w1.astype(int)); bg2, pl2 = silo(p2.astype(int))
    h, w = bg2.shape
    keep = wounds(h, w, cx, span, eye) & ~bg2
    out = np.where(keep[..., None], s2, s1)
    plate = ~keep & ~bg1                                   # where phase 1 has hull and no wound
    gap = grow(keep, 4) & ~keep & plate                     # the torn edge: a dark gap
    lip = grow(keep, 9) & ~grow(keep, 5) & plate            # then the plate's bent, catching lip
    out[gap] = out[gap] * 0.18 + np.array([9, 11, 19], np.float32) * 0.82
    out[lip] = out[lip] * 0.62 + np.array([0xcd, 0xd6, 0xe3], np.float32) * 0.38
    # the background stays magenta wherever neither image has hull
    out[bg1 & ~keep] = s2[bg1 & ~keep]
    out[keep & bg2] = s2[keep & bg2]
    out[h - 12:] = s2[h - 12:]                            # the generator's frame edge
    return out.clip(0, 255).astype(np.uint8)

if __name__ == '__main__':
    p1 = np.asarray(Image.open(sys.argv[1]).convert('RGB')); p2 = np.asarray(Image.open(sys.argv[2]).convert('RGB'))
    eye = (692, 186, 60) if len(sys.argv) > 4 and sys.argv[4] == 'eye' else None
    out = blend(p1, p2, eye); Image.fromarray(out).save(sys.argv[3])
    if len(sys.argv) > 5:                                  # and onto the game's texel grid, viewed at 6x
        sys.path.insert(0, __import__('os').path.dirname(__file__)); from dread_p2_metal import texels
        px = texels(out, int(sys.argv[5]), eye); Image.fromarray(px).resize((px.shape[1] * 6, px.shape[0] * 6), Image.NEAREST).save(sys.argv[3].replace('.png', '-game.png'))
