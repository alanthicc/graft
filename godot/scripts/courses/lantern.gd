extends "res://scripts/courses/course.gd"
# LANTERN TIDE. Big slow bullets with small ones between them.
# Order: three light swarms, Columns (1), swarms, Weave (2), swarms, the Lancer, Split shot (3), swarms, Stacked walls (4), a breath,
# Sprinklers (5), Kagura (crossing hoses, shelves, tide).
# The rule in the background: a throw or a plate lights a big bullet, and the fire jumps to other big ones within JUMP px, one jump for
# every nine plates thrown (Overgrowth: all of them). What burns pays into the throw and hurts what flies near it.
# Formations: _post() keeps a ship at its place for as long as the encounter lasts; shot down, its part of the pattern is missing until
# another flies in. Everything in an encounter counts from one clock, so late ships fall in step.
const JUMP := 62.0
const T_JUMP := 0.13
const BURN := 1.0
const NEAR := 40.0                     # a burning lantern kills small ships this close
const L := -90.0                       # the field, side to side
const R := 450.0
const DOWN := PI / 2.0

var live: Array = []                   # the big bullets in the air
var flames: Array = []                 # {x, y, gen, hv, t, st, look}
var arcs: Array = []                   # [from, to, age]
var longest := 0
var way_n := 0

func crafted() -> Array:
	return [
		{"level": 1, "name": "Columns", "secs": 20.0, "go": _columns},
		{"level": 2, "name": "Weave", "secs": 22.0, "go": _weave},
		{"level": 3, "name": "Split shot", "secs": 22.0, "go": _split},
		{"level": 4, "name": "Stacked walls", "secs": 25.0, "go": _walls},
		{"level": 5, "name": "Sprinklers", "secs": 25.0, "go": _sprinklers},
	]

func beats() -> Array:
	return [
		[0.4, "OPENING", _open_a],
		[3.6, "", _open_b],
		[7.4, "", _open_c],
		[11.5, "COLUMNS", _columns],
		[28.6, "SWARM 1", _sw1_a], [31.2, "", _sw1_b], [34.0, "", _sw1_c], [36.4, "", _sw1_d],
		[39.4, "WEAVE", _weave],
		[58.6, "SWARM 2", _sw2_a], [61.4, "", _sw2_b], [64.0, "", _sw2_c], [66.6, "", _sw2_d],
		[71.0, "MID BOSS", _mid],
		[71.6, "SPLIT SHOT", _split],
		[91.6, "SWARM 3", _sw3_a], [94.6, "", _sw3_b], [97.6, "", _sw3_c], [100.4, "", _sw3_d],
		[104.0, "STACKED WALLS", _walls],
		[128.6, "BREATH", func(): g.drop_core(180.0, 200.0)],
		[131.6, "SPRINKLERS", _sprinklers],
		[156.0, "BOSS", _boss],
	]

# ---------------------------------------------------------------- the ordinary waves. The first stage, so the plain cast, met one kind at a time:
# divers and pods, then spearheads, then the shell, then all of it. Its own touch: lantern carriers, pods that let a big one go when shot

func waves() -> Array:
	return [
		[28.6, 9.0, "WAVE 1", _wv1],
		[71.0, 10.0, "WAVE 2", _wv2],
		[91.6, 11.0, "WAVE 3", _wv3],
		[128.6, 12.0, "WAVE 4", _wv4],
	]

func passes() -> Array:
	return [[14.5, 25.0, 3.0, _through], [43.0, 55.0, 3.0, _through], [75.0, 88.0, 3.2, _through], [108.0, 124.0, 4.0, _slip], [136.0, 151.0, 5.0, _slip]]

func _wv1() -> void:
	st.diver_v(180.0, 5, 1.0)
	st.later(1.3, func(): for i in 4: _carrier(60.0 + i * 80.0, 150.0 + 26.0 * (i % 2), i * 0.18))
	st.later(2.8, func(): st.sweep_line(-1.0, 6, 130.0))
	st.later(4.2, func(): st.diver_v(110.0, 5, -1.0))
	st.later(5.2, func(): st.diver_v(255.0, 5, 1.0))
	st.later(6.4, func(): st.pod_form("v", 7))

func _wv2() -> void:
	st.spear_row(3)
	st.later(1.2, func(): st.loop_chain(85.0, 5, 1.0))
	st.later(1.9, func(): st.loop_chain(275.0, 5, -1.0))
	st.later(3.6, func(): for i in 5: _carrier(20.0 + i * 80.0, 130.0 + 34.0 * absf(i - 2.0), absf(i - 2.0) * 0.15))
	st.later(5.0, func(): st.cross_pair(4))
	st.later(6.8, func(): st.fighter_snake("both", 5))
	st.later(7.6, func(): st.diver_v(180.0, 7, -1.0))

func _wv3() -> void:
	st.shell(180.0, {"hp": 60.0, "hold": 8.0})
	for sd in [-1.0, 1.0]: st.later(0.8 + 0.4 * sd, func(): st.sweep_line(sd, 6, 170.0 + 20.0 * sd))
	st.later(3.2, func(): st.pod_form("cols", 4))
	st.later(4.6, func(): st.spear_pair(110.0, {}))
	st.later(6.0, func(): st.loop_chain(180.0, 7, 1.0))
	st.later(7.6, func(): st.zipper(5, false))
	st.later(9.0, func(): st.diver_v(180.0, 7, 1.0))

func _wv4() -> void:
	st.shell(85.0, {"ty": 120.0, "hp": 55.0, "hold": 8.5})
	st.later(1.4, func(): st.shell(275.0, {"ty": 145.0, "phase": 1.3, "hp": 55.0, "hold": 8.5}))
	st.later(1.0, func(): st.diver_v(180.0, 7, 1.0))
	st.later(3.0, func(): st.cross_pair(5))
	st.later(4.6, func(): for i in 5: _carrier(20.0 + i * 80.0, 200.0 - 30.0 * absf(i - 2.0), i * 0.14))
	st.later(6.0, func(): st.spear_row(4))
	st.later(7.4, func(): st.fighter_snake("both", 6))
	st.later(9.4, func(): st.pod_form("zip", 9))

