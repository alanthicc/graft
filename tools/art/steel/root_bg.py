# Stage 5 (the Root) background mockups: three ideas, each a 6 second loop with layers scrolling at their own speeds.
# Everything is drawn as palette indexes (0 = clear), so layers stack and glows just raise the index.
import numpy as np, math, sys
from PIL import Image, ImageDraw
W, H = 360, 640
NF = 72; FPS = 12; LOOP = NF / FPS
PAL = np.array([(5, 3, 12), (10, 6, 22), (17, 10, 36), (26, 15, 52), (38, 22, 74), (54, 32, 100), (74, 46, 130),
                (100, 66, 164), (132, 96, 196), (172, 140, 226), (214, 196, 246), (240, 232, 255)], float)
NP = len(PAL) - 1
BAY = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + 0.5) / 16

def pnoise(w, h, cw, ch, seed):
    r = np.random.default_rng(seed).random((ch, cw))
    ys = np.arange(h) * ch / h; xs = np.arange(w) * cw / w
    y0 = np.floor(ys).astype(int); x0 = np.floor(xs).astype(int); fy = ys - y0; fx = xs - x0
    fy = fy * fy * (3 - 2 * fy); fx = fx * fx * (3 - 2 * fx)
    a = r[y0 % ch][:, x0 % cw]; b = r[y0 % ch][:, (x0 + 1) % cw]; c = r[(y0 + 1) % ch][:, x0 % cw]; d = r[(y0 + 1) % ch][:, (x0 + 1) % cw]
    top = a + (b - a) * fx[None]; bot = c + (d - c) * fx[None]
    return top + (bot - top) * fy[:, None]
def fbm(w, h, cw, ch, seed, oct=4):
    s = 0; amp = 1; tot = 0
    for o in range(oct):
        s = s + amp * pnoise(w, h, cw << o, ch << o, seed + o); tot += amp; amp *= 0.5
    return s / tot
def to_rgb(idx):
    return PAL[np.clip(idx, 0, NP).astype(int)]
