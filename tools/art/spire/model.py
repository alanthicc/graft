# Dec 4 (Pat: "try this new process on an entire new ship"): the Spire, built as one 3D model in Blender (bpy) from
# Pat's three Gemini pictures (art/gen/ship_spire_{shell,jet,drones}_gemini.png), so the closed shell, the bare jet
# and the drones always match. Coordinates are game units, x right, y up (nose up), origin at the core; the outlines
# were traced from the pictures at 0.1227 units per pixel about pixel (703, 388).
# Run: python3 tools/art/spire/model.py OUTDIR [what ...]   what: shell jet plates (default all)
import bpy, bmesh, math, sys, os, json
from mathutils import Vector
K = 72 / 652; CX, CY = 703, 388
def P(pts): return [((x - CX) * K, (CY - y) * K) for x, y in pts]
# shell plates, right side (picture pixels): seams run from the core ring to the outline
CORE_R = 4.0
SHELL = {
  'nose':  P([(703, 56), (800, 285), (737, 352), (703, 340)]),
  'shoulder': P([(800, 285), (883, 388), (748, 388), (737, 352)]),
  'flank': P([(748, 392), (883, 392), (812, 497), (733, 420)]),
  'wing':  P([(883, 392), (1057, 678), (822, 522), (812, 497)]),
  'tail':  P([(703, 432), (733, 420), (812, 497), (822, 522), (705, 708)]),
}
# sub-panel cuts (picture pixels, a line through two points): the game's ships read as many small inked panels, so
# each big plate is broken into two to four, each raised a little differently
CUTS = {
  'nose': [((712, 60), (722, 345)), ((703, 205), (780, 238))],
  'shoulder': [((768, 318), (812, 390)), ((790, 300), (858, 372))],
  'flank': [((800, 390), (770, 470)), ((840, 392), (790, 478))],
  'wing': [((915, 430), (845, 520)), ((985, 545), (920, 590)), ((895, 400), (1060, 668))],
  'tail': [((712, 425), (713, 708)), ((703, 575), (790, 540))],
}
# panel heights: the spine strips stand proud, outer panels sit lower, so the shell reads layered
def clip(pts, a, b, side):
    (ax, ay), (bx, by) = a, b; f = lambda p: side * ((bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax)); out = []
    for i, p in enumerate(pts):
        q = pts[(i + 1) % len(pts)]; fp, fq = f(p), f(q)
        if fp >= 0: out.append(p)
        if (fp >= 0) != (fq >= 0): t = fp / (fp - fq); out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
    return out
def panels(name):
    ps = [SHELL[name]]
    for a, b in CUTS.get(name, []):
        a, b = P([a])[0], P([b])[0]; ps = [c for p in ps for c in (clip(p, a, b, 1), clip(p, a, b, -1)) if len(c) >= 3]
    return ps
def area(pts): return abs(sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]))) / 2
JET_BODY = P([(703, 58), (722, 86), (741, 158), (755, 230), (763, 278), (771, 320), (784, 345), (790, 500), (770, 530), (767, 630), (757, 674), (742, 698), (704, 710)])
JET_WING = P([(790, 345), (803, 290), (1005, 602), (993, 614), (812, 506), (790, 506)])
PEARL = (0.91, 0.94, 1.0); PINK = (1.0, 0.22, 0.32); BLUE = (0.3, 0.7, 1.0)

