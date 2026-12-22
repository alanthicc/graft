extends RefCounted
# The random explosions (Pat, Dec 22 2:43 PM: "Smoke version for sure"). Every kill rolls its own: a pattern, how many blasts, where, when,
# how big and which way they are thrown. Lessons kept from Garegga, DaiOuJou, Futari, ZeroRanger and Ikaruga: a white hit first, many
# small blasts instead of one big one, over fast, torn apart instead of faded, smoke behind everything that matters.
# Parts: tools/art/fx/blasts/bake.py. Looks only: no fight dice, nothing hits. --oldblast = the single painted ball.
# Any enemy works, new ones too: with an entry in data/blast_bodies.json the fire can run along its body, without one its hit circles do.
# Not the Warden or the Admiral: both are being replaced.
var g
var on := false
var tex: Texture2D
var box := {}
var sizes: Array = []
var vars := {}
var bodies := {}
var live: Array = []                   # blasts: [x, y, vx, vy, start, size, fire key, smoke key, turn, mirror]
var dead: Array = []                   # the enemies burning white: [foe, clock]
var wrecks: Array = []                 # the biggest, coming apart before they go: [foe, start, z, core, body, next pop, pops done, velocity]
var sparks: Array = []                 # [x, y, angle, speed, clock, life]
var clock := 0.0
var carry := Vector2.ZERO              # the speed of the enemy this explosion belongs to (rolled into every blast of it)
var linger := 1.0                      # how slowly the smoke of the blasts rolled now goes away (a boss's hangs)
var falls: Array = []                  # bosses coming apart: [foe, start, seconds, body from the tips in, next pop, pops done, pops]
var missing := {}                      # enemies that died without body points: the full check fails on them (tools/agent/gcheck.sh)
var carry_on := not OS.get_cmdline_user_args().has("--still")
const FIRE_DT := 0.034
const SMOKE_DT := 0.05
const SMOKE_LAG := 0.13
const CAP := 220                       # blasts alive at once; past it the small ones are left out
const HEAT := [Color8(255, 252, 240), Color8(255, 232, 150), Color8(255, 186, 70), Color8(255, 128, 34), Color8(214, 62, 22), Color8(120, 26, 18)]
const LIGHT := [0.85, 0.62, 0.36, 0.2, 0.1]

func _init(game) -> void:
	g = game
	if OS.get_cmdline_user_args().has("--oldblast") or not ResourceLoader.exists("res://art/blast/sheet0.png"): return
	tex = load("res://art/blast/sheet0.png")
	var d: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/blasts.json"))
	box = d.box
	for k in d.sizes:
		sizes.append(int(k))
		vars[int(k)] = [int(d.sizes[k][0]), int(d.sizes[k][1])]
	sizes.sort()
	bodies = JSON.parse_string(FileAccess.get_file_as_string("res://data/blast_bodies.json"))
	on = true

func clear() -> void:
	wrecks.clear(); falls.clear(); live.clear(); dead.clear(); sparks.clear()

# the new sounds are on: the kill plays through sfx.boom, and every blast you see gets its pop
func sounds() -> bool:
	return on and g.sfx != null and g.sfx.booming() and not skips(null)

func skips(f) -> bool:
	if f != null and String(f.key).begins_with("bio_r1"): return true
	return g.boss != null and str(g.boss.d.get("name", "")).to_upper().contains("ADMIRAL")

# ---------------------------------------------------------------- rolling one

func _blast(x: float, y: float, wait: float, size: float, vx: float = 0.0, vy: float = 0.0, first: bool = false) -> void:      # first: the main hit, which has its own sound
	if live.size() >= CAP or (live.size() > CAP * 0.6 and size < 24.0): return
	var s: int = sizes[0]
	for q in sizes: if absf(q - size) < absf(s - size): s = q
	var r: RandomNumberGenerator = g.fxr
	live.append([x, y, vx, vy, clock + wait, s, "f%d_%d_" % [s, r.randi() % int(vars[s][0])], "s%d_%d_" % [s, r.randi() % int(vars[s][1])], r.randi() % 4, r.randf() < 0.5, first, carry.x, carry.y, clock, linger])

