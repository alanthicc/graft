#!/usr/bin/env python3.11
"""Bank frames for the hunter ship v3 (all four Focus poses), same pre-rendered way as tools/art/blender/bank_frames.py,
but every pose shares one model frame (the whole picture), so scale and the heart pivot stay put across poses and angles.
The body's height comes from the body alone (wings left out), so folding the wings in Focus doesn't change its shading."""
import math, os, sys, tempfile, json
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import distance_transform_edt, gaussian_filter, binary_dilation
ANG = [float(a) for a in (sys.argv[1] if len(sys.argv) > 1 else '-27,-18,-9,0,9,18,27').split(',')]
POSES = [int(p) for p in (sys.argv[2] if len(sys.argv) > 2 else '0,1,2,3').split(',')]
SAMP = int(sys.argv[3]) if len(sys.argv) > 3 else 40
KEY, FILL, WORLD = [float(v) for v in (sys.argv[4] if len(sys.argv) > 4 else '4.4,1.3,1.5').split(',')]
D = '/home/user/pship/'; BG = np.array([255, 0, 117.]) / 255
def key(path):
    s = np.array(Image.open(path).convert('RGB')).astype(np.float32) / 255
    d = np.sqrt(((s - BG) ** 2).sum(-1)) * 255; al = np.clip((d - 40) / 80, 0, 1)
    a3 = np.maximum(al[..., None], 0.02); s = np.clip((s - BG * (1 - a3)) / a3, 0, 1)   # unmix the magenta from soft edges
    return s, al
wa = np.load('/home/user/p3cut/wa.npy'); wb = np.load('/home/user/p3cut/wb.npy')
sA, aA = key(D + 'body_0.png'); sB, aB = key(D + 'body_3.png')
core = ((aA > .5) & ~binary_dilation(wa, iterations=4)) | ((aB > .5) & ~binary_dilation(wb, iterations=4))
H, W = aA.shape
def hmap(src, al):
    m = al > .5; body = m & core; wing = m & ~core
    db = distance_transform_edt(body); db = np.clip(db / 150, 0, 1); domeb = np.sqrt(db * (2 - db))
    dw = distance_transform_edt(wing); dw = np.clip(dw / 30, 0, 1); domew = 0.22 * np.sqrt(dw * (2 - dw))
    det = gaussian_filter(src.mean(-1), 3.5) - gaussian_filter(src.mean(-1), 22)
    h = 0.8 * gaussian_filter(domeb + domew, 4) + 0.45 * det; h[~m] = 0; h = np.clip(h, 0, None)
    return h / 0.8, m
