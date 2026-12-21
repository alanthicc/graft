# Recolour the Nacre Clasp's silver to the Hunter's own hull greys (Pat note79): each low-saturation pixel's
# lightness is mapped (x0.92) onto the Hunter sprite's grey ramp (mean colour per lightness band), so the clasp
# takes the hull's exact tint; dark cradle, wine, cyan and the bright core (saturated or very bright) are kept.
import sys, colorsys
from PIL import Image
hunter, *files = sys.argv[1:]
im = Image.open(hunter).convert('RGBA')
bands = {}
for r, g, b, a in im.getdata():
    if a < 200: continue
    h, l, s = colorsys.rgb_to_hls(r/255, g/255, b/255)
    if s > 0.25: continue
    bands.setdefault(min(19, int(l * 20)), []).append((r, g, b, l))
ramp = []
for k in sorted(bands):
    v = bands[k]; n = len(v)
    if n < 8: continue
    ramp.append((sum(c[3] for c in v)/n, tuple(sum(c[i] for c in v)/n for i in range(3))))
def at(l):
    if l <= ramp[0][0]: return tuple(c * l / max(ramp[0][0], 1e-3) for c in ramp[0][1])
    for (l0, c0), (l1, c1) in zip(ramp, ramp[1:]):
        if l <= l1:
            t = (l - l0) / (l1 - l0)
            return tuple(c0[i] + (c1[i] - c0[i]) * t for i in range(3))
    lt, ct = ramp[-1]
    return tuple(min(255, c + (l - lt) * 255) for c in ct)
for f in files:
    src = Image.open(f).convert('RGBA'); px = src.load(); w, h = src.size; n = 0
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0: continue
            hh, l, s = colorsys.rgb_to_hls(r/255, g/255, b/255)
            if s > 0.25 or l > 0.93: continue
            c = at(l * 0.92)
            px[x, y] = (int(round(c[0])), int(round(c[1])), int(round(c[2])), a); n += 1
    src.save(f); print(f, n)
