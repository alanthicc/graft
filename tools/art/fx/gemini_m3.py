# GRAFT, Dec 1 (Pat): the Matriarch redrawn in Gemini (Pat's three part images in art/gen), brought onto the game grid.
# Unlike the drone these are downsampled (a boss texel is one game unit), so each texel takes the majority colour of a
# shared palette quantized from all three images; the eyes and acid lamps get a glow layer; the outline is rebuilt.
#   body: Gemini kept the sac ball on her, so everything above the thorax is cut away except the two upper sockets
#   legs: Gemini's three left legs: the pincer leg becomes the front pair (the claws), the spike leg the middle and rear;
#         each is turned so hip to foot matches the fight's leg layout and saved centred on its hip
#   sac:  the wide backdrop; drift scraps (egg clusters, chain lengths) are cut from it
import math, os
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
GEN = os.path.join(ROOT, 'art', 'gen')
OL = np.array([9, 11, 19, 255], np.uint8)
BODY_S, LEG_S, SAC_W = 0.25, 0.16, 500      # texels per source pixel (body, legs); sac width in texels
BODY_ANCHOR = (448, 860)                      # the source pixel that lands on the boss's (x, y)
# source pixels of Gemini's parts
SOCKETS = {'f': (700, 925), 'm': (735, 770), 'r': (705, 615)}      # the right-hand sockets on the body
LEG_SRC = {'claw': dict(box=(0, 0, 896, 430), hip=(785, 275), foot=(150, 320), ankle=(237, 207)),
           'spike': dict(box=(0, 430, 896, 670), hip=(790, 550), foot=(22, 575))}
OLD_FEET = {'f': (88.4, 124.1), 'm': (146.2, 57.8), 'r': (95.2, -127.5)}   # where the fight puts each foot now

def load(name):
    a = np.asarray(Image.open(os.path.join(GEN, name)).convert('RGBA')).copy()
    r, g, b = [a[..., i].astype(int) for i in range(3)]
    bg = (r - g > 90) & (b - g > 90) & (r > 150) & (b > 150)
    # Gemini's own anti-aliasing leaves a magenta tint on the edge pixels: count those as background too
    bg |= (r - g > 50) & (b - g > 50) & (b > 110)
    a[bg, 3] = 0; a[bg, :3] = OL[:3]      # so a turned leg blends its edges toward the outline, not magenta
    return a

_PAL = None
def palette():
    global _PAL
    cache = os.path.join(GEN, 'matriarch_palette.npy')
    if _PAL is None and os.path.exists(cache): _PAL = np.load(cache)
    if _PAL is None:
        px = []
        for n in ('matriarch_body.png', 'matriarch_legs.png', 'matriarch_sac.png'):
            a = load(n); px.append(a[a[..., 3] > 0][::7, :3])
        px = np.concatenate(px)
        side = int(math.sqrt(len(px))) + 1
        pad = np.zeros((side * side, 3), np.uint8); pad[:len(px)] = px; pad[len(px):] = px[0]
        q = Image.fromarray(pad.reshape(side, side, 3), 'RGB').quantize(48, method=Image.Quantize.MEDIANCUT, kmeans=3)
        _PAL = np.array(q.getpalette()[:48 * 3], np.float32).reshape(48, 3); np.save(cache, _PAL)
    return _PAL

# Colour review (Dec 6 10:02 PM, Pat "Yes" to starting Stage 2 with the Matriarch): her body, legs, stumps and the sac
# backdrop leave the 48 colours quantized from the Gemini images and take the shared families instead (graft-guide
# rule 5 and 7): steel on grey and steel blue, skin on flesh (never the bullet pinks, rule 6), horns, fangs and eggs on
# bone, the acid lamps on bile, rust on rust. Each texel takes the family colour nearest in OKLab with colour (a, b)
# counted twice, so a hue is never traded for a closer lightness (that is what greyed the ivory horns in the first try).
# The drift scraps keep the old palette: their own ramps were set and approved in art step 6.
FAMPAL = None
def fam_palette():
    global FAMPAL
    if FAMPAL is None:
        import sys as _s; _s.path.insert(0, os.path.join(ROOT, 'tools', 'art'))
        from onramps import FAM
        pinks = {(0xff, 0x5a, 0x6e), (0xff, 0xb0, 0xb8)}
        cs = []
        for k in ('grey', 'steel_blue', 'flesh', 'bone', 'bile', 'rust', 'smoke', 'shell'):
            cs += [tuple(c) for c in FAM[k] if tuple(c) not in pinks]
        FAMPAL = np.array(sorted(set(cs)), np.float32)
    return FAMPAL