def mat(name, col, metal=0.55, rough=0.42, emit=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    if emit: b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = emit
    return m
def mirror(pts, sx): return [(sx * x, y) for x, y in (pts if sx > 0 else reversed(pts))]
def prism(name, pts, h=2.2, gap=0.35, cham=1.1, chz=0.9, crown=0.0, poke=0.0, mats=None, z0=0.0):
    """a plate: the outline shrunk by half a seam, raised h, its top chamfered in by cham and up by chz; poke raises
    a facet point in the middle, crown lifts the top towards the ship's centre line"""
    bm = bmesh.new(); vs = [bm.verts.new((x, y, z0)) for x, y in pts]; f = bm.faces.new(vs)
    if f.normal.z < 0: f.normal_flip()
    if gap > 0:
        r = bmesh.ops.inset_region(bm, faces=[f], thickness=gap, depth=0); bmesh.ops.delete(bm, geom=r['faces'], context='FACES')
        f = [g for g in bm.faces][0]
    e = bmesh.ops.extrude_face_region(bm, geom=[f]); top = [g for g in e['geom'] if isinstance(g, bmesh.types.BMFace)][0]
    for v in top.verts: v.co.z += h
    r = bmesh.ops.inset_region(bm, faces=[top], thickness=cham, depth=chz)
    for v in top.verts: v.co.z += crown * max(0, 1 - abs(v.co.x) / 40)
    if poke: q = bmesh.ops.poke(bm, faces=[top]); [setattr(v.co, 'z', v.co.z + poke) for v in q['verts']]
    bmesh.ops.reverse_faces(bm, faces=[f])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    for m in (mats or [GUN]): me.materials.append(m)
    for p in me.polygons: p.use_smooth = False
    return o
def flat(name, pts, z, m):
    me = bpy.data.meshes.new(name); me.from_pydata([(x, y, z) for x, y in pts], [], [list(range(len(pts)))]); me.materials.append(m)
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o

def scene(res=920, span=100, cy=0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 96; sc.cycles.use_denoising = True
    sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = res
    sc.view_settings.view_transform = 'Standard'
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam)
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = span; cam.location = (0, cy, 60); sc.camera = cam
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun)
    sun.data.energy = 2.6; sun.rotation_euler = (math.radians(48), math.radians(-30), math.radians(-25))
    fill = bpy.data.objects.new('fill', bpy.data.lights.new('fill', 'SUN')); sc.collection.objects.link(fill)
    fill.data.energy = 0.35; fill.rotation_euler = (math.radians(-50), math.radians(40), 0)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.05, 0.055, 0.07, 1)
    global GUN, DARK, SEAM, CORE, ENG
    GUN = mat('gun', (0.30, 0.33, 0.38), 0.35, 0.5); DARK = mat('dark', (0.17, 0.19, 0.23), 0.35, 0.5); SEAM = mat('seam', PEARL, 0, 0.5, 2.5)
    CORE = mat('core', PINK, 0, 0.3, 0.9); ENG = mat('eng', BLUE, 0, 0.3, 6)
def core():
    bpy.ops.mesh.primitive_uv_sphere_add(radius=2.9, location=(0, 0, 3.2), segments=24, ring_count=12); bpy.context.object.data.materials.append(CORE)
    bpy.ops.mesh.primitive_cylinder_add(radius=CORE_R + 0.9, depth=2.6, location=(0, 0, 1.3), vertices=32); bpy.context.object.data.materials.append(DARK)
def shell(only=None):
    out = SHELL['nose'][:2] + SHELL['shoulder'][1:2] + SHELL['wing'][1:3] + SHELL['tail'][4:5]
    flat('base', out + [(-x, y) for x, y in reversed(out)], 0.0, DARK)
    for sx in (1, -1):
        for name in SHELL:
            if only and name != only: continue
            crown = {'nose': 1.6, 'tail': 1.4}.get(name, 0.8)
            for i, pts in enumerate(panels(name)):
                spine = min(abs(x) for x, y in pts) < 0.3 and max(abs(x) for x, y in pts) < 2.0
                h = 3.0 if spine else 2.4 - 0.35 * (i % 2)
                prism('%s%d_%s' % (name, i, 'R' if sx > 0 else 'L'), mirror(pts, sx), h=h, gap=0.3, cham=1.5 if area(pts) > 40 else 0.8,
                      chz=1.3, crown=crown, poke=0.4 if name in ('wing', 'shoulder', 'flank') and area(pts) > 60 else 0)
    # the pearl seams: the centre line, the line across the core and the two diagonals, glowing between the plates
    for sx in (1, -1):
        for a, b in [((800, 285), (737, 352)), ((883, 390), (748, 390)), ((733, 420), (812, 497)), ((812, 497), (822, 522))]:
            strip('sm%d%d' % (sx, a[0]), [(sx * x, y) for x, y in P([a, b])], 0.15, 0.3)
    strip('smc', P([(703, 70), (703, 336)]), 0.15, 0.3); strip('smt', P([(703, 436), (704, 700)]), 0.15, 0.3)
