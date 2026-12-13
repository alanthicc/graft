# Dec 13: the infected planet's 40 Blender steps (render2.py, 900x1280 = 2x art) -> bio_pl_00..39 for the game.
# Filtered shrink to 450x640 art px, darkened to 72% so it stays under the bullets, then ONE shared 64-colour palette
# for all steps (so neighbouring steps crossfade without colour flicker), saved doubled like every art/pixel sprite.
import sys, os, glob, json, numpy as np
from PIL import Image
SRC, ROOT = sys.argv[1], sys.argv[2]
GAIN = 0.72
fs = sorted(glob.glob(os.path.join(SRC, 'f_*.png')))
def load(f):
    im = Image.open(f).convert('RGBA').resize((450, 640), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32) / 255
    rgb = np.clip(a[..., :3] * a[..., 3:] * GAIN, 0, 1)
    return rgb, a[..., 3]
frames = [load(f) for f in fs]
# shared palette from a strip of every 4th step
strip = np.concatenate([fr[0][fr[1] > 0.05] for fr in frames[::4]])[None]
pal = Image.fromarray((strip * 255 + 0.5).astype(np.uint8), 'RGB').quantize(64, method=Image.MEDIANCUT)
man_p = os.path.join(ROOT, 'art/pixel/manifest.json'); man = json.load(open(man_p))
for i, (rgb, al) in enumerate(frames):
    q = Image.fromarray((rgb * 255 + 0.5).astype(np.uint8), 'RGB').quantize(palette=pal, dither=Image.NONE).convert('RGB')
    o = np.dstack([np.asarray(q), (np.clip(al * 1.4, 0, 1) * 255).astype(np.uint8)])
    k = f'bio_pl_{i:02d}'
    Image.fromarray(o, 'RGBA').resize((900, 1280), Image.NEAREST).save(os.path.join(ROOT, 'art/pixel', k + '.png'), optimize=True)
    man[k] = {'w': 450, 'h': 640}
man.pop('bio_planet', None)
json.dump(man, open(man_p, 'w'), indent=1, sort_keys=True)
print(len(frames), 'steps')
