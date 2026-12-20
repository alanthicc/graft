"""Cut Pat's Gemini TALON lance sheet (art/gen/fx/talon_lance_gemini_v1.png, Dec 19 21:03 CST) into game sprites.

Three lances (Focus spear at tier 1/2/3) and the bronze halo ring. The sheet is glow on black, so black is
transparent: colour is unpremultiplied from brightness. The ring is lifted off the lances (each ring pixel is
refilled from the lance just above it) and kept as its own sprite. Shrunk 1/8 with a box filter, then reduced
to 32 colours (art rule 7). Out: godot/art/fx_talon_lance1..3.png, fx_talon_halo.png
"""
import sys
import numpy as np
from PIL import Image

SRC = sys.argv[1] if len(sys.argv) > 1 else "art/gen/fx/talon_lance_gemini_v1.png"
OUT = sys.argv[2] if len(sys.argv) > 2 else "godot/art"
K = 8
BOXES = [(130, 140, 256, 812), (456, 95, 696, 815), (798, 50, 1124, 845)]

im = np.array(Image.open(SRC).convert("RGB")).astype(float)

def ring_mask(a, loose=False):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    if not loose:
        return (r > 110) & (r > g + 25) & (r > b + 55)
    m = (r > 45) & (r > g + 8) & (r > b + 20)
    # grow it 4 px so the ring's dark rim goes too
    for _ in range(4):
        m = m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
    return m

def to_sprite(rgb, k):
    h, w = rgb.shape[:2]
    h2, w2 = h // k, w // k
    rgb = rgb[: h2 * k, : w2 * k].reshape(h2, k, w2, k, 3).mean(axis=(1, 3))
    a = np.clip(rgb.max(axis=2) / 255.0 * 1.35, 0, 1)
    a[a < 0.06] = 0
    col = np.where(a[..., None] > 0, np.clip(rgb / np.maximum(a[..., None], 1e-3), 0, 255), 0)
    out = np.dstack([col, a * 255]).astype(np.uint8)
    img = Image.fromarray(out, "RGBA")
    q = img.quantize(colors=32, method=Image.Quantize.FASTOCTREE).convert("RGBA")
    # keep the alpha steps from the original (quantize can merge them)
    qa = np.array(q); qa[..., 3] = out[..., 3]
    qa[..., 3] = (np.round(qa[..., 3] / 64.0) * 64).clip(0, 255)   # four alpha steps, no smooth fade
    return Image.fromarray(qa, "RGBA")

halo = None
for i, (x0, y0, x1, y1) in enumerate(BOXES):
    c = im[y0:y1, x0:x1].copy()
    m = ring_mask(c)
    if m.any():
        mfill = ring_mask(c, True)
        if i == 2:
            ys, xs = np.where(m)
            rr = np.zeros_like(c); rr[m] = c[m]
            rr = rr[ys.min() - 4: ys.max() + 5, xs.min() - 4: xs.max() + 5]
            halo = rr
        for x in range(c.shape[1]):
            col = mfill[:, x]
            if not col.any(): continue
            top = np.argmax(col)
            src = c[max(0, top - 4), x]
            c[col, x] = src
    to_sprite(c, K).save(f"{OUT}/fx_talon_lance{i + 1}.png")
if halo is not None:
    hr = halo.astype(float)
    h, w = hr.shape[:2]
    h2, w2 = h // K, w // K
    hr = hr[: h2 * K, : w2 * K].reshape(h2, K, w2, K, 3).max(axis=(1, 3))
    a = (hr.max(axis=2) > 60).astype(float)
    out = np.dstack([hr, a * 255]).astype(np.uint8)
    Image.fromarray(out, "RGBA").save(f"{OUT}/fx_talon_halo.png")
for n in ["fx_talon_lance1", "fx_talon_lance2", "fx_talon_lance3", "fx_talon_halo"]:
    print(n, Image.open(f"{OUT}/{n}.png").size)
