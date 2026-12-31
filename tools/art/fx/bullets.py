# GRAFT v35 pixel bullets: chunky hand-pixelled shots at one texel per game unit (drawn 2x2 on the 2-pixel grid).
# Every shot has a one-texel dark outline so it reads on any background, hard colour bands from a fixed palette
# (no dither, no blur), and a few shimmer frames: a glint that walks round the rim and a nucleus that turns.
#   python3 tools/art/fx/bullets.py      (writes art/pixel/pb_*.png and merges them into manifest.json)
import json, math, os
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT = os.path.join(ROOT, 'art', 'pixel')
def hx(h): return (int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16), 255)
SEED = {'ol': hx('#3a0a22'), 'dk': hx('#a8407a'), 'md': hx('#e98ab4'), 'lt': hx('#ffc6dd'), 'gl': hx('#fff0f6'), 'nu': hx('#5e1238')}
# Dec 31: a third larger and hotter in the middle, so it reads beside the pinks under Cold Worn Tape (it was 17 px, '#d4202f')
THORN = {'ol': hx('#1e0004'), 'dk': hx('#a81020'), 'md': hx('#f0283a'), 'lt': hx('#ff8a90'), 'gl': hx('#fff4f2')}
SHOT = {'ol': hx('#0e3a2c'), 'dk': hx('#2fa77c'), 'md': hx('#5affbe'), 'lt': hx('#b8ffe2'), 'gl': hx('#ffffff')}
# v35: each boss but the Warden and the Root fires its own colour of seed, so no two fights look alike.
# Same shapes and outline, only the bands change. Keys: pb_<tint>_seed_f, pb_<tint>_orb_f, pb_<tint>_rice<d>_f.
def tint(ol, dk, md, lt, gl, nu): return {'ol': hx(ol), 'dk': hx(dk), 'md': hx(md), 'lt': hx(lt), 'gl': hx(gl), 'nu': hx(nu)}
TINTS = {
    'py': tint('#3a2406', '#c07a14', '#ffc23a', '#ffe9a0', '#fffbe8', '#7a4206'),   # Pollen Gate: pollen
    'cy': tint('#06283a', '#1f8fb8', '#5fe6ff', '#c4f8ff', '#ffffff', '#0d4a66'),   # Spindle: sparks
    'ac': tint('#1a2c06', '#6a9e14', '#b6ef3a', '#e6ffa8', '#fbffe8', '#355a06'),   # Matriarch: acid
    'ic': tint('#0e1e3a', '#5f86c8', '#a9c8ff', '#e2edff', '#ffffff', '#2a4680'),   # Loom: ice threads
    'sn': tint('#3a1406', '#d0581a', '#ff9a3a', '#ffd9a0', '#fffbe8', '#7a2606'),   # Corona: solar
    'aq': tint('#06302a', '#1c9c86', '#4fe8c4', '#b8ffec', '#ffffff', '#0a5a4c'),   # Choir: seafoam
    'bn': tint('#2e1418', '#9c7c84', '#e6d6d8', '#fff6f4', '#ffffff', '#b8202e'),   # First Graft: bone
    'lv': tint('#1e0e3a', '#7656c8', '#b9a0ff', '#e6dcff', '#ffffff', '#3e2480'),   # Tesseract: lavender
    'cr': tint('#2a0410', '#a0142e', '#ff3a52', '#ffb0b8', '#fff2f2', '#5a0418'),   # v36 the Root: crimson
    'fr': tint('#2a0600', '#c4300a', '#ff6a14', '#ffc46a', '#ffffff', '#ffe84a'),   # v42 the Dreadnought: furnace
}
# v36: the new boss shot shapes, made only in the colours of the bosses that fire them (and the plain pink).
# dia: a cut diamond that points where it flies. ndl: a long needle. vine: a barbed bud. ring: a hollow halo.
NEW_SHAPES = ['', 'py', 'cy', 'sn', 'cr', 'fr']
SS = 6  # supersampling per texel when rasterising a shape

def raster(n, inside):
    """n x n texel mask from a point test in texel units centred on the grid (coverage >= half)."""
    o = (np.arange(n * SS) + 0.5) / SS - n / 2
    X, Y = np.meshgrid(o, o)
    m = inside(X, Y).astype(np.float32)
    return m.reshape(n, SS, n, SS).mean(axis=(1, 3)) >= 0.5

def outline(mask):
    p = np.pad(mask, 1)
    near = p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    return near & ~mask