func _shower(x: float, y: float, z: float, n: int) -> void:
	for i in n: sparks.append([x, y, g.fxr.randf() * TAU, z * g.fxr.randf_range(4.0, 14.0), clock + 0.03, g.fxr.randf_range(0.14, 0.34), carry])

# the build-up (Pat, Dec 22 3:37 PM). One rule for all of them, new ones too: a hull this big does not just go. It has already died: it is
# paid, it cannot be hit, touch or shoot. What is left stalls and pops along its body, faster and faster, and then the white hit, the
# freeze and the real explosion. The Ossuary has its own staged death. --quick = without
const HUGE := 130.0
const BUILD := 0.56
const POPS := [0.0, 0.20, 0.36, 0.47]
var build_on := not OS.get_cmdline_user_args().has("--quick")

func _entry(f):
	return bodies.get("kagura" if f.tag == "kagura" else String(f.key))

# its body as points [x, y, distance from the core 0..1, thickness], from its picture, or from its hit circles when it has no entry
func _body(f) -> Array:
	var b = _entry(f)
	if b != null: return b.body
	var out: Array = []
	for i in f.boxes.size(): out.append([f.boxes[i].x, f.boxes[i].y, float(i) / maxf(1.0, f.boxes.size()), f.boxes[i].z * 0.8])
	return out if not out.is_empty() else [[0.0, 0.0, 0.0, 40.0]]

# ---------------------------------------------------------------- a boss: two calls, any boss (docs/explosions.md)

# fall(boss, seconds): it is beaten and starts coming apart. Blasts close in from its tips to its core, each bigger and sooner than the
# last, then a breath of nothing. Then the boss's own script calls finale(boss).
const BREATH := 0.2
func fall(f, secs: float) -> void:
	if log_on: print("KILL %s %.3f" % [f.key, g.t])
	var pts: Array = _body(f).duplicate()
	pts.sort_custom(func(a, b): return a[2] > b[2])
	falls.append([f, clock, secs, pts, 0.12, 0, maxi(4, int(secs * 4.6))])

func _tick_falls() -> void:
	for w in falls:
		var t: float = clock - w[1]
		var end: float = w[2] - BREATH
		if w[5] >= w[6] or t < w[4]: continue
		var u: float = float(w[5]) / maxf(1.0, w[6] - 1.0)
		var n: int = w[3].size()
		var i := clampi(int((u + g.fxr.randf_range(-0.12, 0.12)) * (n - 1)), 0, n - 1)
		var q: Array = w[3][i]
		pop(w[0].x + q[0], w[0].y + q[1], lerpf(0.75, 4.2, u * u))
		w[0].hit_t = g.t               # and the hull blinks with it
		g.rumble(0.3, 0.05, 0.12)
		w[5] += 1
		# the gaps shrink evenly from three times the last one
		var v: float = float(w[5]) / w[6]
		w[4] = 0.12 + (end - 0.12) * (1.5 * v - 0.5 * v * v)
	falls = falls.filter(func(w): return clock - w[1] < w[2] and w[5] < w[6])