def dith(v, lo, hi):
    """a 0..1 field to palette indexes lo..hi with an ordered dither"""
    h, w = v.shape; b = np.tile(BAY, (h // 4 + 1, w // 4 + 1))[:h, :w]
    return np.clip(np.floor(lo + v * (hi - lo) + b * 0.9), lo, hi).astype(np.int16)
def roll(tex, off):
    th = tex.shape[0]; return tex[(np.arange(H) - int(round(off))) % th]
def over(base, top):
    return np.where(top > 0, top, base)

# ---- crystals: a hexagonal prism seen side on, two lit faces and a dark one, pointed at the tip
def crystal(dr, x0, y0, ang, L, w, tone, light=(-0.6, -0.8), rim=2, core=0):
    dx, dy = math.cos(ang), math.sin(ang); nx, ny = -dy, dx
    sh = 0.74
    bl = (x0 + nx * w / 2, y0 + ny * w / 2); br = (x0 - nx * w / 2, y0 - ny * w / 2)
    sl = (bl[0] + dx * L * sh, bl[1] + dy * L * sh); sr = (br[0] + dx * L * sh, br[1] + dy * L * sh)
    tip = (x0 + dx * L, y0 + dy * L)
    ml = (x0 + nx * w * 0.12, y0 + ny * w * 0.12); mr = (x0 - nx * w * 0.12, y0 - ny * w * 0.12)
    mtl = (ml[0] + dx * L * sh, ml[1] + dy * L * sh); mtr = (mr[0] + dx * L * sh, mr[1] + dy * L * sh)
    lit = nx * light[0] + ny * light[1]     # > 0: the left face (bl side) faces the light
    a, b = (tone + 2, tone - 1) if lit > 0 else (tone - 1, tone + 2)
    dr.polygon([bl, sl, mtl, ml], fill=int(max(1, a)))
    dr.polygon([ml, mtl, mtr, mr], fill=int(max(1, tone)))
    dr.polygon([mr, mtr, sr, br], fill=int(max(1, b)))
    dr.polygon([sl, tip, mtl], fill=int(min(NP, max(a, b) + 1)))
    dr.polygon([mtl, tip, mtr], fill=int(min(NP, tone + 1)))
    dr.polygon([mtr, tip, sr], fill=int(max(1, min(a, b))))
    edge = (bl, sl, tip) if lit > 0 else (br, sr, tip)
    dr.line(edge, fill=int(min(NP, max(a, b) + rim)), width=1)
    if core: dr.line([((ml[0] + mr[0]) / 2, (ml[1] + mr[1]) / 2), ((mtl[0] + mtr[0]) / 2, (mtl[1] + mtr[1]) / 2)], fill=int(min(NP, tone + core)), width=1)

def cluster(dr, x, y, ang, size, tone, rng, n=None, rim=2, core=0):
    n = n or rng.integers(3, 7)
    for k in range(n):
        a = ang + rng.normal(0, 0.45); L = size * rng.uniform(0.45, 1.0); w = L * rng.uniform(0.2, 0.32)
        crystal(dr, x + rng.normal(0, size * 0.08), y + rng.normal(0, size * 0.08), a, L, w, tone + int(rng.integers(-1, 2)), rim=rim, core=core)

def wall_layer(P, seed, depth, edge, tone, size, count, inward=0.95, rim=2, core=0, roots=0):
    """a vertically tiling layer of crystal clusters growing in from both edges"""
    rng = np.random.default_rng(seed)
    im = Image.new('L', (W, P * 3), 0); dr = ImageDraw.Draw(im)
    for side in (-1, 1):
        for k in range(count):
            y = P + (k + rng.random() * 0.8) * P / count
            x = (0 if side < 0 else W) + side * -rng.uniform(-6, edge)
            ang = (0 if side < 0 else math.pi) + side * -rng.normal(0.2, 0.35) * 0 + rng.normal(0, 0.35) + (0.25 if side < 0 else -0.25)
            cluster(dr, x, y, ang, size * rng.uniform(0.7, 1.25), tone, rng, rim=rim, core=core)
    # roots: dark cords that wind down the wall through the crystals, lit along one side
    for side in (-1, 1):
        for k in range(roots):
            x0 = (24 + 30 * k) if side < 0 else W - (24 + 30 * k); ph = rng.random() * 6.28
            pts = [(x0 + side * -0 + 14 * math.sin(y / P * 6.283 * (2 + k) + ph), y) for y in range(0, P * 3 + 1, 6)]
            dr.line(pts, fill=1, width=6 - k); dr.line([(x - side * 1.5, y) for x, y in pts], fill=4, width=1)
    a = np.array(im).astype(np.int16)
    t = a[P:2 * P].copy(); top = a[:P]; bot = a[2 * P:]
    t = np.where(t > 0, t, bot); t = np.where(t > 0, t, top)     # fold the overhang back in so it tiles
    return t

def lattice(P, step, tone):
    a = np.zeros((P, W), np.int16); tn = math.tan(math.pi / 3); dx = 2 * step / tn
    im = Image.new('L', (W, P), 0); dr = ImageDraw.Draw(im)
    for y in range(0, P, step): dr.line([(0, y), (W, y)], fill=tone)
    for k in range(-20, 20):
        x0 = k * dx; dr.line([(x0, 0), (x0 + P / tn, P)], fill=tone); dr.line([(x0 + P / tn, 0), (x0, P)], fill=tone)
    return np.array(im).astype(np.int16)

def save(nm, frames, out):
    ims = [Image.fromarray(np.clip(to_rgb(f), 0, 255).astype(np.uint8)) for f in frames]
    ims[NF // 3].resize((W * 2, H * 2), Image.NEAREST).save(f'{out}/{nm}.png')
    ims[0].save(f'{out}/{nm}.webp', save_all=True, append_images=ims[1:], duration=int(1000 / FPS), loop=0, quality=78, method=4)
    print(nm, len(ims))

# ---------- 1. the geode: a crystal throat you fall down ----------
def geode():
    fog = fbm(W, H, 3, 6, 11, 4)
    lat = lattice(640, 26, 3)
    far = wall_layer(640, 21, 0, 95, 2, 40, 22, rim=1)
    mid = wall_layer(320, 22, 1, 40, 5, 70, 5, core=4, roots=2)
    near = wall_layer(640, 23, 2, 14, 2, 120, 5, rim=5)
    yy, xx = np.mgrid[0:H, 0:W]
    frames = []
    for f in range(NF):
        tt = f / FPS; u = f / NF
        deep = np.exp(-(((xx - W / 2) / 120.0) ** 2 + ((yy - 300) / 260.0) ** 2))
        base = dith(np.clip(0.1 + 0.35 * fog * np.clip(1 - np.abs(xx - W / 2) / 260, 0, 1) + 0.45 * deep * (0.85 + 0.15 * math.sin(tt * 2 * math.pi / LOOP * 2)), 0, 1), 1, 4)
        lt = roll(lat, u * 640 * 0.5 * 2 % 640)
        base = np.where((lt > 0) & (np.abs(xx - W / 2) < 150), np.maximum(base, 2 + (np.abs(xx - W / 2) < 90)), base)
        img = base
        fl = far.copy(); img = over(img, roll(fl, 0) * (fl > 0) + 0)
        # a wave of thought runs up through the crystals: a soft band of light that lifts their tones
        band = np.exp(-((((yy + u * H * 2) % (H * 1.0)) - H * 0.5) / 60.0) ** 2)
        m = roll(mid, u * 320)
        m = np.where(m > 0, np.clip(m + np.round(band * 2), 1, NP), 0)
        img = over(img, m)
        n = roll(near, u * 640)
        n = np.where(n > 0, np.clip(n + np.round(band * 1.0), 1, NP), 0)
        img = over(img, n)
        frames.append(img)
    return frames

# ---------- 2. the neural forest: roots that are nerves, lit by passing thoughts ----------
def branch(segs, x, y, ang, L, w, depth, rng, path, spread=0.55):
    x2 = x + math.cos(ang) * L; y2 = y + math.sin(ang) * L
    pts = [(x, y)]
    for k in range(1, 7):
        s = k / 6; wob = math.sin(s * math.pi) * L * 0.08 * rng.normal()
        pts.append((x + (x2 - x) * s - math.sin(ang) * wob, y + (y2 - y) * s + math.cos(ang) * wob))
    segs.append((pts, w, depth)); path = path + pts[1:]
    if depth <= 0 or w < 1:
        return [path]
    out = []
    for k in range(int(rng.integers(2, 4))):
        out += branch(segs, x2, y2, ang + rng.normal(0, spread), L * rng.uniform(0.6, 0.8), w * 0.68, depth - 1, rng, path, spread)
    return out

def forest_layer(P, seed, count, size, w0, depth, tone, from_top=False, ws=1.0, edge=2, node=1.5):
    # ws scales only the drawn width (the branching, and so the spark paths, stay the same); edge is the dark outline
    rng = np.random.default_rng(seed)
    im = Image.new('L', (W, P * 3), 0); dr = ImageDraw.Draw(im); paths = []; nodes = []
    for side in (-1, 1):
        for k in range(count):
            y = P + (k + rng.random()) * P / count; x = -8 if side < 0 else W + 8
            ang = (0 if side < 0 else math.pi) + rng.normal(0, 0.4) - side * 0.2
            segs = []; ps = branch(segs, x, y, ang, size * rng.uniform(0.7, 1.2), w0, depth, rng, [(x, y)])
            for pts, w, d in segs:
                dr.line(pts, fill=tone, width=max(1, int(round(w * ws)) + edge))
            for pts, w, d in segs:
                dr.line(pts, fill=tone + 2, width=max(1, int(round(w * ws * 0.45))))
                if d <= 1: nodes.append(pts[-1])
            paths += ps
    if node > 0:
        for (x, y) in nodes: dr.ellipse([x - node, y - node, x + node, y + node], fill=min(NP, tone + 4))
    a = np.array(im).astype(np.int16)
    t = a[P:2 * P].copy(); t = np.where(t > 0, t, a[2 * P:]); t = np.where(t > 0, t, a[:P])
    paths = [[(x, y - P) for (x, y) in p] for p in paths]
    return t, paths

def forest():
    fog = fbm(W, H, 3, 6, 41, 4)
    far, _ = forest_layer(640, 51, 7, 40, 3, 3, 2)
    mid, pm = forest_layer(320, 52, 3, 48, 5, 3, 4)
    near, pn = forest_layer(640, 53, 3, 62, 9, 3, 2)
    rng = np.random.default_rng(5)
    pulses = [(pm[i], rng.random(), 320, 'mid') for i in rng.choice(len(pm), 14, replace=False)] + [(pn[i], rng.random(), 640, 'near') for i in rng.choice(len(pn), 10, replace=False)]
    yy, xx = np.mgrid[0:H, 0:W]
    frames = []
    for f in range(NF):
        u = f / NF
        img = dith(0.1 + 0.55 * fog * np.clip(1 - np.abs(xx - W / 2) / 240, 0, 1), 1, 3)
        # far: a dim canopy of nerves that barely moves
        img = over(img, roll(far, u * 640 * 0))
        img = over(img, roll(mid, u * 320))
        im2 = Image.fromarray(img.astype(np.uint8)); dr = ImageDraw.Draw(im2)
        # thoughts: sparks running out along the nerves from the wall to the tips, with a short tail
        for path, ph, P, lay in pulses:
            if lay != 'mid': continue
            s = ((u * 2 + ph) % 1.0)
            for tail in range(4):
                q = s - tail * 0.025
                if q < 0: continue
                k = q * (len(path) - 1); i = int(k); fr = k - i
                if i + 1 >= len(path): continue
                x = path[i][0] + (path[i + 1][0] - path[i][0]) * fr; y = path[i][1] + (path[i + 1][1] - path[i][1]) * fr + u * P
                for yo in (-P, 0, P):
                    if 0 <= y + yo < H: dr.ellipse([x - 2 + tail * 0.4, y + yo - 2 + tail * 0.4, x + 2 - tail * 0.4, y + yo + 2 - tail * 0.4], fill=NP - tail * 2)
        img = np.array(im2).astype(np.int16)
        n = roll(near, u * 640)
        img = over(img, n)
        im3 = Image.fromarray(img.astype(np.uint8)); dr = ImageDraw.Draw(im3)
        for path, ph, P, lay in pulses:
            if lay != 'near': continue
            s = ((u + ph) % 1.0); k = s * (len(path) - 1); i = int(k); fr = k - i
            if i + 1 >= len(path): continue
            x = path[i][0] + (path[i + 1][0] - path[i][0]) * fr; y = path[i][1] + (path[i + 1][1] - path[i][1]) * fr + u * P
            for yo in (-P, 0, P):
                if 0 <= y + yo < H: dr.ellipse([x - 2.5, y + yo - 2.5, x + 2.5, y + yo + 2.5], fill=NP - 1)
        frames.append(np.array(im3).astype(np.int16))
    return frames

# ---------- 3. the mind's eye: a shaft of turning figures with a great eye at the bottom of it ----------
def minds_eye():
    fog = fbm(W, H, 3, 6, 61, 4)
    near = wall_layer(640, 23, 2, 10, 2, 92, 5, rim=5)
    yy, xx = np.mgrid[0:H, 0:W]
    cx, cy = W / 2, 250
    frames = []
    for f in range(NF):
        u = f / NF; tt = f / FPS
        img = dith(0.12 + 0.45 * fog, 1, 2)
        im = Image.fromarray(img.astype(np.uint8)); dr = ImageDraw.Draw(im)
        # the shaft: hexagonal rings rushing up out of the depth toward you, each turned a little more than the last
        for k in range(12):
            z = (k + 1 - u) / 12          # 1 far .. 0 near
            r = 26 / max(0.06, z ** 1.6)
            if r > 700: continue
            rot = (k - u) * 0.18 + tt * 0.05
            tone = int(max(2, min(6, 6 - z * 4)))
            pts = [(cx + math.cos(rot + i * math.pi / 3) * r, cy + math.sin(rot + i * math.pi / 3) * r * 1.05) for i in range(7)]
            dr.line(pts, fill=tone, width=1 if z > 0.4 else 2)
            if z < 0.7:
                for i in range(6):
                    a = rot + i * math.pi / 3; dr.line([(cx + math.cos(a) * r, cy + math.sin(a) * r * 1.05), (cx + math.cos(a) * r * 1.25, cy + math.sin(a) * r * 1.31)], fill=max(2, tone - 1))
        # the far figure: two counter-turning hexagrams and nested circles round the eye, one sixth of a turn per loop
        a0 = u * math.pi / 3; a1 = -u * math.pi / 3
        for (r, a, tone) in ((118, a0, 5), (84, a1, 6)):
            for s in (0, 1):
                tri = [(cx + math.cos(a + s * math.pi / 3 + i * 2 * math.pi / 3) * r, cy + math.sin(a + s * math.pi / 3 + i * 2 * math.pi / 3) * r) for i in range(4)]
                dr.line(tri, fill=tone, width=1)
        for (r, tone) in ((124, 4), (90, 5), (60, 6)):
            dr.ellipse([cx - r, cy - r, cx + r, cy + r], outline=tone)
        # the eye: an almond of light, half open, its iris a turning ring of facets, and it blinks once a loop
        open_ = 0.55 * (1 - math.exp(-((u - 0.78) / 0.025) ** 2) * 0.95)
        ew, eh = 66, 36 * open_
        lid_t = [(cx + x, cy - eh * (1 - (x / ew) ** 2)) for x in np.linspace(-ew, ew, 30)]
        lid_b = [(cx + x, cy + eh * (1 - (x / ew) ** 2)) for x in np.linspace(ew, -ew, 30)]
        dr.polygon(lid_t + lid_b, fill=2)
        if eh > 4:
            ir = min(28, eh * 0.95 + 4)
            dr.ellipse([cx - ir, cy - ir, cx + ir, cy + ir], fill=5)
            for i in range(12):
                a = tt * 0.6 + i * math.pi / 6
                dr.line([(cx + math.cos(a) * ir * 0.45, cy + math.sin(a) * ir * 0.45), (cx + math.cos(a) * ir, cy + math.sin(a) * ir)], fill=7)
            dr.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], fill=1); dr.ellipse([cx - 2, cy - 4, cx + 1, cy - 1], fill=10)
            # trim the iris back inside the lids
            arr = np.array(im)
            inside = (np.abs(xx - cx) < ew) & (np.abs(yy - cy) <= eh * (1 - ((xx - cx) / ew) ** 2))
            ring = (np.hypot(xx - cx, yy - cy) <= ir + 1) & ~inside
            arr[ring] = np.array(Image.fromarray(img.astype(np.uint8)))[ring]
            im = Image.fromarray(arr); dr = ImageDraw.Draw(im)
        dr.line(lid_t, fill=9, width=1); dr.line(lid_b, fill=7, width=1)
        for i in range(-3, 4):
            x = cx + i * 13; y0 = cy - eh * (1 - ((i * 13) / ew) ** 2)
            dr.line([(x, y0), (x + i * 3, y0 - 9 - (3 - abs(i)) * 2)], fill=6)
        img = np.array(im).astype(np.int16)
        # near: dark crystal teeth at the edges of the shaft, rushing past
        n = roll(near, u * 640)
        img = over(img, n)
        frames.append(img)
    return frames

# ---------- 4. the blend: the nerve forest grows in from the walls and every nerve runs to the eye ----------
def nerve_eye():
    fog = fbm(W, H, 3, 6, 71, 4)
    near, pn = forest_layer(640, 73, 3, 62, 9, 3, 2)
    ffar, _ = forest_layer(640, 51, 7, 40, 3, 3, 2)
    fmid, pm = forest_layer(320, 52, 3, 48, 5, 3, 4)
    srng = np.random.default_rng(77)
    stars = [(srng.uniform(0, W), srng.uniform(0, H), int(srng.choice([3, 3, 4, 4, 5])), srng.random(), srng.random() < 0.15) for _ in range(170)]
    cx, cy = W / 2, 250
    yy, xx = np.mgrid[0:H, 0:W]
    rng = np.random.default_rng(74)
    # the retina: nerves rooted round the eye and fanning out to the walls, drawn once
    ret = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(ret); paths = []; tips = []
    segsall = []
    for i in range(16):
        a = i * math.pi * 2 / 16 + rng.normal(0, 0.08)
        x0 = cx + math.cos(a) * 132; y0 = cy + math.sin(a) * 132
        segs = []; ps = branch(segs, x0, y0, a, 108 * rng.uniform(0.85, 1.15), 4, 3, rng, [(x0, y0)], 0.32)
        segsall += segs; paths += ps
    for pts, w, d in segsall: dr.line(pts, fill=3, width=max(1, int(round(w)) + 2))
    for pts, w, d in segsall:
        dr.line(pts, fill=5, width=max(1, int(round(w * 0.45))))
        if d <= 1: tips.append(pts[-1])
    for (x, y) in tips: dr.ellipse([x - 1.5, y - 1.5, x + 1.5, y + 1.5], fill=7)
    ret = np.array(ret).astype(np.int16)
    # keep the middle quiet so bullets read: fade the retina near the eye
    d = np.hypot(xx - cx, (yy - cy) * 0.9)
    ret = np.where((ret > 0) & (d < 150), np.minimum(ret, 3), ret)
    sparks = [(paths[i][::-1], rng.random()) for i in rng.choice(len(paths), 22, replace=False)]
    frames = []
    for f in range(NF):
        u = f / NF; tt = f / FPS
        img = dith(0.04 + 0.3 * fog * np.clip(1 - d / 330, 0.25, 1), 0, 1)
        # the cosmos behind it all: faint stars, a few slowly twinkling
        for (sx, sy, st, ph, tw) in stars:
            v = st + (1 if tw and math.sin((u + ph) * 2 * math.pi) > 0.6 else 0)
            ix, iy = int(sx), int(sy); img[iy, ix] = max(img[iy, ix], v)
            if st >= 5 or (tw and v > st):
                for ox, oy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    if 0 <= ix + ox < W and 0 <= iy + oy < H: img[iy + oy, ix + ox] = max(img[iy + oy, ix + ox], 2)
        img = over(img, roll(ffar, 0))
        img = over(img, ret)
        img = over(img, roll(fmid, u * 320))
        im = Image.fromarray(img.astype(np.uint8)); dr = ImageDraw.Draw(im)
        # the forest's own sparks running out along its middle layer
        for j, path in enumerate([pm[i] for i in np.random.default_rng(5).choice(len(pm), 14, replace=False)]):
            s = (u * 2 + j * 0.173) % 1.0
            for tail in range(4):
                q = s - tail * 0.025
                if q < 0: continue
                k = q * (len(path) - 1); i = int(k); fr = k - i
                if i + 1 >= len(path): continue
                x = path[i][0] + (path[i + 1][0] - path[i][0]) * fr; y = path[i][1] + (path[i + 1][1] - path[i][1]) * fr + u * 320
                for yo in (-320, 0, 320):
                    if 0 <= y + yo < H: dr.ellipse([x - 2 + tail * 0.4, y + yo - 2 + tail * 0.4, x + 2 - tail * 0.4, y + yo + 2 - tail * 0.4], fill=NP - tail * 2)
        # thoughts run in from the walls along the nerves and land in the eye
        arrive = 0.0
        for path, ph in sparks:
            s = (u * 2 + ph) % 1.0
            if s > 0.9: arrive += (1 - (s - 0.9) / 0.1)
            for tail in range(4):
                q = s - tail * 0.03
                if q < 0: continue
                k = q * (len(path) - 1); i = int(k); fr = k - i
                if i + 1 >= len(path): continue
                x = path[i][0] + (path[i + 1][0] - path[i][0]) * fr; y = path[i][1] + (path[i + 1][1] - path[i][1]) * fr
                r = 2 - tail * 0.4; dr.ellipse([x - r, y - r, x + r, y + r], fill=NP - tail * 2)
        # the shaft: each hex ring is a nerve ring now, slightly kinked, with a synapse at every corner
        for k in range(12):
            z = (k + 1 - u) / 12
            r = 26 / max(0.06, z ** 1.6)
            if r > 700: continue
            rot = (k - u) * 0.18 + tt * 0.05
            tone = int(max(2, min(5, 5 - z * 3)))
            pts = []
            for j in range(13):
                a = rot + j * math.pi / 6; rr = r * (1 if j % 2 == 0 else 0.9 + 0.05 * math.sin(j * 1.7 + k))
                pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr * 1.05))
            dr.line(pts, fill=max(1, tone - 2), width=3 if z < 0.4 else 2)
            dr.line(pts, fill=tone, width=1)
            flash = math.exp(-((z - 0.45) / 0.06) ** 2)      # each ring fires as it passes the middle of the shaft
            for j in range(0, 12, 2):
                x, y = pts[j]; a = rot + j * math.pi / 6
                if z < 0.75:   # short dendrites off each corner
                    dr.line([(x, y), (x + math.cos(a + 0.4) * r * 0.16, y + math.sin(a + 0.4) * r * 0.17)], fill=max(2, tone - 1))
                    dr.line([(x, y), (x + math.cos(a - 0.5) * r * 0.11, y + math.sin(a - 0.5) * r * 0.12)], fill=max(2, tone - 1))
                nr = 1.5 + (1 - z) * 2.5
                dr.ellipse([x - nr, y - nr, x + nr, y + nr], fill=int(min(NP, tone + 1 + flash * 5)))
        # the hexagrams round the eye, drawn as nerve fibre with a node at every point
        a0 = u * math.pi / 3; a1 = -u * math.pi / 3
        for (r, a, tone) in ((118, a0, 4), (84, a1, 5)):
            for s in (0, 1):
                tri = [(cx + math.cos(a + s * math.pi / 3 + i * 2 * math.pi / 3) * r, cy + math.sin(a + s * math.pi / 3 + i * 2 * math.pi / 3) * r) for i in range(4)]
                dr.line(tri, fill=tone - 2, width=3); dr.line(tri, fill=tone, width=1)
                for (x, y) in tri[:3]: dr.ellipse([x - 2.5, y - 2.5, x + 2.5, y + 2.5], fill=tone + 3)
        dr.ellipse([cx - 132, cy - 132, cx + 132, cy + 132], outline=3)
        # the eye, as before, but its iris flares when thoughts land
        glow = min(1.0, arrive / 2.5)
        open_ = 0.55 * (1 - math.exp(-((u - 0.78) / 0.025) ** 2) * 0.95)
        ew, eh = 66, 36 * open_
        lid_t = [(cx + x, cy - eh * (1 - (x / ew) ** 2)) for x in np.linspace(-ew, ew, 30)]
        lid_b = [(cx + x, cy + eh * (1 - (x / ew) ** 2)) for x in np.linspace(ew, -ew, 30)]
        dr.polygon(lid_t + lid_b, fill=2)
        if eh > 4:
            ir = min(28, eh * 0.95 + 4)
            dr.ellipse([cx - ir, cy - ir, cx + ir, cy + ir], fill=int(5 + glow * 2))
            for i in range(12):
                a = tt * 0.6 + i * math.pi / 6
                dr.line([(cx + math.cos(a) * ir * 0.45, cy + math.sin(a) * ir * 0.45), (cx + math.cos(a) * ir, cy + math.sin(a) * ir)], fill=int(7 + glow * 3))
            dr.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], fill=1); dr.ellipse([cx - 2, cy - 4, cx + 1, cy - 1], fill=10)
            arr = np.array(im)
            inside = (np.abs(xx - cx) < ew) & (np.abs(yy - cy) <= eh * (1 - ((xx - cx) / ew) ** 2))
            ring = (np.hypot(xx - cx, yy - cy) <= ir + 1) & ~inside
            arr[ring] = np.array(Image.fromarray(over(img, ret).astype(np.uint8)))[ring]
            im = Image.fromarray(arr); dr = ImageDraw.Draw(im)
        dr.line(lid_t, fill=9, width=1); dr.line(lid_b, fill=7, width=1)
        # the lashes are nerve roots now: they curl out and join the retina
        for i in range(-3, 4):
            x = cx + i * 13; y0 = cy - eh * (1 - ((i * 13) / ew) ** 2); y1 = cy + eh * (1 - ((i * 13) / ew) ** 2)
            dr.line([(x, y0), (x + i * 3, y0 - 9 - (3 - abs(i)) * 2), (x + i * 7, y0 - 16 - (3 - abs(i)) * 3)], fill=6)
            dr.line([(x, y1), (x + i * 2, y1 + 7 + (3 - abs(i)))], fill=5)
        img = np.array(im).astype(np.int16)
        # near: the forest's own nerves rushing past at the edges, sparks running out along them
        img = over(img, roll(near, u * 640))
        im3 = Image.fromarray(img.astype(np.uint8)); dr = ImageDraw.Draw(im3)
        for j, path in enumerate(pn[::3]):
            s = (u + j * 0.137) % 1.0; k = s * (len(path) - 1); i = int(k); fr = k - i
            if i + 1 >= len(path): continue
            x = path[i][0] + (path[i + 1][0] - path[i][0]) * fr; y = path[i][1] + (path[i + 1][1] - path[i][1]) * fr + u * 640
            for yo in (-640, 0, 640):
                if 0 <= y + yo < H: dr.ellipse([x - 2.5, y + yo - 2.5, x + 2.5, y + yo + 2.5], fill=NP - 1)
        frames.append(np.array(im3).astype(np.int16))
    return frames

if __name__ == '__main__':
    out = sys.argv[1]; which = sys.argv[2:] or ['geode', 'forest', 'minds_eye']
    for nm in which: save(nm, globals()[nm](), out)