def to_png(rgba, name, out):
    im = Image.fromarray(rgba, 'RGBA').resize((rgba.shape[1] * 2, rgba.shape[0] * 2), Image.NEAREST)
    im.save(os.path.join(OUT, name + '.png')); out[name] = {'w': float(rgba.shape[1]), 'h': float(rgba.shape[0])}

def sphere(n, r, frame, nf, pal, nucleus=True, ring=False):
    """A lit ball: outline, three bands lit from the upper left, a glint walking round the rim, a turning nucleus."""
    body = raster(n, lambda X, Y: X * X + Y * Y <= r * r)
    img = np.zeros((n, n, 4), np.uint8)
    c = (n - 1) / 2
    for y in range(n):
        for x in range(n):
            if not body[y, x]: continue
            dx, dy = (x - c) / r, (y - c) / r
            lit = -0.62 * dx - 0.62 * dy + 0.35 * (1 - min(1, dx * dx + dy * dy))
            img[y, x] = pal['lt'] if lit > 0.42 else pal['md'] if lit > -0.18 else pal['dk']
    img[outline(body)] = pal['ol']
    # the glint: a 1-texel spark that walks round the lit half of the rim
    a = math.pi * 1.25 + math.sin(frame / nf * 2 * math.pi) * 0.7
    gx, gy = int(round(c + math.cos(a) * (r - 1.3))), int(round(c + math.sin(a) * (r - 1.3)))
    if body[gy, gx]: img[gy, gx] = pal['gl']
    hx_, hy_ = int(round(c - r * 0.45)), int(round(c - r * 0.45))
    if body[hy_, hx_]: img[hy_, hx_] = pal['gl']
    if nucleus:
        na = frame / nf * 2 * math.pi; nx, ny = c + math.cos(na) * r * 0.25 + 0.3, c + math.sin(na) * r * 0.25 + 0.3
        for (ox, oy) in ((0, 0), (1, 0), (0, 1), (1, 1)) if r >= 4.5 else ((0, 0),):
            px, py = int(nx) + ox, int(ny) + oy
            if body[py, px]: img[py, px] = pal['nu']
    if ring:
        rr = r * (0.45 + 0.2 * math.sin(frame / nf * 2 * math.pi))
        rm = raster(n, lambda X, Y: np.abs(np.sqrt(X * X + Y * Y) - rr) < 0.55) & body
        img[rm & ~(img[:, :, 0] == pal['gl'][0])] = pal['lt']
    return img

def poly_inside(pts):
    pts = np.array(pts)
    def f(X, Y):
        ins = np.zeros_like(X, bool); j = len(pts) - 1
        for i in range(len(pts)):
            xi, yi = pts[i]; xj, yj = pts[j]
            ins ^= ((yi > Y) != (yj > Y)) & (X < (xj - xi) * (Y - yi) / (yj - yi + 1e-9) + xi); j = i
        return ins
    return f

def rotated(n, shape_pts, a, pal, frame, glint_line):
    ca, sa = math.cos(a), math.sin(a)
    pts = [(x * ca - y * sa, x * sa + y * ca) for x, y in shape_pts]
    body = raster(n, poly_inside(pts))
    img = np.zeros((n, n, 4), np.uint8)
    c = (n - 1) / 2
    for y in range(n):
        for x in range(n):
            if not body[y, x]: continue
            u = (x - c) * ca + (y - c) * sa; v = -(x - c) * sa + (y - c) * ca   # along / across the shot
            img[y, x] = pal['dk'] if v > 0.6 else pal['lt'] if v < -0.6 and u > -1 else pal['md']
    img[outline(body)] = pal['ol']
    # a bright line down the spine, flickering between two lengths
    L = glint_line[frame % len(glint_line)]
    for k in np.linspace(glint_line[-1] * -0.2, L, 12):
        gx, gy = int(round(c + ca * k)), int(round(c + sa * k))
        if 0 <= gx < n and 0 <= gy < n and body[gy, gx]: img[gy, gx] = pal['gl']
    return img

