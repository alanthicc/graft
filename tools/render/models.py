"""GRAFT's models: bio-machinery built from signed distance fields.

Run `python3 tools/render/models.py [name ...]` to render sprites into art/sprites/ and update
art/sprites/manifest.json. Each entry records the sprite's size in game units so the game draws it at the
right scale. The enemy look: dark alien bronze and glossy chitin plating bolted over living pink flesh, with
copper fittings, black cables and glowing organs. The player's ship is clean blue-grey alloy with one grafted
organ. Rotating parts are rendered with no camera tilt so they can spin in the game.
"""
import json, os, sys, time
import numpy as np
from sdf import *

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = os.path.join(ROOT, 'art', 'sprites')

PAL = {
    METAL:  dict(albedo=(0.22, 0.16, 0.11), metal=0.75, shine=60, ks=0.55, spec=(1, 0.85, 0.7), var=0.25, bump=0.04, bf=2.2, rim=0.5),
    CHITIN: dict(albedo=(0.07, 0.05, 0.07), metal=0.25, shine=90, ks=0.8, spec=(1, 0.9, 1), var=0.2, bump=0.05, bf=1.6, rim=0.9),
    BONE:   dict(albedo=(0.72, 0.66, 0.55), shine=14, ks=0.18, var=0.25, bump=0.12, bf=1.8, rim=0.4),
    FLESH:  dict(albedo=(0.62, 0.14, 0.24), wrap=0.5, sss=(0.5, 0.05, 0.14), shine=70, ks=0.7, var=0.2, bump=0.22, bf=0.8, rim=0.7),
    COPPER: dict(albedo=(0.86, 0.5, 0.3), metal=0.9, shine=70, ks=0.6, spec=(1, 0.75, 0.5), var=0.2, bump=0.02, rim=0.4),
    RUBBER: dict(albedo=(0.05, 0.05, 0.06), shine=24, ks=0.3, var=0.15, rim=0.3),
    GLOW:   dict(albedo=(1.0, 0.22, 0.55), emit=1.5, var=0.1),
    GLOW2:  dict(albedo=(1.0, 0.12, 0.1), emit=1.6, var=0.1, core=(1, 0.8, 0.6)),
    GLASS:  dict(albedo=(0.05, 0.1, 0.14), metal=0.4, shine=120, ks=1.0, var=0.05, rim=1.0),
}
def pal(**over):
    P = {k: dict(v) for k, v in PAL.items()}
    for k, v in over.items():
        P[{'metal': METAL, 'chitin': CHITIN, 'bone': BONE, 'flesh': FLESH, 'copper': COPPER, 'rubber': RUBBER, 'glow': GLOW, 'glow2': GLOW2, 'glass': GLASS}[k]].update(v)
    return P

def shell_bands(p, c, r, ys, width=0.55, grow=0.35):
    """raised bands that wrap a shell ellipsoid at the given y positions"""
    outer = ellipsoid(p, c, np.asarray(r) + grow)
    d = np.full(len(p), 1e9)
    for y in ys:
        d = np.minimum(d, np.maximum(outer, np.abs(p[:, 1] - y) - width))
    return d

def ribbed(d, p, freq=1.6, amp=0.3, axis=1):
    """peristaltic ridges on a fleshy organ"""
    return d - amp * np.sin(p[:, axis] * freq)

