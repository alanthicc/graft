# v23 Stage 2 backdrop: the inside of the hive ship, as three seamless 360 x 640 tiles (720 x 1280 pixels).
#   hull_far:  the deep interior, far below. Vertebra columns over a dark void with dim flesh light (slow)
#   hull_near: the hull's ribcage along both edges: keels of scales with thorned ribs reaching in (fast, transparent)
#   hull_glow: the veins and pores of hull_near alone, so the game can pulse them additively
# Shapes are drawn as plates into an id map and shaded with the same rim/seam rules as the sprites, vectorised.
#   python3 tools/art/steel/hull.py
import json, math, os, sys, random
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from steellib import RAMPS, bez, blade, ell, hx
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT = os.path.join(ROOT, 'art', 'pixel')
OUTLINE = hx('#0c0e12')

class Plates:
    """Polygons drawn into an id map at 1x; each id remembers its ramp and level. Height is tile + 2 * pad so
    shapes can be drawn three times (y - T, y, y + T) and the middle T rows cropped as a seamless tile."""
    def __init__(s, w, T, pad=96):
        s.w, s.T, s.pad = w, T, pad; s.h = T + 2 * pad
        s.img = Image.new('I', (w, s.h), 0); s.dr = ImageDraw.Draw(s.img); s.plates = [None]
        s.lines = []; s.dots = []
    def p(s, poly, ramp, lv, rim=True):
        s.plates.append((ramp, lv, rim)); i = len(s.plates) - 1
        for k in (-1, 0, 1): s.dr.polygon([(x, y + s.pad + k * s.T) for x, y in poly], fill=i)
    def line(s, pts, col, glow=None, width=1):
        for k in (-1, 0, 1): s.lines.append(([(x, y + s.pad + k * s.T) for x, y in pts], col, glow, width))
    def dot(s, x, y, col, glow=None, r=1):
        for k in (-1, 0, 1): s.dots.append((x, y + s.pad + k * s.T, col, glow, r))
    def render(s):
        ids = np.array(s.img, dtype=np.int32); n = len(s.plates)
        lv = np.zeros(n, np.int32); rimv = np.zeros(n, bool); table = np.zeros((n, 10, 3), np.uint8)
        for i in range(1, n):
            ramp, l, r = s.plates[i]; R = RAMPS[ramp]; lv[i] = l; rimv[i] = r
            for j in range(10): table[i, j] = R[min(len(R) - 1, j)]
        sh = lambda a, dy, dx: np.roll(np.roll(a, dy, 0), dx, 1)
        up, lf, dn, rt = sh(ids, 1, 0), sh(ids, 0, 1), sh(ids, -1, 0), sh(ids, 0, -1)
        up2, lf2, dn2, rt2 = sh(ids, 2, 0), sh(ids, 0, 2), sh(ids, -2, 0), sh(ids, 0, -2)
        L = lv[ids].copy(); rim = rimv[ids]
        a = rim & (((up != ids) & ((up == 0) | (up < ids))) | ((lf != ids) & ((lf == 0) | (lf < ids))))
        b = ~a & (((dn != ids) & (dn != 0) & (dn > ids)) | ((rt != ids) & (rt != 0) & (rt > ids)))
        c = ~a & ~b & (((dn != ids) & (dn != 0)) | ((rt != ids) & (rt != 0)))
        d = ~a & ~b & ~c & rim & ((up2 != ids) | (lf2 != ids))
        e = ~a & ~b & ~c & ~d & ((dn2 != ids) | (rt2 != ids))
        L[a] += 2; L[b] -= 2; L[c] -= 1; L[d] += 1; L[e] -= 1
        L = np.clip(L, 0, 9)
        out = np.zeros((s.h, s.w, 4), np.uint8)
        on = ids > 0
        out[..., :3] = table[ids, L]; out[..., 3] = np.where(on, 255, 0)
        o2 = np.zeros_like(on); o2[1:] |= on[:-1]; o2[:-1] |= on[1:]; o2[:, 1:] |= on[:, :-1]; o2[:, :-1] |= on[:, 1:]
        edge = o2 & ~on; out[edge, :3] = OUTLINE; out[edge, 3] = 255
        im = Image.fromarray(out, 'RGBA'); d = ImageDraw.Draw(im)
        glow = Image.new('RGBA', (s.w, s.h), (0, 0, 0, 0)); gd = ImageDraw.Draw(glow)
        for pts, col, g, wd in s.lines:
            d.line([(round(x), round(y)) for x, y in pts], fill=col + (255,), width=wd)
            if g: gd.line([(round(x), round(y)) for x, y in pts], fill=g + (255,), width=wd)
        for x, y, col, g, r in s.dots:
            d.ellipse([x - r, y - r, x + r, y + r], fill=col + (255,))
            if g: gd.ellipse([x - r, y - r, x + r, y + r], fill=g + (255,))
        crop = (0, s.pad, s.w, s.pad + s.T)
        return im.crop(crop), glow.crop(crop)

