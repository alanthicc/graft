"""Ossuary flesh layer + armor plates (Dec 15, Pat generation), following the established
split-shell / modular-gunship process rather than a parallel system:
  - flesh underlayer sprite bio_os_F on the hull origin (bio_r5_F / bio_mg_F)
  - shell cut into plates along its dark seams by bio_export.shell_plates (the split-shell cutter),
    seam pixels to the nearest plate, ordered lowest first with seeded jitter
  - base layers bio_os_B / bio_osd_B: what stays when every plate is off (bio_mg_B), clean and
    painted-damaged, same plate masks so cracks and ablation compose in phase 3
  - plate sprites bio_os_{L,R}pN (clean) and bio_osd_{L,R}pN (damaged), full 242x331 canvas,
    table written to src/game/11a6z-ossuary-plates.js (OS_PLATES, like SHELL_PLATES / MG_DATA)
Pat Dec 15 revision: ONLY the generated central/lower bared-flesh region can ablate, as two
big plates (lower, then upper); every other hull plate is permanent base armour. The bared mask
is measured from the generation against the painted damaged hull, seam components from the
split-shell cutter are grouped into the two plates and clipped to that mask, so no plate covers
armour outside the exposed flesh. Flesh cut replicates painted_damage.py (magenta unmix,
original crop box, 240 wide + ink ring, part mask, hull-alpha clip); orange/pink flesh goes
wine (bio_gunship.wine). No side armour is tinted into fake flesh.
Reads art/gen/bioarmour/ossuary-flesh-pat-2026-12-15.png. Usage: python3 tools/art/fx/ossuary/flesh_plates.py
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'art', 'fx'))
from bio_export import shell_plates
from bio_gunship import wine, ambermask, hsv

SRC = os.path.join(ROOT, 'art/gen/bioarmour/ossuary-flesh-pat-2026-12-15.png')
REF = os.path.join(ROOT, 'art/gen/bioarmour/bioarmour_boss_v4_gemini_v1.png')
PIX = os.path.join(ROOT, 'art', 'pixel')
H, W = 331, 242


def alpha_of(path):
    src = np.array(Image.open(path).convert('RGB')).astype(np.float32) / 255
    m = np.clip((np.minimum(src[..., 0], src[..., 2]) - src[..., 1] - 0.25) / 0.45, 0, 1)
    return src, 1 - m


def cut_flesh(hull, parts):
    _, ra = alpha_of(REF)
    ys, xs = np.where(ra > 0.5)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    src, alpha = alpha_of(SRC)
    rgb = src.copy()
    lim = np.minimum(rgb[..., 0], rgb[..., 2])
    ex = np.clip(lim - rgb[..., 1] - 0.08, 0, None)
    rgb[..., 0] -= ex * 0.9
    rgb[..., 2] -= ex * 0.9
    rgb, alpha = rgb[y0:y1, x0:x1], alpha[y0:y1, x0:x1]
    wa, ha = 240, round(alpha.shape[0] * 240 / alpha.shape[1])
    c = np.array(Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).resize((wa, ha), Image.LANCZOS)).astype(np.float32) / 255
    a = np.array(Image.fromarray((alpha * 255).astype(np.uint8)).resize((wa, ha), Image.BOX)).astype(np.float32) / 255
    c = np.array(Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).filter(
        ImageFilter.UnsharpMask(radius=1.2, percent=70, threshold=2))).astype(np.float32) / 255
    solid = a > 0.5
    s2 = np.pad(solid, 1)
    c2 = np.pad(c, ((1, 1), (1, 1), (0, 0)))
    p = np.pad(s2, 1)
    ring = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~s2
    o = np.zeros(s2.shape + (4,), np.uint8)
    o[s2, :3] = np.clip(c2[s2] * 255 + 0.5, 0, 255)
    o[s2, 3] = 255
    o[ring] = [12, 14, 18, 255]
    assert o.shape == (H, W, 4), o.shape
    keep = (hull[..., 3] > 0) & ~parts
    o[~keep] = 0
    o[parts & (hull[..., 3] > 0)] = hull[parts & (hull[..., 3] > 0)]
    return wine(o, ambermask(o))


def main():
    hull = np.array(Image.open(os.path.join(PIX, 'bio_b4.png')).convert('RGBA'))
    dmg = np.array(Image.open(os.path.join(PIX, 'bio_os_dmg.png')).convert('RGBA'))
    parts = np.zeros((H, W), bool)
    for k in ('TL', 'BL', 'TR', 'BR', 'AL', 'AR'):
        parts |= np.array(Image.open(os.path.join(PIX, f'bio_b4_{k}.png')).convert('RGBA'))[..., 3] > 0
    parts_d = nd.binary_dilation(parts, iterations=2)
    flesh = cut_flesh(hull, parts_d)

    yy, xx = np.indices((H, W))
    # generated bared region: where the flesh picture departs from the painted damaged hull,
    # central/lower only, largest component, holes filled, faces/orb excluded
    dist = np.sqrt(((flesh[..., :3].astype(int) - dmg[..., :3].astype(int)) ** 2).sum(-1))
    bared = (dist > 50) & (flesh[..., 3] > 0) & (yy > 175) & (xx > 45) & (xx < 198)
    lab, n = nd.label(bared); sizes = np.bincount(lab.ravel())[1:]
    bared = lab == (np.argmax(sizes) + 1)
    bared = nd.binary_fill_holes(nd.binary_closing(bared, iterations=2))
    bared &= ~(((xx - 121) / 30) ** 2 + ((yy - 168) / 26) ** 2 <= 1)
    bared &= (hull[..., 3] > 0) & ~parts_d

    elig = (hull[..., 3] > 0) & (yy >= 108) & (yy <= 304) & ~parts_d & (((xx - 121) / 30) ** 2 + ((yy - 168) / 26) ** 2 > 1)
    for cx, cy, r in [(34, 145, 18), (208, 145, 18), (30, 194, 18), (212, 194, 18), (50, 262, 20), (192, 262, 20), (121, 182, 14)]:
        elig &= np.hypot(xx - cx, yy - cy) > r
    p = hull.copy(); p[~elig] = 0
    seam = shell_plates(p, 'L', minsz=160, maxsz=900)   # split-shell seam cutter
    # group seam components overlapping the bared flesh into two big plates by overlap centroid;
    # clip to the bared mask so permanent armour outside it can never ablate
    groups = [np.zeros((H, W), bool), np.zeros((H, W), bool)]   # lower, upper
    for _, _, q in seam:
        o = (q[..., 3] > 0) & bared
        if o.sum() < 20: continue
        groups[0 if yy[o].mean() >= 231 else 1] |= o
    union = groups[0] | groups[1]
    rest = bared & ~union
    if rest.any():   # stray bared pixels join the nearer plate
        idx = nd.distance_transform_edt(~union, return_distances=False, return_indices=True)
        near_lower = groups[0][idx[0], idx[1]]
        groups[0] |= rest & near_lower; groups[1] |= rest & ~near_lower; union = bared.copy()
    flesh = wine(flesh, ambermask(flesh))
    flesh[..., :3] = (flesh[..., :3].astype(float) * np.array([0.82, 0.76, 0.82])).astype(np.uint8)   # dark wine, never danger-red

    man = json.load(open(os.path.join(PIX, 'manifest.json')))
    total = 0
    def put(name, a):
        nonlocal total
        im = Image.fromarray(np.ascontiguousarray(a).astype(np.uint8), 'RGBA')
        im.quantize(colors=256, method=Image.FASTOCTREE).save(os.path.join(PIX, name + '.png'), optimize=True)   # palette PNGs, Admiral precedent
        man[name] = {'w': float(W), 'h': float(H), 'px': 0.0, 'py': 0.0}
        total += os.path.getsize(os.path.join(PIX, name + '.png'))

    # clear the rejected 30-plate cut locally; only the two-plate sprites remain
    import glob
    for f in glob.glob(os.path.join(PIX, 'bio_os_[LR]p*.png')) + glob.glob(os.path.join(PIX, 'bio_osd_[LR]p*.png')):
        os.remove(f); man.pop(os.path.basename(f)[:-4], None)
    put('bio_os_F', flesh)
    for name, src in [('bio_os_B', hull), ('bio_osd_B', dmg)]:
        b = src.copy(); b[union] = 0; put(name, b)
    table = []
    for i, m in enumerate(groups):
        ys, xs = np.nonzero(m); cx, cy = int(round(xs.mean())), int(round(ys.mean()))
        for prefix, src in [('bio_os_', hull), ('bio_osd_', dmg)]:
            q = np.zeros_like(src); q[m] = src[m]; put(f'{prefix}p{i}', q)
        table.append([f'bio_os_p{i}', cx, cy])
    json.dump(man, open(os.path.join(PIX, 'manifest.json'), 'w'), indent=1, sort_keys=True)
    js = ['// generated by tools/art/fx/ossuary/flesh_plates.py: two big Ossuary plates over the generated',
          '// central/lower bared-flesh region only (split-shell seam process, grouped + clipped to the flesh mask).',
          '// OS_PLATES = [[key, cx, cy], ...] lower then upper; damaged twins bio_osd_pN, same masks.',
          'const OS_PLATES = ' + json.dumps(table, separators=(',', ':')) + ';']
    open(os.path.join(ROOT, 'src', 'game', '11a6z-ossuary-plates.js'), 'w').write('\n'.join(js) + '\n')
    print('plates', [(int(m.sum()), t) for m, t in zip(groups, table)], 'union px', int(union.sum()),
          'hull px', int((hull[..., 3] > 0).sum()), 'new sprite bytes', total)

if __name__ == '__main__':
    main()