# ------------------------------------------------------------------ drone: an armoured seed pod with one eye
def drone(p):
    S = Scene(p)
    S.add(ribbed(ellipsoid(p, V(0, 2.5, 0), V(5.2, 7.6, 4.8)), p, 1.9, 0.28), FLESH)
    c, r = V(0, 0, 0.4), V(10.5, 14, 7)
    shell = np.maximum(ellipsoid(p, c, r), -ellipsoid(p, c, r - 1.3))
    slit = rbox(p, V(0, 4, 0), (3.2, 12, 10))
    shell = smax(shell, -slit, 0.9)
    shell = np.maximum(shell, -(p[:, 2] + 3))
    S.add(shell, CHITIN)
    bands = smax(shell_bands(p, c, r, (-9, -4.5, 0, 4.5, 9)), -slit, 0.6)
    bands = np.maximum(bands, -(p[:, 2] + 3))
    S.add(bands, METAL)
    q = mirx(p)
    S.add(cone_capsule(q, V(6.5, 9, 0.5), V(9.5, 16, -0.5), 1.7, 0.35), METAL, 0.4)
    S.add(cone_capsule(q, V(9.5, -3, 0), V(14, 3.5, -1.5), 1.3, 0.45), CHITIN, 0.5)
    S.add(capsule(p, V(0, -12.5, 0.6), V(0, -16, 0.6), 2.9), METAL, 0.6)
    S.add(cyl_z(rotx(p, np.pi / 2, (0, -16.3, 0.6)), V(0, -16.3, 0.6), 1.9, 0.5), GLOW)
    S.add(torus(rotx(p, -0.35, (0, 8.6, 2.6)), V(0, 8.6, 2.6), 1.9, 0.55), COPPER, 0.2)
    S.add(sphere(p, V(0, 8.6, 2.6), 1.5), GLOW)
    for sx in (-1, 1):
        S.add(capsule(p, V(sx * 2.2, -5.5, 3.2), V(sx * 6.5, -9.5, 4.2), 0.7), RUBBER, 0.3)
    return S.d, S.m

# ------------------------------------------------------------------ sower: a bell-shaped bio-reactor that seeds the sky
def sower(p):
    S = Scene(p)
    c, r = V(0, -2, 0), V(17, 13, 8.5)
    dome = np.maximum(ellipsoid(p, c, r), -(p[:, 2] + 1.0))
    S.add(dome, CHITIN)
    q = polar(p - c, 10)
    ribs = np.maximum(np.maximum(ellipsoid(p, c, r + 0.5), np.abs(q[:, 0]) - 0.75), -(p[:, 2] + 0.6))
    S.add(ribs, METAL, 0.2)
    win = ellipsoid(p, V(0, -3, 7.5), V(7.5, 6, 4.5))
    S.cut(win, 0.7)
    S.add(ribbed(ellipsoid(p, V(0, -3, 4.2), V(6.6, 5.2, 4.2)), p, 2.2, 0.25, 0), FLESH)
    S.add(torus(p * V(1, 1.27, 1), V(0, -3.8, 5.9), 7.2, 0.75), COPPER, 0.3)
    for i in range(5):
        a = i * 2 * np.pi / 5
        S.add(sphere(p, V(np.cos(a) * 3, -3 + np.sin(a) * 2.3, 7.4), 1.15), GLOW)
    # rim of copper seeding nozzles, glowing at the tips
    qn = polar(p - c, 12)
    S.add(capsule(qn, V(0, 14.5, -0.2), V(0, 17.5, -0.6), 1.2), COPPER, 0.4)
    S.add(sphere(qn, V(0, 17.8, -0.6), 0.75), GLOW)
    # armoured front lip that faces the player
    S.add(np.maximum(rbox(p, V(0, 9.5, 1.2), (9, 2.2, 1.6), 1.0), ellipsoid(p, c, r + 1.2)), METAL, 0.5)
    return S.d, S.m

