# GRAFT, Dec 8 12:21 PM Pat: "have the light from the pods and vault animated... like it's running up and down the
# length of the light fixture". Writes st_<pod0|pod1|vault0|vault1>_run<i>: the light tube and its glass, recoloured on
# the shared arc ramp with the tube dimmed a step at rest and a bright white packet at one point along it. The game
# draws them over the sprite in order and back (09c-caches.js), so the light runs up and down. On the art grid, no
# blur, same size and centre as the sprite. The vault's two strips run opposite ways.
#   python3 tools/art/fx/techpod_run.py
import os, sys, json
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import export as EX, techpod as TP
ARC = TP.ARC
N = 12          # positions along the tube, end to end (played forward, then back)
R = 7.5         # half-length of the bright packet, art px
mp = os.path.join(EX.OUT, 'manifest.json'); man = json.load(open(mp))
idx = {tuple(c): i for i, c in enumerate(ARC)}
for n in ('pod0', 'pod1', 'vault0', 'vault1'):
    px = TP.cut(n, TP.STRIP_BLUE)
    rgb = px[..., :3]; a = px[..., 3] > 0
    tube = np.zeros(a.shape, bool); glass = np.zeros(a.shape, bool)
    for c in TP.STRIP_BLUE: tube |= np.all(rgb == c, -1)
    for c in TP.HALO: glass |= np.all(rgb == c, -1)
    tube &= a; glass &= a
    ys, xs = np.nonzero(tube)
    horiz = (xs.max() - xs.min()) > (ys.max() - ys.min()) if n.startswith('pod') else False
    yy, xx = np.mgrid[:a.shape[0], :a.shape[1]]
    along = (xx if horiz else yy).astype(float)
    lo, hi = (xs.min(), xs.max()) if horiz else (ys.min(), ys.max())
    flip = (xx > a.shape[1] / 2) if not horiz else np.zeros(a.shape, bool)   # the vault's right strip runs the other way
    pos = np.where(flip, lo + hi - along, along)
    m = tube | glass
    for f in range(N):
        c = lo - R * 0.5 + (hi - lo + R) * f / (N - 1)
        lift = np.clip(1 - np.abs(pos - c) / R, 0, 1)
        out = np.zeros_like(px)
        for y, x in zip(*np.nonzero(m)):
            i = idx[tuple(int(v) for v in rgb[y, x])]
            if tube[y, x]: i -= 2                     # rest: the tube a step dimmer, so the packet reads
            i = min(len(ARC) - 1, i + int(round(lift[y, x] * (3 if tube[y, x] else 3))))
            out[y, x, :3] = ARC[i]; out[y, x, 3] = 255
        EX.write('st_%s_run%d' % (n, f), out, EX.ENEMY, man=man, glow=False)
json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
print('ok', N, 'frames each')