# finale(boss): the whole hull white-hot and the boss's long freeze, then fire from the core out along all of it, a few late blasts, and
# smoke that hangs. Sized by its own body, so a bigger boss is a bigger explosion. Over in 0.7 s: what comes next must stay readable.
func finale(f) -> void:
	var r: RandomNumberGenerator = g.fxr
	falls = falls.filter(func(w): return w[0] != f)
	var pts := _body(f)
	var b = _entry(f)
	var z := _size(f)
	var c := Vector2(f.x, f.y) + (Vector2(b.core[0], b.core[1]) if b != null else Vector2.ZERO)
	dead.append([f, clock])
	linger = 2.3
	_blast(c.x, c.y, 0.034, 126.0, 0.0, 0.0, true)
	for i in 5:
		var a := (i + r.randf_range(0.0, 0.7)) / 5.0 * TAU
		_blast(c.x + cos(a) * z * 0.28, c.y + sin(a) * z * 0.28, r.randf_range(0.05, 0.13), z * r.randf_range(0.42, 0.6), cos(a) * z * 1.2, sin(a) * z * 1.2)
	var took: Array = []
	for q in pts:
		var rr := maxf(q[3], z * 0.09)
		var ok := true
		for w in took: if Vector2(q[0] - w[0], q[1] - w[1]).length() < 0.62 * (rr + w[2]): ok = false
		if not ok: continue
		took.append([q[0], q[1], rr])
		var p := Vector2(f.x + q[0], f.y + q[1])
		var d := (p - c).normalized()
		_blast(p.x, p.y, 0.05 + 0.13 * q[2] + r.randf_range(0.0, 0.03), clampf(rr * r.randf_range(3.0, 4.6), 54.0, 126.0), d.x * z * r.randf_range(0.8, 2.2), d.y * z * r.randf_range(0.8, 2.2))
	for i in 9:
		var q: Array = pts[r.randi() % pts.size()]
		_blast(f.x + q[0] + r.randf_range(-0.1, 0.1) * z, f.y + q[1] + r.randf_range(-0.1, 0.1) * z, r.randf_range(0.20, 0.42), r.randf_range(54.0, 100.0), 0.0, 0.0)
	linger = 1.0
	_shower(c.x, c.y, minf(z, 200.0), 90)
	if sounds(): g.sfx.boom("big")

func _size(f) -> float:
	var b = _entry(f)
	if b != null: return b.z
	var z := 0.0
	for q in f.boxes: z += q.z * q.z
	return sqrt(maxf(z, 60.0)) * 1.6

func builds(f) -> bool:
	return on and build_on and not skips(f) and f != g.boss and f.parent == null and f.draw_kind != "none" and _size(f) >= HUGE

func _tick_wrecks(dt: float) -> void:
	var keep: Array = []
	for w in wrecks:
		var f = w[0]
		var t: float = clock - w[1]
		w[7] *= exp(-dt * 2.6)
		w[7].y += 26.0 * dt            # its engines are out: it sags
		f.x += w[7].x * dt
		f.y += w[7].y * dt
		if w[6] < POPS.size() and t >= POPS[w[6]]:
			var q: Array = w[4][g.fxr.randi() % w[4].size()]
			carry = w[7] * 0.65
			pop(f.x + q[0], f.y + q[1], 0.62 + 0.055 * w[6])
			carry = Vector2.ZERO
			w[6] += 1
			w[5] = clock
		if t >= BUILD:
			f.vel = w[7]
			_go(f)
			g.hold("big")
		else: keep.append(w)
	wrecks = keep

# an enemy dies: it goes white-hot whole, then its explosion
var log_on := OS.get_cmdline_user_args().has("--killlog")      # tools/agent/death_film.sh finds an enemy's death with this
func kill(f) -> void:
	if log_on: print("KILL %s %.3f" % ["kagura" if f.tag == "kagura" else String(f.key), g.t])
	_note(f)
	if builds(f) and wrecks.size() < 4:
		var bb = _entry(f)
		var pts: Array = bb.body if bb != null else []
		if pts.is_empty(): for q in f.boxes: pts.append([q.x, q.y, 0.0, q.z])
		wrecks.append([f, clock, 0.0, Vector2.ZERO, pts, -9.0, 0, f.vel.limit_length(120.0)])
		return
	_go(f)

# an enemy of its own (not a part of a ship, not a thing with no picture) needs body points; its parts pop on their hit circles
func _note(f) -> void:
	if _entry(f) == null and f.parent == null and f.value > 0 and not f.cache and f.draw_kind != "none": missing[String(f.key)] = true

