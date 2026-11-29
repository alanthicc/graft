# hard-surface pixel sprites: polygons -> plate id map (4x supersampled) -> 1x shading with rim lights and panel seams
from PIL import Image, ImageDraw, ImageFilter
import numpy as np, math
S = 4
def hx(h): h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))
RAMPS = {
 'steel': [hx(c) for c in ['#121519', '#1e2229', '#2a2f38', '#3a414d', '#4a5361', '#626d7b', '#7f8a98', '#9ea8b5', '#b9c2cc', '#e8edf2']],
 'flesh': [hx(c) for c in ['#1e070c', '#3a0d16', '#5a1420', '#7d1b2b', '#b3243a', '#ff5a6e', '#ffb0b8']],
 'gun':   [hx(c) for c in ['#0b0d10', '#14171c', '#1f242b', '#2c323b', '#3e4652', '#5a6370']],
 'cyan':  [hx(c) for c in ['#0f2f3a', '#1b4a5a', '#2f7f99', '#3fa6c7', '#7fe3ff', '#f4fbff']],
}
OUTLINE = hx('#0c0e12')
# v34 clean pixels: plates shade in smooth bands with no checker dither or grain, and lone pixels are tidied away
CLEAN = True
def tidy(im):
    """A pixel unlike all four neighbours, where three of them agree, takes their colour. Flesh and cyan pixels are
    left alone: veins, cores and lights are drawn one pixel wide on purpose."""
    a = np.array(im); H, W = a.shape[:2]; b = a.copy()
    keep = set(map(tuple, RAMPS['flesh'] + RAMPS['cyan']))
    for y in range(1, H - 1):
        for x in range(1, W - 1):
            if a[y, x, 3] == 0: continue
            me = tuple(a[y, x])
            if tuple(me[:3]) in keep: continue
            nb = [tuple(a[y + dy, x + dx]) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
            if me in nb: continue
            for c in set(nb):
                if nb.count(c) >= 3 and c[3] == 255: b[y, x] = c; break
    return Image.fromarray(b, 'RGBA')
def circ(cx, cy, r, n=28, a0=0): return [(cx + r * math.cos(a0 + i * 2 * math.pi / n), cy + r * math.sin(a0 + i * 2 * math.pi / n)) for i in range(n)]
class Spr:
    def __init__(s, w, h):
        s.bevel = True; s.w, s.h = w, h; s.plates = [None]; s.lines = []; s.glows = []; s.dots = []
        s.img = Image.new('I', (w * S, h * S), 0); s.dr = ImageDraw.Draw(s.img)
    def p(s, poly, ramp, lv, rim=True):
        s.plates.append((ramp, lv, rim)); i = len(s.plates) - 1
        s.dr.polygon([(x * S, y * S) for x, y in poly], fill=i); return i
    def sym(s, poly, ramp, lv, cx=None, rim=True, dl=-1):
        cx = s.w / 2 if cx is None else cx
        s.p(poly, ramp, lv, rim); s.p([(2 * cx - x, y) for x, y in poly], ramp, max(0, lv + dl), rim)
    def line(s, pts, col, glow=None, mirror=False):
        s.lines.append((pts, col, glow))
        if mirror: s.lines.append(([(s.w - x, y) for x, y in pts], col, glow))
    def dot(s, x, y, col, glow=None, r=0, mirror=False):
        s.dots.append((x, y, col, glow, r))
        if mirror: s.dots.append((s.w - 1 - x, y, col, glow, r))
    def render(s, outline=True):
        a = np.array(s.img, dtype=np.int32).reshape(s.h, S, s.w, S).transpose(0, 2, 1, 3).reshape(s.h, s.w, S * S)
        n = len(s.plates); cnt = np.zeros((s.h, s.w, n), np.int32)
        for i in range(n): cnt[..., i] = (a == i).sum(-1)
        ids = cnt.argmax(-1)
        cov = (cnt[..., 1:].sum(-1)) / (S * S); ids[(cov < 0.45)] = 0
        ids[(ids == 0) & (cov >= 0.45)] = cnt[..., 1:].argmax(-1)[(ids == 0) & (cov >= 0.45)] + 1
        out = np.zeros((s.h, s.w, 4), np.uint8)
        H, Wd = s.h, s.w
        # v28 shading: each plate is lit from the upper left with a smooth falloff across it, quantised to the ramp
        # through an ordered dither, so big plates read as curved metal or flesh instead of flat fills. Steel picks
        # up a faint grain of wear, the side of a plate that sits under a higher plate is shadowed (occlusion),
        # and the brightest corner of each lit plate gets a specular fleck.
        box = {}
        ys, xs = np.nonzero(ids)
        for y, x in zip(ys, xs):
            i = ids[y, x]; b = box.get(i)
            if b is None: box[i] = [x, y, x, y]
            else:
                if x < b[0]: b[0] = x
                if y < b[1]: b[1] = y
                if x > b[2]: b[2] = x
                if y > b[3]: b[3] = y
        dist = np.full((H, Wd), 99, np.int32)   # distance (up to 3) to a higher plate below or right: occlusion
        for k in (1, 2, 3):
            hi = np.zeros((H, Wd), bool)
            hi[:-k] |= (ids[k:] > ids[:-k]) & (ids[:-k] > 0)
            hi[:, :-k] |= (ids[:, k:] > ids[:, :-k]) & (ids[:, :-k] > 0)
            dist[hi & (dist == 99)] = k
        BAY = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
        def grain(x, y): v = math.sin(x * 12.9898 + y * 78.233 + s.w * 0.37) * 43758.5453; return v - math.floor(v)
        spec = {}
        for y in range(H):
            for x in range(Wd):
                i = ids[y, x]
                if not i: continue
                ramp, lv, rim = s.plates[i]; R = RAMPS[ramp]
                up = ids[y - 1, x] if y > 0 else 0; lf = ids[y, x - 1] if x > 0 else 0
                dn = ids[y + 1, x] if y < H - 1 else 0; rt = ids[y, x + 1] if x < Wd - 1 else 0
                L = lv; edge = 0
                up2 = ids[y - 2, x] if y > 1 else 0; lf2 = ids[y, x - 2] if x > 1 else 0
                dn2 = ids[y + 2, x] if y < H - 2 else 0; rt2 = ids[y, x + 2] if x < Wd - 2 else 0
                if rim and ((up != i and (up == 0 or up < i)) or (lf != i and (lf == 0 or lf < i))): L += 2; edge = 1
                elif (dn != i and dn != 0 and dn > i) or (rt != i and rt != 0 and rt > i): L -= 2; edge = -1
                elif (dn != i and dn != 0) or (rt != i and rt != 0): L -= 1; edge = -1
                elif s.bevel and rim and (up2 != i or lf2 != i): L += 1
                elif s.bevel and (dn2 != i or rt2 != i): L -= 1
                bx = box[i]; w = bx[2] - bx[0] + 1; h = bx[3] - bx[1] + 1
                u = (x - bx[0]) / max(1, w - 1) - 0.5; v = (y - bx[1]) / max(1, h - 1) - 0.5
                big = min(1.0, max(w, h) / 9.0)
                f = -(u * 1.1 + v * 1.7) * big * (1.0 if len(R) > 6 else 0.8)
                if ramp in ('steel', 'gun') and not CLEAN: f += (grain(x, y) - 0.5) * 0.55
                if dist[y, x] < 99 and edge == 0: f -= 0.9 / dist[y, x]
                q = L + f + (0.0 if CLEAN else BAY[y & 3][x & 3] / 16.0 - 0.5)
                L = int(math.floor(q + 0.5))
                if rim and edge == 1 and u < -0.15 and v < -0.15 and big >= 0.6:
                    sc = -(u + v); c = spec.get(i)
                    if c is None or sc > c[0]: spec[i] = (sc, y, x)
                out[y, x, :3] = R[max(0, min(len(R) - 1, L))]; out[y, x, 3] = 255
        for i, (sc, y, x) in spec.items():
            R = RAMPS[s.plates[i][0]]; out[y, x, :3] = R[-1]
            if x + 1 < Wd and ids[y, x + 1] == i: out[y, x + 1, :3] = R[-2]
        if outline:
            # selective outline: on the lit (upper left) side the outline is a deep shade of the plate it bounds;
            # on the shadow side it is the full dark line
            op = out[..., 3] > 0
            cols = out[..., :3].astype(np.int32)
            for y, x in zip(*np.nonzero(~op)):
                lit = None; dark = False
                if y + 1 < H and op[y + 1, x]: lit = cols[y + 1, x]
                if x + 1 < Wd and op[y, x + 1]: lit = cols[y, x + 1] if lit is None else lit
                if (y > 0 and op[y - 1, x]) or (x > 0 and op[y, x - 1]): dark = True
                if lit is None and not dark: continue
                out[y, x, :3] = OUTLINE if dark or lit is None else tuple(int(c * 0.32 + o * 0.68) for c, o in zip(lit, OUTLINE))
                out[y, x, 3] = 255
        im = Image.fromarray(out, 'RGBA'); d = ImageDraw.Draw(im)
        glow = Image.new('RGBA', (s.w, s.h), (0, 0, 0, 0)); gd = ImageDraw.Draw(glow)
        for pts, col, g in s.lines:
            d.line([(round(x), round(y)) for x, y in pts], fill=col + (255,), width=1)
            if g: gd.line([(round(x), round(y)) for x, y in pts], fill=g + (255,), width=3)
        for x, y, col, g, r in s.dots:
            if r: d.ellipse([x - r, y - r, x + r, y + r], fill=col + (255,))
            else: d.point((x, y), fill=col + (255,))
            if g: gd.ellipse([x - r - 2, y - r - 2, x + r + 2, y + r + 2], fill=g + (255,))
        s.ids = ids
        if CLEAN: im = tidy(im)
        return im, glow
def compose(base, spr_im, glow, x, y, k):
    # paste a 1x sprite scaled k (nearest), with its glow blurred and added
    W, H = spr_im.size
    big = spr_im.resize((W * k, H * k), Image.NEAREST)
    g = glow.resize((W * k, H * k), Image.NEAREST).filter(ImageFilter.GaussianBlur(k * 1.6))
    ga = np.array(g).astype(np.float32); ga[..., :3] *= (ga[..., 3:] / 255) * 0.75
    bb = np.array(base.crop((x, y, x + W * k, y + H * k))).astype(np.float32)
    bb[..., :3] = np.minimum(255, bb[..., :3] + ga[..., :3])
    base.paste(Image.fromarray(bb.astype(np.uint8)), (x, y))
    base.alpha_composite(big, (x, y))

def bez(p0, p1, p2, n=10):
    return [((1-t)**2*p0[0]+2*(1-t)*t*p1[0]+t*t*p2[0], (1-t)**2*p0[1]+2*(1-t)*t*p1[1]+t*t*p2[1]) for t in [i/n for i in range(n+1)]]
def blade(a, b, tip, ca, cb, n=10):
    # a curved blade: from root a to the tip along control ca, back to root b along cb
    return bez(a, ca, tip, n) + bez(tip, cb, b, n)[1:]
def ell(cx, cy, rx, ry, n=28, a0=0):
    return [(cx + rx*math.cos(a0+i*2*math.pi/n), cy + ry*math.sin(a0+i*2*math.pi/n)) for i in range(n)]
def sector(r0, r1, a0, a1, n=10, taper=0.25):
    # an armour crescent around the origin, its ends cut at a slant so it reads as a blade, not a box
    outer = [(r1*math.cos(a0+(a1-a0)*i/n), r1*math.sin(a0+(a1-a0)*i/n)) for i in range(n+1)]
    d = (a1-a0)*taper
    inner = [(r0*math.cos(a1-d+(a0+d-(a1-d))*i/n), r0*math.sin(a1-d+(a0+d-(a1-d))*i/n)) for i in range(n+1)]
    return outer + inner
def xf(poly, ang=0, dx=0, dy=0, sc=1):
    c, s_ = math.cos(ang), math.sin(ang)
    return [(dx + sc*(x*c - y*s_), dy + sc*(x*s_ + y*c)) for x, y in poly]
def cen(poly):
    return (sum(p[0] for p in poly)/len(poly), sum(p[1] for p in poly)/len(poly))