# ------------------------------------------------------------------ needler: a wasp gunship, stinger forward
def needler(p):
    S = Scene(p)
    q = mirx(p)
    S.add(ellipsoid(p, V(0, -10, 1.2), V(3.6, 3.4, 3)), CHITIN)
    S.add(sphere(q, V(1.7, -11.4, 2.9), 0.95), GLOW2)
    S.add(cone_capsule(q, V(1.2, -12.5, 0.6), V(2.8, -15.5, 0.2), 0.8, 0.2), METAL, 0.3)
    S.add(ellipsoid(p, V(0, -4.2, 1.4), V(4.6, 4.4, 3.4)), METAL, 0.6)
    S.add(torus(rotx(p, np.pi / 2, (0, -7.4, 1.4)), V(0, -7.4, 1.4), 2.6, 0.6), COPPER, 0.2)
    S.add(capsule(q, V(3.5, -5.5, 2.6), V(5.5, -6.5, 3.2), 1.0), COPPER, 0.4)
    S.add(ellipsoid(p, V(0, 5.5, 0.6), V(3.1, 8.2, 2.2)), FLESH)
    for i in range(5):
        y = 0.5 + i * 2.6
        S.add(ellipsoid(p, V(0, y, 1.3 - i * 0.1), V(4.1 - i * 0.5, 1.5, 2.8 - i * 0.3)), CHITIN, 0.25)
    S.add(cone_capsule(p, V(0, 12.8, 0.6), V(0, 20, 0.0), 1.5, 0.08), METAL, 0.5)
    for y0, y1 in ((-5, -1), (-3, 3), (-1.5, 6.5)):
        S.add(cone_capsule(q, V(3.5, y0, 0.3), V(7.5, y1, -1.0), 0.55, 0.3), RUBBER, 0.3)
    return S.d, S.m

# ------------------------------------------------------------------ bloom: a five-bladed spinning mine
def bloom(p):
    S = Scene(p)
    q = polar(p, 5)
    blade = ellipsoid(rotz(q, 0.25), V(0, 7.5, 0.2), V(3.6, 7, 1.8))
    S.add(blade, METAL)
    groove = ellipsoid(rotz(q, 0.25), V(0, 7.2, 1.7), V(1.7, 5.2, 1.4))
    S.cut(groove, 0.3)
    S.add(ribbed(ellipsoid(rotz(q, 0.25), V(0, 7.0, 0.5), V(1.6, 5.0, 1.1)), q, 2.4, 0.15), FLESH)
    S.add(cyl_z(p, V(0, 0, 0.6), 3.9, 1.5, 0.7), COPPER, 0.5)
    S.add(sphere(p, V(0, 0, 1.9), 2.0), GLOW)
    S.add(sphere(polar(p, 5, np.pi / 5), V(0, 3.2, 1.8), 0.55), METAL)
    return S.d, S.m

# ------------------------------------------------------------------ husk: an armoured turret with a living eye socket
def husk(p):
    S = Scene(p)
    q8 = polar(p, 8, np.pi / 8)
    base = np.maximum(q8[:, 1] - 16, np.abs(p[:, 2]) - 2.6)
    S.add(base - 0.5, RUBBER)
    S.add(np.maximum(base - 0.3, np.abs(q8[:, 1] - 15.6) - 0.5), METAL, 0.2)
    upper = np.maximum(q8[:, 1] - 11.8, np.abs(p[:, 2] - 1.6) - 2.6)
    S.add(upper - 0.5, CHITIN, 0.3)
    seams = polar(p, 8)
    S.cut(np.maximum(np.abs(seams[:, 0]) - 0.32, 3.4 - p[:, 2]), 0.15)
    S.add(sphere(polar(p, 8), V(0, 14.2, 2.7), 0.8), COPPER)
    S.add(sphere(polar(p, 8, np.pi / 8), V(0, 10.2, 4.2), 0.65), COPPER)
    S.cut(cyl_z(p, V(0, 0, 4), 7.0, 3.6), 0.5)
    S.add(cyl_z(p, V(0, 0, 0.6), 7.2, 0.8), RUBBER)
    S.add(torus(p, V(0, 0, 3.9), 7.4, 0.9), COPPER, 0.3)
    # glowing cracks in the plating
    cracks = [((-10, -4, 4.1), (-6.5, 0.5, 4.1)), ((-6.5, 0.5, 4.1), (-9, 5, 4.1)), ((6, -10, 4.0), (9.5, -6, 4.0)), ((3, 9, 4.0), (8, 8.5, 4.0))]
    for a, b in cracks:
        S.cut(capsule(p, V(*a), V(*b), 0.5), 0.1)
    for a, b in cracks:
        S.add(capsule(p, V(*a) - V(0, 0, 0.5), V(*b) - V(0, 0, 0.5), 0.32), GLOW)
    return S.d, S.m

