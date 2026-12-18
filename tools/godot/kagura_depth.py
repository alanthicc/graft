# Kagura's mask stands off the hull (Pat's play note Dec 18: "her face could push out more... more could be done during
# these banked frames"; later: "like its coming off the body of the ship, right now it just looks painted flat on").
# There is no 3D model to re-render, so this works on the 21 painted bank poses (-30 to +30 by 3 degrees):
#   1. find the porcelain mask (the cool white blob at the face) and fill its eyes, lips and mark,
#   2. shade it as a dome lit from the top left, so it reads round instead of flat white,
#   3. lift it off the hull: the mask moves up and, in a bank, further along the bank than the hull does (parallax),
#      and the gap it leaves is its own thickness, a darker porcelain wall on the lower and trailing side,
#   4. a soft drop shadow and a dark rim where it meets the hull.
#   python3 tools/godot/kagura_depth.py [--preview out.png]   (reads godot/art/rig/kagura_atlas.png; NOT folded in:
#   Pat passed on it Dec 18 5:07 PM, "we'll try again another time". Use --preview only.)
import sys, os
from collections import deque
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'tools', 'godot', 'src')
W, H, COLS, N = 198, 210, 7, 21
LIFT = 2          # art pixels the mask stands up off the hull (shown as wall below it)
PARALLAX = 3.0    # extra sideways travel at a full 30 degree bank
LIGHT = np.array([-0.55, -0.7, 0.62]); LIGHT = LIGHT / np.linalg.norm(LIGHT)

def frame_angle(i): return -30.0 + 3.0 * i

def cool_white(c, warm_ok=False):
    r, g, b, a = c[..., 0], c[..., 1], c[..., 2], c[..., 3]
    m = (a > 200) & (np.minimum(np.minimum(r, g), b) > 120)
    return m if warm_ok else m & (b >= r - 3)

def component(m, seed):
    h, w = m.shape; out = np.zeros(m.shape, bool); q = deque([seed]); out[seed] = True
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            yy, xx = y + dy, x + dx
            if 0 <= yy < h and 0 <= xx < w and m[yy, xx] and not out[yy, xx]: out[yy, xx] = True; q.append((yy, xx))
    return out

def fill(k):
    rows = np.zeros_like(k); cols = np.zeros_like(k)
    for y in range(k.shape[0]):
        xs = np.nonzero(k[y])[0]
        if len(xs): rows[y, xs.min():xs.max() + 1] = True
    for x in range(k.shape[1]):
        ys = np.nonzero(k[:, x])[0]
        if len(ys): cols[ys.min():ys.max() + 1, x] = True
    return rows & cols

def shift(m, dx, dy):
    o = np.zeros_like(m); h, w = m.shape
    ys, xs = slice(max(0, dy), min(h, h + dy)), slice(max(0, dx), min(w, w + dx))
    yo, xo = slice(max(0, -dy), min(h, h - dy)), slice(max(0, -dx), min(w, w - dx))
    o[ys, xs] = m[yo, xo]; return o

def dist_in(m, cap=10):
    # steps from the edge, inside the mask (4-neighbour erosion)
    d = np.zeros(m.shape, float); cur = m.copy()
    for k in range(1, cap + 1):
        d[cur] = k
        p = np.pad(cur, 1)
        cur = cur & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
        if not cur.any(): break
    return d

