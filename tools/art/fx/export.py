# GRAFT v35: writes the layered sprites into art/pixel and the manifest, with a glow layer for each.
# One texel = 2 screen pixels in the game. Enemies are drawn at ENEMY_S (1.3) and bosses at ENEMY_S * BOSS_S
# (2.21), with PXS = 2, so a PNG saved at 2x texels is png_px / 2.6 game units wide for an enemy and
# png_px / 4.42 for a boss part. The glow keeps only the lit pixels (cores, bright flesh, amber, cyan, flame)
# with a soft one-texel halo, drawn additively over the sprite by sprGlow().
#   python3 tools/art/fx/export.py [only-prefix ...]
import json, math, os, sys
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(__file__))
import possessed as PZ
import layered as LY
import regulars as RG
import sentry_ideas as SI
import stage2_ideas as S2
import import_gen as IG
import gemini_bloom2 as GB2
import gemini_drone2 as GD2
import gemini_needler3 as GN3
import gemini_hatch as GH
import gemini_brood as GB
import gemini_moth as GMO
import gemini_sower as GSO
import gemini_sower3 as GS3
import gemini_sower4 as GS4
import gemini_bloom3 as GB3
import gemini_weaver as GWV
import gemini_heliostat as GHS
from fleet import GEM as _GEM, PLUME as _PLUME

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
OUT = os.path.join(ROOT, 'art', 'pixel')
ENEMY, BOSS = 2.6, 4.42

GLOW = [PZ.CORE[2], PZ.CORE[3], PZ.CORE[4], PZ.CORE[5], PZ.FLESH[4], PZ.FLESH[5], PZ.AMBER, LY.CYAN, PZ.TRIM[2]] + list(PZ.FLAME) + [_GEM[2], _GEM[3], _GEM[4], _PLUME[2], _PLUME[3], _PLUME[4]]
GLOW = np.array([g[:3] for g in GLOW], np.int16)

def glow_of(px):
    rgb = px[..., :3].astype(np.int16)
    hit = np.zeros(px.shape[:2], bool)
    for g in GLOW: hit |= np.all(rgb == g, axis=-1)
    hit &= px[..., 3] > 0
    g = np.zeros_like(px); g[hit] = px[hit]
    im = Image.fromarray(g, 'RGBA')
    halo = im.filter(ImageFilter.GaussianBlur(0.9))
    h = np.array(halo); h[..., 3] = (h[..., 3] * 0.7).astype(np.uint8)
    out = Image.fromarray(h, 'RGBA'); out.alpha_composite(im)
    return out, hit.any()

def write(key, cv, scale, px=0.0, py=0.0, glow=True, man=None, glowfn=None):
    if isinstance(cv, np.ndarray): cv = type('Cv', (), {'px': cv, 'w': cv.shape[1], 'h': cv.shape[0]})()
    im = Image.fromarray(cv.px, 'RGBA').resize((cv.w * 2, cv.h * 2), Image.NEAREST)
    im.save(os.path.join(OUT, key + '.png'))
    d = {'w': im.width / scale, 'h': im.height / scale, 'px': px, 'py': py}
    man[key] = d
    if glow:
        g, any_ = glow_of(cv.px) if glowfn is None else glowfn(cv.px)
        if glowfn is not None: g = Image.fromarray(g, 'RGBA')
        if any_:
            g.resize((cv.w * 2, cv.h * 2), Image.NEAREST).save(os.path.join(OUT, key + '_glow.png'))
            man[key + '_glow'] = dict(d)
        else: man.pop(key + '_glow', None)

INK = np.array([12, 14, 18, 255], np.uint8)

