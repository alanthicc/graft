# Dec 12 (Pat): spearhead face whiter than the bone so it reads like the rest of the family; amber glow in the engine
# port above the head. Edits the keyed colour texture and writes an emission texture for the port.
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
im = np.array(Image.open('r4_col.png')).astype(np.float32) / 255; c = im[..., :3]; H, W = c.shape[:2]
yy, xx = np.mgrid[0:H, 0:W]
FX, FY, RX, RY = 296, 612, 27, 38
lum = c @ np.array([0.3, 0.59, 0.11])
face = (((xx - FX) / RX) ** 2 + ((yy - FY) / RY) ** 2 < 1) & (lum > 0.42)
w = gaussian_filter(face.astype(np.float32), 1.5)[..., None]
white = np.clip(0.5 + 0.6 * lum, 0, 1)[..., None] * np.array([0.99, 0.99, 1.0])
c[:] = c * (1 - w) + white * w
PX, PY = 298, 306
d = np.sqrt(((xx - PX) / 24) ** 2 + ((yy - PY) / 14) ** 2)
g = np.clip(1.15 - d, 0, 1) ** 0.9
amber = np.array([1.0, 0.66, 0.2]); hot = np.array([1.0, 0.92, 0.66])
col = amber * (1 - (g ** 2)[..., None]) + hot * (g ** 2)[..., None]
k = np.clip(g * 1.6, 0, 1)[..., None]
c[:] = c * (1 - k) + col * k
em = np.zeros_like(c); em[:] = col * (g[..., None] ** 0.8)
em += white * w * 0.3   # a little self-light keeps the face pale inside its hood
Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8)).save('r4_col2.png')
Image.fromarray((np.clip(em, 0, 1) * 255).astype(np.uint8)).save('r4_emit.png')
Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8)).crop((220, 260, 380, 680)).resize((320, 840)).save('/tmp/spl/r4touch.png')
