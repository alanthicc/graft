"""Dec 13 (Pat: "if we're going to experiment with an enemy we may as well get it all right and dial in the process"):
the modular bio gunship, cut into the layers the game moves on its own. Called from bio_export.py (gunship(put)), so
rerunning that keeps these; also runs alone (python3 tools/art/fx/bio_gunship.py) and patches the manifest.

Sources: art/gen/bioarmour/modgunship/ (hull.png, flesh.png, pod_shut.png, pod_open.png, plates.npy, layout.json),
cut from Pat's two Gemini pictures (bio_modgunship_gemini_v1.png, bio_modgunship_flesh_gemini_v1.png) by
tools/art/fx/bio_modgunship/cut.py and flesh.py. Rendered look (rule 7 relaxed); rule 1 holds (one art pixel =
2 screen pixels, spr(k, x, y, 1); the turrets turn by frames made here at art size, never by free rotation).

Layers, all 114 x 160 on one origin unless noted:
  bio_mg       the whole hull, amber painted down to a dim groove (the game draws the light; see 11a6-bio-gunship.js)
  bio_mg_B     what stays when every plate is off: outline, cloth roots, engines, sockets, the face's frame
  bio_mg_F     the flesh under the plates (wine muscle, bone ribs, amber dimmed the same way)
  bio_mg_pN    one shell plate each, with the seams next to it, in the order they come off (lowest first)
  bio_mg_L     the light mask: where the amber runs (core, veins, ports), drawn additively, pulsing
  bio_mg_c0..3 the cloth tails waving (rows shifted sideways a whole pixel at a time, more toward the tips)
  bio_mg_t{s,o}k0..6  a turret shut / open, turned -30..+30 degrees in 10s, 60 x 60, pivot at the centre
Writes src/game/11a5b-bio-gunship-data.js (MG_DATA: plates, sockets, turret muzzles per frame, ports, core,
engines) for the game code.
"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT = os.path.join(ROOT, 'art', 'pixel'); SRC = os.path.join(ROOT, 'art', 'gen', 'bioarmour', 'modgunship')
INK = np.array([12, 14, 18, 255], np.uint8)

def hsv(a):
    f = a[..., :3].astype(float) / 255; r, g, b = f[..., 0], f[..., 1], f[..., 2]
    mx, mn = f.max(-1), f.min(-1); d = np.maximum(mx - mn, 1e-4)
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return h, d / np.maximum(mx, 1e-4), mx

def ambermask(a):
    """amber light only: orange-gold hue, strongly saturated and bright (the wine muscle highlights stay out)"""
    h, s, v = hsv(a)
    return (h > 22) & (h < 56) & (s > 0.55) & (v > 0.62) & (a[..., 3] > 0)

def dim(a, m):
    """paint amber down to an unlit groove: dark wine (Dec 13, Pat: no orange on the flesh), keeping the pixel's shading"""
    o = a.copy(); f = a[..., :3].astype(float)
    lum = f.mean(-1, keepdims=True) / 255
    o[m, :3] = np.clip(np.array([70, 16, 24]) * (0.55 + 0.6 * lum[m]), 0, 255).astype(np.uint8)
    return o

def wine(a, keep=None, hue=(8, 60), sat=0.4):
    """Dec 13 (Pat: "get rid of those orange highlights on the flesh"): orange and red-orange flesh pixels (strong
    colour, so bone stays out) go to the wine hue at the same brightness; `keep` (the amber lights) is left alone"""
    h, s, v = hsv(a); m = (h >= hue[0]) & (h < hue[1]) & (s > sat) & (a[..., 3] > 0)
    if keep is not None: m &= ~keep
    o = a.copy(); hw = 352 / 60.0; sw = np.clip(s[m] * 0.95, 0.5, 0.82); vw = v[m]
    i = np.floor(hw) % 6; fr = hw - np.floor(hw); P = vw * (1 - sw); Q = vw * (1 - sw * fr); T = vw * (1 - sw * (1 - fr))
    rgb = {0: (vw, T, P), 1: (Q, vw, P), 2: (P, vw, T), 3: (P, Q, vw), 4: (T, P, vw), 5: (vw, P, Q)}[int(i)]
    o[m, :3] = np.clip(np.stack(rgb, -1) * 255 + 0.5, 0, 255).astype(np.uint8)
    return o

def outline(a):
    A = a[..., 3] > 127; ring = nd.binary_dilation(A) & ~A; o = a.copy(); o[ring] = INK; return o

