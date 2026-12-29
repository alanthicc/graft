extends RefCounted
# HO-09 (#17): the effects system, moved out of game.gd unchanged (Dec 19, Pat "Start the tidy-up"): blasts, smoke,
# sparks, chips, hit splashes, husks, boss death rings, the particle tick and draw. game.gd keeps one-line forwards with
# the old names (g.part, g.explode, g.parts ...), so family scripts, menus and weapons call it as before. The effects
# dice (fxr) stay on the game, so the draw order of random numbers, and with it every test run, is unchanged.
var g
var fxr: RandomNumberGenerator         # the game's effects dice (g.fxr), typed here

func _init(game) -> void:
	g = game
	fxr = game.fxr

class Part:
	var x: float
	var y: float
	var vx: float
	var vy: float
	var life: float
	var max: float
	var size: float
	var kind: String                   # fire, smoke, chip, spark, bloom, splat, spl, wst, ring
	var col: Color
	var ramp: Array = []               # a splash's own five-step colour ramp, hot to cool
	var ang: float = 0.0
	var big: bool = false
	var wait: float = 0.0              # held back this long before it starts (a staggered blast)
	var key: String = ""               # a drawn blast's frame key ("xp_x1_")
	var n: int = 0                     # its frame count
	var burn: bool = false             # a burning chunk trails smoke
	var sx: float = 0.0                # a leechmote's start, side and phase (weapons.gd)
	var sy: float = 0.0
	var sd: float = 0.0
	var ph: float = 0.0

var parts: Array[Part] = []
var rings_fx: Array = []               # boss death shockwaves: {x, y, a}
var pay_rings: Array = []              # a big throw's payoff: gold rings out from where it ended {x, y, a, r, w}

# ---------------------------------------------------------------- particles: blasts, smoke, chips, sparks
# Fire on the shared fire ramp (butter yellow, orange, ember red), kept clear of pickup gold and bullet pink, and
# drawn under the bullets so a bullet is always the brightest thing on screen.
const FIRE := [Color8(255, 204, 110), Color8(255, 154, 60), Color8(200, 70, 42)]
const SMOKE := Color8(58, 48, 54)
const BONE_CHIP := [Color8(216, 207, 192), Color8(168, 156, 138), Color8(110, 100, 88), Color8(122, 40, 52)]
const PART_CAP := 1400

# a sprite left behind for a moment, fading as it drifts (a pod's open husk after it bursts)
func husk(key: String, x: float, y: float, vx: float, vy: float, life: float) -> void:
	if parts.size() >= PART_CAP:
		g.cap_parts += 1
		return
	if not g.tex.has(key): return
	var q := Part.new()
	q.x = x; q.y = y; q.vx = vx; q.vy = vy; q.life = life; q.max = life; q.kind = "husk"; q.key = key
	parts.append(q)

func part(x: float, y: float, vx: float, vy: float, life: float, size: float, kind: String, col: Color) -> void:
	if parts.size() >= PART_CAP:
		g.cap_parts += 1
		return
	var q := Part.new()
	q.x = x; q.y = y; q.vx = vx; q.vy = vy; q.life = life; q.max = life; q.size = size; q.kind = kind; q.col = col
	parts.append(q)

# Hit splash (HTML 08b-heat.js shotSplash; Pat, Dec 12: "a splash of your firing weapon type", then "Generous"): every
# hit throws a splash of the shot's own energy back off what it struck, in its own colours: a flat splat along the
# surface, a hot flare in a soft halo, the hunter's impact star and ring, and droplets sprayed back toward the shooter
# and out along the surface, cooling down the ramp. Small and quick, drawn under the enemy bullets.

