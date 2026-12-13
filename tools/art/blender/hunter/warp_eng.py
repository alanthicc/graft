# Dec 12 (Pat: "Would it be possible to make it the 1.25 version"): the engine pods grow 1.25x on every pose picture and
# the underside, the same warp as the side-by-side preview (anchored under the sash, widening in over 55 px)
import sys, numpy as np
from PIL import Image
from scipy import ndimage
S = float(sys.argv[1]) if len(sys.argv) > 1 else 1.25
BG = np.array([255, 0, 117.])
X0, X1, Y0, Y1, CX, RAMP = 300, 575, 788, 985, 435, 55
def warp(path_in, path_out, mirror=False):
    s = np.array(Image.open(path_in).convert('RGB')).astype(float)
    if mirror: s = s[:, ::-1]
    d = np.sqrt(((s - BG) ** 2).sum(-1)); a = np.clip((d - 40) / 80, 0, 1)
    P = np.dstack([(s - BG * (1 - a[..., None])), a * 255])   # premultiplied over transparent
    lay = np.zeros_like(P); lay[Y0:Y1, X0:X1] = P[Y0:Y1, X0:X1]
    H, W = a.shape; yy, xx = np.mgrid[0:H, 0:W].astype(float)
    sy = np.where(yy >= Y0, Y0 + (yy - Y0) / S, yy)
    t = np.clip((sy - Y0) / RAMP, 0, 1); t = t * t * (3 - 2 * t); sx = 1 + (S - 1) * t
    w = np.dstack([ndimage.map_coordinates(lay[..., c], [sy, CX + (xx - CX) / sx], order=1) for c in range(4)])
    al = w[..., 3] / 255; out = w[..., :3] + s * (1 - al[..., None])
    if mirror: out = out[:, ::-1]
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(path_out)
for i in range(4): warp(f'orig_e100/body_{i}.png', f'body_{i}.png')
# the underside picture is drawn mirrored in ship_roll (seen from below), so warp it about the mirrored centre
warp('/mnt/project-files/graft-repo/bioarmour/player_hunter_gemini_v3_under.png', 'under_e125.png', mirror=True)
print('ok')
