extends RefCounted
# The six guns (Dec 18, Claude #14 7858137163; Pat: "the hangar needs doing and porting of the old weapons").
# Ported from the frozen HTML build (claude/s1-newlook): the WPN table and hangar text in 12h-hangar.js, the
# firing arrays in 15-update.js (lancerGuns, gullGuns, haloGuns, mantisGuns, leechGuns, fireArray, steerLock,
# spearHits, scytheHits), the Spire drones in 06c6/06c7-spire*.js, the Pike spear charge in 06c9-pike.js, the
# colour ramps in 08b-heat.js (SPLASH_RAMP) and the shot drawing in 19-draw-shots.js. Numbers are the HTML's.
#
# Every gun is the shared twin base shot plus a signature array that grows with the graft (Pat, Dec 15: every
# gun starts as the base shot, then evolves as you absorb plates; Focus is an alternate fire mode). The array
# tiers are the HTML fireTier: 4+ plates tier 1 (the gun shot at 4, Dec 19 consensus), 18+ tier 2, 30+ tier 3. LEECH is the exception: no plate
# tiers, grafting itself opens the frenzy. Names are placeholders; Pat changes them.
#
# What stays Godot's, deliberately: the twin base shot keeps this build's geometry (two bolts 6 apart, 3 in
# Focus, 14 above the ship, 1000/s, every 0.07 s) instead of the HTML hunter's prong geometry (18 apart, 50
# above), so the bot, the fixtures and the feel Pat has flown do not move under the port. The signature guns
# keep their HTML offsets, speeds, damage and rates. There are no armour foes in High Orbit yet, so the HTML
# armour multipliers (a quarter for plain shots, half for the spear and scythes) have nothing to bite on; the
# vault is still scratched through (thru) exactly as before.
#
# Colours: each gun's ramp (hot, light, mid, deep, dark) colours its shots, muzzle flash and hit splash.
# Cyan family for the player, no pink or red player shots, LEECH ultraviolet clear of graft pink, gold stays
# pickups (the TALON spear's charged ring is the one HTML exception, kept as drawn there).

var g
var idx := 0                    # the picked gun, 0-5 (kept between runs by menus.gd)
var vol := 0                    # volleys fired this run; the arrays key off its parity
var demo := false               # the hangar show: targets spark, nothing sounds, nothing scores
var filament_fx = preload("res://scripts/fx/leech_filaments.gd").new()
var filament_on := not OS.get_cmdline_user_args().has("--noleechfilaments")

func _filaments_enabled() -> bool:
	return idx == 5 and filament_on and g.leech2 and g.hollow_on

# Pat note83 (Dec 21): connected threads out of the Hollow in place of the per-shot filament flipbook (visual only;
# --noleechribbons brings the flipbook back)
var ribbon_fx = preload("res://scripts/fx/leech_ribbons.gd").new()
var ribbon_on := not OS.get_cmdline_user_args().has("--noleechribbons")
# Pat note90 (Dec 21): open-fire threads spread wider so they don't bunch up (0.25 of their sideways speed before);
# --leechnarrow keeps the old spread
var leech_open_k := 0.25 if OS.get_cmdline_user_args().has("--leechnarrow") else 0.5

func _ribbons_enabled() -> bool:
	return ribbon_on and _filaments_enabled()

# name, hangar lines, ramp, muzzle shape [spike, splay], Focus speed (HTML SHIP_FOCUS: the ship followed the gun)
const WPN := [
	{"name": "SPREAD", "a": "A wide fan of bolts.", "b": "Focus pinches it tight. A heavy lance at full graft.",
		"ramp": [Color8(0xea, 0xfc, 0xff), Color8(0x9b, 0xe9, 0xff), Color8(0x3f, 0xd2, 0xff), Color8(0x2b, 0xd6, 0xe8), Color8(0x0f, 0x6f, 0x94)],
		"mz": [0, 1], "focus_k": 0.62},
	{"name": "TALON", "a": "Heavy bolts, packed close.", "b": "Focus fuses them into one piercing spear.",
		"ramp": [Color8(0xf2, 0xfb, 0xff), Color8(0xdc, 0xec, 0xff), Color8(0x4a, 0x8c, 0xff), Color8(0x2a, 0x5c, 0xd8), Color8(0x1d, 0x3f, 0x9a)],
		"mz": [2, -1], "focus_k": 0.7},
	{"name": "SEEKER", "a": "Darts that seek out weak points.", "b": "Focus piles them all onto one target.",
		"ramp": [Color8(0xf4, 0xf1, 0xff), Color8(0xcf, 0xc6, 0xff), Color8(0x9a, 0x88, 0xff), Color8(0x6f, 0x5f, 0xe0), Color8(0x3d, 0x2f, 0x8f)],
		"mz": [1, 0], "focus_k": 0.55},
	{"name": "SHEAR", "a": "Short-range blades. Fly in close.", "b": "Focus: an energy blade. Close kills pay more.",
		"ramp": [Color8(0xf4, 0xff, 0xfa), Color8(0x7d, 0xff, 0xc8), Color8(0x5c, 0xf0, 0xb0), Color8(0x2f, 0xb6, 0x7c), Color8(0x13, 0x7a, 0x55)],
		"mz": [-1, 2], "focus_k": 0.7},
	{"name": "PEARL", "a": "Fine pearl darts.", "b": "Focus: each full plate becomes a drone that fires.",
		"ramp": [Color8(0xff, 0xff, 0xff), Color8(0xf4, 0xf8, 0xff), Color8(0xc9, 0xd6, 0xf2), Color8(0x8f, 0x9d, 0xbd), Color8(0x5d, 0x6b, 0x8c)],
		"mz": [1, 0], "focus_k": 0.62},
	{"name": "HOLLOW", "a": "Base shot. Grafting wakes the frenzy.", "b": "Focus siphon pulls pink seeds in.",
		"ramp": [Color8(0xff, 0xf0, 0xff), Color8(0xe0, 0xb0, 0xff), Color8(0xa4, 0x3c, 0xff), Color8(0x6d, 0x1f, 0xd1), Color8(0x34, 0x10, 0x5f)],
		"mz": [2, 2], "focus_k": 0.62},
]

func _init(game) -> void:
	g = game

# the world-to-canvas offset for pieces that draw with their own transform: the view's pan and shake in play, none in
# the hangar (the hangar draws with no pan; using the play pan there threw SHEAR's Focus blade off the ship, Pat Dec 21)
# the clock the looks run on: the game clock in play; in the hangar the game clock stands still (no sim runs on the
# title), so the show's own clock drives them (Pat Dec 21: SHEAR's Focus blade never rose in the hangar)
func _now() -> float:
	return g.menus.hg_t if demo and g.menus != null else g.t

func _pn() -> Vector2:
	return Vector2.ZERO if demo else Vector2(-round(g.pan), 0) + g.draw_sk

func gun() -> Dictionary:
	return WPN[idx]

func gun_name() -> String:
	return WPN[idx].name

func ramp() -> Array:
	return WPN[idx].ramp

func focus_k() -> float:
	return WPN[idx].focus_k

func set_idx(i: int) -> void:
	idx = posmod(i, WPN.size())
	reset_run()

func reset_run() -> void:
	vol = 0
	leech_depth = 0
	leech_t = 0.0
	filament_fx.hits.clear()
	ribbon_fx.reset()
	lock_on = null
	pack_lock = null
	lock_t = 0.0
	pk_rings.clear()
	strikes.clear()
	sword_glints.clear()
	halos.clear()
	pk_flash = 0.0
	for q in 10:
		sp_u[q] = 0.0
		sp_wait[q] = 0.0
		sp_back[q] = false
	sp_was_out = false
	muzzle_age = 9.0

# the graft tiers (HTML fireTier): the array grows at 4, 18 and 30 plates (4 since the Dec 19 consensus)
func tier() -> int:
	return maxi(plate_tier(), g.carry_tier) if not demo and g.carrying() else plate_tier()

func plate_tier() -> int:
	var n: int = g.plate_count()
	return 3 if n >= 30 else (2 if n >= 18 else (1 if n >= 4 else 0))   # first signature at 4 plates (consensus B7, Dec 19; was 6)

# the signature damage a volley carries at this tier, before a gun splits it up (HTML dm in gull/mantis/spire)
func _dm(t: int) -> float:
	return (1.0 if t >= 1 else 0.0) + (1.0 if t >= 2 and vol % 2 == 0 else 0.0) + (1.6 if t >= 3 and vol % 2 == 1 else 0.0)

# ---------------------------------------------------------------- firing

var muzzle_age := 9.0           # seconds since the last volley, for the muzzle flash
var flashes: Array = []         # this volley's emitters, offset from the ship: (dx, dy, size)

func _bolt(x: float, y: float, vx: float, vy: float, dmg: float, kind: String):
	var b = g.new_bolt()
	b.x = x
	b.y = y
	b.vx = vx
	b.vy = vy
	b.dmg = dmg
	b.kind = kind
	b.tr = tier()
	b.tw = idx == 1
	g.bolts.append(b)
	# a flash wherever a volley's bolt leaves the ship (Pat's note Dec 19); the twin base shot flashes at the prongs
	if muzzle_age == 0.0 and kind != "main" and not demo:
		flashes.append(Vector3(x - g.pos.x, y - g.pos.y, clampf(0.7 + dmg, 1.0, 1.6)))   # never smaller than full size (note72)
	return b

# an angled shot: a is radians off straight up, positive to the right (HTML angShot, 760/s)
func _ang(x: float, y: float, a: float, dmg: float, kind: String) -> void:
	_bolt(x, y, sin(a) * 760.0, -cos(a) * 760.0, dmg, kind)

# one volley: the shared twin base shot, then the picked gun's array (HTML updatePlayer + fireArray)
func fire() -> void:
	muzzle_age = 0.0
	flashes.clear()
	var p: Vector2 = g.pos
	var gap := 1.5 if g.focus else 3.0
	var mk: float = 1.0
	if idx == 3 and g.focus and not g.main_k_test.is_empty(): mk = g.main_k_test[clampi(tier(), 0, 3)]   # test only
	for s in [-1.0, 1.0]:
		_bolt(p.x + s * gap, p.y - 14.0, 0.0, -1000.0, mk, "main")
	vol += 1
	var t := tier()
	match idx:
		0: _spread(p, t)
		1: _talon(p, t)
		2: _seeker(p, t)
		3: _shear(p, t)
		4: _pearl(p, t)
		5: _leech(p)

# SPREAD (HTML lancerGuns): a wide fan pinching tight on Focus, a heavy lance down the middle at full graft
func _spread(p: Vector2, t: int) -> void:
	var fk := 0.3 if g.focus else 1.0
	# Pat note75 (Dec 20): the side shots leave from the shoulder edges (rig-tied, hunter.shoulder), so their flash
	# stops covering the heart and the body's pulse. Angles, speed and damage unchanged; --nospreadsh for the old spots.
	var sh := [Vector2(-17.0, -7.0), Vector2(17.0, -7.0)]
	if g.spread_sh and g.hunter != null and g.hunter.ok(): sh = [g.hunter.shoulder(-1.0), g.hunter.shoulder(1.0)]
	if t >= 1:
		for i in 2:
			var sd: float = [-1.0, 1.0][i]
			if g.spread_sh: _ang(p.x + sh[i].x * (0.75 if g.focus else 1.0), p.y + sh[i].y, sd * 0.15 * fk, 0.5, "wing")
			else: _ang(p.x + sd * 11.0 * (0.6 if g.focus else 1.0), p.y - 2.0, sd * 0.15 * fk, 0.5, "wing")
	if t >= 2 and vol % 2 == 0:
		for i in 2:
			var sd: float = [-1.0, 1.0][i]
			if g.spread_sh: _ang(p.x + sh[i].x, p.y + sh[i].y, sd * 0.34 * fk, 0.5, "wing")
			else: _ang(p.x + sd * 7.0, p.y - 6.0, sd * 0.34 * fk, 0.5, "wing")
	if t >= 3 and vol % 2 == 1:
		_bolt(p.x, p.y - 22.0, 0.0, -900.0, 1.6, "lance")

# TALON (HTML gullGuns): heavy talon bolts packed close; on Focus they fuse into one piercing spear
func _talon(p: Vector2, t: int) -> void:
	var dm := _dm(t)
	if dm <= 0.0:
		return
	if g.focus:
		var b = _bolt(p.x, p.y - 24.0, 0.0, -1000.0, dm, "spear")
		b.pierce = true
		b.charged = _pk_spear(p.x, p.y - 24.0)
		return
	# --talonr2 (Pat note48): open TALON spreads a little wider so Focus reads as packing it in; still well inside SPREAD
	if t >= 1:
		for sd in [-1.0, 1.0]:
			_bolt(p.x + sd * (6.0 if g.talon_r2 else 4.0), p.y - 10.0, 0.0, -820.0, 0.5, "talon")
	if t >= 2 and vol % 2 == 0:
		for sd in [-1.0, 1.0]:
			_ang(p.x + sd * 9.0, p.y - 4.0, sd * (0.08 if g.talon_r2 else 0.035), 0.5, "talon")
			g.bolts[-1].sd = sd   # marks the outer pair for the --gunfx look (drawn heavier, with claws); no effect on play
	if t >= 3 and vol % 2 == 1:
		_bolt(p.x, p.y - 22.0, 0.0, -900.0, 1.6, "lance")

# the spear's charge (HTML 06c9-pike.js): every sixth spear is charged, looks only
const PK_CHARGE := 6
const PK_RING := 0.6
const PK_RISE := 420.0
const PK_FLASH := 0.18
var pk_rings: Array = []        # {x, y, t}
var pk_flash := 0.0

func _pk_spear(x: float, y: float) -> bool:
	if vol % (3 if g.talon_fx else PK_CHARGE) != 0:   # the new TALON look charges every third spear (looks only)
		return false
	pk_rings.append({"x": x, "y": y + 6.0, "t": 0.0})
	if g.talon_gem and tier() >= 2 and not demo:
		halos.append({"x": x, "y": y - 8.0, "t0": _now(), "tier": tier()})
	pk_flash = PK_FLASH
	return true

# SEEKER (HTML haloGuns): lock-on darts. Open they spread across targets at half damage a volley; on Focus
# they pile onto one target at 0.6. A part that can be hurt now beats the body it sits on.
const LOCK_K := 0.6
const SPREAD_K := 0.5
var lock_on = null              # the Focus lock (drawn as a reticle)
var lock_t := 0.0

func _lock_score(e, x: float, y: float) -> float:
	if e.dead or e.gone or e.dying or e.invuln or e.y < -10.0 or e.y > g.H - 30.0:   # gone: a part whose ship went (the Focus misses, #17)
		return -1.0
	if e.x < -g.PAN - 10.0 or e.x > g.W + g.PAN + 10.0:
		return -1.0
	var d := Vector2(e.x - x, (e.y - y) * 0.8).length() + 20.0
	return (2.2 if e.parent != null else 1.0) * (1.4 if e.big else 1.0) / d

func _lock_target(x: float, y: float):
	var best = null
	var bs := 0.0
	for e in g.foes:
		var s := _lock_score(e, x, y)
		if s > bs:
			bs = s
			best = e
	return best

func _lock_claims() -> Dictionary:
	# open hunters' live claims only: dead or expired bolts and Focus shots reserve nothing (ChatGPT/Muse)
	var m := {}
	for s in g.bolts:
		if s.kind == "lock" and s.spread and not s.dead and s.tg != null and not s.tg.dead and not s.tg.gone:
			m[s.tg] = int(m.get(s.tg, 0)) + 1
	return m

func _spread_target(x: float, y: float, m: Dictionary):
	var best = null
	var bs := 0.0
	for e in g.foes:
		var sc := _lock_score(e, x, y)
		if sc <= 0.0:
			continue
		# Pat note69, coverage first: open fire seeks every enemy on screen, splitting itself among them. An unclaimed
		# foe always wins over a claimed one; between claimed foes the one with least committed per its health; only
		# then nearness and weak-point priority decide
		var n: int = int(m.get(e, 0))
		var v := sc + (1000.0 if n == 0 else 1.0 / (1.0 + float(n) / maxf(1.0, e.hp * 0.05)))
		if v > bs:
			bs = v
			best = e
	if best != null:
		m[best] = int(m.get(best, 0)) + 1
	return best

var seek_n := 0
var seek_hit := 0
var seek_miss := 0
# why hunters expire unfed (Muse/ChatGPT on #17): split by open/Focus. none = no prey anywhere at the end; died = its
# prey died under it at least once and it never caught another; pass = it came within reach and flew by; short = it
# never got close to a live prey before its time ran out
var miss_why := {}
var pack_lock = null            # the Focus pack's shared prey, kept for hunters still in flight after Focus ends
var seek_dmg := 0.0
var seek_flight := 0.0
var hunter_bites: Array = []   # {x, y, a, t0}: a small inward puncture where a hunter bit
func _lock_shot(x: float, y: float, a: float, dmg: float, m, role: int = 0) -> void:
	seek_n += 1
	var b = _bolt(x, y, sin(a) * 600.0, -cos(a) * 600.0, dmg, "lock")
	b.tg = _spread_target(x, y, m) if m != null else lock_on
	b.spread = m != null
	b.life = 1.3
	b.role = role
	if role == 2:
		# the alphas leave a beat behind the pack (Muse, #17): they start slower and catch up on the lunge
		b.vx *= 0.7
		b.vy *= 0.7
	b.hd = atan2(b.vy, b.vx)
	b.ph = g.fxr.randf() * TAU
	# Focus pincer lanes: the two alphas lead in close either side of centre, the pair and the flank pair come wider
	b.lane = (signf(a) if a != 0.0 else 1.0) * (0.4 if role == 2 else (0.6 if role == 0 else 1.0))   # alphas 16 px apart (Muse)
	# one in three of the scouts and flankers circles its prey before the bite (Pat note67), from alternating sides;
	# picked by count, not chance, so the bot runs repeat; the alpha always goes straight in
	if role != 2 and seek_n % 3 == 0: b.circ = 1.0 if (seek_n / 3) % 2 == 0 else -1.0

func _seeker(p: Vector2, t: int) -> void:
	# tiers are the size of the pack, not the strength of its glow (Pat note70; team consensus on #17, Pat "Build it"):
	# T1 a scout pair, T2 adds the flank pair, T3 adds two alphas, every volley. Each tier keeps today's damage per
	# volley averaged over two volleys (1.0 / 1.5 / 2.3 before the mode rate), split across more hunters; an alpha
	# carries 1.6x a scout's share because it goes straight in (ChatGPT's split, 4 x 0.3194 + 2 x 0.5111 = 2.3)
	var k := LOCK_K if g.focus else SPREAD_K
	var m = null if g.focus else _lock_claims()
	var d: float = 0.5 if t <= 1 else (0.375 if t == 2 else 2.3 / 7.2)
	if t >= 1:
		for sd in [-1.0, 1.0]:
			_lock_shot(p.x + sd * 12.0, p.y - 4.0, sd * 0.5, d * k, m)
	if t >= 2:
		for sd in [-1.0, 1.0]:
			_lock_shot(p.x + sd * 18.0, p.y + 2.0, sd * 1.0, d * k, m, 1)
	if t >= 3:
		# the two alphas leave close either side of the nose on their own lanes, never stacked
		for sd in [-1.0, 1.0]:
			_lock_shot(p.x + sd * 5.0, p.y - 22.0, sd * 0.15, d * 1.6 * k, m, 2)

# SEEKER, the hunting pack (Pat note36 "Predatory sentient movement needs to be seen and felt"; chosen Dec 20). Each shot
# is one of ChatGPT's Violet Carapace hunters (scout pair, T2 flank pair, T3 alpha pair, by shot role), its head leading the
# body onto the prey, inside a thin violet membrane with a hot leading edge that draws out into a tail fading to
# nothing (Pat note66); its slit pulses when it picks a prey, it stretches as it lunges, and its bite is a small inward
# crack. Pink and red stay brightest.
func _draw_hunter(s, r: Array) -> void:
	var c := Vector2(s.x, s.y)
	var spd: float = Vector2(s.vx, s.vy).length()
	var body_a: float = atan2(s.vy, s.vx)
	var dist: float = 999.0
	if s.tg != null and not s.tg.dead:
		var to := Vector2(s.tg.x - s.x, s.tg.y - s.y)
		dist = to.length()
		s.hd = body_a + clampf(wrapf(atan2(to.y, to.x) - body_a, -PI, PI), -0.6, 0.6)
	else:
		s.hd = lerp_angle(s.hd, body_a, 0.3)
	var role: int = clampi(s.role, 0, 2)
	var tex := _hunter_tex(role)
	var hgt: float = HUNTER_H[role]
	var wid: float = hgt * float(tex.get_width()) / float(tex.get_height())
	var stretch: float = clampf((spd - 600.0) / 300.0, 0.0, 1.0)
	var sy: float = 1.0 + 0.14 * stretch
	var sx: float = 1.0 - 0.08 * stretch
	var bv := Vector2(cos(body_a), sin(body_a))
	var bn := Vector2(-bv.y, bv.x)
	var close_k: float = clampf(1.0 - dist / 140.0, 0.0, 1.0)
	var beat: float = (_now() if s.fk else s.age + s.ph * 0.1) * (12.0 + 10.0 * close_k)
	# the capsule's tail (Pat note66): one continuous curve along the path it swam, fading in width and light to nothing
	var path := PackedVector2Array([c - bv * hgt * 0.35 * sy])
	for tp in s.trail: path.append(tp)
	var n: int = path.size()
	var w0: float = wid * (0.55 if role == 2 else 0.5)
	for j in range(1, n):
		var u0: float = float(j - 1) / float(n - 1)
		var u1: float = float(j) / float(n - 1)
		var wj: float = w0 * (1.0 - u1) + 0.4
		var al: float = 0.55 * (1.0 - u1) * (1.0 - u1)
		g.draw_line(path[j - 1], path[j], Color(r[1], al * 0.6), maxf(0.6, wj * 0.35))
	# a short afterimage on a hard turn
	var turn: float = absf(wrapf(s.hd - body_a, -PI, PI))
	if s.trail.size() >= 3 and turn > 0.3:
		var ghost: Vector2 = s.trail[2]
		g.draw_set_transform(ghost + _pn(), s.hd + PI * 0.5, Vector2(sx, sy))
		g.draw_texture_rect(tex, Rect2(-wid * 0.5, -hgt * 0.5, wid, hgt), false, Color(0.8, 0.75, 1.0, 0.22))
	g.draw_set_transform(c + _pn(), s.hd + PI * 0.5, Vector2(sx, sy))
	g.draw_texture_rect(tex, Rect2(-wid * 0.5, -hgt * 0.5, wid, hgt), false, Color(1, 1, 1, 1))
	g.draw_set_transform(_pn())
	var hv := Vector2(cos(s.hd), sin(s.hd))
	var hn := Vector2(-hv.y, hv.x)
	var since_eye: float = _now() - s.eye_t
	# the slit pulses on a new prey (the sprite's own slit sits about a third down from the crown)
	var ek: float = clampf(1.0 - since_eye / 0.2, 0.0, 1.0)
	if ek > 0.0: g.glow(c + hv * hgt * 0.12, 3.0 + 4.0 * ek, Color(r[0], 0.5 * ek))

