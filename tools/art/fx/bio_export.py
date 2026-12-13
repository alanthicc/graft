"""Dec 12 (Pat, "2": put the bio-armour family in a Stage 2 test build). Exports the five bio-armour sprites into
art/pixel for the test-only stage (11a2-bioarmour.js). Sources: art/gen/bioarmour/*.png, cut from Pat's Gemini pictures
by tools/art/fx/bioarmour/cut*.py (rendered look, rule 7 relaxed as a trial: thousands of colours; rule 1 holds: one
art pixel = 2 screen pixels, spr(k, x, y, 1)).
  bio_pod    seed pod (swarm / bursting mine)        bio_r4    spearhead regular
  bio_r5     split shell heavy                       bio_r1    round 1 midboss
  bio_b4     end boss body with its four gun clusters and both cannon arms cut out (bio_b4_TL/BL/TR/BR, _AL/_AR are
             the parts, drawn on top at the same origin while they live); torn edges darkened so a lost part reads as
             a wound. *_glow = the amber lights alone (no shadows: Stage 2 is in orbit).
  bio_r5_L/_R/_S/_F  the split shell in layers for its opening (Dec 12, Pat: halves slide apart to fire, then shut):
             left and right shell halves, the spine (face + cannon), and the flesh layer under them, cut from Pat's
             Gemini flesh picture (bioarmour_round5_flesh_gemini_v1.png; its spine sits exactly on the closed one).
             All 130 x 98 on the same origin as bio_r5; each has its own _glow.
Usage: python3 tools/art/fx/bio_export.py
"""
import json, os
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT = os.path.join(ROOT, 'art', 'pixel'); SRC = os.path.join(ROOT, 'art', 'gen', 'bioarmour')

def amber(a):
    f = a[..., :3].astype(float) / 255
    return ((f[..., 0] - f[..., 2]) > 0.27) & (f[..., 0] > 0.55) & (f[..., 1] < 0.75) & (a[..., 3] > 0)

