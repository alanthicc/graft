"""Ossuary, Pat's notes Dec 21 8:15 PM: (1) paints out the stray red stripe on the left face's temple in every hull layer
that carries it, with the porcelain round it; (2) writes bio_os_pin, the pinpoint of light in the chin core (it was two
flat orange discs): a hot point, a tight fall-off, a faint soft halo. Safe to rerun. Then normal maps and looks for the
files it prints."""
import glob, json, os
import numpy as np
from PIL import Image
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'godot', 'art')
FIX = {(87, 111): '2c2426', (87, 112): 'a0989f', (86, 113): '8c8288', (87, 113): 'b0adb3', (86, 114): '9c989e', (87, 114): 'b8b8be',
       (86, 115): 'b0afb5', (87, 115): 'c2c4c8', (86, 116): 'b4b6bb', (87, 116): 'c6c9cd'}
done = []
for f in sorted(glob.glob(os.path.join(A, 'bio_*.png'))):
    im = Image.open(f)
    if im.size != (242, 331): continue
    im = im.convert('RGBA')
    if im.getpixel((87, 113)) != (0x9a, 0x45, 0x42, 255) or im.getpixel((86, 114))[:3] != (0x99, 0x46, 0x43): continue
    for p, h in FIX.items(): im.putpixel(p, tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (255,))
    im.save(f); done.append(os.path.basename(f)[:-4])
S = 47; c = S // 2; y, x = np.mgrid[0:S, 0:S]; r = np.hypot(x - c, y - c)
core = np.exp(-(r / 1.7) ** 2); mid = np.exp(-(r / 3.6) ** 1.4); wide = np.clip(1 - r / 23.0, 0, 1) ** 2.2
ray = np.maximum(np.exp(-np.abs(x - c) / 3.0) * (y == c), np.exp(-np.abs(y - c) / 4.0) * (x == c))
lo, md, hi = np.array([255, 84, 22.]), np.array([255, 168, 88.]), np.array([255, 250, 238.])
def tint(h): h = np.clip(h, 0, 1)[..., None]; return np.where(h < .5, lo + (md - lo) * h * 2, md + (hi - md) * (h * 2 - 1))
mf = os.path.join(A, 'manifest.json'); man = json.load(open(mf))
for key, rgb, al in (('bio_os_pin', tint(1.15 * core + 0.35 * mid + 0.75 * ray), np.clip(1.5 * core + 0.5 * mid + 0.95 * ray, 0, 1)),   # always solid
                     ('bio_os_pin_halo', tint(0.42 * mid), np.clip(0.55 * mid + 0.34 * wide, 0, 1))):                                  # breathes
    Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8), 'RGBA').save(os.path.join(A, key + '.png'))
    man[key] = {'h': float(S), 'px': 0.0, 'py': 0.0, 'w': float(S)}
json.dump(man, open(mf, 'w'), sort_keys=True, separators=(',', ':'))
for k in ('bio_b4', 'bio_os_B', 'bio_os_dmg', 'bio_osd_B', 'bio_sw_b4', 'bio_sw_dmg', 'bio_sw_os_B', 'bio_sw_osd_B'):
    im = Image.open(os.path.join(A, k + '.png')); im.putpixel((86, 117), (0xaf, 0xb1, 0xb7, 255)); im.save(os.path.join(A, k + '.png'))
print(' '.join(done))