# the hunters' light (Pat note68: "composed of energy... an ethereal glow... The bubble around them should be soft
# without hard edges"), drawn by the add-blend glow node: a soft capsule of light stretched along the heading and drawn
# out down the path it swam, fading to nothing, then the hunter itself again in light so its shell reads as energy
# rather than a dark object. Violet only; scaled so the pink and red bullets stay the brightest thing on screen.
func draw_hunter_light(node) -> void:
	var r: Array = WPN[2].ramp
	for s in g.bolts:
		if s.kind != "lock" or s.dead: continue
		var role: int = clampi(s.role, 0, 2)
		var c := Vector2(s.x, s.y)   # the glow node already sits at the pan offset
		var hgt: float = HUNTER_H[role]
		var a: float = s.hd + PI * 0.5
		var tex := _hunter_tex(role)
		var wid: float = hgt * float(tex.get_width()) / float(tex.get_height())
		# brighter as it catches a prey and as it lunges, settling in plain travel; it breathes, never flickers out
		var spd: float = Vector2(s.vx, s.vy).length()
		var hot: float = clampf(1.0 - (_now() - s.eye_t) / 0.3, 0.0, 1.0) * 0.5 + clampf((spd - 760.0) / 220.0, 0.0, 1.0) * 0.35
		var br: float = 0.85 + 0.15 * sin(_now() * 9.0 + s.ph) + hot
		# the tail of light down the swum path, layered and shrinking to nothing, no edge anywhere
		var n: int = s.trail.size()
		for j in n:
			var u: float = float(j + 1) / float(n + 1)
			var tp: Vector2 = s.trail[j]
			var rr: float = wid * 0.5 * (1.0 - u) + 1.0
			node.draw_texture_rect(node.soft, Rect2(tp - Vector2(rr, rr), Vector2(rr * 2.0, rr * 2.0)), false, Color(r[2], 0.5 * (1.0 - u) * br))
			if j < n / 2: node.draw_texture_rect(node.soft, Rect2(tp - Vector2(rr, rr) * 0.45, Vector2(rr, rr) * 0.9), false, Color(r[1], 0.45 * (1.0 - u) * br))
		# the feathered falloff: the hunter's own silhouette, larger and fainter, in light (no round halo)
		node.draw_set_transform(c, a, Vector2.ONE)
		for k in 3:
			var sc: float = [1.7, 1.38, 1.15][k]
			var al: float = [0.2, 0.28, 0.38][k] * br
			node.draw_texture_rect(tex, Rect2(-wid * 0.5 * sc, -hgt * 0.5 * sc, wid * sc, hgt * sc), false, Color(r[2], al))
		# the hunter itself in light: ridges, slit and channels glow from inside
		if seek_needle:
			# a needle keeps its bone readable: the nerve glows, the shell is only lit (lilac, never toward pink)
			node.draw_texture_rect(tex, Rect2(-wid * 0.5, -hgt * 0.5, wid, hgt), false, Color(0.62, 0.6, 1.0, 0.42 * br))
		else:
			node.draw_texture_rect(tex, Rect2(-wid * 0.5, -hgt * 0.5, wid, hgt), false, Color(0.82, 0.7, 1.0, 0.8 * br))
		node.draw_set_transform(Vector2.ZERO)
		# a hot core at the slit (Pat note71: more intensity)
		var hc: Vector2 = c + Vector2(cos(s.hd), sin(s.hd)) * hgt * (-0.05 if seek_needle else 0.12)
		var cr: float = 3.5 + 1.5 * hot
		node.draw_texture_rect(node.soft, Rect2(hc - Vector2(cr, cr), Vector2(cr * 2.0, cr * 2.0)), false, Color(r[0], 0.55 * br))
		# a pulse of pale light running from the crown back through the shell into the wake
		var hv := Vector2(cos(s.hd), sin(s.hd))
		var pu: float = fposmod(_now() * 2.2 + s.ph * 0.16, 1.0)
		var pp: Vector2
		if pu < 0.4:
			pp = c + hv * hgt * (0.4 - pu * 2.0)
		elif n > 0:
			pp = s.trail[mini(n - 1, int((pu - 0.4) / 0.6 * float(n)))]
		else:
			pp = c - hv * hgt * 0.5
		var pr: float = 3.0 * (1.0 - pu * 0.6)
		node.draw_texture_rect(node.soft, Rect2(pp - Vector2(pr, pr), Vector2(pr * 2.0, pr * 2.0)), false, Color(r[1], 0.55 * (1.0 - pu * 0.7)))

func _draw_hunter_bites(r: Array) -> void:
	var keep: Array = []
	for q in hunter_bites:
		var k: float = (_now() - q.t0) / 0.16
		if k >= 1.0: continue
		keep.append(q)
		var c := Vector2(q.x, q.y)
		var n: int = 4 if q.big else 3
		var len: float = (5.0 if q.big else 4.0) * (1.0 - k)
		for i in n:
			var a: float = q.a + PI + (float(i) - (n - 1) * 0.5) * 0.7
			var o := Vector2(cos(a), sin(a))
			# cracks drawn inward, toward the bite
			g.draw_line(c + o * (len + 2.0), c + o * 1.0, Color(r[1] if i % 2 == 0 else r[0], 0.9 * (1.0 - k)), 1.0)
		g.draw_circle(c, 1.6 * (1.0 - k) + 0.5, Color(1, 1, 1, 0.9 * (1.0 - k)))
		# the hunter collapses inward into the wound
		g.draw_arc(c, 6.0 * (1.0 - k) + 1.0, 0.0, TAU, 10, Color(r[2], 0.6 * (1.0 - k)), 1.0)
		if seek_needle:
			# a needle's strike: violet nerve-light crawls out over the struck armour in a few branching forks (ChatGPT's
			# brief), short, capped with the bites, gone in the same 0.16 s
			var nb: int = 3 if q.big else 2
			for i in nb:
				var a0: float = q.a + (float(i) - (nb - 1) * 0.5) * 1.3 + 0.4 * sin(q.t0 * 13.0 + i)
				var p0 := c
				var reach: float = (7.0 if q.big else 5.0) * minf(1.0, k * 3.0 + 0.3)
				for seg in 3:
					var aa: float = a0 + (0.7 if seg % 2 == 0 else -0.7) * (0.5 + 0.5 * sin(q.t0 * 31.0 + i * 3.0 + seg))
					var p1 := p0 + Vector2(cos(aa), sin(aa)) * reach / 3.0
					g.draw_line(p0, p1, Color(r[1] if seg == 0 else r[2], 0.85 * (1.0 - k)), 1.0)
					p0 = p1
	hunter_bites = keep

# ChatGPT's hunter art (294507e, "Violet Carapace"): scout / flank / alpha masters by shot role, facing up, recoloured
# once at load with a selective lift on the bevels and the slit (the shell stays a dark mass), drawn at 15/18/21 px tall
# turned to where the head looks; T2/T3 horns tucked into plates per Pat note66 (4ecf144)
const HUNTER_H := [15.0, 18.0, 21.0]
# ChatGPT's grown needles (a3762d28; Pat 15:51 "im leaning toward this change... this doesnt read as an arrow"): pale bone
# twisted round a nerve of light, scout / flank / alpha; drawn at the same heights with the same hunt. Pat picked them
# over the Violet Carapace hunters (Dec 20 4:28 PM, "im good with this, add whatever polish... and lets move on").
var seek_needle := true
var needle_tex: Array = []
func _hunter_tex(role: int) -> Texture2D:
	if seek_needle:
		if needle_tex.is_empty():
			for i in 3:
				var tx: Texture2D = load("res://art/fx_seeker_needle_t%d.png" % (i + 1))
				var im: Image = tx.get_image()
				if im.is_compressed(): im.decompress()
				im.convert(Image.FORMAT_RGBA8)
				for y in im.get_height():
					for x in im.get_width():
						var c := im.get_pixel(x, y)
						if c.a <= 0.0: continue
						# the nerve leans from magenta toward SEEKER's lilac so it never reads as a pink seed (ChatGPT's note)
						if c.r > c.g + 0.15 and c.b > c.g + 0.1:
							c.r = lerpf(c.r, c.b * 0.72, 0.8)
							c.b = minf(1.0, c.b * 1.08)
						im.set_pixel(x, y, c)
				needle_tex.append(ImageTexture.create_from_image(im))
		return needle_tex[clampi(role, 0, 2)]
	return null

# the hunt (Pat chose it Dec 20, 2:23 PM: "we are going to build off of this iteration"): a far prey gets one check just
# clear of the ship (brake, head swings onto it), then a lunge; a near prey the bite at once. Open fire, each peels off
# on its own wide arc; Focus, the pack splits into lanes either side of the one prey and collapses on it together, the
# alpha straight in. One in three scouts and flankers circles a small prey before the bite (note67). Same lifetime,
# damage, targets and one hit each; the lanes, the check and the circle are bounded.
const HUNT_CHECK := 0.05
const HUNT_NEAR := 60.0
const ORB_T := 0.2          # one partial circle, at most this long
const ORB_SWEEP := 3.6      # radians round (about 200 degrees)
func _foe_rad(f) -> float:
	var m := 6.0
	for bx in f.boxes: m = maxf(m, bx.z + Vector2(bx.x, bx.y).length() * 0.5)
	return m
func _steer_hunt(s, dt: float) -> void:
	var tg = s.tg
	# the encircle (Pat note67): close to a small prey, a chosen hunter swings round it on a tightening arc, then bites;
	# once only; skipped for big foes, a dying or invalid prey, or if it is already touching
	if s.circ != 0.0 and tg != null and not tg.dead:
		var rad: float = _foe_rad(tg)
		var to := Vector2(s.x - tg.x, s.y - tg.y)
		if s.orb_t0 < -1.0 and rad <= 30.0 and to.length() < rad + 34.0 and _now() >= s.chk:
			s.orb_t0 = _now()
			s.orb_phi = atan2(to.y, to.x)
		if s.orb_t0 > -1.0:
			var u: float = (_now() - s.orb_t0) / ORB_T
			if u < 1.0:
				var R: float = lerpf(rad + 20.0, rad * 0.3, u * u)   # the circle closes into the prey: the bite lands on it
				var ph: float = s.orb_phi + s.circ * ORB_SWEEP * u
				var want := Vector2(tg.x, tg.y) + Vector2(cos(ph), sin(ph)) * R
				var vel: Vector2 = (want - Vector2(s.x, s.y)) / maxf(dt, 0.001)
				if vel.length() > 1100.0: vel = vel.normalized() * 1100.0
				s.vx = vel.x
				s.vy = vel.y
				return
			s.circ = 0.0   # done: the bite comes straight in
	if tg != s.ptg:
		# a new prey: the eye flares; a hunter whose prey died just reorients and goes, no second check (Muse)
		if tg != null: s.eye_t = _now()
		s.ptg = tg
	if s.lg < -1.0 and s.age > 0.06 and tg != null:
		# once, just clear of the ship: a far prey gets the check (brake, look), a near one the bite at once
		var d0 := Vector2(tg.x - s.x, tg.y - s.y).length()
		s.chk = _now() + (HUNT_CHECK if d0 > HUNT_NEAR else 0.0)
		s.lg = s.chk
	var v := Vector2(s.vx, s.vy)
	var spd := v.length()
	var ang := atan2(s.vy, s.vx)
	var goal := -PI / 2.0
	var dist := 999.0
	if tg != null:
		var aim := Vector2(tg.x, tg.y)
		dist = aim.distance_to(Vector2(s.x, s.y))
		if s.fk and s.lane != 0.0:
			# Focus pincer: aim to one side of the prey (a fixed side on screen, so it can't spiral), closing the gap
			# over the last 40..140 px so the pack collapses on it together rather than flying past
			aim.x += s.lane * 40.0 * clampf((dist - 40.0) / 110.0, 0.0, 1.0)
		goal = atan2(aim.y - s.y, aim.x - s.x)
	if _now() < s.chk:
		# the check: brake and turn hard onto the prey
		spd = maxf(380.0, spd - 5200.0 * dt)
		ang += clampf(wrapf(goal - ang, -PI, PI), -16.0 * dt, 16.0 * dt)
	else:
		# the lunge: a burst, the turn tightening as it closes
		var since: float = _now() - s.lg if s.lg > -1.0 else 9.0
		var top: float = 980.0 if since < 0.18 else 860.0
		spd = minf(top, spd + (2600.0 if since < 0.12 else 900.0) * dt)
		# no tight turn near the prey: a pass that misses flies on (as today), it never orbits a target it can't touch
		# open fire peels off wider on launch (Pat note65: wilder)
		var turn: float = (5.0 if s.age < 0.16 and not s.fk else 10.0)
		ang += clampf(wrapf(goal - ang, -PI, PI), -turn * dt, turn * dt)
	s.vx = cos(ang) * spd
	s.vy = sin(ang) * spd

func _update_lock(dt: float) -> void:
	if idx != 2 or not g.focus or not g.alive or tier() < 1:
		lock_on = null
		lock_t = 0.0
		return
	if lock_on == null or _lock_score(lock_on, g.pos.x, g.pos.y) < 0.0:
		lock_on = _lock_target(g.pos.x, g.pos.y)
		lock_t = 0.0
	lock_t += dt
	pack_lock = lock_on

func _steer_lock(s, dt: float) -> void:
	s.life -= dt
	if s.life <= 0.0:
		s.dead = true
		seek_miss += 1
		var why := "none"
		if s.tg != null and _lock_score(s.tg, s.x, s.y) >= 0.0:
			why = "pass" if s.mind < _foe_rad(s.tg) + 12.0 else ("died" if s.nre > 0 else "short")
		elif s.nre > 0: why = "died"
		if why == "pass" and s.tg.thru: why = "thru"
		var key: String = ("open_" if s.spread else "focus_") + why
		miss_why[key] = int(miss_why.get(key, 0)) + 1
		return
	s.trail.push_front(Vector2(s.x, s.y))
	var keep_n: int = 16 if s.role == 2 else 13   # the hunters' fading tails (drawn only)
	if s.trail.size() > keep_n:
		s.trail.resize(keep_n)
	if s.tg == null or _lock_score(s.tg, s.x, s.y) < 0.0:
		if s.tg != null: s.nre += 1
		s.mind = 9999.0
		# Focus shares one lock: a Focus hunter whose prey died takes the pack's lock, not its own nearest (ChatGPT/Muse)
		if s.spread: s.tg = _spread_target(s.x, s.y, _lock_claims())
		elif lock_on != null and _lock_score(lock_on, s.x, s.y) >= 0.0: s.tg = lock_on
		elif g.focus:
			lock_on = _lock_target(g.pos.x, g.pos.y)
			pack_lock = lock_on
			s.tg = lock_on if lock_on != null else _lock_target(s.x, s.y)
		else:
			# Focus released with the pack still in flight: the survivors keep one shared prey, never solo picks (ChatGPT)
			if pack_lock == null or _lock_score(pack_lock, s.x, s.y) < 0.0: pack_lock = _lock_target(s.x, s.y)
			s.tg = pack_lock
	if s.tg != null: s.mind = minf(s.mind, Vector2(s.tg.x - s.x, s.tg.y - s.y).length())
	_steer_hunt(s, dt)

# SHEAR (HTML mantisGuns): short-range blades. Open, a fan that dies after 210 and hits harder the closer it
# strikes (x1.6 at the muzzle to x0.4 at the end of its reach). Focus, a pair of crossing arcs that cut
# through everything they can hurt, 1.5x a volley between them. The range stays short (Pat, Dec 11).
const SHEAR_RANGE := 210.0
const SCYTHE_REACH := 86.0
const SCYTHE_K := 0.75

func _shear(p: Vector2, t: int) -> void:
	var dm := _dm(t)
	if dm <= 0.0:
		return
	if g.focus and g.shear2_hit:
		_sword_hits(p, t, dm)
		return
	if g.focus:
		# the pair cross 13/150 s out, 49 px up: a brief sword glint is drawn where both blades pass (gun_fx look only)
		if g.gun_fx: sword_glints.append({"x": p.x, "y": p.y - 14.0 - 560.0 * 13.0 / 150.0, "t0": _now() + 13.0 / 150.0, "tier": t})
		for sd in [-1.0, 1.0]:
			var b = _bolt(p.x + sd * 13.0, p.y - 14.0, -sd * 150.0, -560.0, dm * SCYTHE_K, "scythe")
			b.sd = sd
			b.pierce = true
			b.life = SCYTHE_REACH / 560.0
			b.max_life = b.life
		return
	var n := 6 if t >= 2 else 5
	var wob := 0.05 if vol % 2 == 1 else -0.05
	if g.shear2 and t >= 3 and not demo: shear_fans.append({"t0": _now(), "x": p.x, "y": p.y - 30.0, "wob": wob})   # off the hull (Muse/ChatGPT review)
	for k in n:
		var a := (float(k) / float(n - 1) - 0.5) * 1.15 + wob
		var b = _bolt(p.x + a * 12.0, p.y - 8.0, sin(a) * 720.0, -cos(a) * 720.0, dm / n, "shear")
		# each blade starts its spin at its own angle (Pat note58): fixed from the volley and its place, so runs repeat
		b.ph = fposmod(vol * 2.399 + k * 1.913, TAU)
		b.x0 = b.x
		b.y0 = b.y
		b.life = SHEAR_RANGE / 720.0

func _shear_fall(s) -> float:
	return 1.6 - 1.2 * clampf(Vector2(s.x - s.x0, s.y - s.y0).length() / SHEAR_RANGE, 0.0, 1.0)

# SHEAR's close kills pay more (HTML pointBlank): the reach stretches to 100 and the pay is half again.
# game.gd's damage() asks here; every other gun gets the plain numbers it already had.
func pb(dist: float) -> float:
	if idx != 3:
		return 2.0 if dist < 48.0 else (1.5 if dist < 80.0 else 1.0)
	if dist >= 100.0:
		return 1.0
	return (2.0 if dist < 48.0 else 1.5) * 1.5

# PEARL (HTML spireGuns + 06c7-spire.js): pearl darts open; on Focus every full shell plate lifts off as a
# gun drone into a V ahead of the nose and fires from there, half of them each volley. More drones, more
# damage (x0.8 of a volley with none ready, up to x1.4 with all ten). The ten shell plates are the HTML's
# grouping of the 36 slots (06c6-spire-plates.js); a plate is full when every slot in it is seated.
const SP_LAUNCH := 0.4
const SP_BACK := 0.34
const SP_STAG := 0.05
const SP_LIFT := 3.0
const SP_SPLIT := 0.28
const SP_R := 4.5
const SP_PLATE := [0, 1, 0, 1, 0, 1, 2, 3, 2, 3, 2, 3, 8, 9, 8, 9, 8, 9, 4, 5, 4, 5, 4, 5, 4, 5, 6, 7, 6, 7, 6, 7, 6, 7, 6, 7]
const SP_PC := [[3.5, -26.29], [-4.1, -26.7], [10.02, -11.41], [-10.62, -11.24], [12.6, -0.78],
	[-13.17, -0.84], [22.59, 12.79], [-23.38, 12.74], [5.77, 11.81], [-6.23, 11.74]]
const SP_SLOT := [[3.33, -56.0], [-3.33, -56.0], [16.66, -51.5], [-16.66, -51.5], [29.34, -47.5],
	[-29.34, -47.5], [42.0, -44.0], [-42.0, -44.0], [54.66, -40.5], [-54.66, -40.5]]