func _go(f) -> void:
	var r: RandomNumberGenerator = g.fxr
	var b = _entry(f)
	var z := 0.0
	var core := Vector2.ZERO
	var body: Array = []
	if b != null:
		z = b.z
		core = Vector2(b.core[0], b.core[1])
		body = b.body
	else:
		for q in f.boxes: z += q.z * q.z
		z = sqrt(maxf(z, 60.0)) * 1.6
		for i in f.boxes.size(): body.append([f.boxes[i].x, f.boxes[i].y, float(i) / maxf(1.0, f.boxes.size()), f.boxes[i].z * 0.8])
	if f.draw_kind != "none" and dead.size() < 24: dead.append([f, clock])
	carry = f.vel.limit_length(300.0) * 0.65 if carry_on else Vector2.ZERO
	if sounds(): g.sfx.boom("big" if z > 58.0 else "small")
	roll(f.x + core.x, f.y + core.y, clampf(z, 26.0, 118.0), body, Vector2(f.x, f.y), z)
	carry = Vector2.ZERO

# a part breaks or a wreck burns: no body, only a blast of this strength (the old explode() sizes)
func pop(x: float, y: float, k: float) -> void:
	var z := 46.0 * sqrt(k)
	if k < 0.8:
		var r: RandomNumberGenerator = g.fxr
		_blast(x, y, 0.0, z * r.randf_range(1.0, 1.3), 0.0, 0.0, true)
		if sounds(): g.sfx.boom("small")
		for i in r.randi_range(1, 3):
			var a := r.randf() * TAU
			_blast(x + cos(a) * z * 0.4, y + sin(a) * z * 0.4, r.randf_range(0.03, 0.1), z * r.randf_range(0.45, 0.75), cos(a) * z * 2.0, sin(a) * z * 2.0)
		_shower(x, y, z, 5)
		return
	if sounds(): g.sfx.boom("big" if k >= 1.0 else "small")
	roll(x, y, minf(z, 118.0), [], Vector2.ZERO, z)

