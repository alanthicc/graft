# Dec 13 6:56 PM (Pat, on the bio gunship standing out from its family: "yes put the gunship in with those changes, i would
# maybe give it a glowing amber core where its heart would be in the center... dont be afraid to crank it up, i want to
# see it spilling light onto the ship"). Run ONCE on art/pixel (not idempotent):
#  1. the bright red vein web becomes dark wine seams like the rest of the family, the pale blue tips become bone, and the
#     shell gets the family's hard top-left light (slope light from its own relief, pits from local contrast);
#  2. the dark red orb in its centre becomes an amber heart, white-hot in the middle;
#  3. writes bio_mg_H: the heart's light falling on the hull around it (brighter on pale plates, falling off with
#     distance), drawn additively in the game so it breathes and flares with the charge.
import numpy as np, os, glob, json
from PIL import Image
from scipy import ndimage
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..')); PIX = os.path.join(ROOT, 'art', 'pixel')
CORE = (57.2, 76.3)   # MG_DATA.core
def load(k): return np.asarray(Image.open(f'{PIX}/{k}.png').convert('RGBA')).astype(float) / 255
def save(k, a): Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(f'{PIX}/{k}.png', optimize=True)
def tone(a):
    c = a[..., :3].copy(); al = a[..., 3]; L = c @ [0.299, 0.587, 0.114]
    rd = np.clip((c[..., 0] - c[..., 1] - 0.06) / 0.12, 0, 1) * (c[..., 0] > c[..., 2])
    wine = np.stack([0.30, 0.19, 0.18], -1) * (0.65 + 0.7 * L)[..., None]
    c = c * (1 - rd[..., None] * 0.85) + wine * rd[..., None] * 0.85
    bl = np.clip((c[..., 2] - c[..., 0] - 0.02) / 0.08, 0, 1); L = c @ [0.299, 0.587, 0.114]
    c = c * (1 - bl[..., None]) + np.stack([L * 1.06, L * 0.98, L * 0.88], -1) * bl[..., None]
    L = c @ [0.299, 0.587, 0.114]
    h = ndimage.gaussian_filter(L * al, 0.7)
    em = np.roll(np.roll(h, 1, 0), 1, 1) - np.roll(np.roll(h, -1, 0), -1, 1)
    loc = L - ndimage.gaussian_filter(L, 2.0)
    H, W = L.shape; yy, xx = np.mgrid[0:H, 0:W]
    dirg = 1 + 0.16 * (((W / 2 - xx) + (H / 2 - yy)) / (0.7 * (W + H) / 2))
    c = c * (dirg * (1 + 0.55 * em))[..., None] + 0.3 * loc[..., None]
    Lc = c @ [0.299, 0.587, 0.114]; c = c - np.clip(Lc - 0.74, 0, None)[..., None] * 0.6
    return np.dstack([np.clip(c, 0, 1), al])
def heart(a):
    H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]; d = np.hypot(xx + 0.5 - CORE[0], yy + 0.5 - CORE[1])
    m = (d < 6.2) & (a[..., 3] > 0); t = np.clip(d / 6.2, 0, 1)[..., None]
    hot = np.array([1.0, 0.93, 0.72]); mid = np.array([1.0, 0.62, 0.18]); rim = np.array([0.62, 0.24, 0.07])
    col = np.where(t < 0.45, hot * (1 - t / 0.45) + mid * (t / 0.45), mid * (1 - (t - 0.45) / 0.55) + rim * ((t - 0.45) / 0.55))
    L = a[..., :3] @ [0.299, 0.587, 0.114]; col = col * (0.85 + 0.6 * L[..., None])
    a = a.copy(); a[m, :3] = np.clip(col[m], 0, 1); return a
if __name__ == '__main__':
    keys = ['bio_mg', 'bio_mg_B'] + [os.path.basename(p)[:-4] for p in glob.glob(f'{PIX}/bio_mg_p*.png')]
    keys += [os.path.basename(p)[:-4] for p in glob.glob(f'{PIX}/bio_mg_t[os]k*.png') if not p.endswith('_L.png')]
    for k in keys: save(k, tone(load(k)))
    for k in ('bio_mg', 'bio_mg_B', 'bio_mg_F'): save(k, heart(load(k)))
    a = load('bio_mg'); H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]
    d = np.hypot(xx + 0.5 - CORE[0], yy + 0.5 - CORE[1]); L = a[..., :3] @ [0.299, 0.587, 0.114]
    f = 1 / (1 + (d / 11) ** 2) * (d < 46) * (a[..., 3] > 0) * (0.3 + 0.9 * L)
    f = np.clip(f, 0, 1); g = np.dstack([np.full_like(f, 1.0), np.full_like(f, 0.58), np.full_like(f, 0.2), f])
    save('bio_mg_H', g)
    mp = os.path.join(PIX, 'manifest.json'); man = json.load(open(mp)); man['bio_mg_H'] = dict(man['bio_mg']); json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
    print(len(keys), 'toned; heart + bio_mg_H written')
