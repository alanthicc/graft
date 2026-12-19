# The 3D background's planet maps (Pat picked "3D background", Dec 18 7:12 PM). Same sources and steps as the Blender
# planet (tools/art/blender/planet/prep.py, lights_prep.py), written for Godot's live globe in scripts/bg3d.gd:
#   planet_alb.png    Pat's Gemini surface map, left/right seam closed
#   planet_inf.png    the infection mask (wine-red veins and fields), where the amber speckle shows at night
#   planet_lights.png Pat's night-lights map, crushed and thinned to last bastions, bone-white (gold means pickups)
#   python3 tools/godot/bg3d_prep.py
import os
import numpy as np
from PIL import Image, ImageFilter
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'godot', 'art', 'bg3d')
W, H = 2048, 1024
B = 32

def seam(a):
    mid = (a[:, -1] + a[:, 0]) / 2
    for i in range(B):
        t = (i + 1) / (B + 1)
        a[:, -1 - i] = a[:, -1 - i] * t + mid * (1 - t)
        a[:, i] = a[:, i] * t + mid * (1 - t)
    return a

def main():
    os.makedirs(OUT, exist_ok=True)
    a = np.asarray(Image.open(os.path.join(ROOT, 'art/gen/bioarmour/s2_planet_surface_gemini_v1.png')).convert('RGB')
                   .resize((W, H), Image.LANCZOS)).astype(float) / 255
    a = seam(a)
    Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(os.path.join(OUT, 'planet_alb.png'))
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    red = np.clip((r - (g + b) / 2 - 0.05) * 6, 0, 1)
    Image.fromarray((red * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)).save(os.path.join(OUT, 'planet_inf.png'))
    src = Image.open(os.path.join(ROOT, 'art/gen/bioarmour/planet_lights_pat_2026-12-16.jpg')).convert('RGB').resize((W, H), Image.LANCZOS)
    y = np.clip((np.asarray(src).astype(float).max(2) / 255 - 0.12) / 0.88, 0, 1) ** 1.6
    f = np.ones_like(y)
    for lon0, lon1, lat0, lat1, k in [(-10, 40, 35, 70, 0.08), (100, 145, 20, 50, 0.18), (-100, -60, 25, 50, 0.25), (35, 90, 5, 35, 0.30)]:
        m = np.zeros_like(y)
        m[int((90 - lat1) / 180 * H):int((90 - lat0) / 180 * H), int((lon0 + 180) / 360 * W):int((lon1 + 180) / 360 * W)] = 1
        m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(20))).astype(float) / 255
        f *= 1 - (1 - k) * m
    y = seam(y * f * 0.55)
    bone = np.array([0.94, 0.92, 0.86])
    Image.fromarray((np.clip(y[..., None] * bone, 0, 1) * 255).astype(np.uint8)).save(os.path.join(OUT, 'planet_lights.png'))
    print('bg3d maps written to', OUT)

if __name__ == '__main__':
    main()