# a pod with a lantern in it: shot, or left alone for a while, it lets the big one go inside a small ring
func _carrier(x: float, y: float, wait: float) -> void:
	st.later(wait, func():
		if done: return
		var e = guest("pod", Vector2(x, -60.0), Vector2(x, y), 3.4, 9.0, 99.0, func(_q, _k): pass)
		e.pop_quiet = true
		e.after_die = func(q):
			_b(q.x, q.y, DOWN, 56.0)
			for j in 8: _s(q.x, q.y, DOWN + (j + 0.5) * TAU / 8.0, 62.0))

# small ships that cross in front of a pattern: from the left, from the right, or over the top and back out. One seed each
func _through(k: int) -> void:
	var o := {"hp": 3.0, "at": [1.0 + 0.2 * (k % 3)], "hand": func(e, _n): _s(e.x, e.y + 12.0, DOWN, 80.0)}
	_cross(k, 6, o)

func _slip(k: int) -> void: _cross(k, 7, {"hp": 3.0})      # the same with their guns shut: the pattern is enough

func _cross(k: int, n: int, o: Dictionary) -> void:
	var sd := -1.0 if k % 2 == 0 else 1.0
	match k % 3:
		0: file(n, 0.17, 3.0, func(s, _i): return Vector2(180.0 + sd * (300.0 - 205.0 * s), 175.0 + 62.0 * sin(s * 1.5)), o)
		1: file(n, 0.17, 3.2, func(s, _i): return Vector2(180.0 + sd * 155.0 * cos(s * 1.15), -40.0 + 270.0 * sin(s * 1.02)), o)
		2: for t in [-1.0, 1.0]: file(n / 2 + 1, 0.2, 2.8, func(s, _i): return Vector2(180.0 + t * (290.0 - 210.0 * s), 150.0 + t * 26.0 + 40.0 * s), o)

# ---------------------------------------------------------------- bullets

func _hot() -> float: return 1.0 + float(g.FV.speed) * g.heat + g.dare_spd()      # what fire() does to a speed

func _s(x: float, y: float, a: float, spd: float): return _keep(g.fire(x, y, a, spd, false, 0))
func _b(x: float, y: float, a: float, spd: float): return _lamp(g.fire(x, y, a, spd, false, 2), 40, 11.0)
func _g(x: float, y: float, a: float, spd: float): return _lamp(g.fire(x, y, a, spd, false, 2), 41, 19.0)
func _r(x: float, y: float, a: float, spd: float):
	if g.mercy_t > 0.0 or not g.alive: return null
	return _keep(g.fire(x, y, a, spd, true, 3))

func _keep(b):
	if b != null: b.life = 20.0
	return b

func _lamp(b, look: int, r: float):
	if b == null: return null
	b.look = look
	b.r = r
	b.life = 20.0
	b.tag = "lantern"
	return b

# opens sideways out of a muzzle to its place dx away in T s, then falls: a level row out of one barrel
func _unfurl(b, dx: float, a: float, spd: float, T: float = 0.7):
	if b == null: return null
	b.wait = 0.0
	var v := dx * 2.0 / T
	if absf(v) < 2.0: v = 2.0
	b.vx = v
	b.vy = 0.0
	b.acc = -absf(v) / T
	b.mins = 0.0
	b.maxs = 900.0
	b.go_t = T
	b.go_a = a
	b.go_acc = 110.0
	b.go_max = spd * _hot()
	return b

# ---------------------------------------------------------------- ships

# the number of this volley if it is due now, else -1. u: the encounter's clock; a ship that comes late falls in step
func _nth(e, id: String, u: float, period: float, first: float = 0.0) -> int:
	if u < first: return -1
	var k := int((u - first) / period)
	if k <= int(e.d.get(id, -1)): return -1
	var late: bool = not e.d.has(id) and u - first - k * period > 0.05
	e.d[id] = k
	return -1 if late else k

# a ship of a formation. place(u) is where it belongs, hand(e, u) its fire; it leaves when the encounter's clock passes till
func _post(body: String, hp: float, t0: float, till: float, place: Callable, hand: Callable, wait: float = 0.0) -> void:
	st.later(wait, func():
		if done or g.t - t0 > till - 2.0: return
		var p0: Vector2 = place.call(g.t - t0)
		var e = g.new_foe({"spear": st.spear_key() if body == "spear" else "", "pod": "bio_pod_k", "shell": "bio_r5"}[body], p0.x, -90.0, hp, 500)
		e.big = true
		e.heavy = 0.34
		e.d = {}
		if body == "spear":
			e.banked = true
			e.boxes = [Vector3(0, -8, 26), Vector3(0, 28, 16), Vector3(0, -40, 14)]
		elif body == "pod":
			e.banked = true
			e.scale = 1.0
			e.boxes = [Vector3(0, -4, 24)]
			e.drw = func(q): st._draw_pod(q, 1.0, 9999.0)
		else:
			e.boxes = [Vector3(0, 0, 40), Vector3(-44, 0, 22), Vector3(44, 0, 22)]
			e.d = {"op": 0.0, "brk": {"L": false, "R": false}, "pl": {"L": 0, "R": 0}, "falls": []}
			e.drw = func(q): st._draw_shell(q)
		e.after_die = func(_q): _post(body, hp, t0, till, place, hand, 1.0)
		e.upd = func(q, dt):
			var u: float = g.t - t0
			var p: Vector2 = place.call(u)
			var was: float = q.x
			if u > till:
				q.y -= minf(320.0, (u - till) * 380.0) * dt
				if q.y < -100.0: q.gone = true
				return
			var k := minf(1.0, q.t / 1.0)
			q.x = p.x
			q.y = lerpf(-90.0, p.y, 1.0 - (1.0 - k) * (1.0 - k))
			if body != "shell": q.bk = st.bank_idx(q, (q.x - was) / maxf(dt, 0.001), 0.08, 3, dt)
			else:
				q.tt += dt
				q.d.op = minf(1.0, maxf(0.0, q.t - 0.8))
			if q.t > 1.25 and g.alive: hand.call(q, u))