tmp = tempfile.mkdtemp()
import bpy
res = {}
for P in POSES:
    src, al = key(D + f'body_{P}.png')
    mx = src.max(-1); mn = src.min(-1); sat = (mx - mn) / np.maximum(mx, 1e-3)
    pinkish = (src[..., 2] > src[..., 1] + 0.12) & (src[..., 0] > src[..., 1] + 0.2) & (sat > 0.25) & (distance_transform_edt(al > .5) < 5)   # magenta fringe at the edge, not wine seams or the heart
    inside = (al > .99) & ~pinkish; _, (iy, ix) = distance_transform_edt(~inside, return_indices=True); src = src[iy, ix]
    h, m = hmap(src, al)
    r, g, b = src[..., 0], src[..., 1], src[..., 2]
    cy = np.clip(((b - r) - 0.25) * 3, 0, 1) * np.clip(((g - r) - 0.15) * 3, 0, 1) * np.clip((src.max(-1) - .45) * 3, 0, 1)
    emit = src * cy[..., None]
    Image.fromarray((np.dstack([np.clip(src, 0, 1), m.astype(np.float32)]) * 255).astype(np.uint8)).save(f'{tmp}/col{P}.png')
    Image.fromarray((np.clip(emit, 0, 1) * 255).astype(np.uint8)).save(f'{tmp}/emit{P}.png')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    S = 3; gy_ = np.arange(0, H, S); gx_ = np.arange(0, W, S); ny, nx = len(gy_), len(gx_)
    sc = 5.92 / W; TH = float(os.environ.get('TH', '0.7'))
    verts = [((x - W / 2) * sc, -(y - H / 2) * sc, h[y, x] * TH) for y in gy_ for x in gx_]
    faces = [(j * nx + i, (j + 1) * nx + i, (j + 1) * nx + i + 1, j * nx + i + 1) for j in range(ny - 1) for i in range(nx - 1)
             if m[gy_[j], gx_[i]] or m[gy_[j + 1], gx_[i]] or m[gy_[j], gx_[i + 1]] or m[gy_[j + 1], gx_[i + 1]]]
    me = bpy.data.meshes.new('e'); me.from_pydata(verts, [], faces); me.update(); uv = me.uv_layers.new()
    for poly in me.polygons:
        poly.use_smooth = True
        for li in poly.loop_indices:
            j, i = divmod(me.loops[li].vertex_index, nx); uv.data[li].uv = (gx_[i] / (W - 1), 1 - gy_[j] / (H - 1))
    ob = bpy.data.objects.new('e', me); bpy.context.scene.collection.objects.link(ob)
    if not os.environ.get('BELLY'):
        mod = ob.modifiers.new('mir', 'MIRROR'); mod.use_axis = (False, False, True); mod.use_mirror_merge = False
    mat = bpy.data.materials.new('m'); mat.use_nodes = True; nt = mat.node_tree; bs = nt.nodes['Principled BSDF']
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = bpy.data.images.load(f'{tmp}/col{P}.png'); tx.interpolation = 'Cubic'
    em = nt.nodes.new('ShaderNodeTexImage'); em.image = bpy.data.images.load(f'{tmp}/emit{P}.png'); em.interpolation = 'Cubic'
    nt.links.new(tx.outputs['Color'], bs.inputs['Base Color']); nt.links.new(tx.outputs['Alpha'], bs.inputs['Alpha'])
    nt.links.new(em.outputs['Color'], bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = 2.6
    bs.inputs['Roughness'].default_value = 0.4; bs.inputs['Specular IOR Level'].default_value = 0.4
    me.materials.append(mat)
    if os.environ.get('BELLY'):
        # the underside: the same shape below, in a darker, duller version of the picture, so a roll past 90 shows a belly
        dk = src * 0.5 + src.mean(-1, keepdims=True) * 0.1
        UP = os.environ.get('UNDER')
        if UP:   # Gemini's own underside picture (same outline), mirrored so it reads right seen from below, a step darker
            us, ua = key(UP); us = us[:, ::-1]; ua = ua[:, ::-1]
            ins = (ua > .99) & m; _, (iy, ix) = distance_transform_edt(~ins, return_indices=True); us = us[iy, ix]
            ub = float(os.environ.get('UB', '0.62')); dk = us * ub + us.mean(-1, keepdims=True) * 0.04
            ur, ug, ub = us[..., 0], us[..., 1], us[..., 2]
            ucy = np.clip(((ub - ur) - 0.25) * 3, 0, 1) * np.clip(((ug - ur) - 0.15) * 3, 0, 1) * np.clip((us.max(-1) - .45) * 3, 0, 1)
            Image.fromarray((np.clip(us * ucy[..., None], 0, 1) * 255).astype(np.uint8)).save(f'{tmp}/uemit{P}.png')
        Image.fromarray((np.dstack([np.clip(dk, 0, 1), m.astype(np.float32)]) * 255).astype(np.uint8)).save(f'{tmp}/bel{P}.png')
        mb = me.copy(); bob = bpy.data.objects.new('b', mb); bob.scale = (1, 1, -1); bpy.context.scene.collection.objects.link(bob); bob.parent = ob
        mt2 = mat.copy(); n2 = mt2.node_tree; t2 = [n for n in n2.nodes if n.type == 'TEX_IMAGE' and n.image.filepath.endswith(f'col{P}.png')][0]
        t2.image = bpy.data.images.load(f'{tmp}/bel{P}.png'); n2.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 1.0
        if UP:
            e2 = [n for n in n2.nodes if n.type == 'TEX_IMAGE' and n.image.filepath.endswith(f'emit{P}.png')][0]; e2.image = bpy.data.images.load(f'{tmp}/uemit{P}.png')
            n2.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 2.0
        mb.materials.clear(); mb.materials.append(mt2)
    scn = bpy.context.scene
    for name, e, rot in (('key', KEY, (40, -35, 0)), ('fill', FILL, (-50, 40, 0))):
        L = bpy.data.lights.new(name, 'SUN'); L.energy = e; L.angle = math.radians(8)
        o = bpy.data.objects.new(name, L); o.rotation_euler = tuple(math.radians(v) for v in rot); scn.collection.objects.link(o)
    wd = bpy.data.worlds.new('w'); scn.world = wd; wd.use_nodes = True
    wd.node_tree.nodes['Background'].inputs['Color'].default_value = (0.12, 0.11, 0.12, 1); wd.node_tree.nodes['Background'].inputs['Strength'].default_value = WORLD
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = H * sc
    co = bpy.data.objects.new('c', cam); co.location = (0, 0, 20); scn.collection.objects.link(co); scn.camera = co
    scn.render.engine = 'CYCLES'; scn.cycles.samples = SAMP; scn.cycles.device = 'CPU'
    scn.render.film_transparent = True; scn.render.resolution_x = 600; scn.render.resolution_y = 800
    scn.render.image_settings.file_format = 'PNG'; scn.render.image_settings.color_mode = 'RGBA'; scn.view_settings.view_transform = 'Standard'
    for a in ANG:
        ob.rotation_euler = (0, math.radians(a), 0); scn.render.filepath = f'{D}' + os.environ.get('OUT', 'raw') + f'/p{P}_{a:+04.0f}.png'
        bpy.ops.render.render(write_still=True)
print('done')