func splash(x: float, y: float, vx: float, vy: float, ramp: Array, big: bool) -> void:
	if parts.size() > 1000: return
	var sp := maxf(1.0, Vector2(vx, vy).length())
	var ux := vx / sp
	var uy := vy / sp
	var back := atan2(-uy, -ux)
	var m := (1.35 if big else 1.0) * 1.35
	var pk := 2.0 / 3.0        # hit splashes last 2/3 as long (#17, Pat Dec 19 17:53 "put in your recommended glow amount")
	var q := _part_r(x, y, 0.0, 0.0, 0.13 * pk, 8.0 * m, "splat", ramp)
	q.ang = back + PI / 2.0
	part(x - ux * 3.0, y - uy * 3.0, 0.0, 0.0, 0.14 * pk, 6.5 * m, "bloom", Color(ramp[2], 0.4))
	part(x - ux * 2.0, y - uy * 2.0, 0.0, 0.0, 0.1 * pk, 3.5 * m, "bloom", ramp[1])
	_part_r(x - ux * 2.0, y - uy * 2.0, 0.0, 0.0, 0.1 * pk, 9.0 if big else 7.0, "wst", ramp)
	var rq := _part_r(x, y, 0.0, 0.0, 0.14 * pk, 15.0 if big else 11.0, "ring", ramp)
	rq.col = Color(ramp[1], 0.75)
	var n := (13 if big else 10) + (1 if fxr.randf() < 0.5 else 0)
	for i in n:
		var side := i < 4
		var a := back + ((1.0 if i & 1 else -1.0) * fxr.randf_range(1.05, 1.5) if side else fxr.randf_range(-0.95, 0.95))
		var v := (fxr.randf_range(150, 240) if side else fxr.randf_range(200, 380)) * m
		var d := _part_r(x, y, cos(a) * v, sin(a) * v, fxr.randf_range(0.2, 0.36) * pk, 1.0, "spl", ramp)
		d.big = i % 3 == 0

func _part_r(x: float, y: float, vx: float, vy: float, life: float, size: float, kind: String, ramp: Array) -> Part:
	var q := Part.new()
	q.x = x; q.y = y; q.vx = vx; q.vy = vy; q.life = life; q.max = life; q.size = size; q.kind = kind
	q.col = ramp[0]; q.ramp = ramp
	if parts.size() < PART_CAP: parts.append(q)
	return q


func spark(x: float, y: float, n: int, col: Color, spd: float) -> void:
	for i in n:
		var a := fxr.randf() * TAU
		var v := fxr.randf_range(0.3, 1.0) * spd
		part(x, y, cos(a) * v, sin(a) * v, fxr.randf_range(0.2, 0.45), 1.0, "spark", col)

func smoke(x: float, y: float, col: Color = SMOKE) -> void:
	part(x + fxr.randf_range(-4, 4), y + fxr.randf_range(-4, 4), fxr.randf_range(-10, 10), fxr.randf_range(-35, -10), 0.9, fxr.randf_range(3, 7), "smoke", col)

func chips(x: float, y: float, n: int, spd: float) -> void:
	for i in n:
		var a := fxr.randf() * TAU
		var v := fxr.randf_range(0.4, 1.0) * spd
		part(x, y, cos(a) * v, sin(a) * v + 30.0, fxr.randf_range(0.45, 0.9), 2.0 if fxr.randf() < 0.35 else 1.0, "chip", BONE_CHIP[fxr.randi() % BONE_CHIP.size()])

# The blast: Gemini's round rendered fireball (Pat Dec 19, tools/art/fx/gemini_blast_cut.py: three sizes, 16 frames,
# eight turns and flips), smaller blasts popping round a big one, torn hull chunks flung out (some burning and trailing
# smoke), embers down the fire ramp and a few wine droplets. Frame times keep each size's run as long as the old splat's.
const BLAST := [["l", 16, 0.062], ["x", 16, 0.065], ["h", 16, 0.077]]
const EMBER := [Color8(0xff, 0xfe, 0xf8), Color8(0xff, 0xe2, 0xa8), Color8(0xff, 0xcc, 0x6e), Color8(0xff, 0xaa, 0x38), Color8(0xff, 0x8c, 0x26), Color8(0xfa, 0x6a, 0x1e)]
const DEBRIS := [Color8(0x34, 0x2a, 0x32), Color8(0x4a, 0x3e, 0x46), Color8(0x22, 0x1a, 0x20), Color8(0x62, 0x6d, 0x7b)]
const GOO := Color8(0x98, 0x1f, 0x31)

func blast_sprite(x: float, y: float, k: float, wait: float = 0.0) -> void:
	var b: Array = BLAST[0 if k < 0.8 else (1 if k < 1.5 else 2)]
	var key := "xp_%s%d_" % [b[0], fxr.randi() % 8]
	if not g.tex.has(key + "0") or parts.size() >= PART_CAP: return
	var q := Part.new()
	q.x = x; q.y = y; q.vx = fxr.randf_range(-4, 4); q.vy = 12.0; q.kind = "xp"; q.key = key; q.n = b[1]
	q.life = b[1] * b[2]; q.max = q.life; q.wait = wait
	parts.append(q)