def main():
    mp = os.path.join(OUT, 'manifest.json'); man = json.load(open(mp))
    # backgrounds made by their own cutters stay: bio_far (tools/art/fx/s2_far_cut.py), planet steps bio_pl_* (tools/art/blender/planet/post_seq.py),
    # tether/satellites/debris bio_teth, bio_sat*, bio_deb* (tools/art/fx/s2_layers_cut.py). Dec 13, this sweep had dropped bio_far
    KEEP = ('bio_far', 'bio_planet', 'bio_pl_', 'bio_teth', 'bio_sat', 'bio_deb', 'bio_os_')
    for k in [k for k in man if k.startswith('bio_') and not k.startswith(KEEP)]: del man[k]
    def put(name, a):
        im = Image.fromarray(a, 'RGBA'); im.save(os.path.join(OUT, name + '.png'), optimize=True)
        man[name] = {'w': float(im.width), 'h': float(im.height), 'px': 0.0, 'py': 0.0}
    def extras(name, a):
        g = np.zeros_like(a); m = amber(a); g[m] = a[m]; put(name + '_glow', g)
    for k, f in [('bio_pod', 'pod_s'), ('bio_r4', 'r4_s'), ('bio_r5', 'r5_s'), ('bio_r1', 'bio_l')]:
        a = np.asarray(Image.open(f'{SRC}/{f}.png').convert('RGBA')).copy(); put(k, a); extras(k, a)
    shell_parts(put, extras)
    # Dec 12 (Pat: "Wow! Yes batch it"): the spearhead's bank frames, rendered in Blender from a raised model painted
    # with its Gemini picture (tools/art/blender/spear_*.py), -30..+30 degrees in 10s, same 98 x 168 as bio_r4
    for i, d in enumerate([-30, -20, -10, 0, 10, 20, 30]):
        a = np.asarray(Image.open(f'{SRC}/r4bank/px_{d:+03d}.png').convert('RGBA')).copy(); put(f'bio_r4_k{i}', a); extras(f'bio_r4_k{i}', a)
    # Dec 12: the seed pod's bank frames, -30..+30 degrees in 10s, 57 x 78 (body 56 wide; the union box is 1 px
    # narrower than today's 58 x 78 pod_s, the outline clips one side — centred, so it does not shift the hitbox)
    for i, d in enumerate([-30, -20, -10, 0, 10, 20, 30]):
        a = np.asarray(Image.open(f'{SRC}/podbank/px_{d:+03d}.png').convert('RGBA')).copy(); put(f'bio_pod_k{i}', a); extras(f'bio_pod_k{i}', a)
    # Dec 12: the Bone Warden's bank frames, -15..+15 degrees in 5s, 178 x 233 (body 176 wide; 1 px taller than
    # today's 178 x 232 bio_l, the banked crest runs a pixel higher — same origin, gun points still line up)
    for i, d in enumerate([-15, -10, -5, 0, 5, 10, 15]):
        a = np.asarray(Image.open(f'{SRC}/r1bank/px_{d:+03d}.png').convert('RGBA')).copy(); put(f'bio_r1_k{i}', a); extras(f'bio_r1_k{i}', a)
    # Dec 12 (Pat's three new family members, Gemini pictures cleaned and keyed by tools/art/fx/bio_fam/, Blender bank
    # frames by tools/art/blender/bank_frames.py): fast fighter 82 x 86 (-30..+30), laser carrier 94 x 209 (-30..+30),
    # hive carrier 152 x 142 (-10, 0, +10)
    for i, d in enumerate([-30, -20, -10, 0, 10, 20, 30]):
        for k, f in (('bio_ff', 'fighterbank/ff'), ('bio_lc', 'laserbank/lc')):
            a = np.asarray(Image.open(f'{SRC}/{f}_b{d:+03d}.png').convert('RGBA')).copy(); put(f'{k}_k{i}', a); extras(f'{k}_k{i}', a)
    for i, d in enumerate([-10, 0, 10]):
        a = np.asarray(Image.open(f'{SRC}/hivebank/hc_b{d:+03d}.png').convert('RGBA')).copy(); put(f'bio_hc_k{i}', a); extras(f'bio_hc_k{i}', a)
    # the boss: 242 x 331
    im = np.asarray(Image.open(f'{SRC}/b4_s.png').convert('RGBA')).copy()
    H, W = im.shape[:2]; A = im[..., 3] > 0; yy, xx = np.mgrid[0:H, 0:W]
    def edge(y, side): r = np.where(A[y])[0]; return r[0] if side < 0 else r[-1]
    def cluster(y0, y1, side):   # what sticks out past the hull's own outline (interpolated over the cluster's rows)
        e0, e1 = edge(y0, side), edge(y1, side); m = np.zeros((H, W), bool)
        for y in range(y0, y1):
            e = e0 + (e1 - e0) * (y - y0) / (y1 - y0); m[y] = (xx[y] < e) if side < 0 else (xx[y] > e)
        return m & A
    rng = np.random.default_rng(7); jag = 250 + rng.integers(-4, 5, W)   # a ragged break across the arm
    def seg(ax, ay, bx, by, r):
        px, py = xx - ax, yy - ay; dx, dy = bx - ax, by - ay; t = np.clip((px * dx + py * dy) / (dx * dx + dy * dy), 0, 1)
        return (np.hypot(px - t * dx, py - t * dy) < r) & A & (yy >= jag[None, :])
    parts = {'TL': cluster(126, 162, -1), 'BL': cluster(176, 214, -1), 'TR': cluster(126, 162, 1), 'BR': cluster(176, 214, 1),
             'AL': seg(47, 250, 38, 331, 24), 'AR': seg(195, 250, 204, 331, 24)}
    body = im.copy(); gone = np.zeros((H, W), bool)
    for m in parts.values(): body[m] = 0; gone |= m
    # torn edges: body pixels next to a cut-out part go to dark charred flesh, two pixels deep
    near = np.zeros((H, W), bool)
    for dy in (-2, -1, 0, 1, 2):
        for dx in (-2, -1, 0, 1, 2): near |= np.roll(np.roll(gone, dy, 0), dx, 1)
    rim = near & ~gone & (body[..., 3] > 0)
    body[rim, :3] = (body[rim, :3] * np.array([0.32, 0.18, 0.2])).astype(np.uint8)
    put('bio_b4', body); extras('bio_b4', im)
    for k, m in parts.items():
        p = np.zeros_like(im); p[m] = im[m]; put('bio_b4_' + k, p)
    # Dec 13: the modular bio gunship's layers (tools/art/fx/bio_gunship.py), so a rerun here keeps them
    import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from bio_gunship import gunship
    gunship(lambda name, a: put(name, np.ascontiguousarray(a).astype(np.uint8)))
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
    print({k: (man[k]['w'], man[k]['h']) for k in man if k.startswith('bio_') and '_' not in k[4:]})

