# Blender test (Dec 12, Pat: "Try it on an enemy"): the spearhead as a relief model painted with its Gemini picture,
# lit from the top left, rendered at several bank angles so the light moves over it the way a 3D model would.
import bpy, numpy as np, math, sys, os
OUT = sys.argv[sys.argv.index('--') + 1]; ANG = [float(a) for a in sys.argv[sys.argv.index('--') + 2].split(',')]
YAW = float(sys.argv[sys.argv.index('--') + 3]) if len(sys.argv) > sys.argv.index('--') + 3 else 0
h = np.load('/home/user/blend/r4_h.npy'); m = np.load('/home/user/blend/r4_m.npy'); H, W = h.shape
S = 3; ys = np.arange(0, H, S); xs = np.arange(0, W, S); ny, nx = len(ys), len(xs)
sc = 1 / 100.0; TH = 1.6   # thickness of the body at its fullest, in world units (width is 5.9)
verts = []; uvs = {}
for j, y in enumerate(ys):
    for i, x in enumerate(xs):
        verts.append(((x - W / 2) * sc, -(y - H / 2) * sc, h[y, x] * TH))
faces = []
for j in range(ny - 1):
    for i in range(nx - 1):
        a = j * nx + i
        if m[ys[j], xs[i]] or m[ys[j + 1], xs[i]] or m[ys[j], xs[i + 1]] or m[ys[j + 1], xs[i + 1]]:
            faces.append((a, a + nx, a + nx + 1, a + 1))
bpy.ops.wm.read_factory_settings(use_empty=True)
me = bpy.data.meshes.new('spear'); me.from_pydata(verts, [], faces); me.update()
uv = me.uv_layers.new()
for poly in me.polygons:
    for li in poly.loop_indices:
        v = me.loops[li].vertex_index; j, i = divmod(v, nx)
        uv.data[li].uv = (xs[i] / (W - 1), 1 - ys[j] / (H - 1))
for p in me.polygons: p.use_smooth = True
ob = bpy.data.objects.new('spear', me); bpy.context.scene.collection.objects.link(ob)
# mirror the relief under itself so a banked body shows a belly, not an empty shell
mod = ob.modifiers.new('mir', 'MIRROR'); mod.use_axis = (False, False, True); mod.use_mirror_merge = False
mat = bpy.data.materials.new('m'); mat.use_nodes = True; nt = mat.node_tree; bs = nt.nodes['Principled BSDF']
tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = bpy.data.images.load('/home/user/blend/r4_col2.png'); tex.interpolation = 'Cubic'
# the picture already has light painted in: flatten it a little so Blender's light does the shaping
hsv = nt.nodes.new('ShaderNodeHueSaturation'); hsv.inputs['Value'].default_value = 1.0
nt.links.new(tex.outputs['Color'], hsv.inputs['Color']); nt.links.new(hsv.outputs['Color'], bs.inputs['Base Color'])
nt.links.new(tex.outputs['Alpha'], bs.inputs['Alpha'])
em = nt.nodes.new('ShaderNodeTexImage'); em.image = bpy.data.images.load('/home/user/blend/r4_emit.png'); em.interpolation = 'Cubic'
nt.links.new(em.outputs['Color'], bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = 2.4   # the engine port glows whatever the light
bs.inputs['Roughness'].default_value = 0.45; bs.inputs['Specular IOR Level'].default_value = 0.35
if hasattr(mat, 'blend_method'): mat.blend_method = 'CLIP'
me.materials.append(mat)
sc_ = bpy.context.scene
sun = bpy.data.lights.new('key', 'SUN'); sun.energy = 3.2; sun.angle = math.radians(8)
so = bpy.data.objects.new('key', sun); so.rotation_euler = (math.radians(40), math.radians(-35), math.radians(0)); sc_.collection.objects.link(so)
fill = bpy.data.lights.new('fill', 'SUN'); fill.energy = 0.6; fo = bpy.data.objects.new('fill', fill); fo.rotation_euler = (math.radians(-50), math.radians(40), 0); sc_.collection.objects.link(fo)
w = bpy.data.worlds.new('w'); sc_.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.12, 0.11, 0.12, 1); w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.9
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 11.0; co = bpy.data.objects.new('c', cam); co.location = (0, 0, 20); sc_.collection.objects.link(co); sc_.camera = co
sc_.render.engine = 'CYCLES'; sc_.cycles.samples = 48; sc_.cycles.device = 'CPU'
sc_.render.film_transparent = True; sc_.render.resolution_x = 800; sc_.render.resolution_y = 800
sc_.render.image_settings.file_format = 'PNG'; sc_.render.image_settings.color_mode = 'RGBA'
sc_.view_settings.view_transform = 'Standard'
for a in ANG:
    ob.rotation_euler = (0, math.radians(a), math.radians(YAW))
    sc_.render.filepath = f'{OUT}_{int(round(a)):+03d}.png'; bpy.ops.render.render(write_still=True)
