"""Green-screen keying for AI-made art: turns a flat #00FF00 background into transparency,
keeping see-through parts (wings) partly transparent and removing the green cast from them."""
import numpy as np
from PIL import Image

def key(path, lo=10, hi=150):
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.float32) / 255
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    gr = (g - np.maximum(r, b)) * 255                     # how green a pixel is
    bgmask = gr > 200
    bg = np.median(im[bgmask], axis=0) if bgmask.any() else np.array([0, 1, 0], np.float32)
    a = np.clip((hi - gr) / (hi - lo), 0, 1)
    # un-mix the background from partly covered pixels, then take out any green spill left
    aa = np.maximum(a, 1e-3)[..., None]
    rgb = np.clip((im - (1 - a)[..., None] * bg) / aa, 0, 1)
    rgb[..., 1] = np.minimum(rgb[..., 1], np.maximum(rgb[..., 0], rgb[..., 2]) * 1.02 + 0.02)
    rgb[a < 0.01] = 0
    return np.dstack([rgb, a])

def save(rgba, path):
    Image.fromarray((np.clip(rgba, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(path, optimize=True)
