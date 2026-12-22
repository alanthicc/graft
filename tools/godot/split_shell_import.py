"""Split Shell v4 (Codex, lab 2cec7a44 laboratory/foundry/split-shell-v4; Pat: concept approved, "fold it in" Dec 21 8:56 PM).
Writes godot/art/bio_r5n_*: body, spine, underpaint u<S>, whole halves <S>, broken halves <S>_01..14, the 15 falling
plates <S>p0..14, and the painted amber as light layers (body_lit, spine_lit). The old bio_r5 art stays for --oldshell.
Plates are re-cut here: Codex's 15 per side were straight sectors, which showed as ruler cuts once some were gone. These
follow the painted seams (watershed on the dark lines), go bottom first, and a broken edge gets an ink line and a pale
fracture. Recolored once like every other enemy, the mask lifted. Prints the plate centres for stage.gd SHELL_N_PLATES.
usage: python3 tools/godot/split_shell_import.py <runtime dir>     then normal_maps.py per key and make_looks.py"""
import json, os, shutil, subprocess, sys, tempfile
import numpy as np, cv2
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(HERE, '..', '..', 'godot', 'art'); RT = sys.argv[1]
tmp = tempfile.mkdtemp(); names = ['body', 'spine', 'underpaint_L', 'underpaint_R', 'half_L', 'half_R', 'dart_L', 'dart_R']
fs = {n: os.path.join(tmp, n + '.png') for n in names}
for n in names: shutil.copy2(os.path.join(RT, 'parts', n + '.png'), fs[n])
subprocess.check_call([sys.executable, os.path.join(HERE, 'enemy_recolor.py'), 'other'] + list(fs.values()) + ['--mask', '82.5,30,5.5,7'], stdout=subprocess.DEVNULL)
P = {n: np.asarray(Image.open(fs[n]).convert('RGBA')).copy() for n in names}
man = json.load(open(os.path.join(A, 'manifest.json')))
def save(k, a):
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA').save(os.path.join(A, 'bio_r5n_' + k + '.png'))
    man['bio_r5n_' + k] = {'h': 98.0, 'px': 0.0, 'py': 0.0, 'w': 166.0}
save('body', P['body']); save('spine', P['spine'])
for k in ('body', 'spine'):                                   # the painted orbs and tendons, lifted to light
    a = P[k].astype(np.float32); hsv = cv2.cvtColor(P[k][..., :3], cv2.COLOR_RGB2HSV).astype(np.float32)
    w = np.clip((hsv[..., 1] / 255 - .62) / .2, 0, 1) * np.clip((hsv[..., 2] / 255 - .5) / .25, 0, 1) * ((hsv[..., 0] > 8) & (hsv[..., 0] < 24)) * (a[..., 3] > 0)
    v = (hsv[..., 2] / 255)[..., None]; o = np.zeros_like(a)
    o[..., :3] = np.array([255, 150, 54.]) + (np.array([255, 240, 206.]) - np.array([255, 150, 54.])) * np.clip((a[..., :3] @ np.array([.3, .59, .11]) - 128) / 80, 0, 1)[..., None] ** 1.6; o[..., 3] = 215 * w
    save(k + '_lit', o)
yy, xx = np.mgrid[0:98, 0:166]; out = {}
for S in 'LR':
    half, dart = P['half_' + S], P['dart_' + S]; save('u' + S, P['underpaint_' + S]); save(S, half)
    m = (half[..., 3] > 0) & (dart[..., 3] == 0)
    pts = np.float32(np.stack([xx[m], yy[m] * 1.25], 1)); cv2.setRNGSeed(5)
    _, lab, cen = cv2.kmeans(pts, 15, None, (3, 60, .1), 6, cv2.KMEANS_PP_CENTERS)
    up = 4; big = cv2.resize(half[..., :3], None, fx=up, fy=up, interpolation=cv2.INTER_CUBIC); mk = np.zeros(big.shape[:2], np.int32)
    lum = half[..., :3].mean(2)
    for i in range(15):                                       # seed each plate on its brightest paint near its centre
        d = np.hypot(xx - cen[i][0], yy - cen[i][1] / 1.25); s = np.where(m & (d < 5), lum - d * 4, -1e9); y, x = np.unravel_index(s.argmax(), s.shape)
        cv2.circle(mk, (int(x * up + 2), int(y * up + 2)), 5, i + 1, -1)
    bm = cv2.resize(m.astype(np.uint8), None, fx=up, fy=up, interpolation=0); mk[bm == 0] = 99
    g = cv2.cvtColor(big, cv2.COLOR_RGB2GRAY); cv2.watershed(cv2.cvtColor(cv2.GaussianBlur(g, (0, 0), 1.5), cv2.COLOR_GRAY2BGR), mk)
    ids = np.zeros((98, 166), int)
    for y, x in zip(*np.nonzero(m)):
        c = mk[y * up:y * up + up, x * up:x * up + up].ravel(); c = c[(c > 0) & (c < 99)]
        ids[y, x] = np.bincount(c).argmax() if len(c) else 1 + np.argmin(np.hypot(cen[:, 0] - x, cen[:, 1] / 1.25 - y))
    order = sorted(range(1, 16), key=lambda i: -(yy[ids == i].mean() + 0.10 * abs(xx[ids == i].mean() - 83) * -1)); out[S] = []
    for n, i in enumerate(order):
        q = ids == i; pl = half.copy(); pl[~q] = 0; save(f'{S}p{n}', pl); out[S].append((f'bio_r5n_{S}p{n}', int(round(xx[q].mean())) - 18, int(round(yy[q].mean()))))
    for n in range(1, 15):
        lost = np.isin(ids, order[:n]); left = half.copy(); left[lost] = 0; keep = left[..., 3] > 0
        nb = lambda z: np.pad(z, 1)[:-2, 1:-1] | np.pad(z, 1)[2:, 1:-1] | np.pad(z, 1)[1:-1, :-2] | np.pad(z, 1)[1:-1, 2:]
        e1 = keep & nb(lost); e2 = keep & ~e1 & nb(e1); f = left.astype(np.float32)
        f[e2, :3] = f[e2, :3] * .72 + np.array([214, 204, 190]) * .28; f[e1, :3] = [34, 22, 20]; save(f'{S}_{n:02d}', f)
json.dump(man, open(os.path.join(A, 'manifest.json'), 'w'), sort_keys=True, separators=(',', ':'))
print('const SHELL_N_PLATES := ' + json.dumps({k: [list(p) for p in v] for k, v in out.items()}))
