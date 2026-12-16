# Blender planet test (Dec 13, Pat picked the infected planet): Pat's Gemini surface map on a globe, sun from the top left
# and low, so the limb near the top of the screen catches the light and the rest falls toward night, where amber lights
# show along the infection. A thin shell adds the atmosphere's rim. Renders a few spin steps.
import bpy, math, sys, os
args = sys.argv[sys.argv.index('--') + 1:]
OUT = args[0]; KEYS = [[float(v) for v in k.split(':')] for k in args[1].split(',')]; RX, RY = int(args[2]), int(args[3]); SAMP = int(args[4])
R = float(args[6]) if len(args) > 6 else 2.5; CY = float(args[7]) if len(args) > 7 else -1.3; TILT = float(args[5]) if len(args) > 5 else 18
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
bpy.ops.mesh.primitive_uv_sphere_add(segments=192, ring_count=96, radius=R, location=(0, CY, -R))
pl = bpy.context.active_object; bpy.ops.object.shade_smooth()
pl.rotation_mode = 'ZYX'
bpy.ops.mesh.primitive_uv_sphere_add(segments=192, ring_count=96, radius=R * 1.018, location=(0, CY, -R))
at = bpy.context.active_object; bpy.ops.object.shade_smooth()
Ld = (-0.80, 0.45, -0.12); n = math.sqrt(sum(c * c for c in Ld)); Ld = tuple(c / n for c in Ld)
def node(nt, t, **kw):
    x = nt.nodes.new(t)
    for k, v in kw.items(): x.inputs[k].default_value = v
    return x
# planet material
m = bpy.data.materials.new('pl'); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes['Principled BSDF']
tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = bpy.data.images.load(os.path.abspath('alb.png')); tex.interpolation = 'Cubic'
inf = nt.nodes.new('ShaderNodeTexImage'); inf.image = bpy.data.images.load(os.path.abspath('inf.png')); inf.image.colorspace_settings.name = 'Non-Color'
nt.links.new(tex.outputs['Color'], bs.inputs['Base Color'])
bs.inputs['Roughness'].default_value = 0.85; bs.inputs['Specular IOR Level'].default_value = 0.15
# night side: dot(world normal, sun) -> 1 on the dark side
geo = nt.nodes.new('ShaderNodeNewGeometry')
dot = nt.nodes.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; dot.inputs[1].default_value = Ld
nt.links.new(geo.outputs['Normal'], dot.inputs[0])
night = nt.nodes.new('ShaderNodeMapRange'); night.inputs['From Min'].default_value = 0.12; night.inputs['From Max'].default_value = -0.10
nt.links.new(dot.outputs['Value'], night.inputs['Value'])
noi = node(nt, 'ShaderNodeTexNoise', Scale=2600.0, Detail=1.0)
nt.links.new(geo.outputs['Position'], noi.inputs['Vector'])
spk = nt.nodes.new('ShaderNodeMapRange'); spk.inputs['From Min'].default_value = 0.60; spk.inputs['From Max'].default_value = 0.68
nt.links.new(noi.outputs['Fac'], spk.inputs['Value'])
m1 = nt.nodes.new('ShaderNodeMath'); m1.operation = 'MULTIPLY'; nt.links.new(inf.outputs['Color'], m1.inputs[0]); nt.links.new(spk.outputs['Result'], m1.inputs[1])
m2 = nt.nodes.new('ShaderNodeMath'); m2.operation = 'MULTIPLY'; nt.links.new(m1.outputs['Value'], m2.inputs[0]); nt.links.new(night.outputs['Result'], m2.inputs[1])
m3 = nt.nodes.new('ShaderNodeMath'); m3.operation = 'MULTIPLY'; m3.inputs[1].default_value = 1.4; nt.links.new(m2.outputs['Value'], m3.inputs[0])
# Dec 16: sparsified settlement lights (lights.png, bone-white, blacks crushed) join the amber
# infection speckle as night-side emission, so they rotate with the globe and the terminator
# hides them on the day side. Emission colour carries both, strength is 1.
amb = nt.nodes.new('ShaderNodeVectorMath'); amb.operation = 'SCALE'; amb.inputs[0].default_value = (1.0, 0.42, 0.12)
nt.links.new(m3.outputs['Value'], amb.inputs['Scale'])
emcol = amb
if os.path.exists(os.path.abspath('lights.png')):
    lit = nt.nodes.new('ShaderNodeTexImage'); lit.image = bpy.data.images.load(os.path.abspath('lights.png')); lit.interpolation = 'Cubic'
    lscale = nt.nodes.new('ShaderNodeVectorMath'); lscale.operation = 'SCALE'
    nt.links.new(lit.outputs['Color'], lscale.inputs[0]); nt.links.new(night.outputs['Result'], lscale.inputs['Scale'])
    lmul = nt.nodes.new('ShaderNodeVectorMath'); lmul.operation = 'SCALE'; lmul.inputs['Scale'].default_value = 3.5
    nt.links.new(lscale.outputs['Vector'], lmul.inputs[0])
    emcol = nt.nodes.new('ShaderNodeVectorMath'); emcol.operation = 'ADD'
    nt.links.new(amb.outputs['Vector'], emcol.inputs[0]); nt.links.new(lmul.outputs['Vector'], emcol.inputs[1])