def spine_plates(P, sp, wfn, n, ramp, lv, thorn=0, side=1, rim=True, bulge=0.55):
    """Scales along a polyline spine, tip first, like boss22.carapace but in pixel units."""
    def at(t):
        f = t * (len(sp) - 1); i = min(len(sp) - 2, int(f)); u = f - i
        x = sp[i][0] * (1 - u) + sp[i + 1][0] * u; y = sp[i][1] * (1 - u) + sp[i + 1][1] * u
        dx, dy = sp[i + 1][0] - sp[i][0], sp[i + 1][1] - sp[i][1]; Ln = math.hypot(dx, dy) or 1
        return x, y, -dy / Ln, dx / Ln, dx / Ln, dy / Ln
    for k in reversed(range(n)):
        t0, t1 = k / n, min(1, (k + 1) / n + 0.05)
        Lp, Rp = [], []
        for j in range(7):
            t = t0 + (t1 - t0) * j / 6; x, y, nx, ny, _, _ = at(t); w = wfn(t)
            Lp.append((x + nx * w, y + ny * w)); Rp.append((x - nx * w * 0.85, y - ny * w * 0.85))
        x, y, nx, ny, tx, ty = at(t1); w1 = wfn(t1)
        poly = Lp + bez(Lp[-1], (x + tx * w1 * bulge, y + ty * w1 * bulge), Rp[-1], 6)[1:-1] + list(reversed(Rp))
        P.p(poly, ramp, lv + (k % 2), rim)
        cx = sum(p[0] for p in poly) / len(poly); cy = sum(p[1] for p in poly) / len(poly)
        P.p([(cx + (px - cx) * 0.55, cy + (py - cy) * 0.55) for px, py in poly], ramp, lv + 2 + (k % 2), rim)
        if thorn:
            x, y, nx, ny, tx, ty = at(max(0, t1 - 0.03)); w = wfn(t1) * side
            bx, by = x + nx * w, y + ny * w
            P.p([(bx - tx * 3, by - ty * 3), (bx + nx * side * thorn + tx * thorn * 0.6, by + ny * side * thorn + ty * thorn * 0.6), (bx + tx * 2.4, by + ty * 2.4)], ramp, lv + 1)

def far():
    # drawn at 360 x 640 (2-pixel blocks), scaled up, so the deep layer reads softer and further away
    W, T = 360, 640; rnd = random.Random(23)
    P = Plates(W, T, 64)
    # great ribs arching across the void, far below
    for k in range(4):
        y = k * T / 4 + rnd.uniform(-20, 20); sag = rnd.uniform(40, 70)
        sp = bez((-10, y), (W / 2, y + sag * 2), (W + 10, y), 24)
        top = [(x, y - 7 - 3 * math.sin(j * 0.5)) for j, (x, y) in enumerate(sp)]
        bot = [(x, y + 6 + 2 * math.sin(j * 0.5 + 1)) for j, (x, y) in enumerate(sp)]
        P.p(top + list(reversed(bot)), 'steel', 1)
        P.p([(x, y + 2) for x, y in top[1:-1]] + list(reversed([(x, y - 3) for x, y in bot[1:-1]])), 'steel', 2)
    for cx, wd, ph, gap in ((108, 24, 0, 80), (262, 30, 37, 92)):
        k = 0
        while k * gap < T:
            y = k * gap + ph; ww = wd * (0.85 + 0.3 * rnd.random())
            P.p(ell(cx, y + 26, ww * 0.62, 24, 22), 'flesh', 0, rim=False)
            body = bez((cx - ww * 0.5, y + 8), (cx, y - 6), (cx + ww * 0.5, y + 8), 8) + bez((cx + ww * 0.5, y + 8), (cx + ww * 0.62, y + 34), (cx, y + 46), 8)[1:] + bez((cx, y + 46), (cx - ww * 0.62, y + 34), (cx - ww * 0.5, y + 8), 8)[1:-1]
            P.p(body, 'steel', 2)
            for sd in (-1, 1):
                P.p(blade((cx + sd * ww * 0.4, y + 12), (cx + sd * ww * 0.44, y + 26), (cx + sd * (ww + 16 + rnd.random() * 12), y + 2 + rnd.random() * 14), (cx + sd * ww * 0.9, y + 10), (cx + sd * ww, y + 24), 6), 'steel', 2)
            P.p(bez((cx - ww * 0.3, y + 12), (cx, y + 5), (cx + ww * 0.3, y + 12), 6) + bez((cx + ww * 0.25, y + 18), (cx, y + 12), (cx - ww * 0.25, y + 18), 6), 'steel', 3)
            k += 1
    # hanging tendrils and cross ligaments
    for i in range(7):
        y0 = rnd.random() * T; x0 = 70 + rnd.random() * 220
        pts = bez((x0, y0), (x0 + rnd.uniform(-40, 40), y0 + 60), (x0 + rnd.uniform(-20, 20), y0 + 130), 12)
        P.line(pts, RAMPS['flesh'][1], None, 2)
    im, _ = P.render()
    base = Image.new('RGBA', (W, T), (8, 9, 12, 255))
    # pools of dim flesh light in the void, tiled so the layer stays seamless
    lt = Image.new('RGBA', (W, T * 3), (0, 0, 0, 0)); ld = ImageDraw.Draw(lt)
    for i in range(9):
        x, y, r = rnd.random() * W, rnd.random() * T, 30 + rnd.random() * 50
        for k in (0, 1, 2): ld.ellipse([x - r, y + k * T - r, x + r, y + k * T + r], fill=(90, 16, 34, 120))
    lt = lt.filter(ImageFilter.GaussianBlur(26)).crop((0, T, W, 2 * T))
    base.alpha_composite(lt); base.alpha_composite(im)
    a = np.array(base).astype(np.float32)
    a[..., :3] = a[..., :3] * 0.62 + np.array([4, 6, 10])         # haze: darker and a touch blue
    # posterise to keep the pixel look
    a[..., :3] = np.round(a[..., :3] / 6) * 6
    out = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((W * 2, T * 2), Image.NEAREST)
    return out

