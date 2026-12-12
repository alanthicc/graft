import numpy as np
from PIL import Image
src = np.asarray(Image.open('/mnt/project-files/graft-repo/bioarmour/player_hunter_gemini_v3.png').convert('RGB')).astype(float)
bg = np.median(np.concatenate([src[:20].reshape(-1,3), src[:, :20].reshape(-1,3)]), 0)
d = np.sqrt(((src - bg) ** 2).sum(-1))
a = np.clip((d - 40) / 80, 0, 1)
from scipy import ndimage
near = d < 150
lab, n = ndimage.label(near)
edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:,0], lab[:,-1]]))) - {0}
outside = np.isin(lab, list(edge))
# also small near-bg holes fully enclosed by cloth tails etc. count as outside if large
a = np.where(outside, a, 1.0)
# unmix the magenta from soft edges
rgb = np.where(a[..., None] > 0.01, (src - bg * (1 - a[..., None])) / np.maximum(a[..., None], 0.01), 0)
rgb = np.clip(rgb, 0, 255)
# drop Gemini's flames under the two nozzles (we draw our own stepped cyan flames)
for cx in (365, 504):
    a[966:, cx-28:cx+28] *= (src[966:, cx-28:cx+28].sum(-1) < 250)  # keep only dark cloth there
# pink fringe left from the magenta: treat as background
import colorsys
r,g,b = [rgb[...,i]/255 for i in range(3)]
mx = np.maximum(np.maximum(r,g),b); mn = np.minimum(np.minimum(r,g),b); sat = (mx-mn)/np.maximum(mx,1e-3)
hue = np.zeros_like(mx)
m_ = (mx==r)&(mx>mn); hue[m_] = ((g-b)[m_]/(mx-mn)[m_])%6
m_ = (mx==g)&(mx>mn); hue[m_] = (b-r)[m_]/(mx-mn)[m_]+2
m_ = (mx==b)&(mx>mn); hue[m_] = (r-g)[m_]/(mx-mn)[m_]+4
hue *= 60
pink = (hue>285)&(hue<342)&(sat>0.28)&outside
a = np.where(pink, 0, a)
ys, xs = np.where(a > 0.5)
y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
print('bbox', x0, y0, x1, y1, 'bg', bg)
rgba = np.dstack([rgb * a[..., None], a * 255])[y0:y1, x0:x1]
H = 112   # art px tall incl. tails (today's ship 106)
W = round((x1 - x0) * H / (y1 - y0))
im = Image.fromarray(rgba.astype(np.uint8), 'RGBA').resize((W, H), Image.LANCZOS)
ar = np.asarray(im).astype(float); al = ar[..., 3:] / 255
col = np.where(al > 0, ar[..., :3] / np.maximum(al, 1e-3), 0)
m = ar[..., 3] > 110
out = np.zeros((H + 2, W + 2, 4), np.uint8)
out[1:-1, 1:-1, :3][m] = np.clip(col[m], 0, 255)
out[1:-1, 1:-1, 3][m] = 255
# 1 px ink outline outside the silhouette
mm = out[..., 3] > 0
ring = np.zeros_like(mm)
for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
    ring |= np.roll(np.roll(mm, dy, 0), dx, 1)
ring &= ~mm
out[ring] = (12, 14, 18, 255)
res = Image.fromarray(out, 'RGBA').quantize(48, method=Image.FASTOCTREE, dither=Image.NONE).convert('RGBA')

CY = [(12,42,44),(35,122,118),(63,200,204),(133,252,251),(220,255,254)]
def flame(img, cx, top, L, w, ph):
    px = img.load()
    for y in range(L):
        t = 1 - y/max(L-1,1)
        half = max(1, round(w/2*(0.3+0.7*t)))
        for x in range(round(cx)-half, round(cx)+half):
            e = min(x-(round(cx)-half), round(cx)+half-1-x)
            k = 1 if e==0 else (2 if e==1 or t<0.35 else (3 if e==2 or t<0.7 else 4))
            if px[x, top+y][3]==0: px[x, top+y] = CY[k]+(255,)
res = res.copy()
sc = H/(y1-y0)
for i,L in enumerate((9,11)):
    r2 = res.copy()
    for cx in (365,504): flame(r2, (cx-x0)*sc+1, int((965-y0)*sc+1), L, 5, i)
    r2.save('v3_cut_f%d.png'%i)
res.save('v3_cut.png'); print(res.size, len(set(map(tuple, np.asarray(res).reshape(-1,4)[np.asarray(res).reshape(-1,4)[:,3]>0]))), 'colours')