def shell_plates(p, k, minsz=30, maxsz=300):
    """Cut a shell half into plates along its dark seams (pixels darker than their 9 px median, or plain dark), split
    any plate over maxsz pixels across its long axis, give seam pixels to the nearest plate. Returns
    [(cx, cy, rgba)] ordered lowest first (with a little seeded jitter so it doesn't peel in rows)."""
    from scipy import ndimage as nd
    a = p.astype(float); A = a[..., 3] > 0; L = (0.3 * a[..., 0] + 0.59 * a[..., 1] + 0.11 * a[..., 2]) / 255
    med = nd.median_filter(L, size=9); seam = A & ((L < med - 0.06) | (L < 0.3))
    lab, n = nd.label(A & ~seam); sz = nd.sum(np.ones_like(lab), lab, range(1, n + 1))
    keep = np.zeros(n + 1, bool); keep[1:] = sz >= minsz; lab[~keep[lab]] = 0
    nl = lab.max() + 1
    for i in range(1, lab.max() + 1):
        m = lab == i; s = m.sum()
        if s <= maxsz: continue
        ys, xs = np.nonzero(m); P = np.stack([xs, ys], 1).astype(float); c = P.mean(0)
        t = (P - c) @ np.linalg.svd(P - c, full_matrices=False)[2][0]; qs = np.quantile(t, np.linspace(0, 1, int(np.ceil(s / maxsz)) + 1))
        for j in range(1, len(qs) - 1): sel = t >= qs[j]; lab[ys[sel], xs[sel]] = nl; nl += 1
    idx = nd.distance_transform_edt(lab == 0, return_distances=False, return_indices=True)
    full = lab[idx[0], idx[1]]; full[~A] = 0
    rng = np.random.default_rng(3 if k == 'L' else 4); out = []
    for i in np.unique(full[full > 0]):
        m = full == i; ys, xs = np.nonzero(m); q = np.zeros_like(p); q[m] = p[m]
        out.append((int(round(xs.mean())), int(round(ys.mean())), q, ys.mean() + rng.uniform(-8, 8)))
    out.sort(key=lambda o: -o[3])
    return [(cx, cy, q) for cx, cy, q, _ in out]

