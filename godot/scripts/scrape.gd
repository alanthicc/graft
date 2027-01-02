extends RefCounted
# THE SCRAPE (Pat, Dec 26, on the mock-up clip: "that mock up of the bullet grazing i want to build off of"). A pink bullet rubbing along
# the graze ring grinds: a dry grain and sparks as it enters, more of both, sharper and whiter, for every step closer it comes. A pink
# laser's edge grinds steadily for as long as you ride it, and the big bullets grind lower and heavier. A finished ring cracks like
# electricity, bigger for each ring. Looks and sound only. Nothing on a full shell (it takes nothing, so nothing may sound like taking:
# Pat, Dec 24). Its dice are its own, so it never moves a seeded run.

# What never grafts has been blue since Jan 1, 2027 (Pat): same spit and sear, but it burns white, then electric blue. "Red" below is that.
# RED IS HEAT (Pat, Dec 26: "i think there should be differnt feedback from red and pink bullets"). Pink is dry, bright and thrown along the
# bullet's path; red spits low and hot, the ring glows like iron where it is touched, and its embers are blown AWAY from the ship, then
# rise. Shaved close it pays Fever (game.gd _red_shave) and brands the ring: a short sear, a burn that cools from white to dark red.

var g
var rng := RandomNumberGenerator.new()
var gate := -1.0
var sparks: Array = []                 # [from, speed, born, life, closeness]
var rub: Array = [0.0, -9.0, 0.0]      # where the ring is being rubbed: [angle, when, closeness]
var arcs: Array = []                   # [born, ring, radius]
var beam_t := 0.0
var embers: Array = []                 # [from, speed, born, life]
var hot: Array = [0.0, -9.0, 0.0]      # where red touches the ring: [angle, when, closeness]
var brands: Array = []                 # [angle, born]
var red_gate := -1.0

const EDGE := Color8(0xb8, 0xff, 0xcf)
const GAP := 0.022                     # s between grains, however many bullets rub at once
const SPARKS_MAX := 160

func _init(game) -> void:
	g = game

# one pink bullet inside the ring, d from the heart, every step
func bullet(b, d: float, dt: float) -> void:
	var big: bool = b.look == 40 or b.look == 41
	var c := clampf((24.0 - d) / 17.0, 0.0, 1.0)      # 0 at the ring's edge, 1 inside a close shave
	if big:
		var kill: float = b.r * 0.55 + 1.6
		c = clampf(1.0 - (d - kill) / maxf(1.0, g.graze_r() - kill), 0.0, 1.0)
	var step := floorf(c * 5.0)
	b.scr_t -= dt
	if step <= b.scr and b.scr_t > 0.0: return
	var first: bool = b.scr < 0.0
	b.scr = maxf(b.scr, step)
	b.scr_t = lerpf(0.07, 0.03, c)
	var out: Vector2 = (Vector2(b.x, b.y) - g.pos).normalized()
	var at: Vector2 = g.pos + out * maxf(9.0, d - (b.r if big else 2.0))      # a big one is touched at its rim, or its body would hide the sparks
	_grind(at, out, Vector2(b.vx, b.vy).normalized(), c, (5 if first else 2 + int(c * 3.0)) + (2 if big else 0), 0.72 if big else 1.0)

# riding a pink laser's edge: p the nearest point of the beam, c 0 at the edge of its reach and 1 at the burn
func beam(p: Vector2, along: Vector2, c: float, dt: float) -> void:
	beam_t -= dt
	if beam_t > 0.0: return
	beam_t = lerpf(0.06, 0.035, c)
	var out: Vector2 = (p - g.pos).normalized()
	_grind(p - out * 3.0, out, along, c, 2 + int(c * 2.0), 0.84)