var dying = null                       # the enemy whose blast this is, while damage() asks for it
func explode(x: float, y: float, k: float = 1.0) -> void:
	if k >= 3.0:
		g.sfx.play("sx_guardian_death", 1.05, 0.0, 1.0, 4000)
		g.sfx.duck(0.15, 2.8)
	elif k >= 1.2 and not (g.blasts != null and g.blasts.sounds()):
		g.sfx.play("sx_big_enemy", 1.0, 0.06, 1.0, 70)
	var rs := sqrt(k)
	if k >= 3.0: g.rumble(1.0, 1.0, 0.9)          # a boss going down
	elif k >= 1.2: g.rumble(0.3, 0.05, 0.12)      # a big enemy
	if g.blasts != null and g.blasts.on and g.show == null and not g.blasts.skips(dying):
		if dying != null: g.blasts.kill(dying)
		else: g.blasts.pop(x, y, k)
		return
	blast_sprite(x, y, k)
	if k >= 1.2:
		for i in (2 if k < 2.0 else 4):
			var a := fxr.randf() * TAU
			var d := fxr.randf_range(8, 16) * rs * 2.2
			blast_sprite(x + cos(a) * d, y + sin(a) * d, 0.7, 0.07 + i * fxr.randf_range(0.05, 0.1))
	for i in int(round(2 + 2.5 * k)):
		var a := fxr.randf() * TAU
		var v := fxr.randf_range(70, 230) * rs
		part(x, y, cos(a) * v, sin(a) * v, fxr.randf_range(0.5, 1.1), fxr.randf_range(1.2, 2.6) * rs, "debris", DEBRIS[fxr.randi() % 4])
		if not parts.is_empty() and parts[-1].kind == "debris": parts[-1].burn = fxr.randf() < 0.65
	for i in mini(18, int(round(6 * k))):
		var a := fxr.randf() * TAU
		var v := fxr.randf_range(60, 260) * k
		part(x, y, cos(a) * v, sin(a) * v, fxr.randf_range(0.25, 0.7), fxr.randf_range(1.2, 2.6) * rs, "ember", EMBER[fxr.randi() % 6])
	for i in int(round(1.5 * k)):
		var a := fxr.randf() * TAU
		var v := fxr.randf_range(30, 110) * k
		part(x, y, cos(a) * v, sin(a) * v, fxr.randf_range(0.5, 0.9), fxr.randf_range(2, 3.5) * rs, "goo", GOO)

func death_ring(x: float, y: float) -> void:
	# the shockwave of a boss's bloom: the air itself bends the scenery as it races out (areas.gd, shaders/area_grade.gdshader).
	# The two drawn circles before it were flat (Pat, Dec 22). Only the Admiral keeps them until it is replaced (and headless runs)
	rings_fx.append({"x": x, "y": y, "a": 0.0, "flat": not g.areas.on or (g.blasts != null and g.blasts.skips(null))})
const WAVE := 0.8

func crit_sparks(x: float, y: float, dt: float) -> void:
	# a boss gone critical: sparks drawn into its core
	for i in 3:
		var a := fxr.randf() * TAU
		var r := fxr.randf_range(70, 140)
		part(x + cos(a) * r, y + sin(a) * r, -cos(a) * r * 3.2, -sin(a) * r * 3.2, 0.3, 1.0, "spark", Color8(0xff, 0xe6, 0xf2))

func pay_ring(x: float, y: float, r: float, w: float, wait: float = 0.0) -> void:
	pay_rings.append({"x": x, "y": y, "a": -wait, "r": r, "w": w})

func _draw_rings() -> void:
	for R in pay_rings:      # gold, never pink or red: the payoff, not a shockwave
		if R.a < 0.0: continue
		var k: float = minf(1.0, R.a / 0.6)
		var r: float = 12.0 + R.r * (1.0 - (1.0 - k) * (1.0 - k))
		g.energy.ring(Vector2(R.x, R.y), r, Color8(0xff, 0xf0, 0xc0), Color8(0xc8, 0x8a, 0x2a), R.w * (1.0 - k) + 1.0, 1.0 - k, 0.9 * (1.0 - k))
	for R in rings_fx:
		if not R.flat: continue
		var k: float = minf(1.0, R.a / 0.7)
		var r := 20.0 + 300.0 * (1.0 - (1.0 - k) * (1.0 - k))
		g.energy.ring(Vector2(R.x, R.y), r * 0.86, Color8(0xff, 0x9a, 0xc0), Color8(0x9a, 0x2a, 0x6a), 2.0 + 6.0 * (1.0 - k), 0.0, 0.7 * (1.0 - k))
		g.energy.ring(Vector2(R.x, R.y), r, Color8(0xff, 0xe6, 0xf2), Color8(0xff, 0x6e, 0xc0), 1.5 + 3.5 * (1.0 - k), 1.0 - k, 1.0 - k)

