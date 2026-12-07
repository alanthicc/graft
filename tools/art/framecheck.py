# Frame check (Dec 7, after the Stage 3 Moth blinked out: it asked for wing frames that were never drawn).
# Every numbered sprite family (st_moth_f0..2, st_core0..3, turn frames...) is checked frame by frame:
#   gap    a number missing inside the run (code that counts through it draws nothing on that beat)
#   size   a frame whose canvas size differs from its neighbours (the sprite jumps)
#   pop    a frame whose painted area changes by more than POP against the frame before (it flickers)
#   jump   a frame whose painted centre moves more than JUMP art px against the frame before (it jitters)
#   empty  a frame with nothing painted
# and laid out side by side, so the motion can be read at a glance.
# usage: python3 tools/art/framecheck.py [out_dir] [--all]   (sheets of flagged families; --all lays out every one)
# The other half of the check is at run time: test/autoplay.js lists every sprite the game asked for and didn't have.
import json, os, re, sys, collections
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
PIX = os.path.join(ROOT, 'art', 'pixel')
POP, JUMP = 0.4, 8.0   # turns, swinging blades and sparkle glows move their centre a few px by design
# families whose numbers are slots or variants, not frames: plates round the shell, ring rows, debris pieces drawn
# one at a time, damage states (pod, vault), Halberd ship parts, puff shapes; and the portraits (Pat cut the mouth
# frames, so only the even faces exist: game code never asks for an odd one)
NOT_ANIM = re.compile(r'^(..|st)_lpr?_$|^pb_|_lp\d|^st_bloom_r$|^s4_bit$|^s4_wreck$|^st_bg_wreck$|^st_m3_drift_|^st_plate$'
                      r'|^st_pod$|^st_vault$|^st_hf_$|^st_puff_|^pf_')

def families():
    man = json.load(open(os.path.join(PIX, 'manifest.json')))
    fam = collections.defaultdict(dict)
    for k in man:
        if k.endswith('_shadow'): continue
        glow = k.endswith('_glow'); kk = k[:-5] if glow else k
        sk = re.search(r'_st\d$', kk); skin = sk.group(0) if sk else ''   # a stage skin (_st2.._st5) is its own family
        if sk: kk = kk[:-4]
        m = re.match(r'^(.*?[^\d])(\d+)$', kk)
        if not m or re.search(r'\d_$', m.group(1)): continue
        base = m.group(1) + skin + ('<glow>' if glow else '')
        fam[base][int(m.group(2))] = k
    return {b: v for b, v in fam.items() if len(v) >= 2 and not NOT_ANIM.search(b.replace('<glow>', ''))}

def stats(k):
    im = Image.open(os.path.join(PIX, k + '.png')).convert('RGBA'); a = np.asarray(im)[..., 3] > 16
    n = int(a.sum())
    if not n: return im, n, None
    ys, xs = np.nonzero(a)
    return im, n, (xs.mean(), ys.mean())

def check(fr):
    idx = sorted(fr); flags = []
    lo, hi = idx[0], idx[-1]
    miss = [i for i in range(lo, hi + 1) if i not in fr]
    if miss: flags.append('gap ' + ','.join(map(str, miss)))
    prev = None
    for i in idx:
        im, n, c = stats(fr[i])
        if not n: flags.append(f'empty {i}')
        if prev:
            pim, pn, pc = prev
            if im.size != pim.size: flags.append(f'size {i} {pim.size[0]}x{pim.size[1]}->{im.size[0]}x{im.size[1]}')
            if pn and n and abs(n - pn) / max(n, pn) > POP: flags.append(f'pop {i} {pn}->{n}px')
            if pc and c and im.size == pim.size and np.hypot(c[0] - pc[0], c[1] - pc[1]) > JUMP: flags.append(f'jump {i} {np.hypot(c[0]-pc[0], c[1]-pc[1]):.1f}px')
        prev = (im, n, c)
    return flags

def sheet(items, path, sc=2):
    rows = []
    for base, fr, flags in items:
        ims = [Image.open(os.path.join(PIX, fr[i] + '.png')).convert('RGBA') for i in sorted(fr)]
        h = max(i.height for i in ims) * sc; w = sum(i.width * sc + 4 for i in ims)
        rows.append((base, flags, ims, w, h))
    W = max(max(r[3] for r in rows) + 8, 640); H = sum(r[4] + 22 for r in rows) + 8
    out = Image.new('RGBA', (min(W, 4000), H), (18, 20, 26, 255)); d = ImageDraw.Draw(out); y = 4
    for base, flags, ims, w, h in rows:
        d.text((6, y), base + ('   ' + '; '.join(flags) if flags else ''), fill=(255, 120, 120) if flags else (170, 180, 190)); y += 14
        x = 6
        for im in ims:
            big = im.resize((im.width * sc, im.height * sc), Image.NEAREST); out.alpha_composite(big, (x, y)); x += big.width + 4
            if x > out.width - 10: break
        y += h + 8
    out.save(path)

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    od = args[0] if args else None
    fams = families(); flagged = []
    for b, fr in sorted(fams.items()):
        f = check(fr)
        if f: flagged.append((b, fr, f)); print(f'{b:28s} {len(fr):3d} frames  ' + '; '.join(f))
    print(f'{len(fams)} families, {len(flagged)} flagged')
    if od:
        os.makedirs(od, exist_ok=True)
        if flagged: sheet(flagged[:40], os.path.join(od, 'flagged.png'))
        if '--all' in sys.argv:
            items = [(b, fr, check(fr)) for b, fr in sorted(fams.items())]
            for n in range(0, len(items), 25): sheet(items[n:n + 25], os.path.join(od, f'all_{n // 25:02d}.png'))
