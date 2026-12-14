# Dec 14 (Pat: "Can the bone tower in the background sloooowly float closer as the stage progresses"): the leaned
# tether spine of s2_layers_cut.py made again at TETH_N sizes, far (small, dimmer) to near (big), each made at full size
# and shrunk with a filter, so the game only crossfades neighbouring steps and never scales or turns anything.
# Writes bio_tz00.. and src/game/16b4-teth-steps.js (per step: size, copy step vector, centre).
import os, sys, json, numpy as np
from PIL import Image
sys.argv = sys.argv[:1]
HERE = os.path.dirname(__file__)
ns = {'__file__': os.path.join(HERE, 's2_layers_cut.py')}
src = open(os.path.join(HERE, 's2_layers_cut.py')).read()
exec(src.split('man_p =')[0], ns)            # key(), shrink(), quant(), rgba, TETH_W, OUT
rgba, quant, OUT, ROOT, TETH_W = ns['rgba'], ns['quant'], ns['OUT'], ns['ROOT'], ns['TETH_W']
man_p = os.path.join(OUT, 'manifest.json'); man = json.load(open(man_p))
S = rgba[:, 40:354]; B = 48
best = min(range(500, S.shape[0] - B), key=lambda r: np.abs(S[r:r + B, :, :3] - S[:B, :, :3]).mean())
loop = S[:best + B].copy(); w = np.linspace(0, 1, B)[:, None, None]
loop[best:best + B] = loop[best:best + B] * (1 - w) + S[:B] * w; loop = loop[B:]
LEAN = 13; L = loop.shape[0]
st = np.concatenate([loop, loop, loop]); st[:L - 2, :, 3] = 0; st[2 * L + 2:, :, 3] = 0
p = st.copy(); p[..., :3] *= p[..., 3:] / 255
rot = np.asarray(Image.fromarray(p.astype(np.uint8), 'RGBA').rotate(-LEAN, Image.BICUBIC, expand=True)).astype(np.float32)
cy, cx = rot.shape[0] / 2, rot.shape[1] / 2
ys, xs = np.nonzero(rot[..., 3] > 0); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
rot = rot[y0:y1, x0:x1]; cy -= y0; cx -= x0
N = 7; SIZES = np.linspace(0.8, 1.1, N); GAINS = np.linspace(0.56, 0.64, N)   # Dec 14 7:44 AM (Pat): loom closer only while on screen, from about where it was
rows = []
for i, (sz, g) in enumerate(zip(SIZES, GAINS)):
    f = TETH_W * sz / loop.shape[1]; ww = round(rot.shape[1] * f); hh = round(rot.shape[0] * f)
    sm = np.asarray(Image.fromarray(rot.astype(np.uint8), 'RGBA').resize((ww, hh), Image.LANCZOS)).astype(np.float32)
    A = sm[..., 3:] / 255; c = np.where(A > 0.01, sm[..., :3] / np.maximum(A, 0.01), 0) * g
    A = np.where(A < 0.12, 0, np.clip((A - 0.12) / 0.6, 0, 1))
    arr = quant(np.dstack([np.clip(c, 0, 255), A * 255]).astype(np.uint8), 48)
    k = f'bio_tz{i:02d}'; im = Image.fromarray(arr, 'RGBA')
    im.resize((ww * 2, hh * 2), Image.NEAREST).save(os.path.join(OUT, k + '.png'), optimize=True)
    man[k] = {'w': ww, 'h': hh}
    th = np.radians(LEAN); Lp = L * f
    rows.append(f'[{sz:.3f}, {-Lp * np.sin(th):.3f}, {Lp * np.cos(th):.3f}, {cx * ww / rot.shape[1]:.2f}, {cy * hh / rot.shape[0]:.2f}]')
    print(k, ww, hh)
json.dump(man, open(man_p, 'w'), indent=1, sort_keys=True)
open(os.path.join(ROOT, 'src/game/16b4-teth-steps.js'), 'w').write(
  '// written by tools/art/fx/s2_teth_steps.py: the tether spine far to near, per step [size, copy step x, y, centre x, y] (art px)\n'
  'const TETH_Z = [' + ', '.join(rows) + '];\n')