func _tick_parts(dt: float) -> void:
	for R in rings_fx: R.a += dt
	for R in pay_rings: R.a += dt
	pay_rings = pay_rings.filter(func(R): return R.a < 0.6)
	rings_fx = rings_fx.filter(func(R): return R.a < (0.7 if R.flat else WAVE))
	var keep: Array[Part] = []
	var add: Array[Part] = []
	for q in parts:
		if q.wait > 0.0:
			q.wait -= dt
			keep.append(q)
			continue
		q.life -= dt
		if q.life <= 0.0: continue
		match q.kind:
			"smoke":
				q.vx *= pow(0.5, dt)
				q.vy *= pow(0.6, dt)
				q.size += dt * 4.0
			"chip": q.vy += 300.0 * dt
			"fire":
				q.vx *= pow(0.2, dt)
				q.vy = q.vy * pow(0.2, dt) - 20.0 * dt
			"spark": q.vy += 120.0 * dt
			"ember": q.vy += 60.0 * dt
			"goo": q.vy += 180.0 * dt
			"debris":
				q.vx *= pow(0.22, dt)
				q.vy *= pow(0.22, dt)
				if q.burn and q.life > q.max * 0.3 and fxr.randf() < 0.18:
					var m := Part.new()
					m.x = q.x; m.y = q.y; m.vx = fxr.randf_range(-8, 8); m.vy = fxr.randf_range(8, 20)
					m.life = fxr.randf_range(0.25, 0.45); m.max = 0.45; m.size = q.size * fxr.randf_range(0.7, 1.2); m.kind = "smoke"; m.col = SMOKE
					add.append(m)
			"spl":
				q.vx *= pow(0.02, dt)
				q.vy *= pow(0.02, dt)
			"leechmote":
				# a globe arcing from the grafted seed into a muzzle (weapons.gd on_graft)
				var u := 1.0 - q.life / q.max
				var tx: float = g.pos.x + q.sd * 9.0
				var ty: float = g.pos.y - 46.0
				q.x = lerpf(q.sx, tx, u) + sin(u * PI + q.ph) * 6.0 * (1.0 - u)
				q.y = lerpf(q.sy, ty, u * u)
		q.x += q.vx * dt
		q.y += q.vy * dt
		keep.append(q)
	if parts.size() < PART_CAP: keep.append_array(add)
	parts = keep

# drawn in passes by kind (HO-02, Codex's Windows probe: ~1336 draw calls at the Admiral's death). Each switch between
# a circle, a sprite and a pixel rect starts a new batch, so parts drawn in spawn order broke the batch almost every
# part; grouped, each pass batches. Layering: smoke at the bottom, then glows and fire, blasts and husks, rings, and
# the pixel bits (debris, embers, splashes) on top.
# a solid pixel disc as a texture, one per whole radius: a texture rect batches with its neighbours where
# draw_circle's polygon does not (each circle was its own draw call)
var discs := {}
func _disc(c: Vector2, r: float, col: Color) -> void:
	var R := maxi(1, int(round(r)))
	if not discs.has(R):
		var img := Image.create(R * 2, R * 2, false, Image.FORMAT_RGBA8)
		for y in R * 2:
			for x in R * 2:
				var dx := x + 0.5 - R
				var dy := y + 0.5 - R
				if dx * dx + dy * dy <= R * R: img.set_pixel(x, y, Color.WHITE)
		discs[R] = ImageTexture.create_from_image(img)
	g.draw_texture_rect(discs[R], Rect2(c.x - R, c.y - R, R * 2, R * 2), false, col)

const PASS := {"smoke": 0, "bloom": 1, "goo": 1, "fire": 2, "xp": 3, "husk": 4, "ring": 5, "leechmote": 7}

func _draw_parts() -> void:
	var passes: Array = [[], [], [], [], [], [], [], []]
	for q in parts:
		if q.wait > 0.0: continue
		passes[PASS.get(q.kind, 6)].append(q)
	# blasts sorted by frame key, so frames that share a texture sit together
	passes[3].sort_custom(func(a, b): return a.key < b.key)
	# discs sorted by size, so discs that share a texture sit together (fire and smoke are soft, order inside a pass
	# does not read)
	for i in 3: passes[i].sort_custom(func(a, b): return a.size < b.size)
	for ps in passes:
		for q in ps: _draw_part(q)

