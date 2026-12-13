# Ossuary (bio Stage 2 end boss) tumble frames: each gun cluster / cannon arm layer (bio_b4_TL..AR) cut to its box and
# turned in 8 steps of 45 degrees at art size (supersampled turn, then a hard alpha edge so it stays pixel art).
# Writes art/pixel/bio_os_<K>_r0..7 (stored doubled, NEAREST) and their manifest entries; prints each box centre.
import json, os
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
PIX = os.path.join(ROOT, 'art', 'pixel')
man = json.load(open(os.path.join(PIX, 'manifest.json')))
N = 8
for k in ['TL', 'BL', 'TR', 'BR', 'AL', 'AR']:
    im = Image.open(os.path.join(PIX, f'bio_b4_{k}.png')).convert('RGBA')
    l, t, r, b = im.getbbox()
    crop = im.crop((l, t, r, b))
    w, h = crop.size; D = int(np.ceil(np.hypot(w, h))) + 2
    pad = Image.new('RGBA', (D, D)); pad.alpha_composite(crop, ((D - w) // 2, (D - h) // 2))
    print(k, 'centre', round(l + w / 2, 1), round(t + h / 2, 1), 'frame', D)
    S = 4
    big = pad.resize((D * S, D * S), Image.NEAREST)
    for i in range(N):
        if i == 0: fr = pad
        else:
            # premultiplied turn so the transparent edge does not darken the colours
            a = np.asarray(big).astype(np.float32) / 255; pm = a.copy(); pm[..., :3] *= pm[..., 3:4]
            rot = np.stack([np.asarray(Image.fromarray((pm[..., c] * 255).astype(np.uint8)).rotate(-i * 360 / N, Image.BICUBIC)) for c in range(4)], -1).astype(np.float32) / 255
            sm = rot.reshape(D, S, D, S, 4).mean((1, 3))
            al = sm[..., 3]; col = np.where(al[..., None] > 1e-3, sm[..., :3] / np.maximum(al[..., None], 1e-3), 0)
            out = np.zeros((D, D, 4), np.uint8); keep = al > 0.45
            out[..., :3] = np.clip(col * 255, 0, 255).astype(np.uint8); out[..., 3] = np.where(keep, 255, 0)
            fr = Image.fromarray(out)
        key = f'bio_os_{k}_r{i}'
        fr.resize((D * 2, D * 2), Image.NEAREST).save(os.path.join(PIX, key + '.png'), optimize=True)
        man[key] = {'w': D, 'h': D}
with open(os.path.join(PIX, 'manifest.json'), 'w') as f: json.dump(man, f, indent=1, sort_keys=True)
