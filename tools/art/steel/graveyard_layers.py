# Stage 4 backdrop, v2 (Dec 2, Pat): the graveyard heart in six layers, with Pat's own wreck art (Gemini, in
# gy_debris/) sunk deep into the heart walls, flesh and gooey tendrils lapping over the hulls as if the heart is
# pulling them in. Each layer scrolls at its own speed (see drawHeartBg in src/game/16b-deep-bg.js):
#   gy_back   0.05  the deep chamber: dark muscle fibre (opaque)
#   gy_far    0.11  small far wrecks half sunk in mounds of flesh, hazed red
#   gy_mid    0.17  the outer walls with mid-sized wrecks swallowed into them
#   gy_near   0.26  the near walls with the big wrecks, flesh tongues and tendrils over them, goo dripping
#   gy_glow         the near wrecks' last lamps, flared on each heartbeat
#   gy_fg     0.42  dark tendrils right at the screen edges, sliding past in front of everything
#   python3 tools/art/steel/graveyard_layers.py
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(__file__))
from graveyard import pnoise, fbm, PAL, BAY, poster, AMB, OUT, W, H

SRC = os.path.join(os.path.dirname(__file__), 'gy_debris')
HAZE = np.array((46, 8, 14), float)

def piece(nm, scale, ang, flip=False):
    """one of Pat's wrecks, turned and brought down to game scale; returns rgb (0..255), body mask, lamp mask"""
    im = Image.open(os.path.join(SRC, nm + '.png')).convert('RGBA')
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    im = im.rotate(ang, resample=Image.BICUBIC, expand=True)
    a = np.asarray(im).astype(np.float32) / 255
    w, h = max(2, int(im.width * scale)), max(2, int(im.height * scale))
    ch = [a[..., k] * a[..., 3] for k in range(3)] + [a[..., 3]]
    ch = [np.asarray(Image.fromarray(c, 'F').resize((w, h), Image.BOX)) for c in ch]
    A = ch[3]; Ad = np.maximum(A, 1e-3)
    rgb = np.dstack([ch[k] / Ad for k in range(3)])
    body = A > 0.55
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    lamp = body & (r > 0.78) & (g > 0.3) & (g < r * 0.72) & (b < 0.4)
    return rgb * 255, body, lamp

def grade(rgb, dim, haze):
    """push a wreck back into the heart: darker, a red cast, and the heart's haze over it"""
    out = rgb * dim
    out[..., 0] *= 1.1; out[..., 2] *= 0.9
    return out * (1 - haze) + HAZE * haze