nt.links.new(emcol.outputs['Vector'], bs.inputs['Emission Color'])
bs.inputs['Emission Strength'].default_value = 1.0
lw0 = nt.nodes.new('ShaderNodeLayerWeight'); lw0.inputs['Blend'].default_value = 0.2
pw0 = nt.nodes.new('ShaderNodeMath'); pw0.operation = 'POWER'; pw0.inputs[1].default_value = 3.0; nt.links.new(lw0.outputs['Facing'], pw0.inputs[0])
dy = nt.nodes.new('ShaderNodeMapRange'); dy.inputs['From Min'].default_value = -0.2; dy.inputs['From Max'].default_value = 0.7; nt.links.new(dot.outputs['Value'], dy.inputs['Value'])
hz = nt.nodes.new('ShaderNodeMath'); hz.operation = 'MULTIPLY'; nt.links.new(pw0.outputs['Value'], hz.inputs[0]); nt.links.new(dy.outputs['Result'], hz.inputs[1])
hem = nt.nodes.new('ShaderNodeEmission'); hem.inputs['Color'].default_value = (0.36, 0.38, 0.66, 1); hem.inputs['Strength'].default_value = 0.9
add = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(hz.outputs['Value'], add.inputs['Fac'])
nt.links.new(bs.outputs['BSDF'], add.inputs[1]); nt.links.new(hem.outputs['Emission'], add.inputs[2])
nt.links.new(add.outputs['Shader'], nt.nodes['Material Output'].inputs['Surface'])
pl.data.materials.append(m)
# atmosphere shell: rim glow on the lit side only
a = bpy.data.materials.new('at'); a.use_nodes = True; nt = a.node_tree
for n_ in list(nt.nodes): nt.nodes.remove(n_)
out = nt.nodes.new('ShaderNodeOutputMaterial'); tr = nt.nodes.new('ShaderNodeBsdfTransparent'); em = nt.nodes.new('ShaderNodeEmission')
em.inputs['Color'].default_value = (0.42, 0.44, 0.78, 1); em.inputs['Strength'].default_value = 1.6
lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs["Blend"].default_value = 0.35
pw = nt.nodes.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 5.0; nt.links.new(lw.outputs['Facing'], pw.inputs[0])
geo = nt.nodes.new('ShaderNodeNewGeometry'); dot = nt.nodes.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'; dot.inputs[1].default_value = Ld
nt.links.new(geo.outputs['Normal'], dot.inputs[0])
day = nt.nodes.new('ShaderNodeMapRange'); day.inputs['From Min'].default_value = -0.25; day.inputs['From Max'].default_value = 0.6
nt.links.new(dot.outputs['Value'], day.inputs['Value'])
f = nt.nodes.new('ShaderNodeMath'); f.operation = 'MULTIPLY'; nt.links.new(pw.outputs['Value'], f.inputs[0]); nt.links.new(day.outputs['Result'], f.inputs[1])
mx = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(f.outputs['Value'], mx.inputs['Fac']); nt.links.new(tr.outputs['BSDF'], mx.inputs[1]); nt.links.new(em.outputs['Emission'], mx.inputs[2])
nt.links.new(mx.outputs['Shader'], out.inputs['Surface'])
bpy.data.objects.remove(at)
# cloud shell: procedural, banded east-west, lit by the same sun so it goes dark on the night side
bpy.ops.mesh.primitive_uv_sphere_add(segments=192, ring_count=96, radius=1.0, location=(0, 0, 0))
cl = bpy.context.active_object; bpy.ops.object.shade_smooth(); cl.rotation_mode = 'ZYX'
c = bpy.data.materials.new('cl'); c.use_nodes = True; nt = c.node_tree; cb = nt.nodes['Principled BSDF']
cb.inputs['Base Color'].default_value = (0.70, 0.68, 0.70, 1); cb.inputs['Roughness'].default_value = 1.0; cb.inputs['Specular IOR Level'].default_value = 0.0
tc = nt.nodes.new('ShaderNodeTexCoord'); sv = nt.nodes.new('ShaderNodeVectorMath'); sv.operation = 'MULTIPLY'; sv.inputs[1].default_value = (1.0, 1.0, 3.2)
nt.links.new(tc.outputs['Object'], sv.inputs[0])
cn = node(nt, 'ShaderNodeTexNoise', Scale=2.6, Detail=9.0, Roughness=0.62, Distortion=0.35)
nt.links.new(sv.outputs['Vector'], cn.inputs['Vector'])
cn2 = node(nt, 'ShaderNodeTexNoise', Scale=1.1, Detail=2.0)
nt.links.new(tc.outputs['Object'], cn2.inputs['Vector'])
mix = nt.nodes.new('ShaderNodeMath'); mix.operation = 'MULTIPLY_ADD'; mix.inputs[1].default_value = 0.35
nt.links.new(cn2.outputs['Fac'], mix.inputs[0]); nt.links.new(cn.outputs['Fac'], mix.inputs[2])
cov = nt.nodes.new('ShaderNodeMapRange'); cov.inputs['From Min'].default_value = 0.70; cov.inputs['From Max'].default_value = 0.86; cov.inputs['To Max'].default_value = 0.9
nt.links.new(mix.outputs['Value'], cov.inputs['Value']); nt.links.new(cov.outputs['Result'], cb.inputs['Alpha'])
cl.data.materials.append(c)
# sun
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 2.6; sun.angle = math.radians(1)
so = bpy.data.objects.new('sun', sun); sc.collection.objects.link(so)
so.rotation_euler = (0, 0, 0)
import mathutils
so.rotation_euler = mathutils.Vector(Ld).to_track_quat('Z', 'Y').to_euler()   # the light's -Z points away from Ld
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.0
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 6.4; co = bpy.data.objects.new('c', cam); co.location = (0, 0, 30); sc.collection.objects.link(co); sc.camera = co
sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMP; sc.cycles.device = 'CPU'
try: sc.cycles.use_denoising = True
except Exception: pass
sc.render.film_transparent = True; sc.render.resolution_x = RX; sc.render.resolution_y = RY
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
sc.view_settings.view_transform = 'Standard'
for i, (sp, cs, Rk, top) in enumerate(KEYS):
    cy = top - Rk
    pl.scale = (Rk / R,) * 3; pl.location = (0, cy, -Rk)
    cl.scale = (Rk * 1.008,) * 3; cl.location = (0, cy, -Rk)
    pl.rotation_euler = (math.radians(-TILT), 0, math.radians(sp))   # pole up the screen, tipped toward us; spins about it
    cl.rotation_euler = (math.radians(-TILT), 0, math.radians(cs))
    sc.render.filepath = f'{OUT}_{i:02d}.png'; bpy.ops.render.render(write_still=True)
