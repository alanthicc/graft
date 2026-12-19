#!/usr/bin/env python3
"""Hunter hinged-wing bank frames into the Godot build (HO-04 in #17; Pat Dec 19 "Fold it in").

Takes the renders of tools/art/blender/hunter/hinge_wings.py (4 Focus poses x 13 bank angles, -45..45 in 7.5s,
--wingscale 1.25) and writes godot/art/hb{pose}_{m|p}{deg}.png (7.5 written 7_5), their manifest entries and
godot/data/hunter_rig.json:
  - pivot (the heart): today's v3 pivots, found by lining each new pose-0 frame up with the v3 frame at the same
    angle on the nose and upper body (the body is the same picture, only the wings are new); in-betweens halfway;
  - bank points (nozzles, sash roots, chain hooks, from the pivot): v3's at the 15s, halfway at the 7.5s;
  - muzzle tips and wine seam pixels: measured on the new frames (tools/art/fx/hunter_v3/tips.py's rules);
  - the Focus spear seam: v3's pixel lists, moved by the same line-up, nearest 15 for the 7.5s.
The v3 pivots are kept in art/gen/bioarmour/hunter_v3/hinge/v3_pivots.json the first time this runs (from the v3
frames still in godot/art), so a re-run does not line the new frames up against themselves.

  python3 tools/godot/hunter_hinge_export.py RENDER_DIR      (RENDER_DIR/art/p{pose}_{angle:+05.1f}.png)
"""
import json, os, sys, shutil
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ART = os.path.join(ROOT, 'godot', 'art'); RIG = os.path.join(ROOT, 'godot', 'data', 'hunter_rig.json')
KEEP = os.path.join(ROOT, 'art', 'gen', 'bioarmour', 'hunter_v3', 'hinge')
ANG = [-45 + 7.5 * i for i in range(13)]

def ds(a):        # 7.5 -> "7_5", -15 -> "15"
    a = abs(a); return str(int(a)) if a == int(a) else '%d_5' % int(a)
def nm(a): return ('m' if a < 0 else 'p') + ds(a)
def rk(a): return ('-' if a < 0 else '') + ds(a)          # rig.bank key: "-7_5", "0", "15"

def rgba(p): return np.array(Image.open(p).convert('RGBA')).astype(np.float32)

def line_up(old, new):
    """(dx, dy) that moves the new frame onto the old one, on the nose and upper body (no wings there)"""
    oa = old[..., 3] > 0; top = int(np.argmax(oa.any(1))); y0, y1 = top, top + 44
    lo = old[..., :3].mean(-1) * oa
    best = None
    for dy in range(-7, 8):
        for dx in range(-8, 9):
            sh = np.roll(np.roll(new, dy, 0), dx, 1)
            na = sh[..., 3] > 0; ln = sh[..., :3].mean(-1) * na
            e = np.abs(lo[y0:y1] - ln[y0:y1]).mean() + 60 * (oa[y0:y1] ^ na[y0:y1]).mean()
            if best is None or e < best[0]: best = (e, dx, dy)
    return best[1], best[2]

def defringe(im):
    # the magenta key leaves a mauve tint where the relief turns its edges toward the camera (the nose split, the
    # hull's turned side; Pat saw it on the nose in the mockup): any pixel whose red and blue sit together above its
    # green goes to a cool grey of its brightness. The wine seams (red well over blue) and the cyan heart are untouched.
    a = np.array(im).astype(np.float32); m = a[..., 3] > 0
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bad = m & (np.minimum(r, b) > g + 6) & (np.abs(r - b) < 36)
    y = 0.35 * r + 0.5 * g + 0.15 * b
    a[bad, 0] = y[bad] * 0.97; a[bad, 1] = y[bad]; a[bad, 2] = np.minimum(255, y[bad] * 1.04)
    return Image.fromarray(a.astype(np.uint8)), int(bad.sum())

def tips(A, cx, cy):
    A = A[..., 3] > 128; top = int(np.argmax(A.any(axis=1)))
    for y in range(top, top + 3):
        xs = np.where(A[y])[0]; runs = np.split(xs, np.where(np.diff(xs) > 1)[0] + 1)
        if len(runs) >= 2: return [[round(float(r.mean()) + 0.5 - cx, 2), round(y - cy, 2)] for r in (runs[0], runs[-1])]
    xs = np.where(A[top])[0]
    return [[round(float(xs.mean()) + 0.5 - cx, 2), round(top - cy, 2)]]