def find_mask(c, seed_guess, warm_ok):
    m = cool_white(c, warm_ok)
    pts = np.argwhere(m)
    if not len(pts): return None
    s = tuple(pts[((pts - seed_guess) ** 2).sum(1).argmin()])
    k = fill(component(m, s))
    # the chin under the lips is warmer white: grow down into light, unsaturated pixels touching the mask
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    soft = (c[..., 3] > 200) & (np.minimum(np.minimum(r, g), b) > 110) & (r - b < 40)
    ys, xs = np.nonzero(k)
    lim = np.zeros_like(k); lim[ys.min():ys.max() + 9, xs.min():xs.max() + 1] = True
    for _ in range(8):
        p = np.pad(k, 1)
        k = k | ((p[:-2, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & soft & lim)
    return fill(k)

def depth(c, i, seed_guess, warm_ok=False):
    M = find_mask(c, seed_guess, warm_ok)
    if M is None or M.sum() < 300 or M.sum() > 1400: return c, None
    a = frame_angle(i)
    sx = int(round(a / 30.0 * PARALLAX))
    out = c.copy().astype(float)
    orig = c.astype(float)
    # dome shading on the mask's own pixels; in a bank the dome turns with her, so the far cheek falls into shade
    d = dist_in(M, 9)
    h = np.sqrt(np.clip(d / 9.0, 0, 1))
    for _ in range(3):   # smooth the steps of the edge distance so the dome has no ridges
        p = np.pad(h, 1, mode='edge')
        h = (p[:-2, :-2] + p[:-2, 1:-1] + p[:-2, 2:] + p[1:-1, :-2] + p[1:-1, 1:-1] + p[1:-1, 2:] + p[2:, :-2] + p[2:, 1:-1] + p[2:, 2:]) / 9.0
    gy, gx = np.gradient(h)
    n = np.dstack([-gx * 4.0, -gy * 4.0, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    yaw = np.radians(a * 0.8)
    nx = n[..., 0] * np.cos(yaw) + n[..., 2] * np.sin(yaw)
    nz = -n[..., 0] * np.sin(yaw) + n[..., 2] * np.cos(yaw)
    n = np.dstack([nx, n[..., 1], nz])
    lam = np.clip((n * LIGHT).sum(2), 0, 1)
    sh = np.clip(1.0 + 0.8 * (lam - LIGHT[2]), 0.62, 1.08)   # flat middle keeps its paint; edges turn into light or shade
    face = orig.copy(); face[..., :3] = np.clip(orig[..., :3] * sh[..., None], 0, 255)
    # parallax: in a bank the face slides further than the hull; the strip it leaves is its trailing side
    top = shift(M, sx, 0)
    side = np.zeros_like(M)
    for k in range(abs(sx)): side |= shift(M, int(np.sign(sx)) * k, 0)
    side &= ~top
    # its thickness below it: the porcelain stands LIFT pixels off the hull, the wall seen under the chin
    below = np.zeros_like(M)
    for k in range(1, LIFT + 1): below |= shift(top | side, 0, k)
    below &= ~top & ~side
    wall = side | below
    # soft drop shadow on the hull, down and to the right
    body = (c[..., 3] > 0) & ~top & ~wall
    for (dx, dy, f) in ((sx + 1, LIFT + 1, 0.62),):   # thin (Pat, Dec 18 5:05 PM: "thinner shadow please")
        s = shift(M, dx, dy) & body
        out[s, :3] *= f
    # contact darkening: hull pixels touching the mask or its wall
    sil = top | wall
    edge = shift(sil, 1, 0) | shift(sil, -1, 0) | shift(sil, 0, 1) | shift(sil, 0, -1)
    out[edge & body, :3] *= 0.8
    # the wall: the porcelain's thickness, cooler than the bone and darker toward the hull
    for y, x in zip(*np.nonzero(wall)):
        k = 0.0
        if below[y, x]:
            for j in range(1, LIFT + 1):
                if y - j >= 0 and (top[y - j, x] or side[y - j, x]): k = (j - 1) / max(1, LIFT - 1); break
        else: k = 0.3
        out[y, x, :3] = np.array([150.0, 152.0, 166.0]) * (1.0 - 0.38 * k); out[y, x, 3] = 255
    # the face itself, moved
    ys, xs = np.nonzero(top)
    out[ys, xs] = face[ys, xs - sx]
    # a dark rim on the wall's outer edge, a pale lip on the face's upper left
    outside = ~sil
    lowR = sil & (shift(outside, 0, -1) | shift(outside, -1, 0))
    upL = top & (shift(outside, 0, 1) | shift(outside, 1, 0)) & ~lowR
    out[lowR & wall, :3] *= 0.55
    out[lowR & top, :3] *= 0.8
    out[upL, :3] = np.clip(out[upL, :3] * 1.06 + 6, 0, 255)
    return np.clip(out, 0, 255).astype(np.uint8), (top, wall)

def run(path_in, path_out, warm_ok=False):
    A = np.array(Image.open(path_in).convert('RGBA')).astype(int)
    O = A.copy()
    seed = np.array([85, 99])
    for i in range(N):
        y0, x0 = (i // COLS) * H, (i % COLS) * W
        c = A[y0:y0 + H, x0:x0 + W]
        # the face drifts with the bank: start the search from the neutral face, nudged along the bank
        guess = seed + np.array([0, int(round(frame_angle(i) / 30.0 * 6))])
        o, info = depth(c, i, guess, warm_ok)
        if info is None: print('frame %d: mask not found, left as is' % i)
        O[y0:y0 + H, x0:x0 + W] = o
    Image.fromarray(O.astype(np.uint8), 'RGBA').save(path_out)
    return A.astype(np.uint8), O.astype(np.uint8)

def preview(A, O, out):
    picks = [0, 5, 10, 15, 20]
    bg = (18, 16, 26, 255)
    z = 3
    crop = (45, 30, 155, 130)
    cw, chh = crop[2] - crop[0], crop[3] - crop[1]
    sheet = Image.new('RGBA', (cw * z * len(picks), chh * z * 2), bg)
    for j, i in enumerate(picks):
        y0, x0 = (i // COLS) * H, (i % COLS) * W
        for r, S in enumerate((A, O)):
            f = Image.fromarray(S[y0:y0 + H, x0:x0 + W]).crop(crop)
            b = Image.new('RGBA', f.size, bg); b.alpha_composite(f)
            sheet.paste(b.resize((cw * z, chh * z), Image.NEAREST), (j * cw * z, r * chh * z))
    sheet.save(out)

if __name__ == '__main__':
    pv = sys.argv[sys.argv.index('--preview') + 1] if '--preview' in sys.argv else None
    dst = os.path.join(ROOT, 'godot', 'art', 'rig')
    A, O = run(os.path.join(ROOT, 'godot', 'art', 'rig', 'kagura_atlas.png'), os.path.join(dst, 'kagura_atlas.png') if '--write' in sys.argv else '/tmp/kagura_depth_modern.png')
    if pv: preview(A, O, pv)