def on_grid(px, was, now, hot):
    """art made for scale `was` brought to its on-screen texel size at scale `now` (art rule 1), then given one
    clean ink outline (rule 3). Each new texel is covered by a small block of old texels: it is opaque when at least
    half the block is, lit when at least half is lit (so lights keep their size), and otherwise takes the block's
    commonest colour leaving out ink, since a shrunken ink line breaks up; the ink comes back as an outline
    around the shape. `hot` marks the lit texels."""
    h, w = px.shape[:2]; ow, oh = max(1, round(w * now / was)), max(1, round(h * now / was))
    lum = lambda c: 0.3 * c[:, 0] + 0.59 * c[:, 1] + 0.11 * c[:, 2]
    out = np.zeros((oh, ow, 4), np.uint8)
    for y in range(oh):
        y0 = int(y * h / oh); y1 = max(y0 + 1, int((y + 1) * h / oh))
        for x in range(ow):
            x0 = int(x * w / ow); x1 = max(x0 + 1, int((x + 1) * w / ow))
            b = px[y0:y1, x0:x1].reshape(-1, 4); hb = hot[y0:y1, x0:x1].reshape(-1); op = b[:, 3] > 0
            if op.mean() < 0.5: continue
            b, hb = b[op], hb[op]
            if hb.mean() >= 0.5: c = b[hb]; out[y, x] = c[np.argmax(lum(c.astype(float)))]; continue
            lit = lum(b.astype(float)) >= 34
            if lit.any(): b = b[lit]
            cols, cnt = np.unique(b, axis=0, return_counts=True); out[y, x] = cols[np.argmax(cnt)]
    a = np.pad(out[..., 3] > 0, 1)
    ring = ~a[1:-1, 1:-1] & (a[:-2, 1:-1] | a[2:, 1:-1] | a[1:-1, :-2] | a[1:-1, 2:])
    big = np.zeros((oh + 2, ow + 2, 4), np.uint8); big[1:-1, 1:-1] = out; big[np.pad(ring, 1)] = INK
    return big