def seams(im, cx, cy):
    r, g, b, a = (im[..., i].astype(int) for i in range(4)); A = a > 128
    inner = A.copy(); inner[1:] &= A[:-1]; inner[:-1] &= A[1:]; inner[:, 1:] &= A[:, :-1]; inner[:, :-1] &= A[:, 1:]
    ys, xs = np.where(inner & (r > g + 16) & (r > b + 8)); out = []
    for x, y in zip(xs, ys):
        dx, dy = int(x) - int(round(cx - 0.5)), int(y) - int(round(cy - 0.5)); d = float(np.hypot(dx, dy))
        if d <= 36: out.append([dx, dy, round(d)])
    return sum(sorted(out, key=lambda q: q[2]), [])

def main():
    src = sys.argv[1]
    man_p = os.path.join(ART, 'manifest.json'); man = json.load(open(man_p)); rig = json.load(open(RIG))
    os.makedirs(KEEP, exist_ok=True)
    vp = os.path.join(KEEP, 'v3_pivots.json')
    if not os.path.exists(vp):
        v3 = {}
        for a in range(-45, 46, 15):
            k = 'hb0_' + nm(a); d = man[k]
            v3[str(a)] = {'piv': [d['w'] / 2 + d['px'], d['h'] / 2 + d['py']], 'frame': os.path.join(KEEP, 'v3_' + k + '.png')}
            shutil.copy(os.path.join(ART, k + '.png'), v3[str(a)]['frame'])
            v3[str(a)]['spear'] = rig['spear']['hb3_' + nm(a)]
            v3[str(a)]['bank'] = rig['bank'][str(a)]
        json.dump(v3, open(vp, 'w'), indent=1)
    v3 = json.load(open(vp))
    for k in [k for k in man if k.startswith('hb')]: del man[k]
    for f in os.listdir(ART):
        if f.startswith('hb') and f.endswith('.png'): os.remove(os.path.join(ART, f))
    # pivots and line-up shifts at the 15s, halfway between at the 7.5s
    piv, shift = {}, {}
    for a in range(-45, 46, 15):
        new = rgba(os.path.join(src, 'art', 'p0_%+05.1f.png' % a))
        dx, dy = line_up(rgba(v3[str(a)]['frame']), new); shift[a] = (dx, dy)
    # the renderer keeps every frame at one height, so one vertical line-up for all (the commonest), no bob
    dys = [s[1] for s in shift.values()]; dyc = max(set(dys), key=dys.count)
    for a in range(-45, 46, 15):
        dx = shift[a][0]; shift[a] = (dx, dyc)
        px, py = v3[str(a)]['piv']; piv[a] = (px - dx, py - dyc)
    for a in ANG:
        if a % 15: lo_, hi_ = a - 7.5, a + 7.5; piv[a] = tuple((piv[lo_][i] + piv[hi_][i]) / 2 for i in (0, 1))
    bank, T, S, SP = {}, {}, {}, {}; fixed = 0
    for a in ANG:
        if a % 15 == 0: bank[rk(a)] = v3[str(int(a))]['bank']
        else:
            b0, b1 = v3[str(int(a - 7.5))]['bank'], v3[str(int(a + 7.5))]['bank']
            bank[rk(a)] = {q: [round((b0[q][i] + b1[q][i]) / 2, 2) for i in (0, 1)] for q in b0}
    for p in range(4):
        for a in ANG:
            k = 'hb%d_%s' % (p, nm(a)); im = Image.open(os.path.join(src, 'art', 'p%d_%+05.1f.png' % (p, a))).convert('RGBA')
            im, nfix = defringe(im); fixed += nfix
            im.save(os.path.join(ART, k + '.png'), optimize=True)
            cx, cy = piv[a]
            man[k] = {'w': float(im.width), 'h': float(im.height), 'px': round(cx - im.width / 2, 2), 'py': round(cy - im.height / 2, 2)}
            A = np.array(im); T[k] = tips(A, cx, cy); S[k] = seams(A, cx, cy)
            if p == 3:
                # v3's spear pixels count from v3's pivot, which moved with the frame, so they hold as they are;
                # a 7.5 takes the 15 nearer the middle
                q = int(a) if a % 15 == 0 else int(a - 7.5 * (1 if a > 0 else -1))
                SP[k] = v3[str(q)]['spear']
    rig['bank'] = bank; rig['tips'] = T; rig['seam'] = S; rig['spear'] = SP
    json.dump(rig, open(RIG, 'w'), separators=(',', ':'))
    json.dump(man, open(man_p, 'w'), indent=1, sort_keys=True)
    print('mauve key-tint px greyed', fixed)
    print('frames', sum(1 for k in man if k.startswith('hb')), 'shifts', shift)
    print('piv', {a: tuple(round(v, 2) for v in piv[a]) for a in ANG})

if __name__ == '__main__': main()
