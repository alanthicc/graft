#!/usr/bin/env python3.11
"""Bank frames for any enemy, the pre-rendered way (Dec 12; first used on the bio spearhead, Pat: "Wow!").

The enemy's Gemini picture is painted onto a simple raised model in Blender (a rounded body from its silhouette plus
soft relief from the painting's plates, mirrored underneath for a belly), lit from the top left (art rule 4), rendered
at several bank angles, then shrunk to game size the same way as every bio sprite (Lanczos, light sharpen, solid
alpha, 1 px ink outline #0c0e12) and cropped so every frame shares one box and one origin. One pixel size holds
(art rule 1): frames are made at art size, never rotated in the game.

Needs Python 3.11 with:  python3.11 -m pip install bpy scipy pillow numpy

  python3.11 tools/art/blender/bank_frames.py PICTURE OUT_PREFIX --width 98
      [--crop x0,y0,x1,y1] [--angles -30,-20,-10,0,10,20,30] [--thick 1.6] [--relief 0.45]
      [--face x,y,rx,ry] [--glow x,y,rx,ry] [--glow ...] [--res 800]

PICTURE  a Gemini picture on a magenta background (or a PNG with its own transparency)
--width  the body width in art pixels at level flight (the frames' box can be a little wider when banked)
--crop   pixel box in PICTURE to use, for a sheet with several designs
--face   ellipse (in PICTURE pixels) made a paler white than the bone, with a little self-light (the bio family's faces)
--glow   ellipse (in PICTURE pixels) painted amber with a hot centre and self-lit, for engine ports or orbs
Writes OUT_PREFIX_b-30.png ... OUT_PREFIX_b+30.png and OUT_PREFIX_sheet.png (3x preview, level frame first).
"""
import argparse, math, os, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import distance_transform_edt, gaussian_filter

ap = argparse.ArgumentParser()
ap.add_argument('picture'); ap.add_argument('out')
ap.add_argument('--width', type=int, required=True)
ap.add_argument('--crop'); ap.add_argument('--angles', default='-30,-20,-10,0,10,20,30')
ap.add_argument('--thick', type=float, default=1.6); ap.add_argument('--relief', type=float, default=0.45)
ap.add_argument('--face'); ap.add_argument('--glow', action='append', default=[])
ap.add_argument('--res', type=int, default=800); ap.add_argument('--samples', type=int, default=48)
A = ap.parse_args()
ANG = [float(a) for a in A.angles.split(',')]
ell = lambda s: [float(v) for v in s.split(',')]

# ---------- 1. key the picture, crop to the body, make the height map ----------
im = Image.open(A.picture)
if A.crop: im = im.crop(tuple(int(v) for v in A.crop.split(',')))
ox = oy = 0
if A.crop: ox, oy = [int(v) for v in A.crop.split(',')][:2]
if im.mode == 'RGBA' and np.array(im)[..., 3].min() < 250:
    src = np.array(im).astype(np.float32) / 255; al = src[..., 3]; src = src[..., :3].copy()
else:
    src = np.array(im.convert('RGB')).astype(np.float32) / 255
    mg = np.clip((np.minimum(src[..., 0], src[..., 2]) - src[..., 1] - 0.25) / 0.45, 0, 1); al = 1 - mg
    lim = np.minimum(src[..., 0], src[..., 2]); ex = np.clip(lim - src[..., 1] - 0.08, 0, None)
    src[..., 0] -= ex * 0.9; src[..., 2] -= ex * 0.9   # magenta spill off the edges