func roll(cx: float, cy: float, z: float, body: Array, at: Vector2, whole: float) -> void:
	var r: RandomNumberGenerator = g.fxr
	var U := func(a: float, b: float) -> float: return r.randf_range(a, b)
	var big := z > 58.0
	var kind := r.randi() % 6
	if body.size() < 3 and (kind == 0 or kind == 3): kind = [1, 2, 4, 5][r.randi() % 4]
	var up := 1.0 if big else 1.22       # a small enemy's blast is bigger than the enemy
	z *= up
	if big: cy += z * U.call(0.0, 0.18)
	_blast(cx, cy, 0.034, z * U.call(0.80, 1.12), 0.0, 0.0, true)
	var lean: float = r.randf() * TAU
	var e := Vector2.from_angle(lean)
	match kind:
		0:   # along the body, from the core outward
			var T: float = U.call(0.10, 0.20) if big else 0.07
			var took: Array = []
			for q in body.slice(1):
				var rr := maxf(q[3] * U.call(1.2, 1.8), whole * 0.17)
				var ok := true
				for w in took: if Vector2(q[0], q[1]).distance_to(Vector2(w[0], w[1])) < 0.62 * (rr + w[2]): ok = false
				if not ok: continue
				took.append([q[0], q[1], rr])
				var p := at + Vector2(q[0], q[1])
				var a: float = (p - Vector2(cx, cy)).angle() + (1.0 if r.randf() < 0.5 else -1.0) * U.call(0.4, 1.4)
				_blast(p.x, p.y, 0.045 + q[2] * T + U.call(0.0, 0.02), rr * U.call(2.1, 3.0), cos(a) * z * U.call(0.6, 2.0), sin(a) * z * U.call(0.6, 2.0))
		1:   # a ring thrown out of one centre
			var n := r.randi_range(6, 9) if big else r.randi_range(4, 6)
			var sq: float = U.call(0.65, 1.0)
			for i in n:
				var a: float = (i + U.call(0.0, 0.5)) / n * TAU + lean
				var v := Vector2(cos(a), sin(a) * sq)
				var R: float = z * U.call(0.28, 0.42)
				_blast(cx + v.x * R, cy + v.y * R, 0.055 + U.call(0.0, 0.03), z * U.call(0.42, 0.72), v.x * z * U.call(4.0, 7.0), v.y * z * U.call(4.0, 7.0))
		2:   # a slash through it
			var n := r.randi_range(4, 6) if big else 3
			for i in n:
				for s in [-1.0, 1.0]:
					var q := (i + 1.0) / n
					_blast(cx + e.x * s * q * z * U.call(0.7, 0.95), cy + e.y * s * q * z * U.call(0.7, 0.95), 0.045 + q * U.call(0.07, 0.12), z * U.call(0.42, 0.62) * (1.25 - 0.7 * q), e.x * s * z * 3.0, e.y * s * z * 3.0)
		3:   # all over it, in no order
			for i in (r.randi_range(8, 12) if big else r.randi_range(4, 5)):
				var q: Array = body[r.randi() % body.size()]
				_blast(at.x + q[0] + U.call(-0.1, 0.1) * z, at.y + q[1] + U.call(-0.1, 0.1) * z, U.call(0.04, 0.20 if big else 0.10), z * U.call(0.30, 0.78), U.call(-2.0, 2.0) * z, U.call(-2.0, 2.0) * z)
		4:   # a second, bigger hit
			_blast(cx + e.x * z * 0.3, cy + e.y * z * 0.3, U.call(0.11, 0.17), z * U.call(0.95, 1.25), e.x * z * 2.0, e.y * z * 2.0)
			for i in (r.randi_range(4, 6) if big else 3):
				var a: float = lean + U.call(-1.5, 1.5)
				var R: float = z * U.call(0.3, 0.75)
				_blast(cx + cos(a) * R, cy + sin(a) * R, U.call(0.06, 0.22 if big else 0.12), z * U.call(0.3, 0.55), cos(a) * z * 4.0, sin(a) * z * 4.0)
		5:   # a curl, one arm or two
			var n := r.randi_range(8, 11) if big else 5
			var s := 1.0 if r.randf() < 0.5 else -1.0
			var arms := 1 if r.randf() < 0.5 else 2
			var turn: float = U.call(3.3, 4.0)
			for i in n:
				var q := (i + 1.0) / n
				var a: float = lean + s * q * turn + (i % arms) * PI
				var R := z * (0.18 + 0.70 * q)
				_blast(cx + cos(a) * R, cy + sin(a) * R, 0.045 + q * 0.13, z * U.call(0.55, 0.70) * (1.15 - 0.55 * q), -sin(a) * s * z * 2.0, cos(a) * s * z * 2.0)
	_shower(cx, cy, z, r.randi_range(22, 40) if big else r.randi_range(8, 14))

# ---------------------------------------------------------------- clock and drawing

func tick(dt: float) -> void:
	clock += dt
	_tick_wrecks(dt)
	_tick_falls()
	if sounds():
		for b in live:
			if not b[10] and clock >= b[4]:
				b[10] = true
				g.sfx.boom("pop", b[0], b[5])
	live = live.filter(func(b): return clock - b[4] < SMOKE_LAG + 12 * SMOKE_DT * b[14])
	dead = dead.filter(func(d): return clock - d[1] < 0.075)
	sparks = sparks.filter(func(s): return clock - s[4] < s[5])

func _put(key: String, x: float, y: float, turn: int, mir: bool, mod: Color) -> void:
	var q = box.get(key)
	if q == null: return
	# quarter turns and mirrors only, about a whole pixel: the pixel grid holds
	g.draw_set_transform(Vector2(-round(g.pan) + round(x), round(y)) + g.draw_sk, turn * PI / 2.0, Vector2(-1.0 if mir else 1.0, 1.0))
	g.draw_texture_rect_region(tex, Rect2(q[5], q[6], q[3], q[4]), Rect2(q[1], q[2], q[3], q[4]), mod)

func _back() -> void:
	g.draw_set_transform(Vector2(-round(g.pan), 0) + g.draw_sk)

# how far the whole explosion has travelled with the enemy's own speed: fast at first, then the air takes it
func _ride(t: float) -> float:
	return (1.0 - exp(-maxf(t, 0.0) * 3.2)) / 3.2

func _slide(t: float) -> float:
	return (1.0 - exp(-t * 8.0)) / 8.0