# a squadron: n small ships gap s apart along path(s, i), each firing hand(e, i, shot number) every period
func _squad(n: int, gap: float, dur: float, path: Callable, first: float, period: float, shots: int, hand: Callable, hp: float = 24.0) -> void:
	for i in n:
		var e = st.flier(func(s: float) -> Vector2: return path.call(s, i), dur, i * gap, -1.0, Callable(), hp)
		var fly: Callable = e.upd
		e.d["k"] = 0
		e.upd = func(q, dt):
			fly.call(q, dt)
			var s: float = q.t - i * gap
			if q.d.k < shots and s >= first + q.d.k * period:
				q.d.k += 1
				if st.in_view(q.x, q.y, 80.0) and q.y > 0.0 and _clear_of(q.x, q.y): hand.call(q, i, q.d.k - 1)

# nothing is let go right on top of the player
func _clear_of(x: float, y: float) -> bool: return Vector2(x, y).distance_squared_to(g.pos) > 7000.0

func _drip(e, i: int, k: int) -> void:      # a seed straight down; now and then a big one
	if (i + k) % 5 == 2: _b(e.x, e.y + 12.0, DOWN, 58.0)
	else:
		for j in (1 if ct < 12.0 else 3): _s(e.x, e.y + 12.0 - j * 12.0, DOWN, 72.0)

func _pair(e, _i: int, _k: int) -> void:
	for sd in [-1.0, 1.0]:
		for j in (1 if ct < 12.0 else 2): _s(e.x + sd * 9.0, e.y + 12.0 - j * 12.0, DOWN + sd * 0.16, 74.0)

func _trio(e, i: int, k: int) -> void:
	if (i + k) % 4 == 0:
		_b(e.x, e.y + 12.0, DOWN, 60.0)
		return
	for j in 3: _s(e.x, e.y + 12.0, DOWN + (j - 1) * 0.30, 72.0)

func _file(e, i: int, _k: int) -> void:      # four in a line, leaning the way it flies
	for j in 4: _s(e.x, e.y + 12.0 - j * 13.0, DOWN + (0.18 if i % 2 == 0 else -0.18), 78.0)

# ---------------------------------------------------------------- the swarms: no path twice

func _open_a() -> void:                    # two slanting files, corner to corner
	g.drop_core(180.0, 330.0)
	st.supply_pod(300.0, {"drop": "core"})
	for sd in [-1.0, 1.0]:
		_squad(5, 0.24, 3.4, func(s, i): return Vector2(180.0 + sd * (270.0 - 165.0 * s), -30.0 + 80.0 * s + i * 2.0), 0.5, 0.38, 6, _drip)

func _open_b() -> void:                    # a snake across the top
	_squad(9, 0.22, 4.4, func(s, _i): return Vector2(-120.0 + 145.0 * s, 120.0 + 55.0 * sin(s * 2.6)), 0.5, 0.42, 8, _drip)

func _open_c() -> void:                    # a file down the middle that parts left and right
	_squad(10, 0.18, 3.6, func(s, i):
		var sd := -1.0 if i % 2 == 0 else 1.0
		return Vector2(180.0 + sd * 95.0 * maxf(0.0, s - 0.9) * maxf(0.0, s - 0.9), -30.0 + 220.0 * (1.0 - exp(-s * 1.4))), 0.5, 0.42, 6, _pair)

func _sw1_a() -> void:                     # one loop from the right
	_squad(10, 0.2, 4.6, func(s, _i):
		var a: float = clampf((s - 1.2) / 1.6, 0.0, 1.0) * TAU
		return Vector2(470.0 - 165.0 * s + 62.0 * sin(a), 175.0 - 75.0 * cos(a) + 75.0 * minf(1.0, s) - 75.0), 0.5, 0.32, 10, _drip)

func _sw1_b() -> void:                     # stairs: across, down, across
	for sd in [-1.0, 1.0]:
		_squad(6, 0.2, 4.0, func(s, _i):
			var f: float = fmod(s, 1.0)
			return Vector2(180.0 + sd * (290.0 - 130.0 * (floor(s) + smoothstep(0.0, 0.6, f))), 45.0 + (0.0 if sd < 0.0 else 40.0) + 48.0 * (floor(s) + smoothstep(0.55, 1.0, f))), 0.5, 0.38, 8, _pair)

func _sw1_c() -> void:                     # line abreast: drops, stops, climbs out as a fan
	_squad(8, 0.0, 3.6, func(s, i):
		var k: float = i - 3.5
		return Vector2(180.0 + k * (58.0 + 30.0 * maxf(0.0, s - 1.8)), -30.0 - absf(k) * 14.0 + 200.0 * smoothstep(0.0, 1.2, s) - 170.0 * maxf(0.0, s - 2.2)), 0.6, 0.3, 8, _drip)

func _sw1_d() -> void:                     # two files that pass each other like cogs, low and high
	for sd in [-1.0, 1.0]:
		_squad(7, 0.26, 3.8, func(s, i): return Vector2(180.0 + sd * (300.0 - 165.0 * s), 95.0 + sd * 38.0 + (26.0 if i % 2 == 0 else -26.0) * sin(s * 3.2)), 0.4, 0.32, 9, _drip)

func _sw2_a() -> void:                     # a wheel of ten rolling across
	_squad(10, 0.0, 5.0, func(s, i):
		var a: float = i * TAU / 10.0 + s * 1.9
		return Vector2(-170.0 + 140.0 * s + 72.0 * cos(a), 140.0 + 72.0 * sin(a)), 0.8, 0.40, 9, _drip)

