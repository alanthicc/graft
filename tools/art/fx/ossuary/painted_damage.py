"""Painted damaged Ossuary hull (Dec 15, Pat generation): replaces the procedural phase-3 hull
(bio_os_dmg from damage.py) with Pat's reference-edit painting, registered identity against the
reference crop (silhouette IoU 0.994, scale 1.0, offset 0; orb/keel landmarks <1 source px).
The breathing seam glow (bio_os_dmg_glow, damage.py) is retained and drawn on top in osDraw.

Cut replicates tools/art/fx/bioarmour/cutb4.py (magenta unmix/despill, crop to the ORIGINAL
source bbox so registration holds, shrink to 240 wide + ink ring = 242x331), then hull-only:
the six part layers (bio_b4_TL/BL/TR/BR/AL/AR) are masked out dilated ~2px and the result is
clipped to the bio_b4 hull alpha, so separate parts never double-draw or look moved.
Reads art/gen/bioarmour/ossuary-damaged-pat-2026-12-15.png, writes art/pixel/bio_os_dmg.png.
Manifest dims unchanged (242x331). Usage: python3 tools/art/fx/ossuary/painted_damage.py
"""
import os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
SRC = os.path.join(ROOT, 'art/gen/bioarmour/ossuary-damaged-pat-2026-12-15.png')
REF = os.path.join(ROOT, 'art/gen/bioarmour/bioarmour_boss_v4_gemini_v1.png')
PIX = os.path.join(ROOT, 'art/pixel')


def alpha_of(path):
    src = np.array(Image.open(path).convert('RGB')).astype(np.float32) / 255
    m = np.clip((np.minimum(src[..., 0], src[..., 2]) - src[..., 1] - 0.25) / 0.45, 0, 1)
    return src, 1 - m


# crop box from the original source, so the painting lands exactly on the hull
_, ra = alpha_of(REF)
ys, xs = np.where(ra > 0.5)
y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1

src, alpha = alpha_of(SRC)
rgb = src.copy()
lim = np.minimum(rgb[..., 0], rgb[..., 2])
ex = np.clip(lim - rgb[..., 1] - 0.08, 0, None)
rgb[..., 0] -= ex * 0.9
rgb[..., 2] -= ex * 0.9
rgb, alpha = rgb[y0:y1, x0:x1], alpha[y0:y1, x0:x1]
H, W = alpha.shape
wa, ha = 240, round(H * 240 / W)
c = np.array(Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).resize((wa, ha), Image.LANCZOS)).astype(np.float32) / 255
a = np.array(Image.fromarray((alpha * 255).astype(np.uint8)).resize((wa, ha), Image.BOX)).astype(np.float32) / 255
c = np.array(Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).filter(
    ImageFilter.UnsharpMask(radius=1.2, percent=70, threshold=2))).astype(np.float32) / 255
solid = a > 0.5
s2 = np.pad(solid, 1)
c2 = np.pad(c, ((1, 1), (1, 1), (0, 0)))
p = np.pad(s2, 1)
ring = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~s2
o = np.zeros(s2.shape + (4,), np.uint8)
o[s2, :3] = np.clip(c2[s2] * 255 + 0.5, 0, 255)
o[s2, 3] = 255
o[ring] = [12, 14, 18, 255]
assert o.shape == (331, 242, 4), o.shape

# hull-only: mask the six part layers (dilated ~2px), clip to the bio_b4 hull alpha
hull = np.array(Image.open(os.path.join(PIX, 'bio_b4.png')).convert('RGBA'))
parts = np.zeros((331, 242), bool)
for k in ('TL', 'BL', 'TR', 'BR', 'AL', 'AR'):
    parts |= np.array(Image.open(os.path.join(PIX, f'bio_b4_{k}.png')).convert('RGBA'))[..., 3] > 0
parts = ndimage.binary_dilation(parts, iterations=2)
keep = (hull[..., 3] > 0) & ~parts
o[~keep] = 0
o[parts & (hull[..., 3] > 0)] = hull[parts & (hull[..., 3] > 0)]  # original torn rim under/around parts, no halo gap
Image.fromarray(o, 'RGBA').save(os.path.join(PIX, 'bio_os_dmg.png'), optimize=True)
print('bio_os_dmg', o.shape, 'kept px', int(keep.sum()), 'hull px', int((hull[..., 3] > 0).sum()),
      'bytes', os.path.getsize(os.path.join(PIX, 'bio_os_dmg.png')))
