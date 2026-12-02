# Stage 4 backdrop: the graveyard heart. The hive's heart wall has swallowed a fleet: the game's own ships, broken and
# gone gunmetal, half buried in flesh walls down both edges, with smaller wrecks and debris drifting deeper down.
#   gy_far:   the deep floor of muscle fibre with small far wrecks (slow, opaque)
#   gy_near:  the flesh walls with the big wrecks grown into them, and tendrils over them (fast, transparent)
#   gy_glow:  the near wrecks' last lamps, flared additively on each heartbeat
#   python3 tools/art/steel/graveyard.py   (after the sprites in art/pixel exist)
import json, math, os
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT = os.path.join(ROOT, 'art', 'pixel')
W, H = 360, 640

def pnoise(w, h, cw, ch, seed):
    """value noise that tiles in both directions: a cw x ch lattice over a w x h image"""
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


PAL = np.array([(10, 2, 4), (22, 4, 8), (36, 6, 12), (54, 9, 17), (76, 14, 24), (102, 22, 33), (132, 34, 44), (164, 52, 60), (196, 84, 86), (226, 132, 124)], float)
BAY = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + 0.5) / 16
def poster(v):
    """a value field to the flesh palette, with a 4x4 ordered dither between steps: crisp pixel-art shading"""
    h, w = v.shape; b = np.tile(BAY, (h // 4 + 1, w // 4 + 1))[:h, :w]
    i = np.clip(np.floor(v * (len(PAL) - 1) + b * 0.85), 0, len(PAL) - 1).astype(int)
    return PAL[i]

METAL = np.array([(12, 14, 20), (30, 34, 44), (52, 58, 72), (80, 88, 104), (114, 124, 140), (156, 166, 180)], float)
AMB = np.array([(90, 40, 12), (200, 110, 30), (255, 200, 110)], float)

SPR = OUT + '/'
def ship_wreck(name, scale, ang, seed, cut=None, holes=0.0, flip=False):
    """one of the game's own ships, wrecked: turned, scaled, broken along a jagged line, holed, re-shaded in
    gunmetal with its graft flesh dried dark and its lamps dimmed. Returns rgb, body mask, lamp mask"""
    r = np.random.default_rng(seed)
    im = Image.open(SPR + name + '.png').convert('RGBA')
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    a = np.asarray(im).astype(float) / 255; h0, w0 = a.shape[:2]
    keep = np.ones((h0, w0), bool)
    yy, xx = np.mgrid[0:h0, 0:w0].astype(float)
    if cut is not None:
        # break the hull across its long axis at fraction cut[0], keeping the bow (cut[1]=1) or the stern (-1)
        jag = (pnoise(w0, h0, 6, 3, seed) - 0.5) * h0 * 0.12 + (pnoise(w0, h0, 17, 7, seed + 3) - 0.5) * h0 * 0.05
        line = h0 * cut[0] + jag + (xx - w0 / 2) * cut[2] if len(cut) > 2 else h0 * cut[0] + jag
        keep &= (yy < line) if cut[1] > 0 else (yy > line)
    if holes > 0:
        keep &= ~((pnoise(w0, h0, 7, 9, seed + 5) * 0.6 + pnoise(w0, h0, 19, 23, seed + 6) * 0.4) > 1 - holes)
    al = a[..., 3] * keep
    # scorched metal along every torn edge
    from PIL import ImageFilter
    km = Image.fromarray((keep * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(9))
    scorch = (np.asarray(km) < 128) & keep
    rgb = a[..., :3].copy()
    lum = rgb @ np.array([0.3, 0.55, 0.15])
    sat = rgb.max(-1) - rgb.min(-1)
    flesh = (rgb[..., 0] > rgb[..., 1] * 1.5) & (rgb[..., 0] > 0.3) & (sat > 0.2)
    amber = (rgb[..., 0] > 0.85) & (rgb[..., 1] > 0.55) & (rgb[..., 2] < 0.55) & ~flesh
    lum = np.where(scorch, lum * 0.45, lum)
    # pack into channels and turn/scale together
    pack = np.dstack([lum * al, flesh * al, amber * al, al])
    imgs = [Image.fromarray(pack[..., k].astype(np.float32), 'F') for k in range(4)]
    tw, th = max(2, int(w0 * scale)), max(2, int(h0 * scale))
    out = []
    for ch_ in imgs:
        ch_ = ch_.rotate(math.degrees(ang), resample=Image.BILINEAR, expand=True)
        ch_ = ch_.resize((max(2, int(ch_.width * scale)), max(2, int(ch_.height * scale))), Image.BOX)
        out.append(np.asarray(ch_))
    A = out[3]; body = A > 0.5; Ad = np.maximum(A, 1e-3)
    L = out[0] / Ad; FL = out[1] / Ad > 0.4; AM = out[2] / Ad > 0.35
    # outline and light: a dark rim on the lower right, a cut highlight on the upper left
    up = body & ~np.roll(body, 1, 0); lf = body & ~np.roll(body, 1, 1)
    dn = body & ~np.roll(body, -1, 0); rt = body & ~np.roll(body, -1, 1)
    v = np.clip(L * 1.15, 0, 1)
    v = np.where(up | lf, np.minimum(1, v + 0.3), v); v = np.where(dn | rt, v * 0.35, v)
    hh, ww = v.shape; bb = np.tile(BAY, (hh // 4 + 1, ww // 4 + 1))[:hh, :ww]
    rgb = METAL[np.clip(np.floor(v * (len(METAL) - 1) + bb * 0.8), 0, len(METAL) - 1).astype(int)]
    fi = np.clip(np.floor(1 + v * 4 + bb * 0.8), 1, 5).astype(int)
    rgb[FL & body] = PAL[fi][FL & body]
    rgb[AM & body] = AMB[0]
    return rgb, body, AM & body


def place(items, dim, seed0):
    """stamp wrecks into a vertically tiling 360 x 640 layer; returns colour, coverage, lamps, tendril mask and shade"""
    L = np.zeros((H, W, 3)); A = np.zeros((H, W), bool); LA = np.zeros((H, W), bool); TV = np.zeros((H, W)); TF = np.zeros((H, W), bool)
    for k, (nm, x, y, sc, ang, cut, holes, flip, tend) in enumerate(items):
        rgb, body, lamp = ship_wreck(nm, sc, ang, seed0 + k, cut, holes, flip)
        h, w = body.shape
        ys = (np.arange(h) + int(y) - h // 2) % H; x0 = int(x) - w // 2
        i0, i1 = max(0, -x0), min(w, W - x0)
        if i1 <= i0: continue
        for j in range(h):
            m = body[j, i0:i1]; row = L[ys[j], x0 + i0:x0 + i1]; row[m] = rgb[j, i0:i1][m] * dim
            A[ys[j], x0 + i0:x0 + i1] |= m; LA[ys[j], x0 + i0:x0 + i1] |= lamp[j, i0:i1]
        # flesh tendrils grown across the hull, reaching out of the wall
        r = np.random.default_rng(900 + k)
        gy, gx = np.mgrid[0:h, 0:w].astype(float)
        for t in range(tend):
            a0 = r.random() * math.pi; o = (r.random() - 0.5) * min(w, h) * 0.7
            d = (gx - w / 2) * math.cos(a0) + (gy - h / 2) * math.sin(a0) - o + 3 * np.sin(((gy - h / 2) * math.cos(a0) - (gx - w / 2) * math.sin(a0)) / 6 + t)
            tm = (np.abs(d) < 1.8 + 1.0 * np.sin(t + gx / 9)) & body
            tm |= np.roll(tm, 1, 1) & body
            for j in range(h):
                m = tm[j, i0:i1]; TF[ys[j], x0 + i0:x0 + i1] |= m
                vr = TV[ys[j], x0 + i0:x0 + i1]; vr[m] = (0.5 - 0.18 * d[j, i0:i1] / 2)[m]
    return L, A, LA, TF, TV

def build():
    yy, xx = np.mgrid[0:H, 0:W].astype(float)
    warp = fbm(W, H, 3, 6, 43, 3) * 26
    fib = np.sin(xx * 0.32 + yy * 0.12 + warp) * 0.5 + 0.5          # muscle fibres running on a slant
    farv = 0.07 + 0.13 * fbm(W, H, 5, 9, 41, 4) + 0.06 * fib
    #       sprite            x    y    scale angle  cut                 holes flip tendrils
    near = [('st_bg_cap_bow',  48, 110, 0.70,  -40, None,               0.0, False, 3),
            ('st_ship',       300, 215, 0.95,   58, (0.62, 1),          0.10, False, 2),
            ('st_hb_hull',     40, 340, 0.36,  -70, (0.55, 1, 0.3),     0.12, False, 3),
            ('st_carrier',    372, 470, 0.27,  -18, (0.40, 1, -0.2),    0.10, True,  4),
            ('st_wing',        52, 565, 1.05,  -35, None,               0.18, True,  2),
            ('st_bg_cap_stern',336, 625, 0.55,  30, None,               0.0, False, 2)]
    far = [('st_ship',  140,  40, 0.55,  140, (0.5, -1), 0.0, False, 0),
           ('st_wing',  250, 120, 0.60,  -20, None, 0.15, False, 0),
           ('st_tur_base', 175, 200, 0.30, 0, None, 0.25, False, 0),
           ('st_hb_gpod', 110, 270, 0.36, 35, None, 0.1, False, 0),
           ('st_hb_gun', 255, 305, 0.45, 70, None, 0.0, False, 0),
           ('st_rival', 200, 385, 0.60, -150, (0.55, 1), 0.0, False, 0),
           ('st_plate0', 120, 440, 0.8, 20, None, 0.0, False, 0),
           ('st_plate2', 250, 560, 0.8, -40, None, 0.0, False, 0),
           ('st_ws_tur', 150, 520, 0.45, 120, None, 0.0, False, 0),
           ('st_ship',  220, 610, 0.50, -70, (0.6, -1), 0.0, True, 0),
           ('st_hb_shut', 100, 620, 0.36, 80, None, 0.15, False, 0)]
    NL, NA, NLA, NTF, NTV = place(near, 1.0, 300)
    FL, FA, FLA, _, _ = place(far, 0.55, 300 + len(near))
    # far: the floor and its small wrecks, lamps baked in dim
    far_im = poster(np.clip(farv, 0, 1)); far_im[FA] = FL[FA]; far_im[FLA] = AMB[0] * 0.7
    # near: flesh walls down both edges that close back over the outer ends of the big wrecks
    wl = fbm(W, H, 8, 14, 51, 4); edge = np.minimum(xx, W - 1 - xx)
    depth = 24 + 26 * wl
    wall = edge < depth
    wv = 0.16 + 0.3 * np.clip(edge / depth, 0, 1) ** 2 + 0.16 * wl
    wallimg = poster(np.clip(wv, 0, 1))
    near_im = np.zeros((H, W, 3)); alpha = np.zeros((H, W), bool)
    near_im[wall] = wallimg[wall]; alpha |= wall
    near_im[NA] = NL[NA]; alpha |= NA
    over = wall & (edge < depth * 0.55); near_im[over] = wallimg[over]
    lip = (wall & ~(np.roll(wall, 2, 1) & np.roll(wall, -2, 1))) | (over & NA & ~(np.roll(over, 1, 1) & np.roll(over, -1, 1)))
    near_im[lip] = PAL[7]
    tf = NTF & ~over; tend = poster(np.clip(NTV, 0, 1)); near_im[tf] = tend[tf]
    lm = NLA & ~over & ~tf
    near_im[lm] = AMB[1]
    glow = np.zeros((H, W, 4)); glow[lm, :3] = AMB[2]; glow[lm, 3] = 255
    # each lamp gets a small halo so the flare reads at speed
    from PIL import ImageFilter
    halo = np.asarray(Image.fromarray(lm.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.2))).astype(float) / 255
    hm = (halo > 0.05) & ~lm & alpha & ~over
    glow[hm, :3] = AMB[1]; glow[hm, 3] = np.clip(halo[hm] * 400, 0, 160)
    def save(a, nm, rgba=False):
        im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA' if rgba else 'RGB').convert('RGBA')
        im.resize((W * 2, H * 2), Image.NEAREST).save(os.path.join(OUT, nm + '.png'))
    save(far_im, 'gy_far')
    save(np.dstack([near_im, alpha * 255]), 'gy_near', True)
    save(glow, 'gy_glow', True)
    mp = os.path.join(OUT, 'manifest.json'); man = json.load(open(mp))
    for k in ('gy_far', 'gy_near', 'gy_glow'): man[k] = {'w': W, 'h': H}
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
    print('graveyard tiles written')

if __name__ == '__main__': build()