def turned(p, pivot, deg, size=60):
    """turn a turret at art size: 4x nearest, rotate smooth, back down, hard alpha, new ink outline. Pivot -> centre."""
    k = 4; P = Image.fromarray(p, 'RGBA'); big = P.resize((P.width * k, P.height * k), Image.NEAREST)
    can = Image.new('RGBA', (size * k, size * k)); c = size * k // 2
    can.alpha_composite(big, (int(round(c - pivot[0] * k)), int(round(c - pivot[1] * k))))
    f = np.asarray(can).astype(float) / 255; f[..., :3] *= f[..., 3:]
    r = np.stack([np.asarray(Image.fromarray((f[..., i] * 255).astype(np.uint8)).rotate(deg, Image.BICUBIC)).astype(float) / 255 for i in range(4)], -1)
    sm = r.reshape(size, k, size, k, 4).mean((1, 3)); al = sm[..., 3]
    o = np.zeros((size, size, 4), np.uint8); m = al > 0.45
    o[m, :3] = np.clip(sm[m, :3] / np.maximum(al[m, None], 1e-3) * 255, 0, 255); o[m, 3] = 255
    # the old outline smears into a grey rim when it turns: pull rim pixels that went dark back to ink
    edge = m & ~nd.binary_erosion(m); dk = edge & (o[..., :3].astype(int).sum(-1) < 150); o[dk] = INK
    return outline(o)