def ring_img(n, r0, r1, frame, nf, pal):
    """v36: a broken energy halo, not a coin: a thin band cut by three gaps that turn round it frame to frame, a hot
    inner edge, and a spark at the centre"""
    c = (n - 1) / 2; rot = frame / nf * (2 * math.pi / 3)
    def gap(X, Y):
        a = (np.arctan2(Y, X) - rot) % (2 * math.pi / 3)
        return a < 0.62
    body = raster(n, lambda X, Y: (X * X + Y * Y <= r1 * r1) & (X * X + Y * Y >= r0 * r0) & ~gap(X, Y))
    img = np.zeros((n, n, 4), np.uint8)
    for y in range(n):
        for x in range(n):
            if not body[y, x]: continue
            d = math.hypot(x - c, y - c)
            img[y, x] = pal['gl'] if d < r0 + 0.9 else pal['lt'] if d < r0 + 1.8 else pal['md']
    img[outline(body)] = pal['ol']
    ci = int(round(c))
    for (dx, dy) in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)): img[ci + dy, ci + dx] = pal['md']
    img[ci, ci] = pal['gl']
    return img

SONG = {'ol': hx('#3a0620'), 'dk': hx('#b0306e'), 'md': hx('#ff6aa8'), 'lt': hx('#ffb4d8'), 'gl': hx('#fff0f8')}
def note_img(n, frame, nf, pal):
    """v37: the Choir's sung note: a pink halo that swells and shrinks as it flies, a white heart, and four sparks
    turning round it like a held tone shimmering"""
    c = (n - 1) / 2; u = 0.5 - 0.5 * math.cos(frame / nf * 2 * math.pi); r = 3.2 + 2.2 * u
    ring = raster(n, lambda X, Y: np.abs(np.sqrt(X * X + Y * Y) - r) < 0.75)
    heart = raster(n, lambda X, Y: X * X + Y * Y < (1.2 + 0.9 * (1 - u)) ** 2)
    glow = raster(n, lambda X, Y: X * X + Y * Y < (r - 1.1) ** 2) & ~heart
    img = np.zeros((n, n, 4), np.uint8)
    img[glow] = pal['dk']; img[ring] = pal['md']; img[heart] = pal['gl']
    rot = frame / nf * math.pi / 2
    for k in range(4):
        a = rot + k * math.pi / 2; x, y = int(round(c + math.cos(a) * (r + 1.8))), int(round(c + math.sin(a) * (r + 1.8)))
        if 0 <= x < n and 0 <= y < n: img[y, x] = pal['lt']
    body = img[..., 3] > 0
    img[outline(body) & ~body] = pal['ol']
    return img

DIA = [(6.2, 0), (0.5, -3.6), (-5.2, 0), (0.5, 3.6)]
NDL = [(7.6, 0), (3, -1.5), (-3.5, -1.5), (-7.4, 0), (-3.5, 1.5), (3, 1.5)]
# v42: the Dreadnought's cannon shell, a blunt slug with a white-hot nose (its tracer is drawn by the game)
SHELL = [(6.6, 0), (5.4, -2.1), (2.4, -3.0), (-4.6, -3.0), (-6.2, -1.6), (-6.2, 1.6), (-4.6, 3.0), (2.4, 3.0), (5.4, 2.1)]
VINE = [(6.4, 0), (2.2, -2.0), (0.4, -4.6), (-1.4, -2.0), (-5.8, 0), (-1.4, 2.0), (0.4, 4.6), (2.2, 2.0)]

def pod_img(n, r, frame, nf, pal, crust_hex='#3e1406'):
    """v46: the big pod: a molten core under a thick dark crust, the crust split by glowing cracks that turn slowly,
    so it reads at a glance as a heavy obstacle rather than a seed."""
    crust = hx(crust_hex)
    body = raster(n, lambda X, Y: X * X + Y * Y <= r * r)
    img = np.zeros((n, n, 4), np.uint8)
    c = (n - 1) / 2
    pulse = 0.5 + 0.5 * math.sin(frame / nf * 2 * math.pi)
    rot = frame / nf * (2 * math.pi / 5) * 0.5
    for y in range(n):
        for x in range(n):
            if not body[y, x]: continue
            dx, dy = x - c, y - c; d = math.hypot(dx, dy) / r
            if d > 0.72:
                # the crust, with five cracks of glowing core showing through
                a = (math.atan2(dy, dx) - rot) % (2 * math.pi / 5)
                crack = min(a, 2 * math.pi / 5 - a) * r * d < 0.75
                img[y, x] = pal['md'] if crack else (crust if -dx - dy < r * 0.9 else pal['dk'])
            else:
                core = 0.28 + 0.12 * pulse
                lit = -0.4 * dx / r - 0.4 * dy / r
                img[y, x] = pal['nu'] if d < core else pal['lt'] if d < core + 0.2 + lit * 0.3 else pal['md']
    img[outline(body)] = pal['ol']
    gx, gy = int(round(c - r * 0.5)), int(round(c - r * 0.55))
    if body[gy, gx]: img[gy, gx] = pal['gl']
    return img

