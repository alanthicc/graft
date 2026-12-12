#!/usr/bin/env python3
"""Fast fighter (bio family, Dec 12): Pat's Gemini picture with the little cloth strip clipped off (Pat: "You can clip
that little scarf off") and the violet thruster glow taken out (the game draws its own flame). Writes the cleaned
picture next to the original; bank frames are made from it by tools/art/blender/bank_frames.py."""
import numpy as np
from PIL import Image
S = 'art/gen/bioarmour/fam_fighter_gemini_v1.png'
a = np.asarray(Image.open(S).convert('RGB')).astype(np.int16).copy(); H, W, _ = a.shape
MG = np.array([252, 4, 251])
f = a.astype(np.float32) / 255; mx = f.max(-1); mn = f.min(-1); sat = (mx - mn) / np.maximum(mx, 1e-3)
# 1. everything above the thruster cap: the strip's upper part and the glow
a[:425, 380:540] = MG
# 2. where the strip crosses the cap and spine, the right half takes the mirrored left half (the body is symmetric)
a[420:480, W // 2:492] = a[420:480, W - 1 - np.arange(W // 2, 492)]
# 3. what is left of the violet glow over the cap goes back to the background
r, g, b = a[..., 0], a[..., 1], a[..., 2]; gl = (r > g + 50) & (b > g + 50); gl[440:] = False; a[gl] = MG
Image.fromarray(a.astype(np.uint8)).save(S.replace('_v1', '_v1_clean'))