ys, xs = np.where(al > 0.5)
y0, y1, x0, x1 = max(0, ys.min() - 4), ys.max() + 5, max(0, xs.min() - 4), xs.max() + 5
src, al = src[y0:y1, x0:x1].copy(), al[y0:y1, x0:x1]; ox += x0; oy += y0
inside = al > 0.85; _, (iy, ix) = distance_transform_edt(~inside, return_indices=True); src = src[iy, ix]   # no fringe
H, W = al.shape; m = al > 0.5
d = distance_transform_edt(m); d = d / d.max(); dome = np.sqrt(np.clip(d, 0, 1) * (2 - np.clip(d, 0, 1)))
lum = src @ np.array([0.3, 0.59, 0.11])
det = gaussian_filter(src.mean(-1), 3.5) - gaussian_filter(src.mean(-1), 22)
sm = 6 * W / 592   # smoothing scales with the picture (tuned on a 592 px wide spearhead)
h = 0.8 * gaussian_filter(dome, sm) + A.relief * det; h[~m] = 0; h = np.clip(h, 0, None); h /= h.max()
# ---------- 2. paint touches: pale face, amber glows (picture pixels, so subtract the crop) ----------
yy, xx = np.mgrid[0:H, 0:W]; emit = np.zeros_like(src)
if A.face:
    fx, fy, rx, ry = ell(A.face); fx -= ox; fy -= oy
    face = (((xx - fx) / rx) ** 2 + ((yy - fy) / ry) ** 2 < 1) & (lum > 0.42)
    w = gaussian_filter(face.astype(np.float32), 1.5)[..., None]
    white = np.clip(0.5 + 0.6 * lum, 0, 1)[..., None] * np.array([0.99, 0.99, 1.0])
    src = src * (1 - w) + white * w; emit += white * w * 0.3
for gl in A.glow:
    gx, gy, rx, ry = ell(gl); gx -= ox; gy -= oy
    g = np.clip(1.15 - np.sqrt(((xx - gx) / rx) ** 2 + ((yy - gy) / ry) ** 2), 0, 1) ** 0.9
    col = np.array([1.0, 0.66, 0.2]) * (1 - (g ** 2)[..., None]) + np.array([1.0, 0.92, 0.66]) * (g ** 2)[..., None]
    k = np.clip(g * 1.6, 0, 1)[..., None]; src = src * (1 - k) + col * k; emit = np.maximum(emit, col * (g[..., None] ** 0.8))
tmp = tempfile.mkdtemp()
Image.fromarray((np.dstack([np.clip(src, 0, 1), m.astype(np.float32)]) * 255).astype(np.uint8)).save(f'{tmp}/col.png')
Image.fromarray((np.clip(emit, 0, 1) * 255).astype(np.uint8)).save(f'{tmp}/emit.png')

# ---------- 3. Blender: the raised model, top-left sun, orthographic camera straight down ----------
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
S = 3; gy_ = np.arange(0, H, S); gx_ = np.arange(0, W, S); ny, nx = len(gy_), len(gx_)
sc = 5.92 / W; TH = A.thick   # model width is always 5.92 units, so lights and thickness mean the same for any picture
verts = [((x - W / 2) * sc, -(y - H / 2) * sc, h[y, x] * TH) for y in gy_ for x in gx_]
faces = [(j * nx + i, (j + 1) * nx + i, (j + 1) * nx + i + 1, j * nx + i + 1) for j in range(ny - 1) for i in range(nx - 1)
         if m[gy_[j], gx_[i]] or m[gy_[j + 1], gx_[i]] or m[gy_[j], gx_[i + 1]] or m[gy_[j + 1], gx_[i + 1]]]
me = bpy.data.meshes.new('e'); me.from_pydata(verts, [], faces); me.update(); uv = me.uv_layers.new()
for poly in me.polygons:
    poly.use_smooth = True
    for li in poly.loop_indices:
        j, i = divmod(me.loops[li].vertex_index, nx); uv.data[li].uv = (gx_[i] / (W - 1), 1 - gy_[j] / (H - 1))