class Layer:
    def __init__(s):
        s.rgb = np.zeros((H, W, 3)); s.a = np.zeros((H, W), bool); s.lamp = np.zeros((H, W), bool); s.wreck = np.zeros((H, W), bool)
    def stamp(s, rgb, body, lamp, x, y):
        h, w = body.shape; ys = (np.arange(h) + int(y) - h // 2) % H; x0 = int(x) - w // 2
        i0, i1 = max(0, -x0), min(w, W - x0)
        if i1 <= i0: return
        for j in range(h):
            m = body[j, i0:i1]; row = s.rgb[ys[j], x0 + i0:x0 + i1]; row[m] = rgb[j, i0:i1][m]
            s.a[ys[j], x0 + i0:x0 + i1] |= m; s.wreck[ys[j], x0 + i0:x0 + i1] |= m
            lr = s.lamp[ys[j], x0 + i0:x0 + i1]; lr[m] = lamp[j, i0:i1][m]

def wrapd(y, c):
    d = (y - c) % H; return np.minimum(d, H - d)

def walls(seed, base, amp, bumps):
    """how deep the flesh wall reaches in from each edge, row by row and a little across: plus a bulge and a few
    narrow tongues of flesh over every wreck it is swallowing"""
    yy, xx = np.mgrid[0:H, 0:W].astype(float)
    wl = fbm(W, H, 8, 14, seed, 4)
    depth = base + amp * wl
    side = np.where(xx < W / 2, -1, 1)
    for (s, wy, span, bulge, tongues, sd) in bumps:
        r = np.random.default_rng(sd)
        on = side == s
        depth = depth + on * bulge * np.exp(-(wrapd(yy, wy) / (span * 0.55)) ** 2)
        for t in range(tongues):
            ty = wy + (r.random() - 0.5) * span * 1.0; tl = bulge * (0.5 + 0.7 * r.random()); tw = 5 + 5 * r.random()
            wob = 3 * np.sin(xx / 7 + t * 2.1)
            depth = depth + on * tl * np.exp(-((wrapd(yy + wob, ty)) / tw) ** 2)
    edge = np.minimum(xx, W - 1 - xx)
    return depth, edge, wl

def flesh(depth, edge, wl, lift=0.0):
    lift = lift
    wv = 0.14 + lift + 0.3 * np.clip(edge / depth, 0, 1) ** 2 + 0.16 * wl
    return poster(np.clip(wv, 0, 1))

def tendril(dr, pts, w0, w1, cols, wrap=True):
    """a fleshy tendril along a smooth path: dark outline, flesh body, a wet highlight; drawn into a 360x640 tile
    that wraps top to bottom"""
    P = np.array(pts, float); n = len(P)
    # Catmull-Rom through the points
    path = []
    for i in range(n - 1):
        p0, p1, p2, p3 = P[max(0, i - 1)], P[i], P[i + 1], P[min(n - 1, i + 2)]
        for u in np.linspace(0, 1, 18, endpoint=False):
            u2, u3 = u * u, u * u * u
            path.append(0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3))
    path.append(P[-1]); path = np.array(path)
    seg = np.hypot(*np.diff(path, axis=0).T); L = np.concatenate([[0], np.cumsum(seg)]); tot = L[-1] or 1
    dense = [np.interp(np.arange(0, tot, 0.6), L, path[:, k]) for k in range(2)]
    Ls = np.arange(0, tot, 0.6)
    outl, body, hi = cols
    for pas in range(3):
        for x, y, l in zip(dense[0], dense[1], Ls):
            r = w0 + (w1 - w0) * (l / tot)
            r = r * (1 + 0.18 * math.sin(l * 0.45))   # a little lumpy, like a vessel
            for oy in ((0, -H, H) if wrap else (0,)):
                if pas == 0: dr.ellipse((x - r - 1, y + oy - r - 1, x + r + 1, y + oy + r + 1), fill=outl)
                elif pas == 1: dr.ellipse((x - r, y + oy - r, x + r, y + oy + r), fill=body)
                elif r > 1.2: q = r * 0.35; dr.ellipse((x - r * 0.45 - q, y + oy - r * 0.45 - q, x - r * 0.45 + q, y + oy - r * 0.45 + q), fill=hi)
    return dense

def drip(dr, x, y, ln, cols, wrap=True):
    outl, body, hi = cols
    for oy in ((0, -H, H) if wrap else (0,)):
        dr.line((x, y + oy, x, y + oy + ln), fill=body, width=1)
        dr.ellipse((x - 1.4, y + oy + ln - 1, x + 1.4, y + oy + ln + 1.8), fill=body)
        dr.point((x - 0.5, y + oy + ln), fill=hi)

def col(i, a=255): c = PAL[i]; return (int(c[0]), int(c[1]), int(c[2]), a)

