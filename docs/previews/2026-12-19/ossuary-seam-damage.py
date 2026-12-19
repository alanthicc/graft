# Mockup (note 24 "damage you can see"): the Ossuary's own plate seams light up and spread as it loses health.
import numpy as np
from PIL import Image, ImageFilter
import heapq
src = Image.open('/home/claude/graft/godot/art/bio_os_dmg.png').convert('RGBA')
A = np.asarray(src).astype(float)
rgb, al = A[..., :3], A[..., 3]
L = rgb @ [0.299, 0.587, 0.114]
H, W = L.shape
# seams: darker than their surroundings inside the hull (the dark wine lines between bone plates)
blur = np.asarray(Image.fromarray(L.astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(float)
seam = (al > 200) & (L < blur - 30) & (L < 95)
from scipy import ndimage
lab, n = ndimage.label(seam, structure=np.ones((3,3)))
sz = ndimage.sum(seam, lab, range(1, n+1))
keep = np.isin(lab, 1 + np.nonzero(sz >= 40)[0])
seam = keep
# ignore the hair at the top (only the shell from row 90 down)
seam[:90] = False
# damage spreads from three hit points along the seam network (geodesic distance through seam pixels)
seeds = [(150, 121), (215, 70), (230, 175)]
dist = np.full(L.shape, np.inf)
pq = []
for y, x in seeds:
    ys, xs = np.nonzero(seam)
    i = np.argmin((ys - y) ** 2 + (xs - x) ** 2)
    dist[ys[i], xs[i]] = 0; heapq.heappush(pq, (0.0, ys[i], xs[i]))
while pq:
    d, y, x = heapq.heappop(pq)
    if d > dist[y, x]: continue
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            ny, nx = y + dy, x + dx
            if 0 <= ny < H and 0 <= nx < W:
                step = 1.0 if seam[ny, nx] else 6.0   # cracks can jump short gaps of bone, slowly
                if (dy or dx) and d + step < dist[ny, nx] and step < 6.0 or (step == 6.0 and d + step < dist[ny, nx] and al[ny, nx] > 200 and d < 400):
                    if d + step < dist[ny, nx]:
                        dist[ny, nx] = d + step; heapq.heappush(pq, (d + step, ny, nx))
lit_all = seam & np.isfinite(dist)
order = np.sort(dist[lit_all])
def frame(f):
    out = A.copy()
    if f > 0:
        cut = order[min(len(order) - 1, int(f * len(order)))]
        on = lit_all & (dist <= cut)
        front = on & (dist > cut - 25)
        g = np.zeros((H, W)); g[on] = 1.0; g[front] = 1.4
        halo = np.asarray(Image.fromarray((np.clip(g, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(float) / 255
        soot = np.asarray(Image.fromarray((on * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5))).astype(float) / 255
        out[..., :3] *= (1 - 0.35 * soot[..., None])
        hot = np.array([220, 70, 25.0]); core = np.array([255, 170, 90.0])
        out[..., :3] = out[..., :3] + halo[..., None] * hot * 0.38 * (al[..., None] > 0)
        inner = on & ndimage.binary_erosion(seam, structure=np.ones((3,3)))
        out[on, :3] = np.array([110, 26, 14.0])
        out[inner, :3] = hot
        out[inner & front, :3] = core
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGBA')
labels = ['full health', '70%', '40%', '15%']
fs = [0.0, 0.3, 0.6, 0.92]
sheet = Image.new('RGB', (W * 4 * 2, H * 2 + 30), (8, 7, 14))
from PIL import ImageDraw
d = ImageDraw.Draw(sheet)
for i, f in enumerate(fs):
    im = frame(f)
    bg = Image.new('RGBA', (W, H), (8, 7, 14, 255)); bg.alpha_composite(im)
    sheet.paste(bg.convert('RGB').resize((W * 2, H * 2), Image.NEAREST), (i * W * 2, 30))
    d.text((i * W * 2 + 10, 8), labels[i], fill=(220, 210, 200))
sheet.save('/tmp/seam/seams.png'); print(seam.sum(), lit_all.sum())