def jobs():
    E, B = ENEMY, BOSS
    # ---- Stage 1 regulars ----
    # Dec 1 (Pat): the drone redrawn in Gemini from Pat's brief, brought onto the texel grid; drawn smaller so it
    # keeps the old drone's size on screen (its canvas is 78 texels tall against the old 66)
    # Dec 7 9:01 PM (Stage 1 regulars ~1.25x): Pat's redesigned Gemini drone, an illustration sampled on the grid at
    # 1.25x the old on-screen size (tools/art/fx/gemini_drone2.py; drone_scene.py rewrites just this)
    yield 'st_drone', lambda: GD2.cut(), E, {'glowfn': GD2.glow}
    for f in (0, 1): yield f'st_drone_fl{f}', (lambda f=f: GD2.flames(f)), E, {'glow': False}
    # Dec 7 (one enemy look per stage): in Stage 2, the Matriarch's nest, the drone comes in as her hatchling (Pat's
    # Gemini picture, tools/art/fx/gemini_hatch.py); same art pixel size as st_drone
    yield 'st_drone_s2', lambda: GH.cut('drone'), E * 78 / 66, {'glowfn': GH.glow}
    # Dec 2 (Pat): the moth from Pat's simpler Gemini image ("fine for now"); the Cinder Moth (GMO.moth) stays in
    # gemini_moth.py if he wants it back
    # Dec 6 (art step 4): st_moth, its wing frames st_moth_f0-2 and its glow now come from tools/art/fx/gemini_moth3.py
    # (Pat's second Gemini Moth on the art rules); not written here, so a full export can't put the old one back
    # Dec 7 (Pat, 9:30 PM): the needler redrawn from Pat's bolder Gemini picture at 1.25x on the grid
    # (tools/art/fx/gemini_needler3.py): the body, and each wing as fold frames turned about its hinge at art size
    # (st_needler_wL_f0..7; px/py puts each frame's centre on its hinge); st_needler_wL/wR are the unfolded frames.
    # The Dec 1 Gemini needler (needler_gemini_v1.png, IG.needler_parts) stays in the repo.
    yield 'st_needler', lambda: GN3.parts()[0], E, {'glowfn': GN3.glow}
    for _w in ('wL', 'wR'):
        _h = GN3.parts()[2][_w]; _o = {'glowfn': GN3.glow, 'px': -_h[0] * 2 / E, 'py': -_h[1] * 2 / E}
        yield f'st_needler_{_w}', (lambda w=_w: GN3.parts()[1][w][GN3.FOLD.index(0.0)]), E, _o
        for _f in range(len(GN3.FOLD)):
            yield f'st_needler_{_w}_f{_f}', (lambda w=_w, f=_f: GN3.parts()[1][w][f]), E, _o
    for f in (0, 1): yield f'st_needler_fl{f}', (lambda f=f: GN3.flames(f)), E, {'glow': False, 'py': GN3.FL_TOP / 2 * 2 / E}
    # Dec 7 (Pat, one enemy look per stage): the bloom redrawn in Gemini as a hive bloom bursting out of a jet engine
    # ring, cut on the art rules by gemini_bloom2.py (shared families, ink outline, 32 colours). It isn't five-way
    # symmetric, so its spin frames cover the whole turn. The first Gemini bloom (bloom_gemini_v1.png, IG.bloom_frame)
    # stays in the repo.
    # Dec 8 (Pat's Gemini rotor mine, gemini_bloom3.py, 1.25x on the grid): 75 spin frames turned at art size, then outlined
    yield 'st_bloom', lambda: GB3.frame(0), E, {'glowfn': GB3.glow}
    for i in range(75): yield f'st_bloom_r{i}', (lambda i=i: GB3.frame(i * 360 / 75)), E, {'glow': False}
    # v43 (Pat): ground enemies sit below you like the tanks: dimmed here, drawn at GROUND_K in the game
    yield 'st_husk', lambda: TK.dim(LY.husk()), E, {}
    for i in range(8): yield f'st_husk_f{i}', (lambda i=i: TK.dim(LY.husk(ring=i * math.pi / 3 / 8))), E, {'glow': False}
    yield 'st_husk_gun', lambda: TK.dim(LY.husk_gun()), E, {}
    # Dec 3 (Pat): the third sower, Gemini's seed drill from a guided prompt (Dec 2's arc-shield sower, GSO.boxed,
    # looked too like the Halo and is retired). Its blades are turned at Gemini's size into frames, shut (0) to
    # open (6); each frame's px/py puts the eye on the enemy's position
    # Dec 7 (Pat's Gemini seed-layer, gemini_sower4.py): replaces the seed drill. Seven drawn petal frames, shut (0,
    # petals lifted) to open (6); py puts the amber core on the enemy's position. Two flicker frames of engine flames.
    _sc = lambda: GS4.frames()[1]
    for _i in range(GS4.FRAMES):
        yield f'st_sower4_f{_i}', (lambda i=_i: GS4.frames()[0][i]), E, {'glowfn': GS4.glow, 'px': _sc()[0] * 2 / E, 'py': _sc()[1] * 2 / E}
    for f in (0, 1):
        yield f'st_sower4_fl{f}', (lambda f=f: GS4.flames(f)), E, {'glow': False, 'px': _sc()[0] * 2 / E, 'py': (_sc()[1] + GS4.FL_TOP / 2) * 2 / E}
    # ---- Stage 2 regulars ----
    # v48 (Pat's picks): the Maw leech and the Serpent lamprey; the mite stays as it was
    # Dec 7 (Pat's Gemini leech, the brood look, cut as he sent it: "use the leech as is")
    yield 'st_leech', lambda: GB.piece('leech'), E, {'glowfn': GH.glow}
    # Dec 7 (Pat's Gemini lamprey, the brood look; the head's wings trimmed off at his ask): fx/gemini_brood.py
    yield 'st_lam_head', lambda: GB.piece('lam_head'), E, {'glowfn': GH.glow}
    for k in ('tur_base', 'tur_gun', 'mite', 'sp_core', 'sp_arm'):
        yield 'st_' + k, ((lambda k=k: TK.dim(getattr(LY, k)())) if k in ('tur_base', 'tur_gun') else getattr(LY, k)), E, {}
    yield 'st_lam_seg', lambda: GB.piece('lam_seg'), E, {'glowfn': GH.glow}
    # v45 (Pat's pick): the Nautilus; its shell spins for the ring, the flesh and eye sit in its mouth, the tentacles are drawn live
    yield 'st_naut_shell', lambda: SI.nautilus(part='shell'), E, {}
    yield 'st_naut_body', lambda: SI.nautilus(part='body'), E, {}
    yield 'st_lam_seg2', lambda: GB.piece('lam_seg'), E, {'glowfn': GH.glow}
    # ---- the Lattice Warden as the possessed warship ----
    Z = 0.78
    yield 'st_ws_hull', lambda: PZ.warship(z=Z, parts=True), B, {}
    yield 'st_ws_hull2', lambda: PZ.warship(z=Z, parts=True, scar=True, heavy=True), B, {}
    yield 'st_ws_tur', lambda: PZ.ws_turret(Z), B, {}
    yield 'st_ws_tumor', lambda: PZ.ws_tumor(Z), B, {}
    yield 'st_ws_shut', lambda: PZ.ws_shutter(Z), B, {}
    # ---- Stage 3 ----
    # Dec 2 (Pat): the weaver redrawn by Gemini with no reference, bulked up (thicker legs, wider body) at Pat's ask;
    # drawn at about the old weaver's height on screen
    # Dec 6 (art rule 1, one pixel size): the weaver was drawn at about half its texel size (5.0 at ENEMY_S), so its
    # pixels showed half size. It is now brought down to its on-screen size here (45 x 58 texels with its new ink
    # outline, see on_grid) and drawn at ENEMY scale, one texel to 2 screen pixels.
    yield 'st_weaver', lambda: on_grid(GWV.weaver(104), 5.0, E, GHS.hot(GWV.weaver(104))), E, {'glowfn': GWV.glow}
    # Dec 2 (Pat): the Heliostat redrawn by Gemini with no reference (ship, bare reactor, mirror satellite);
    # heliostat.py's own drawing stays for reference. One texel = one game unit at BOSS scale.
    # shut, it's drawn whole (Pat: no seam); the halves take over once they part
    yield 'st_hs_hull', lambda: GHS.ship()['hull'], B, {'glowfn': GHS.glow_ship}
    yield 'st_hs_hullL', lambda: GHS.ship()['hullL'], B, {'glowfn': GHS.glow_ship}
    yield 'st_hs_hullR', lambda: GHS.ship()['hullR'], B, {'glowfn': GHS.glow_ship}
    yield 'st_hs_core', GHS.core, B, {'glowfn': GHS.glow_core}
    yield 'st_hs_sat', GHS.sat, B, {'glowfn': GHS.glow_sat}
    # Dec 7 (Pat's own no-reference Gemini Broodline, redrawn by Gemini with the drone's grafted bubble flesh, in the
    # brood's colours): fx/gemini_brood.py bl3_*. Only the eyes and the opened carriage's core glow. The tail turns
    # about its neck and the leg about its hip ball (11b2-broodline.js places those joints).
    yield 'st_bl_head', lambda: GB.piece('bl3_head'), B, {'glowfn': GH.glow}
    yield 'st_bl_open', lambda: GB.piece('bl3_open'), B, {'glowfn': GB.glow_v2}
    for _k in ('seg', 'wreck'):
        yield f'st_bl_{_k}', (lambda k=_k: GB.piece('bl3_' + k)), B, {'glow': False}
    for _k, _end in (('tail', 'bottom'), ('leg', 'left')):
        _p = GB.piece('bl3_' + _k); _h, _w = _p.shape[:2]; _x, _y = GB.pivot('bl3_' + _k, _end)
        yield f'st_bl_{_k}', (lambda k=_k: GB.piece('bl3_' + k)), B, {'glow': False, 'px': (_x - _w / 2) * 2 / B, 'py': (_y - _h / 2) * 2 / B}
    # more stages are added to EXTRA by the modules that draw them (a key drawn above, like the Gemini moth, wins)
    for j in EXTRA:
        if j[0] not in GEMINI_KEYS: yield j