# Focus: each plate flies to its own slot in a V ahead of the jet as a gun drone: the plate itself, shrunk and turned
# so its sharpest point leads, with a pearl muzzle at that point (slots in game units, right side; the left mirrors)
SLOT = {'nose': (5, 50), 'shoulder': (13.5, 46), 'flank': (22, 42), 'wing': (30.5, 38), 'tail': (39, 34)}
DRONE_K = 0.45
DRONE_CAM = 20   # the drones' render looks 20 units further up, so the V fits
def drone_xf(name):
    pts = SHELL[name]; cx = sum(x for x, y in pts) / len(pts); cy = sum(y for x, y in pts) / len(pts)
    tx, ty = max(pts, key=lambda p: (p[0] - cx) ** 2 + (p[1] - cy) ** 2); a = math.pi / 2 - math.atan2(ty - cy, tx - cx)
    ca, sa = math.cos(a), math.sin(a); sx, sy = SLOT[name]
    return lambda x, y: (sx + DRONE_K * (ca * (x - cx) - sa * (y - cy)), sy + DRONE_K * (sa * (x - cx) + ca * (y - cy)))
def drones():
    for sx in (1, -1):
        for name in SHELL:
            f = drone_xf(name); tip = (-1e9, 0)
            for i, pts in enumerate(panels(name)):
                q = [f(x, y) for x, y in pts]; tip = max([tip] + q, key=lambda p: p[1])
                prism('d%s%d_%s' % (name, i, 'R' if sx > 0 else 'L'), mirror(q, sx), h=1.8, gap=0.25, cham=0.7, chz=0.8, crown=0)
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.75, location=(sx * tip[0], tip[1] + 0.2, 2.6), segments=12, ring_count=6)
            o = bpy.context.object; o.name = 'd%smz_%s' % (name, 'R' if sx > 0 else 'L'); o.data.materials.append(SEAM)
def jet():
    body = JET_BODY + [(-x, y) for x, y in reversed(JET_BODY[1:-1])]
    prism('body', body, h=2.6, gap=0, cham=2.2, chz=1.8, crown=0.9, mats=[DARK])
    for sx in (1, -1):
        prism('wing_' + str(sx), mirror(JET_WING, sx), h=1.4, gap=0.0, cham=1.0, chz=0.4, mats=[DARK])
        bpy.ops.mesh.primitive_cylinder_add(radius=1.1, depth=1.5, location=(sx * 3.4, -38.6, 1.5), vertices=16); bpy.context.object.data.materials.append(ENG)
def strip(name, pts, z, w=0.32):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = w; cu.bevel_resolution = 1
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for p, (x, y, zz) in zip(sp.points, [(x, y, z(x, y) if callable(z) else z) for x, y in pts]): p.co = (x, y, zz, 1)
    o = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(SEAM); return o
def jet_trim():
    zb = lambda x, y: 2.6 + 1.8 + 0.9 * max(0, 1 - abs(x) / 40) + 0.12
    for sx in (1, -1):
        # two long lines down the body either side of the spine, and a frame inset in each wing
        strip('bt%d' % sx, [(sx * 2.2, 26.0), (sx * 2.8, 6.0), (sx * 4.6, 0.5)], zb)
        strip('bb%d' % sx, [(sx * 4.6, -2.5), (sx * 3.2, -12.0), (sx * 2.6, -34.0)], zb)
        w = P([(812, 345), (817, 320), (975, 590), (822, 505), (808, 505), (808, 350)])
        strip('wt%d' % sx, [(sx * x, y) for x, y in w], 1.4 + 0.4 + 0.08, 0.26)