# ------------------------------------------------------------------ boss 1: the Pollen Gate (shutter blades, flesh petals, core)
def gate_blade(p):
    S = Scene(p)
    w = p.copy()
    w[:, 0] -= 3.2 * np.sin((p[:, 1] + 20) * 0.075)
    S.add(ellipsoid(w, V(0, 0, 0), V(6.5, 20.5, 1.8)), METAL)
    S.add(capsule(w, V(-4.6, -15, 1.0), V(-4.0, 16, 1.0), 0.7), COPPER, 0.3)
    S.cut(capsule(w, V(1.5, -12, 1.9), V(1.2, 12, 1.9), 0.8), 0.3)
    S.add(capsule(w, V(1.5, -12, 1.0), V(1.2, 12, 1.0), 0.55), GLOW)
    for y in (-14, -4, 6, 15):
        S.add(sphere(w, V(-1.8, y, 1.5), 0.55), COPPER)
    return S.d, S.m

def gate_petal(p):
    S = Scene(p)
    S.add(ribbed(ellipsoid(p, V(0, 0, 0), V(5.4, 12, 2.2)), p, 1.4, 0.18), FLESH)
    S.add(ellipsoid(p, V(0, 8.5, 0.7), V(4.2, 4.5, 1.9)), CHITIN, 0.5)
    S.add(capsule(p, V(0, -9, 1.6), V(0, 6, 1.9), 0.35), GLOW)
    return S.d, S.m

def gate_core(p):
    S = Scene(p)
    S.add(ribbed(sphere(p, V(0, 0, 0), 12.5), p, 1.2, 0.3, 0), FLESH)
    S.add(torus(p, V(0, 0, 2.0), 13.2, 2.1), METAL, 0.6)
    S.add(sphere(polar(p, 8), V(0, 13.2, 3.6), 0.9), COPPER)
    S.add(sphere(polar(p, 6), V(0, 6.5, 9.2), 1.9), GLOW, 0.3)
    S.add(sphere(p, V(0, 0, 11.4), 2.6), GLOW)
    return S.d, S.m

# ------------------------------------------------------------------ boss 2: the Lattice Warden's heart, and the joints of its frame
def warden_heart(p):
    S = Scene(p)
    heart = smin(ellipsoid(p, V(-4, -2, 0), V(9, 10, 7.5)), ellipsoid(p, V(4.5, -1, 0), V(9, 10.5, 7.5)), 3)
    heart = smin(heart, ellipsoid(p, V(0, 6, 0), V(7, 7, 6)), 3)
    S.add(ribbed(heart, p, 1.1, 0.35, 0), FLESH)
    # machine clamps and feed lines
    q = mirx(p)
    S.add(rbox(q, V(13.5, 0, 0.5), (3.2, 7.5, 3.2), 1.2), METAL, 0.8)
    S.add(cyl_z(rotx(q, 0, (0, 0, 0)), V(13.5, 0, 3.6), 1.6, 0.6), GLOW)
    for y in (-5, 5):
        S.add(capsule(q, V(9, y, 4.5), V(19, y * 1.6, 1.0), 1.1), RUBBER, 0.6)
        S.add(torus(roty(q, np.pi / 2, (12.5, y * 1.2, 3.6)), V(12.5, y * 1.2, 3.6), 1.3, 0.45), COPPER)
    S.add(capsule(p, V(-3, -10, 4), V(-6, -19, 1), 1.6), FLESH, 1.0)
    S.add(capsule(p, V(3, -10, 4), V(5, -19, 1), 1.3), RUBBER, 0.8)
    S.add(torus(rotx(p, np.pi / 2, (-4.5, -14.5, 2.5)), V(-4.5, -14.5, 2.5), 1.9, 0.5), COPPER)
    S.add(capsule(p, V(0, 11, 2), V(0, 19, 0), 1.4), METAL, 0.8)
    return S.d, S.m

