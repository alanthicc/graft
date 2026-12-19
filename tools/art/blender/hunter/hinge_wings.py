#!/usr/bin/env python3.11
"""Hunter bank frames with hinged wings (HO-04 in #17; Pat Dec 19: "Remake the frames").

The v3 frames (ship_roll.py) put the whole picture on one rigid relief and tilt it, so the wings never move on their
own and a bank reads as a card turning. Here Pat's v3 picture is split into three reliefs, the body and each wing
(tools/art/fx/hunter_v3/wa.npy is the open-wing mask), and each wing hangs on a hinge at its shoulder:
  - the inside wing (the one dipping away in the bank) folds further up on its hinge and sweeps back, so it
    contracts on screen;
  - the outside wing counter-rotates toward flat and sweeps a little forward, so it stays spread.
The sash tails and Gemini's flames are cut out (the game draws its own), the light is the same top-left key and
fill as v3, and the shrink to art size is v3's (shrink.py). Heart, outline scale and pivot are unchanged.

  python3.11 tools/art/blender/hunter/hinge_wings.py OUT_DIR [--angles -45,-37.5,...,45] [--samples 24]
      [--rigid]   (no hinge: today's look rebuilt the same way, for a fair side by side)
Writes OUT_DIR/raw/p0_<angle>.png (render) and OUT_DIR/art/p0_<angle>.png (art size).
"""
import math, os, sys, tempfile
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
from scipy.ndimage import distance_transform_edt, gaussian_filter, binary_dilation

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
SRC = os.path.join(ROOT, 'art/gen/bioarmour/hunter_v3/player_hunter_gemini_v3.png')
SRC_F = os.path.join(ROOT, 'art/gen/bioarmour/hunter_v3/player_hunter_gemini_v3_focus.png')   # Pat's Focus picture
WA = os.path.join(ROOT, 'tools/art/fx/hunter_v3/wa.npy')
WB = os.path.join(ROOT, 'tools/art/fx/hunter_v3/wb.npy')   # the folded wings in the Focus picture
BGc = np.array([255., 0., 117.])
CX = 431.5
PIVOT = {'L': (320.0, 560.0), 'R': (2 * CX - 320.0, 560.0)}   # the shoulder hinges (anim.py's fold pivots)
FOLD_IN = 20.0       # extra fold of the inside wing at a full 45 degree bank (degrees, on the hinge)
SPREAD_OUT = 22.0    # counter-rotation of the outside wing toward flat
SWEEP_IN = 9.0       # the inside wing sweeps back (tips down the screen)
SWEEP_OUT = 12.0     # the outside wing lifts forward on the turn (Pat Dec 19: raise it more)
KEY, FILL, WORLD = 5.5, 1.8, 2.0
TH = 0.7

args = sys.argv[1:]
OUT = args[0]
def opt(name, d):
    return args[args.index(name) + 1] if name in args else d
ANG = [float(a) for a in opt('--angles', ','.join(str(-45 + 7.5 * i) for i in range(13))).split(',')]
SAMP = int(opt('--samples', '24'))
RIGID = '--rigid' in args
WS = float(opt('--wingscale', '1.0'))   # wings grow about their shoulder hinge
POSE = int(opt('--pose', '0'))          # Focus fold 0 (open) .. 3 (closed): 1 and 2 are anim.py's in-betweens, 3 is Pat's Focus picture
KF = POSE / 3.0
os.makedirs(OUT + '/raw', exist_ok=True)
os.makedirs(OUT + '/art', exist_ok=True)

A = np.asarray(Image.open(SRC_F if POSE == 3 else SRC).convert('RGB')).astype(float)
H, W = A.shape[:2]
if 0 < POSE < 3:
    # anim.py: the nose tines slide together (rows above where they join), left half over the right where they meet
    sh = int(round(6 * min(1, KF * 1.5))); c0 = int(CX) + 1
    top = A[:236].copy(); L, Rr = top[:, :c0], top[:, c0:]
    n_ = np.empty_like(top); n_[:] = BGc
    n_[:, c0:W - sh] = np.where((Rr[:, sh:] == BGc).all(-1, keepdims=True), n_[:, c0:W - sh], Rr[:, sh:])
    lm = ~(L == BGc).all(-1)[:, :c0 - sh]
    n_[:, sh:c0][lm] = L[:, :c0 - sh][lm]
    A[:236] = n_
yy, xx = np.mgrid[:H, :W]
fg = np.sqrt(((A - BGc) ** 2).sum(-1)) > 120
# the sash tails (tails.py) and Gemini's flames (prep.py) come out: the game draws both itself
br = A.mean(-1)
cl = nd.binary_opening((br < 120) & fg, np.ones((3, 3)))
reg = (yy > 728) & ((xx < 348) | (xx > 516))
lab, n = nd.label(nd.binary_dilation(cl & reg, np.ones((5, 5))))
sz = nd.sum(cl & reg, lab, range(1, n + 1))
tails = nd.binary_closing(np.isin(lab, [i + 1 for i, s in enumerate(sz) if s > 2000]) & fg & reg, np.ones((5, 5))) & fg & reg
tails = binary_dilation(tails, np.ones((3, 3))) & (yy > 728) & ((xx < 350) | (xx > 514))
flames = np.zeros_like(fg)
for cx in (365, 504):
    blk = A[966:, cx - 30:cx + 30]
    flames[966:, cx - 30:cx + 30] = blk.sum(-1) >= 250
