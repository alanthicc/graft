#!/usr/bin/env python3
"""The colour and the glow of the enemy's bullets (Pat, Jan 1 2027: "blue, i think it should be this blue").
Reads the red originals in art/gen/red_bullets/ and writes, in godot/:
  art/pb_thorn*, pb_lance*, pb_blade*   the bullets that never graft: a white heart and an electric blue edge, same shapes
  art/bullet_glow.png, data/bullet_glow.json   every bullet's own outline spread and faded out, blue strong and pink soft, one atlas
Run from the repo root, then `godot --headless --path godot --import`."""
import glob, json, os, re
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt

RAMP = [(0.0, (8, 20, 110)), (0.20, (16, 48, 255)), (0.40, (48, 104, 255)), (0.54, (112, 166, 255)), (0.64, (236, 243, 255)), (1.0, (255, 255, 255))]
BLUE_R, PINK_R = 9, 8          # how far the glow reaches, art px

def blue(im):
    a = np.asarray(im.convert("RGBA")).astype(float)
    v = (a[..., 0] * 0.5 + (a[..., 1] + a[..., 2]) * 0.25) / 255.0
    out = a.copy()
    for c in range(3):
        out[..., c] = np.interp(v, [r[0] for r in RAMP], [r[1][c] for r in RAMP])
    out[a[..., 3] == 0] = 0
    return Image.fromarray(out.round().astype("uint8"), "RGBA")

def glow(im, key):
    on = np.asarray(im.convert("RGBA"))[::2, ::2, 3] > 127
    danger = re.match(r"pb_(thorn|lance|blade)", key) is not None
    r = BLUE_R if danger else PINK_R
    on = np.pad(on, r)
    u = np.clip(1.0 - distance_transform_edt(~on) / (r + 0.5), 0, 1)
    q = u * u
    if danger:
        k = 0.34 if "lance" in key else 0.8      # the Admiral's long spears lie close: theirs is thinner, or it turns into a blob
        rgb = (0.10 + 0.25 * q, 0.30 + 0.35 * q, np.ones_like(q))
    else:
        k = PINK_A
        rgb = (np.ones_like(q), 0.16 + 0.34 * q, 0.60 + 0.24 * q)
    return Image.fromarray((np.dstack([*rgb, q * k]) * 255).round().astype("uint8"), "RGBA")

PINK_A = 0.62
if __name__ == "__main__":
    for f in sorted(glob.glob("art/gen/red_bullets/*.png")):
        blue(Image.open(f)).save("godot/art/" + os.path.basename(f), optimize=True)
    items = []
    for f in sorted(glob.glob("godot/art/pb_*.png")):
        k = os.path.basename(f)[:-4]
        if k.startswith("pb_shot"): continue
        items.append((k, glow(Image.open(f), k)))
    items.sort(key=lambda q: (-q[1].height, q[0]))
    x = y = row = 0; at = {}; W = 1024
    for k, im in items:
        if x + im.width > W: x = 0; y += row + 1; row = 0
        at[k] = [x, y, im.width, im.height]
        x += im.width + 1; row = max(row, im.height)
    sheet = Image.new("RGBA", (W, y + row))
    for k, im in items: sheet.paste(im, tuple(at[k][:2]))
    sheet.save("godot/art/bullet_glow.png", optimize=True)
    json.dump(at, open("godot/data/bullet_glow.json", "w"), separators=(",", ":"))
    print(len(items), "glows", sheet.size)