# Dec 7 colour review (Pat 10:02 PM "Yes"): body, legs, stumps and sac cut straight onto the shared families (FAM), with
# horns, fangs and eggs on bone and the tendons on flesh and smoke; the drift scraps keep their approved ramps (step 6).
USE_FAM = [True]
SHELL_FAM = ['shell']
def _oklab(c):
    import sys as _s; _s.path.insert(0, os.path.join(ROOT, 'tools', 'art'))
    from onramps import oklab
    return oklab(np.asarray(c, float))

def snap(rgb):
    if USE_FAM[0]:
        P = fam_palette(); PK = _oklab(P) * np.array([1, 2, 2]); out = np.empty(rgb.shape[:2], np.int32)
        flat = rgb.reshape(-1, 3); u, inv = np.unique(flat, axis=0, return_inverse=True)
        K = _oklab(u) * np.array([1, 2, 2]); best = np.empty(len(u), np.int32)
        for i in range(0, len(u), 4096): best[i:i + 4096] = ((K[i:i + 4096, None] - PK[None]) ** 2).sum(-1).argmin(-1)
        # horn, fang, claw and egg: pale warm greys in her source, between the families, so a nearest pick split them
        # into blue-grey and yellow (bone read as mustard, too near pickup gold on round eggs). They all go to the shared
        # eggshell family, by lightness. SHELL_FAM = ['bone'] gives the bone version.
        import sys as _s; _s.path.insert(0, os.path.join(ROOT, 'tools', 'art'))
        from onramps import FAM
        bone = np.array([tuple(c) in {tuple(b) for k in SHELL_FAM for b in FAM[k]} for c in P.astype(int)])
        Ku = K / np.array([1, 2, 2]); ch = np.hypot(Ku[:, 1], Ku[:, 2])
        pale = (Ku[:, 0] > 0.45) & (ch < 0.075) & (Ku[:, 2] > 0.0)
        if pale.any():
            BK = PK[bone] * np.array([1, 0.5, 0.5]); bi = np.where(bone)[0]
            best[pale] = bi[((K[pale][:, None] * np.array([1, 0.5, 0.5]) - BK[None]) ** 2).sum(-1).argmin(-1)]
        return best[inv.ravel()].reshape(rgb.shape[:2])
    P = palette(); w = np.array([0.30, 0.59, 0.11], np.float32) ** 0.5
    out = np.empty(rgb.shape[:2], np.int32)
    for y0 in range(0, rgb.shape[0], 128):
        blk = rgb[y0:y0 + 128].astype(np.float32)
        out[y0:y0 + 128] = (((blk[..., None, :] - P) * w) ** 2).sum(-1).argmin(-1)
    return out

class Cv:
    def __init__(s, px): s.px = px; s.h, s.w = px.shape[:2]

def down(a, s, mid=0.7, pad=2):
    """sample an RGBA source at s texels per source pixel"""
    ys, xs = np.where(a[..., 3] > 127)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    cell = 1 / s
    tw, th = int(math.ceil((x1 - x0) * s)), int(math.ceil((y1 - y0) * s))
    idx = snap(a[..., :3]); P = (fam_palette() if USE_FAM[0] else palette()).astype(np.uint8)
    out = np.zeros((th + 2 * pad, tw + 2 * pad, 4), np.uint8); m0 = (1 - mid) / 2
    for j in range(th):
        for i in range(tw):
            sx, sy = x0 + i * cell, y0 + j * cell
            A, B, C, D = int(sy), int(sy + cell) + 1, int(sx), int(sx + cell) + 1
            if (a[A:B, C:D, 3] > 127).mean() < 0.5: continue
            a2, b2, c2, d2 = int(sy + cell * m0), int(sy + cell * (1 - m0)) + 1, int(sx + cell * m0), int(sx + cell * (1 - m0)) + 1
            ok = a[a2:b2, c2:d2, 3] > 127
            k = idx[a2:b2, c2:d2][ok] if ok.any() else idx[A:B, C:D][a[A:B, C:D, 3] > 127]
            out[pad + j, pad + i, :3] = P[np.bincount(k).argmax()]; out[pad + j, pad + i, 3] = 255
    return out, (x0 - pad * cell, y0 - pad * cell)

