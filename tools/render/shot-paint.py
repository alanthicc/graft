import json, sys, base64, io, numpy as np
from PIL import Image, ImageDraw
d = json.load(open(sys.argv[1])); W, H = int(sys.argv[3]), int(sys.argv[4]); K = int(sys.argv[5]) if len(sys.argv) > 5 else 1
bg = Image.new('RGBA', (W, H), (22, 14, 30, 255)); cache = {}
def img(i):
    if i not in cache: cache[i] = Image.open(io.BytesIO(base64.b64decode(d['srcs'][i].split(',', 1)[1]))).convert('RGBA')
    return cache[i]
def col(s):
    s = s.strip()
    if s.startswith('#'):
        h = s[1:]; h = ''.join(c * 2 for c in h) if len(h) == 3 else h
        return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (1.0,)
    if s.startswith('rgb'):
        p = [float(v) for v in s[s.index('(') + 1:-1].split(',')]; return (int(p[0]), int(p[1]), int(p[2]), p[3] if len(p) > 3 else 1.0)
    return (255, 0, 255, 1.0)
CLIP = None
def paste(layer, comp):
    global bg
    if CLIP is not None:
        arr = np.asarray(layer).copy(); arr[..., 3] = (arr[..., 3].astype(np.int32) * CLIP // 255).astype(np.uint8); layer = Image.fromarray(arr)
    if comp == 'lighter':
        a = np.asarray(bg).astype(np.int32); b = np.asarray(layer).astype(np.int32)
        a[..., :3] = np.minimum(255, a[..., :3] + b[..., :3] * b[..., 3:4] // 255); bg = Image.fromarray(a.astype(np.uint8))
    elif comp in ('saturation', 'color'):
        a = np.asarray(bg).astype(np.float32); b = np.asarray(layer).astype(np.float32); al = b[..., 3:4] / 255
        lum = (a[..., 0:1] * 0.3 + a[..., 1:2] * 0.59 + a[..., 2:3] * 0.11)
        if comp == 'saturation': tgt = np.repeat(lum, 3, axis=2)
        else:
            bl = (b[..., 0:1] * 0.3 + b[..., 1:2] * 0.59 + b[..., 2:3] * 0.11); tgt = np.clip(b[..., :3] + (lum - bl), 0, 255)
        a[..., :3] = a[..., :3] + (tgt - a[..., :3]) * al; bg = Image.fromarray(a.astype(np.uint8))
    elif comp == 'multiply':
        a = np.asarray(bg).astype(np.float32); b = np.asarray(layer).astype(np.float32); al = b[..., 3:4] / 255
        a[..., :3] = a[..., :3] * (1 - al + al * b[..., :3] / 255); bg = Image.fromarray(a.astype(np.uint8))
    else: bg.alpha_composite(layer)
for op in d['ops']:
    if op[0] == 'k':   # a circle clip (arcs) set, or cleared by a restore
        if op[1] is None: CLIP = None
        else:
            M = Image.new('L', (W, H), 0); dm = ImageDraw.Draw(M)
            for cx, cy, rr in op[1]: dm.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), fill=255)
            CLIP = np.asarray(M).astype(np.int32)
        continue
    if op[0] == 's':
        _, pl, lw, ss, ga, comp = op
        r, g, b, a = col(ss); a = a * ga
        if a <= 0 or len(pl) < 2: continue
        L = Image.new('RGBA', (W, H), (0, 0, 0, 0)); dr = ImageDraw.Draw(L)
        dr.line([tuple(p) for p in pl], fill=(r, g, b, int(255 * min(1, a))), width=max(1, round(lw)), joint='curve')
        for p in (pl[0], pl[-1]): dr.ellipse((p[0] - lw / 2, p[1] - lw / 2, p[0] + lw / 2, p[1] + lw / 2), fill=(r, g, b, int(255 * min(1, a))))
        paste(L, comp); continue
    if op[0] == 'c':
        _, cs, fs, ga, comp = op
        r, g, b, a = col(fs); a = a * ga
        if a <= 0: continue
        L = Image.new('RGBA', (W, H), (0, 0, 0, 0)); dr = ImageDraw.Draw(L)
        for cx, cy, rr in cs: dr.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), fill=(r, g, b, int(255 * min(1, a))))
        paste(L, comp); continue
    if op[0] == 'r':
        _, m, x, y, w, h, fs, ga, comp = op
        r, g, b, a = col(fs); a = a * ga
        if a <= 0: continue
        # assume axis-aligned transform for rects
        x0, y0 = m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]; x1, y1 = m[0] * (x + w) + m[2] * (y + h) + m[4], m[1] * (x + w) + m[3] * (y + h) + m[5]
        x0, x1 = sorted((x0, x1)); y0, y1 = sorted((y0, y1))
        L = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ix0, iy0, ix1, iy1 = round(x0), round(y0), round(x1), round(y1)
        if ix1 <= ix0 or iy1 <= iy0: continue
        L.paste((r, g, b, int(255 * min(1, a))), (ix0, iy0, ix1, iy1)); paste(L, comp)
    else:
        _, m, i, x, y, w, h, ga, comp = op[:9]
        im = img(i)
        if len(op) > 10 and op[10]:   # drawImage with a source rect
            cx, cy, cw, ch = op[10]; im = im.crop((round(cx), round(cy), round(cx + cw), round(cy + ch)))
        if len(op) > 9 and op[9]:
            r, g, b, _a = col(op[9]); arr = np.asarray(im).copy(); arr[..., 0] = r; arr[..., 1] = g; arr[..., 2] = b; im = Image.fromarray(arr)
        # map image pixel (u,v) -> local (x + u*w/iw, y + v*h/ih) -> device via m; need inverse for PIL
        sx, sy = w / im.width, h / im.height
        A = np.array([[m[0] * sx, m[2] * sy, m[0] * x + m[2] * y + m[4]], [m[1] * sx, m[3] * sy, m[1] * x + m[3] * y + m[5]], [0, 0, 1]])
        if abs(np.linalg.det(A)) < 1e-9: continue
        inv = np.linalg.inv(A)
        L = im.transform((W, H), Image.AFFINE, tuple(inv[:2].flatten()), resample=Image.NEAREST)
        if ga < 1:
            arr = np.asarray(L).copy(); arr[..., 3] = (arr[..., 3] * ga).astype(np.uint8); L = Image.fromarray(arr)
        paste(L, comp)
if K > 1: bg = bg.resize((W * K, H * K), Image.NEAREST)
bg.save(sys.argv[2])