def near():
    W, T = 720, 1280; rnd = random.Random(7)
    P = Plates(W, T, 160)
    F = RAMPS['flesh']
    for side, x0, ph in ((-1, 0, 0), (1, W, 107)):
        sx = lambda d: x0 - side * d            # distance in from this edge
        # ribs reaching in from the keel, six per tile, each a curved thorned blade of scales
        for k in range(6):
            y = k * T / 6 + ph + rnd.uniform(-18, 18); reach = rnd.uniform(150, 250); dip = rnd.uniform(50, 100)
            sp = bez((sx(40), y), (sx(reach * 0.6), y + dip * 0.2), (sx(reach), y + dip), 16)
            wf = lambda t, w0=rnd.uniform(15, 20): w0 * (1 - t) ** 0.8 + 2
            P.p([(x, yy + 6) for x, yy in bez((sx(30), y - 12), (sx(reach * 0.55), y + dip * 0.2 + 20), (sx(reach + 6), y + dip + 6), 14) + bez((sx(reach - 10), y + dip + 10), (sx(reach * 0.5), y + dip * 0.4 + 26), (sx(30), y + 28), 14)], 'flesh', 1, rim=False)
            spine_plates(P, sp, wf, 6, 'steel', 2, thorn=7, side=side)
            P.line([(x, yy + 3) for x, yy in sp[1:-3]], F[2], F[5])
            for j in (3, 7, 11): P.dot(sp[j][0], sp[j][1] - 6, F[3], F[5], 1.5)
        # the keel itself: one long column of overlapping scales down the edge, drawn over the rib roots
        sp = [(sx(30 + 7 * math.sin(i * 0.7 + ph)), -60 + i * (T + 120) / 40) for i in range(41)]
        spine_plates(P, sp, lambda t: 21 + 5 * math.sin(t * 2 * math.pi * 7), 34, 'steel', 3, bulge=1.1)
        vein = [(sx(48 + 8 * math.sin(i * 0.05)), i * 8) for i in range(T // 8 + 2)]
        P.line(vein, F[3], F[5], 2)
        for i in range(16):
            y = i * T / 16 + rnd.uniform(0, 30)
            P.dot(sx(14 + rnd.uniform(0, 10)), y, F[2], F[4], 1.5)
    im, glow = P.render()
    return im, glow

def main():
    f = far(); f.save(os.path.join(OUT, 'hull_far.png'))
    n, g = near(); n.save(os.path.join(OUT, 'hull_near.png'))
    gg = g.filter(ImageFilter.GaussianBlur(2)); a = np.array(gg).astype(np.float32); a[..., 3] = np.minimum(255, a[..., 3] * 2.4)
    Image.fromarray(a.astype(np.uint8)).save(os.path.join(OUT, 'hull_glow.png'))
    mp = os.path.join(OUT, 'manifest.json'); man = json.load(open(mp))
    for k in ('hull_far', 'hull_near', 'hull_glow'): man[k] = {'w': 360, 'h': 640}
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
    print('hull tiles written')
if __name__ == '__main__': main()