func _draw_part(q: Part) -> void:
		var u := q.life / q.max
		var c := Vector2(round(q.x), round(q.y))
		match q.kind:
			"xp": g._spr(q.key + str(mini(q.n - 1, int(floor((1.0 - u) * q.n)))), c)
			"husk": g._spr(q.key, c, 1.0, Color(1, 1, 1, u * u))
			"debris":
				g._dot(q.x, q.y, round(q.size), Color(q.col, minf(1.0, u * 3.0)))
				if q.burn and u > 0.35: g._dot(q.x, q.y, maxf(1.0, round(q.size * 0.5)), EMBER[1] if u > 0.7 else EMBER[4])
			"ember": g._dot(q.x, q.y, maxf(1.0, round(q.size)), Color(q.col, minf(1.0, u * 2.0)))
			"goo": _disc(c, maxf(1.0, round(q.size * 0.85)), Color(q.col, 0.7 * u))
			"smoke": _disc(c, round(q.size), Color(q.col, 0.5 * u))
			"bloom": _disc(c, q.size * (1.4 - 0.4 * u), Color(q.col, q.col.a * u))
			"fire":
				var col: Color = FIRE[0] if u > 0.66 else (FIRE[1] if u > 0.33 else FIRE[2])
				_disc(c, maxf(1.0, round(q.size * (0.5 + 0.5 * u))), Color(col, 0.85))
			"spl":   # a splash droplet with a one-step tail, cooling down its shot's ramp
				var a := 1.0 - u
				var r: Array = q.ramp
				var i := mini(r.size() - 2, int(floor(a * (r.size() - 1))))
				g._dot(q.x - q.vx * 0.03, q.y - q.vy * 0.03, 1.0, r[mini(r.size() - 1, i + 2)])
				g._dot(q.x - q.vx * 0.015, q.y - q.vy * 0.015, 1.0, r[i + 1])
				g._dot(q.x, q.y, 2.0 if q.big and a < 0.7 else 1.0, r[i])
			"splat":   # the flat splat where the shot lands, opening out along the surface
				var a := 1.0 - u
				var r: Array = q.ramp
				var L := int(round(1.0 + q.size * sqrt(a)))
				var dv := Vector2(cos(q.ang), sin(q.ang))
				for j in range(-L, L + 1): g._dot(q.x + dv.x * j, q.y + dv.y * j, 2.0 if absf(j) < L * 0.6 else 1.0, r[2 if a < 0.5 else 3])
				for j in range(-L + 1, L): g._dot(q.x + dv.x * j, q.y + dv.y * j, 1.0, r[1 if a < 0.5 else 2])
				g._dot(q.x, q.y, 3.0 if a < 0.5 else 2.0, r[0])
			"wst":   # the hunter's impact star: a cross in the ramp, a white heart, diagonal glints
				var r: Array = q.ramp
				var L := maxi(1, int(round(q.size * (0.45 + 0.55 * u))))
				var D := int(round(L * 0.45))
				for i in range(1, L + 1):
					for o in [Vector2(i, 0), Vector2(-i, 0), Vector2(0, i), Vector2(0, -i)]: g._dot(q.x + o.x, q.y + o.y, 1.0, r[2 if u > 0.5 else 3])
				for i in range(1, int(ceil(L * 0.55)) + 1):
					for o in [Vector2(i, 0), Vector2(-i, 0), Vector2(0, i), Vector2(0, -i)]: g._dot(q.x + o.x, q.y + o.y, 1.0, r[1 if u > 0.5 else 2])
				for i in range(1, D + 1):
					for o in [Vector2(i, i), Vector2(-i, i), Vector2(i, -i), Vector2(-i, -i)]: g._dot(q.x + o.x, q.y + o.y, 1.0, r[1 if u > 0.5 else 2])
				g._dot(q.x, q.y, 3.0 if u > 0.5 else 2.0, r[0])
			"ring": g.draw_arc(c, q.size * (1.0 - 0.7 * u), 0.0, TAU, 20, Color(q.col, q.col.a * u), 1.0)
			"leechmote":
				# pink fading to violet as it lands in the muzzle (never a pink player shot: it is the seed)
				var a := 1.0 - u
				g.glow(c, q.size * 0.5, Color(Color8(0xff, 0x69, 0xb4), 0.4 * u))
				g.glow(c, q.size * 0.5, Color(q.ramp[2], 0.5 * a))
			_: g.draw_rect(Rect2(c, Vector2(q.size, q.size)), Color(q.col, minf(1.0, u * 2.0)))