def grow(m): return m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)

def reoutline(px):
    solid = px[..., 3] > 0
    lum = px[..., :3].astype(int) @ np.array([30, 59, 11]) / 100
    strip = solid & (lum < 42) & grow(~solid)
    px[strip] = 0; solid &= ~strip
    o = grow(solid) & ~solid; px[o] = OL
    return px

def glow_of(px):
    """the eyes and the acid lamps light up; a soft one-texel halo, like the game's other glow layers"""
    r, g, b = [px[..., i].astype(int) for i in range(3)]
    lit = (px[..., 3] > 0) & (((r > 165) & (g < 95) & (b < 95)) | ((g > 165) & (g > r + 20) & (b < 130)) |
                              ((r > 220) & (g > 190) & (b > 190) & grow(grow((r > 165) & (g < 95)))))
    g_ = np.zeros_like(px); g_[lit] = px[lit]
    im = Image.fromarray(g_, 'RGBA'); halo = im.filter(ImageFilter.GaussianBlur(0.9))
    h = np.array(halo); h[..., 3] = (h[..., 3] * 0.7).astype(np.uint8)
    o = Image.fromarray(h, 'RGBA'); o.alpha_composite(im); return np.array(o), lit.any()

def place(px, origin, s, anchor):
    """pad a texel image so the source pixel `anchor` sits at its centre (sprites are drawn centred)"""
    ax = (anchor[0] - origin[0]) * s; ay = (anchor[1] - origin[1]) * s
    h, w = px.shape[:2]
    W = int(math.ceil(max(ax, w - ax))) * 2 + 2; H = int(math.ceil(max(ay, h - ay))) * 2 + 2
    out = np.zeros((H, W, 4), np.uint8); ox, oy = int(round(W / 2 - ax)), int(round(H / 2 - ay))
    out[oy:oy + h, ox:ox + w] = px
    return out

# ---------------- the parts ----------------
def body_src():
    a = load('matriarch_body.png')
    H, W = a.shape[:2]; y, x = np.mgrid[0:H, 0:W]
    r, g, b = [a[..., i].astype(int) for i in range(3)]
    steel = (b >= r - 4) | (r + g + b < 150)
    keep_top = (y >= 568) & ((x < 300) | (x > 598)) & steel
    a[(y < 695) & ~keep_top, 3] = 0
    return a

def cap(px, n):
    """merge the least-used colours into their nearest kept colour until n are left, so the re-shade has room under
    the boss budget of 64 (graft-guide rule 7)"""
    m = px[..., 3] > 0
    cols, inv, cnt = np.unique(px[m][:, :3], axis=0, return_inverse=True, return_counts=True)
    if len(cols) <= n: return px
    K = _oklab(cols.astype(float)); keep = np.argsort(-cnt)[:n]
    d = ((K[:, None] - K[keep][None]) ** 2).sum(-1)
    to = keep[d.argmin(1)]; v = px[m]; v[:, :3] = cols[to[inv.ravel()]]; px[m] = v
    return px

def body():
    px, o = down(body_src(), BODY_S); px = reoutline(px)
    if USE_FAM[0]: px = cap(px, 56)
    return place(px, o, BODY_S, BODY_ANCHOR)

def hips():
    """right-side hip positions in game units from the body anchor"""
    return {k: ((x - BODY_ANCHOR[0]) * BODY_S, (y - BODY_ANCHOR[1]) * BODY_S) for k, (x, y) in SOCKETS.items()}

def leg_geom():
    """the new leg table for the game: hip, foot, and the claw leg's ankle (right side, game units)"""
    H = hips(); out = {}
    for k, kind in (('f', 'claw'), ('m', 'spike'), ('r', 'spike')):
        L = LEG_SRC[kind]; hx, hy = H[k]
        length = math.hypot(L['foot'][0] - L['hip'][0], L['foot'][1] - L['hip'][1]) * LEG_S
        fx, fy = OLD_FEET[k]; d = math.hypot(fx - hx, fy - hy)
        out[k] = dict(hip=(hx, hy), foot=(hx + (fx - hx) / d * length, hy + (fy - hy) / d * length), kind=kind)
    return out