func _grind(at: Vector2, out: Vector2, fly: Vector2, c: float, n: int, pitch: float) -> void:
	for i in n:
		if sparks.size() >= SPARKS_MAX: break
		# thrown well clear of the ship so they read at a glance (Pat, Dec 27: "shoot further out ... no need to be subtle as long as pink
		# and red bullets are always the brightest thing on the screen"): about twice as far as before, still small and still under the bullets
		var v := rng.randf_range(180.0, 320.0) * (1.0 + 0.6 * c)
		var w := (fly + out * rng.randf_range(0.3, 1.1) + out.orthogonal() * rng.randf_range(-0.35, 0.35)).normalized() * v
		sparks.append([at, w, g.t, rng.randf_range(0.28, 0.5), c])
	rub = [out.angle(), g.t, c]
	if absf(g.t - gate) < GAP: return
	gate = g.t
	if g.sfx != null:
		g.sfx.grain(mini(2, int(c * 3.0)), rng.randi() % 4, lerpf(0.2, 0.74, c),      # a little louder (Pat, Dec 27: "just a little bit")
			lerpf(0.92, 1.18, c) * pitch * rng.randf_range(0.95, 1.05), out.x)

# one red bullet inside the ring
func red(b, d: float, dt: float) -> void:
	b.scr_t -= dt
	if b.scr_t > 0.0: return
	var kill: float = b.r * 0.55 + 1.6
	var c := clampf(1.0 - (d - kill) / maxf(1.0, g.graze_r() - kill), 0.0, 1.0)
	b.scr_t = 0.06
	var out: Vector2 = (Vector2(b.x, b.y) - g.pos).normalized()
	_ember(g.pos + out * maxf(9.0, d - 2.0), out, 1 + int(c * 3.0), 1.0)
	hot = [out.angle(), g.t, c]
	if absf(g.t - red_gate) < 0.07: return
	red_gate = g.t
	if g.sfx != null: g.sfx.grain(mini(1, int(c * 2.0)), rng.randi() % 4, lerpf(0.22, 0.42, c), rng.randf_range(0.92, 1.06), out.x, "sear")

func brand(b) -> void:
	var out: Vector2 = (Vector2(b.x, b.y) - g.pos).normalized()
	brands.append([out.angle(), g.t])
	_ember(g.pos + out * 12.0, out, 12, 1.7)
	if g.sfx != null: g.sfx.play("gz_brand", 0.34, 0.04, 1.0, 90)

func _ember(at: Vector2, out: Vector2, n: int, k: float) -> void:
	for i in n:
		if embers.size() >= SPARKS_MAX: return
		embers.append([at, out.rotated(rng.randf_range(-0.75, 0.75)) * rng.randf_range(30.0, 85.0) * k, g.t, rng.randf_range(0.25, 0.55)])

# white-hot, electric blue, deep blue: a cutting flame dying, u 0 to 1
static func iron(u: float) -> Color:
	if u < 0.3: return Color8(0xf2, 0xf6, 0xff).lerp(Color8(0x70, 0xa6, 0xff), u / 0.3)
	return Color8(0x70, 0xa6, 0xff).lerp(Color8(0x14, 0x2c, 0xe0), (u - 0.3) / 0.7)

func _draw_red() -> void:
	var u: float = (g.t - hot[1]) / 0.2
	if u >= 0.0 and u < 1.0 and g.alive:
		_arc(hot[0], lerpf(0.35, 0.6, hot[2]), g.graze_r(), 2.0 + 2.0 * hot[2], u, 1.0 - u)
	embers = embers.filter(func(q): return g.t >= q[2] and g.t - q[2] < q[3])
	for q in embers:
		var s: float = g.t - q[2]
		var v: float = s / q[3]
		var p: Vector2 = (q[0] + q[1] * s * (1.0 - 0.45 * v) - Vector2(0, 45.0 * s * s)).round()
		g.draw_rect(Rect2(p, Vector2(2, 2) if v < 0.45 else Vector2.ONE), Color(iron(v), 1.0 - v * v))
	brands = brands.filter(func(q): return g.t >= q[1] and g.t - q[1] < 0.42)
	if not g.alive: return
	for q in brands:
		var v: float = (g.t - q[1]) / 0.42
		g.glow(g.pos + Vector2.from_angle(q[0]) * 16.0, 20.0, Color(0.20, 0.38, 1.0, 0.6 * (1.0 - v)))
		_arc(q[0], 0.85, 19.0 + 3.0 * v, 6.0 * (1.0 - 0.5 * v), v, 1.0 - v * v)

