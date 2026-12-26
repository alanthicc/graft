#!/usr/bin/env python3
"""The supply crate and the armour pickup (Pat, Dec 26: "i want a proper loot box sprite", "nothing themed from the enemies"; and for the gold
one "something better designed and makes you attracted to it and want to grab it"). Ours, not theirs: cold painted steel, straight edges,
corner irons, a light in the seam. Modelled and turned in Blender so both keep moving. Strips of square frames in godot/art:
  st_crate 24 (half a turn, it repeats)  st_crate_open 24 (its lid sprung)  st_box, st_box_open (the same unlit: no armour inside)  st_lid 16, st_side 16 (tumbling; _b unlit)  st_mail 24 (the pickup)
    python3 tools/art/blender/loot.py [name ...]      needs `pip install bpy numpy pillow scipy`"""
import json, math, os, sys, tempfile
import bpy, numpy as np
from mathutils import Matrix, Vector
from PIL import Image
from scipy import ndimage as nd
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", ".."); A = os.path.join(R, "godot", "art"); UP = 4
S = None
def fresh():
    global S
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
    S.render.engine = "CYCLES"; S.cycles.samples = 20; S.cycles.use_denoising = False; S.render.film_transparent = True; S.cycles.max_bounces = 4
    S.view_settings.view_transform = "Standard"; S.render.image_settings.color_mode = "RGBA"
    w = bpy.data.worlds.new("w"); S.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.30, 0.36, 0.48, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 0.55
    for loc, e, size, col in (((-4, -4, 7), 620, 2.5, (1, 0.97, 0.9)), ((5, -3, 2), 160, 2, (0.65, 0.78, 1)), ((0, 5, 4), 260, 3, (1, 1, 1))):
        l = bpy.data.lights.new("a", "AREA"); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new("a", l); S.collection.objects.link(o); o.location = loc
        o.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler()
def cam(ortho, el):
    c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = ortho; o = bpy.data.objects.new("c", c); S.collection.objects.link(o); S.camera = o
    o.location = (0, -10 * math.cos(el), 10 * math.sin(el)); o.rotation_euler = (math.pi / 2 - el, 0, 0)
def worn(m, col, bare):      # paint rubbed through to bare metal and streaked with soot
    t = m.node_tree; b = t.nodes["Principled BSDF"]; n = t.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 3.4; n.inputs["Detail"].default_value = 6; n.inputs["Roughness"].default_value = 0.75
    c = t.nodes.new("ShaderNodeTexCoord"); t.links.new(c.outputs["Object"], n.inputs["Vector"]); k = t.nodes.new("ShaderNodeValToRGB"); t.links.new(n.outputs[0], k.inputs[0]); t.links.new(k.outputs[0], b.inputs["Base Color"])
    e = k.color_ramp.elements; e[0].position = 0.36; e[0].color = (*[x * 0.32 for x in col], 1); e[1].position = 0.47; e[1].color = (*col, 1)
    for q, d in ((0.60, col), (0.66, bare)): z = e.new(q); z.color = (*d, 1)
    return m
def mat(col, metal=0.0, rough=0.5, glow=0.0):
    m = bpy.data.materials.new("m"); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Metallic"].default_value = metal; b.inputs["Roughness"].default_value = rough
    if glow: b.inputs["Emission Color"].default_value = (*col, 1); b.inputs["Emission Strength"].default_value = glow
    return m
def box(sz, at, m, par, bev=0.05, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0)); o = bpy.context.object; o.scale = sz; bpy.ops.object.transform_apply(scale=True)
    if bev: k = o.modifiers.new("b", "BEVEL"); k.width = bev; k.segments = 1
    o.data.materials.append(m); o.location = at; o.rotation_euler = rot; o.parent = par; return o
def empty():
    o = bpy.data.objects.new("e", None); S.collection.objects.link(o); return o