# under every live enemy: the smoke, and the big wrecks still coming apart
func draw_smoke() -> void:
	if not on: return
	for b in live:
		var t: float = clock - b[4] - SMOKE_LAG
		var i := int(t / (SMOKE_DT * b[14]))
		if t < 0.0 or i > 11: continue
		var e := _slide(t + SMOKE_LAG) + 0.02 * t
		var w := _ride(clock - b[13])
		_put(b[7] + str(i), b[0] + b[2] * e + b[11] * w, b[1] + b[3] * e + b[12] * w + 16.0 * t / b[14], b[8], b[9], Color.WHITE)
	_back()
	for w in wrecks:
		var f = w[0]
		# it shudders a pixel, and blinks hot with each pop
		var jx := 1.0 if int((clock - w[1]) * 40.0) % 2 == 0 else -1.0
		f.x += jx
		_back()
		if clock - w[5] < 0.035: g.white_k = Color(1.7, 1.6, 1.5)
		if f.drw.is_valid(): f.drw.call(f)
		elif f.banked: g._spr(f.key + str(f.bk + 3), Vector2(f.x, f.y))
		else: g._spr(f.key, Vector2(f.x, f.y))
		g.white_k = Color.WHITE
		f.x -= jx

func _light(x: float, y: float, r: float, a: float) -> void:
	var k: int = 24 if r < 34.0 else (48 if r < 62.0 else (80 if r < 102.0 else 128))
	_put("g%d" % k, x, y, 0, false, Color(1, 1, 1, a))

# over the enemies, under the ship and every bullet
func draw_fire() -> void:
	if not on: return
	# many deaths at once share the light, so a big wipe never whites the field out
	var n := 0
	for b in live: if clock - b[4] >= 0.0 and clock - b[4] < FIRE_DT * 5.0: n += 1
	var dim := clampf(9.0 / maxf(9.0, n), 0.25, 1.0)
	for d in dead:
		var f = d[0]
		var t: float = clock - d[1]
		var a := clampf(1.0 - (t - 0.034) / 0.04, 0.0, 1.0)
		_light(f.x, f.y, 110.0 if f.big else 58.0, 0.75 * a * dim)
		_back()
		# white-hot: its own drawing, whatever its pose, pushed past white; then only a hot ghost of it
		g.white_k = Color(40, 37, 31) if t < 0.034 else Color(9.0, 2.3, 0.5, a * 0.7)
		if f.drw.is_valid(): f.drw.call(f)
		elif f.banked: g._spr(f.key + str(f.bk + 3), Vector2(f.x, f.y))
		elif f.draw_kind != "none": g._spr(f.key, Vector2(f.x, f.y))
		g.white_k = Color.WHITE
	for b in live:
		var t: float = clock - b[4]
		var i := int(t / FIRE_DT)
		if t < 0.0 or i > 9: continue
		var e := _slide(t)
		var w := _ride(clock - b[13])
		var x: float = b[0] + b[2] * e + b[11] * w
		var y: float = b[1] + b[3] * e + b[12] * w
		if i < 5: _light(x, y, b[5] * 1.0, LIGHT[i] * dim)
		_put(b[6] + str(i), x, y, b[8], b[9], Color.WHITE)
		if i < 2: _light(x, y, b[5] * 0.5, [0.8, 0.35][i] * dim)
	_back()
	for s in sparks:
		var t: float = clock - s[4]
		if t < 0.0: continue
		var v := Vector2.from_angle(s[2])
		var a := (1.0 - exp(-t * 7.0)) / 7.0 * float(s[3])
		var b2 := (1.0 - exp(-maxf(0.0, t - 0.035) * 7.0)) / 7.0 * float(s[3])
		var col: Color = HEAT[mini(5, int(t / float(s[5]) * 6.0))]
		var k := b2
		while k <= a:
			g.draw_rect(Rect2(round(s[0] + v.x * k + s[6].x * _ride(t)), round(s[1] + v.y * k + s[6].y * _ride(t)), 1, 1), col)
			k += 1.0