def leg_src(kind, side, target):
    """Gemini's left leg, mirrored for the right side, turned so hip to foot points along `target` (dx, dy)"""
    L = LEG_SRC[kind]; a = load('matriarch_legs.png')
    x0, y0, x1, y1 = L['box']; a = a[y0:y1, x0:x1].copy()
    hip = (L['hip'][0] - x0, L['hip'][1] - y0); foot = (L['foot'][0] - x0, L['foot'][1] - y0)
    ank = (L['ankle'][0] - x0, L['ankle'][1] - y0) if 'ankle' in L else None
    if side > 0:
        a = a[:, ::-1].copy(); W = a.shape[1]
        hip = (W - 1 - hip[0], hip[1]); foot = (W - 1 - foot[0], foot[1]); ank = ank and (W - 1 - ank[0], ank[1])
    src_a = math.atan2(foot[1] - hip[1], foot[0] - hip[0]); dst_a = math.atan2(target[1], target[0])
    rot = math.degrees(src_a - dst_a)                      # PIL turns counter-clockwise on screen
    im = Image.fromarray(a, 'RGBA')
    # pad generously around the hip, then turn about it
    R = int(math.hypot(*a.shape[:2])) + 4
    big = Image.new('RGBA', (2 * R, 2 * R)); big.paste(im, (R - int(hip[0]), R - int(hip[1])))
    big = big.rotate(rot, resample=Image.BICUBIC, center=(R, R))
    arr = np.array(big); arr[..., 3] = np.where(arr[..., 3] > 127, 255, 0)
    def turn(p):
        if p is None: return None
        dx, dy = p[0] - hip[0], p[1] - hip[1]; t = -math.radians(rot)
        return (R + dx * math.cos(t) - dy * math.sin(t), R + dx * math.sin(t) + dy * math.cos(t))
    return arr, (R, R), turn(foot), turn(ank)

def leg(k, side):
    G = leg_geom()[k]; hx, hy = G['hip']; fx, fy = G['foot']
    tgt = (side * (fx - hx), fy - hy)
    arr, hip, foot, ank = leg_src(G['kind'], side, tgt)
    px, o = down(arr, LEG_S); px = reoutline(px)
    return place(px, o, LEG_S, hip)

def front_ankle():
    G = leg_geom()['f']; hx, hy = G['hip']; fx, fy = G['foot']
    arr, hip, foot, ank = leg_src('claw', 1, (fx - hx, fy - hy))
    return ((ank[0] - hip[0]) * LEG_S, (ank[1] - hip[1]) * LEG_S)

def stump(side):
    """what is left of a front leg once it is shot off: the hip wheel and a torn stub of the first segment"""
    G = leg_geom()['f']; hx, hy = G['hip']; fx, fy = G['foot']
    arr, hip, foot, ank = leg_src('claw', side, (side * (fx - hx), fy - hy))
    y, x = np.mgrid[0:arr.shape[0], 0:arr.shape[1]]
    d = np.hypot(x - hip[0], y - hip[1]); Lpx = math.hypot(foot[0] - hip[0], foot[1] - hip[1])
    rng = np.random.default_rng(79 + (side > 0))
    jag = 0.30 + 0.04 * np.sin(np.arctan2(y - hip[1], x - hip[0]) * 23 + rng.uniform(0, 6))
    arr = arr.copy(); arr[d > Lpx * jag, 3] = 0
    px, o = down(arr, LEG_S)
    # the break bleeds
    solid = px[..., 3] > 0; edge = solid & grow(~solid)
    cx, cy = (hip[0] - o[0]) * LEG_S, (hip[1] - o[1]) * LEG_S
    yy, xx = np.mgrid[0:px.shape[0], 0:px.shape[1]]
    far = np.hypot(xx - cx, yy - cy) > Lpx * LEG_S * 0.22
    px[edge & far] = [150, 30, 44, 255]; px[grow(edge & far) & solid & ~edge & far] = [96, 16, 30, 255]
    px = reoutline(px)
    return place(px, o, LEG_S, hip)

def sac():
    a = load('matriarch_sac.png')
    s = SAC_W / a.shape[1]
    if USE_FAM[0]:   # dim the source, then snap, so the sac stays on the shared colours
        a = a.copy(); a[..., :3] = (a[..., :3] * 0.85).astype(np.uint8)
        px, o = down(a, s); px = reoutline(px)
    else:
        px, o = down(a, s); px = reoutline(px)
        lit = px[..., 3] > 0; px[lit, :3] = (px[lit, :3] * 0.85).astype(np.uint8)
    return px, s, o