def shoot(name, n, px, pose):
    S.render.resolution_x = S.render.resolution_y = px * UP; out = np.zeros((px, px * n, 4), np.uint8); t = tempfile.mkdtemp()
    for f in range(n):
        pose(f / n); S.render.filepath = os.path.join(t, "f.png"); bpy.ops.render.render(write_still=True)
        a = np.asarray(Image.open(S.render.filepath).convert("RGBA")).astype(float); al = a[..., 3:] / 255
        lo = lambda z: z.reshape(px, UP, px, UP, -1).mean((1, 3))
        al2 = lo(al); c = lo(a[..., :3] * al) / np.maximum(al2, 1e-3); on = al2[..., 0] > 0.5
        c = np.clip((c - 128) * 1.12 + 128, 0, 255)
        ink = nd.binary_dilation(on) & ~on      # one dark pixel round it, so it reads on fire and on bone
        fr = np.zeros((px, px, 4), np.uint8); fr[on, :3] = c[on]; fr[on, 3] = 255; fr[ink] = (10, 12, 20, 255); out[:, f * px:(f + 1) * px] = fr
    Image.fromarray(out).save(os.path.join(A, name + ".png"))
    p = os.path.join(A, "manifest.json"); M = json.load(open(p)); M[name] = {"h": float(px), "px": 0.0, "py": 0.0, "w": float(px * n)}; json.dump(M, open(p, "w"), separators=(",", ":")); print(name, n, "x", px)

STEEL, DARK, EDGE = (0.115, 0.135, 0.145), (0.02, 0.023, 0.03), (0.50, 0.49, 0.45); LIGHT = (1.0, 0.36, 0.025)
def side(par, w, h, at, rot, steel, dark, edge, lamp):      # one wall: a frame, a sunk panel, two ribs, a lamp
    g = empty(); g.parent = par; g.location = at; g.rotation_euler = rot
    box((w, 0.10, h), (0, 0, 0), steel, g, 0.02); box((w * 0.70, 0.05, h * 0.52), (0, -0.05, 0), dark, g, 0.03)
    for x in (-w * 0.2, w * 0.2): box((w * 0.12, 0.10, h * 0.62), (x, -0.05, 0), steel, g, 0.02)
    box((w * 0.17, 0.10, h * 0.20), (0, -0.09, 0), lamp, g, 0.02); return g
def lid(par, z, steel, dark, edge, lamp):
    g = empty(); g.parent = par; g.location = (0, 0, z)
    box((2.06, 1.46, 0.26), (0, 0, 0.13), steel, g, 0.10); box((1.35, 0.80, 0.08), (0, 0, 0.27), dark, g, 0.04)
    for x in (-0.36, 0.36): box((0.16, 1.50, 0.14), (x * 2.1, 0, 0.22), edge, g, 0.03)
    box((0.62, 0.16, 0.08), (0, 0, 0.32), lamp, g, 0.02); box((0.16, 0.50, 0.08), (0, 0, 0.32), lamp, g, 0.02); return g      # a cross: help inside
def crate(name, sprung, lit=True):
    fresh(); cam(2.9, math.radians(38)); r = empty(); m = (worn(mat(STEEL, 0.25, 0.5), STEEL, (0.34, 0.34, 0.33)), mat(DARK, 0.6, 0.5), worn(mat(EDGE, 0.5, 0.4), EDGE, (0.75, 0.73, 0.68)), mat(LIGHT, 0, 0.5, 1.5) if lit else mat((0.30, 0.29, 0.26), 0, 0.5, 0.5))
    box((1.86, 1.26, 1.0), (0, 0, -0.1), m[1], r, 0.05); box((1.94, 1.34, 0.12 + 0.2 * sprung), (0, 0, 0.44), m[3], r, 0.02)
    for q, w, d in ((0, 2.0, 0.68), (2, 2.0, 0.68), (1, 1.4, 0.98), (3, 1.4, 0.98)): side(r, w * 0.92, 0.86, (math.sin(q * math.pi / 2) * d, -math.cos(q * math.pi / 2) * d, -0.12), (0, 0, q * math.pi / 2), *m)
    for x in (-1, 1):
        for y in (-1, 1): box((0.26, 0.26, 1.06), (x * 0.95, y * 0.65, -0.12), m[2], r, 0.06)
    box((2.04, 1.44, 0.14), (0, 0, -0.62), m[2], r, 0.05); L = lid(r, 0.48 + 0.24 * sprung, *m); L.rotation_euler = (0.10 * sprung, -0.09 * sprung, 0)
    r.location.z = -0.05
    shoot(name, 24, 64, lambda u: setattr(r, "rotation_euler", (0.10 * math.sin(u * 2 * math.pi), 0.08 * math.cos(u * 2 * math.pi), 0.4 + u * math.pi)))