EXTRA = []
GEMINI_KEYS = {'st_bl_head', 'st_bl_seg', 'st_bl_open', 'st_bl_wreck', 'st_bl_tail', 'st_bl_leg', 'st_moth', 'st_weaver', 'st_hs_hull', 'st_hs_hullL', 'st_hs_hullR', 'st_hs_core', 'st_hs_sat'}
try:
    import stage35 as S35
    EXTRA += list(S35.jobs(ENEMY, BOSS))
except ImportError:
    pass
try:
    import whorl_ideas as WH
    EXTRA += list(WH.jobs(ENEMY))
except ImportError:
    pass
try:
    import tank as TK
    EXTRA += [(f'st_tank_{f}', (lambda f=f: TK.dim(TK.hull(f))), ENEMY, {}) for f in range(4)]
    EXTRA.append(('st_tank_gun', lambda: TK.dim(TK.gun()), ENEMY, {'py': -1.92}))   # turns about the turret head, 2.5 texels up
except ImportError:
    pass

try:
    import fleet as FL, dread as DN
    # v42: the Halberd Fleet trio (three infection stages) and the bomber Dreadnought, drawn at 1 texel = 1 unit
    # Dec 2 (Pat): the hull is now Pat's Gemini repaint (gemini_halberd.py); each ship's graft still goes on by code
    import gemini_halberd as GHB
    # Dec 7 (Halberd scene, Pat 8:13 PM "Start the halberd scene"): 1.5x the old size, sampled afresh from the picture
    HF_Z = 0.93
    EXTRA += [(f'st_hf_{v}', (lambda v=v: FL.fleet_ship(v, z=HF_Z, base=GHB.hull(HF_Z))), BOSS, {}) for v in range(3)]
    # Dec 1 (Pat): the Dreadnought now comes from Pat's Gemini images (phase 2 plated with phase 1 panels, "gore in
    # thoughtful places"); tools/art/fx/gemini_dn.py. dread.py's own drawing stays for reference.
    import gemini_dn as GD
    EXTRA += [('st_dn_armour', GD.armour, BOSS, {'glowfn': GD.glow_of}),
              ('st_dn_gristle', GD.gristle, BOSS, {'glowfn': GD.glow_of}),
              ('st_dn_eye', GD.eye, BOSS, {'glowfn': GD.glow_of}),
              ('st_dn_tur', GD.turret, BOSS, {'glowfn': GD.glow_of}),
              ('st_dn_shadow', GD.shadow, BOSS, {'glow': False})]