func _sw2_b() -> void:                     # two arcs over each other
	for sd in [-1.0, 1.0]:
		_squad(6, 0.2, 3.4, func(s, _i): return Vector2(180.0 + sd * 300.0 * cos(s * 0.95), 30.0 + 200.0 * sin(s * 0.95) * (1.0 if sd < 0.0 else 0.7)), 0.4, 0.42, 6, _trio)

func _sw2_c() -> void:                     # falling leaves
	_squad(9, 0.24, 4.4, func(s, i): return Vector2(40.0 + (i % 3) * 140.0 + 85.0 * sin(s * 2.0 + i), -30.0 + 85.0 * s - maxf(0.0, s - 2.6) * 170.0), 0.5, 0.42, 8, _pair)

func _sw2_d() -> void:                     # a V that dips and pulls up
	_squad(9, 0.0, 3.6, func(s, i):
		var k: float = i - 4.0
		return Vector2(180.0 + k * 50.0 + 40.0 * sin(s * 1.6), -40.0 - absf(k) * 26.0 + 265.0 * sin(minf(PI, s * 0.95))), 0.5, 0.3, 9, _drip)

func _sw3_a() -> void:                     # a lying eight
	_squad(12, 0.2, 5.2, func(s, _i):
		var a: float = s * 1.7
		return Vector2(180.0 + 190.0 * sin(a), 140.0 + 85.0 * sin(a * 2.0) - 220.0 * maxf(0.0, 1.0 - s) - 240.0 * maxf(0.0, s - 4.2)), 0.9, 0.5, 7, _trio)

func _sw3_b() -> void:                     # a hanging line swung in from the side like a pendulum
	for sd in [-1.0, 1.0]:
		_squad(6, 0.0, 4.2, func(s, i):
			var a: float = sd * (1.5 - 0.75 * s)
			return Vector2(180.0 + (110.0 + i * 38.0) * sin(a), -70.0 + (110.0 + i * 38.0) * cos(a)), 0.4, 0.34, 10, _drip)

func _sw3_c() -> void:                     # wound in to the middle, thrown out again
	_squad(12, 0.0, 4.4, func(s, i):
		var a: float = i * TAU / 12.0 + s * 1.3
		var r: float = 330.0 - 250.0 * smoothstep(0.0, 1.8, s) + 330.0 * smoothstep(2.6, 4.2, s)
		return Vector2(180.0 + r * cos(a), 150.0 + r * 0.62 * sin(a) - 330.0 * (1.0 - smoothstep(0.0, 1.6, s)) - 330.0 * smoothstep(2.6, 3.8, s)), 1.1, 0.45, 6, _file)

func _sw3_d() -> void:                     # out of both top corners, crossing low and up the far side: a long U each
	for sd in [-1.0, 1.0]:
		_squad(7, 0.22, 3.6, func(s, _i):
			var a: float = s * 0.95
			return Vector2(180.0 + sd * 215.0 * cos(a), -40.0 + 235.0 * sin(a)), 0.3, 0.32, 9, _pair)

# ---------------------------------------------------------------- the five

# 1: six ships abreast, each drops one column: a big one, three small. First three of them, then all, then the line slides
func _columns() -> void:
	var t0: float = g.t
	for i in 6:
		_post("spear", 200.0, t0, 17.5, func(u: float) -> Vector2:
			return Vector2(-45.0 + 90.0 * i + 42.0 * smoothstep(10.0, 12.0, u) * sin((u - 10.0) * 1.25), 70.0 + (14.0 if i % 2 == 0 else 0.0)),
			func(e, u):
				var k := _nth(e, "c", u, 0.23)
				if k < 0: return
				if (k + i * 2) % 4 == 0: _b(e.x, e.y + 60.0, DOWN, 78.0)
				else: _s(e.x, e.y + 60.0, DOWN, 78.0),
			0.0 if i % 2 == 0 else 2.8)

# 2: four ships from each corner; their streams run slantwise through each other. One side, both sides, then they swing
func _weave() -> void:
	var t0: float = g.t
	for sd in [-1.0, 1.0]:
		for i in 4:
			_post("spear", 240.0, t0, 19.5, func(u: float) -> Vector2:
				return Vector2(180.0 + sd * (262.0 - i * 72.0 + 14.0 * sin(u * 0.9)), 48.0 + i * 20.0),
				func(e, u):
					var k := _nth(e, "w", u, 0.17)
					if k < 0 or (k + i * 4) % 14 >= 11: return      # a door in every stream, running down it
					var a: float = DOWN + sd * (0.60 + 0.20 * smoothstep(11.0, 13.0, u) * sin((u - 11.0) * 1.1))
					if (k + i * 4) % 14 == 5: _b(e.x, e.y + 60.0, a, 88.0)
					else: _s(e.x, e.y + 60.0, a, 88.0)
					if u > 11.0 and i == 3 and k % 14 == 0 and sd > 0.0:
						for j in 5: st.later(j * 0.14, func(): if not e.dead: _r(180.0, 60.0, DOWN, 105.0)),
				(0.0 if sd < 0.0 else 3.2) + i * 0.15)

# 3: five pods let giants fall; each splits once, on the way down, into a fan of small ones
func _split() -> void:
	var t0: float = g.t
	for i in 5:
		_post("pod", 330.0, t0, 19.5, func(u: float) -> Vector2:
			return Vector2(180.0 + (i - 2) * 108.0 + 26.0 * sin(u * 0.8 + i), 62.0 + 22.0 * absf(i - 2.0) + 8.0 * sin(u * 1.4 + i)),
			func(e, u):
				var full: float = smoothstep(9.0, 10.0, u)
				var k := _nth(e, "g", u, 1.5, 1.25 + 0.30 * ((i * 2) % 5))
				if k >= 0:
					_giant(e.x, e.y + 24.0, 1.7 if k % 2 == 0 else 2.6, 13 if full < 1.0 else 15)
				if full >= 1.0 or u < 5.0:
					var q := _nth(e, "f", u, 0.22)
					if q >= 0 and (q + i * 4) % 9 < 5: _s(e.x + (54.0 if (q + i * 4) / 9 % 2 == 0 else -54.0), e.y, DOWN, 84.0),
			absf(i - 2.0) * 0.12)

