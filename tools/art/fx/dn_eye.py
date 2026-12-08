# GRAFT, Dec 8 (Pat: "what about making the exposed iris/eye ball track you like the stage 5 background does"):
# the eye in the torn-open bridge splits into three layers. The hull keeps an empty socket (the iris painted out with
# the eye's own white), the iris (with its slit pupil) is a sprite the game slides toward you, and the lids are an
# overlay drawn over it so the iris tucks under them at the edges. The glint stays where the light puts it (top left).
import numpy as np
from scipy import ndimage

EYE = (271.5, 291.0, 24.5, 17.5)       # the eye white: centre and half-axes, hull art px
IRIS = (271.5, 293.0, 19.0, 17.0)      # where the iris may be found
PUPIL = (271.0, 292.0, 4.5, 13.5)
BOX = (240, 266, 304, 318)             # the crop that holds the eye and its lids

def _ell(h, w, ox, oy, e):
    yy, xx = np.mgrid[:h, :w]; cx, cy, rx, ry = e
    return ((xx + ox + 0.5 - cx) / rx) ** 2 + ((yy + oy + 0.5 - cy) / ry) ** 2 <= 1

def split(hull):
    x0, y0, x1, y1 = BOX
    px = hull[y0:y1, x0:x1].copy(); h, w = px.shape[:2]
    rgb = px[..., :3].astype(int); R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    white = _ell(h, w, x0, y0, EYE)
    iris = _ell(h, w, x0, y0, IRIS) & (((R > 190) & (G > 70) & (B < 170)) | _ell(h, w, x0, y0, PUPIL))
    iris = ndimage.binary_closing(iris, iterations=1) & _ell(h, w, x0, y0, IRIS)
    glint = white & (R > 170) & (G > 170) & (B > 170) & ~_ell(h, w, x0, y0, PUPIL)
    glint = ndimage.binary_dilation(glint, iterations=1) & white & ~iris | glint
    # the socket: the iris and glint painted out with the nearest pixel of the eye white
    keep = white & ~iris & ~glint
    _, (iy, ix) = ndimage.distance_transform_edt(~keep, return_indices=True)
    sock = px.copy(); fill = iris | glint
    sock[fill] = px[iy[fill], ix[fill]]
    ir = np.zeros_like(px); ir[iris] = px[iris]
    gl = np.zeros_like(px); gl[glint] = px[glint]
    lids = px.copy(); lids[white] = 0
    return sock, ir, gl, lids

def apply(hull):
    """returns the hull with an empty socket, and the iris, glint and lid layers (each BOX-sized)"""
    x0, y0, x1, y1 = BOX
    sock, ir, gl, lids = split(hull)
    out = hull.copy(); out[y0:y1, x0:x1] = sock
    return out, ir, gl, lids
