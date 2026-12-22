"""Split Shell core heat (Pat's note Dec 21 9:24 PM: "orange ports and tubes, glow please instead of flat orange").
The painted orange in bio_r5n_body / _spine becomes a dark ember bed, and an 8-frame light layer per part
(bio_r5n_<part>_hot<n>_lit) carries the heat: churning ports, a hot thread running down the tubes to the barrel, and
the light they throw on the bronze and sinew round them. Starts from the art as split_shell_import.py left it
(git show e8fd0a89:...), so it can be rerun. usage: python3 tools/godot/split_shell_heat.py"""
import io, json, os, subprocess
import numpy as np, cv2
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); A = os.path.join(R, 'godot', 'art'); N = 8
raw = lambda k: np.asarray(Image.open(io.BytesIO(subprocess.check_output(['git', '-C', R, 'show', f'e8fd0a89:godot/art/{k}.png']))).convert('RGBA')).astype(np.float32)
RAMP = np.array([[0, 24, 5, 5], [.22, 88, 14, 6], [.45, 196, 48, 10], [.66, 250, 118, 26], [.84, 255, 200, 96], [1, 255, 246, 214]], float)
ramp = lambda t: np.stack([np.interp(t, RAMP[:, 0], RAMP[:, i]) for i in (1, 2, 3)], -1)
PORTS = {'body': [(63.2, 28.0), (101.8, 28.0), (63.3, 46.0), (101.7, 46.0)], 'spine': []}
yy, xx = np.mgrid[0:98, 0:166].astype(np.float32); man = json.load(open(os.path.join(A, 'manifest.json')))
rng = np.random.default_rng(4); ph = rng.uniform(0, 6.28, (6, 2))
def churn(f):                                                 # loops over N frames
    w = 2 * np.pi * f / N; z = 0
    for i, (kx, ky) in enumerate([(1.1, .5), (-.6, 1.2), (.9, -1.0), (1.7, .3), (-.4, -1.8), (1.4, 1.3)]): z = z + np.sin(kx * xx + ky * yy + ph[i, 0] + w * (1 if i % 2 else -1)) 
    return z / 6
for k in ('body', 'spine'):
    a = raw('bio_r5n_' + k); hsv = cv2.cvtColor(a[..., :3].astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32); op = a[..., 3] > 0
    w = np.clip((hsv[..., 1] / 255 - .52) / .2, 0, 1) * np.clip((hsv[..., 2] / 255 - .3) / .25, 0, 1) * ((hsv[..., 0] > 7) & (hsv[..., 0] < 25)) * op
    lum = a[..., :3].max(2) / 255
    port = np.zeros((98, 166), np.float32)
    for x, y in PORTS[k]: port = np.maximum(port, np.clip(1 - np.hypot(xx - x, yy - y) / 5.0, 0, 1))
    m = np.maximum(w, np.clip(port * 4, 0, 1) * op) if k == 'body' else w
    tube = w * (port <= 0)
    base = a.copy(); bed = ramp(np.where(port > 0, .16 + .22 * port, .12 + .2 * lum)); base[..., :3] = a[..., :3] * (1 - m[..., None]) + bed * m[..., None]
    Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), 'RGBA').save(os.path.join(A, f'bio_r5n_{k}.png'))
    for f in range(N):
        c = churn(f)
        t = np.where(port > 0, np.clip((.30 + .74 * port ** 1.15) + .20 * c * (1.1 - port), 0, 1), 0)
        run = .5 + .5 * np.sin(yy * .42 - 2 * np.pi * f / N)          # pulses travel down to the barrel
        t = np.maximum(t, np.sqrt(tube) * np.clip(.50 + .16 * lum + .32 * run ** 2, 0, 1)) * m
        src = ramp(t) / 255 * t[..., None]; sp = np.zeros_like(src)
        for s, g in ((1.6, .7), (4.0, 1.7), (9.0, 2.0)): sp += cv2.GaussianBlur(src, (0, 0), s) * g
        sp *= np.array([1.0, .62, .34]) * (.35 + 1.5 * lum[..., None]) * (op & ~((abs(xx - 82.5) < 7) & (abs(yy - 30) < 8)))[..., None]    # it lights what is painted there, never her face
        light = np.clip(sp, 0, .75); al = light.max(2)
        col = light / np.maximum(al, 1e-4)[..., None]
        hot = ramp(t) / 255; o = np.zeros_like(a); mm = m[..., None]
        al2 = m + al * (1 - m); o[..., :3] = 255 * (hot * mm + col * (al * (1 - m))[..., None]) / np.maximum(al2, 1e-4)[..., None]; o[..., 3] = 255 * al2
        n = f'bio_r5n_{k}_hot{f}_lit'; Image.fromarray(np.clip(o, 0, 255).astype(np.uint8), 'RGBA').save(os.path.join(A, n + '.png')); man[n] = {'h': 98.0, 'px': 0.0, 'py': 0.0, 'w': 166.0}
json.dump(man, open(os.path.join(A, 'manifest.json'), 'w'), sort_keys=True, separators=(',', ':'))
