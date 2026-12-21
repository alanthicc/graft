#!/usr/bin/env python3
"""Cut Pat's Gemini Wren busts (Dec 21) into the story box portraits pf_wren_0/2/4/6 (144x144).
0 calm, 2 calm blink, 4 fury, 6 fury blink. Blink frames: eyes painted shut here.
Sources: tools/godot/src/wren_bust/{calm,angry}.png; old pixel busts kept in tools/godot/src/pf_wren_old/.
Usage: python3 tools/godot/wren_portrait.py [--preview out.png]"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw
from collections import deque

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "src", "wren_bust")
ART = os.path.join(HERE, "..", "..", "art")
CROP = (185, 60, 865, 740)            # square, head and collar
OUT = 144
EYES = {"calm": [(507, 365, 570, 402), (627, 370, 680, 402)],
        "angry": [(507, 367, 568, 398), (633, 372, 677, 402)]}
INK = (46, 28, 22)

def key_bg(a):
    """Flood fill the flat light grey from the crop border; returns alpha."""
    h, w, _ = a.shape
    bg = np.array([236, 236, 235])
    near = np.abs(a.astype(int) - bg).max(2) < 18
    seen = np.zeros((h, w), bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if near[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if near[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and near[ny, nx] and not seen[ny, nx]:
                seen[ny, nx] = True; q.append((ny, nx))
    return np.where(seen, 0, 255).astype(np.uint8)

def shut(im, boxes):
    """Paint the eyes shut: skin over the eye, a curved lid line across it."""
    a = np.asarray(im).copy()
    for (x0, y0, x1, y1) in boxes:
        x0 -= 4; x1 += 4; y0 -= 2; y1 += 3
        below = a[y1 + 6:y1 + 18, x0 + 8:x1 - 8].reshape(-1, 3)
        above = a[max(0, y0 - 2):y0 + 2, x0 + 8:x1 - 8].reshape(-1, 3)
        sb = np.median(below, 0); sa = np.median(above, 0)
        cx, cy, rx, ry = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2
        for y in range(y0, y1 + 1):
            u = (y - y0) / max(1, y1 - y0)
            col = sa * (1 - u) + sb * u
            for x in range(x0, x1 + 1):
                if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.0:
                    a[y, x] = col
    out = Image.fromarray(a)
    d = ImageDraw.Draw(out)
    for (x0, y0, x1, y1) in boxes:
        ym = y0 + 0.62 * (y1 - y0)
        pts = [(x0 + (x1 - x0) * t, ym + 7 * np.sin(np.pi * t)) for t in np.linspace(0, 1, 24)]
        d.line(pts, fill=INK, width=7, joint="curve")
        d.line([(x1 - 2, pts[-1][1]), (x1 + 6, ym - 4)], fill=INK, width=5)   # outer lash flick
    return out

def cut(im):
    c = im.crop(CROP)
    a = np.asarray(c)
    al = key_bg(a)
    rgba = np.dstack([a, al]).astype(np.float32)
    rgba[..., :3] *= rgba[..., 3:4] / 255.0                    # premultiply for a clean shrink
    small = Image.fromarray(rgba.astype(np.uint8), "RGBA").resize((OUT, OUT), Image.LANCZOS)
    s = np.asarray(small).astype(np.float32)
    alpha = s[..., 3]
    rgb = np.where(alpha[..., None] > 0, s[..., :3] * 255.0 / np.maximum(alpha[..., None], 1), 0)
    rgb = np.clip(rgb, 0, 255).astype(np.uint8)
    q = Image.fromarray(rgb).quantize(64, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
    hard = np.where(alpha > 110, 255, 0).astype(np.uint8)    # crisp pixel edge, ink line keeps the outline
    return Image.fromarray(np.dstack([np.asarray(q), hard]), "RGBA")

def main():
    frames = {}
    for n, base in (("calm", 0), ("angry", 4)):
        im = Image.open(os.path.join(SRC, n + ".png")).convert("RGB")
        frames[base] = cut(im)
        frames[base + 2] = cut(shut(im, EYES[n]))
    for k, f in frames.items():
        f.save(os.path.join(ART, "pf_wren_%d.png" % k))
    if "--preview" in sys.argv:
        out = sys.argv[sys.argv.index("--preview") + 1]
        B = [(11, 18, 32), (17, 32, 58), (26, 51, 82), (36, 73, 106)]
        tiles = []
        old = os.path.join(HERE, "src", "pf_wren_old", "pf_wren_0.png")
        for f in [Image.open(old).convert("RGBA")] + [frames[k] for k in (0, 2, 4, 6)]:
            t = Image.new("RGBA", (OUT, OUT))
            dd = ImageDraw.Draw(t)
            for k in range(12):
                u = k / 11.0
                dd.rectangle([0, k * OUT // 12, OUT, (k + 1) * OUT // 12], fill=B[min(3, int(u * u * 4))] + (255,))
            t.alpha_composite(f)
            tiles.append(t.resize((OUT * 2, OUT * 2), Image.NEAREST))
        sheet = Image.new("RGB", (len(tiles) * (OUT * 2 + 12) + 12, OUT * 2 + 24), (22, 20, 28))
        for i, t in enumerate(tiles):
            sheet.paste(t.convert("RGB"), (12 + i * (OUT * 2 + 12), 12))
        sheet.save(out)

if __name__ == "__main__":
    main()
