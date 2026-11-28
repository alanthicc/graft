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
        for y in range(H):
            for x in range(Wd):
                i = ids[y, x]
                if not i: continue
                ramp, lv, rim = s.plates[i]; R = RAMPS[ramp]
                up = ids[y - 1, x] if y > 0 else 0; lf = ids[y, x - 1] if x > 0 else 0
                dn = ids[y + 1, x] if y < H - 1 else 0; rt = ids[y, x + 1] if x < Wd - 1 else 0
                L = lv
                up2 = ids[y - 2, x] if y > 1 else 0; lf2 = ids[y, x - 2] if x > 1 else 0
                dn2 = ids[y + 2, x] if y < H - 2 else 0; rt2 = ids[y, x + 2] if x < Wd - 2 else 0
                if rim and ((up != i and (up == 0 or up < i)) or (lf != i and (lf == 0 or lf < i))): L += 2
                elif (dn != i and dn != 0 and dn > i) or (rt != i and rt != 0 and rt > i): L -= 2
                elif (dn != i and dn != 0) or (rt != i and rt != 0): L -= 1
                elif s.bevel and rim and (up2 != i or lf2 != i): L += 1
                elif s.bevel and (dn2 != i or rt2 != i): L -= 1
                out[y, x, :3] = R[max(0, min(len(R) - 1, L))]; out[y, x, 3] = 255
        if outline:
            op = out[..., 3] > 0; o2 = np.zeros_like(op)
            o2[1:] |= op[:-1]; o2[:-1] |= op[1:]; o2[:, 1:] |= op[:, :-1]; o2[:, :-1] |= op[:, 1:]
            edge = o2 & ~op; out[edge, :3] = OUTLINE; out[edge, 3] = 255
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
