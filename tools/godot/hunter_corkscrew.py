#!/usr/bin/env python3
"""The victory corkscrew as one smooth turn (Pat's flight note, Dec 26: "many more frames ... smooth and graceful").

The Hunter's three painted views (front hb0_p0, side hr_p90, underside hr_p180) are laid on one simple solid: a rounded
body and two engine pods, and two thin wings that sweep back. That solid is turned about the ship's long axis and drawn
every 3 degrees, so the shape between the paintings is the ship's own, not a front picture squeezed flat.
Writes godot/art/hunter_cork.png: 120 cells of 119 x 170, 15 to a row, cell k = k * 3 degrees.
"""
import os
import sys
import numpy as np
from PIL import Image, ImageFilter

ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'godot', 'art')
W, H, N, COLS, S = 119, 170, 120, 15, 4
CX = 59.5


def load(name):
    a = np.asarray(Image.open(os.path.join(ART, name + '.png')).convert('RGBA')).astype(np.float32) / 255.0
    a = a.copy()
    a[..., :3] *= a[..., 3:]
    return a


def up(a):
    """S times larger, smooth, premultiplied"""
    ch = [np.asarray(Image.fromarray(a[..., i]).resize((W * S, H * S), Image.BICUBIC)) for i in range(4)]
    return np.clip(np.stack(ch, -1), 0.0, 1.0)


front, side, back = load('hb0_p0'), load('hr_p90'), load('hr_p180')
F, D, B = up(front), up(side), up(back)


def tex(t, x, y):
    ix = np.clip((x * S).astype(int), 0, W * S - 1)
    iy = np.clip((y * S).astype(int), 0, H * S - 1)
    return t[iy, ix]


def extents(a, y):
    xs = np.nonzero(a[y, :, 3] > 0.5)[0]
    return (xs[0] - CX, xs[-1] + 1 - CX) if len(xs) else None


def run_from(a, y, x0):
    """the solid run of pixels round column x0"""
    r = a[y, :, 3] > 0.5
    if not r[x0]: return None
    l = x0
    while l > 0 and r[l - 1]: l -= 1
    q = x0
    while q < W - 1 and r[q + 1]: q += 1
    return l - CX, q + 1 - CX


rows = [y for y in range(H) if extents(front, y)]
TOP, FOOT = rows[0], rows[-1]
SHOULDER = 16.5                       # the body's widest half width; what lies outside it is wing
POD0 = 112                            # the engine pods start here


def half_width(y):
    e = extents(front, y)
    w = min(max(-e[0], e[1]), SHOULDER)
    if y > 88:                        # under the shoulders the wings hang clear of the waist
        r = run_from(front, y, int(CX))
        w = min(w, max(-r[0], r[1], 3.0) if r else 3.0)
    return w


def smooth(v, k):
    p = np.pad(v, k, mode='edge')
    return np.convolve(p, np.ones(2 * k + 1) / (2 * k + 1), 'valid')


ys = np.arange(TOP, FOOT + 1)
HW = smooth(np.array([half_width(y) for y in ys], np.float32), 1)
SE = [extents(side, y) or (-2.0, 2.0) for y in ys]
ZF = smooth(np.array([-e[0] for e in SE], np.float32), 2)                  # toward the cockpit
ZR = smooth(np.array([max(e[1], 1.5) for e in SE], np.float32), 1)       # away from it, with the folded wing
ZB = np.minimum(ZR, 7.0)

pts = []                              # x, y, z, r, g, b, a


def tube(cx, w, zf, zb, y0, y1, pick):
    """an elliptical body: every surface point takes the painting that looks at it most squarely"""
    yy = np.arange(y0, y1, 1.0 / S)
    q = np.linspace(0.0, 1.0, 90) ** 2 * (np.pi / 4)        # closer steps where the squared-off curve runs fastest
    th = np.concatenate([k * np.pi / 2 + sd * q for k in range(4) for sd in (-1, 1)])
    Y, T = np.meshgrid(yy, th, indexing='ij')
    i = np.clip(Y - TOP, 0, len(ys) - 1)
    ww, f, b = (np.interp(i, np.arange(len(ys)), v) for v in (w, zf, zb))
    sx, cz = np.sin(T), np.cos(T)
    x = cx + ww * np.sign(sx) * np.abs(sx) ** 0.7
    z = np.where(cz > 0, f, b) * np.sign(cz) * np.abs(cz) ** 0.7
    # nearly a clean cut from one painting to the next: a wide blend of two pictures is mush
    wf, wb, ws = np.maximum(cz, 0) ** 12, np.maximum(-cz, 0) ** 12, np.abs(sx) ** 12
    inset = 0.4                       # stay off the outline's own dark, soft edge
    qx = cx + (x - cx) * (1 - inset / np.maximum(ww, 1.0))
    cf, cb = tex(F, qx + CX, Y), tex(B, CX - qx, Y)
    cs = tex(D, CX - z * 0.96, Y)
    solid = cs[..., 3:] > 0.5
    ws = np.where(solid[..., 0], ws, 0.0)
    c = cf * wf[..., None] + cb * wb[..., None] + cs * ws[..., None]
    c = c / np.maximum((wf + wb + ws)[..., None], 1e-5)
    keep = (c[..., 3] > 0.5) & pick(x, Y)
    pts.append(np.concatenate([np.stack([x, Y, z], -1), c], -1)[keep])