def idpass(path):
    """every object flat in its own colour, no light, no blur: pixel.py inks the borders between them and keeps the
    glowing ones (seams, core, engines) in their colour"""
    sc = bpy.context.scene; sc.cycles.samples = 1; sc.cycles.use_denoising = False; sc.cycles.filter_width = 0.01; sc.view_settings.view_transform = 'Raw'; sc.render.dither_intensity = 0; sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0
    glow = {}
    for i, o in enumerate([o for o in sc.objects if o.type in ('MESH', 'CURVE')]):
        r, g, b = ((i * 37) % 251 + 2) / 255, ((i * 91) % 251 + 2) / 255, ((i * 157) % 251 + 2) / 255
        m = bpy.data.materials.new('id%d' % i); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
        e = nt.nodes.new('ShaderNodeEmission'); e.inputs['Color'].default_value = (r, g, b, 1); e.inputs['Strength'].default_value = 1
        out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], out.inputs[0])
        was = o.data.materials[0] if o.data.materials else None
        glow['%d,%d,%d' % (round(r * 255), round(g * 255), round(b * 255))] = [was.name if was and was.name in ('core', 'dark') else 'glow' if was and was.name in ('seam', 'eng') else '', o.name]
        for k in range(len(o.data.materials)): o.data.materials[k] = m
    for o in [o for o in sc.objects if o.type == 'LIGHT']: o.data.energy = 0
    render(path); json.dump(glow, open(path[:-4] + '.json', 'w'))
def normpass(path):
    """every surface emits its own normal (0.5 + n / 2): pixel.py lights the facets itself, flat and noiseless, and
    bands them into the game's steel tones"""
    sc = bpy.context.scene; sc.cycles.samples = 1; sc.cycles.use_denoising = False; sc.cycles.filter_width = 0.01; sc.view_settings.view_transform = 'Raw'; sc.render.dither_intensity = 0
    m = bpy.data.materials.new('nrm'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    g = nt.nodes.new('ShaderNodeNewGeometry'); v = nt.nodes.new('ShaderNodeVectorMath'); v.operation = 'MULTIPLY_ADD'
    v.inputs[1].default_value = (0.5, 0.5, 0.5); v.inputs[2].default_value = (0.5, 0.5, 0.5)
    e = nt.nodes.new('ShaderNodeEmission'); out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(g.outputs['Normal'], v.inputs[0]); nt.links.new(v.outputs[0], e.inputs['Color']); nt.links.new(e.outputs[0], out.inputs[0])
    keep = {}
    for o in [o for o in sc.objects if o.type in ('MESH', 'CURVE')]:
        keep[o.name] = list(o.data.materials)
        for k in range(len(o.data.materials)): o.data.materials[k] = m
    render(path)
    for o in [o for o in sc.objects if o.name in keep]:
        for k, mm in enumerate(keep[o.name]): o.data.materials[k] = mm
def render(path):
    bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    out = sys.argv[1]; what = sys.argv[2:] or ['shell', 'drones', 'jet']
    if 'shell' in what:
        scene(); core(); shell()
        render(os.path.join(out, 'shell.png')); normpass(os.path.join(out, 'shell_n.png')); idpass(os.path.join(out, 'shell_id.png'))
    if 'drones' in what:
        scene(cy=DRONE_CAM); drones(); render(os.path.join(out, 'drones.png')); normpass(os.path.join(out, 'drones_n.png')); idpass(os.path.join(out, 'drones_id.png'))
    if 'jet' in what:
        scene(); core(); jet(); jet_trim(); render(os.path.join(out, 'jet.png')); normpass(os.path.join(out, 'jet_n.png')); idpass(os.path.join(out, 'jet_id.png'))
