"""Dec 12 (Pat, "2": put the bio-armour family in a Stage 2 test build). Exports the five bio-armour sprites into
art/pixel for the test-only stage (11a2-bioarmour.js). Sources: art/gen/bioarmour/*.png, cut from Pat's Gemini pictures
by tools/art/fx/bioarmour/cut*.py (rendered look, rule 7 relaxed as a trial: thousands of colours; rule 1 holds: one
art pixel = 2 screen pixels, spr(k, x, y, 1)).
  bio_pod    seed pod (swarm / bursting mine)        bio_r4    spearhead regular
  bio_r5     split shell heavy                       bio_r1    round 1 midboss
  bio_b4     end boss body with its four gun clusters and both cannon arms cut out (bio_b4_TL/BL/TR/BR, _AL/_AR are
             the parts, drawn on top at the same origin while they live); torn edges darkened so a lost part reads as
             a wound. *_glow = the amber lights alone (no shadows: Stage 2 is in orbit).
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
    for k in [k for k in man if k.startswith('bio_')]: del man[k]
    def put(name, a):
        im = Image.fromarray(a, 'RGBA'); im.save(os.path.join(OUT, name + '.png'), optimize=True)
        man[name] = {'w': float(im.width), 'h': float(im.height), 'px': 0.0, 'py': 0.0}
    def extras(name, a):
        g = np.zeros_like(a); m = amber(a); g[m] = a[m]; put(name + '_glow', g)
    for k, f in [('bio_pod', 'pod_s'), ('bio_r4', 'r4_s'), ('bio_r5', 'r5_s'), ('bio_r1', 'bio_l')]:
        a = np.asarray(Image.open(f'{SRC}/{f}.png').convert('RGBA')).copy(); put(k, a); extras(k, a)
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
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
    print({k: (man[k]['w'], man[k]['h']) for k in man if k.startswith('bio_') and '_' not in k[4:]})

if __name__ == '__main__': main()