n = len(ys)
tube(0.0, HW, ZF, ZB, TOP, FOOT + 1, lambda x, y: np.ones_like(x, bool))
podw = np.zeros(n, np.float32)
for i, y in enumerate(ys):
    if y >= POD0:
        e = extents(front, y)
        podw[i] = max(0.0, max(-e[0], e[1]) - 9.8) if y > 124 else min(9.0, 3.0 + (y - POD0) * 0.55)
podw = smooth(podw, 1)
for sd in (-1, 1):
    tube(sd * 9.8, np.maximum(podw, 0.01), np.where(podw > 0.5, ZF, 0.01), np.where(podw > 0.5, np.minimum(ZB, 5.0), 0.01), POD0, FOOT + 1, lambda x, y: np.ones_like(x, bool))

# the wings: two thin blades, swept back from the shoulders, the lower feathers lying a little behind the upper
gy, gx = np.mgrid[0:H * S, 0:W * S].astype(np.float32)
gy = (gy + 0.5) / S
gx = (gx + 0.5) / S - CX
hwy = np.interp(gy, ys, HW)
# underneath, the same feathers in shade: the painted underside only ever had half of them
UNDER = np.array([0.70, 0.70, 0.73, 1.0], np.float32)
for c, lift in ((F, 0.8), (F * UNDER, -0.8)):
    m = (c[..., 3] > 0.5) & (np.abs(gx) > np.minimum(hwy, SHOULDER) - 1.5) & (gy > 66) & (gy < 128)
    m &= ~((np.abs(gx) < 20.0) & (gy > 113))      # that is engine
    out = np.clip((np.abs(gx) - 13.0) / 39.0, 0.0, 1.0)
    deep = np.interp(gy, ys, ZR) * (1.0 - out) ** 1.1 + 0.8      # the blades are deep at the shoulder and thin at the tips
    zt = 0.6 - 5.5 * out ** 1.3
    if lift > 0:
        pts.append(np.concatenate([np.stack([gx, gy, zt], -1), c], -1)[m])
        for k in np.linspace(0.06, 0.94, 14):        # their edges wear the side painting
            z = zt - deep * k
            e = tex(D, CX - z * 0.96, gy)
            ok = m & (e[..., 3] > 0.6)
            pts.append(np.concatenate([np.stack([gx, gy, z], -1), e], -1)[ok])
    else: pts.append(np.concatenate([np.stack([gx, gy, zt - deep], -1), c], -1)[m])
wing_from, wing_to = (sum(len(p) for p in pts[:k]) for k in (3, len(pts) - 1))
P = np.concatenate(pts)
is_wing = np.arange(len(P)) >= wing_from
is_top = is_wing & (np.arange(len(P)) < wing_to)       # the lit side and the edges, not the underside


def draw(deg):
    a = np.radians(deg)
    x = P[:, 0] * np.cos(a) - P[:, 2] * np.sin(a)
    d = P[:, 2] * np.cos(a) + P[:, 0] * np.sin(a)
    o = np.argsort(d, kind='stable')
    ix = np.clip(((x + CX) * S).astype(int), 0, W * S - 1)
    iy = np.clip((P[:, 1] * S).astype(int), 0, H * S - 1)
    # blades dim as they turn edge on and catch the light once on the way round
    lit = np.where(is_wing, 0.80 + 0.20 * abs(np.cos(a)) + 0.16 * np.exp(-((abs(np.cos(a)) - 0.72) / 0.12) ** 2) * np.sign(np.sin(2 * a)).clip(0), 1.0)
    # seen from below, what shows of the lit side is in shade too: no pale rim round the dark wing
    lit = lit * np.where(is_top, 0.66 + 0.34 * np.clip((np.cos(a) + 0.35) / 0.5, 0.0, 1.0), 1.0)
    img = np.zeros((H * S, W * S, 4), np.float32)
    col = P[:, 3:].copy()
    col[:, :3] *= lit[:, None]
    img[iy[o], ix[o]] = col[o]
    img = img.reshape(H, S, W, S, 4).mean((1, 3))
    al = img[..., 3]
    rgb = img[..., :3] / np.maximum(al, 1e-4)[..., None]
    # a touch of bite back after the shrink
    soft = np.asarray(Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))).astype(np.float32) / 255.0
    rgb = np.where((al > 0.42)[..., None], rgb + (rgb - soft) * 0.35, rgb)
    out = np.zeros((H, W, 4), np.uint8)
    out[..., :3] = (np.clip(rgb, 0, 1) * 255).round()
    out[..., 3] = np.where(al > 0.42, 255, 0)
    out[al <= 0.42] = 0
    return Image.fromarray(out)


sheet = Image.new('RGBA', (W * COLS, H * (N // COLS)))
for k in range(N):
    sheet.paste(draw(k * 360.0 / N), (W * (k % COLS), H * (k // COLS)))
sheet.save(sys.argv[1] if len(sys.argv) == 2 else os.path.join(ART, 'hunter_cork.png'))