keep = fg & ~tails & ~flames
lab, n = nd.label(nd.binary_opening(keep, np.ones((3, 3))))
sz = nd.sum(keep, lab, range(1, n + 1))
keep = binary_dilation(np.isin(lab, [j + 1 for j, s in enumerate(sz) if s > 1500]), np.ones((3, 3))) & keep

# colour with the magenta unmixed from soft edges (ship_roll.py key()), then bled outward so edges never sample pink
s = A / 255.0
d = np.sqrt(((A - BGc) ** 2).sum(-1))
al = np.clip((d - 40) / 80, 0, 1) * keep
a3 = np.maximum(al[..., None], 0.02)
s = np.clip((s - BGc / 255.0 * (1 - a3)) / a3, 0, 1)
mx = s.max(-1); mn = s.min(-1); sat = (mx - mn) / np.maximum(mx, 1e-3)
pinkish = (s[..., 2] > s[..., 1] + 0.12) & (s[..., 0] > s[..., 1] + 0.2) & (sat > 0.25) & (distance_transform_edt(al > .5) < 5)   # magenta fringe (ship_roll.py)
inside = (al > .99) & ~pinkish
_, (iy, ix) = distance_transform_edt(~inside, return_indices=True)
s = s[iy, ix]

wa = np.load(WB if POSE == 3 else WA) & keep
parts = {'body': keep & ~wa, 'L': wa & (xx < CX), 'R': wa & (xx >= CX)}

def height(m, wing):
    dd = distance_transform_edt(m)
    dd = np.clip(dd / (30 if wing else 150), 0, 1)
    dome = (0.22 if wing else 1.0) * np.sqrt(dd * (2 - dd))
    det = gaussian_filter(s.mean(-1), 3.5) - gaussian_filter(s.mean(-1), 22)
    h = 0.8 * gaussian_filter(dome, 4) + 0.45 * det
    h[~m] = 0
    return np.clip(h, 0, None) / 0.8

tmp = tempfile.mkdtemp()
r, g, b = s[..., 0], s[..., 1], s[..., 2]
cy = np.clip(((b - r) - 0.25) * 3, 0, 1) * np.clip(((g - r) - 0.15) * 3, 0, 1) * np.clip((s.max(-1) - .45) * 3, 0, 1)
Image.fromarray((np.clip(s * cy[..., None], 0, 1) * 255).astype(np.uint8)).save(f'{tmp}/emit.png')

import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene
sc = 5.92 / W
S = 3

