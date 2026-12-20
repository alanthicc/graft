# ChatGPT's SHEAR sword concept, its real silhouette (Dec 20, true-art A/B): trim the source to its alpha, shrink it to
# a 64 x 256 master the game resizes to the sword's size, keeping alpha and the luminance (recoloured in-game into
# SHEAR's ramp in stepped bands). Usage: shear_sword_art.py SRC OUT
import sys
import numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGBA')
a = np.asarray(im)[:, :, 3]
ys, xs = np.where(a > 40)
im = im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
print('trimmed', im.size, 'aspect w/h %.3f' % (im.size[0] / im.size[1]))
im = im.resize((64, 256), Image.LANCZOS)
arr = np.asarray(im).astype(float)
lum = (0.3 * arr[:, :, 0] + 0.59 * arr[:, :, 1] + 0.11 * arr[:, :, 2])
lum = np.clip(lum / max(1.0, np.percentile(lum[arr[:, :, 3] > 60], 99)) * 255.0, 0, 255)
o = np.zeros((256, 64, 4), np.uint8)
o[:, :, 0] = lum; o[:, :, 1] = lum; o[:, :, 2] = lum; o[:, :, 3] = arr[:, :, 3]
Image.fromarray(o, 'RGBA').save(out)
