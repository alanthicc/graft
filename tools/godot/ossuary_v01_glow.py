"""Phase-3 breathing glow for the Ossuary restart v01 (bio_os_dmg_glow): the hot cores of the fully spread seam
cracks (bio_os_seam_11, from seam_damage.py), kept where the damaged hull (bio_osd_B) is solid. The game pulses it
over phase 3 as before. The pre-v01 glow is oo_bio_os_dmg_glow. Run after seam_damage.py, from the repo root."""
import numpy as np
from PIL import Image, ImageFilter
ART = 'godot/art'
s = np.asarray(Image.open(f'{ART}/bio_os_seam_11.png').convert('RGBA')).astype(float)
B = np.asarray(Image.open(f'{ART}/bio_osd_B.png').convert('RGBA')).astype(float)[..., 3]
core = s[..., 3] > 250                    # every lit crack pixel
halo = np.asarray(Image.fromarray((core * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.5))).astype(float) / 255
out = np.zeros(s.shape)
out[..., :3] = [255, 150, 70]
out[..., 3] = np.maximum(core * 230, halo * 150) * (B > 200)
out[core, :3] = [255, 200, 130]
Image.fromarray(out.astype(np.uint8), 'RGBA').save(f'{ART}/bio_os_dmg_glow.png')
print('glow px', int(core.sum()))