def gunship(put):
    hull = np.asarray(Image.open(f'{SRC}/hull.png').convert('RGBA')).copy()
    fl = np.asarray(Image.open(f'{SRC}/flesh.png').convert('RGBA')).copy()
    lab = np.load(f'{SRC}/plates.npy'); L = json.load(open(f'{SRC}/layout.json'))
    H, W = hull.shape[:2]; A = hull[..., 3] > 127
    f = hull[..., :3].astype(float) / 255; lum = f.mean(-1)
    # --- cloth: the neutral dark rags over the spine, top 30%; body = the hull without the rags, holes filled
    top = np.zeros((H, W), bool); top[:int(H * 0.3)] = True
    cloth = top & A & (np.abs(f[..., 0] - f[..., 2]) < 0.12) & (lum < 0.5) & (lum > 0.08)
    cloth = nd.binary_opening(cloth, np.ones((2, 2))) | (cloth & nd.binary_dilation(nd.binary_opening(cloth, np.ones((2, 2)))))
    body = nd.binary_closing(A & ~cloth, np.ones((5, 5)), iterations=2); body = nd.binary_fill_holes(body) & A
    ys = np.nonzero(cloth)[0]; ytop, yroot = ys.min(), np.percentile(ys, 92)
    tailw = np.clip((yroot - np.arange(H)) / max(1, yroot - ytop), 0, 1)   # 0 at the root, 1 at the tips
    tails = cloth & (tailw[:, None] > 0.2)
    # --- amber: hull and flesh lights, dimmed in the sprites; the light mask is their union
    am_h, am_f = ambermask(hull), ambermask(fl)
    # the light runs in the hull's veins (specks under 4 px dropped) and in the flesh's three port rings
    lh, nh = nd.label(am_h); szh = nd.sum(np.ones_like(lh), lh, range(nh + 1)); vein = am_h & (szh[lh] >= 4)
    yy0, xx0 = np.mgrid[0:H, 0:W]; portz = np.zeros((H, W), bool)
    for py in (92.6, 104.4, 116.4): portz |= np.hypot(xx0 - 56.6, yy0 - py) < 4.5
    light = (vein | (am_f & portz)) & A
    # --- the flesh layer: the rags' area stays rag (inside the body) or empty (outside); the pink under them goes wine
    F = fl.copy()
    hF, sF, vF = hsv(F); pinkish = top & ((hF > 300) | (hF < 12)) & (vF > 0.55) & (sF < 0.6)
    F[pinkish, :3] = (F[pinkish, :3] * np.array([0.42, 0.22, 0.25])).astype(np.uint8)
    F[cloth & body] = hull[cloth & body]; F[cloth & ~body] = 0
    F = wine(dim(F, am_f), light)
    hull_d = wine(dim(hull, am_h), light)
    base_whole = hull_d.copy(); base_whole[tails & ~body] = 0
    put('bio_mg', base_whole); put('bio_mg_F', F)
    # --- plates: pale regions between seams; seams go to the nearest plate (within 3 px), never the outline, rags,
    # engines or anything far from a plate. Peel order: lowest first, a little shuffled (seeded).
    ring = A & ~nd.binary_erosion(A)
    h_, s_, v_ = hsv(hull); eng = (hull[..., 2].astype(int) > hull[..., 0].astype(int) + 8) & (v_ > 0.6) & A & (np.arange(H)[:, None] < 30)
    eng = nd.binary_dilation(eng, iterations=1) & A
    keep = sorted(int(i) for i in np.unique(lab) if i > 0 and (lab == i).sum() >= 12)
    pl = np.where(np.isin(lab, keep), lab, 0)
    dist, idx = nd.distance_transform_edt(pl == 0, return_indices=True)
    own = pl[idx[0], idx[1]]; own[(dist > 3) | ~A | ring | cloth | eng] = 0
    rng = np.random.default_rng(7)
    cy = {k: np.nonzero(own == k)[0].mean() for k in keep if (own == k).any()}
    order = sorted(cy, key=lambda k: -cy[k] + rng.normal(0, 12))
    B = hull_d.copy(); B[own > 0] = 0; B[tails & ~body] = 0
    put('bio_mg_B', B)
    plates = []
    for i, k in enumerate(order):
        m = own == k; q = np.zeros_like(hull_d); q[m] = hull_d[m]
        yy, xx = np.nonzero(m); put(f'bio_mg_p{i}', q); plates.append([f'bio_mg_p{i}', int(round(xx.mean())), int(round(yy.mean()))])
    # --- the light mask: the original amber colours, so the glow keeps their gold-to-orange shading
    Lm = np.zeros_like(hull); src = np.where(am_h[..., None], hull, fl); Lm[light] = src[light]
    put('bio_mg_L', Lm)
    # --- cloth tails: whole-pixel sideways shifts per row, growing toward the tips, a wave running up them
    for j in range(4):
        c = np.zeros_like(hull); ph = j * np.pi / 2
        for y in range(H):
            row = np.nonzero(tails[y])[0]
            if not len(row): continue
            dx = int(round(2.2 * tailw[y] ** 1.4 * np.sin(ph - y * 0.33)))
            for x in row:
                if 0 <= x + dx < W: c[y, x + dx] = hull[y, x]
        put(f'bio_mg_c{j}', c)
    # --- features for the game code (art pixels on bio_mg)
    def blob(m, near, r):
        yy, xx = np.nonzero(m); d = np.hypot(xx - near[0], yy - near[1]); s = d < r
        return [round(float(xx[s].mean()), 1), round(float(yy[s].mean()), 1)] if s.any() else list(near)
    core = blob(am_h & (lum > 0.6), (58, 77), 6)
    ports = [blob(am_f, (56.5, y), 3.5) for y in (93, 104.5, 116.5)]
    lab_e, n = nd.label(eng); engines = sorted([[round(float(np.nonzero(lab_e == i)[1].mean()), 1), float(np.nonzero(lab_e == i)[0].min())] for i in range(1, n + 1) if (lab_e == i).sum() > 20])
    # --- turrets: shut and open, turned -30..+30 degrees (PIL: positive = counter-clockwise on screen, which swings a
    # down-pointing barrel toward screen-right). muz holds each frame's muzzle, so the game fires from the real tip.
    muz = {}
    for st, fn, mz in (('s', 'pod_shut', (13.5, 39.5)), ('o', 'pod_open', (15.5, 42.5))):
        p = np.asarray(Image.open(f'{SRC}/{fn}.png').convert('RGBA')).copy(); pv = L['pivots'][0 if st == 's' else 1]
        am_p = ambermask(p); pd = dim(p, am_p)
        muz[st] = []
        for k, d in enumerate(range(-30, 31, 10)):
            put(f'bio_mg_t{st}k{k}', turned(pd, pv, d))
            g = np.zeros_like(p); g[am_p] = p[am_p]; tg = turned(g, pv, d); tg[tg[..., :3].astype(int).sum(-1) < 200] = 0
            put(f'bio_mg_t{st}k{k}_L', tg)
            a = np.radians(d); vx, vy = mz[0] - pv[0], mz[1] - pv[1]
            # PIL rotates counter-clockwise on screen: in y-down pixels that is x' = x cos + y sin, y' = -x sin + y cos
            muz[st].append([round(vx * np.cos(a) + vy * np.sin(a), 1), round(-vx * np.sin(a) + vy * np.cos(a), 1)])
    # soft glow points along the veins: the centre of the light in each 5 x 5 cell that holds some (the game puts a
    # small soft glow on each, so the veins read as light, not as orange lines)
    gpts = []
    for y0 in range(0, H, 5):
        for x0 in range(0, W, 5):
            yy, xx = np.nonzero(light[y0:y0 + 5, x0:x0 + 5])
            if len(yy) >= 3: gpts.append([round(float(xx.mean() + x0), 1), round(float(yy.mean() + y0), 1)])
    data = {'plates': plates, 'glow': gpts, 'sockets': [[round(x, 1), round(y, 1)] for x, y in L['sockets']], 'muz': muz,
            'core': core, 'ports': ports, 'engines': engines, 'w': W, 'h': H}
    js = ['// generated by tools/art/fx/bio_gunship.py: the modular bio gunship\'s layers and points, in bio_mg art pixels',
          '// (114 x 160, centre 57, 80). plates = [key, cx, cy] in the order they come off; sockets = turret pivots;',
          '// muz[s|o][k] = the muzzle from the turret pivot in frame k (-30..+30 degrees); ports = the three irises.',
          'const MG_DATA = ' + json.dumps(data, separators=(',', ':')) + ';']
    open(os.path.join(ROOT, 'src', 'game', '11a5b-bio-gunship-data.js'), 'w').write('\n'.join(js) + '\n')
    return data

if __name__ == '__main__':
    mp = os.path.join(OUT, 'manifest.json'); man = json.load(open(mp))
    for k in [k for k in man if k.startswith('bio_mg')]: del man[k]
    def put(name, a):
        im = Image.fromarray(np.ascontiguousarray(a).astype(np.uint8), 'RGBA'); im.save(os.path.join(OUT, name + '.png'), optimize=True)
        man[name] = {'w': float(im.width), 'h': float(im.height), 'px': 0.0, 'py': 0.0}
    d = gunship(put)
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
    print('plates', len(d['plates']), 'core', d['core'], 'ports', d['ports'], 'engines', d['engines'], 'muz', d['muz'])
