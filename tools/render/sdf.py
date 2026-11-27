"""A small signed-distance-field renderer for GRAFT's pre-rendered sprites.

Models are written as SDF functions in numpy (see models.py). Each sprite is ray-marched with a slightly tilted
orthographic camera (so you see the faces that point at the player), lit by a warm key light with soft shadows,
a cool fill and a rim, shaded per material (metal, flesh, bone, copper, rubber, glow), supersampled, tone-mapped
and saved as a transparent PNG. A matching normal map is saved alongside for GPU lighting.

Coordinates: x right, y down the screen (the way enemies face), z up toward the camera. Units are game units.
"""
import numpy as np
from PIL import Image

# ---------------------------------------------------------------- materials
METAL, FLESH, BONE, COPPER, RUBBER, GLOW, CHITIN, GLASS, GLOW2 = 1, 2, 3, 4, 5, 6, 7, 8, 9

def norm(v):
    return np.sqrt(np.maximum((v * v).sum(-1), 1e-12))

def normalize(v):
    return v / norm(v)[..., None]

def V(*a):
    return np.array(a, dtype=np.float64)

# ---------------------------------------------------------------- noise
def _hash(ix, iy, iz, seed=0):
    h = (ix * 73856093) ^ (iy * 19349663) ^ (iz * 83492791) ^ (seed * 2654435761)
    h &= 0xFFFFFFFF
    h ^= h >> 13
    h = (h * 0x5BD1E995) & 0xFFFFFFFF
    h ^= h >> 15
    return (h & 0xFFFFFF) / float(0xFFFFFF)

def vnoise(p, seed=0):
    i = np.floor(p).astype(np.int64)
    f = p - i
    u = f * f * (3 - 2 * f)
    x, y, z = i[:, 0], i[:, 1], i[:, 2]
    def c(dx, dy, dz):
        return _hash(x + dx, y + dy, z + dz, seed)
    a = c(0, 0, 0) + (c(1, 0, 0) - c(0, 0, 0)) * u[:, 0]
    b = c(0, 1, 0) + (c(1, 1, 0) - c(0, 1, 0)) * u[:, 0]
    cc = c(0, 0, 1) + (c(1, 0, 1) - c(0, 0, 1)) * u[:, 0]
    d = c(0, 1, 1) + (c(1, 1, 1) - c(0, 1, 1)) * u[:, 0]
    e = a + (b - a) * u[:, 1]
    g = cc + (d - cc) * u[:, 1]
    return e + (g - e) * u[:, 2]

def fbm(p, octaves=4, seed=0):
    s, a, q = 0.0, 0.5, p.copy()
    for o in range(octaves):
        s = s + a * vnoise(q, seed + o)
        q = q * 2.03 + 11.7
        a *= 0.5
    return s

# ---------------------------------------------------------------- primitives (p: (N,3))
def sphere(p, c, r):
    return norm(p - c) - r

def ellipsoid(p, c, r):
    q = (p - c) / r
    k0 = norm(q)
    k1 = norm(q / r)
    return k0 * (k0 - 1.0) / np.maximum(k1, 1e-6)

def capsule(p, a, b, r):
    pa, ba = p - a, b - a
    h = np.clip((pa @ ba) / (ba @ ba), 0, 1)
    return norm(pa - h[:, None] * ba) - r

def cone_capsule(p, a, b, ra, rb):
    """capsule whose radius goes from ra at a to rb at b (good for tapered limbs and stingers)"""
    pa, ba = p - a, b - a
    h = np.clip((pa @ ba) / (ba @ ba), 0, 1)
    return norm(pa - h[:, None] * ba) - (ra + (rb - ra) * h)

def rbox(p, c, b, r=0.0):
    q = np.abs(p - c) - (np.asarray(b) - r)
    return norm(np.maximum(q, 0)) + np.minimum(q.max(1), 0) - r

def torus(p, c, R, r):
    q = p - c
    return norm(np.stack([norm(q[:, :2]) - R, q[:, 2]], 1)) - r

def cyl_z(p, c, r, h, rr=0.0):
    """capped cylinder along z, with rounded edge rr"""
    q = p - c
    d = np.stack([norm(q[:, :2]) - r + rr, np.abs(q[:, 2]) - h + rr], 1)
    return np.minimum(d.max(1), 0) + norm(np.maximum(d, 0)) - rr

# ---------------------------------------------------------------- operators
def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)

def smax(a, b, k):
    return -smin(-a, -b, k)

def rotz(p, ang, c=(0, 0, 0)):
    c = np.asarray(c, dtype=np.float64)
    q = p - c
    ca, sa = np.cos(ang), np.sin(ang)
    return np.stack([q[:, 0] * ca + q[:, 1] * sa, -q[:, 0] * sa + q[:, 1] * ca, q[:, 2]], 1) + c

def rotx(p, ang, c=(0, 0, 0)):
    c = np.asarray(c, dtype=np.float64)
    q = p - c
    ca, sa = np.cos(ang), np.sin(ang)
    return np.stack([q[:, 0], q[:, 1] * ca + q[:, 2] * sa, -q[:, 1] * sa + q[:, 2] * ca], 1) + c