func _giant(x: float, y: float, age: float, n: int) -> void:
	var b = _g(x, y, DOWN, 82.0)
	if b == null: return
	b.pop = age
	b.on_pop = func(q):
		g.part(q.x, q.y, 0.0, 0.0, 0.22, 18.0, "bloom", Color(1.0, 0.62, 0.80, 0.6))
		for j in n:
			var u: float = j / float(n - 1) * 2.0 - 1.0
			if j == n / 2: _r(q.x, q.y, DOWN, 66.0)
			else: _s(q.x + 8.0 * u, q.y, DOWN + u * 1.05, 66.0)

# 4: six carriers side by side, each opens its part of a wall right across the sky. Every wall has its openings somewhere else; then the
# walls slide and red posts stand at the openings. A carrier shot down leaves its part open
const HOLES := [90.0, 200.0, 300.0, 230.0, 120.0, 30.0, 130.0, 250.0, 330.0, 210.0]
func _walls() -> void:
	var t0: float = g.t
	for i in 6:
		_post("spear", 520.0, t0, 22.5, func(u: float) -> Vector2: return Vector2(-45.0 + 90.0 * i, 42.0 + 10.0 * sin(u * 1.2 + i * 1.1)),
			func(e, u):
				var k := _nth(e, "w", u, 1.25, 1.0)
				if k < 0 or u > 19.5: return
				var hole: float = HOLES[k % HOLES.size()]
				var half: float = 46.0 if k < 3 else (32.0 if k < 8 else 26.0)
				var a: float = DOWN + (0.0 if k < 7 else (0.24 if k % 2 == 0 else -0.24))
				for j in 12:                      # two courses of bricks, the second in the joints of the first
					if k < 3 and j % 2 == 1: continue
					var x: float = L + 90.0 * i + 3.75 + 7.5 * j
					var near: float = minf(absf(x - hole), minf(absf(x - hole - 270.0), absf(x - hole + 270.0)))
					if near < half or (j % 6 == 1 or j % 6 == 3) and k >= 3: continue      # room round the big ones
					var y: float = e.y + (50.0 if j % 2 == 0 else 40.0)
					if k >= 7 and near < half + 7.5: _unfurl(_r(e.x, y, DOWN, 54.0), x - e.x, a, 54.0)
					elif j % 6 == 2: _unfurl(_b(e.x, y, DOWN, 54.0), x - e.x, a, 54.0)
					else: _unfurl(_s(e.x, y, DOWN, 54.0), x - e.x, a, 54.0),
			absf(i - 2.5) * 0.12)

# 5: three sprinklers, each swinging in its own time; where the sprays overlap the sky shuts. Then rows of big ones come down through it
func _sprinklers() -> void:
	var t0: float = g.t
	for i in 3:
		var c: float = i - 1.0
		_post("shell", 950.0, t0, 22.5, func(u: float) -> Vector2: return Vector2(180.0 + c * 172.0 + 14.0 * sin(u * 0.7 + i), 92.0 - 16.0 * absf(c)),
			func(e, u):
				var k := _nth(e, "s", u, 0.105)
				if k >= 0:                             # three ribbons to a ship, beads close enough to read as one stroke, cut into lengths
					var a: float = DOWN - c * 0.20 + 0.80 * sin(u * (0.90 + 0.10 * i) + i * 2.1)
					var n: int = 3 if u < 5.0 else (5 if u < 12.0 else 6)
					for j in n:
						var m: int = (k + j * 5) % 15
						if m >= 12: continue
						var aa: float = a + (j - (n - 1) * 0.5) * (0.46 if n == 3 else 0.37)
						if m == 0: _b(e.x, e.y + 42.0, aa, 72.0)
						elif m == 1 or m == 11: continue
						elif m < 7 and j == 1 and (k + 5) / 15 % 3 == 0: _r(e.x, e.y + 42.0, aa, 72.0)
						else: _s(e.x, e.y + 42.0, aa, 72.0)
				if i == 1 and u > 9.0:
					var q := _nth(e, "row", u, 1.7, 9.0)
					if q >= 0:
						for j in 12: _unfurl(_b(e.x, e.y + 30.0, DOWN, 58.0), L + 22.0 + 45.0 * j + (22.0 if q % 2 == 0 else 0.0) - e.x, DOWN, 58.0, 0.9),
			0.0 if i == 1 else 2.6)

# ---------------------------------------------------------------- the middle boss: the Lancer