def scrap(name, what, px, lit=True):
    fresh(); cam(2.9 * px / 64, 0.3); r = empty(); m = (worn(mat(STEEL, 0.25, 0.5), STEEL, (0.34, 0.34, 0.33)), mat(DARK, 0.6, 0.5), worn(mat(EDGE, 0.5, 0.4), EDGE, (0.75, 0.73, 0.68)), mat(LIGHT, 0, 0.5, 1.2) if lit else mat((0.30, 0.29, 0.26), 0, 0.5, 0.5))
    if what: lid(r, -0.1, *m)
    else: side(r, 1.8, 0.86, (0, 0, 0), (0, 0, 0), *m)
    ax = Vector((0.8, 0.35, 0.5)).normalized(); r.rotation_mode = "QUATERNION"
    shoot(name, 16, px, lambda u: setattr(r, "rotation_quaternion", Matrix.Rotation(u * 2 * math.pi, 4, ax).to_quaternion()))
def mail():      # what it gives you is armour: a gold shield in two halves, held apart by a hot core, spinning like a coin
    fresh(); cam(2.35, math.radians(6)); r = empty(); S.world.node_tree.nodes["Background"].inputs[1].default_value = 1.0
    gold, deep, hot = mat((1.0, 0.47, 0.04), 0.6, 0.28, 0.10), mat((0.30, 0.10, 0.01), 0.7, 0.4, 0.02), mat((1.0, 0.70, 0.22), 0.0, 0.3, 1.5)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.36); h = bpy.context.object; h.scale = (0.72, 0.72, 1.35); h.location = (0, 0, 0.06); h.data.materials.append(hot); h.parent = r
    for sx in (-1, 1):
        for prof, th, bev, m in (([(0.10, 0.72), (0.52, 0.94), (0.86, 0.70), (0.82, 0.02), (0.52, -0.52), (0.10, -1.0), (0.10, -0.50), (0.36, 0.06), (0.10, 0.48)], 0.34, 0.11, gold),
                                 ([(0.20, 0.66), (0.80, 0.62), (0.72, 0.0), (0.16, -0.78), (0.44, 0.06)], 0.46, 0.03, deep)):
            if m is deep: prof = [(0.52, 0.66), (0.70, 0.54), (0.67, 0.06), (0.36, -0.46), (0.52, 0.04)]      # a cut line down each half
            if sx > 0: prof = prof[::-1]
            n = len(prof); v = [(sx * x, -th / 2, z) for x, z in prof] + [(sx * x, th / 2, z) for x, z in prof]
            fa = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [((j + 1) % n, j, j + n, (j + 1) % n + n) for j in range(n)]
            me = bpy.data.meshes.new("p"); me.from_pydata(v, [], fa); me.update(); me.materials.append(m); o = bpy.data.objects.new("p", me); S.collection.objects.link(o); o.parent = r
            k = o.modifiers.new("b", "BEVEL"); k.width = bev; k.segments = 1; k.limit_method = "NONE"
    shoot("st_mail", 24, 48, lambda u: setattr(r, "rotation_euler", (0, 0, u * math.pi)))
want = sys.argv[1:] or ["st_crate", "st_crate_open", "st_box", "st_box_open", "st_lid", "st_side", "st_lid_b", "st_side_b", "st_mail"]
if "st_crate" in want: crate("st_crate", 0)
if "st_crate_open" in want: crate("st_crate_open", 1)
if "st_box" in want: crate("st_box", 0, False)
if "st_box_open" in want: crate("st_box_open", 1, False)
if "st_lid" in want: scrap("st_lid", True, 56)
if "st_side" in want: scrap("st_side", False, 48)
if "st_lid_b" in want: scrap("st_lid_b", True, 56, False)
if "st_side_b" in want: scrap("st_side_b", False, 48, False)
if "st_mail" in want: mail()