def warden_knot(p):
    S = Scene(p)
    S.add(sphere(p, V(0, 0, 0), 4.2), METAL)
    S.add(torus(p, V(0, 0, 0.5), 4.4, 1.0), COPPER, 0.5)
    q = polar(p, 4)
    S.add(cone_capsule(q, V(0, 3.5, 0.5), V(0, 8.5, 0.0), 1.4, 0.1), CHITIN, 0.5)
    S.add(sphere(p, V(0, 0, 3.6), 1.4), GLOW)
    return S.d, S.m

# ------------------------------------------------------------------ warden nodes: crystals in copper cages
def node(p):
    S = Scene(p)
    q = np.abs(p)
    S.add((q[:, 0] / 5 + q[:, 1] / 9 + q[:, 2] / 4 - 1) * 2.4, GLOW)
    S.add(torus(p, V(0, 0, 0), 4.6, 0.6), COPPER)
    S.add(np.maximum(torus(rotx(p, np.pi / 2), V(0, 0, 0), 6.5, 0.45), -1), COPPER)
    S.add(torus(rotx(roty(p, np.pi / 2), np.pi / 2), V(0, 0, 0), 5.2, 0.45), COPPER)
    return S.d, S.m

# ------------------------------------------------------------------ the player's ship: sleek alloy fighter with a grafted organ
def ship(p):
    S = Scene(p)
    q = mirx(p)
    body = smin(ellipsoid(p, V(0, -2, 1.4), V(5.2, 15.5, 3.4)), cone_capsule(p, V(0, -12, 1.4), V(0, -22, 0.9), 3.0, 0.35), 2.0)
    S.add(body, METAL)
    # swept wings from three half-planes, thin and bevelled
    lead = ((q[:, 0] - 4.2) * 8.5 - (q[:, 1] + 2) * 12.8) / np.hypot(8.5, 12.8)
    trail = q[:, 1] - 8.5 - (q[:, 0] - 6) * 0.147
    wing = np.maximum(np.maximum(lead, trail), np.maximum(q[:, 0] - 17, np.abs(p[:, 2] - 0.7) - 0.55))
    S.add(wing - 0.25, METAL, 1.2)
    can = ((q[:, 0] - 2.8) * 3.5 - (q[:, 1] + 10) * 4.2) / np.hypot(3.5, 4.2)
    ctr = q[:, 1] + 6.5 - (7 - q[:, 0]) * 0.28
    canard = np.maximum(np.maximum(can, ctr), np.maximum(q[:, 0] - 7.2, np.abs(p[:, 2] - 1.4) - 0.4))
    S.add(canard - 0.2, METAL, 0.8)
    S.add(capsule(q, V(4.3, 4, 1.4), V(4.3, 13, 1.3), 2.3), METAL, 0.8)
    S.add(cyl_z(rotx(q, np.pi / 2, (4.3, 13.6, 1.3)), V(4.3, 13.6, 1.3), 1.7, 0.5), GLOW)
    S.add(ellipsoid(p, V(0, -11.5, 3.6), V(2.1, 4.6, 1.9)), GLASS)
    S.add(capsule(q, V(15.6, 6.4, 1.2), V(16.2, 8.6, 1.0), 0.5), GLOW2)
    # torn plating and the grafted organ, with a tendril gripping the left wing root
    S.cut(ellipsoid(p, V(0, 1.6, 4.6), V(5.8, 6.4, 3.4)), 0.4)
    S.add(ribbed(smin(ellipsoid(p, V(-1.6, 0.5, 2.8), V(3.4, 4.2, 2.6)), ellipsoid(p, V(1.8, 1.0, 2.8), V(3.2, 4.6, 2.6)), 1.2), p, 1.8, 0.18), FLESH, 0.3)
    S.add(cone_capsule(p, V(-3, 3, 2.6), V(-8.5, 6.5, 1.4), 1.0, 0.35), FLESH, 0.5)
    S.add(cone_capsule(p, V(3, 4.5, 2.4), V(7, 9, 1.4), 0.8, 0.3), FLESH, 0.5)
    S.add(cone_capsule(p, V(6, 7, 1.5), V(14.2, 7.6, 1.3), 0.5, 0.3), FLESH, 0.4)
    S.add(sphere(p, V(9.6, 4.6, 1.6), 0.95), FLESH, 0.3)
    S.add(sphere(p, V(12, 6.2, 1.5), 0.85), FLESH, 0.3)
    S.add(sphere(p, V(14.2, 7.6, 1.4), 0.75), FLESH, 0.3)
    return S.d, S.m