def roty(p, ang, c=(0, 0, 0)):
    c = np.asarray(c, dtype=np.float64)
    q = p - c
    ca, sa = np.cos(ang), np.sin(ang)
    return np.stack([q[:, 0] * ca - q[:, 2] * sa, q[:, 1], q[:, 0] * sa + q[:, 2] * ca], 1) + c

def mirx(p):
    q = p.copy()
    q[:, 0] = np.abs(q[:, 0])
    return q

def polar(p, n, offset=0.0):
    """fold space into one of n sectors around z (sector centred on +y after offset)"""
    a = np.arctan2(p[:, 0], p[:, 1]) - offset
    sec = 2 * np.pi / n
    a = (a + sec / 2) % sec - sec / 2
    r = norm(p[:, :2])
    return np.stack([np.sin(a) * r, np.cos(a) * r, p[:, 2]], 1)

class Scene:
    """Accumulates (distance, material) pairs; union keeps the nearest and its material."""
    def __init__(self, p):
        self.p = p
        self.d = np.full(len(p), 1e9)
        self.m = np.zeros(len(p), dtype=np.int32)

    def add(self, d, mat, k=0.0):
        if k > 0:
            nd = smin(self.d, d, k)
            self.m = np.where(d < self.d, mat, self.m)
            self.d = nd
        else:
            self.m = np.where(d < self.d, mat, self.m)
            self.d = np.minimum(self.d, d)

    def cut(self, d, k=0.0):
        self.d = smax(self.d, -d, k) if k > 0 else np.maximum(self.d, -d)

    def paint(self, d, mat):
        """recolour the surface where it is inside d (no change to the shape)"""
        self.m = np.where(d < 0, mat, self.m)

# ---------------------------------------------------------------- render
KEY = normalize(V(-0.55, -0.62, 0.62))
FILL = normalize(V(0.7, 0.45, 0.35))
RIM = normalize(V(0.15, 0.85, 0.25))

def _shade(p, n, m, scene_fn, view, pal):
    N = len(p)
    col = np.zeros((N, 3))
    def d_of(q):
        return scene_fn(q)[0]
    # ambient occlusion
    ao = np.zeros(N)
    for i in range(1, 6):
        h = 0.35 * i
        ao += (h - d_of(p + n * h)) / (2 ** i)
    ao = np.clip(1 - 1.6 * ao, 0.25, 1)
    # soft shadow toward the key light
    sh = np.ones(N)
    tt = np.full(N, 0.15)
    for i in range(28):
        d = d_of(p + KEY[None] * tt[:, None])
        sh = np.minimum(sh, 7 * d / tt)
        tt += np.clip(d, 0.05, 1.5)
    sh = np.clip(sh, 0, 1)
    sh = sh * sh * (3 - 2 * sh)
    # surface detail
    nd = n.copy()
    alb = np.zeros((N, 3))
    for mat, P in pal.items():
        sel = m == mat
        if not sel.any():
            continue
        q = p[sel]
        base = np.array(P['albedo'])
        var = fbm(q * P.get('nf', 1.2), 3, seed=mat)
        a = base[None] * (1 - P.get('var', 0.3) + 2 * P.get('var', 0.3) * var[:, None])
        if mat == FLESH:
            # branching veins from ridged noise
            vn = np.abs(fbm(q * 0.9, 3, seed=40) - 0.5)
            vein = np.clip(1 - vn * 26, 0, 1)
            a = a * (1 - 0.55 * vein[:, None]) + np.array([0.35, 0.02, 0.08])[None] * vein[:, None] * 0.4
        if mat in (METAL, CHITIN, COPPER):
            # fine scratches and panel grime
            g = fbm(q * V(0.4, 3.5, 0.4), 2, seed=60)
            a *= (0.85 + 0.3 * g)[:, None]
        alb[sel] = a
        bump = P.get('bump', 0.0)
        if bump:
            e = 0.08
            f = P.get('bf', 1.5)
            b0 = fbm(q * f, 3, seed=mat + 7)
            gx = (fbm((q + V(e, 0, 0)) * f, 3, seed=mat + 7) - b0) / e
            gy = (fbm((q + V(0, e, 0)) * f, 3, seed=mat + 7) - b0) / e
            gz = (fbm((q + V(0, 0, e)) * f, 3, seed=mat + 7) - b0) / e
            nd[sel] = normalize(n[sel] - bump * np.stack([gx, gy, gz], 1))
    n = nd
    v = -view[None]
    for mat, P in pal.items():
        sel = m == mat
        if not sel.any():
            continue
        nn, a, s_, o_ = n[sel], alb[sel], sh[sel], ao[sel]
        if P.get('emit'):
            # lit from inside: brightest where it faces you, with a hot core
            ndv = np.clip((nn * v).sum(1), 0, 1)
            col[sel] = a * P['emit'] * (0.45 + 0.75 * ndv)[:, None] + np.array(P.get('core', (1, 0.85, 0.9)))[None] * (ndv ** 8 * P['emit'] * 0.5)[:, None]
            continue
        ndl = (nn @ KEY)
        if P.get('wrap'):
            dif = np.clip((ndl + P['wrap']) / (1 + P['wrap']), 0, 1)
        else:
            dif = np.clip(ndl, 0, 1)
        key = np.array([1.0, 0.9, 0.78]) * 1.35
        fill = np.array([0.3, 0.4, 0.58]) * 0.45
        rimc = np.array([1.0, 0.5, 0.7]) * 0.55
        h = normalize(KEY[None] + v)
        spec = np.clip((nn * h).sum(1), 0, 1) ** P.get('shine', 30)
        fres = (1 - np.clip((nn * v).sum(1), 0, 1)) ** 4
        met = P.get('metal', 0.0)
        c = a * (key[None] * (dif * s_)[:, None] + fill[None] * np.clip(nn @ FILL, 0, 1)[:, None] + 0.18 * o_[:, None])
        # environment reflection for metals: sky above, warm horizon, dark below
        r = 2 * (nn * v).sum(1)[:, None] * nn - v
        env = np.array([0.42, 0.55, 0.75])[None] * np.clip(r[:, 2], 0, 1)[:, None] + np.array([0.6, 0.38, 0.26])[None] * (1 - np.abs(r[:, 2]))[:, None] * 0.6
        c = c * (1 - met) + met * a * env * 0.85 * o_[:, None] + met * a * key[None] * (dif * s_)[:, None] * 0.6
        sc = np.array(P.get('spec', [1, 1, 1])) * P.get('ks', 0.4)
        c += sc[None] * (spec * s_)[:, None] * (1 + 2 * met)
        c += rimc[None] * (fres * np.clip(nn @ RIM, 0, 1) * P.get('rim', 0.6))[:, None]
        if P.get('sss'):
            back = np.clip(-ndl + 0.3, 0, 1)
            c += np.array(P['sss'])[None] * (back * o_ * 0.7 + fres * 0.5)[:, None]
        col[sel] = c * o_[:, None] ** 0.6
    return col