const SHIP_S := 1.15
var sp_u := [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0]      # 0 home, 1 flying as a drone
var sp_wait := [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
var sp_back := [false, false, false, false, false, false, false, false, false, false]
var sp_was_out := false
var sp_fx: Array = []           # drones knocked off, tumbling away {x, y, vx, vy, rot, vr, t, life}

func _sp_slots(q: int) -> Array:
	var out := []
	for p in 36:
		if SP_PLATE[p] != q:
			continue
		var ri := 0 if p < 6 else (1 if p < 18 else 2)
		out.append([ri, p - [0, 6, 18][ri]])
	return out

func sp_full(q: int) -> bool:
	for sl in _sp_slots(q):
		var gg = g.rings[sl[0]][sl[1]]
		if gg == null or gg.fly > 0.0:
			return false
	return true

func sp_ready(q: int) -> bool:
	return idx == 4 and sp_u[q] >= 1.0 and not sp_back[q]

func _sp_ease(u: float) -> float:
	return u * u * (3.0 - 2.0 * u)

# where drone q sits, as an offset from the ship; drone=false while its plate is only lifting off the hull
func _sp_pose(q: int) -> Dictionary:
	var pc: Array = SP_PC[q]
	var l := maxf(1.0, Vector2(pc[0], pc[1]).length())
	var ux: float = pc[0] / l
	var uy: float = pc[1] / l
	if sp_u[q] < SP_SPLIT:
		var lift := SP_LIFT * _sp_ease(sp_u[q] / SP_SPLIT)
		return {"drone": false, "x": ux * lift, "y": uy * lift}
	var v := _sp_ease((sp_u[q] - SP_SPLIT) / (1.0 - SP_SPLIT))
	var x0: float = pc[0] + ux * SP_LIFT
	var y0: float = pc[1] + uy * SP_LIFT
	var sl := _sp_slot_off(q)
	return {"drone": true, "x": x0 + (sl.x - x0) * v, "y": y0 + (sl.y - y0) * v}

# Pat note78 (Dec 20, #17 agreed by Muse and ChatGPT): PEARL's Focus widens. The groups that are out take the V's slots
# by rank on their own side, outermost-useful first (pairs ±29, ±54, ±42, ±16, ±3), so two groups flank the centre
# shot rather than bunching at the nose; with all ten out the V is exactly as before. Sticky: a group keeps its slot
# until it goes home or is knocked off; when a slot frees, the groups behind it move up, easing over 0.25 s from where
# they are (never a jump). Each group stays on its own side. Launch, return, stagger, firing, damage, SP_R and the
# knock-off are unchanged. --nopearlrank: every group to its own fixed slot as before.
const SP_ORDER := [2, 4, 3, 1, 0]      # slot pairs, outermost-useful first
var sp_slot := [-1, -1, -1, -1, -1, -1, -1, -1, -1, -1]
var sp_from := [Vector2.ZERO, Vector2.ZERO, Vector2.ZERO, Vector2.ZERO, Vector2.ZERO, Vector2.ZERO, Vector2.ZERO, Vector2.ZERO, Vector2.ZERO, Vector2.ZERO]
var sp_rt := [1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0]
const SP_RETARGET := 0.25

func _sp_slot_off(q: int) -> Vector2:
	var k: int = q if not g.pearl_rank or sp_slot[q] < 0 else sp_slot[q]
	var to := Vector2(SP_SLOT[k][0], SP_SLOT[k][1])
	if g.pearl_rank and sp_rt[q] < 1.0:
		return sp_from[q].lerp(to, _sp_ease(sp_rt[q]))
	return to

# the visual scale at the slot a group is at or heading for: the centre pair's slots sit 7.7 apart (ChatGPT: key it
# on the destination slot, not the group)
func sp_slot_scale(q: int) -> float:
	var k: int = q if not g.pearl_rank or sp_slot[q] < 0 else sp_slot[q]
	var to := 0.72 if k < 2 else 1.0
	if g.pearl_rank and sp_rt[q] < 1.0:
		var fr := 0.72 if absf(sp_from[q].x) < 8.0 else 1.0
		return lerpf(fr, to, _sp_ease(sp_rt[q]))
	return to

func _sp_assign(dt: float) -> void:
	for q in 10:
		if sp_rt[q] < 1.0: sp_rt[q] = minf(1.0, sp_rt[q] + dt / SP_RETARGET)
		if sp_u[q] <= 0.0 and sp_slot[q] >= 0:
			sp_slot[q] = -1   # home or knocked off: its slot frees
			sp_rt[q] = 1.0
	for side in 2:   # 0: right (even groups, even slots), 1: left
		var out: Array = []
		for q in range(side, 10, 2):
			if sp_u[q] > 0.0: out.append(q)
		# rank: groups already holding a slot keep their order; new ones join at the end in group order
		var held: Array = out.filter(func(q): return sp_slot[q] >= 0)
		held.sort_custom(func(a, b): return SP_ORDER.find(sp_slot[a] >> 1) < SP_ORDER.find(sp_slot[b] >> 1))
		var fresh: Array = out.filter(func(q): return sp_slot[q] < 0)
		var ranked: Array = held + fresh
		for i in ranked.size():
			var q: int = ranked[i]
			var want: int = SP_ORDER[i] * 2 + side
			if sp_slot[q] == want: continue
			if sp_slot[q] >= 0 and sp_u[q] >= SP_SPLIT:
				sp_from[q] = _sp_slot_off(q)   # move up from where it is now
				sp_rt[q] = 0.0
			sp_slot[q] = want

func sp_drone_at(q: int) -> Vector2:
	var s := _sp_pose(q)
	return Vector2(g.pos.x + s.x * SHIP_S, g.pos.y + s.y * SHIP_S)

func _spire_tick(dt: float) -> void:
	if idx != 4:
		if sp_was_out:
			for q in 10:
				sp_u[q] = 0.0
				sp_wait[q] = 0.0
				sp_slot[q] = -1
				sp_rt[q] = 1.0
		sp_was_out = false
		sp_fx.clear()
		return
	var want: bool = g.focus and g.alive
	var out := false
	for q in 10:
		if not sp_full(q):
			sp_u[q] = 0.0
			sp_wait[q] = 0.0
			sp_back[q] = false
			continue
		if want:
			sp_back[q] = false
			if sp_u[q] == 0.0 and sp_wait[q] < (q >> 1) * SP_STAG:
				sp_wait[q] += dt
				continue
			sp_u[q] = minf(1.0, sp_u[q] + dt / SP_LAUNCH)
		elif sp_u[q] > 0.0:
			sp_back[q] = true
			sp_wait[q] = 0.0
			sp_u[q] = maxf(0.0, sp_u[q] - dt / SP_BACK)
		else:
			sp_wait[q] = 0.0
		if sp_u[q] > 0.0:
			out = true
	sp_was_out = out
	_sp_assign(dt)
	var keep := []
	for e in sp_fx:
		e.t += dt
		e.x += e.vx * dt
		e.y += e.vy * dt
		e.vy += 220.0 * dt
		e.rot += e.vr * dt
		if e.t < e.life:
			keep.append(e)
	sp_fx = keep

# a red dart that touches a flying drone knocks it off: its outermost plate breaks, the drone tumbles away
# and that plate stays home until it is whole again (HTML spHit). game.gd asks before a dart breaks a plate.
func drone_hit(b) -> bool:
	if idx != 4:
		return false
	for q in 10:
		if sp_u[q] < SP_SPLIT:
			continue
		var at := sp_drone_at(q)
		var r = SP_R * SHIP_S + b.r
		if Vector2(b.x - at.x, b.y - at.y).length_squared() < r * r:
			_sp_knock(q, at)
			return true
	return false

func _sp_knock(q: int, at: Vector2) -> void:
	var sl := _sp_slots(q)
	var pick = null
	for k in range(sl.size() - 1, -1, -1):
		if g.rings[sl[k][0]][sl[k][1]] != null:
			pick = sl[k]
			break
	if pick == null:
		return
	g.break_plate(pick[0], pick[1])
	sp_fx.append({"x": at.x, "y": at.y, "vx": (-1.0 if q % 2 == 1 else 1.0) * (60.0 + g.fxr.randf() * 40.0),
		"vy": -60.0, "rot": 0.0, "vr": (-1.0 if q % 2 == 1 else 1.0) * 9.0, "t": 0.0, "life": 0.6})
	sp_u[q] = 0.0
	sp_wait[q] = 0.0
	g.spark(at.x, at.y, 4, Color8(0xff, 0xd0, 0xd0), 140.0)
	g.part(at.x, at.y, 0.0, 0.0, 0.14, 9.0, "bloom", Color.WHITE)

func _pearl_shot(x: float, y: float, a: float, dmg: float, big: bool) -> void:
	var b = _bolt(x, y, sin(a) * 800.0, -cos(a) * 800.0, dmg, "pearl")
	b.big = big

func _pearl(p: Vector2, t: int) -> void:
	var dm := _dm(t)
	if dm <= 0.0:
		return
	if g.focus:
		var ready := []
		for q in 10:
			if sp_ready(q):
				ready.append(q)
		if not ready.is_empty():
			var fire_list := []
			for q in ready:
				if ((q >> 1) + q + vol) % 2 == 0:
					fire_list.append(q)
			if fire_list.is_empty():
				fire_list = ready
			var each: float = dm * (0.8 + 0.06 * ready.size()) / fire_list.size()
			for q in fire_list:
				var at := sp_drone_at(q)
				sp_fire_t[q] = _now()
				_pearl_shot(at.x, at.y - 8.0, 0.0, each, false)
			return
	if t >= 1:
		for sd in [-1.0, 1.0]:
			_pearl_shot(p.x + sd * 8.0, p.y - 12.0, 0.0, 0.5, false)
	if t >= 2 and vol % 2 == 0:
		for sd in [-1.0, 1.0]:
			_pearl_shot(p.x + sd * 15.0, p.y - 2.0, sd * 0.06, 0.5, false)
	if t >= 3 and vol % 2 == 1:
		_pearl_shot(p.x, p.y - 26.0, 0.0, 1.6, true)

# LEECH (HTML leechGuns + leechFrenzy, Dec 15): no plate tiers and no stored meter. Between grafts only the
# twin base shot; a graft opens a frenzy window (1.0 s, half again in Focus), each new graft refreshes it and
# deepens it to depth 3. Signature damage x2.5 / x3.25 / x4 on the 1.5 mid-tier budget, fired every other
# volley at double damage. On lapse the depth steps down one with a 0.5 s tail. Focus is the siphon: pink
# seeds within 45 curve in toward the heart (red never), and the frenzy shapes fire tighter at 0.6x.
var leech_depth := 0
var leech_t := 0.0
const SIPHON_R := 45.0
const SIPHON_PULL := 160.0
const FRENZY_WINDOW := 1.0
var sip_spark_cd := 0.0

func on_graft(x: float, y: float) -> void:
	if idx != 5 or not g.alive or demo:
		return
	g.hollow_pulse = 1.0   # The Hollow's edge ripples on a real graft (looks only)
	var was := leech_depth
	leech_depth = mini(3, leech_depth + 1) if leech_t > 0.0 else 1
	leech_t = FRENZY_WINDOW * (1.5 if g.focus else 1.0)
	# soft globes arc from the grafted seed into the muzzles, pink fading to violet
	var n := 4 if leech_depth >= 3 else 3
	for i in n:
		var sd := 1.0 if i % 2 == 1 else -1.0
		var q = g._part_r(x, y, 0.0, 0.0, 0.35, 11.0 + leech_depth * 2.0, "leechmote", ramp())
		q.sx = x
		q.sy = y
		q.sd = sd
		q.ph = i * 1.7
	if leech_depth > was:
		for sd in [-1.0, 1.0]:
			g.part(g.pos.x + sd * 9.0, g.pos.y - 46.0, 0.0, 0.0, 0.12, 6.0 + leech_depth * 2.0, "bloom", Color.WHITE)
			if leech_depth >= 3:
				var q2 = g._part_r(g.pos.x + sd * 9.0, g.pos.y - 46.0, 0.0, 0.0, 0.12, 10.0, "bloom", ramp())
				q2.col = ramp()[1]
				q2.wait = 0.06

func _leech_tick(dt: float) -> void:
	sip_spark_cd = maxf(0.0, sip_spark_cd - dt)
	if idx != 5 or not g.alive:
		leech_depth = 0
		leech_t = 0.0
		return
	if leech_t > 0.0 and (demo or not g.carrying()):      # HOLLOW has no plate levels: its frenzy clock waits instead
		leech_t -= dt
		if leech_t <= 0.0:
			leech_depth -= 1
			leech_t = 0.5 if leech_depth > 0 else 0.0

func _leech(p: Vector2) -> void:
	var d := leech_depth
	if d == 0 or vol % 2 == 1:
		return
	var budget := 2.0 * 1.5 * (2.5 if d == 1 else (3.25 if d == 2 else 4.0)) * (0.6 if g.focus else 1.0)
	var fk := 0.6 if g.focus else 1.0
	var hot := d >= 3
	var share := 0.17 if d >= 3 else (0.21 if d >= 2 else 0.25)
	for sd in [-1.0, 1.0]:
		var b = _bolt(p.x + sd * 15.0 * fk, p.y - 6.0, sd * 90.0 * fk, -880.0, budget * share, "leech")
		b.sd = sd
		b.ph = sd * 1.7
		b.x0 = b.x
		b.depth = d
		b.focus_flag = g.focus
		b.lk = 0.55 if g.focus else leech_open_k
		b.hot = hot
	var braid = _bolt(p.x, p.y - 18.0, 0.0, -920.0, budget * share * 2.0, "leech")
	braid.sd = 0.0
	braid.ph = 0.0
	braid.x0 = p.x
	braid.braid = true
	braid.depth = d
	braid.focus_flag = g.focus
	braid.hot = hot
	if d >= 2:
		for sd in [-1.0, 1.0]:
			var b2 = _bolt(p.x + sd * 20.0 * fk, p.y - 2.0, sd * 190.0 * fk, -840.0, budget * 0.08, "leech")
			b2.sd = sd
			b2.ph = sd * 2.6
			b2.x0 = b2.x
			b2.depth = d
			b2.focus_flag = g.focus
			b2.lk = 0.55 if g.focus else leech_open_k
			b2.hot = hot
	if d >= 3:
		var maw = _bolt(p.x, p.y - 24.0, 0.0, -980.0, budget * 0.16, "leechmaw")
		maw.depth = d
		maw.hot = true

# the siphon bends pink seeds in (HTML updateEnemyBullets): a bend, not a snap, speed capped at the seed's
# own; inside the graze ring it is left alone, it is being grafted. Core contact stays lethal.
func siphon(dt: float) -> void:
	if idx != 5 or not g.focus or not g.alive or demo:
		return
	for b in g.shots:
		if b.red:
			continue
		var dv := Vector2(g.pos.x - b.x, g.pos.y - b.y)
		var d := dv.length()
		if d >= SIPHON_R or d <= g.GRAZE_R:
			continue
		if b.sip_spd <= 0.0:
			b.sip_spd = maxf(1.0, Vector2(b.vx, b.vy).length())
		b.vx += dv.x / d * SIPHON_PULL * dt
		b.vy += dv.y / d * SIPHON_PULL * dt
		var sp := Vector2(b.vx, b.vy).length()
		if sp > b.sip_spd:
			b.vx *= b.sip_spd / sp
			b.vy *= b.sip_spd / sp
		if sip_spark_cd <= 0.0:
			sip_spark_cd = 0.06
			g.spark(b.x, b.y, 2, ramp()[1], 90.0)

# ---------------------------------------------------------------- tick and hits

func tick(dt: float) -> void:
	muzzle_age += dt
	if idx == 0 and g.spread2: _spread_tick(dt)
	_update_lock(dt)
	_spire_tick(dt)
	_leech_tick(dt)
	if g.leech_pin >= 0 and idx == 5:
		leech_depth = g.leech_pin
		leech_t = 1.0
	pk_flash = maxf(0.0, pk_flash - dt)
	var keep := []
	for r in pk_rings:
		r.t += dt
		r.y -= PK_RISE * dt
		if r.t < PK_RING and r.y > -20.0:
			keep.append(r)
	pk_rings = keep

# the foe a shot strikes: the first box it touches, except that a live part wins over the body it overlaps,
# so armour never swallows shots meant for the weak point in front of it (HTML shotTarget). The vault
# (thru) is scratched and the shot flies on over it, as before.
func _shot_target(x: float, y: float, pad: float):
	var first = null
	for f in g.foes:
		if f.dead or f.gone or f.y < -20.0:
			continue
		if not g.hits(f, x, y, pad):
			continue
		if f.thru:
			if f.hit_at.is_valid():
				f.hit_at.call(f, x, y, 0.0)
			continue
		if first == null:
			first = f
			if f.parent != null:
				return f
		elif f.parent != null and first.parent == null:
			return f
	return first

func _land(s, f, dmg: float, big: bool) -> void:
	if not demo:
		g.sfx.play("sx_enemy_hit", 0.55, 0.1, 1.0, 55)
	if f.hit_at.is_valid():
		f.hit_at.call(f, s.x, s.y, dmg)
	g.damage(f, dmg)
	if s.kind == "lock":
		seek_hit += 1
		seek_dmg += dmg
		seek_flight += s.age
		# a hunter's bite: a small inward violet-white puncture, not a splash
		if not demo and hunter_bites.size() < 40: hunter_bites.append({"x": s.x, "y": s.y, "a": atan2(s.vy, s.vx), "t0": _now(), "big": s.role == 2})
		return
	if idx == 0 and g.spread2 and (s.kind == "wing" or s.kind == "lance"):
		_spread_spray(s)   # a short plasma spray where it strikes, no ring (Plumage Pressure, #17)
		if g.lit_hits and g.menus.hit_light and g.hit_lights.size() < 12: g.hit_lights.append([s.x, s.y, _now(), ramp()[1], big])   # the hull still lights where it lands (note 24)
		return
	if _ribbons_enabled() and s.kind in ["leech", "leechmaw"]:
		ribbon_fx.note_hit(s, self, _now())   # the thread snaps free and recoils (looks only)
	elif _filaments_enabled() and not demo and s.kind in ["leech", "leechmaw"]:   # Pat note82: the twin base shot stays standard
		filament_fx.note_hit(s, _now())
	g.splash(s.x, s.y, s.vx, s.vy, ramp(), big)

# piercing shots (the TALON spear, the SHEAR scythes): through everything they can hurt, once each, along
# their whole length; a shielded foe (invuln) stops them (HTML spearHits, scytheHits)
func _pierce_hits(s) -> void:
	var wide = s.kind == "scythe"
	var pts := [Vector2(s.x, s.y)]
	if wide:
		pts.append(Vector2(s.x - 7.0, s.y + 3.0))
		pts.append(Vector2(s.x + 7.0, s.y + 3.0))
	else:
		pts.append(Vector2(s.x, s.y + 9.0))
		pts.append(Vector2(s.x, s.y + 18.0))
	for f in g.foes:
		if f.dead or f.gone or f.y < -20.0 or s.done.has(f):
			continue
		var touched := false
		for pt in pts:
			if g.hits(f, pt.x, pt.y, 4.0 if wide else 3.0):
				touched = true
				break
		if not touched:
			continue
		if f.thru:
			if f.hit_at.is_valid():
				f.hit_at.call(f, s.x, s.y, 0.0)
			continue
		if f.invuln:
			s.dead = true
			g.spark(s.x, s.y, 3, ramp()[1], 80.0)
			return
		s.done.append(f)
		_land(s, f, s.dmg, true)
		_spear_strike(s, f)

func tick_bolts(dt: float) -> void:
	var keep: Array = []
	for s in g.bolts:
		s.age += dt
		if s.kind == "lock":
			_steer_lock(s, dt)
		elif s.kind == "leech":
			var amp := 6.0 if s.braid else (3.0 if s.focus_flag else 8.0)
			s.x = s.x0 + s.vx * s.age * s.lk + sin(s.age * 11.0 + s.ph) * amp * minf(1.0, s.age * 5.0)
			if s.braid and s.depth >= 2:
				s.spk -= dt
				if s.spk <= 0.0:
					s.spk = 0.09
					g.part(s.x + g.fxr.randf_range(-3.0, 3.0), s.y + 6.0, g.fxr.randf_range(-30.0, 30.0), 90.0,
						0.14, 2.0, "spark", Color.WHITE if s.depth >= 3 else ramp()[1])
		elif s.kind == "shear" or s.kind == "scythe":
			s.life -= dt
			if s.life <= 0.0:
				s.dead = true
			if g.gun_fx:   # the blades' afterimage (drawn only; contact stays at the blade, _pierce_hits)
				s.trail.push_front(Vector2(s.x, s.y))
				if s.trail.size() > 5: s.trail.pop_back()
		if s.kind != "leech":
			s.x += s.vx * dt
		s.y += s.vy * dt
		if s.dead:
			continue
		if s.pierce:
			_pierce_hits(s)
		else:
			var f = _shot_target(s.x, s.y, 2.0)
			if f == null and s.kind == "lock":
				# a hunter lunges ~15 px a frame, more than a small weak point is wide: test back along this frame's path
				# too, so it can't step over the part it is aiming at (the Focus misses were all such fly-bys, #17)
				var back := Vector2(s.vx, s.vy) * dt
				for q in [0.33, 0.67]:
					f = _shot_target(s.x - back.x * q, s.y - back.y * q, 2.0)
					if f != null: break
			if f == null and s.kind == "shear" and g.shear2_hit:
				# the crescent as drawn this frame (ChatGPT/Muse review): its cutting edge and both horn tips, turned with
				# its spin, here and half a frame back along its path; still one strike per blade
				var R: float = [17.0, 17.0, 19.0, 23.0][clampi(s.tr, 0, 3)] * 0.44
				var spin: float = s.age * 14.0 * (1.0 if s.vx >= 0.0 else -1.0) + s.ph   # own start angle and turn by side (Pat note58)
				var back := Vector2(s.vx, s.vy) * dt * 0.5
				for q in [Vector2(-R * 0.9, 0), Vector2(cos(1.1), sin(1.1)) * R * 0.8, Vector2(cos(-1.1), sin(-1.1)) * R * 0.8]:
					var o: Vector2 = q.rotated(spin)
					for bk in [Vector2.ZERO, back]:
						f = _shot_target(s.x + o.x - bk.x, s.y + o.y - bk.y, 1.5)
						if f != null: break
					if f != null: break
			if f != null:
				var dmg: float = s.dmg * (_shear_fall(s) if s.kind == "shear" else 1.0)
				_land(s, f, dmg, s.kind == "lance" or s.dmg >= 1.5 or (s.kind == "main" and g.fxr.randf() < 0.5))
				s.dead = true
		if not s.dead and s.y > -20.0 and s.y < g.H + 20.0 and s.x > -g.PAN - 20.0 and s.x < g.W + g.PAN + 20.0:
			keep.append(s)
	g.bolts.assign(keep)

# ---------------------------------------------------------------- drawing
# One recipe for every gun (HTML 19-draw-shots.js): a soft glow in the gun's colour, a tapered sheath along
# the flight, and a crisp core. Drawn with the player's shots, under the enemy bullets, so enemy fire stays
# the brightest thing on screen. k is the HTML shotK: 2 on the hunter ship, half again in Focus.

func _k() -> float:
	return 2.0 * (1.5 if g.focus else 1.0)

func _line(a: Vector2, b: Vector2, w: float, col: Color) -> void:
	g.draw_line(a, b, col, w)

func _straight(s, r: Array, tail: float, wide: float) -> void:
	if g.energy_on:
		# the energy overhaul (Pat Dec 19 18:23 "Make it normal"): the same baked bolt as the main shot, sized by the
		# old sheath's width and tail so each gun keeps its weight
		var bw := int(round(6.5 * wide)) + (1 if s.fk else 0)
		g.energy.draw_bolt(s, r, bw, int(round(tail + 8.0)))
		return
	var v := Vector2(s.vx, s.vy)
	var u := v.normalized() if v.length() > 0.01 else Vector2(0, -1)
	var c := Vector2(s.x, s.y)
	var k := _k() * wide
	# the sheath, leaning with the flight (HTML wpnSheath)
	var hk: float = g.fx_halo
	g.glow(c + u * 2.0, 6.0 * k * hk, Color(r[2], 0.32 * hk))
	_line(c + u * 8.0, c - u * tail, 2.3 * k * (0.5 + 0.5 * hk), Color(r[3], 0.22 * hk))
	_line(c + u * 7.0, c - u * tail * 0.55, 1.75 * k, Color(r[2], 0.3 * (0.5 + 0.5 * hk)))
	_line(c - u * tail * 0.8, c + u * 3.0, 1.4 * k, r[4])
	_line(c - u * tail * 0.5, c + u * 5.0, 1.15 * k, r[3])
	_line(c - u * tail * 0.27, c + u * 6.0, 0.8 * k, r[2])
	_line(c - u * tail * 0.1, c + u * 7.0, 0.5 * k, r[1])
	_line(c + u * 2.0, c + u * 7.0, 0.35 * k, r[0])

func draw_bolts() -> void:
	var r := ramp()
	if g.talon_fx: _find_spear_ahead()
	# the beam is drawn only while Focus is held: the frame it lets go, the spears still in flight show as themselves
	# (Muse review: the beam breaks the frame Focus releases)
	if g.talon_beam and g.focus: _draw_beams(r)
	else:
		beam_curves.clear()
		t3_was = false
		beam_was = false
	if g.talon_r2: _draw_surges(r)
	if g.talon_r2:
		_tier_watch(r)
		_draw_tier_burst(r)
	if not hunter_bites.is_empty(): _draw_hunter_bites(WPN[2].ramp)
	if g.shear2 and idx == 3:
		var sr: Array = WPN[3].ramp
		_draw_sword(sr)
		_draw_sword_seams(sr)
		_draw_shear_fans(sr)
	for s in g.bolts:
		var c := Vector2(s.x, s.y)
		match s.kind:
			"main":
				# --talonr2 (Pat note46): under the TALON beam the twin base shot is not drawn, so the beam reads as one shot
				if g.talon_r2 and g.talon_beam and g.focus and s.tw and s.fk and tier() >= 1: continue
				if g.shear2 and idx == 3 and g.focus and s.fk and tier() >= 1 and absf(s.y - (g.pos.y - SWORD_BASE)) < _sword_len(tier()) + 8.0: continue   # under the sword
				# bigger and brighter (Pat note16 Dec 19: "player shots feel small and a non visual spectacle")
				if g.energy_on: g.energy.draw_main(s, r)
				else:
					_straight(s, r, 38.0 if g.focus else 32.0, 1.55)
					g.draw_circle(c + Vector2(0, -6), 1.6, r[0])
			"wing", "talon", "pearl":
				if s.kind == "wing" and idx == 0 and g.spread2:
					_draw_spread(s, r)
					continue
				if g.talon_fx and s.kind == "talon":
					_draw_talon_fx(s, r)
					continue
				if s.kind == "pearl" and g.pearl2:
					_draw_pearl_seed(s)
					continue
				_straight(s, r, 28.0, 1.35 if s.kind == "pearl" and s.big else 1.0)
				if s.kind == "pearl":
					g.draw_circle(c, 2.6 if s.big else 1.9, r[0])
					g.draw_circle(c, 1.4 if s.big else 1.0, Color.WHITE)
			"lance", "spear":
				if s.kind == "lance" and idx == 0 and g.spread2:
					_draw_spread(s, r)
					continue
				if g.talon_fx and s.tw:   # TALON's own lance and spear only (SPREAD fires a lance too)
					if s.kind == "spear": _draw_spear_fx(s, r)
					else: _draw_lance_fx(s, r)
					continue
				_straight(s, r, 30.0, 1.45 if s.kind == "spear" else 1.2)
				if s.kind == "spear":
					# the slow two-strand helix round the spear (HTML 06c9-pike.js), gold on the charged one
					var coil = Color8(0xff, 0xd7, 0x8a) if s.charged else r[1]
					for sd in [-1.0, 1.0]:
						var pts := PackedVector2Array()
						for j in 13:
							var dist := j * 2.5
							pts.append(Vector2(s.x + sd * sin(s.age * 6.0 - dist * TAU / 26.0) * 3.4, s.y - 6.0 + dist))
						g.draw_polyline(pts, Color(coil, 0.85), 1.2)
			"lock":
				_draw_hunter(s, r)
			"shear", "scythe":
				if g.shear2:
					if s.kind == "shear": _draw_sickle2(s, r)
					continue   # the scythes are drawn as the sword (_draw_sword) while shear2 is on
				if g.gun_fx:
					if s.kind == "scythe": _draw_scythe_blade(s, r)
					else: _draw_sickle(s, r)
					continue
				var v2 := Vector2(s.vx, s.vy).normalized()
				var n2 := Vector2(-v2.y, v2.x)
				var fade := 1.0
				if s.kind == "scythe" and s.max_life > 0.0:
					fade = clampf(s.life / s.max_life, 0.0, 1.0)
				g.glow(c, 8.0, Color(r[2], 0.3 * fade))
				var wdt := 9.0 if s.kind == "scythe" else 5.5
				var spin = s.age * 22.0 * (1.0 if s.sd >= 0.0 else -1.0)
				for sd in [-1.0, 1.0]:
					var a = spin + (0.0 if sd > 0.0 else PI)
					var tip := c + Vector2(cos(a), sin(a)) * wdt
					if g.energy_on: g.energy.line(c, tip, 1.8, r, fade)
					else:
						_line(c, tip, 2.0, Color(r[2], fade))
						_line(c, c + (tip - c) * 0.6, 1.2, Color(r[0], fade))
				_line(c - v2 * 8.0, c + v2 * 3.0, 1.4, Color(r[3], 0.6 * fade))
				g.draw_circle(c, 1.6, Color(r[0], fade))
			"leech", "leechmaw":
				_draw_leech(s, r)
	if _ribbons_enabled():
		ribbon_fx.draw_all(g, self, _now(), _pn(), g.menus.flash_k() if g.menus != null else 1.0)
		g.draw_set_transform(_pn())
	elif _filaments_enabled():
		filament_fx.draw_hits(g, _now(), _pn(), g.menus.flash_k() if g.menus != null else 1.0)
	_draw_pk()
	if g.talon_fx: _draw_strikes()
	if g.talon_gem: _draw_halos()
	if g.gun_fx: _draw_sword_glints(r)
	_draw_drones()
	if g.tier_hud:
		var txt := "%s  plates %d  tier %d%s%s" % [WPN[idx].name, g.plate_count(), tier(), "  FOCUS" if g.focus else "", "  NEW" if (g.gun_fx or g.talon_fx) else "  TODAY"]
		g.draw_string(ThemeDB.fallback_font, Vector2(g.pan + 6.0, g.H - 8.0), txt, HORIZONTAL_ALIGNMENT_LEFT, -1, 10, Color(1, 1, 1, 0.9))

func _draw_filament(s) -> void:
	var fk: float = g.menus.flash_k() if g.menus != null else 1.0
	# Same world transform as the current Hollow shot renderer. True head point is s.x/s.y.
	var mantle_open: bool = g.focus and g.hollow != null and g.hollow.openness > 0.1 and not demo
	filament_fx.draw_shot(g, s, _pn(), mantle_open, fk)

func _draw_leech(s, r: Array) -> void:
	if _ribbons_enabled(): return   # drawn together, lane by lane, after the shots (ribbon_fx.draw_all)
	if _filaments_enabled():
		_draw_filament(s)
		return
	if g.leech2:
		_draw_devour(s, r)
		return
	var c := Vector2(s.x, s.y)
	var apex: bool = s.kind == "leechmaw" or s.depth >= 3
	g.glow(c + Vector2(0, -4), 12.0 if apex else 9.0, Color(r[2], 0.4 if apex else 0.3))
	if s.braid:
		# the entwining double helix (HTML drawWpnShot): crossings every 10, a full turn every 20
		var length := 52.0 if s.depth >= 3 else (46.0 if s.depth == 2 else 40.0)
		var amp := 6.0 if s.depth >= 3 else (4.5 if s.depth == 2 else 3.0)
		for front_pass in [false, true]:
			for sd in [-1.0, 1.0]:
				var dist := 0.0
				while dist < length - 2.0:
					var th = s.age * 14.0 + s.ph - dist * TAU / 20.0
					var th2 = s.age * 14.0 + s.ph - (dist + 2.0) * TAU / 20.0
					if (sd * cos(th) > 0.0) == front_pass:
						var taper := 1.0 - dist / length * 0.65
						var col := Color(r[1], 0.95) if front_pass and s.depth >= 2 else Color(r[2], 0.9 if front_pass else 0.5)
						col.a *= 0.35 + 0.65 * taper
						_line(Vector2(s.x + sd * amp * sin(th) * (1.0 - dist / length * 0.55), s.y - 4.0 + dist),
							Vector2(s.x + sd * amp * sin(th2) * (1.0 - (dist + 2.0) / length * 0.55), s.y - 2.0 + dist),
							((1.7 if front_pass else 1.4) + (0.3 if s.depth >= 2 else 0.0)) * taper + 0.4, col)
						if front_pass and g.energy_on and taper > 0.55:
							_line(Vector2(s.x + sd * amp * sin(th) * (1.0 - dist / length * 0.55), s.y - 4.0 + dist),
								Vector2(s.x + sd * amp * sin(th2) * (1.0 - (dist + 2.0) / length * 0.55), s.y - 2.0 + dist), 0.8, Color(r[0], col.a))
					dist += 2.0
		g.draw_circle(c + Vector2(0, -4), 1.8, r[0])
		return
	var tail := 34.0 if apex else 24.0
	# centreline head to tail, following the wave
	var pts := PackedVector2Array()
	for j in 6:
		var u2 := j / 5.0
		pts.append(Vector2(s.x + sin(s.age * 11.0 + s.ph - u2 * 2.6) * 3.0 * (1.0 - u2 * 0.6), s.y - 4.0 + u2 * tail))
	if g.energy_on: g.energy.poly(pts, 2.0 if apex else 1.5, r, 0.8)
	else:
		g.draw_polyline(pts, Color(r[3], 0.32), 3.4 if apex else 2.4)
		g.draw_polyline(pts, Color(r[2], 0.35), 2.0 if apex else 1.4)
	# the fang core
	var wdt := 3.2 if apex else 2.4
	g.draw_colored_polygon(PackedVector2Array([c + Vector2(0, -9), c + Vector2(wdt, 2), c + Vector2(0, -1), c + Vector2(-wdt, 2)]), r[1])
	g.draw_circle(c + Vector2(0, -4), 1.5, r[0])

func _draw_pk() -> void:
	if g.talon_fx:
		_draw_spear_charge()
		return
	for ring in pk_rings:
		var u: float = ring.t / PK_RING
		var a := (1.0 - u) * (1.0 - u)
		var rx := 4.0 + u * 9.0
		var ry := 1.4 + u * 2.4
		g.glow(Vector2(ring.x, ring.y), rx + 3.0, Color(1.0, 0.78, 0.35, 0.35 * a))
		var rc := _ring_cols()
		for i in 28:
			var an := i / 28.0 * TAU
			var front := sin(an) > 0.0
			var pt := Vector2(ring.x + cos(an) * rx, ring.y + sin(an) * ry)
			g.draw_rect(Rect2(pt.x - 0.5, pt.y - 0.5, 1, 1), Color(rc[0] if front else rc[1], a * (1.0 if front else 0.6)))
	if pk_flash > 0.0 and g.alive and idx == 1:
		var f := pk_flash / PK_FLASH
		g.glow(g.pos + Vector2(0, -26), 5.0 + f * 6.0, Color(1.0, 0.85, 0.47, 0.25 + 0.5 * f))

func _draw_drones() -> void:
	if idx != 4:
		return
	if g.pearl2:
		_draw_clasps()
		return
	var r := ramp()
	for q in 10:
		if sp_u[q] <= 0.0 or not sp_full(q):
			continue
		var pose := _sp_pose(q)
		if not pose.drone:
			continue
		var at := sp_drone_at(q)
		var form := clampf((sp_u[q] - SP_SPLIT) / 0.2, 0.0, 1.0)
		g.glow(at, 9.0, Color(r[2], 0.3 * form))
		var fl := (4.5 + sin(_now() * 38.0 + q * 1.7) * 0.8) * form
		for j in maxi(1, int(fl)):
			var u := j / maxf(1.0, fl)
			var col := Color8(0xea, 0xfc, 0xff) if u < 0.22 else (Color8(0x5a, 0xc8, 0xff) if u < 0.5 else (Color8(0x2f, 0x6b, 0xff) if u < 0.78 else Color8(0x1b, 0x2f, 0xa8)))
			g.draw_rect(Rect2(at.x - 1.0 + u, at.y + 5.0 + j, 2.0 - u * 2.0, 1), col)
		g.draw_colored_polygon(PackedVector2Array([at + Vector2(0, -7), at + Vector2(4, 3), at + Vector2(0, 1), at + Vector2(-4, 3)]), r[2])
		g.draw_colored_polygon(PackedVector2Array([at + Vector2(0, -5), at + Vector2(2.4, 2), at + Vector2(0, 0), at + Vector2(-2.4, 2)]), r[1])
		g.draw_circle(at + Vector2(0, -2), 1.4, r[0])
	for e in sp_fx:
		var a := 1.0 - pow(e.t / e.life, 2.0)
		g.draw_circle(Vector2(e.x, e.y), 3.5, Color(r[3], a))
		g.draw_circle(Vector2(e.x, e.y), 1.8, Color(r[1], a))

# the muzzle flash at the two prongs, in the gun's own colours and shape (HTML 17d-hunter.js: spike and
# splay from the WPN mz pair, growing with LEECH frenzy depth). Drawn over the hunter's own mint flash.
# origin and scale let the hangar show it on the big ship.
func draw_muzzle(origin: Vector2, sc: float = 1.0) -> void:
	if muzzle_age >= 0.066:
		return
	var r := ramp()
	_emitter_flashes(origin, sc, r)
	# one flash at the prongs, not two: in play the rig draws it at its real tips in the gun's colours (note72);
	# this fixed-place one stays for the hangar's big ship and for poses the rig doesn't flash (rolls)
	if sc == 1.0 and g.hunter != null and not g.hunter.mz_pts.is_empty(): return
	var mz: Array = gun().mz
	var extra := leech_depth if idx == 5 else 0
	var spike := int(mz[0]) + 3 + extra
	var splay := int(mz[1]) + 2 + extra
	var st := 0 if muzzle_age < 0.022 else (1 if muzzle_age < 0.044 else 2)
	var cols := [Color.WHITE, r[0], r[1], r[2], r[3]]
	for sd in [-1.0, 1.0]:
		var x = origin.x + sd * 2.0 * sc
		var y := origin.y - 49.0 * sc
		if st == 0:
			g.glow(Vector2(x, y), 7.0 * sc, Color(r[2], 0.3))
		var spk := maxi(1, [5 + spike, 3 + int(spike / 2), 1][st])
		for j in spk:
			var c: Color = cols[st] if j < [2, 1, 0][st] else cols[mini(4, 2 + st + (1 if j > spk - 2 else 0))]
			g.draw_rect(Rect2(x - sc / 2.0, y - (1 + j) * sc, sc, sc), c)
		var nn := maxi(0, [splay + 1, splay, 1][st])
		for j in range(1, nn + 1):
			g.draw_rect(Rect2(x + sd * j * sc - sc / 2.0, y - (1.0 + floor(j * 1.5)) * sc, sc, sc),
				cols[mini(4, 2 + st + (1 if j > 1 else 0))])

# the muzzle light on the add-blend glow node (Pat note72: "I dont see muzzle flash from the bullet emission points"):
# a soft burst in the gun's colours at the prongs and at every emitter this volley, white-hot for its first frames,
# so each flash reads over the shots and the hunters' own light. Drawn with the hunter light, under story cards too.
func draw_muzzle_light(node: CanvasItem) -> void:
	if muzzle_age >= 0.066 or demo or not g.alive:
		return
	var r := ramp()
	var st := 0 if muzzle_age < 0.022 else (1 if muzzle_age < 0.044 else 2)
	var fade: float = [1.0, 0.6, 0.25][st]
	var tex: Texture2D = node.soft
	# the prongs where the rig drew them this frame (bank and fold move them), else the nose
	var pts: Array = []
	if g.hunter != null and not g.hunter.mz_pts.is_empty():
		for q in g.hunter.mz_pts: pts.append(Vector3(q.x - g.pos.x, q.y - 2.0 - g.pos.y, 1.2))
	else:
		pts = [Vector3(-2.0, -49.0, 1.2), Vector3(2.0, -49.0, 1.2)]
	for f in flashes: pts.append(f)
	for f in pts:
		if Vector2(f.x, f.y).length() < 12.0: continue   # the heart stays clear of muzzle light (Pat note75)
		var c := Vector2(g.pos.x + f.x, g.pos.y + f.y)
		var rad: float = (11.0 if st == 0 else 8.0) * f.z
		node.draw_texture_rect(tex, Rect2(c.x - rad, c.y - rad, rad * 2.0, rad * 2.0), false, Color(r[2], 0.55 * fade))
		var rc: float = rad * 0.45
		node.draw_texture_rect(tex, Rect2(c.x - rc, c.y - rc, rc * 2.0, rc * 2.0), false, Color(r[0] if st == 0 else r[1], 0.9 * fade))

# a small star in the gun's colours at each emitter of this volley: hot core, cross spikes, a soft glow
func _emitter_flashes(origin: Vector2, sc: float, r: Array) -> void:
	var st := 0 if muzzle_age < 0.022 else (1 if muzzle_age < 0.044 else 2)
	for f in flashes:
		if sc == 1.0 and Vector2(f.x, f.y).length() < 12.0: continue   # heart clear zone (note75)
		var c := Vector2(round(origin.x + f.x * sc), round(origin.y + f.y * sc))
		var k: float = f.z * sc
		if st < 2: g.glow(c, (7.0 if st == 0 else 4.5) * k, Color(r[2], 0.45 if st == 0 else 0.25))
		var n := int(round([4.0, 3.0, 1.0][st] * k))
		for j in range(1, n + 1):
			var col: Color = r[mini(4, st + (1 if j > 1 else 0))]
			g.draw_rect(Rect2(c.x - 0.5, c.y - j - 0.5, 1, 1), col)
			if j <= n - 1:
				g.draw_rect(Rect2(c.x - j - 0.5, c.y - 0.5, 1, 1), Color(col, 0.85))
				g.draw_rect(Rect2(c.x + j - 0.5, c.y - 0.5, 1, 1), Color(col, 0.85))
		g.draw_rect(Rect2(c.x - 1, c.y - 1, 2, 2), Color.WHITE if st == 0 else r[1])

# the siphon's ring while it pulls (HTML 19-draw-shots.js): ultraviolet arcs at the siphon radius
func draw_siphon() -> void:
	if idx != 5 or not g.focus or not g.alive or demo:
		return
	if g.leech2 and g.hollow_on: return   # The Hollow carries the intake now (its own field and inward wakes)
	var r := ramp()
	for k in 6:
		var a0 = _now() * 2.4 + k * TAU / 6.0
		var pts := PackedVector2Array()
		for j in 5:
			var a = a0 + j * (8.0 * PI / 180.0) / 4.0
			pts.append(g.pos + Vector2(cos(a), sin(a)) * SIPHON_R)
		g.draw_polyline(pts, Color(r[2], 0.55), 1.2)


# ---------------------------------------------------------------- SHEAR look proof (#17, Pat notes 37-38; --gunfx)
# Visual only: reach, pierce, payout and contact points are unchanged. Open fire, crescent sickles with a dark inner
# curve, a hot cutting edge and a short afterimage; the tier changes the blade's structure (T1 one crescent, T2 a
# twin crescent, T3 three blades with a longer cut trail). Focus, the scythe pair as long curved blades that sweep
# in and cross, with a sword glint where they cross.
var sword_glints: Array = []        # {x, y, t0 (game time it shows), tier}

func _arc(c: Vector2, rad: float, a0: float, a1: float, w: float, col: Color) -> void:
	g.draw_arc(c, rad, a0, a1, 10, col, w)

func _blade(c: Vector2, rad: float, a0: float, span: float, w: float, r: Array, al: float) -> void:
	# one crescent: deep outer halo, dark inner curve, the coloured edge, a hot cutting line on the outside
	_arc(c, rad, a0, a0 + span, w * 2.4, Color(r[4], 0.25 * al))
	_arc(c, rad - w * 0.55, a0 + span * 0.1, a0 + span * 0.9, w * 0.9, Color(r[4].darkened(0.55), 0.85 * al))
	_arc(c, rad, a0, a0 + span, w * 1.1, Color(r[2], al))
	_arc(c, rad + w * 0.3, a0 + span * 0.15, a0 + span * 0.85, maxf(1.0, w * 0.4), Color(r[0], al))

# ---------------------------------------------------------------- tier changes (Pat note51, Dec 20)
# When plates seat or break mid-fire the gun used to snap to its new tier. Now: going up, a ring bursts at the muzzle,
# a rising chime plays, the TALON beam / SHEAR sword widen over 0.25 s and a ripple runs up the beam; going down,
# two quick flickers, sparks shed and they thin over 0.25 s, with a dull crack. Each gun keeps its own colours. Looks
# and sound only: new shots carry the new tier at once, shots in flight keep theirs. Cues are gated (0.4 s) so a tier
# that flickers between two values doesn't spam them.
const TIER_EASE := 0.25
var tier_seen := -1
var tier_from := 0
var tier_t0 := -9.0
var tier_cue_t := -9.0

func _tier_watch(r: Array) -> void:
	var t := tier()
	if tier_seen < 0 or demo or not g.alive:
		tier_seen = t
		return
	if t == tier_seen: return
	tier_from = tier_seen
	tier_seen = t
	var up := t > tier_from
	var fresh: bool = _now() - tier_cue_t >= 0.4
	tier_t0 = _now()
	var m: Vector2 = g.pos + Vector2(0, -24)
	if fresh:
		tier_cue_t = _now()
		if g.talon_feel:
			# Pat note52 (Dec 20): the tier-up chime was unclear, removed for now; the drop keeps its crack
			if not up: g.sfx.play("tier_down", 0.5, 0.03)
			if up: g.rumble(0.25, 0.1, 0.08)
			else: g.rumble(0.3, 0.2, 0.06)
	if up:
		for k in 10:
			var a: float = -PI * 0.5 + g.fxr.randf_range(-1.2, 1.2)
			var v: float = g.fxr.randf_range(90.0, 200.0)
			g.part(m.x, m.y, cos(a) * v, sin(a) * v, 0.3, 1.8, "ember", r[0] if k % 2 == 0 else r[1])
	else:
		for k in 12:
			var a: float = g.fxr.randf_range(-PI, 0.0)
			var v: float = g.fxr.randf_range(60.0, 160.0)
			g.part(m.x + g.fxr.randf_range(-6.0, 6.0), m.y + g.fxr.randf_range(-20.0, 4.0), cos(a) * v, sin(a) * v + 40.0, 0.35, 1.5, "spark", r[2] if k % 2 == 0 else r[3])

# the width multiplier for a beam or blade drawn at width w (now at the new tier's width): from the old tier's
# width back to 1 over TIER_EASE
func _tier_ease_x(w: float) -> float:
	var age: float = _now() - tier_t0
	if age >= TIER_EASE or tier_from == tier_seen: return 1.0
	var from_w: float
	if idx == 3: from_w = _sword_w(tier_from)
	else: from_w = [15.0, 15.0, 30.0, 40.0][clampi(tier_from, 0, 3)]   # the TALON lance sprites' widths by tier
	if from_w <= 0.0 or w <= 0.0: return 1.0
	var u: float = smoothstep(0.0, 1.0, age / TIER_EASE)
	return lerpf(from_w / w, 1.0, u)

# two quick dips after a step down (the old width shrinking reads as the power failing, not as reach)
func _tier_flicker() -> float:
	var age: float = _now() - tier_t0
	if tier_seen >= tier_from or age > 0.2: return 1.0
	return 0.45 if (age < 0.05 or (age > 0.1 and age < 0.15)) else 1.0

func _draw_tier_burst(r: Array) -> void:
	var age: float = _now() - tier_t0
	if age > 0.3 or tier_seen <= tier_from or not g.alive: return
	var k: float = 1.0 - age / 0.3
	var c: Vector2 = g.pos + Vector2(0, -24)
	g.energy.ring(c, 6.0 + 40.0 * (1.0 - k), r[2], r[4], 2.0, k, k * g.menus.flash_k())
	g.energy.glow_core(c, 6.0 + 6.0 * k, Color(r[0], 0.7 * k))

# TALON: a ripple of light runs up the beam after a step up
func _beam_tier_ripple(curve: PackedVector2Array, tw: float, r: Array) -> void:
	var age: float = _now() - tier_t0
	if age > 0.35 or tier_seen <= tier_from or curve.size() < 2: return
	var lens := PackedFloat32Array([0.0])
	for i in curve.size() - 1: lens.append(lens[i] + curve[i].distance_to(curve[i + 1]))
	var d: float = age * 1800.0
	var i := lens.bsearch(d)
	if i <= 0 or i >= curve.size(): return
	var f: float = (d - lens[i - 1]) / maxf(0.01, lens[i] - lens[i - 1])
	var c: Vector2 = curve[i - 1].lerp(curve[i], f)
	var k: float = 1.0 - age / 0.35
	g.glow(c, tw * 0.9 + 6.0, Color(r[2], 0.4 * k))
	g.energy.glow_core(c, tw * 0.5 + 3.0, Color(r[0], 0.8 * k))

# ---------------------------------------------------------------- SHEAR redesign (--shear2, Pat notes 37-38, Dec 20)
var shear_fans: Array = []       # {t0, x, y, wob}: T3's cutting fan at the muzzle each volley
var sword_t0 := -9.0             # when the sword last came up
var sword_was := false
var sword_surge_t := -9.0
var sword_swing_t := -9.0        # the last volley's swing pulse
var sword_budget := 0.0
# the energy inside the sword (Pat note56, Dec 20: "inside energy particles reacting and moving"): motes stream from the
# hilt to the point along the channels; a swing pulse squeezes them to the fuller and drives them up fast; a cut pulls
# the ones near it out through the edge as sparks. Looks only.
var sword_motes: Array = []      # {u (-1..1 across), v (0 hilt .. 1 point), sp, ph}
var sword_cut_at: Array = []     # {y, t0}
var sword_mote_t := -9.0         # running total of the per-foe damage the sword's volleys carried

func _draw_sickle2(s, r: Array) -> void:
	var t: int = clampi(s.tr, 1, 3)
	var tex: Texture2D = g.energy.sickle_tex_art(r, t)   # ChatGPT's Carapace sickles (Pat Dec 20: "we're using the carapace version")
	var c := Vector2(s.x, s.y)
	var fall: float = clampf(1.0 - Vector2(s.x - s.x0, s.y - s.y0).length() / SHEAR_RANGE, 0.0, 1.0)
	# Pat note53: fade away over the last half of their reach instead of vanishing at the end
	var a: float = 0.15 + 0.85 * smoothstep(0.0, 0.55, fall)   # never invisible while it can still cut (ChatGPT review)
	var spin: float = s.age * 14.0 * (1.0 if s.vx >= 0.0 else -1.0) + s.ph   # own start angle and turn by side (Pat note58)
	if a <= 0.02: return
	g.glow(c, tex.get_width() * 0.55, Color(r[2], 0.22 * a))
	# the motion echo: one back step at T1, two from T2, the cut trail
	g.energy.draw_tex_rot(tex, c - Vector2(s.vx, s.vy) * 0.012, spin - 0.4, a * (0.18 + 0.06 * t))
	g.energy.draw_tex_rot(tex, c, spin, a)

func _draw_shear_fans(r: Array) -> void:
	var keep: Array = []
	for q in shear_fans:
		var age: float = _now() - q.t0
		if age > 0.06: continue
		keep.append(q)
		var k: float = (1.0 - age / 0.06) * 0.6
		var c := Vector2(q.x, q.y)
		var rad := 12.0 + 300.0 * age
		var pts := PackedVector2Array()
		for j in 13:
			var a: float = -PI * 0.5 + (float(j) / 12.0 - 0.5) * 1.15 + q.wob
			pts.append(c + Vector2(cos(a), sin(a)) * rad)
		g.energy.poly(pts, 1.6, r, 0.8 * k)
	shear_fans = keep

# the sword's geometry, shared by the drawing and the hits (ChatGPT review): the base sits 26 px up from the ship;
# by default the point reaches where today's scythes reached (they flew 86 px from 14 px up, so 100 px up), every
# tier the same length, the tier read in width and sheath; --shearlong tries 60/80/100 px (past today's reach)
const SWORD_BASE := 26.0
func _sword_len(t: int) -> float:
	# Pat note54: T1 reaches where today's scythes did, T3 about where his drawing put the max (~130 px from the nose)
	if not g.sword_len_test.is_empty(): return g.sword_len_test[clampi(t, 0, 3)]
	if g.shear_long: return [0.0, 84.0, 110.0, 140.0][clampi(t, 0, 3)]   # note60 (Dec 20, team + Pat): was 74/96/120
	return 0.0 if t <= 0 else 74.0
# closing in pays (note60 consensus, Pat "do it"): the blade hits harder than the old scythe pair, most at T3
func _sword_k(t: int) -> float:
	return [0.0, 1.15, 1.25, 1.4][clampi(t, 0, 3)]
func _sword_w(t: int) -> float:
	return [0.0, 13.0, 17.0, 21.0][clampi(t, 0, 3)]
# the leaf's half-width at u (0 hilt .. 1 point), as sword_tex draws it
func _sword_half(w: float, u: float) -> float:
	var v := 1.0 - u
	return w * 0.5 * (pow(sin(clampf(v / 0.68, 0.0, 1.0) * PI * 0.5), 0.8) if v < 0.68 else 1.0 - 0.35 * (v - 0.68) / 0.32)
# how far out the blade is drawn right now (it grows over 0.14 s as it comes up); hits use the same extent
func _sword_reach(t: int) -> float:
	var k: float = clampf((_now() - sword_t0) / 0.14, 0.0, 1.0)
	return _sword_len(t) * (0.35 + 0.65 * k)

func _draw_sword(r: Array) -> void:
	var t := tier()
	var up: bool = g.focus and g.alive and _dm(t) > 0.0 and not g.paused
	if up and not sword_was:
		sword_t0 = _now()
		if _now() - sword_surge_t > 1.0 and not demo:
			sword_surge_t = _now()
			var sk: float = [0.0, 0.45, 0.7, 1.0][clampi(t, 0, 3)]
			if g.talon_feel:
				g.sfx.play("sh_shing", 0.4 + 0.45 * sk, 0.03)
				g.rumble(0.5 * sk, 0.4 * sk, 0.1 + 0.1 * sk)
	sword_was = up
	if not up: return
	var L := _sword_len(t)
	var w: int = int(_sword_w(t))
	var base: Vector2 = g.pos + Vector2(0, -SWORD_BASE)
	var age: float = _now() - sword_t0
	# coming up: the two edges sweep in from the sides and close into the blade over 0.14 s
	var k: float = clampf(age / 0.14, 0.0, 1.0)
	if k < 1.0:
		for sd in [-1.0, 1.0]:
			var pts := PackedVector2Array()
			for j in 9:
				var u := float(j) / 8.0
				var spread: float = (1.0 - k) * 26.0 * sin(u * PI)
				pts.append(base + Vector2(sd * (spread + w * 0.5 * (1.0 - u)), -L * k * u))
			g.energy.poly(pts, 1.8, r, 0.9)
	var Lk := _sword_reach(t)
	var sx := _tier_ease_x(w)   # a tier change eases the blade's width instead of snapping
	var h := Vector2(round(base.x), round(base.y))
	_sword_root(base, (L * 0.233 * 0.22) * sx, t, k, r)
	# the sheath (ChatGPT review: follow the blade's contour, not a rectangle): the blade itself, drawn wider and faint
	# behind; T2 one layer, T3 two and pulsing
	for j in (0 if t < 2 else (1 if t < 3 else 2)):
		var sw: float = 1.0 + 0.55 * (j + 1) + 0.08 * sin(_now() * 9.0 + j)
		g.draw_set_transform(h + _pn(), 0.0, Vector2(sx * sw, 1.0 + 0.06 * (j + 1)))
		# the sheath follows the Carapace blade's own silhouette
		var aw0 := int(round(L * 0.233))
		g.draw_texture_rect(g.energy.sword_tex_art(r, aw0, int(L)), Rect2(-aw0 * 0.5, -Lk, aw0, Lk), false, Color(0.55, 0.9, 1.0, (0.22 - 0.08 * j) * k))
	g.glow(base - Vector2(0, Lk * 0.5), w * 0.9 + 4.0, Color(r[2], 0.28 * k))
	g.draw_set_transform(h + _pn(), 0.0, Vector2(sx, 1.0))
	# the Carapace blade, its two halves drawn apart so the scissor bite works on the real blade
	var aw := int(round(L * 0.233))
	var at: Texture2D = g.energy.sword_tex_art(r, aw, int(L))
	var fl: float = sin(PI * clampf((_now() - sword_swing_t) / 0.07, 0.0, 1.0)) * (1.5 + 0.5 * t) if _now() - sword_swing_t < 0.07 else 0.0
	var hw2 := aw * 0.5
	g.draw_texture_rect_region(at, Rect2(-hw2 - fl, -Lk, hw2, Lk), Rect2(0, 0, hw2, L), Color(1, 1, 1, k * _tier_flicker()))
	g.draw_texture_rect_region(at, Rect2(fl, -Lk, hw2, Lk), Rect2(hw2, 0, hw2, L), Color(1, 1, 1, k * _tier_flicker()))
	g.draw_set_transform(_pn())
	_sword_inner(base, Lk, w * sx, t, r)
	_sword_tip_trace(base - Vector2(0, Lk - 2.0))
	# the swing pulse: each volley a bright band runs from the hilt to the point
	var sa: float = _now() - sword_swing_t
	if sa < 0.07:
		var py := base.y - Lk * (sa / 0.07)
		g.energy.glow_core(Vector2(base.x, py), w * 0.6 + 2.0, Color(r[0], 0.8))
	# the point: the brightest read on the blade (ChatGPT: one coherent glint, not a grid of crosses)
	g.energy.glow_core(base - Vector2(0, Lk - 2.0), 3.0 + t, Color(r[0], 0.9 * k))
	# T2 and up: sparks peel off the edges
	if t >= 2 and not demo and g.fxr.randf() < 0.5 * t:
		var u: float = g.fxr.randf()
		var sd := -1.0 if g.fxr.randf() < 0.5 else 1.0
		g.part(base.x + sd * w * 0.45, base.y - Lk * u, sd * g.fxr.randf_range(40.0, 110.0), -g.fxr.randf_range(60.0, 160.0), 0.25, 1.6, "ember", r[0] if g.fxr.randf() < 0.5 else r[1])

# the blade's emission starts at the Hunter's shoulders (Pat note59, Dec 20, "the blade emission starts at the craft
# shoulders"): below the hilt the blade flares out to the shoulder line, drawn under the hull so it pours out from
# beside the nose; same energy bands and hot edges as the blade, flexing on each pulse. Hits cover it too (it only
# sits over the Hunter itself, so it adds no real reach).
const ROOT_DROP := 3.0   # the shoulder line, above the heart
func _root_sh(t: int) -> float:
	return [0.0, 18.0, 20.0, 23.0][clampi(t, 0, 3)]   # stands off the hull a little (Pat note60: float, don't hug)
func _root_half(t: int, bh: float, f: float) -> float:   # f 0 at the shoulders .. 1 at the hilt
	return bh + (_root_sh(t) - bh) * pow(1.0 - clampf(f, 0.0, 1.0), 1.7)
func _sword_root(base: Vector2, bh: float, t: int, k: float, r: Array) -> void:
	var sa: float = _now() - sword_swing_t
	var flex: float = sin(PI * clampf(sa / 0.07, 0.0, 1.0)) * (1.5 + 0.5 * t) if sa < 0.07 else 0.0
	var y0: float = g.pos.y - ROOT_DROP
	var hgt: float = y0 - base.y
	var lt := PackedVector2Array()
	var rt := PackedVector2Array()
	for j in 9:
		var f := float(j) / 8.0
		var hw: float = _root_half(t, bh, f) * (0.55 + 0.45 * k) + flex * sin(f * PI) + (1.0 - f) * (1.5 + 1.2 * sin(_now() * 5.0))
		var y: float = y0 - hgt * f
		lt.append(Vector2(base.x - hw, y))
		rt.append(Vector2(base.x + hw, y))
	# the lowest part breathes and lifts off the shoulders, and wisps drift up and out from there (Pat note60)
	if not demo and not g.paused and g.fxr.randf() < 0.35 + 0.2 * t:
		var sd2 := -1.0 if g.fxr.randf() < 0.5 else 1.0
		var q0: Vector2 = (lt if sd2 < 0.0 else rt)[g.fxr.randi_range(0, 2)]
		g.part(q0.x + sd2 * 2.0, q0.y, sd2 * g.fxr.randf_range(10.0, 30.0), -g.fxr.randf_range(30.0, 70.0), 0.35, 1.2, "ember", r[1] if g.fxr.randf() < 0.6 else r[0])
	# Pat notes 61-62: the shoulders read as cut-off sprites with two thin lines; the root now fades in from nothing at
	# the shoulders (per-vertex alpha), and its hot edges only start once it has faded in
	var fa := PackedFloat32Array()
	for j in 9: fa.append(smoothstep(0.0, 0.6, float(j) / 8.0))
	for band in 3:
		var sc: float = [1.0, 0.68, 0.34][band]
		var al: float = [0.55, 0.6, 0.7][band] * k
		var poly := PackedVector2Array()
		var cols := PackedColorArray()
		for i in lt.size():
			poly.append(Vector2(base.x + (lt[i].x - base.x) * sc, lt[i].y))
			cols.append(Color(r[2 - band], al * fa[i]))
		for i in range(rt.size() - 1, -1, -1):
			poly.append(Vector2(base.x + (rt[i].x - base.x) * sc, rt[i].y))
			cols.append(Color(r[2 - band], al * fa[i]))
		g.draw_polygon(poly, cols)
	for e in [lt, rt]:
		var up := PackedVector2Array()
		for i in range(4, e.size()): up.append(e[i])
		g.energy.poly(up, 1.4, r, 0.85 * k)
	# energy pours from the shoulders up into the blade, quicker right after a pulse
	for sd in [-1.0, 1.0]:
		var run: float = fposmod(_now() * (1.6 + 2.4 * exp(-sa * 6.0)) + (0.5 if sd > 0.0 else 0.0), 1.0)
		var q: Vector2 = (lt if sd < 0.0 else rt)[3 + int(run * 5.0)]
		g.energy.glow_core(Vector2(base.x + (q.x - base.x) * 0.75, q.y), 1.6, Color(r[0], 0.8 * k))
	if t >= 3: g.glow(Vector2(base.x, y0 - hgt * 0.4), _root_sh(t), Color(r[2], 0.22 * k))

func _sword_inner(base: Vector2, Lk: float, w: float, t: int, r: Array) -> void:
	var dt: float = clampf(_now() - sword_mote_t, 0.0, 0.05)
	sword_mote_t = _now()
	var want: int = [0, 10, 16, 24][clampi(t, 0, 3)]
	while sword_motes.size() < want:
		sword_motes.append({"u": g.fxr.randf_range(-0.8, 0.8), "v": g.fxr.randf(), "sp": g.fxr.randf_range(0.6, 1.2), "ph": g.fxr.randf() * TAU})
	while sword_motes.size() > want: sword_motes.pop_back()
	var sa: float = _now() - sword_swing_t
	var squeeze: float = 1.0 - 0.7 * clampf(1.0 - sa / 0.09, 0.0, 1.0)   # 1 at rest, 0.3 right after a pulse
	var drive: float = 1.0 + 3.0 * clampf(1.0 - sa / 0.09, 0.0, 1.0)
	var cuts: Array = []
	for q in sword_cut_at:
		if _now() - q.t0 < 0.15: cuts.append(q)
	sword_cut_at = cuts
	for m in sword_motes:
		m.v += m.sp * drive * dt * 1.4
		m.ph += dt * 7.0
		if m.v > 1.0:
			m.v -= 1.0
			m.u = g.fxr.randf_range(-0.8, 0.8)
		var y: float = base.y - Lk * m.v
		var half: float = _sword_half(w, m.v)
		# they weave along the channels and are squeezed toward the fuller by each pulse
		var u: float = clampf(m.u + 0.18 * sin(m.ph), -0.85, 0.85) * squeeze
		var x: float = base.x + u * maxf(0.0, half - 2.0)
		# a cut nearby pulls this mote out through the nearer edge as a spark
		for q in cuts:
			if absf(q.y - y) < 8.0 and g.fxr.randf() < 0.25 and not demo:
				var sd := -1.0 if u < 0.0 else 1.0
				g.part(base.x + sd * half, y, sd * g.fxr.randf_range(60.0, 140.0), -g.fxr.randf_range(20.0, 90.0), 0.2, 1.6, "spark", r[0])
				m.v = 0.0
		var hot: bool = sa < 0.09 or m.v > 0.85
		g._dot(x, y, 2.0 if hot else 1.0, Color(r[0] if hot else r[1], 0.9))

# --shear2hit: the sword cuts along its drawn blade each volley (samples every 8 px, +-5 px), piercing, each foe once
# a volley; one hit carries both old scythes' share (2 x 0.75), and the close pay (pb) still applies
func _sword_hits(p: Vector2, t: int, dm: float) -> void:
	sword_swing_t = _now()
	var hit_dm: float = dm * SCYTHE_K * 2.0 * _sword_k(t)
	sword_budget += hit_dm   # what one foe in reach takes this volley (fixtures read it)
	if not sword_was: sword_t0 = _now()   # the first volley of a Focus press: the blade starts growing now
	var L := _sword_reach(t)
	var w := _sword_w(t)
	var base := p + Vector2(0, -SWORD_BASE)
	var b = g.new_bolt()
	b.kind = "scythe"
	b.tr = t
	b.vy = -560.0
	var n := int(L / 6.0) + 1
	for f in g.foes:
		if f.dead or f.gone or f.y < -20.0: continue
		var at := Vector2.INF
		var top := INF
		for j in n + 1:
			# samples every 6 px up the drawn blade, the last one on its point; each as wide as the leaf is there
			var d: float = minf(L, j * 6.0)
			var pt := base - Vector2(0, d)
			if g.hits(f, pt.x, pt.y, maxf(1.0, _sword_half(w, d / maxf(1.0, _sword_len(t))))):
				if at == Vector2.INF: at = pt
				top = pt.y   # keep going: the part of the blade inside this foe runs from at up to top
			elif at != Vector2.INF: break
		if at == Vector2.INF:
			# the root below the hilt, down to the shoulders (drawn there, so it cuts there)
			var hgt: float = SWORD_BASE - ROOT_DROP
			for j in 4:
				var fr: float = 1.0 - float(j + 1) / 4.0
				var pt := base + Vector2(0, hgt * (1.0 - fr))
				if g.hits(f, pt.x, pt.y, maxf(1.0, _root_half(t, _sword_half(w, 0.0), fr))):
					at = pt
					break
		if at == Vector2.INF: continue
		b.x = at.x
		b.y = at.y
		if f.thru:
			if f.hit_at.is_valid(): f.hit_at.call(f, at.x, at.y, 0.0)
			continue
		if f.invuln:
			g.spark(at.x, at.y, 3, ramp()[1], 80.0)
			continue
		_land_sword(b, f, hit_dm, at.y, top if top < INF else at.y, r_sw())
		sword_cut_at.append({"y": at.y, "t0": _now()})   # the motes inside spill toward the cut

func r_sw() -> Array: return WPN[3].ramp

# hot knife through butter (note60 consensus): a sword cut lands without a burst or a pause; the blade's edge goes
# white-hot over the part inside the foe, a seared seam is left on the foe where the blade passed (it rides the foe and
# cools to dark jade over 0.3 s), and a few molten drops fall off the edge. Mint and white only, never pink or red.
var sword_drop_n := 0
var sword_drop_t := -9.0
# the cutting line (Pat notes 63-64): the blade's TIP traces a line across each foe it is inside, stored in the foe's own
# frame so it rides the foe; white-hot where it is being cut, cooling to a soft warm glow behind (not green)
var sword_trace: Array = []      # {f, p: Vector2 (foe frame), t0}
func _sword_tip_trace(tip: Vector2) -> void:
	if demo or g.paused: return
	for f in g.foes:
		if f.dead or f.gone or f.thru or f.y < -20.0: continue
		if not g.hits(f, tip.x, tip.y, 1.0): continue
		var pt := Vector2(tip.x - f.x, tip.y - f.y)
		var last = null
		for i in range(sword_trace.size() - 1, -1, -1):
			if sword_trace[i].f == f:
				last = sword_trace[i]
				break
		if last != null and last.p.distance_to(pt) < 1.0 and _now() - last.t0 < 0.05: continue
		if sword_trace.size() >= 160: sword_trace.pop_front()
		sword_trace.append({"f": f, "p": pt, "t0": _now()})
func _land_sword(b, f, dmg: float, y0: float, y1: float, r: Array) -> void:
	if not demo:
		g.sfx.play("sx_enemy_hit", 0.4, 0.1, 1.0, 55)
	if f.hit_at.is_valid():
		f.hit_at.call(f, b.x, b.y, dmg)
	g.damage(f, dmg)
	if demo: return
	# molten drops off the edge at the contact, capped: two a cut, three cuts a volley
	sword_drop_n = 0 if _now() - sword_drop_t > 0.02 else sword_drop_n + 1
	sword_drop_t = _now()
	if sword_drop_n < 3:
		for i in 2:
			var sd := -1.0 if g.fxr.randf() < 0.5 else 1.0
			var y: float = g.fxr.randf_range(y1, y0)
			g.part(b.x + sd * (_sword_half(_sword_w(tier()), 0.5) + 1.0), y, sd * g.fxr.randf_range(10.0, 40.0), g.fxr.randf_range(30.0, 90.0), 0.3, 1.4, "ember", r[0] if i == 0 else r[1])

func _draw_sword_seams(_r: Array) -> void:
	const LIFE := 0.55
	var keep: Array = []
	for q in sword_trace:
		if _now() - q.t0 < LIFE and not q.f.dead and not q.f.gone: keep.append(q)
	sword_trace = keep
	var hot := Color(1.0, 1.0, 0.96)
	var warm := Color(1.0, 0.82, 0.52)
	for i in range(1, sword_trace.size()):
		var a0 = sword_trace[i - 1]
		var a1 = sword_trace[i]
		if a0.f != a1.f or a1.t0 - a0.t0 > 0.06: continue
		var age: float = (_now() - a1.t0) / LIFE
		var p0: Vector2 = Vector2(a0.f.x, a0.f.y) + a0.p
		var p1: Vector2 = Vector2(a1.f.x, a1.f.y) + a1.p
		var col: Color = hot.lerp(warm, clampf(age * 2.2, 0.0, 1.0))
		var fade: float = 1.0 - smoothstep(0.35, 1.0, age)
		# a soft halo, then the line itself thinning as it cools
		g.draw_line(p0, p1, Color(warm, 0.22 * fade), 4.0 - 1.5 * age)
		g.draw_line(p0, p1, Color(col, 0.95 * fade), 2.0 - age)
	# the newest point of each fresh trace glows where the tip is cutting right now
	var seen := {}
	for i in range(sword_trace.size() - 1, -1, -1):
		var q = sword_trace[i]
		if seen.has(q.f) or _now() - q.t0 > 0.05: continue
		seen[q.f] = true
		g.glow(Vector2(q.f.x, q.f.y) + q.p, 5.0, Color(hot, 0.5))

func _draw_sickle(s, r: Array) -> void:
	var t: int = s.tr
	var c := Vector2(s.x, s.y)
	var n := 3 if t >= 3 else (2 if t >= 2 else 1)
	# kept to the old blade's 5.5 px reach (contact is the centre plus a 2 px pad), so the look claims no more than it cuts
	var rad := 5.0 + 0.5 * t
	var spin: float = s.age * 24.0
	var span := 2.4 if n == 1 else (2.0 if n == 2 else 1.6)
	var trail := 1 if t < 3 else 3
	for k in range(trail, 0, -1):
		for i in n:
			var a := spin - k * 0.6 + i * TAU / n
			_arc(c, rad, a, a + span, 1.2, Color(r[2], 0.3 / k))
	for i in n:
		_blade(c, rad, spin + i * TAU / n, span, 1.5, r, 1.0)
	g.draw_circle(c, 1.2, r[0])

func _draw_scythe_blade(s, r: Array) -> void:
	var t: int = s.tr
	var fade := clampf(s.life / s.max_life, 0.0, 1.0) if s.max_life > 0.0 else 1.0
	var v := Vector2(s.vx, s.vy).normalized()
	var ang := atan2(v.y, v.x)
	# contact is a 22 px bar (x +-7, r 4) and its front 4 px ahead: the chord stays 22 px at every tier, so a higher
	# tier reads as a flatter, heavier blade, not a wider one
	var rad := 15.0 + 1.5 * t
	var span := 2.0 * asin(11.0 / rad)
	# the arc's centre sits behind the blade along its flight, so the convex cutting edge leads
	for j in range(s.trail.size() - 1, 0, -1):
		var tp: Vector2 = s.trail[j]
		_arc(tp - v * (rad - 4.0), rad, ang - span * 0.5, ang + span * 0.5, 2.0, Color(r[2], 0.28 * fade / j))
	_blade(Vector2(s.x, s.y) - v * (rad - 4.0), rad, ang - span * 0.5, span, 2.6 + 0.3 * t, r, fade)

func _draw_sword_glints(r: Array) -> void:
	var keep: Array = []
	for q in sword_glints:
		var age: float = _now() - q.t0   # game time, so it holds under pause and frame capture
		if age > 0.12: continue
		keep.append(q)
		if age < 0.0: continue
		var k: float = 1.0 - age / 0.12
		var c := Vector2(q.x, q.y)
		var L: float = (22.0 + 4.0 * q.tier) * (0.6 + 0.4 * k)
		g.draw_line(c + Vector2(0, -L), c + Vector2(0, L * 0.5), Color(r[4], 0.3 * k), 7.0)
		g.draw_line(c + Vector2(0, -L), c + Vector2(0, L * 0.5), Color(r[2], 0.9 * k), 3.2)
		g.draw_line(c + Vector2(0, -L * 0.9), c + Vector2(0, L * 0.4), Color(r[0], k), 1.2)
		g.draw_line(c + Vector2(-6, 0), c + Vector2(6, 0), Color(r[1], 0.8 * k), 1.6)
	sword_glints = keep

# TALON look proof (--gunfx; visual only, the bolts, angles, damage and contact are untouched). Each tier changes
# the structure: T1 the inner pair as today; T2 the outer pair heavier with swept-back claws; T3 the centre lance
# with a diamond head and a collar that runs down its shaft. Focus, the spear as a braided three-strand lance,
# and every third spear carries rings that ride along it in flight (the old ring was left behind at the muzzle).
func _ring_cols() -> Array:
	# front and back of a ring: today's yellow, or hot bronze with --bronze (gold stays for pickups)
	if g.talon_fx or g.gun_fx:   # Pat picked bronze (Dec 19 20:18 CST); --bronze is kept so old commands still run
		return [Color8(0xff, 0xc4, 0x86), Color8(0xb8, 0x62, 0x2a)]
	return [Color8(0xff, 0xf1, 0xc2), Color8(0xe0, 0xa3, 0x3a)]

func _fwd(s) -> Vector2:
	var v := Vector2(s.vx, s.vy)
	return v.normalized() if v.length() > 0.01 else Vector2(0, -1)

func _dome(c: Vector2, f: Vector2, rad: float, col: Color) -> void:
	# a blunt rounded front: a half disc facing along f with a short flat back (Pat: no more arrow shapes)
	var n := Vector2(-f.y, f.x)
	var pts := PackedVector2Array()
	for i in 11:
		var an := -PI * 0.5 + PI * i / 10.0
		pts.append(c + f * cos(an) * rad + n * sin(an) * rad)
	pts.append(c - f * rad * 0.6 - n * rad)
	pts.append(c - f * rad * 0.6 + n * rad)
	g.draw_colored_polygon(pts, col)

func _draw_talon_fx(s, r: Array) -> void:
	if s.sd == 0.0:
		_straight(s, r, 28.0, 1.0)
		return
	# T2's outer pair: two short heavy slugs in the energy recipe (baked stepped bands, rounded front, cooling with
	# age), the front one longer, so the pair reads beside the long inner bolts at game size without being an arrow
	var f := _fwd(s)
	var head := Vector2(s.x, s.y) + f * 8.0
	g.energy.draw_bolt_at(head, f, s.age, r, 9, 18)
	g.energy.draw_bolt_at(head - f * 17.0, f, s.age + 0.08, r, 7, 11)

func _draw_lance_fx(s, r: Array) -> void:
	# T3's alternate-volley lance: a wide heavy energy slug (the baked recipe's rounded hot front) with two bronze
	# hoops stacked behind its head that slide back down it in turn, so its cadence reads at game size
	var f := _fwd(s)
	var head := Vector2(s.x, s.y) + f * 7.0   # where today's bolt head sits
	var rc := _ring_cols()
	# Pat note49 (Dec 20): T3 didn't stand out from T2, so the lance is longer and hotter, with a white-hot inner bake and
	# two thick bronze hoops (looks only, its hits unchanged)
	var big: bool = g.talon_r2
	g.glow(head - f * 14.0, 12.0 if big else 7.0, Color(r[2], 0.3))
	g.energy.draw_bolt_at(head, f, s.age, r, 17 if big else 13, 60 if big else 40)
	if big: g.energy.draw_bolt_at(head + f * 1.0, f, s.age, [r[0], r[0], r[1], r[1], r[2]], 7, 36)
	g.energy.glow_core(head + f * -3.0, 9.0 if big else 7.0, Color(r[2], 0.5))
	for k in 2:
		var u: float = fmod(s.age * 4.0 + k * 0.5, 1.0)
		var cp := head - f * (8.0 + u * (34.0 if big else 20.0))
		var hr := 9.0 if big else 6.2
		_hoop(cp, f, hr - 1.6 * u, (3.0 if big else 2.0) - 0.6 * u, Color(rc[0], 1.0 - u * 0.8), Color(rc[1], 0.8 - u * 0.6), 1.2)

func _hoop(c: Vector2, f: Vector2, rx: float, ry: float, front: Color, back: Color, w: float) -> void:
	# the bronze hoops are baked energy rings (energy.draw_hoop), no drawn strokes (Pat, Dec 19 21:00 CST)
	g.energy.draw_hoop(c, f, rx, maxf(1.0, ry), Color(front.lerp(Color(1.0, 0.97, 0.9), 0.5), 1.0), Color(front, 1.0), front.a)

var spear_ahead := {}   # draw-time only: each TALON Focus spear -> the spear just ahead of it in the same column
var spear_behind := {}  # draw-time only: spears with another one following in the same column

func _find_spear_ahead() -> void:
	# which spears lead their stream (no spear one volley ahead of them): only those wear the hot front glow
	spear_ahead.clear()
	spear_behind.clear()
	var sp := []
	for s in g.bolts:
		if s.kind == "spear" and s.tw and not s.dead: sp.append(s)
	for s in sp:
		var best = null
		var bd := 999.0
		for o in sp:
			if o == s: continue
			var dy: float = s.y - o.y
			if dy > 10.0 and dy < 95.0 and absf(o.x - s.x) < 16.0 and dy < bd:
				bd = dy
				best = o
		if best != null:
			spear_ahead[s] = best
			spear_behind[best] = true

func _draw_spear_fx(s, r: Array) -> void:
	# Focus: one compressed energy lance, all baked energy, nothing drawn on top (Pat, Dec 19 21:00 CST: "drop the
	# hand drawn parts"). Each spear is a baked energy bolt (white-hot spine, the gun's colour in stepped bands, a
	# rounded hot front, cooling with age) whose trail runs back over the path it has just cut, about one volley long,
	# so a held stream overlaps into one lance even while the ship moves. The tier it was fired at shows in the energy:
	# wider and hotter at T2, wider again with a second hot core at T3. Only the stream's front wears the hot glow; the
	# charged spear (every third Focus volley, looks only) is wider still with baked bronze hoops riding down it.
	var f := _fwd(s)
	var head := Vector2(s.x, s.y) + f * 7.0   # the rounded front where today's spear head sits
	var rc := _ring_cols()
	var nst: int = clampi(s.tr, 1, 3)
	# the bake fades over its back half, so 105 px of bolt shows about one volley's travel (70 px) of solid trail
	var trail: float = minf(140.0, 14.0 + s.age * 1000.0)   # never behind the muzzle it left
	var L := int(minf(trail, 105.0))
	var W: int = [10, 14, 18][nst - 1] + (4 if s.charged else 0)
	if g.talon_beam and g.focus: return   # drawn as one beam per stream (_draw_beams) while Focus is held
	if g.talon_gem:
		_draw_spear_gem(s, r, head, f, nst, trail)
		return
	g.energy.draw_bolt_at(head, f, s.age, r, W, L)
	if nst >= 2:
		# a hotter, narrower bake inside: the lance burns whiter as the tier climbs
		g.energy.draw_bolt_at(head, f, 0.0, r, maxi(5, W / 2), int(trail * (0.55 if nst == 2 else 0.8)))
	if nst >= 3:
		g.energy.glow_core(head - f * 10.0, 9.0, Color(r[2], 0.55))
	if not spear_ahead.has(s):
		g.energy.glow_core(head - f * 3.0, 10.0 if s.charged else 8.0, Color(r[2], 0.6))
		g.glow(head - f * 4.0, 12.0, Color(r[2], 0.35))
	if s.charged:
		g.glow(head - f * 12.0, 14.0, Color(r[1], 0.25))
		for k in nst:
			var d: float = fmod(s.age * 70.0 + k * 13.0, 40.0)
			var u := d / 40.0
			_hoop(head - f * (5.0 + d), f, float(W) * 0.5 + 1.5 - 2.0 * u, 2.4 - 0.8 * u, Color(rc[0], 1.0 - u * 0.7), Color(rc[1], 0.8 - u * 0.5), 1.4)

# the Focus spear from Pat's Gemini lance sheet (tools/godot/talon_lance_cut.py): one sprite per tier with a strong
# glow round the shot, and the bronze halo (also from the sheet) riding down it, on every spear at T2 and T3 and on
# the charged one at T1, with its own warm glow. Looks only; the trail is cropped so it never sits behind the muzzle.
var gem_tex := []
var gem_halo: Texture2D
# the halo is its own layer, moving at its own speed (Pat, Dec 20 9:07 AM: "the halos can run slower than the
# bullets"): one leaves the muzzle on each charged beat (every third Focus volley) at T2 and T3 and climbs the lance
# at HALO_V, far slower than the 1000 px/s spears, fading as it goes. Looks only.
const HALO_V := 360.0
const HALO_LIFE := 0.8   # a gradual fade out over the climb (Pat, Dec 20 9:10 AM)
var halos: Array = []   # {x, y, t0, tier}

func _draw_halos() -> void:
	if halos.is_empty(): return
	if gem_halo == null: gem_halo = load("res://art/fx_talon_halo.png")
	var rc := _ring_cols()
	var keep: Array = []
	for q in halos:
		var age: float = _now() - q.t0
		if age < 0.0 or age > HALO_LIFE: continue
		keep.append(q)
		var u: float = age / HALO_LIFE
		var cp := Vector2(q.x, q.y - HALO_V * age)
		var a: float = pow(1.0 - u, 1.4)   # fades gently from the moment it leaves the muzzle
		var tang := 0.0
		if g.talon_beam:
			# it rides the beam at its own slower speed: sample the beam's centre at its height and lean with it
			# (ChatGPT review: independent motion, not detachment); with no beam under it, it fades out fast
			var hit = _beam_at(cp.y, q.x)
			if hit != null:
				q.x = hit[0].x
				cp.x = q.x
				tang = atan2(hit[1].x, -hit[1].y)
				q.erase("lost0")
			else:
				if not q.has("lost0"): q.lost0 = _now()
				a *= clampf(1.0 - (_now() - q.lost0) / 0.08, 0.0, 1.0)
		# a circle of light, not a drawn ring (Pat, Dec 20 9:10 AM: "a bit too literal. I'd prefer them as circles
		# of light"): a baked hoop of bronze light, hot on its near side, opening a little as it climbs
		var rx: float = (18.0 if q.tier == 2 else 24.0) * (1.0 + 0.3 * u)
		var ry: float = rx * 0.22
		# hotter (Pat's reference, Dec 20 9:13 AM): a white-hot line with a wide warm glow, a bright flare where it
		# crosses the lance
		g.glow(cp, rx * 1.1, Color(1.0, 0.55, 0.2, 0.22 * a))
		g.energy.draw_light_ring(cp, rx, ry, a, tang)
		g.energy.glow_core(cp + Vector2(0, ry), 7.0, Color(1.0, 0.62, 0.25, 0.75 * a))
	halos = keep

func _draw_spear_gem(s, r: Array, head: Vector2, f: Vector2, nst: int, trail: float) -> void:
	if gem_tex.is_empty():
		for i in 3: gem_tex.append(load("res://art/fx_talon_lance%d.png" % (i + 1)))
		gem_halo = load("res://art/fx_talon_halo.png")
	var tex: Texture2D = gem_tex[nst - 1]
	var tw := tex.get_width()
	var lh := minf(float(tex.get_height()), trail + 4.0)
	var rc := _ring_cols()
	var front := not spear_ahead.has(s)
	# one head per stream (Pat, Dec 19 21:10 CST: "Heads and halos"): a spear with another just ahead of it draws only
	# its shaft, cropped below the rounded head, so a held stream is one unbroken column with one glowing front
	var cut := 0.0 if front else roundf(tw * 0.55)
	var gk := 1.0 + 0.35 * (nst - 1) + (0.4 if s.charged else 0.0)
	# the envelope: a wide churning plume over the spear's own path, behind the lance, much bigger at T3 so it feels
	# earned (team "dream big", Pat Dec 20 8:54 AM "Yes, go bigger on it"); its churn moves with the stream
	var pw: int = int([tw * 1.3, tw * 1.9, tw * 2.0][nst - 1] * (1.2 if s.charged else 1.0))
	# each spear carries one volley's travel of envelope (70 px), so the runs abut down the stream without stacking
	# the weapon is built in layers that stack with the tier (Pat, Dec 20 9:06 AM: "build the weapons like the ships...
	# the layers would stack and appear as an entire weapon once they are all displayed"): T1 the core lance alone;
	# T2 the bronze halo joins it; T3 the envelope wraps it and the muzzle bursts
	var plen := minf(trail - 2.0, 70.0)
	var ptop := head + f * 2.0
	if nst >= 3:
		# its churn drifts up at 450 px/s, under half the spears' speed, so the layers move apart (Pat, Dec 20 9:07 AM)
		g.energy.draw_plume(ptop, f, pw, plen, r, ptop.y + 450.0 * _now(), 0.95)
		if front:
			# the front of the envelope: a wide soft cap so it ends in a rounded pressure front, not a cut
			g.glow(head, pw * 0.5, Color(r[3], 0.35))
	# the birth at the hull (T3): while the spear is leaving the muzzle the envelope flares wide and bright there
	if nst >= 3 and s.age < 0.07:
		var m: Vector2 = Vector2(s.x, s.y) - f * (s.age * 1000.0 - 6.0)
		var k: float = 1.0 - s.age / 0.07
		g.glow(m + f * 6.0, pw * 0.55 + 4.0, Color(r[2], 0.4 * k + 0.12))   # kept off the heart
		g.energy.glow_core(m, pw * 0.45, Color(r[2], 0.8))
		g.energy.draw_plume(m + f * 24.0, f, int(pw * 1.35), 20.0, r, m.y, 0.9)   # never back over the hull
		if s.charged: g.energy.ring(m, 6.0 + 18.0 * (1.0 - k), r[1], r[4], 1.6, k, k)
	g.glow(head - f * (lh * 0.4), 10.0 * gk + tw * 0.4, Color(r[2], 0.3))
	if front: g.glow(head - f * 3.0, 8.0 * gk, Color(r[1], 0.45))
	var ang := atan2(f.x, -f.y)
	var h := Vector2(round(head.x), round(head.y))
	g.draw_set_transform(h + _pn(), ang, Vector2.ONE)
	# the shaft is stretched back over the spear's own path (a 2 px slice of the even shaft repeated), so the solid
	# part runs a full volley's travel and the next spear's shaft meets it with no gap; the flames stay at the end
	var th := float(tex.get_height())
	var solid := roundf(th * 0.66)
	var extra := clampf(trail + 4.0 - th, 0.0, 34.0)
	var y := -4.0
	if solid > cut:
		g.draw_texture_rect_region(tex, Rect2(-tw * 0.5, y + cut, tw, solid - cut), Rect2(0, cut, tw, solid - cut))
	y += solid
	if extra > 0.0:
		g.draw_texture_rect_region(tex, Rect2(-tw * 0.5, y, tw, extra), Rect2(0, solid - 2.0, tw, 2.0))
		y += extra
	# the flames at the tail show only at the back of a stream; inside it, the next shaft runs on with no seam
	var rest := minf(th - solid, trail + 4.0 - solid - extra) if not spear_behind.has(s) else 0.0
	if rest > 0.0:
		g.draw_texture_rect_region(tex, Rect2(-tw * 0.5, y, tw, rest), Rect2(0, solid, tw, rest))
	g.draw_set_transform(_pn())
	if front: g.energy.glow_core(head - f * 2.0, 6.0 * gk, Color(r[2], 0.7))

# One continuous beam per stream (Pat, Dec 20 9:18 AM: "a continuous unbroken beam... a teeny little bit of sway as
# you move across the screen"). Looks only: the spears in flight stay the contact. The beam is a smooth curve through
# the live spears' heads, so it sways behind sideways movement by itself (each spear left from where the ship was)
# and straightens when the ship holds still; it reaches no further than the front spear and no further back than the
# rearmost spear's own path. It wears the layers by the tier the rearmost spear was fired at: the Gemini shaft as the
# core, the envelope at T3, the head at the front, the tail flames at the back.
func _catmull(p0: Vector2, p1: Vector2, p2: Vector2, p3: Vector2, t: float) -> Vector2:
	var t2 := t * t
	var t3 := t2 * t
	return 0.5 * ((2.0 * p1) + (-p0 + p2) * t + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2 + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3)

var beam_curves: Array = []   # this frame's beam centrelines (rear to front), for the halos to ride

func _beam_at(y: float, near_x: float):
	# the point and heading of the beam nearest near_x at height y, or null when no beam passes there
	var best = null
	var bd := 40.0
	for cv in beam_curves:
		for i in cv.size() - 1:
			var a: Vector2 = cv[i]
			var b: Vector2 = cv[i + 1]
			if (y - a.y) * (y - b.y) > 0.0 or absf(a.y - b.y) < 0.01: continue
			var t := (y - a.y) / (b.y - a.y)
			var p := a.lerp(b, t)
			if absf(p.x - near_x) < bd:
				bd = absf(p.x - near_x)
				best = [p, (b - a).normalized()]
	return best

# --talonr2 (Pat notes 44, 45, 47, Dec 20): the T3 aura sheds motes up the column; when it comes up there is a surge
# (a heavy thud, a strong rumble, light blooming up from the ship and a shock ring), and while it is up a low throb.
# Looks, sound and rumble only; the stand-in sounds wait for ElevenLabs (credits Dec 29).
var t3_now := false
var t3_was := false
var surge_t := -9.0
var throb_t := -9.0
var mote_t := -9.0
var surges: Array = []     # {t0, k}
var beam_tier := 0         # the top tier among the beams drawn this frame (0: no beam)
var beam_was := false

# inside the core (Muse + ChatGPT review, Pat "go ahead" Dec 20 10:21 AM): strands wound round the core's line show
# the tier (T1 one, T2 two, T3 three braided), and bright compression knots run up it faster than the spears fly,
# so the beam reads as power being driven forward rather than a still bar. Looks only.
func _core_tell(curve: PackedVector2Array, tw: float, nst: int, r: Array, core_end: float) -> void:
	if curve.size() < 2: return
	var amp := tw * (0.10 + 0.05 * nst)
	var lens := PackedFloat32Array([0.0])
	for i in curve.size() - 1: lens.append(lens[i] + curve[i].distance_to(curve[i + 1]))
	var top := minf(lens[lens.size() - 1], core_end)
	for k in nst:
		var pts := PackedVector2Array()
		var ph0 := TAU * k / nst
		for i in curve.size():
			if lens[i] > top: break
			var j := mini(i + 1, curve.size() - 1)
			var tg := (curve[j] - curve[maxi(0, j - 1)]).normalized()
			var nrm := Vector2(-tg.y, tg.x)
			var ph: float = lens[i] * 0.045 - _now() * 14.0 + ph0
			pts.append(curve[i] + nrm * sin(ph) * amp)
		if pts.size() > 1: g.energy.poly(pts, 1.4, r, 0.45)   # the energy recipe, not a drawn line
	# compression knots: every 46 px, running up at 1400 px/s
	var d := fposmod(_now() * 1400.0, 46.0)
	while d < top:
		var i := lens.bsearch(d)
		if i > 0 and i < curve.size():
			var f: float = (d - lens[i - 1]) / maxf(0.01, lens[i] - lens[i - 1])
			var c: Vector2 = curve[i - 1].lerp(curve[i], f)
			var kk: float = 1.0 - 0.6 * d / maxf(1.0, top)
			g.glow(c, tw * 0.55 + 3.0, Color(r[2], 0.22 * kk))   # the beam swells a little where the knot passes
			g.energy.glow_core(c, tw * 0.3 + 2.0, Color(r[0], 0.6 * kk))
		d += 46.0

func _beam_motes(curve: PackedVector2Array, pw: int, r: Array) -> void:
	if demo or curve.size() < 2: return
	var n := int((_now() - mote_t) * 170.0) if mote_t > 0.0 else 2
	n = clampi(n, 0, 8)
	if n > 0: mote_t = _now()
	for k in n:
		var u: float = pow(g.fxr.randf(), 1.8)   # most peel off low, near the ship
		var i := clampi(int(u * (curve.size() - 1)), 0, curve.size() - 1)
		var sd := -1.0 if g.fxr.randf() < 0.5 else 1.0
		var c: Vector2 = curve[i] + Vector2(sd * pw * g.fxr.randf_range(0.2, 0.45), 0)
		g.part(c.x, c.y, sd * g.fxr.randf_range(15.0, 70.0), -g.fxr.randf_range(140.0, 300.0), g.fxr.randf_range(0.35, 0.75),
			g.fxr.randf_range(1.4, 2.8), "ember", r[0] if g.fxr.randf() < 0.45 else r[1])

func _t3_feel() -> void:
	if demo or g.paused or not g.alive: return   # no throb or surge under the pause menu or after a death (Muse review)
	# Pat Dec 20 10:01 AM: the power is felt the moment Focus brings the beam on; heaviest at T3
	var up := beam_tier > 0
	if up and not beam_was and _now() - surge_t > 1.0:
		surge_t = _now()
		var sk: float = [0.0, 0.45, 0.7, 1.0][beam_tier]
		surges.append({"t0": _now(), "k": sk})
		if g.talon_feel:
			g.sfx.play("tl_surge", 0.45 + 0.45 * sk, 0.03, 1.25 - 0.25 * sk)
			g.rumble(0.6 * sk, 0.5 * sk, 0.12 + 0.13 * sk)
		for k in int(14 * sk):
			var a: float = g.fxr.randf_range(-PI, 0.0)
			var v: float = g.fxr.randf_range(120.0, 260.0)
			g.part(g.pos.x, g.pos.y - 20.0, cos(a) * v, sin(a) * v, g.fxr.randf_range(0.3, 0.55), 2.0, "ember", ramp()[1])
	if t3_now and g.talon_feel and _now() - throb_t >= 0.42:
		throb_t = _now()
		g.sfx.play("tl_hum", 0.32 * g.sfx.cue_k, 0.02)   # ducks with the music under WARNING, banners and death (Muse review)
		g.rumble(0.12, 0.0, 0.08)
	t3_was = t3_now
	beam_was = up

func _draw_surges(r: Array) -> void:
	var keep: Array = []
	for q in surges:
		var age: float = _now() - q.t0
		if age > 0.4: continue
		keep.append(q)
		var k: float = (1.0 - age / 0.4) * float(q.get("k", 1.0)) * g.menus.flash_k()   # FLASHES SOFT dims it (Muse review)
		var c: Vector2 = g.pos + Vector2(0, -22)
		# the shock ring off the hull
		g.energy.ring(c, 10.0 + 70.0 * (1.0 - k), r[2], r[4], 2.0, k, k)
		# light blooming up the column ahead of the aura
		var top := 40.0 + 620.0 * (1.0 - k * k)
		var y := 0.0
		while y < top:
			g.glow(c - Vector2(0, y), 26.0 * k + 8.0, Color(r[2], 0.32 * k * (1.0 - y / (top + 1.0))))
			y += 24.0
		g.energy.glow_core(c, 18.0 * k + 4.0, Color(r[1], 0.8 * k))
	surges = keep

func _draw_beams(r: Array) -> void:
	beam_curves.clear()
	t3_now = false
	beam_tier = 0
	if gem_tex.is_empty():
		for i in 3: gem_tex.append(load("res://art/fx_talon_lance%d.png" % (i + 1)))
		gem_halo = load("res://art/fx_talon_halo.png")
	for s in g.bolts:
		if s.kind != "spear" or not s.tw or s.dead or spear_behind.has(s): continue
		# s is the rearmost spear of a stream: walk to the front
		var chain := [s]
		var q = s
		while spear_ahead.has(q):
			q = spear_ahead[q]
			chain.append(q)
		var nst: int = clampi(s.tr, 1, 3)
		beam_tier = maxi(beam_tier, nst)
		var tex: Texture2D = gem_tex[nst - 1]
		var tw := float(tex.get_width())
		var th := float(tex.get_height())
		var solid := roundf(th * 0.66)
		var cut := roundf(tw * 0.55)
		var f0 := _fwd(s)
		# the points, rear to front: the rearmost spear's own path behind it, then each spear's head
		var back := minf(14.0 + s.age * 1000.0, 60.0)
		var pts := [Vector2(s.x, s.y) + f0 * 7.0 - f0 * back]
		for c in chain: pts.append(Vector2(c.x, c.y) + _fwd(c) * 7.0)
		# smooth it: Catmull-Rom through the points, six steps a span
		var curve := PackedVector2Array()
		for i in pts.size() - 1:
			var p0: Vector2 = pts[maxi(0, i - 1)]
			var p1: Vector2 = pts[i]
			var p2: Vector2 = pts[i + 1]
			var p3: Vector2 = pts[mini(pts.size() - 1, i + 2)]
			var steps := maxi(1, int(p1.distance_to(p2) / 8.0))
			for k in steps: curve.append(_catmull(p0, p1, p2, p3, float(k) / float(steps)))
		curve.append(pts[pts.size() - 1])
		beam_curves.append(curve)
		var front: Vector2 = curve[curve.size() - 1]
		var ffwd: Vector2 = (front - curve[maxi(0, curve.size() - 2)]).normalized() if curve.size() > 1 else f0
		var gk := 1.0 + 0.35 * (nst - 1)
		# the envelope (T3), run by run along the curve; its churn drifts slower than the shots
		if nst >= 3:
			var pw := int(tw * 2.0)
			var run := 0.0
			var env_len := 0.0
			for i in curve.size() - 1: env_len += curve[i].distance_to(curve[i + 1])
			# runs of about 32 px: a seam every 8 px (each run overlapping the last by a pixel) read as a grid (Muse review)
			var ia := 0
			var ib := 1
			while ib < curve.size():
				var a: Vector2 = curve[ia]
				var b: Vector2 = curve[ib]
				if a.distance_to(b) < 32.0 and ib < curve.size() - 1:
					ib += 1
					continue
				var d := b - a
				run += d.length()
				ia = ib
				ib += 1
				if d.length() < 0.5: continue
				# --talonr2 (Pat note44): strongest at the Hunter, thinning to a quarter as it climbs
				var ek := 0.95 if not g.talon_r2 else 1.0 - 0.72 * smoothstep(110.0, 620.0, run - d.length() * 0.5)
				if g.talon_r2: ek *= 0.8   # softer overall, so it reads as light round the lance and not a column of tiles
				ek *= smoothstep(0.0, 50.0, env_len - run + d.length())   # fades out over the last 50 px instead of a square top
				g.energy.draw_plume(b, d.normalized(), pw, d.length() + 0.5, r, b.y + 450.0 * _now(), ek)
			g.glow(front, pw * 0.5, Color(r[3], 0.35 if not g.talon_r2 else 0.15))
			if g.talon_r2:
				# the root of the aura burns hotter round the Hunter
				var base: Vector2 = curve[0]
				for j in 4: g.glow(base + ffwd * (12.0 + j * 26.0), pw * 0.55 - j * 3.0, Color(r[2], 0.28 - j * 0.05))
				t3_now = true
				_beam_motes(curve, pw, r)
		# a soft light along the beam
		for i in range(0, curve.size(), 3):
			g.glow(curve[i], 6.0 * gk + tw * 0.35, Color(r[2], 0.22))
		# the core: the Gemini shaft's even slice laid along each run of the curve. It stops short of the front so the
		# head sprite's rounded cap is the only thing there (Pat Dec 20 10:10 AM: the full-width shaft poked out either
		# side of the cap as square "shoulders")
		var core_end := 0.0
		for i in curve.size() - 1: core_end += curve[i].distance_to(curve[i + 1])
		core_end -= maxf(0.0, solid - 8.0)
		var walked := 0.0
		for i in curve.size() - 1:
			var a: Vector2 = curve[i]
			var b: Vector2 = curve[i + 1]
			var d := b - a
			var ln := d.length()
			if ln < 0.5: continue
			if walked >= core_end: break
			if walked + ln > core_end:
				b = a + d * ((core_end - walked) / ln)
				d = b - a
				ln = d.length()
			walked += ln
			if ln < 0.5: continue
			var ang := atan2(d.x, -d.y)
			var bq := Vector2(round(b.x), round(b.y))
			g.draw_set_transform(bq + _pn(), ang, Vector2(_tier_ease_x(tw), 1.0))
			g.draw_texture_rect_region(tex, Rect2(-tw * 0.5, -0.5, tw, ln + 1.0), Rect2(0, solid - 2.0, tw, 2.0), Color(1, 1, 1, _tier_flicker()))
			g.draw_set_transform(_pn())
		if g.talon_r2: _core_tell(curve, tw, nst, r, core_end)
		if g.talon_r2: _beam_tier_ripple(curve, tw, r)
		# the head at the front, the tail flames at the back
		var fang := atan2(ffwd.x, -ffwd.y)
		var fq := Vector2(round(front.x), round(front.y))
		g.draw_set_transform(fq + _pn(), fang, Vector2.ONE)
		g.draw_texture_rect_region(tex, Rect2(-tw * 0.5, -4.0, tw, solid), Rect2(0, 0, tw, solid))
		g.draw_set_transform(_pn())
		g.energy.glow_core(front - ffwd * 2.0, 6.0 * gk, Color(r[2], 0.7))
		var rear: Vector2 = curve[0]
		var rq := Vector2(round(rear.x), round(rear.y))
		g.draw_set_transform(rq + _pn(), atan2(f0.x, -f0.y), Vector2.ONE)
		var rest := minf(th - solid, back)
		if rest > 0.0: g.draw_texture_rect_region(tex, Rect2(-tw * 0.5, 0.0, tw, rest), Rect2(0, solid, tw, rest))
		g.draw_set_transform(_pn())
		# the birth at the hull (T3) while the newest spear leaves the muzzle
		if nst >= 3 and s.age < 0.07:
			var m: Vector2 = Vector2(s.x, s.y) - f0 * (s.age * 1000.0 - 6.0)
			var k: float = 1.0 - s.age / 0.07
			var pw2 := int(tw * 2.0)
			g.glow(m + f0 * 6.0, pw2 * 0.55 + 4.0, Color(r[2], 0.4 * k + 0.12))
			g.energy.glow_core(m, pw2 * 0.45, Color(r[2], 0.8))
			# (Pat Dec 20 10:46 AM: this short wide plume read as a square box at the nose; the round glow above stays)
			if not g.talon_r2: g.energy.draw_plume(m + f0 * 24.0, f0, int(pw2 * 1.35), 20.0, r, m.y, 0.9)
	if g.talon_r2: _t3_feel()

# a spear strike you can see and feel (Pat note43, Dec 19): an entry compression flash with shards thrown out
# sideways and a short burst on along the spear's line, a bronze shock ring on the charged spear; a low thud (a
# crack on the charged one) and a short rumble pulse. Visuals follow talon_fx, sound and rumble follow talon_feel.
# All rate-capped, drawn under the enemy bullets, and none of it touches damage or contact.
var strikes: Array = []          # {x, y, t0, ch}
var strike_rumble_t := -9.0

func _spear_strike(s, f) -> void:
	if s.kind != "spear" or not s.tw or demo: return
	if g.talon_fx and strikes.size() < 10:
		strikes.append({"x": s.x, "y": s.y, "t0": _now(), "ch": s.charged})
		var r := ramp()
		for sd in [-1.0, 1.0]:
			for i in (4 if g.talon_gem else 2):
				g.part(s.x, s.y, sd * g.fxr.randf_range(140.0, 260.0), g.fxr.randf_range(-120.0, 20.0), 0.16, 2.0, "spark", r[1] if i == 0 else r[0])
		g.part(s.x, s.y - 4.0, g.fxr.randf_range(-20.0, 20.0), -320.0, 0.12, 2.0, "spark", r[0])
	if g.talon_feel and g.talon_r2 and s.tr >= 3 and not s.charged:
		# T3 hits land deeper and heavier (Pat note47)
		g.sfx.play("tl_thud", 0.65, 0.05, 0.78, 60)
		if _now() - strike_rumble_t >= 0.08:
			strike_rumble_t = _now()
			g.rumble(0.35, 0.15, 0.05)
	elif g.talon_feel:
		g.sfx.play("tl_crack" if s.charged else "tl_thud", 0.7 if s.charged else 0.5, 0.05, 1.0, 60)
		if _now() - strike_rumble_t >= (0.09 if not s.charged else 0.05):
			strike_rumble_t = _now()
			if s.charged: g.rumble(0.45, 0.35, 0.07)
			else: g.rumble(0.25, 0.0, 0.04)

func _draw_strikes() -> void:
	var rc := _ring_cols()
	var r := ramp()
	var keep: Array = []
	for q in strikes:
		var age: float = _now() - q.t0
		var life := 0.16 if q.ch else 0.1
		if age < 0.0 or age > life: continue
		keep.append(q)
		var k: float = 1.0 - age / life
		var c := Vector2(q.x, q.y)
		var big := 2.0 if g.talon_gem else 1.0   # the rip-through scales with the big lance
		g.glow(c, (9.0 * k + 3.0) * big, Color(r[2], 0.45 * k))
		g.energy.glow_core(c, (9.0 * k + 3.0) * big, Color(r[2], 0.6 * k))
		g.energy.ring(c, (3.0 + 9.0 * (1.0 - k)) * big, r[2], r[4], 1.2 * big, k, k)
		if g.talon_gem:
			# the rip-through: a burst of the envelope punching on out past the hit along the spear's line
			g.energy.draw_plume(c - Vector2(0, 12.0 + 30.0 * (1.0 - k)), Vector2(0, -1), int(18 + 10 * k), 24.0 * k + 6.0, r, c.y, k)
		g.draw_circle(c, 1.8 * k, Color(r[0], k))
		for sd in [-1.0, 1.0]:
			_line(c + Vector2(sd * 3.0, 0), c + Vector2(sd * (6.0 + 10.0 * (1.0 - k)), -2.0), 1.4, Color(r[1], k))
		if q.ch:
			_hoop(c, Vector2(0, -1), 5.0 + 10.0 * (1.0 - k), 1.8 + 2.5 * (1.0 - k), Color(rc[0], k), Color(rc[1], 0.8 * k), 1.6)
	strikes = keep

func _draw_spear_charge() -> void:
	# the charged beat at the muzzle (gun_fx only): a bronze or yellow hoop snaps in round the nose and four short
	# lines draw inward, then it is gone (0.18 s); replaces the old ring that was left behind at the muzzle
	if pk_flash <= 0.0 or not g.alive or idx != 1: return
	if g.talon_gem and tier() < 2: return   # layers by tier: the bronze joins at T2
	var k := pk_flash / PK_FLASH
	var c: Vector2 = g.pos + Vector2(0, -26)
	var rc := _ring_cols()
	var rr := ramp()
	g.glow(c, 6.0 + 6.0 * k, Color(rr[2], 0.35 * k))
	_hoop(c, Vector2(0, -1), 3.0 + 9.0 * k, 1.2 + 2.6 * k, Color(rc[0], k), Color(rc[1], 0.8 * k), 1.8)
	for i in 4:
		var a := PI * 0.25 + i * PI * 0.5
		var dv := Vector2(cos(a), sin(a))
		_line(c + dv * (6.0 + 10.0 * k), c + dv * (3.0 + 6.0 * k), 1.4, Color(rr[1], k))


# ---------------------------------------------------------------- SPREAD: Plumage Pressure (Pat Dec 20, #17)
# ChatGPT's A+D hybrid masters (chatgpt/spread-art 8118318; Pat 18:17 CST "make them available on the git... make sure
# hes not afraid to add some energy to the energy currents and ethereal edges"). Looks only: angles, speed, cadence,
# counts, damage and hit areas are the same as before. Each slug: the sprite, nose along its flight; light on the glow
# node (a breathing aura, an emissive copy whose edges flicker, beads of white current surging tail to nose, a core
# highlight racing through); a torn wake behind it that breaks before the next slug (outer lanes shorter and fainter);
# wisps peeling off its rear folds; a short plasma spray where it strikes. F3 in play swaps to pure Liquid Radiance (D,
# d89215c) was the A/B on F3 until Pat picked the hybrid (removed). FLASHES SOFT tones the light down.
var spread_art := 0                    # 0 Plumage Pressure (Pat's pick, 19:30 CST Dec 20; pure D removed, in history at 012a851)
var sp_tex := {}
var sp_wisps: Array = []
var sp_sprays: Array = []
var sp_rng := RandomNumberGenerator.new()   # its own dice: the looks never move the game's or the effects' rolls
const SP_TEXEL := 0.8                  # the 4x masters, scaled to screen texels (drawn 1:1 on the 2x screen)

func _sp_tex(kind: String) -> ImageTexture:
	var k := "%s%d" % [kind, spread_art]
	if not sp_tex.has(k):
		var f := "res://art/fx_spread_plumage_%s.png" % ("lance" if kind == "lance" else "wing")
		var tx: Texture2D = load(f)
		var im: Image = tx.get_image()
		if im.is_compressed(): im.decompress()
		im.convert(Image.FORMAT_RGBA8)
		im.resize(int(round(im.get_width() * SP_TEXEL)), int(round(im.get_height() * SP_TEXEL)), Image.INTERPOLATE_LANCZOS)
		if spread_art == 0:
			# Pat note77: "color them a little deeper like the Liquid shots, just a tad darker from the energy edges":
			# the body's mid tones go deeper toward the liquid's teal, the brightest edges and core stay as they are
			for y in im.get_height():
				for x in im.get_width():
					var c := im.get_pixel(x, y)
					if c.a <= 0.0: continue
					var lum := 0.3 * c.r + 0.55 * c.g + 0.15 * c.b
					var dk := 0.6 + 0.4 * pow(lum, 2.4)
					im.set_pixel(x, y, Color(c.r * dk * 0.82, c.g * dk * 0.95, c.b * dk, c.a))
		sp_tex[k] = ImageTexture.create_from_image(im)
	return sp_tex[k]

func _sp_ph(s) -> float:
	return fmod(float(s.get_instance_id() % 997) * 0.71, TAU)

# the slug's frame: its centre, the angle off straight up, its size in world units, how far out its lane is (0 inner, 1 outer)
func _sp_frame(s) -> Dictionary:
	var v := Vector2(s.vx, s.vy)
	var ang := atan2(v.x, -v.y) if v.length() > 0.01 else 0.0
	if absf(ang) < 0.03: ang = 0.0   # straight ones stay on the pixel grid
	var tx := _sp_tex(s.kind)
	var sz := Vector2(tx.get_width(), tx.get_height()) * 0.5
	var lane := clampf(absf(ang) / 0.34, 0.0, 1.0)
	# Pat note77: the right side mirrors the left, so the tails turn outward on both sides
	var fl := Vector2(-1.0, 1.0) if s.kind == "wing" and s.vx > 0.01 else Vector2.ONE
	return {"c": Vector2(s.x, s.y), "a": ang, "sz": sz, "tx": tx, "lane": lane, "fl": fl,
		"u": Vector2(sin(ang), -cos(ang)), "n": Vector2(cos(ang), sin(ang))}

func _draw_spread(s, r: Array) -> void:
	var f := _sp_frame(s)
	var u: Vector2 = f.u
	var n: Vector2 = f.n
	var sz: Vector2 = f.sz
	var c: Vector2 = f.c
	var big: bool = s.kind == "lance"
	var ph := _sp_ph(s)
	# the torn wake: two broken runs behind the slug, wavering, the second fainter; it grows from the muzzle so it never
	# sits behind the ship, and the outer lanes run shorter (Muse: seven full wakes would be light again)
	var L: float = (30.0 if big else 24.0) * (1.0 - 0.45 * f.lane) * (1.3 if s.fk else 1.0)
	L = minf(L, s.age * 900.0)
	var tail0: float = sz.y * 0.62
	var runs := [[tail0, tail0 + L * 0.5, 1.0], [tail0 + L * 0.5 + 3.0, tail0 + L, 0.55 + 0.25 * sin(s.age * 47.0 + ph)]]
	for run in runs:
		var d0: float = run[0]
		var d1: float = run[1]
		if d1 <= d0: continue
		var steps := maxi(2, int((d1 - d0) / 3.0))
		var prev := Vector2.ZERO
		for j in steps + 1:
			var d: float = lerpf(d0, d1, float(j) / steps)
			var k: float = clampf((d - tail0) / maxf(1.0, L), 0.0, 1.0)
			var wob: float = sin(s.age * 38.0 + d * 0.45 + ph) * 1.4 * k
			var pt: Vector2 = c - u * (d - sz.y * 0.4) + n * wob
			if j > 0:
				var al: float = (1.0 - k) * (0.85 - 0.35 * f.lane) * run[2]
				var w: float = (2.6 if big else 2.0) * (1.0 - k * 0.7)
				g.draw_line(prev, pt, Color(r[3], al * 0.75), w + 1.0)
				g.draw_line(prev, pt, Color(r[2], al), w * 0.6)
				if k < 0.45: g.draw_line(prev, pt, Color(r[1], al * (1.0 - k / 0.45)), 0.8)
			prev = pt
	# the slug, nose along its flight
	var pn: Vector2 = _pn()
	g.draw_set_transform(c + pn, f.a, f.fl)
	g.draw_texture_rect(f.tx, Rect2(-sz.x * 0.5, -sz.y * 0.4, sz.x, sz.y), false)
	g.draw_set_transform(pn)

# light on the add-blend glow node
func draw_spread_light(node: CanvasItem) -> void:
	if idx != 0 or not g.spread2 or demo: return
	var r := ramp()
	var fk: float = g.menus.flash_k() if g.menus != null else 1.0
	var soft: Texture2D = node.soft
	for s in g.bolts:
		if s.kind != "wing" and s.kind != "lance": continue
		var f := _sp_frame(s)
		var sz: Vector2 = f.sz
		var big: bool = s.kind == "lance"
		var ph := _sp_ph(s)
		var flick: float = 0.5 + 0.5 * sin(s.age * 53.0 + ph * 3.0) * sin(s.age * 21.0 + ph)
		node.draw_set_transform(f.c, f.a, f.fl)
		# the aura round the body, breathing, a touch hotter on Focus
		var aw: float = sz.x * 1.9
		var ah: float = sz.y * 1.35
		node.draw_texture_rect(soft, Rect2(-aw * 0.5, -sz.y * 0.4 - ah * 0.12, aw, ah), false, Color(r[2], (0.3 + 0.14 * flick + (0.08 if s.fk else 0.0)) * fk))
		# the emissive copy: its folds and ethereal edges flare and fall back
		node.draw_texture_rect(f.tx, Rect2(-sz.x * 0.5, -sz.y * 0.4, sz.x, sz.y), false, Color(r[1], (0.16 + 0.26 * flick) * fk))
		# beads of white current surging tail to nose along the folds
		for q in (3 if big else 2):
			var t: float = fmod(s.age * 5.5 + q / 2.5 + ph, 1.0)
			var y: float = lerpf(sz.y * 0.55, -sz.y * 0.35, t)
			var x: float = sin(t * 7.0 + s.age * 20.0 + ph + q) * sz.x * 0.2
			var a: float = sin(PI * t) * 0.85 * fk
			var br: float = 2.2 if big else 1.8
			node.draw_texture_rect(soft, Rect2(x - br * 1.6, y - br * 2.2, br * 3.2, br * 4.4), false, Color(r[0], a))
			node.draw_line(Vector2(x, y + 3.0), Vector2(x * 0.7, y - 2.0), Color(1, 1, 1, a * 0.7), 0.8)
		# a highlight racing down the core now and then: a short hot dash, nose to tail
		var p: float = fmod(s.age * 4.5 + ph * 0.3, 1.0)
		if p < 0.4:
			var hy: float = lerpf(-sz.y * 0.35, sz.y * 0.45, p / 0.4)
			node.draw_line(Vector2(0, hy - 3.0), Vector2(0, hy + 3.0), Color(r[0], sin(PI * p / 0.4) * 0.8 * fk), 1.0)
		node.draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
	# wisps peeling off the rear folds
	for w in sp_wisps:
		var k: float = w.a / w.life
		var rr: float = 2.6 * (1.0 - k) + 0.8
		node.draw_texture_rect(soft, Rect2(w.x - rr, w.y - rr, rr * 2.0, rr * 2.0), false, Color(r[1] if k < 0.4 else r[2], 0.5 * (1.0 - k) * fk))
	# the plasma spray where a slug strikes: short streaks thrown back and aside from the hit, and a quick burst
	for e in sp_sprays:
		var k: float = (_now() - e.t0) / 0.2
		if k < 0.0 or k >= 1.0: continue
		var c := Vector2(e.x, e.y)
		var rb: float = (5.0 + 7.0 * k) * (1.3 if e.big else 1.0)
		node.draw_texture_rect(soft, Rect2(c.x - rb, c.y - rb, rb * 2.0, rb * 2.0), false, Color(r[1], 0.7 * (1.0 - k) * fk))
		node.draw_texture_rect(soft, Rect2(c.x - rb * 0.4, c.y - rb * 0.4, rb * 0.8, rb * 0.8), false, Color(r[0], (1.0 - k) * fk))
		for i in (7 if e.big else 5):
			var a: float = e.a + PI + (i - (3.0 if e.big else 2.0)) * 0.42 + sin(e.seed + i * 1.7) * 0.2
			var len: float = (6.0 + 5.0 * absf(sin(e.seed * 3.0 + i))) * (0.4 + 0.6 * k) * (1.4 if e.big else 1.0)
			var d := Vector2(cos(a), sin(a))
			var p0 := c + d * len * 0.35 * k
			node.draw_line(p0, c + d * len, Color(r[0] if i % 2 == 0 else r[1], 0.9 * (1.0 - k) * fk), 1.0)

func _spread_spray(s) -> void:
	if demo or sp_sprays.size() >= 40: return
	sp_sprays.append({"x": s.x, "y": s.y, "a": atan2(-s.vy, -s.vx) + PI, "t0": _now(), "big": s.kind == "lance", "seed": sp_rng.randf() * TAU})
	var r := ramp()
	for i in 2:
		g.part(s.x, s.y, sp_rng.randf_range(-50.0, 50.0), sp_rng.randf_range(20.0, 80.0), 0.22, 1.0, "ember", r[0] if i == 0 else r[1])

func _spread_tick(dt: float) -> void:
	for w in sp_wisps:
		w.a += dt
		w.x += w.vx * dt
		w.y += w.vy * dt
		w.vx *= 1.0 - 3.0 * dt
	sp_wisps = sp_wisps.filter(func(w): return w.a < w.life)
	sp_sprays = sp_sprays.filter(func(e): return _now() - e.t0 < 0.2)
	if demo: return
	for s in g.bolts:
		if s.kind != "wing" and s.kind != "lance": continue
		if sp_rng.randf() > (0.5 if s.kind == "lance" else 0.3) * 60.0 * dt: continue
		var u := Vector2(s.vx, s.vy).normalized()
		var n := Vector2(-u.y, u.x)
		var hy: float = 18.0 if s.kind == "lance" else 15.0     # about the slug's half length, world units
		var hx: float = 4.5 if s.kind == "lance" else 3.5
		var sd := -1.0 if sp_rng.randf() < 0.5 else 1.0
		var at: Vector2 = Vector2(s.x, s.y) - u * hy + n * sd * hx
		var vel: Vector2 = -u * sp_rng.randf_range(30.0, 70.0) + n * sd * sp_rng.randf_range(15.0, 40.0)
		sp_wisps.append({"x": at.x, "y": at.y, "vx": vel.x, "vy": vel.y, "a": 0.0, "life": sp_rng.randf_range(0.18, 0.32)})
	if sp_wisps.size() > 140: sp_wisps = sp_wisps.slice(sp_wisps.size() - 140)


# ---------------------------------------------------------------- PEARL: Nacre Clasp (Pat's pick, Dec 20 19:42 CST; #17)
# ChatGPT's masters (chatgpt/pearl-art 2e9d400): silver nacre clasps, dark cradle, a luminous pearl core. Looks only:
# the ten groups, SP_SLOT V, SP_R, launch/return/stagger timings, tier cadence and damage are unchanged. A plate group
# that lifts off shows as a closed clasp easing off the hull, opens on its way into the V (closed, half, open), and
# folds shut again on its way home; the shell plates stay as they are (Muse: the plate count is play information).
# The centre pair draws at 0.72 (their slots sit 7.7 apart). Seeds are pearl-white with a dark bronze rim so they hold
# on pale hull and never read as medals; the full seed only where big. Light on the glow node; FLASHES SOFT aware.
var pl_tex := {}
var sp_fire_t := [-9.0, -9.0, -9.0, -9.0, -9.0, -9.0, -9.0, -9.0, -9.0, -9.0]
const PL_RIM := Color(0.16, 0.11, 0.09, 0.9)

func _pl(name: String) -> ImageTexture:
	if not pl_tex.has(name):
		var tx: Texture2D = load("res://art/fx_pearl_%s.png" % name)
		var im: Image = tx.get_image()
		if im.is_compressed(): im.decompress()
		im.convert(Image.FORMAT_RGBA8)
		im.resize(int(round(im.get_width() * 0.5)), int(round(im.get_height() * 0.5)), Image.INTERPOLATE_LANCZOS)
		pl_tex[name] = ImageTexture.create_from_image(im)
	return pl_tex[name]

# where group q's clasp is and which face it shows: {at, tex, al, sc}
func _clasp(q: int) -> Dictionary:
	var u: float = sp_u[q]
	var sc := sp_slot_scale(q)
	if u < SP_SPLIT:
		var pc: Array = SP_PC[q]
		var l := maxf(1.0, Vector2(pc[0], pc[1]).length())
		var e := _sp_ease(u / SP_SPLIT)
		var off := Vector2(pc[0], pc[1]) + Vector2(pc[0], pc[1]) / l * SP_LIFT * e
		return {"at": g.pos + off * SHIP_S, "tex": "nacre_closed", "al": e, "sc": sc}
	var v := (u - SP_SPLIT) / (1.0 - SP_SPLIT)
	return {"at": sp_drone_at(q), "tex": "nacre_closed" if v < 0.45 else ("nacre_half" if v < 0.8 else "nacre_open"), "al": 1.0, "sc": sc}

# Pat note89 (Dec 21): a small engine under each clasp, the Hunter's own flame (hunter.gd _engines) at drone size:
# a hot white core at the nozzle with a soft glow, then the cyan flame stepping narrower, flickering on its own beat
func _clasp_engine(nz: Vector2, sc: float, al: float, q: int) -> void:
	if al <= 0.05: return
	var FL: Array = g.hunter.FL if g.hunter != null else [Color.WHITE, Color.WHITE, Color.WHITE, Color.WHITE]
	var flick := (int(floor(_now() * 24.0 + q * 1.3)) % 3) - 1
	var L := maxi(3, int(round((6.0 + flick) * sc)))
	var x0 := roundf(nz.x)
	var y0 := roundf(nz.y)
	g.glow(Vector2(x0, y0 + 1.5), 4.5 * sc, Color(FL[1], 0.45 * al))
	for rr in L:
		var u := float(rr) / L
		var w := 5 if u < 0.35 else (3 if u < 0.75 else 1)
		var x := x0 - 2.0 + (5 - w) / 2
		g.draw_rect(Rect2(x, y0 + rr, w, 1), Color(FL[3] if w > 1 else FL[2], al))
		if w >= 3: g.draw_rect(Rect2(x + 1, y0 + rr, w - 2, 1), Color(FL[2] if rr > 2 else FL[1], al))
		if w >= 5: g.draw_rect(Rect2(x + 2, y0 + rr, 1, 1), Color(Color.WHITE if rr <= 1 else FL[0], al))

func _draw_clasps() -> void:
	var pn: Vector2 = _pn()
	for q in 10:
		if sp_u[q] <= 0.0 or not sp_full(q):
			continue
		var c := _clasp(q)
		var tx := _pl(c.tex)
		var sz: Vector2 = Vector2(tx.get_width(), tx.get_height()) * 0.5 * float(c.sc)
		var at: Vector2 = c.at
		_clasp_engine(at + Vector2(0, sz.y * 0.36), float(c.sc), float(c.al), q)
		g.draw_texture_rect(tx, Rect2(at.x - sz.x * 0.5, at.y - sz.y * 0.5, sz.x, sz.y), false, Color(1, 1, 1, c.al))
	# a clasp knocked off by a red dart tumbles away open, fading
	for e in sp_fx:
		var tx := _pl("nacre_open")
		var sz := Vector2(tx.get_width(), tx.get_height()) * 0.5
		g.draw_set_transform(Vector2(e.x, e.y) + pn, e.rot, Vector2.ONE)
		g.draw_texture_rect(tx, Rect2(-sz.x * 0.5, -sz.y * 0.5, sz.x, sz.y), false, Color(1, 1, 1, 1.0 - pow(e.t / e.life, 2.0)))
		g.draw_set_transform(pn)

func _draw_pearl_seed(s) -> void:
	var v := Vector2(s.vx, s.vy)
	var ang := atan2(v.x, -v.y) if v.length() > 0.01 else 0.0
	if absf(ang) < 0.03: ang = 0.0
	var tx := _pl("seed_full" if s.big else "seed")
	var sz := Vector2(tx.get_width(), tx.get_height()) * 0.5
	var cy: float = (29.0 / 64.0) if s.big else 0.5          # the luminous body's centre in the texture
	var pn: Vector2 = _pn()
	var u := Vector2(sin(ang), -cos(ang))
	var c := Vector2(s.x, s.y)
	# a short energy tail, pearl-white to cyan, never a stream
	var tl: float = minf((7.0 if s.big else 5.0), s.age * 800.0)
	var r: Array = WPN[4].ramp
	g.draw_line(c - u * sz.y * 0.4, c - u * (sz.y * 0.4 + tl), Color(Color8(0x8f, 0xe4, 0xff), 0.45), 2.0 if s.big else 1.4)
	g.draw_line(c - u * sz.y * 0.4, c - u * (sz.y * 0.4 + tl * 0.6), Color(r[0], 0.7), 0.8)
	g.draw_set_transform(c + pn, ang, Vector2.ONE)
	# the dark bronze rim first, then the seed (Muse: holds on pale hull, never a medal)
	var k := 1.22
	g.draw_texture_rect(tx, Rect2(-sz.x * 0.5 * k, -sz.y * cy * k, sz.x * k, sz.y * k), false, PL_RIM)
	g.draw_texture_rect(tx, Rect2(-sz.x * 0.5, -sz.y * cy, sz.x, sz.y), false)
	g.draw_set_transform(pn)

# light on the add-blend glow node: each seed's pearl core, the ready clasps' cores breathing, currents round them,
# and a short flash where a clasp fires
func draw_pearl_light(node: CanvasItem) -> void:
	if idx != 4 or not g.pearl2 or demo: return
	var fk: float = g.menus.flash_k() if g.menus != null else 1.0
	var soft: Texture2D = node.soft
	var pw := Color(1.0, 0.98, 0.95)
	var cy := Color8(0x8f, 0xe4, 0xff)
	for s in g.bolts:
		if s.kind != "pearl": continue
		# Pat note80: "a little soft glow around the bead... to jazz them up": a soft halo with a faint cyan rim of
		# light, and a hot pearl core, breathing a little in flight
		var br: float = 0.85 + 0.15 * sin(s.age * 31.0 + s.x * 0.2)
		var rr: float = (13.0 if s.big else 10.0) * br
		node.draw_texture_rect(soft, Rect2(s.x - rr, s.y - rr, rr * 2.0, rr * 2.0), false, Color(cy, 0.3 * fk))
		rr *= 0.62
		node.draw_texture_rect(soft, Rect2(s.x - rr, s.y - rr, rr * 2.0, rr * 2.0), false, Color(pw, 0.55 * fk))
		rr *= 0.45
		node.draw_texture_rect(soft, Rect2(s.x - rr, s.y - rr, rr * 2.0, rr * 2.0), false, Color(pw, 0.85 * fk))
	for q in 10:
		if sp_u[q] <= 0.0 or not sp_full(q): continue
		var c := _clasp(q)
		var at: Vector2 = c.at
		var open: float = 1.0 if c.tex == "nacre_open" else (0.5 if c.tex == "nacre_half" else 0.0)
		if open <= 0.0: continue
		var ph := q * 0.9
		var br: float = 0.5 + 0.5 * sin(_now() * 7.0 + ph)
		var rr: float = (5.0 + 2.0 * br) * c.sc
		node.draw_texture_rect(soft, Rect2(at.x - rr, at.y - rr, rr * 2.0, rr * 2.0), false, Color(pw, (0.3 + 0.3 * br) * open * fk))
		# currents: two short cyan-white arcs racing round the core, flickering
		for j in 2:
			var a0: float = _now() * (9.0 if j == 0 else -11.0) + ph + j * PI
			node.draw_arc(at, 4.2 * c.sc, a0, a0 + 1.1, 6, Color(cy, (0.35 + 0.4 * br) * open * fk), 1.0)
		var ft: float = _now() - float(sp_fire_t[q])
		if ft >= 0.0 and ft < 0.08:
			var tx := _pl("flash")
			var fs: float = 16.0 * c.sc * (0.8 + 0.6 * ft / 0.08)
			node.draw_texture_rect(tx, Rect2(at.x - fs * 0.5, at.y - 8.0 - fs * 0.5, fs, fs), false, Color(1, 1, 1, (1.0 - ft / 0.08) * 0.85 * fk))


# ---------------------------------------------------------------- LEECH: Devouring Wake (Pat's pick C, Dec 20; #17)
# ChatGPT's masters (chatgpt/leech-art b37edd6): a dark asymmetric void at the head, ultraviolet-white currents drawn
# forward into it, a torn plasma wake behind. Side shots pick their face by the depth they were fired at (D1 narrow,
# D2 wider twin filaments, D3 branching and violent); the apex leechmaw has its own maw; the centre braid keeps both
# procedural strands with a small void head. Body in normal alpha (the dark core is pigment, so it holds on pale
# hull); light, flicker and the siphon currents on the glow node. Left-side shots mirror the right. Looks only: paths,
# wave, counts, cadence, damage, hit areas, frenzy timing and the siphon (pink only, 45 px, capped) are unchanged.
var lv_tex := {}
const LV_ANCHOR := {"d1": Vector2(29, 35), "d2": Vector2(38, 43), "d3": Vector2(44, 50), "braid_head": Vector2(21, 17), "maw": Vector2(57, 60), "current": Vector2(36, 44)}
# The Hollow's shots (Pat's pick, ChatGPT c70566f): Null Seed, bent Eclipse, wider Void, the apex Tidal Scar
const LH_ANCHOR := {"d1": Vector2(24, 38), "d2": Vector2(33, 57), "d3": Vector2(40, 66), "braid_head": Vector2(18, 29), "maw": Vector2(32, 75)}

func _lv(name: String) -> ImageTexture:
	if not lv_tex.has(name):
		var tx: Texture2D = load(("res://art/fx_leech_hollow_%s.png" if name.begins_with("h_") else "res://art/fx_leech_devour_%s.png") % name.trim_prefix("h_"))
		var im: Image = tx.get_image()
		if im.is_compressed(): im.decompress()
		im.convert(Image.FORMAT_RGBA8)
		im.resize(int(round(im.get_width() * 0.5)), int(round(im.get_height() * 0.5)), Image.INTERPOLATE_LANCZOS)
		lv_tex[name] = ImageTexture.create_from_image(im)
	return lv_tex[name]

# the face, its heading and the world rect around its head point: {n, ang, fl, rect}
func _devour_frame(s) -> Dictionary:
	var n: String = "maw" if s.kind == "leechmaw" else ("braid_head" if s.braid else "d%d" % clampi(s.depth, 1, 3))
	var v := Vector2(s.vx, s.vy)
	var ang := atan2(v.x, -v.y) if v.length() > 0.01 else 0.0
	if not s.braid and s.kind != "leechmaw": ang += sin(s.age * 11.0 + s.ph) * 0.14   # the hungry lean of the wave
	var k := 0.85 if s.focus_flag and not s.braid else 1.0          # Focus packs them close: draw a touch smaller
	var hl: bool = g.hollow_on
	var tx := _lv(("h_" + n) if hl else n)
	var sz := Vector2(tx.get_width(), tx.get_height()) * 0.5 * k        # 4x master -> world units
	var an: Vector2 = (LH_ANCHOR[n] if hl else LV_ANCHOR[n]) * 0.25 * k   # anchor in world units from the top-left
	var fl := Vector2(-1.0, 1.0) if s.sd < 0.0 else Vector2.ONE
	return {"n": n, "tx": tx, "ang": ang, "fl": fl, "rect": Rect2(-an.x, -an.y, sz.x, sz.y),
		"head": Vector2(s.x, s.y - 4.0)}

func _draw_devour(s, r: Array) -> void:
	var f := _devour_frame(s)
	var pn: Vector2 = _pn()
	if s.braid:
		# both strands stay procedural (their crossings and occlusion), the void head sits on top
		var length := 52.0 if s.depth >= 3 else (46.0 if s.depth == 2 else 40.0)
		var amp := 6.0 if s.depth >= 3 else (4.5 if s.depth == 2 else 3.0)
		for front_pass in [false, true]:
			for sd in [-1.0, 1.0]:
				var dist := 4.0
				while dist < length - 2.0:
					var th = s.age * 14.0 + s.ph - dist * TAU / 20.0
					var th2 = s.age * 14.0 + s.ph - (dist + 2.0) * TAU / 20.0
					if (sd * cos(th) > 0.0) == front_pass:
						var taper := 1.0 - dist / length * 0.65
						var col := Color(r[1], 0.95) if front_pass else Color(r[2], 0.5)
						if g.hollow_on: col = Color(0.88, 0.88, 1.0, 0.9) if front_pass else Color(0.36, 0.28, 0.58, 0.45)   # pale silver folds, dark between
						col.a *= 0.35 + 0.65 * taper
						var p0 := Vector2(s.x + sd * amp * sin(th) * (1.0 - dist / length * 0.55), s.y - 4.0 + dist)
						var p1 := Vector2(s.x + sd * amp * sin(th2) * (1.0 - (dist + 2.0) / length * 0.55), s.y - 2.0 + dist)
						_line(p0, p1, ((1.7 if front_pass else 1.4) + (0.3 if s.depth >= 2 else 0.0)) * taper + 0.4, col)
						if front_pass and taper > 0.55 and not g.hollow_on: _line(p0, p1, 0.8, Color(r[0], col.a))
					dist += 2.0
	g.draw_set_transform(f.head + pn, f.ang, f.fl)
	g.draw_texture_rect(f.tx, f.rect, false)
	g.draw_set_transform(pn)

func draw_leech_light(node: CanvasItem) -> void:
	if idx != 5 or not g.leech2 or demo: return
	var r := ramp()
	var fk: float = g.menus.flash_k() if g.menus != null else 1.0
	var soft: Texture2D = node.soft
	for s in g.bolts:
		if s.kind != "leech" and s.kind != "leechmaw": continue
		if _filaments_enabled(): continue  # edge luminosity baked into the filament; no old floating drop halo
		var f := _devour_frame(s)
		var flick: float = 0.5 + 0.5 * sin(s.age * 47.0 + s.ph * 3.0) * sin(s.age * 19.0 + s.ph)
		var big: float = 1.6 if s.kind == "leechmaw" else (0.8 if s.braid else 0.9 + 0.2 * s.depth)
		# a violet halo round the hungry head (no fog: small and soft)
		if g.hollow_on:
			# no full additive copy (it would wash out the aperture): a faint lilac rim of light and a small silver glint
			# that travels round the rim
			var rh: float = 7.0 * big
			node.draw_texture_rect(soft, Rect2(f.head.x - rh, f.head.y - rh, rh * 2.0, rh * 2.0), false, Color(0.55, 0.45, 0.85, (0.12 + 0.06 * flick) * fk))
			var ga: float = s.age * 6.0 + s.ph
			var gp: Vector2 = f.head + Vector2(cos(ga) * 2.5 * big, sin(ga) * 3.0 * big - 1.0)
			node.draw_texture_rect(soft, Rect2(gp.x - 2.0, gp.y - 2.0, 4.0, 4.0), false, Color(0.92, 0.93, 1.0, (0.35 + 0.4 * flick) * fk))
			continue
		var rr: float = 9.0 * big
		node.draw_texture_rect(soft, Rect2(f.head.x - rr, f.head.y - rr * 0.9, rr * 2.0, rr * 2.0), false, Color(r[2], (0.18 + 0.1 * flick) * fk))
		# the currents flare: an additive copy of the face, flickering, so the ultraviolet-white edges crackle
		node.draw_set_transform(f.head, f.ang, f.fl)
		node.draw_texture_rect(f.tx, f.rect, false, Color(r[1], (0.2 + 0.35 * flick) * fk))
		node.draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
	# the siphon: thin currents flowing from each pink seed it is pulling, in toward the Hunter's heart
	if not g.focus or not g.alive: return
	var cur := _lv("current")
	var n := 0
	for b in g.shots:
		if b.red: continue
		var dv := Vector2(g.pos.x - b.x, g.pos.y - b.y)
		var d := dv.length()
		if d >= SIPHON_R or d <= g.GRAZE_R: continue
		n += 1
		if n > 14: break
		if g.hollow_on:
			# a short inward wake behind each pulled seed, silver into lilac, toward the Hollow
			var u := dv / d
			var tail := Vector2(b.x, b.y) - u * 7.0
			node.draw_line(tail, Vector2(b.x, b.y) + u * 2.0, Color(0.55, 0.45, 0.85, 0.45 * fk), 2.0)
			node.draw_line(tail + u * 3.0, Vector2(b.x, b.y) + u * 2.0, Color(0.9, 0.9, 1.0, 0.6 * fk), 1.0)
			continue
		var a := atan2(dv.x, -dv.y)
		var mid := Vector2(b.x, b.y) + dv * 0.5
		var len: float = d * 0.9
		var ph: float = fmod(_now() * 3.0 + b.x * 0.05, 1.0)
		node.draw_set_transform(mid, a, Vector2(0.6, len / 22.0))
		node.draw_texture_rect(cur, Rect2(-9.0, -11.0, 18.0, 22.0), false, Color(r[1], (0.45 + 0.3 * sin(ph * TAU)) * fk))
		node.draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
		# a mote running the current toward the heart
		var q := Vector2(b.x, b.y) + dv * ph
		node.draw_texture_rect(soft, Rect2(q.x - 2.5, q.y - 2.5, 5.0, 5.0), false, Color(r[0], 0.8 * sin(ph * PI) * fk))