ob = bpy.data.objects.new('e', me); bpy.context.scene.collection.objects.link(ob)
mod = ob.modifiers.new('mir', 'MIRROR'); mod.use_axis = (False, False, True); mod.use_mirror_merge = False
mat = bpy.data.materials.new('m'); mat.use_nodes = True; nt = mat.node_tree; bs = nt.nodes['Principled BSDF']
tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = bpy.data.images.load(f'{tmp}/col.png'); tx.interpolation = 'Cubic'
em = nt.nodes.new('ShaderNodeTexImage'); em.image = bpy.data.images.load(f'{tmp}/emit.png'); em.interpolation = 'Cubic'
nt.links.new(tx.outputs['Color'], bs.inputs['Base Color']); nt.links.new(tx.outputs['Alpha'], bs.inputs['Alpha'])
nt.links.new(em.outputs['Color'], bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = 2.4
bs.inputs['Roughness'].default_value = 0.45; bs.inputs['Specular IOR Level'].default_value = 0.35
me.materials.append(mat)
scn = bpy.context.scene
for name, e, rot in (('key', 3.2, (40, -35, 0)), ('fill', 0.6, (-50, 40, 0))):
    L = bpy.data.lights.new(name, 'SUN'); L.energy = e; L.angle = math.radians(8)
    o = bpy.data.objects.new(name, L); o.rotation_euler = tuple(math.radians(v) for v in rot); scn.collection.objects.link(o)
wd = bpy.data.worlds.new('w'); scn.world = wd; wd.use_nodes = True
wd.node_tree.nodes['Background'].inputs['Color'].default_value = (0.12, 0.11, 0.12, 1); wd.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.9
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = max(11.0, H * sc * 1.15)
co = bpy.data.objects.new('c', cam); co.location = (0, 0, 20); scn.collection.objects.link(co); scn.camera = co
scn.render.engine = 'CYCLES'; scn.cycles.samples = A.samples; scn.cycles.device = 'CPU'
scn.render.film_transparent = True; scn.render.resolution_x = scn.render.resolution_y = A.res
scn.render.image_settings.file_format = 'PNG'; scn.render.image_settings.color_mode = 'RGBA'; scn.view_settings.view_transform = 'Standard'
raw = {}
for a in ANG:
    ob.rotation_euler = (0, math.radians(a), 0); scn.render.filepath = f'{tmp}/r_{a:+.0f}.png'
    bpy.ops.render.render(write_still=True); raw[a] = Image.open(scn.render.filepath).convert('RGBA')

# ---------- 4. shrink to game size on one grid, ink outline, one shared box ----------
lvl = np.array(raw[min(ANG, key=abs)]); xs_ = np.where(lvl[..., 3] > 128)[1]; f = A.width / (xs_.max() - xs_.min() + 1)
outs = {}
for a, img in raw.items():
    nw, nh = round(img.width * f), round(img.height * f)
    rgb = img.convert('RGB').resize((nw, nh), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.2, percent=70, threshold=2))
    rgb = np.array(rgb); al_ = np.array(img.split()[3].resize((nw, nh), Image.BOX)) > 127
    o = np.zeros((nh, nw, 4), np.uint8); o[al_, :3] = rgb[al_]; o[al_, 3] = 255
    p = np.pad(al_, 1); ring = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~al_; o[ring] = [12, 14, 18, 255]
    outs[a] = o
U = np.zeros(next(iter(outs.values())).shape[:2], bool)
for o in outs.values(): U |= o[..., 3] > 0
ys, xs = np.where(U); by0, by1, bx0, bx1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
os.makedirs(os.path.dirname(os.path.abspath(A.out)), exist_ok=True)
fr = []
for a in sorted(outs):
    q = Image.fromarray(outs[a][by0:by1, bx0:bx1]); q.save(f'{A.out}_b{a:+03.0f}.png'); fr.append((a, q))
Z = 3; fw, fh = fr[0][1].width * Z, fr[0][1].height * Z
sh = Image.new('RGBA', (len(fr) * (fw + 12) + 12, fh + 40), (16, 16, 24, 255)); dr = ImageDraw.Draw(sh)
for i, (a, q) in enumerate(fr):
    sh.alpha_composite(q.resize((q.width * Z, q.height * Z), Image.NEAREST), (12 + i * (fw + 12), 30)); dr.text((12 + i * (fw + 12), 10), f'{a:+.0f} deg', fill=(220, 220, 220, 255))
sh.convert('RGB').save(f'{A.out}_sheet.png')
print('frames', len(fr), 'size', bx1 - bx0, by1 - by0, '->', A.out + '_b*.png')