func _mid() -> void:
	hold = true
	var e = g.new_foe("bio_lc_k", 180.0, -120.0, 900.0, 4000)
	e.banked = true
	e.big = true
	e.heavy = 1.0
	e.boxes = [Vector3(0, -38, 28), Vector3(-19, 18, 11), Vector3(19, 18, 11), Vector3(-19, 55, 11), Vector3(19, 55, 11), Vector3(-19, 80, 11), Vector3(19, 80, 11)]
	e.d = {}
	e.after_die = func(_f): hold = false
	e.upd = func(f, dt):
		if f.t > 30.0:
			f.y -= minf(300.0, (f.t - 30.0) * 300.0) * dt
			if f.y < -160.0:
				f.gone = true
				if g.mode == "bot": print("LANCER left with %.0f" % f.hp)
				hold = false
			return
		f.y += minf(260.0 * dt, (88.0 - f.y) * minf(1.0, dt * 3.0))
		var side: float = 60.0 * sin(f.t * 0.6)
		f.x = 180.0 + side
		f.bk = st.bank_idx(f, 36.0 * cos(f.t * 0.6), 0.10, 3, dt)
		if f.t < 1.6 or not g.alive: return
		var u: float = f.t - 1.6
		if u < 13.0: f.hp = maxf(f.hp, 380.0)      # she is not shot down before she has shown both
		# fans of giants, small ones in the spaces, every other fan half a step over (0 to 9 s, and again from 20)
		if u < 8.6 or u >= 20.0:
			var k := _nth(f, "fan", u, 1.25)
			if k >= 0:
				var off: float = 0.0 if k % 2 == 0 else 0.5
				for j in 7:                       # swept out from one side to the other, so no two giants lie on each other
					var a: float = DOWN + (j - 3.0 + off) * 0.36
					st.later((j if k % 2 == 0 else 6 - j) * 0.12, func():
						if f.dead: return
						_g(f.x, f.y + 84.0, a, 84.0)
						for m in 4: _s(f.x, f.y + 84.0, a + 0.18, 86.0 - 8.0 * m))
			var q := _nth(f, "red", u, 3.45, 2.6)
			if q >= 0:
				var way: float = clampf(g.aim(f.x, f.y + 88.0), DOWN - 0.7, DOWN + 0.7)
				for j in 7: st.later(j * 0.13, func(): if not f.dead: _r(f.x, f.y + 88.0, way, 100.0))
		# two walls with one lane winding down between them (9 to 20 s)
		if u >= 9.6 and u < 20.0:
			var k := _nth(f, "lane", u, 0.17, 9.6)
			if k >= 0:
				var v: float = u - 9.6
				var c: float = 180.0 + side * maxf(0.0, 1.0 - v) + 105.0 * sin(v * 0.95) * minf(1.0, v)
				var half: float = lerpf(78.0, 40.0, minf(1.0, v / 4.0))
				for sd in [-1.0, 1.0]:
					for m in 5:
						var x: float = c + sd * (half + m * 34.0)
						if x < L or x > R: continue
						var big: bool = m > 0 and (k + m * 2) % 3 == 0
						if m > 0 and not big: continue
						_unfurl(_b(f.x + sd * 19.0, f.y + 84.0, DOWN, 92.0) if big else _s(f.x + sd * 19.0, f.y + 84.0, DOWN, 92.0), x - f.x - sd * 19.0, DOWN, 92.0, 0.6)

# ---------------------------------------------------------------- the boss: Kagura

const BOSS_HP := 6200.0
const BOSS_SCORCH := 40.0
const B_FLOOR := [0.70, 0.36, 0.0]
const B_MIN := [15.0, 17.0, 20.0]
const B_LEN := [20.0, 22.0, 28.0]
var boss_e = null
var bph := 0
var bt := 0.0                            # time in this phase
var bT := 0.0

func _boss() -> void:
	hold = true
	g.song_boss = true
	var K = load("res://scripts/family/kagura.gd").new()
	var R: Dictionary = K._rig(g)
	var e = g.new_foe("bio_r5", 180.0, -130.0, BOSS_HP, 12000)
	boss_e = e
	e.big = true
	e.boxes = [Vector3(0, 0, 54), Vector3(0, 52, 26), Vector3(-63, -8, 30), Vector3(63, -8, 30)]
	e.invuln = true
	var s := {"x": e.x, "y": e.y, "vx": 0.0, "vy": 0.0, "bank": 0.0, "hp": e.hp, "pose": 10, "chains": [], "acc": 0.0}
	e.d = {"name": "KAGURA", "bar": 1.0, "rig": s, "act": 1, "quiet": 0.0, "n": {}, "burn": 0.0}
	g.boss = e
	e.upd = func(f, dt):
		_boss_step(f, dt)
		s.acc += dt
		while s.acc >= K.STEP:
			s.acc -= K.STEP
			K._step(R, s, f)
	e.drw = func(f): K._draw(g, R, s, f)
	e.on_die = func(f):
		f.dead = false
		f.dying = true
		f.touch = false
		f.d["fall"] = 0.0
		f.d.bar = 0.0

func _boss_step(e, dt: float) -> void:
	e.d.burn = maxf(0.0, e.d.burn - dt)
	if e.dying:
		_boss_fall(e, dt)
		return
	bT += dt
	e.y += (112.0 - e.y) * minf(1.0, dt * 1.9)
	e.x = 180.0 + 34.0 * minf(1.0, bT / 4.0) * sin(bT * 0.5)
	if bT < 1.4: return
	e.invuln = false
	bt += dt
	if bph < 2:
		var fl: float = e.hp0 * B_FLOOR[bph]
		if e.hp < fl: e.hp = fl
		if bt >= B_LEN[bph] or (bt >= B_MIN[bph] and e.hp <= fl + 0.5):
			bph += 1
			bt = 0.0
			for id in ["a", "b", "c", "d"]: e.d.erase(id)
			if g.mode == "bot": print("KAGURA phase %d at %.1f hp %.2f deaths %d" % [bph + 1, bT, e.hp / e.hp0, g.stats.deaths])
	elif bt < B_MIN[2]: e.hp = maxf(e.hp, e.hp0 * 0.06)
	elif bt > B_LEN[2]: e.hp -= e.hp0 * 0.05 * dt      # nobody sits here all night
	if e.hp <= 0.0 and not e.dying: g.damage(e, 1.0)
	e.d.bar = maxf(0.0, e.hp) / e.hp0
	if not g.alive or e.dying: return
	match bph:
		0: _hoses(e, bt)
		1: _shelves(e, bt)
		2: _tide(e, bt)

