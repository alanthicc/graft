# prepare Pat's Gemini surface map for the globe: seamless left/right, a darker graded albedo, and an infection mask
import numpy as np
from PIL import Image, ImageFilter
src = '/home/user/graft/art/gen/bioarmour/s2_planet_surface_gemini_v1.png'
im = Image.open(src).convert('RGB').resize((2816, 1408), Image.LANCZOS)
a = np.asarray(im).astype(float) / 255
H, W, _ = a.shape
# trim the thin border rows Gemini sometimes leaves, and close the left/right seam with a crossfade
B = 48
w = np.linspace(0, 1, B)[None, :, None]
L = a[:, :B].copy(); R = a[:, -B:].copy()
a[:, -B:] = R * (1 - w) + L[:, ::-1] * 0 + (R * (1 - w) + L * w) * 0 + (R * (1 - w) + (L * w))  # temp, replaced below
a = np.asarray(im).astype(float) / 255
mid = (a[:, -1] + a[:, 0]) / 2
for i in range(B):
    t = (i + 1) / (B + 1)
    a[:, -1 - i] = a[:, -1 - i] * (1 - (1 - t) * 0.0) * t + mid * (1 - t) if False else a[:, -1 - i] * t + mid * (1 - t)
    a[:, i] = a[:, i] * t + mid * (1 - t)
Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save('alb.png')
# infection mask: the wine-red veins and fields (red well above green and blue)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
red = np.clip((r - (g + b) / 2 - 0.05) * 6, 0, 1)
m = Image.fromarray((red * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5))
m.save('inf.png')
print(a.shape, red.mean())
