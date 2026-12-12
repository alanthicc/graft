# makes the colour texture (keyed) and a height map for the spearhead from the Gemini picture
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import distance_transform_edt, gaussian_filter
src = np.array(Image.open('/home/user/graft/art/gen/bioarmour/bioarmour_round4_gemini_v1.png').convert('RGB')).astype(np.float32) / 255
mg = np.clip((np.minimum(src[..., 0], src[..., 2]) - src[..., 1] - 0.25) / 0.45, 0, 1); al = 1 - mg
lim = np.minimum(src[..., 0], src[..., 2]); ex = np.clip(lim - src[..., 1] - 0.08, 0, None)
src[..., 0] -= ex * 0.9; src[..., 2] -= ex * 0.9
ys, xs = np.where(al > 0.5); y0, y1, x0, x1 = ys.min() - 4, ys.max() + 5, xs.min() - 4, xs.max() + 5
src, al = src[y0:y1, x0:x1], al[y0:y1, x0:x1]
print('crop', src.shape)
from scipy.ndimage import distance_transform_edt as edt
inside = al > 0.85; _, (iy, ix) = edt(~inside, return_indices=True); src = src[iy, ix]   # edge colour bleeds outward, no pink fringe
rgba = np.dstack([np.clip(src, 0, 1), (al > 0.5).astype(np.float32)]); Image.fromarray((rgba * 255).astype(np.uint8)).save('/home/user/blend/r4_col.png')
m = al > 0.5
d = distance_transform_edt(m); d = d / d.max()
dome = np.sqrt(np.clip(d, 0, 1) * (2 - np.clip(d, 0, 1)))          # rounded body
lum = src.mean(-1); det = gaussian_filter(lum, 3.5) - gaussian_filter(lum, 22)   # plate relief from the painting
h = 0.8 * gaussian_filter(dome, 6) + 0.45 * det
h[~m] = 0; h = np.clip(h, 0, None)
Image.fromarray((np.clip(h / h.max(), 0, 1) * 65535).astype(np.uint16)).save('/home/user/blend/r4_h.png')
np.save('/home/user/blend/r4_h.npy', h / h.max()); np.save('/home/user/blend/r4_m.npy', m)