# Art step 6 (Dec 7, audit: "Stage 2 drift clumps: beige popcorn, 33% on the ramps"): the egg scraps are now torn
# patches of the sac's own skin, each with a strap or veins and only one or two eggs (a whole one, a cracked one, a
# burst one), instead of a crop of the big egg clusters. Then onto the shared ramps, kept to the darker steps so they
# sit behind play (rule 8): flesh, the steel straps, bone for the eggs.
SCRAPS_E = [(225, 265, 415, 440), (680, 285, 850, 455), (1120, 420, 1300, 590), (355, 480, 475, 595)]
SCRAPS_C = [(0, 0, 250, 200), (990, 0, 1220, 130), (1120, 220, 1376, 340)]
def scrap_ramps(px, dim):
    """each pixel by its material, read from the source colour: cream egg -> bone's light steps (never pink: rule 6 keeps pink for enemy bullets), grey-blue strap or
    chain -> steel, the rest -> the deep flesh; inside each, the step nearest its lightness after dimming"""
    import sys as _s; _s.path.insert(0, os.path.join(ROOT, 'tools', 'art'))
    from onramps import R, oklab
    op = px[..., 3] > 0; c = px[op][:, :3].astype(float); lab = oklab(c); L, A, B = lab[:, 0], lab[:, 1], lab[:, 2]
    C = np.hypot(A, B)
    egg = (L > 0.5) & (C < 0.11) & (B > 0.012)
    steel = ~egg & (C < 0.045) & (A < 0.03)
    out = np.zeros_like(c)
    for m, ramp in ((egg, R['bone'][4:7]), (steel, R['steel'][:7]), (~egg & ~steel, R['flesh_deep'][:7])):
        if not m.any(): continue
        if m is egg:   # the eggs sit in a narrow band of light: spread their own shading over bone's three steps
            q = np.quantile(L[m], [0.3, 0.75]); out[m] = np.array(ramp, float)[np.searchsorted(q, L[m])]; continue
        pl = oklab(np.array(ramp, float))[:, 0]
        out[m] = np.array(ramp, float)[np.abs((L[m] * dim)[:, None] - pl[None]).argmin(1)]
    px = px.copy(); px[op, :3] = out.astype(np.uint8); return px

def scrap(box, egg=True):
    """a scrap torn from the sac: a ragged patch of skin with an egg or two, or a length of chain"""
    a = load('matriarch_sac.png'); x0, y0, x1, y1 = box; a = a[y0:y1, x0:x1].copy()
    if egg:
        H, W = a.shape[:2]; y, x = np.mgrid[0:H, 0:W]
        ang = np.arctan2(y - H / 2, x - W / 2)
        # a torn edge: a few big bites and many small teeth, so it reads as ripped skin, not a cut-out disc
        rr = 0.86 + 0.09 * np.sin(ang * 3 + x0 * 0.01) + 0.06 * np.sin(ang * 7 + y0) + 0.04 * np.sign(np.sin(ang * 23 + x0))
        a[((x - W / 2) / (W / 2)) ** 2 + ((y - H / 2) / (H / 2)) ** 2 > rr ** 2, 3] = 0
    else:
        r, g, b = [a[..., i].astype(int) for i in range(3)]
        a[(r > b + 25) & (r + g + b > 120), 3] = 0          # keep the steel chain, drop any skin behind it
    keep, USE_FAM[0] = USE_FAM[0], False
    try: px, o = down(a, 0.42 if egg else 0.36)
    finally: USE_FAM[0] = keep
    return reoutline(scrap_ramps(px, 0.9))

if __name__ == '__main__':
    import sys
    out = sys.argv[1] if len(sys.argv) > 1 else '/tmp'
    print('hips', hips()); print('legs', leg_geom()); print('ankle', front_ankle())
    for name, px in [('body', body()), ('leg_fR', leg('f', 1)), ('leg_mR', leg('m', 1)), ('leg_rR', leg('r', 1)), ('stump_R', stump(1)), ('sac', sac()[0])]:
        Image.fromarray(px, 'RGBA').save(os.path.join(out, 'g3_' + name + '.png')); print(name, px.shape)