def shell_parts(put, extras):
    from PIL import ImageFilter
    from scipy.ndimage import uniform_filter1d, binary_erosion
    a = np.asarray(Image.open(f'{SRC}/r5_s.png').convert('RGBA')).copy(); H, W = a.shape[:2]; A = a[..., 3] > 0
    L = a[..., :3].mean(-1) + (~A) * 999
    def seam(x0, x1):   # the dark crevice between a half and the spine, row by row, smoothed
        s = np.array([x0 + np.argmin(L[y, x0:x1]) for y in range(H)], float)
        return np.round(uniform_filter1d(s, 9, mode='nearest')).astype(int)
    sl, sr = seam(52, 61), seam(70, 79); xx = np.arange(W)[None, :].repeat(H, 0); yy = np.arange(H)[:, None].repeat(W, 1)
    left = A & (xx < sl[:, None]); right = A & (xx > sr[:, None]); spine = A & ~left & ~right
    plates = {}
    for k, m in (('L', left), ('R', right), ('S', spine)):
        p = np.zeros_like(a); p[m] = a[m]
        if k != 'S':   # the shell's own thickness on the edge that lifts off the spine: a dark lip
            e = m & ~binary_erosion(m, np.ones((1, 3), bool)) & (np.abs(xx - W / 2) < 22)
            p[e, :3] = (p[e, :3] * 0.45).astype(np.uint8)
        put('bio_r5_' + k, p); extras('bio_r5_' + k, p)
        if k != 'S': plates[k] = shell_plates(p, k)
    # Dec 12 (Pat: "platelets that ablate off, broken along the seams of the shell. Like little puzzle pieces"): each
    # half is cut into its own shell plates along the dark seams already drawn in it; they come off one by one as the
    # half takes damage, lowest first (the player shoots from below). Written to src/game/11a3-bio-plates.js.
    js = ['// generated by tools/art/fx/bio_export.py: the split shell halves cut into plates along their seams.',
          '// SHELL_PLATES[side] = [[key, cx, cy], ...] in the order they come off (cx, cy = centre in bio_r5 pixels).',
          'const SHELL_PLATES = ' + json.dumps({k: [[f'bio_r5_{k}p{i}', cx, cy] for i, (cx, cy, q) in enumerate(v)] for k, v in plates.items()}, separators=(',', ':')) + ';']
    for k, v in plates.items():
        for i, (cx, cy, q) in enumerate(v): put(f'bio_r5_{k}p{i}', q)
    open(os.path.join(ROOT, 'src', 'game', '11a3-bio-plates.js'), 'w').write('\n'.join(js) + '\n')
    # the flesh layer: same magenta key and crop as the closed picture (x 51-972, y 176-867), 128 x 96 inside the
    # 1 px outline, light amber repaint like the cutter, then its own ink outline
    src = np.array(Image.open(f'{SRC}/bioarmour_round5_flesh_gemini_v1.png').convert('RGB')).astype(np.float32) / 255
    mg = np.clip((np.minimum(src[..., 0], src[..., 2]) - src[..., 1] - 0.25) / 0.45, 0, 1); al = 1 - mg
    lim = np.minimum(src[..., 0], src[..., 2]); ex = np.clip(lim - src[..., 1] - 0.08, 0, None)
    src[..., 0] -= ex * 0.9; src[..., 2] -= ex * 0.9
    src, al = src[176:868, 51:973], al[176:868, 51:973]; WA, HA = 128, 96
    r, g, b = src[..., 0], src[..., 1], src[..., 2]
    # Dec 12 (Pat: "reduce the orange look when the shell enemy spreads open"): amber is the orbs and the veins only,
    # by hue (24-55 deg), strong saturation and brightness; the reddish highlights on the muscle stay wine
    mx, mn = src.max(-1), src.min(-1); dd = np.maximum(mx - mn, 1e-4); sat = dd / np.maximum(mx, 1e-4)
    hue = np.where(mx == r, ((g - b) / dd) % 6, np.where(mx == g, (b - r) / dd + 2, (r - g) / dd + 4)) * 60
    amb = ((hue > 24) & (hue < 55) & (sat > 0.5) & (mx > 0.62)).astype(np.float32) * al
    def rs(x, f): return np.array(Image.fromarray(x).resize((WA, HA), f)).astype(np.float32) / 255
    c = rs((np.clip(src, 0, 1) * 255).astype(np.uint8), Image.LANCZOS)
    c = np.array(Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(radius=1.2, percent=70, threshold=2))).astype(np.float32) / 255
    al2 = rs((al * 255).astype(np.uint8), Image.BOX); am = rs((amb * 255).astype(np.uint8), Image.BOX)
    k = np.clip(am * 2.2, 0, 1)[..., None]; c = c * (1 - k) + np.array([1.0, 0.72, 0.25]) * k
    if (am > 0).any(): c[am > np.percentile(am[am > 0], 75)] = [1.0, 0.93, 0.7]
    f = np.zeros((H, W, 4), np.uint8); s = np.zeros((H, W), bool); s[1:1 + HA, 1:1 + WA] = al2 > 0.5
    cc = np.zeros((H, W, 3), np.float32); cc[1:1 + HA, 1:1 + WA] = c
    f[s, :3] = np.clip(cc[s] * 255 + 0.5, 0, 255); f[s, 3] = 255
    p = np.pad(s, 1); ring = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~s; f[ring] = [12, 14, 18, 255]
    gm = np.zeros((H, W), bool); gm[1:1 + HA, 1:1 + WA] = am > 0.2   # the glow: the same orbs and veins, nothing else
    import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from bio_gunship import wine
    f = wine(f, gm)   # Dec 13 (Pat): no orange highlights on the muscle; the orbs and veins keep their amber
    put('bio_r5_F', f)
    g = np.zeros_like(f); g[gm & s] = f[gm & s]; put('bio_r5_F_glow', g)

if __name__ == '__main__': main()