def wreck_layer(items, wall, dim, haze, tend_cols, tw0, seed, tendrils_per=3, drips=True, lift=0.0, lipk=1.0, creepk=26):
    """wrecks sunk into a pair of flesh walls, the walls bulging and reaching tongues over them, tendrils across
    the hulls and goo dripping off them. Returns rgba (0..255) and the lamps still showing"""
    Ly = Layer(); bumps = []
    for k, (nm, x, y, sc, ang, flip, s, bulge, tongues) in enumerate(items):
        rgb, body, lamp = piece(nm, sc, ang, flip)
        Ly.stamp(grade(rgb, dim, haze), body, lamp, x, y)
        bumps.append((s, y, body.shape[0], bulge, tongues, seed + 31 * k))
    depth, edge, wl = walls(seed, *wall, bumps)
    fl = flesh(depth, edge, wl, lift)
    inwall = edge < depth
    # contact shadow: hull just outside the flesh is dark, as if it goes down into it
    near_wall = (edge >= depth) & (edge < depth + 7) & Ly.wreck
    k = np.clip((edge - depth) / 7, 0, 1)[near_wall]
    Ly.rgb[near_wall] = Ly.rgb[near_wall] * (0.35 + 0.65 * k[:, None])
    rgb = Ly.rgb.copy(); a = Ly.a.copy()
    rgb[inwall] = fl[inwall]; a |= inwall
    # the creep: flesh spilling out of the wall over the metal in wet, fingered blotches, as if it is pulling the
    # hull in; only over the hull, never out into the open
    cn = fbm(W, H, 40, 72, seed + 3, 3)
    reach = (edge - depth)
    creep = Ly.wreck & ~inwall & (reach < creepk * (cn - 0.28) * 2.2)
    cv = poster(np.clip(0.22 + 0.32 * cn + 0.1 * np.clip(1 - reach / 20, 0, 1), 0, 1))
    rgb[creep] = cv[creep]
    cedge = creep & ~(np.roll(creep, 1, 0) & np.roll(creep, -1, 0) & np.roll(creep, 1, 1) & np.roll(creep, -1, 1))
    rgb[cedge] = PAL[2]
    wet = creep & np.roll(cedge, 1, 0) & ~cedge
    rgb[wet] = PAL[8]
    inwall = inwall | creep
    lip = inwall & ~(np.roll(inwall, 2, 1) & np.roll(inwall, -2, 1))
    if lipk > 0: rgb[lip] = PAL[7] * lipk
    over = Image.new('RGBA', (W, H), (0, 0, 0, 0)); dr = ImageDraw.Draw(over)
    r = np.random.default_rng(seed + 7)
    for k, (nm, x, y, sc, ang, flip, s, bulge, tongues) in enumerate(items):
        # tendrils from the wall out over this hull, ending somewhere on it
        ys, xs = np.nonzero(Ly.wreck & (np.abs(((np.arange(H)[:, None] - y + H / 2) % H) - H / 2) < 60) & ~inwall & ((np.arange(W)[None] < W / 2) == (s < 0)))
        if len(ys) < 20: continue
        for t in range(tendrils_per):
            i = r.integers(len(ys)); ex, ey = xs[i], ys[i]
            sy = ey + (r.random() - 0.5) * 90; sx = (4 + r.random() * 10) if s < 0 else W - 5 - r.random() * 10
            mx = (sx + ex) / 2 + (r.random() - 0.5) * 24; my = (sy + ey) / 2 + (r.random() - 0.5) * 50
            pts = [(sx, sy), (mx, my), (ex, ey)]
            dense = tendril(dr, pts, tw0 * (0.6 + 0.7 * r.random()), 0.5, tend_cols)
            if drips and r.random() < 0.8:
                j = int(len(dense[0]) * (0.45 + 0.4 * r.random()))
                drip(dr, dense[0][j], dense[1][j] + 1, 3 + r.integers(7), tend_cols)
    ov = np.asarray(over).astype(float); om = ov[..., 3] > 0
    rgb[om] = ov[om, :3]; a |= om
    lamps = Ly.lamp & ~inwall & ~om
    return np.dstack([rgb, a * 255.0]), lamps