SHIP_PAL = pal(metal=dict(albedo=(0.34, 0.38, 0.44), metal=0.85, shine=80, ks=0.6, spec=(0.9, 0.95, 1), var=0.12, bump=0.015),
               glass=dict(albedo=(0.04, 0.16, 0.24), metal=0.4, shine=120, ks=1.0, spec=(0.8, 0.95, 1), var=0.05, rim=1.0),
               glow=dict(albedo=(0.35, 0.75, 1.0), emit=1.6, core=(0.85, 0.95, 1)),
               glow2=dict(albedo=(0.3, 1.0, 1.0), emit=1.4, core=(0.9, 1, 1)),
               flesh=dict(albedo=(0.75, 0.25, 0.38), sss=(0.6, 0.12, 0.25)))
HOT_PAL = pal(flesh=dict(albedo=(0.9, 0.38, 0.22), sss=(0.9, 0.35, 0.1), emit=0), glow=dict(albedo=(1, 0.55, 0.25)))
CALC_PAL = pal(flesh=dict(albedo=(0.7, 0.78, 0.8), sss=None, wrap=0, bump=0.2, shine=20, ks=0.25), glow=dict(albedo=(0.6, 0.85, 1.0), emit=0.9))
AMBER_PAL = pal(glow=dict(albedo=(1.0, 0.62, 0.22), var=0.4, emit=1.1, core=(1, 0.95, 0.8)))
CYAN_PAL = pal(glow=dict(albedo=(0.3, 0.85, 1.0), var=0.4, emit=1.1, core=(0.85, 1, 1)))

MODELS = {
    'drone': dict(fn=drone, w=32, h=40),
    'sower': dict(fn=sower, w=42, h=40),
    'needler': dict(fn=needler, w=22, h=44),
    'bloom': dict(fn=bloom, w=30, h=30, tilt=0),
    'husk': dict(fn=husk, w=40, h=40, tilt=0.18),
    'gate_blade': dict(fn=gate_blade, w=20, h=44, tilt=0),
    'gate_petal': dict(fn=gate_petal, w=14, h=28, tilt=0),
    'gate_core': dict(fn=gate_core, w=36, h=36, tilt=0),
    'warden_heart': dict(fn=warden_heart, w=48, h=44),
    'warden_hot': dict(fn=warden_heart, w=48, h=44, pal=HOT_PAL),
    'warden_calc': dict(fn=warden_heart, w=48, h=44, pal=CALC_PAL),
    'warden_knot': dict(fn=warden_knot, w=20, h=20, tilt=0),
    'node_amber': dict(fn=node, w=16, h=24, tilt=0, pal=AMBER_PAL),
    'node_cyan': dict(fn=node, w=16, h=24, tilt=0, pal=CYAN_PAL),
    'ship': dict(fn=ship, w=40, h=48, pal=SHIP_PAL, ppu=5),
}

def main(names):
    os.makedirs(OUT, exist_ok=True)
    mpath = os.path.join(OUT, 'manifest.json')
    man = json.load(open(mpath)) if os.path.exists(mpath) else {}
    for name in names or MODELS:
        M = MODELS[name]
        t0 = time.time()
        render(M['fn'], M['w'], M['h'], M.get('pal', PAL), ppu=M.get('ppu', 4), out=os.path.join(OUT, name + '.png'), tilt=M.get('tilt', 0.28))
        man[name] = dict(w=M['w'], h=M['h'])
        print(f'{name}: {time.time() - t0:.1f}s', flush=True)
    json.dump(man, open(mpath, 'w'), indent=1, sort_keys=True)

if __name__ == '__main__':
    main(sys.argv[1:])