def main():
    os.makedirs(OUT, exist_ok=True)
    man_p = os.path.join(OUT, 'manifest.json'); man = json.load(open(man_p))
    for k in [k for k in man if k.startswith('pb_')]: del man[k]
    out = {}
    for f in range(4):
        to_png(sphere(11, 4.4, f, 4, SEED), 'pb_seed_%d' % f, out)          # round seed cell
        to_png(sphere(15, 6.2, f, 4, SEED, ring=True), 'pb_orb_%d' % f, out)  # slow fat pod
    rice = [(6.4, 0), (3.5, -2.2), (-4.5, -2.0), (-6.2, 0), (-4.5, 2.0), (3.5, 2.2)]
    thorn = [(10.0, 0), (0.4, -3.3), (-3.4, -6.4), (-2.2, -2.2), (-8.6, 0), (-2.2, 2.2), (-3.4, 6.4), (0.4, 3.3)]
    for d in range(16):
        a = d * 2 * math.pi / 16
        for f in range(2):
            if d < 8: to_png(rotated(15, rice, d * math.pi / 8, SEED, f, [3.5, 1.8]), 'pb_rice%d_%d' % (d, f), out)
            to_png(rotated(23, thorn, a, THORN, f, [7.5, 5.5]), 'pb_thorn%d_%d' % (d, f), out)
    for tk, pal in TINTS.items():
        for f in range(4):
            to_png(sphere(11, 4.4, f, 4, pal), 'pb_%s_seed_%d' % (tk, f), out)
            to_png(sphere(15, 6.2, f, 4, pal, ring=True), 'pb_%s_orb_%d' % (tk, f), out)
        for d in range(8):
            for f in range(2): to_png(rotated(15, rice, d * math.pi / 8, pal, f, [3.5, 1.8]), 'pb_%s_rice%d_%d' % (tk, d, f), out)
    for tk in NEW_SHAPES:
        pal = TINTS[tk] if tk else SEED; pre = 'pb_' + (tk + '_' if tk else '')
        for f in range(4): to_png(ring_img(15, 4.4, 6.6, f, 4, pal), pre + 'ring_%d' % f, out)
        for d in range(16):
            a = d * 2 * math.pi / 16
            for f in range(2):
                to_png(rotated(15, DIA, a, pal, f, [3.5, 1.5]), pre + 'dia%d_%d' % (d, f), out)
                to_png(rotated(17, VINE, a, pal, f, [3.5, 1.5]), pre + 'vine%d_%d' % (d, f), out)
                if d < 8: to_png(rotated(17, NDL, d * math.pi / 8, pal, f, [5.5, 3]), pre + 'ndl%d_%d' % (d, f), out)
                if tk == 'fr': to_png(rotated(17, SHELL, a, pal, f, [6, 4.5]), pre + 'shell%d_%d' % (d, f), out)
    for f in range(6): to_png(note_img(17, f, 6, SONG), 'pb_note_%d' % f, out)
    for f in range(4): to_png(pod_img(21, 9.4, f, 4, TINTS['fr']), 'pb_fr_pod_%d' % f, out)   # v46 the big orange pod
    # Dec 14 bio Stage 2 (Pat: "mix in new shapes and size attacks"): the spore, a pink seed's big sister under a wine
    # crust; it bursts into rice partway down. About 1.4x an orb, not a beach ball (Dec 12 he cut the huge seed pods).
    SPORE = dict(SEED); SPORE['nu'] = hx('#fff0f6')
    for f in range(4): to_png(pod_img(21, 9.4, f, 4, SPORE, '#5e1238'), 'pb_spore_%d' % f, out)
    needle = [(0, -7.2), (1.6, -3), (1.6, 4.5), (0, 6.5), (-1.6, 4.5), (-1.6, -3)]
    for f in range(2):
        to_png(rotated(15, [(y, -x) for x, y in needle], -math.pi / 2, SHOT, f, [5, 3]), 'pb_shot_%d' % f, out)
    man.update(out); json.dump(man, open(man_p, 'w'), indent=1, sort_keys=True)
    print('wrote', len(out), 'bullet frames')

if __name__ == '__main__': main()