def build():
    yy, xx = np.mgrid[0:H, 0:W].astype(float)
    # 1. the deep chamber: muscle fibre running on a slant, very dark
    warp = fbm(W, H, 3, 6, 43, 3) * 26
    fib = np.sin(xx * 0.32 + yy * 0.12 + warp) * 0.5 + 0.5
    back = poster(np.clip(0.05 + 0.11 * fbm(W, H, 5, 9, 41, 4) + 0.05 * fib, 0, 1))
    # 2. far wrecks, small and hazed, half sunk in mounds of flesh
    far = Layer()
    #        piece      x    y   scale  ang  flip
    FAR = [('plates',  120,  60, 0.13,  15, False), ('frigate', 250, 150, 0.12, -30, True), ('ring', 165, 245, 0.14, 10, False),
           ('cannon',  95,  330, 0.14, -55, False), ('engine', 265, 395, 0.13, 40, True), ('fighter', 180, 480, 0.13, 160, False),
           ('heavy',   110, 575, 0.11,  80, False), ('gunship', 260, 610, 0.12, -15, False)]
    over = Image.new('RGBA', (W, H), (0, 0, 0, 0)); dr = ImageDraw.Draw(over)
    for nm, x, y, sc, ang, flip in FAR:
        rgb, body, lamp = piece(nm, sc, ang, flip)
        far.stamp(grade(rgb, 0.55, 0.5), body, lamp & False, x, y)
    # mounds of flesh swallowing the lower part of each far wreck: noisy-edged, shaded from the top
    mn = fbm(W, H, 18, 32, 81, 3); mound = np.zeros((H, W)); 
    for nm, x, y, sc, ang, flip in FAR:
        dy = ((yy - y - 6 + H / 2) % H) - H / 2; dx = xx - x
        mound = np.maximum(mound, 1 - (dx / 34) ** 2 - (dy / 13) ** 2 + (mn - 0.5) * 0.9)
    mm = mound > 0
    mv = poster(np.clip(0.12 + 0.18 * np.clip(mound, 0, 1) + 0.08 * mn, 0, 1))
    far_rgb = far.rgb.copy(); far_a = far.a.copy(); far_rgb[mm] = mv[mm]; far_a |= mm
    far_im = np.dstack([far_rgb, far_a * 255.0])
    # 3. mid walls, wider than the near ones so they show beyond them, with mid wrecks swallowed in
    #        piece      x    y   scale ang  flip  side bulge tongues
    MID = [('ring',     58,  40, 0.15, 20, False, -1, 10, 2), ('cannon', 300, 120, 0.17, 35, True, 1, 12, 2),
           ('frigate',  70, 215, 0.13, -28, True, -1, 14, 3), ('engine', 296, 300, 0.15, -120, False, 1, 12, 2),
           ('heavy',    66, 400, 0.12, 75, False, -1, 12, 3), ('fighter', 292, 490, 0.15, 20, False, 1, 12, 2),
           ('plates',   64, 590, 0.15, -20, False, -1, 10, 2)]
    mid_im, _ = wreck_layer(MID, (38, 24), 0.62, 0.32, (col(0), col(3), col(5)), 1.6, 61, tendrils_per=2, lift=-0.06, lipk=0.35, creepk=16)
    # 4. near walls, the big wrecks
    NEAR = [('gunship',  58,  95, 0.30, -22, True, -1, 14, 3), ('frigate', 304, 215, 0.29, 24, False, 1, 14, 3),
            ('engine',   48, 330, 0.32, 55, False, -1, 12, 2), ('heavy', 312, 430, 0.27, -72, False, 1, 14, 3),
            ('fighter',  60, 525, 0.31, -12, True, -1, 12, 3), ('plates', 316, 605, 0.29, 15, False, 1, 12, 2)]
    near_im, lamps = wreck_layer(NEAR, (20, 18), 0.95, 0.06, (col(0), col(5), col(8)), 2.3, 51, tendrils_per=3, creepk=30)
    glow = np.zeros((H, W, 4)); glow[lamps, :3] = AMB[2]; glow[lamps, 3] = 255
    halo = np.asarray(Image.fromarray(lamps.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.2))).astype(float) / 255
    hm = (halo > 0.05) & ~lamps & (near_im[..., 3] > 0)
    glow[hm, :3] = AMB[1]; glow[hm, 3] = np.clip(halo[hm] * 400, 0, 160)
    # 6. the foreground: dark tendrils right at the edges, some hanging long strands of goo
    fg = Image.new('RGBA', (W, H), (0, 0, 0, 0)); dr = ImageDraw.Draw(fg); r = np.random.default_rng(77)
    dark = ((14, 2, 5, 255), (40, 8, 14, 255), (120, 40, 50, 255))
    for k in range(9):
        s = -1 if k % 2 == 0 else 1; y0 = k * H / 9 + r.random() * 30
        ex = (8 + r.random() * 22) if s < 0 else W - 8 - r.random() * 22
        sx = -6 if s < 0 else W + 6
        pts = [(sx, y0), ((sx + ex) / 2, y0 + 18 + r.random() * 20), (ex, y0 + 40 + r.random() * 30), (ex + s * -4, y0 + 70 + r.random() * 20)]
        dense = tendril(dr, pts, 5 + r.random() * 3, 1.0, dark)
        if r.random() < 0.6: j = int(len(dense[0]) * 0.7); drip(dr, dense[0][j], dense[1][j] + 2, 8 + r.integers(10), dark)
    fg_im = np.asarray(fg).astype(float)

    def save(a, nm):
        im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA' if a.shape[2] == 4 else 'RGB').convert('RGBA')
        im.resize((W * 2, H * 2), Image.NEAREST).save(os.path.join(OUT, nm + '.png'), optimize=True)
    save(back, 'gy_back'); save(far_im, 'gy_far'); save(mid_im, 'gy_mid'); save(near_im, 'gy_near'); save(glow, 'gy_glow'); save(fg_im, 'gy_fg')
    mp = os.path.join(OUT, 'manifest.json'); man = json.load(open(mp))
    for k in ('gy_back', 'gy_far', 'gy_mid', 'gy_near', 'gy_glow', 'gy_fg'): man[k] = {'w': W, 'h': H}
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
    print('graveyard layers written')

if __name__ == '__main__': build()