# 1: a hose from each shoulder; they swing across each other and apart again, and big ones fall between
func _hoses(e, u: float) -> void:
	var k := _nth(e, "a", u, 0.15, 0.3)
	if k >= 0:
		var a: float = 0.28 - 0.62 * sin(u * 0.85 + 0.6)
		for sd in [-1.0, 1.0]:
			for j in 3:
				if j != 1 and u < 4.0: continue
				_s(e.x + sd * 60.0, e.y + 24.0, DOWN - sd * (a + (j - 1) * 0.17), 96.0)
	var q := _nth(e, "b", u, 1.5, 1.0)
	if q >= 0:
		for j in 6: _b(e.x, e.y + 60.0, DOWN + (j - 2.5 + (0.5 if q % 2 == 0 else 0.0)) * 0.34, 62.0)
	var r := _nth(e, "c", u, 3.6, 6.0)
	if r >= 0:
		var way: float = clampf(g.aim(e.x, e.y + 78.0), DOWN - 0.7, DOWN + 0.7)
		for j in 8: st.later(j * 0.13, func(): if not e.dying: _r(e.x, e.y + 78.0, way, 104.0))

# 2: she throws giants out to left, right and middle; each opens into a level shelf that falls. A flight of steps to weave down through
const STEP_X := [40.0, 320.0, 180.0, 350.0, 10.0, 200.0, 90.0, 290.0]
func _shelves(e, u: float) -> void:
	var k := _nth(e, "a", u, 0.76, 0.3)
	if k >= 0:
		_shelf(e, STEP_X[k % 8], 9)
		if k >= 3: _shelf(e, STEP_X[(k + 3) % 8] + (270.0 if STEP_X[k % 8] < 180.0 else -270.0), 7)
	var q := _nth(e, "b", u, 0.22, 3.0)
	if q >= 0 and q % 10 < 8:
		for sd in [-1.0, 1.0]: _s(e.x + sd * 52.0, e.y + 30.0, DOWN + sd * (0.05 + 0.13 * (q % 10)), 84.0)

func _shelf(e, x: float, n: int) -> void:
	var from := Vector2(e.x, e.y + 40.0)
	var to := Vector2(x, 175.0)
	var b = _g(from.x, from.y, (to - from).angle(), 100.0)
	if b == null: return
	b.wait = 0.0
	b.pop = maxf(0.7, from.distance_to(to) / 230.0)
	var v: Vector2 = (to - from) / b.pop
	b.vx = v.x
	b.vy = v.y
	b.on_pop = func(p):
		g.part(p.x, p.y, 0.0, 0.0, 0.22, 18.0, "bloom", Color(1.0, 0.62, 0.80, 0.6))
		_b(p.x, p.y, DOWN, 64.0)
		for j in range(1, n + 1):
			for sd in [-1.0, 1.0]:
				if j == n: _unfurl(_r(p.x, p.y, DOWN, 64.0), sd * j * 14.0, DOWN, 64.0, 0.6)
				else: _unfurl(_s(p.x, p.y, DOWN, 64.0), sd * j * 14.0, DOWN, 64.0, 0.6)

# 3: lanes of big slow bullets that sway and close up, and her own spray sweeping across them
func _tide(e, u: float) -> void:
	var tight: float = clampf(u / 14.0, 0.0, 1.0)
	var k := _nth(e, "a", u, 0.34, 0.2)
	if k >= 0:
		var gap: float = 78.0
		for j in 9:
			var x: float = 180.0 + (j - 4.0) * gap + (18.0 + 30.0 * tight) * sin(u * 1.1)
			if x < L or x > R: continue
			if k % 2 == 0: _b(x, -14.0, DOWN, 70.0)
			else:
				for sd in [-1.0, 1.0]: _s(x + sd * (4.0 + 15.0 * tight), -14.0, DOWN, 70.0)
	var q := _nth(e, "b", u, 0.15, 2.0)
	if q >= 0:
		var a: float = DOWN + 0.95 * sin(u * 1.05)
		for j in (3 if u < 9.0 else 5): _s(e.x, e.y + 70.0, a + (j - (1 if u < 9.0 else 2)) * 0.42, 84.0)
	var r := _nth(e, "c", u, 3.2, 5.0)
	if r >= 0:
		var way: float = clampf(g.aim(e.x, e.y + 78.0), DOWN - 0.8, DOWN + 0.8)
		for j in 9: st.later(j * 0.13, func(): if not e.dying: _r(e.x, e.y + 78.0, way + 0.02 * (j - 4), 104.0))

# she goes up with everything that still hangs
func _boss_fall(e, dt: float) -> void:
	var was: float = e.d.fall
	e.d.fall += dt
	e.d.burn = 1.4
	e.y += 10.0 * dt
	if was == 0.0:
		var hv: Dictionary = g._hv if g._hv != null else g._hv_new()
		hv["jumps"] = 99
		hv["seeds"] = 0
		_find()
		for b in live.duplicate(): _take(b, 0, hv, Vector2(b.x - e.x, b.y - e.y).length() / 420.0)
	for k in [0.05, 0.5, 0.9, 1.25]:
		if was < k and e.d.fall >= k: g.explode(e.x + 60.0 * sin(k * 9.0), e.y + 36.0 * cos(k * 13.0), 1.6)
	if e.d.fall >= 1.7:
		e.gone = true
		boss_e = null
		if g.mode == "bot": print("KAGURA down at %.1f burnt %d longest fire %d" % [bT, int(e.d.get("burnt", 0)), longest])
		finish(e.x, e.y, bT)

# ---------------------------------------------------------------- the fire

func on_throw(n: int, og: bool, hv) -> void:
	if hv == null: return
	hv["jumps"] = 99 if og else int(n / 9)
	hv["lit"] = 0
	hv["og"] = og

func on_wiped(b, hv) -> void:                # already cleared, counted and paid by the wave itself
	if b.tag != "lantern": return
	b.tag = ""
	if hv == null: return
	# the wave reaches far in one step, so the near ones go up first and the fire is seen to run out from you
	_light(b.x, b.y, 0, hv, maxf(0.0, Vector2(b.x, b.y).distance_to(g.pos) - 40.0) / 560.0, b.look)

func _light(x: float, y: float, gen: int, hv, wait: float, look: int = 40) -> void:
	hv.left += 1                             # the throw's count stays open while anything of it burns
	flames.append({"x": x, "y": y, "gen": gen, "hv": hv, "t": -wait, "st": 0, "look": look})