except ImportError:
    pass

try:
    import matriarch3 as M3
    # v50: the Strider Matriarch (Pat, Nov 30): the egg sac backdrop, her body, six legs that move, two stumps
    # Dec 1 (Pat): the Matriarch's body, legs, stumps, sac and drift scraps now come from Pat's Gemini images
    import gemini_m3 as GM
    _gm = [('st_m3_body', GM.body, BOSS, {'glowfn': GM.glow_of}), ('st_m3_sac', lambda: GM.sac()[0], BOSS, {'glow': False})]
    for _k in 'fmr':
        for _sx, _s in ((-1, 'L'), (1, 'R')): _gm.append((f'st_m3_leg_{_k}{_s}', (lambda k=_k, sx=_sx: GM.leg(k, sx)), BOSS, {'glowfn': GM.glow_of}))
    for _sx, _s in ((-1, 'L'), (1, 'R')): _gm.append((f'st_m3_stump_{_s}', (lambda sx=_sx: GM.stump(sx)), BOSS, {'glowfn': GM.glow_of}))
    for _v, _b in enumerate(GM.SCRAPS_E): _gm.append((f'st_m3_drift_e{_v}', (lambda b=_b: GM.scrap(b, True)), BOSS, {'glow': False}))
    for _v, _b in enumerate(GM.SCRAPS_C): _gm.append((f'st_m3_drift_c{_v}', (lambda b=_b: GM.scrap(b, False)), BOSS, {'glow': False}))
    _gk = {j[0] for j in _gm}
    EXTRA += [j for j in M3.jobs(BOSS) if j[0] not in _gk] + _gm
except ImportError:
    pass

if __name__ == '__main__':
    only = sys.argv[1:]
    mp = os.path.join(OUT, 'manifest.json')
    man = json.load(open(mp))
    n = 0
    for key, fn, scale, kw in jobs():
        if only and not any(key.startswith(o) for o in only): continue
        write(key, fn(), scale, kw.get('px', 0.0), kw.get('py', 0.0), kw.get('glow', True), man, kw.get('glowfn'))
        n += 1
    json.dump(man, open(mp, 'w'), indent=1, sort_keys=True)
    print('wrote', n, 'sprites')