# a stretch of ring as hot iron: thick in its middle, broken at its ends
func _arc(a0: float, half: float, r: float, thick: float, u: float, al: float) -> void:
	for i in 45:
		var k := (i - 22) / 22.0
		for z in int(ceil((1.0 - k * k) * thick)):
			g.draw_rect(Rect2((g.pos + Vector2.from_angle(a0 + k * half) * (r - z)).round(), Vector2.ONE), Color(iron(clampf(u + absf(k) * 0.35 + z * 0.06, 0.0, 1.0)), al))

# ring ri (0 to 2) just filled, r its radius
func crack(ri: int, r: float) -> void:
	arcs.append([g.t, ri, r])
	if g.sfx != null: g.sfx.play("gz_crack%d" % ri, 0.62 + 0.12 * ri, 0.0, 1.0, 150)

func draw() -> void:
	_draw_red()
	_draw_rub()
	sparks = sparks.filter(func(q): return g.t >= q[2] and g.t - q[2] < q[3])
	for q in sparks:
		var u: float = (g.t - q[2]) / q[3]
		var s: float = g.t - q[2]
		var head: Vector2 = q[0] + q[1] * s * (1.0 - 0.35 * u) + Vector2(0, 60.0 * s * s)
		var dir: Vector2 = q[1].normalized()
		var n := int(lerpf(9.0, 18.0, q[4]) * (1.0 - 0.6 * u))
		for j in n:
			var f := 1.0 - float(j) / n
			g.draw_rect(Rect2((head - dir * j).round(), Vector2(2, 2) if j < 3 + int(4.0 * q[4]) else Vector2.ONE),
				Color(Color.WHITE.lerp(Color8(0x8c, 0xff, 0xc0), (1.0 - f) * (1.0 - 0.6 * q[4])), f * (1.0 - u * u)))
	_draw_arcs()

# the stretch of ring being rubbed burns bright, hotter in its middle, then cools
func _draw_rub() -> void:
	var u: float = (g.t - rub[1]) / 0.14
	if u < 0.0 or u >= 1.0 or not g.alive: return
	var c: float = rub[2]
	var r: float = g.graze_r()
	for i in 41:
		var k := (i - 20) / 20.0
		var a: float = rub[0] + k * lerpf(0.45, 0.8, c)
		var al := (1.0 - absf(k)) * (1.0 - u)
		for z in 2 + int(c * 2.0):
			g.draw_rect(Rect2((g.pos + Vector2.from_angle(a) * (r + 1.0 - z)).round(), Vector2.ONE), Color(EDGE.lerp(Color.WHITE, maxf(c, 1.0 - absf(k) * 1.6)), al))
	g.glow(g.pos + Vector2.from_angle(rub[0]) * (r - 1.0), 6.0 + 7.0 * c, Color(0.8, 1.0, 0.9, (0.35 + 0.45 * c) * (1.0 - u)))

# arcs that jump round a ring as it completes
func _draw_arcs() -> void:
	arcs = arcs.filter(func(q): return g.t >= q[0] and g.t - q[0] < 0.3)
	if not g.alive: return
	for q in arcs:
		var s: float = g.t - q[0]
		if s < 0.12: g.glow(g.pos, q[2] + 14.0, Color(0.7, 0.93, 1.0, 0.28 * (1.0 - s / 0.12)))
		var u := s / 0.3
		var ar := RandomNumberGenerator.new()
		ar.seed = int(q[0] * 1000.0) + int(u * 6.0) * 77      # a new shape six times over its life
		for k in 5 + 2 * q[1]:
			var a := ar.randf() * TAU
			var span := ar.randf_range(0.6, 1.3)
			var last := Vector2.INF
			for i in 7:
				var p: Vector2 = (g.pos + Vector2.from_angle(a + span * i / 6.0) * (q[2] + 4.0 + u * 10.0 + ar.randf_range(-6.0, 6.0))).round()
				if last != Vector2.INF:
					var n := int(maxf(absf(p.x - last.x), absf(p.y - last.y)))
					for z in n + 1:
						var m := last.lerp(p, z / maxf(1.0, n)).round()
						g.draw_rect(Rect2(m - Vector2(1, 1), Vector2(3, 3)), Color(0.45, 0.85, 1.0, 0.55 * (1.0 - u)))
						g.draw_rect(Rect2(m, Vector2(2, 2) if u < 0.4 else Vector2.ONE), Color(1, 1, 1, 1.0 - u * u))
				last = p