def mesh(name, m, h, origin):
    # a relief grid over the part's own pixels, vertices relative to origin (the hinge), UVs into the whole picture
    Image.fromarray((np.dstack([np.clip(s, 0, 1), m.astype(np.float32)]) * 255).astype(np.uint8)).save(f'{tmp}/col_{name}.png')
    gy_ = np.arange(0, H, S); gx_ = np.arange(0, W, S); ny, nx = len(gy_), len(gx_)
    ox, oy = origin
    verts = [((x - ox) * sc, -(y - oy) * sc, h[y, x] * TH) for y in gy_ for x in gx_]
    faces = [(j * nx + i, (j + 1) * nx + i, (j + 1) * nx + i + 1, j * nx + i + 1) for j in range(ny - 1) for i in range(nx - 1)
             if m[gy_[j], gx_[i]] or m[gy_[j + 1], gx_[i]] or m[gy_[j], gx_[i + 1]] or m[gy_[j + 1], gx_[i + 1]]]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    uv = me.uv_layers.new()
    for poly in me.polygons:
        poly.use_smooth = True
        for li in poly.loop_indices:
            j, i = divmod(me.loops[li].vertex_index, nx)
            uv.data[li].uv = (gx_[i] / (W - 1), 1 - gy_[j] / (H - 1))
    ob = bpy.data.objects.new(name, me)
    scn.collection.objects.link(ob)
    mod = ob.modifiers.new('mir', 'MIRROR'); mod.use_axis = (False, False, True); mod.use_mirror_merge = False
    mat = bpy.data.materials.new(name); mat.use_nodes = True; nt = mat.node_tree; bs = nt.nodes['Principled BSDF']
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = bpy.data.images.load(f'{tmp}/col_{name}.png'); tx.interpolation = 'Cubic'
    em = nt.nodes.new('ShaderNodeTexImage'); em.image = bpy.data.images.load(f'{tmp}/emit.png'); em.interpolation = 'Cubic'
    nt.links.new(tx.outputs['Color'], bs.inputs['Base Color']); nt.links.new(tx.outputs['Alpha'], bs.inputs['Alpha'])
    nt.links.new(em.outputs['Color'], bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = 2.6
    bs.inputs['Roughness'].default_value = 0.4; bs.inputs['Specular IOR Level'].default_value = 0.4
    me.materials.append(mat)
    return ob

body = mesh('body', parts['body'], height(parts['body'], False), (W / 2, H / 2))
wings = {}
for k in ('L', 'R'):
    px, py = PIVOT[k]
    w = mesh('w' + k, parts[k], height(parts[k], True), (px, py))
    w.parent = body
    w.location = ((px - W / 2) * sc, -(py - H / 2) * sc, 0.0)
    w.rotation_mode = 'XYZ'
    # Focus in-betweens (anim.py): the open wing narrows, lengthens a little and droops toward the folded pose
    w.scale = (WS * (1 - 0.47 * KF), WS * (1 + 0.12 * KF), WS) if 0 < POSE < 3 else (WS, WS, WS)
    w['fz'] = math.radians((12 if k == 'L' else -12) * KF) if 0 < POSE < 3 else 0.0
    wings[k] = w

for name, e, rot in (('key', KEY, (40, -35, 0)), ('fill', FILL, (-50, 40, 0))):
    L = bpy.data.lights.new(name, 'SUN'); L.energy = e; L.angle = math.radians(8)
    o = bpy.data.objects.new(name, L); o.rotation_euler = tuple(math.radians(v) for v in rot); scn.collection.objects.link(o)
wd = bpy.data.worlds.new('w'); scn.world = wd; wd.use_nodes = True
wd.node_tree.nodes['Background'].inputs['Color'].default_value = (0.12, 0.11, 0.12, 1)
wd.node_tree.nodes['Background'].inputs['Strength'].default_value = WORLD
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = H * sc
co = bpy.data.objects.new('c', cam); co.location = (0, 0, 20); scn.collection.objects.link(co); scn.camera = co
scn.render.engine = 'CYCLES'; scn.cycles.samples = SAMP; scn.cycles.device = 'CPU'
scn.render.film_transparent = True; scn.render.resolution_x = 800; scn.render.resolution_y = 800   # square so the wingtips never clip
scn.render.image_settings.file_format = 'PNG'; scn.render.image_settings.color_mode = 'RGBA'
scn.view_settings.view_transform = 'Standard'

F = (112 / 1032) / (600 / 864)   # render px -> art px; the ship then sits on the game's 119x158 hb canvas (fit())
def shrink(path):
    img = Image.open(path).convert('RGBA'); nw, nh = round(img.width * F), round(img.height * F)
    rgb = np.array(img.convert('RGB').resize((nw, nh), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.2, percent=70, threshold=2)))
    a = np.array(img.split()[3].resize((nw, nh), Image.BOX)) > 127
    o = np.zeros((nh + 2, nw + 2, 4), np.uint8); o[1:-1, 1:-1][a, :3] = rgb[a]; o[1:-1, 1:-1][a, 3] = 255
    near = distance_transform_edt(o[..., 3] > 0) <= 4
    R_, G_, B_ = [o[..., i].astype(int) for i in range(3)]
    fr = near & (R_ > G_ + 25) & (B_ > G_ + 12) & (G_ > 0.5 * R_)
    gy = (0.35 * R_ + 0.5 * G_ + 0.15 * B_)[fr]; o[fr, 0] = gy * 0.97; o[fr, 1] = gy; o[fr, 2] = np.minimum(255, gy * 1.04)
    p = o[..., 3] > 0; q = np.pad(p, 1); ring = (q[:-2, 1:-1] | q[2:, 1:-1] | q[1:-1, :-2] | q[1:-1, 2:]) & ~p; o[ring] = [12, 14, 18, 255]
    return Image.fromarray(o)

def fit(img):
    # onto the game's 119x158 hb canvas: render centre (= body roll axis) at (59.5, 81),
    # which puts the open pose where today's hb0_p0 sits (content x 7-111, y 23-127)
    c = Image.new('RGBA', (119, 158), (0, 0, 0, 0))
    c.paste(img, (round(59.5 - img.width / 2), round(81 - img.height / 2)), img)
    return c

for a in ANG:
    body.rotation_euler = (0, math.radians(a), 0)
    k = max(-1.0, min(1.0, a / 45.0))
    for side, sg in (('L', -1.0), ('R', 1.0)):
        # in a bank to the right (a > 0) the right wing dips away: it is the inside wing
        inner = (k > 0 and side == 'R') or (k < 0 and side == 'L')
        u = abs(k)
        if RIGID or u == 0.0:
            wings[side].rotation_euler = (0, 0, wings[side]['fz'])
            continue
        hinge = (FOLD_IN if inner else -SPREAD_OUT) * u * (1 if k > 0 else -1)   # about the body's long axis
        sweep = (SWEEP_IN if inner else -SWEEP_OUT) * u * (-sg)                  # in the wing plane: back (inner), forward (outer)
        wings[side].rotation_euler = (0, math.radians(hinge), math.radians(sweep) + wings[side]['fz'])
    tag = f'p{POSE}_{a:+05.1f}'
    scn.render.filepath = f'{OUT}/raw/{tag}.png'
    bpy.ops.render.render(write_still=True)
    fit(shrink(f'{OUT}/raw/{tag}.png')).save(f'{OUT}/art/{tag}.png')
print('done', len(ANG))
