# GRAFT, Dec 1 (Pat): the Gemini Hollow Dreadnought phase 2, turned from gore to metal.
# Pat: "Feel free to alter it to show more metal than gore. This isn't a horror game after all."
# Every red flesh pixel is relit as gunmetal by its own brightness, so the generator's shading and its ribbed
# texture survive as plating, cabling and panel seams. Only the four wing ports keep their red (they read as hot
# vents and give the guns a mark to aim at).
#   python3 tools/art/gen/dread_p2_metal.py SRC.png OUT.png
import sys
import numpy as np
from PIL import Image

GUN = np.array([(0x13, 0x17, 0x1f), (0x23, 0x2a, 0x39), (0x37, 0x41, 0x55), (0x56, 0x63, 0x7c), (0x86, 0x95, 0xad), (0xcd, 0xd6, 0xe3)], np.float32)
PORTS = [(217, 472, 31), (396, 396, 31), (984, 396, 31), (1159, 472, 31)]

def ramp(t, pal):
    t = np.clip(t, 0, 1) * (len(pal) - 1); i = np.minimum(t.astype(int), len(pal) - 2); f = (t - i)[..., None]
    return pal[i] * (1 - f) + pal[i + 1] * f

def metal(src, keep_extra=(), ports=True):
    s = src.astype(np.float32); r, g, b = s[..., 0], s[..., 1], s[..., 2]
    bg = (r - g > 90) & (b - g > 90) & (r > 150) & (b > 150)
    red = (r > g + 28) & (r > b + 12) & ~bg
    h, w = r.shape; yy, xx = np.mgrid[0:h, 0:w]
    keep = np.zeros_like(red)
    for cx, cy, rad in (PORTS if ports else []) + list(keep_extra): keep |= (xx - cx) ** 2 + (yy - cy) ** 2 < rad ** 2
    L = (0.5 * r + 0.35 * g + 0.15 * b) / 255
    t = np.clip((L - 0.06) / 0.62, 0, 1) ** 0.85            # flesh sits dark: lift it into the gunmetal ramp
    m = ramp(t, GUN)
    out = s.copy(); sel = red & ~keep
    out[sel] = m[sel]
    return out.clip(0, 255).astype(np.uint8)

EYE = (692, 186, 60)      # the eye-open image: the eye itself stays as Gemini drew it
if __name__ == '__main__':
    extra = [EYE] if len(sys.argv) > 3 and sys.argv[3] == 'eye' else []
    Image.fromarray(metal(np.asarray(Image.open(sys.argv[1]).convert('RGB')), extra)).save(sys.argv[2])

# ---- onto the game's texel grid, in the Dreadnought's own ramps (gunmetal, brass, plume, the port's red core) ----
def hx(c): return tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))
OL = hx('#090b13'); DARK = hx('#0f1420')
GUNR = [hx(c) for c in ('#13171f', '#232a39', '#374155', '#56637c', '#8695ad', '#cdd6e3')]
BRASS = [hx(c) for c in ('#3a2608', '#7a5414', '#b8862a', '#e8c25a', '#fff0b0')]
PLUME = [hx(c) for c in ('#1b2f8a', '#2f62e8', '#6aa8ff', '#bfe2ff', '#ffffff')]
CORE = [hx(c) for c in ('#300006', '#7a0512', '#c81428', '#ff4048')]
STEELB = [hx(c) for c in ('#243150', '#3a4d74', '#5a74a0', '#8aa6cc')]   # the blue-grey of the pylons and nacelles
FLESH = [hx(c) for c in ('#1c0507', '#3a0c11', '#5e151b', '#842628', '#a8443e', '#cc7262')]   # Dec 1 (Pat): the gore stays, in its own ramp
EYEP = [hx(c) for c in ('#6e4a48', '#a8847a', '#d8c0aa', '#f6ead8', '#6a2a08', '#c85a10', '#ff9a2a')]   # the eye: sclera, iris
PAL = np.array([OL, DARK] + GUNR + BRASS + PLUME + CORE + STEELB + FLESH + EYEP, np.float32)
W8 = np.array([0.30, 0.59, 0.11], np.float32) ** 0.5

def texels(img, w, eye=None, mean=False):
    s = img.astype(np.float32); r, g, b = s[..., 0], s[..., 1], s[..., 2]
    bg = (r > g + 50) & (b > g + 50) & (r > 120) & (b > 120)          # the magenta and its blended edge
    ys, xs = np.where(~bg); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    cell = (x1 - x0) / (w - 2); h = int(round((y1 - y0) / cell)) + 2
    d = (((s[..., None, :] - PAL) * W8) ** 2).sum(-1)
    ci = np.arange(len(PAL)); is_core = (ci >= 2 + 6 + 5 + 5) & (ci < 2 + 6 + 5 + 5 + 4)
    hot = (r > 45) & (r > g * 2) & (r > b * 1.5)               # only the ports' own red may use the red core ramp
    d[~hot] += is_core * 1e9
    is_eye = ci >= len(PAL) - len(EYEP)
    yy, xx = np.mgrid[0:r.shape[0], 0:r.shape[1]]
    in_eye = np.zeros_like(hot) if eye is None else (xx - eye[0]) ** 2 + (yy - eye[1]) ** 2 < eye[2] ** 2
    d[~in_eye] += is_eye * 1e9                                  # the eye's colours stay in the eye
    idx = d.argmin(-1)
    px = np.zeros((h, w, 4), np.uint8); solid = np.zeros((h, w), bool)
    for j in range(h - 2):
        for i in range(w - 2):
            a, bb = int(y0 + (j + 0.2) * cell), int(y0 + (j + 0.8) * cell) + 1
            c, dd = int(x0 + (i + 0.2) * cell), int(x0 + (i + 0.8) * cell) + 1
            k = idx[a:bb, c:dd][~bg[a:bb, c:dd]]
            if k.size < (bb - a) * (dd - c) * 0.5: continue
            v = np.bincount(k, minlength=len(PAL)).argmax()
            if mean:                                   # small sprites: snap the cell's mean colour (steadier on soft art)
                cs = s[a:bb, c:dd][~bg[a:bb, c:dd]].mean(0); dv = (((cs - PAL) * W8) ** 2).sum(-1)
                dv[is_core] += 1e9; dv[is_eye] += 1e9; v = dv.argmin()
            px[j + 1, i + 1, :3] = PAL[v]; px[j + 1, i + 1, 3] = 255; solid[j + 1, i + 1] = True
    # drop the generator's outline at the silhouette edge and draw a clean one-texel line of our own
    grow = lambda m: m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
    ol = (np.abs(px[..., :3].astype(int) - OL).sum(-1) < 4) & solid
    strip = ol & grow(~solid); px[strip] = 0; solid &= ~strip
    o = grow(solid) & ~solid; px[o, :3] = OL; px[o, 3] = 255
    return px