func _take(b, gen: int, hv, wait: float) -> void:
	if b.tag != "lantern": return
	b.tag = ""
	g.shots.erase(b)
	g._fever_coin(b, hv)
	g._fever_wiped(1, hv)
	_light(b.x, b.y, gen, hv, wait, b.look)

func _find() -> void:
	live.clear()
	for b in g.shots:
		if b.tag == "lantern" and b.y > -20.0: live.append(b)

func step(dt: float) -> void:
	way_n += 1
	if way_n % 4 == 0 and (not g.shards.is_empty() or not flames.is_empty()): _find()
	_tick_fire(dt)

func _tick_fire(dt: float) -> void:
	# a plate in flight lights what it passes through
	if not g.shards.is_empty() and way_n % 4 == 0:
		for s in g.shards:
			if s.hv == null or s.home: continue
			for b in live:
				if b.tag != "lantern": continue
				var dx: float = b.x - s.x
				var dy: float = b.y - s.y
				if dx * dx + dy * dy < 256.0: _take(b, 0, s.hv, 0.0)
	var i := 0
	while i < flames.size():
		var f: Dictionary = flames[i]
		i += 1
		f.t += dt
		if f.st == 0 and f.t >= 0.0:
			f.st = 1
			_burst(f)
		if f.st == 1 and f.t >= T_JUMP * 0.5:
			f.st = 2
			if f.gen < int(f.hv.get("jumps", 0)):
				for b in live:
					if b.tag != "lantern": continue
					var dx: float = b.x - f.x
					var dy: float = b.y - f.y
					if dx * dx + dy * dy > JUMP * JUMP: continue
					arcs.append([Vector2(f.x, f.y), Vector2(b.x, b.y), 0.0])
					_take(b, f.gen + 1, f.hv, T_JUMP * 0.5)
		if f.st == 2 and f.t >= 0.5:
			f.st = 3
			f.hv.left -= 1
			if f.hv.left == 0: g._hv_done(f.hv)
	flames = flames.filter(func(f): return f.t < BURN)
	for a in arcs: a[2] += dt
	arcs = arcs.filter(func(a): return a[2] < 0.8)

func _burst(f: Dictionary) -> void:
	var hv: Dictionary = f.hv
	hv["lit"] = int(hv.get("lit", 0)) + 1
	longest = maxi(longest, hv.lit)
	var k: int = hv.lit
	g.sfx.play("sx_graft", 0.8, 0.0, pow(2.0, minf(19.0, k * 0.75) / 12.0), 30)      # each one a step higher, so you hear it run
	if k % 5 == 1: g.sfx.play("bio_snap", 0.55, 0.05, 0.8, 90)
	g.part(f.x, f.y, 0.0, 0.0, 0.26, 21.0, "bloom", Color(1.0, 0.56, 0.24, 0.55))
	g.part(f.x, f.y, 0.0, 0.0, 0.14, 11.0, "bloom", Color(1.0, 0.95, 0.82, 0.95))
	g.spark(f.x, f.y, 5, Color(1.0, 0.78, 0.45), 95.0)
	if k == 16 or k == 30: g.shock(f.x, f.y, 0.7, 0.5)
	g._hv = hv                               # what the fire kills belongs to the throw
	for e in g.foes.duplicate():
		if e.dead or e.gone or e.dying or e.invuln or e.y < -20.0: continue
		var d := Vector2(e.x - f.x, e.y - f.y).length()
		if e == g.boss:
			if d < 128.0: _scorch(e, f)
		elif e.big:
			if d < 80.0: g.damage(e, 40.0)
		elif d < NEAR + 6.0: g.damage(e, 99.0)
	g._hv = null

func _scorch(e, f: Dictionary) -> void:
	arcs.append([Vector2(f.x, f.y), Vector2(e.x, e.y + 30.0), 0.0])
	e.d["burn"] = minf(1.6, float(e.d.get("burn", 0.0)) + 0.35)
	e.d["burnt"] = int(e.d.get("burnt", 0)) + 1
	g.damage(e, BOSS_SCORCH)

func draw_front() -> void:
	for a in arcs:
		var u: float = clampf(a[2] / (T_JUMP * 0.5), 0.0, 1.0)
		var al: float = clampf(1.0 - (a[2] - 0.2) / 0.6, 0.0, 1.0)
		var to: Vector2 = a[0].lerp(a[1], u)
		g.draw_line(a[0], to, Color(1.0, 0.42, 0.20, 0.55 * al), 5.0)
		g.draw_line(a[0], to, Color(1.0, 0.93, 0.80, al), 1.0 + al)
	for f in flames:
		if f.t < 0.0:
			g._spr(g._big_key(f.look, 0), Vector2(f.x, f.y))      # caught, not alight yet
			continue
		var u: float = f.t / BURN
		var c := Vector2(f.x, f.y - 5.0 * u)
		var fl := 1.0 + 0.12 * sin(g.t * 23.0 + f.x)
		g.glow(c, (38.0 if f.look == 41 else 28.0) * (1.0 - 0.55 * u) * fl, Color(1.0, 0.50, 0.18, 0.8 * (1.0 - u)))
		g.glow(c, (17.0 if f.look == 41 else 12.0) * (1.0 - 0.8 * u), Color(1.0, 0.92, 0.72, 0.95 * (1.0 - u * u)))
	if boss_e != null and not boss_e.gone and float(boss_e.d.get("burn", 0.0)) > 0.0:
		var bk: float = minf(1.0, boss_e.d.burn)
		for j in 5:
			var a: float = j * TAU / 5.0 + g.t * 1.3
			g.glow(Vector2(boss_e.x + cos(a) * 46.0, boss_e.y + 12.0 + sin(a) * 38.0), 24.0 + 5.0 * sin(g.t * 17.0 + j), Color(1.0, 0.5, 0.18, 0.5 * bk))