def render(scene_fn, w, h, pal, ppu=4, ss=2, zmax=40, tilt=0.28, out=None, normal_out=None):
    """scene_fn(p) -> (d, m). w, h: sprite size in game units. Saves an RGBA PNG at w*ppu x h*ppu pixels."""
    W, H = int(round(w * ppu * ss)), int(round(h * ppu * ss))
    xs = (np.arange(W) + 0.5) / (ppu * ss) - w / 2
    ys = (np.arange(H) + 0.5) / (ppu * ss) - h / 2
    X, Y = np.meshgrid(xs, ys)
    view = normalize(V(0, -tilt, -1))
    o = np.stack([X.ravel(), Y.ravel(), np.zeros(X.size)], 1) - view[None] * zmax
    N = len(o)
    t = np.zeros(N)
    alive = np.ones(N, bool)
    hit = np.zeros(N, bool)
    for i in range(220):
        idx = np.nonzero(alive)[0]
        if len(idx) == 0:
            break
        p = o[idx] + view[None] * t[idx, None]
        d, _ = scene_fn(p)
        t[idx] += d * 0.8
        done = d < 0.003
        hit[idx[done]] = True
        far = t[idx] > zmax * 2.2
        alive[idx[done | far]] = False
    rgb = np.zeros((N, 3))
    nrm = np.zeros((N, 3))
    hi = np.nonzero(hit)[0]
    if len(hi):
        p = o[hi] + view[None] * t[hi, None]
        e = 0.01
        def dd(q):
            return scene_fn(q)[0]
        n = normalize(np.stack([
            dd(p + V(e, 0, 0)) - dd(p - V(e, 0, 0)),
            dd(p + V(0, e, 0)) - dd(p - V(0, e, 0)),
            dd(p + V(0, 0, e)) - dd(p - V(0, 0, e))], 1))
        _, m = scene_fn(p)
        rgb[hi] = _shade(p, n, m, scene_fn, view, pal)
        nrm[hi] = n
    # tone map (filmic-ish) and gamma, then downsample the supersampled frame
    rgb = rgb * 0.82
    rgb = (rgb * (2.51 * rgb + 0.03)) / (rgb * (2.43 * rgb + 0.59) + 0.14)
    rgb = np.clip(rgb, 0, 1) ** (1 / 2.2)
    alpha = hit.astype(np.float64)
    def to_img(arr, a):
        img = np.concatenate([arr.reshape(H, W, 3), a.reshape(H, W, 1)], 2)
        # premultiply for a clean downsample, then un-premultiply
        img[..., :3] *= img[..., 3:4]
        small = img.reshape(H // ss, ss, W // ss, ss, 4).mean((1, 3))
        small[..., :3] /= np.maximum(small[..., 3:4], 1e-6)
        return Image.fromarray((np.clip(small, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA')
    im = to_img(rgb, alpha)
    if out:
        im.save(out, optimize=True)
    if normal_out:
        to_img(nrm * 0.5 + 0.5, alpha).save(normal_out, optimize=True)
    return im
