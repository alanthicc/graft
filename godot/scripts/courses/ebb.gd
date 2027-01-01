extends "res://scripts/courses/course.gd"
# EBB. Speed and time: lines that stop in mid air and go on, rain that falls faster and faster, fields that are laid and all set off at once.
# Behind it, the stage's old rule, on its authored moments only: the tide turns (_tide) and every bullet slides back the way it came.
# mt is the writing clock. It stands still while the tide is out, so a pattern waits for its own bullets. Everything here runs on acts
# (_act): a formation and its hand, asked every step, over after its seconds.
const SLACK := 0.5                    # s to slow to a stop, the same again to get going
const STILL := 0.25
const BACK := -0.95
const TOP := 215.0                     # px/s: nothing is thrown faster than this, however far it goes

var tt := -1.0                         # s into this tide; below 0 the water just runs
var ebb_len := 0.7
var swell := 0.0                       # the Gunship's first phase: the water swells and slackens
var going := true
var pen = null
var boss_e = null
var mt := 0.0
var acts: Array = []

func beats() -> Array:
	var c := crafted()
	return [
		[0.0, "LOW WATER", _open],
		[13.0, c[0].name, c[0].go],
		[30.0, "", _swarm1],
		[37.5, c[1].name, c[1].go],
		[56.5, "", _swarm2],
		[65.0, "SPLIT SHELL", _mid],
		[65.1, "", _dash],
		[65.3, c[2].name, c[2].go],
		[86.0, "", _swarm3],
		[93.4, c[3].name, c[3].go],
		[120.5, c[4].name, c[4].go],
		[148.0, "THE GUNSHIP", _boss],
	]

func crafted() -> Array: return [
	{"level": 1, "name": "STOP AND GO", "secs": 18.0, "go": _stop_go},
	{"level": 2, "name": "HEAVY RAIN", "secs": 20.0, "go": _rain},
	{"level": 3, "name": "SCISSORS", "secs": 22.0, "go": _scissors},
	{"level": 4, "name": "THE JAM", "secs": 24.0, "go": _jam},
	{"level": 5, "name": "MINEFIELD", "secs": 28.0, "go": _mines},
]

func ready() -> void:
	g.tide_k = 1.0
	pen = load("res://scripts/family/gunshipStorm.gd").new()
	pen.st = st
	pen.g = g

# ------------------------------------------------------------------------------------------------ the ordinary waves. Everything here has two speeds:
# they rush in, stop dead, and rush on

func waves() -> Array:
	return [
		[30.0, 10.0, "WAVE 1", _wv1],
		[56.5, 10.0, "WAVE 2", _wv2],
		[86.0, 11.0, "WAVE 3", _wv3],
		[120.5, 12.0, "WAVE 4", _wv4],
	]

func passes() -> Array: return [[16.5, 27.0, 3.0, _dart_by], [41.0, 53.0, 3.0, _dart_by], [69.0, 83.0, 3.2, _dart_by], [97.0, 115.0, 3.6, _dart_by], [124.5, 143.0, 5.0, _dart_by]]

func _halt(s: float, a: float, b: float) -> float: return minf(s, a) + maxf(0.0, s - a - b)      # the seconds they have flown: they stand still from a for b s

func _two(e, _k) -> void: for j in 2: _drop(e.x + (j * 2 - 1) * 8.0, e.y + 12.0)
func _brake(e, _k) -> void:                  # a file that runs, stops and goes on
	for j in 3: _lay(e.x, e.y + 10.0, Vector2(e.x, e.y + 100.0 - 15.0 * j), 1.3, PI / 2.0, 105.0)

# a rank that drops in, stops dead in line, fires together and shoots off downward past you
func _rank(n: int, y: float, bend: float) -> void:
	file(n, 0.0, 3.6, func(s, i):
		var o: float = i - (n - 1) / 2.0
		var q: float = _halt(s, 0.5, 1.3)
		return Vector2(180.0 + o * 330.0 / n + signf(o) * 420.0 * maxf(0.0, q - 0.9) , -60.0 + (y + 60.0 - absf(o) * bend) * minf(1.0, q * 2.0) - 380.0 * maxf(0.0, q - 0.5) * maxf(0.0, q - 0.5)), {"at": [0.9], "hand": _brake})

# from one side to the middle in a blink, a stop, and on to the other side
func _dash_line(sd: float, n: int, y: float) -> void:
	file(n, 0.1, 3.4, func(s, i):
		var q: float = _halt(s, 0.55, 0.9)
		return Vector2(180.0 + sd * (290.0 - 420.0 * q) + sd * (i - n / 2) * 6.0, y + 16.0 * (i % 3)), {"warn": sd, "at": [0.8], "hand": _two})

func _guard(x: float, y: float, stay: float, hp: float, late: float) -> void:
	st.later(late, func():
		if done: return
		guest("spear", Vector2(x, -110.0), Vector2(x, y), stay, hp, 1.5, func(e, k):
			for j in 5: _lay(e.x, e.y + 60.0, Vector2(e.x + (j - 2) * 24.0, e.y + 150.0 - 10.0 * absf(j - 2)), 1.5, g.aim(e.x, e.y + 150.0), 100.0, 1)))

func _bulk(x: float, y: float, stay: float, late: float) -> void:
	st.later(late, func():
		if done: return
		guest("shell", Vector2(x, -110.0), Vector2(x, y), stay, 65.0, 1.7, func(e, k):
			for j in 14:
				var a: float = (j + 0.5 * (k % 2)) * TAU / 14.0
				_lay(e.x, e.y + 20.0, Vector2(e.x, e.y + 20.0) + Vector2.from_angle(a) * 84.0, 1.5, a, 88.0)))

func _wv1() -> void:
	_rank(7, 150.0, 10.0)
	st.later(2.0, func(): _dash_line(-1.0, 7, 110.0))
	_guard(90.0, 120.0, 4.0, 24.0, 2.6)
	_guard(270.0, 120.0, 4.0, 24.0, 3.0)
	st.later(4.4, func(): _dash_line(1.0, 7, 170.0))
	st.later(6.4, func(): _rank(9, 180.0, 14.0))

func _wv2() -> void:
	_bulk(180.0, 130.0, 6.0, 0.0)
	for sd in [-1.0, 1.0]: st.later(1.4 + sd * 0.3, func(): _dash_line(sd, 6, 150.0 + sd * 40.0))
	st.later(4.0, func(): _rank(7, 200.0, -10.0))
	_guard(60.0, 110.0, 3.6, 24.0, 4.8)
	_guard(300.0, 110.0, 3.6, 24.0, 4.8)
	st.later(6.8, func(): _dash_line(1.0, 8, 120.0))

func _wv3() -> void:
	for i in 3: _guard(70.0 + 110.0 * i, 110.0 + 26.0 * (i % 2), 5.0, 26.0, i * 0.2)
	st.later(1.4, func(): _rank(9, 210.0, 16.0))
	st.later(3.4, func(): _dash_line(-1.0, 8, 160.0))
	_bulk(110.0, 125.0, 5.0, 4.6)
	st.later(5.4, func(): _dash_line(1.0, 8, 210.0))
	st.later(7.6, func(): _rank(9, 160.0, -12.0))

func _wv4() -> void:
	_bulk(85.0, 125.0, 7.0, 0.0)
	_bulk(275.0, 150.0, 7.0, 1.0)
	st.later(1.2, func(): _rank(7, 210.0, 0.0))
	for i in 3: st.later(3.2 + i * 1.3, func(): _dash_line(-1.0 if i % 2 == 0 else 1.0, 7, 110.0 + 50.0 * i))
	_guard(180.0, 100.0, 4.0, 28.0, 4.0)
	st.later(8.4, func(): _rank(9, 180.0, 14.0))

# through a pattern: in, a stop, out. No shots
func _dart_by(k: int) -> void:
	var sd := -1.0 if k % 2 == 0 else 1.0
	file(6, 0.12, 3.0, func(s, i):
		var q: float = _halt(s, 0.5, 0.7)
		return Vector2(180.0 + sd * (290.0 - 400.0 * q), 150.0 + 45.0 * (k % 3) + 60.0 * q * (1.0 if k % 3 == 0 else -0.6)), {"warn": sd})

# ------------------------------------------------------------------------------------------------ time

func _k(u: float) -> float:
	if u < SLACK: return 1.0 - smoothstep(0.0, 1.0, u / SLACK)
	u -= SLACK
	if u < STILL: return 0.0
	u -= STILL
	if u < SLACK: return BACK * smoothstep(0.0, 1.0, u / SLACK)
	u -= SLACK
	if u < ebb_len: return BACK
	u -= ebb_len
	if u < SLACK: return BACK * (1.0 - smoothstep(0.0, 1.0, u / SLACK))
	u -= SLACK
	return smoothstep(0.0, 1.0, u / SLACK) if u < SLACK else 2.0

func _tide(eb: float = 0.7) -> void:
	if tt >= 0.0 or not g.alive or done: return
	ebb_len = eb
	tt = 0.0

func step(dt: float) -> void:
	var k := 1.0
	if tt >= 0.0:
		tt += dt
		k = _k(tt)
		if k > 1.5:
			tt = -1.0
			k = 1.0
	elif swell > 0.0: k = 0.82 + 0.46 * sin(swell * TAU / 4.6)
	if going and k < 0.0: _turn(false)
	elif not going and k > 0.0: _turn(true)
	if solo_end > 0.0 and solo_end <= dt * 1.5: k = 1.0
	g.tide_k = k
	if g.bg != null and tt >= 0.0: g.bg.scroll += (k - 1.0) * g.bg.scroll_v * dt
	if k > 0.2: mt += dt * k
	if k < 0.0:
		for i in range(g.shots.size() - 1, -1, -1):      # back in the muzzle it came from
			if g.shots[i].age <= 0.03: g.shots.remove_at(i)
	for a in acts.duplicate():
		a.left -= dt
		if a.left <= 0.0:
			acts.erase(a)
			for e in a.crew:
				if e != null: e.d.out = maxf(0.0, e.d.out)
			continue
		if k > 0.3: a.upd.call(a, mt - float(a.t0))

func _turn(out: bool) -> void:
	going = out
	for i in range(g.shots.size() - 1, -1, -1):
		var b = g.shots[i]
		if not out and b.y > 630.0:
			g.shots.remove_at(i)
			continue
		if not b.red:                        # it goes by again, so it can be caught again
			b.inside = false
			b.dmin = 1e9
	g.sfx.play("bio_cancel", 0.18, 0.0, 0.55 if not out else 0.8)

func _act(secs: float, upd: Callable) -> Dictionary:
	var a := {"t0": mt, "left": secs, "upd": upd, "tm": {}, "crew": [], "slots": []}
	acts.append(a)
	return a

# the count of this beat, or -1 when it is not due yet
func _due(a: Dictionary, key: String, u: float, first: float, every: float) -> int:
	var n: int = a.tm.get(key, 0)
	var at: float = a.tm.get(key + "@", first)
	if u < at: return -1
	a.tm[key] = n + 1
	a.tm[key + "@"] = maxf(at + every, u)
	return n

# ------------------------------------------------------------------------------------------------ bullets

func _b(x: float, y: float, a: float, spd: float, look: int = 0, red: bool = false):
	var b = g.fire(x, y, a, spd, red, 30 if red else look)
	if b == null: return null
	b.life = 22.0
	if red: b.face = a
	if look == 40 or look == 41: pen.big(b, look)
	return b

# thrown to a place, where it stops; at age `go` it sets off again on `a`, up to `spd`
func _lay(x: float, y: float, to: Vector2, go: float, a: float, spd: float, look: int = 0, acc: float = 70.0, red: bool = false):
	var v := to - Vector2(x, y)
	var D := maxf(4.0, v.length())
	var b = _b(x, y, v.angle(), 100.0, look, red)
	if b == null: return null
	var hot: float = Vector2(b.vx, b.vy).length() / 100.0
	var T := minf(go - 0.1, maxf(0.7, 2.0 * D / TOP))
	var v0 := 2.0 * D / T
	b.vx = v.x / D * v0
	b.vy = v.y / D * v0
	b.acc = -v0 / T
	b.maxs = v0
	b.go_t = go
	b.go_a = a
	b.go_acc = acc
	b.go_max = spd * hot
	if red: b.face = a
	return b

# dropped, and falling faster and faster
func _drop(x: float, y: float, a: float = PI / 2.0, acc: float = 36.0, top: float = 128.0, look: int = 0):
	var b = _b(x, y, a, 10.0, look)
	if b == null: return null
	b.acc = acc
	b.maxs = top * maxf(1.0, Vector2(b.vx, b.vy).length() / 10.0)
	return b

# ------------------------------------------------------------------------------------------------ ships

func _new(key: String, p: Vector2, hp: float, value: int):
	var f = g.new_foe(key, p.x, p.y, hp, value)
	f.banked = true
	f.boxes = [Vector3(0, 6, 17), Vector3(-20, -6, 9), Vector3(20, -6, 9)] if key == "bio_dv_k" else [Vector3(0, -10, 24), Vector3(0, 34, 16)]
	return f

# a squadron on a path: path(u, i) in seconds; hand(e, n) every `every` s from `first` on, while it can be seen
func _squad(n: int, gap: float, dur: float, path: Callable, first: float, every: float, hand: Callable, hp: float = 11.0) -> void:
	var fm: Dictionary = st.form(n, "SQUADRON")
	for i in n:
		var i0 := i
		var f = _new("bio_dv_k", path.call(0.0, i), hp, 200)
		f.form = fm
		f.d = {"n": 0, "next": first}
		f.upd = func(e, dt):
			var u: float = e.t - i0 * gap
			if u < 0.0: return
			var p: Vector2 = path.call(u, i0)
			e.bk = st.bank_idx(e, (p.x - e.x) / maxf(dt, 0.0001), 0.02, 3, dt)
			e.x = p.x
			e.y = p.y
			if u > dur:
				e.gone = true
				return
			if u >= e.d.next and g.tide_k > 0.3 and st.in_view(e.x, e.y, -20.0):
				e.d.next = u + every
				hand.call(e, int(e.d.n))
				e.d.n += 1

# a formation that belongs to an act: slot(i, u) is each ship's place. A small ship that is shot down is replaced after `again` s;
# a big one (again 0) holds until its act is nearly over
func _crew(a: Dictionary, key: String, n: int, hp: float, slot: Callable, again: float) -> void:
	a.fm = st.form(n, "SQUADRON", 300)
	a.back = again
	for i in n:
		a.crew.append(_post(a, key, i, hp, slot, i * 0.08, again <= 0.0))
		a.crew[i].form = a.fm
	a.refill = func(i: int):
		a.crew[i] = _post(a, key, i, hp, slot, 0.0, again <= 0.0)

func _post(a: Dictionary, key: String, i: int, hp: float, slot: Callable, late: float, sturdy: bool):
	var s0: Vector2 = slot.call(i, 0.0)
	var f = _new(key, Vector2(s0.x, -90.0), hp, 300 if not sturdy else 2500)
	f.d = {"out": -1.0, "down": 0.0}
	if sturdy: f.heavy = 1.0
	var stay: float = a.left - 5.0
	f.upd = func(e, dt):
		var s: Vector2 = slot.call(i, mt - float(a.t0))
		var y := lerpf(-90.0, s.y, smoothstep(0.0, 1.0, (e.t - late) / 1.1))
		if e.d.out >= 0.0:
			e.d.out += dt
			y -= 420.0 * e.d.out * e.d.out
			if y < -90.0: e.gone = true
		if sturdy and e.t < stay: e.hp = maxf(e.hp, e.hp0 * 0.45)
		e.bk = st.bank_idx(e, (s.x - e.x) / maxf(dt, 0.0001), 0.02, 3, dt)
		e.x = s.x
		e.y = y
	return f

# the ships that are in place and can fire; the missing are sent for
func _up(a: Dictionary) -> Array:
	var out: Array = []
	for i in a.crew.size():
		var e = a.crew[i]
		if e.dead or e.gone:
			if a.back > 0.0 and a.left > 3.0:
				if e.d.down == 0.0: e.d.down = g.t
				elif g.t - e.d.down > a.back: a.refill.call(i)
		elif e.t > 1.2 + i * 0.08 and e.d.out < 0.0: out.append([i, e])
	return out

# ------------------------------------------------------------------------------------------------ the swarms

func _open() -> void:
	# a falling leaf, out of the top
	_squad(7, 0.22, 5.2, func(u, i): return Vector2(180.0 + 120.0 * sin(u * 1.7 + i * 0.1) + (i - 3) * 14.0, -40.0 + 150.0 * u - 26.0 * u * u), 1.0, 0.6, func(e, _n):
		for j in 2: _drop(e.x + (j * 2 - 1) * 7.0, e.y + 10.0))
	st.supply_pod(90.0, {"drop": "core"})
	st.later(3.2, func():
		# a long bow from the left edge, over the middle and out at the top right
		st.warn(-1.0, 210.0)
		_squad(9, 0.2, 4.2, func(u, _i): return Vector2(-130.0 + 150.0 * u, 230.0 - 60.0 * sin(u * 1.1) - 9.0 * u * u), 0.9, 0.45, func(e, n):
			for j in 2: _drop(e.x + (j * 2 - 1) * 9.0, e.y + 8.0, PI / 2.0, 30.0 + 14.0 * j)))
	st.later(4.0, func(): st.supply_pod(270.0, {"drop": "core"}))
	st.later(7.2, func():
		# down the right side in a slalom, back up the left
		_squad(10, 0.2, 5.6, func(u, _i): return Vector2(180.0 + 210.0 * cos(u * 0.62) + 26.0 * sin(u * 4.0), -40.0 + 250.0 * sin(u * 0.58)), 0.7, 0.42, func(e, n):
			for j in 3: _b(e.x, e.y + 10.0, PI / 2.0 + (j - 1) * 0.34, 78.0)))
	st.later(9.8, func():
		# an arrowhead straight down the middle, and back up over its own tail
		_squad(7, 0.0, 4.4, func(u, i):
			var k: float = absf(i - 3)
			return Vector2(180.0 + (i - 3) * (34.0 + 12.0 * u), -60.0 - 26.0 * k + 230.0 * sin(minf(u * 0.75, 3.5))), 0.6, 0.6, func(e, n):
				for j in 2: _b(e.x, e.y + 10.0, PI / 2.0 + (j - 0.5) * 0.3, 70.0 + 10.0 * (n % 2))))

func _swarm1() -> void:
	# steps: they dash, stop, fire, dash
	_squad(12, 0.13, 6.2, func(u, i):
		var s := floorf(u / 0.95)
		var q := smoothstep(0.0, 1.0, minf(1.0, fmod(u, 0.95) / 0.45))
		return Vector2(-110.0 + 100.0 * (s + q) + (i % 3) * 22.0, 60.0 + 46.0 * (i % 3) + 34.0 * sin((s + q) * 1.6)), 0.55, 0.95, func(e, n):
			for j in 5: _lay(e.x, e.y + 8.0, Vector2(e.x + (j - 2) * 17.0, e.y + 90.0 - 7.0 * absf(j - 2)), 1.1, PI / 2.0 + (j - 2) * 0.09, 92.0))
	st.later(2.8, func():
		# a pendulum hung from the top
		_squad(12, 0.17, 5.0, func(u, i): 
			var h := 1.15 * sin(u * 1.5 + 1.6)
			return Vector2(180.0 + 250.0 * sin(h), -150.0 + 330.0 * cos(h) - maxf(0.0, u - 3.6) * 160.0), 0.4, 0.34, func(e, n):
				for j in 3: _b(e.x, e.y + 10.0, PI / 2.0 + (j - 1) * 0.5, 66.0 + 14.0 * (n % 2))))

	st.later(5.8, func():
		# two hooks: down from both corners, round under each other and away
		for sd in [-1.0, 1.0]:
			_squad(6, 0.18, 4.4, func(u, _i): return Vector2(180.0 + sd * (200.0 - 90.0 * u + 26.0 * u * u), -40.0 + 270.0 * sin(u * 0.8)), 0.4, 0.42, func(e, n):
				for j in 2: _b(e.x, e.y + 8.0, PI / 2.0 + sd * (0.1 + 0.28 * j), 88.0 - 10.0 * j)))

func _swarm2() -> void:
	# an hourglass: two files cross in the middle and swing back out
	for sd in [-1.0, 1.0]:
		_squad(8, 0.16, 5.0, func(u, _i): return Vector2(180.0 + sd * 240.0 * cos(u * 1.0), -50.0 + 290.0 * sin(u * 0.72)), 0.7, 0.36, func(e, n):
			for j in 3: _drop(e.x, e.y + 8.0, PI / 2.0 + (j - 1) * 0.3 - sd * 0.2, 44.0, 112.0))
	st.supply_pod(180.0, {"drop": "core"})
	st.later(4.0, func():
		# a lying eight
		_squad(12, 0.2, 6.4, func(u, _i): return Vector2(180.0 + 190.0 * sin(u * 1.35 - 0.2), 150.0 + 74.0 * sin(u * 2.7 - 0.4) - 260.0 * maxf(0.0, 1.0 - u) - 200.0 * maxf(0.0, u - 5.2)), 1.0, 0.36, func(e, n):
			for j in 2: _b(e.x, e.y + 10.0, PI / 2.0 + (j * 2 - 1) * (0.2 + 0.2 * (n % 3)), 74.0)))

# while the big ship burns: two files race past each other, zig and zag
func _dash() -> void:
	for sd in [-1.0, 1.0]:
		_squad(7, 0.15, 3.6, func(u, _i): return Vector2(180.0 + sd * (300.0 - 190.0 * u), 120.0 + sd * 44.0 + 48.0 * absf(fmod(u * 1.7, 2.0) - 1.0)), 0.4, 0.3, func(e, n):
			for j in 2: _b(e.x, e.y + 8.0, PI / 2.0 + sd * (0.15 + 0.5 * j), 84.0 - 20.0 * j))

func _swarm3() -> void:
	# a wheel that opens and flies apart
	_squad(12, 0.0, 5.2, func(u, i): 
		var r: float = 60.0 + 34.0 * u + maxf(0.0, u - 3.4) * 190.0
		return Vector2(180.0, lerpf(-150.0, 170.0, smoothstep(0.0, 1.0, u / 1.3)) - 210.0 * maxf(0.0, u - 3.4)) + Vector2.from_angle(i * TAU / 12.0 + u * 1.3) * r, 1.2, 0.42, func(e, n):
			for j in 2: _b(e.x, e.y, PI / 2.0 + 0.7 * sin(e.x * 0.05 + j), 70.0 + 22.0 * j))
	st.supply_pod(60.0, {"drop": "core"})
	st.later(4.0, func():
		# four ranks of three drop in, hang and peel away to the sides
		_squad(12, 0.0, 6.0, func(u, i):
			var c: int = i / 3
			var w := maxf(0.0, u - c * 0.4)
			var out := maxf(0.0, w - 2.6)
			return Vector2(180.0 + (c - 1.5) * 118.0 + (-1.0 if c < 2 else 1.0) * 160.0 * out * out, lerpf(-150.0, 90.0, smoothstep(0.0, 1.0, w / 0.8)) + (i % 3) * 40.0 - 60.0 * out), 1.3, 0.7, func(e, n):
				for j in 4: _lay(e.x, e.y + 8.0, Vector2(e.x + (j - 1.5) * 18.0, e.y + 120.0), 1.3, PI / 2.0 + (j - 1.5) * 0.24, 86.0)))

# ------------------------------------------------------------------------------------------------ the crafted five

# 1. level lines stop dead in mid air, wait, go on. The next one stands in the gaps of the last
func _stop_go() -> void:
	var a := _act(18.0, func(a: Dictionary, u: float):
		var up := _up(a)
		var n := _due(a, "line", u, 1.7, 1.2 if u < 7.0 else 1.0)
		if n >= 0:
			for p in up:
				var e = p[1]
				for j in (5 if u < 2.0 else 10):
					_lay(e.x, e.y + 14.0, Vector2(e.x + (j % 5 - 2) * 17.0 + (55.0 if n % 2 == 1 else 0.0), 255.0 + 70.0 * (n % 2) + 19.0 * (j / 5)), 2.2, PI / 2.0, 100.0)
		if u > 12.0 and g.shots.size() > 110 and _due(a, "tide", u, 12.0, 99.0) >= 0: _tide(0.5)
		if u > 9.0 and _due(a, "eye", u, 9.0, 1.0) >= 0:
			for p in up:
				if p[0] % 2 == int(a.tm.eye) % 2: _b(p[1].x, p[1].y + 14.0, PI / 2.0, 62.0, 40))
	_crew(a, "bio_dv_k", 5, 34.0, func(i, u): return Vector2(180.0 + (i - 2) * 110.0, 84.0 + 8.0 * sin(u * 1.6 + i)), 1.6)

# 2. two files criss-cross and leave a trail of drops that hang, then fall faster and faster in long slanting sheets
func _rain() -> void:
	var a := _act(20.0, func(a: Dictionary, u: float):
		var up := _up(a)
		if _due(a, "drop", u, 1.3, 0.13) >= 0:
			for p in up:
				if u < 2.4 and p[0] >= 4: continue
				_drop(p[1].x, p[1].y + 14.0, PI / 2.0, 40.0, 130.0)
		if u > 11.0:
			var n := _due(a, "fan", u, 11.0, 1.7)
			if n >= 0:
				for j in 5: _b(180.0 + 90.0 * sin(n * 2.0), 60.0, PI / 2.0 + (j - 2) * 0.36, 66.0, 40))
	_crew(a, "bio_dv_k", 8, 34.0, func(i, u):
		var f: int = i / 4
		return Vector2(180.0 + 255.0 * sin(u * 0.65 + (i % 4) * 0.5 + f * PI), 64.0 + f * 46.0 + 12.0 * sin(u * 1.7 + i)), 1.4)

# 3. two long slanting lines are thrown from the sides and stand, an X across the sky; both set off at right angles and close on each other
func _scissors() -> void:
	var a := _act(22.0, func(a: Dictionary, u: float):
		var n := _due(a, "cut", u, 1.8, 2.3 if u < 6.0 else (1.9 if u < 13.0 else 1.75))
		if n >= 0:
			for p in _up(a):
				var sd: float = -1.0 if p[0] == 0 else 1.0
				if n < 2 and n % 2 != p[0]: continue
				var from := Vector2(180.0 + sd * 265.0, 345.0)
				var to := Vector2(180.0 - sd * 185.0, 150.0)
				var way := Vector2(-sd * (345.0 - 150.0), 450.0).angle()
				for r in (1 if u < 6.0 else (2 if u < 13.0 else 3)):
					for j in 18:
						if j == (n * 5 + p[0] * 7) % 14 + 2 or j == (n * 5 + p[0] * 7) % 14 + 3: continue
						var q := from.lerp(to, j / 17.0) + Vector2(0.0, 26.0 * r)
						_lay(p[1].x, p[1].y + 40.0, q, 3.0, way, 82.0 + 14.0 * r, 0, 60.0, j % 9 == 4 and r == 1 and g.mercy_t <= 0.0)
		if u > 12.0:
			var m := _due(a, "eye", u, 12.0, 1.3)
			if m >= 0:
				for j in 4: _b(180.0, -12.0, PI / 2.0 + (j - 1.5 + 0.5 * (m % 2)) * 0.34, 64.0, 40)
		if u > 15.0 and g.shots.size() > 150 and _due(a, "tide", u, 15.0, 99.0) >= 0: _tide())
	_crew(a, st.spear_key(), 2, 260.0, func(i, u): return Vector2(180.0 + (i * 2 - 1) * (128.0 + 12.0 * sin(u * 0.9)), 100.0 + 10.0 * sin(u * 1.3)), 0.0)

# 4. dense lines cut by slanting slits. They run in, brake and crowd into one thick bank, the slits squeezed flat, then pull apart again
func _jam() -> void:
	var a := _act(24.0, func(a: Dictionary, u: float):
		var up := _up(a)
		var n := _due(a, "line", u, 1.6, 0.40 if u < 6.0 else 0.36)
		if n >= 0:
			a.seam = float(a.get("seam", 0.0)) + (19.0 if n % 40 < 20 else -19.0)      # slanting slits, side by side; they lean the other way every twenty lines
			for p in up:
				for j in 4:
					var x: float = 180.0 + (p[0] - 3) * 80.0 + (j - 1.5) * 20.0 + (10.0 if n % 2 == 1 else 0.0)
					if absf(wrapf(x - float(a.seam), -115.0, 115.0)) < (30.0 if u < 6.0 else 24.0): continue
					var b = _b(x, p[1].y + 14.0, PI / 2.0, 160.0)
					if b == null: continue
					b.acc = -49.0 * pow(b.vy / 160.0, 2.0)
					b.mins = 34.0
					b.go_t = 5.0
					b.go_a = PI / 2.0
					b.go_acc = 45.0
					b.go_max = 130.0
		if u > 10.0:
			var m := _due(a, "eye", u, 10.0, 1.6)
			if m >= 0:
				for j in 3: _b(180.0 + (j - 1) * 150.0, -14.0, PI / 2.0 + (0.16 if m % 2 == 0 else -0.16), 74.0, 41)
		if u > 13.0 and g.shots.size() > 200 and _due(a, "tide", u, 13.0, 99.0) >= 0: _tide(0.9))
	_crew(a, "bio_dv_k", 7, 75.0, func(i, u): return Vector2(180.0 + (i - 3) * 80.0, 60.0 + absf(i - 3) * 9.0 + 5.0 * sin(u * 2.0 + i)), 0.6)

# 5. the whole screen is laid with hanging bullets, then all of them set off at once: rows apart, columns apart, then all inward on where you
# stood, one side left open. The next field is already being laid
func _mines() -> void:
	var a := _act(28.0, func(a: Dictionary, u: float):
		var up := _up(a)
		var n := _due(a, "field", u, 1.6, 3.4 if u < 5.0 else (3.0 if u < 17.0 else 2.7))
		if n >= 0:
			a.mode = [0, 1, 2][n % 3] if n < 3 else [0, 2, 1, 2][n % 4]
			a.fi = 0
			a.set_at = u + 2.45
			a.c = Vector2(clampf(g.pos.x, 0.0, 360.0), clampf(g.pos.y, 260.0, 560.0))
			a.open = n * 2.2 + 0.6
		if a.has("fi") and not up.is_empty(): _field(a, u, up, 12, 10, 5)
		if u > 10.0 and _due(a, "rain", u, 10.0, 0.27) >= 0:
			for p in up:
				_drop(p[1].x + 34.0 * sin(u * 2.2), p[1].y + 40.0, PI / 2.0, 38.0, 112.0))
	_crew(a, st.spear_key(), 4, 300.0, func(i, u): return Vector2([-30.0, 105.0, 255.0, 390.0][i] + 14.0 * sin(u * 0.8 + i), [120.0, 78.0, 78.0, 120.0][i]), 0.0)

# lays `per` more of the field each step, and says where each will go
func _field(a: Dictionary, u: float, up: Array, cols: int, rows: int, per: int) -> void:
	for z in per:
		var i: int = a.fi
		if i >= cols * rows: return
		a.fi += 1
		var row := rows - 1 - i / cols                 # the far rows first
		var col := i % cols if row % 2 == 0 else cols - 1 - i % cols
		var p := Vector2(180.0 + (col - (cols - 1) / 2.0 + (0.25 if row % 2 == 0 else -0.25)) * 500.0 / cols, 165.0 + row * 400.0 / rows)
		if p.distance_to(g.pos) < 32.0: continue      # never on top of you
		var way := 0.0
		var spd := 78.0
		match int(a.mode):
			0: way = (0.22 if row % 2 == 0 else PI - 0.22)
			1: way = PI / 2.0 if col % 2 == 0 else -PI / 2.0
			2:
				way = (a.c - p).angle()
				spd = 40.0 + 0.2 * p.distance_to(a.c)
				if absf(wrapf(way + PI - a.open, -PI, PI)) < 0.38: way += PI
		var from: Vector2 = Vector2(up[0][1].x, up[0][1].y)
		for q in up:
			if absf(q[1].x - p.x) < absf(from.x - p.x): from = Vector2(q[1].x, q[1].y)
		_lay(from.x, from.y + 40.0, p, float(a.set_at) - u + 1.0, way, spd, 0, 46.0, posmod(col - row, 7) == 3 and g.mercy_t <= 0.0)

# ------------------------------------------------------------------------------------------------ the big ones

# the Split Shell, half again its size
func _mid() -> void:
	hold = true
	var S := 1.5
	var f = g.new_foe("bio_r5", 180.0, -120.0, 1000.0, 9000)
	f.big = true
	f.heavy = 1.0
	f.boxes = [Vector3(0, 0, 50), Vector3(-62, 0, 32), Vector3(62, 0, 32)]
	f.d = {"op": 0.0, "brk": {"L": false, "R": false}, "pl": {"L": 0, "R": 0}, "falls": []}
	f.drw = func(e):
		var base: Vector2 = Vector2(-round(g.pan), 0) + g.draw_sk
		var c := Vector2(round(e.x), round(e.y))
		g.draw_set_transform(base + c * (1.0 - S), 0.0, Vector2(S, S))
		st._draw_shell(e)
		g.draw_set_transform(base)
	var a := _act(40.0, func(a: Dictionary, u: float):
		if f.dead or f.gone or f.t > 29.0: return
		u -= 1.6
		if u < 0.0: return
		var m := Vector2(f.x, f.y + 66.0)
		if u < 12.5:
			# handfuls thrown to different depths gather, stand, and every clump opens downward as a small fan
			var n := _due(a, "clump", u, 0.0, 1.5 if u < 6.0 else 1.2)
			if n >= 0:
				f.d.shut = f.t
				for c in 5:
					var to := Vector2(180.0 + (c - 2) * 104.0 + (52.0 if n % 2 == 1 else 0.0) - 26.0, 230.0 + 60.0 * ((c + n) % 2))
					for j in 9: _lay(m.x, m.y, to + Vector2.from_angle(j * TAU / 9.0) * 9.0, 2.3, PI / 2.0 + (j - 4) * 0.27, 84.0, 0, 60.0)
			if u > 6.0 and _due(a, "eye", u, 6.0, 1.5) >= 0:
				for sd in [-1.0, 1.0]: _b(f.x + sd * 60.0, f.y + 30.0, PI / 2.0 + sd * 0.12, 64.0, 41)
		else:
			# shutters: a curtain drawn sideways to both edges, one door in it, stands and drops whole
			var n := _due(a, "shut", u, 13.2, 1.45 if u < 19.0 else 1.2)
			if n >= 0:
				f.d.shut = f.t
				var door := 180.0 + 130.0 * sin(n * 2.4)
				for r in 2:
					for j in 25:
						var x := -90.0 + j * 22.5 + 11.0 * r
						if absf(x - door) < 34.0: continue
						_lay(f.x + signf(x - f.x) * 30.0, m.y - 6.0, Vector2(x, 225.0 + 20.0 * r), 2.9, PI / 2.0, 100.0, 0, 55.0)
			if u > 18.0 and _due(a, "spit", u, 18.0, 0.55) >= 0:
				for sd in [-1.0, 1.0]: _b(f.x + sd * 66.0, f.y + 20.0, PI / 2.0 + sd * 0.55 * sin(u * 1.6), 76.0))
	f.upd = func(e, dt):
		var y := lerpf(-120.0, 112.0, smoothstep(0.0, 1.0, e.t / 1.4))
		if e.t > 30.0: y -= 240.0 * (e.t - 30.0)
		var x := 180.0 + 58.0 * sin(maxf(0.0, e.t - 1.6) * 0.55)
		e.bk = st.bank_idx(e, (x - e.x) / maxf(dt, 0.0001), 0.032, 3, dt)
		e.x = x
		e.y = y
		e.tt += dt
		var open: float = 1.0 if e.t - float(e.d.get("shut", -9.0)) < 0.7 else 0.0
		e.d.op = move_toward(e.d.op, open, dt * 4.0)
		if e.t < 14.0: e.hp = maxf(e.hp, e.hp0 * 0.5)
		elif e.t < 25.0: e.hp = maxf(e.hp, e.hp0 * 0.12)
		if y < -150.0 and e.t > 5.0:
			e.gone = true
			a.left = 0.0
			hold = false
	f.after_die = func(_e):
		a.left = 0.0
		hold = false

func _boss() -> void:
	hold = true
	var e = st.gunship(180.0, {"hold": 999.0, "hp": 3000.0, "ty": 118.0, "mute": true, "tur_hp": 60.0})
	e.d["name"] = "EBB"
	g.boss = e
	boss_e = e
	pen.e = e
	var base: Callable = e.upd
	var T := {"t": 0.0, "mv": -1}
	var a := _act(9999.0, func(a: Dictionary, u: float):
		if T.mv < 0 or not a.has("p0") or e.dead: return
		_boss_write(a, u - float(a.p0), int(T.mv), e))
	e.upd = func(_e, dt):
		base.call(e, dt)
		if not e.d.arrived: return
		var w: float = minf(1.0, e.tt / 4.0)
		e.x = 180.0 + 50.0 * w * sin(e.tt * 0.44)
		e.y = 118.0 + 10.0 * w * sin(e.tt * 0.9)
		e.bk = clampi(roundi(cos(e.tt * 0.44) * 2.3), -2, 2)
		T.t += dt
		# each phase is seen for a while, however strong you are
		var fl: float = 0.66 if T.t < 20.0 else (0.33 if T.t < 43.0 else (0.04 if T.t < 66.0 else 0.0))
		e.hp = maxf(e.hp, e.hp0 * fl)
		var share: float = e.hp / e.hp0
		e.d["bar"] = share
		var mv := maxi(int(T.mv), 0 if T.t < 20.0 or (share > 0.67 and T.t < 22.0) else (1 if T.t < 43.0 or (share > 0.34 and T.t < 46.0) else 2))
		if T.t > 70.0: g.damage(e, e.hp0 * dt / 12.0)      # he cannot be farmed
		if mv != T.mv:
			T.mv = mv
			a.tm.clear()
			a.erase("fi")
			a.p0 = mt - float(a.t0) + (0.9 if mv > 0 else 0.3)
			pen.pens.clear()
			if g.mode == "bot": print("EBB BOSS phase %d at %.1f" % [mv + 1, T.t])
		swell = swell + dt if mv == 0 else 0.0
	e.after_die = func(_e):
		a.left = 0.0
		swell = 0.0
		tt = -1.0
		g.tide_k = 1.0
		finish(e.x, e.y, T.t)

func _boss_write(a: Dictionary, u: float, mv: int, e) -> void:
	if u < 0.0: return
	pen.mt = mt
	var c := Vector2(e.x, e.y + 50.0)
	var dt := 0.016
	match mv:
		0:
			# the swell: ink whose speed rises and slackens as one
			pen.ribbons("ink", dt, c, 11, 0.235, 88.0, 0.30, 0.11, 4.4, 0, 0)
			if u > 6.0: pen.fan("eye", 1.5, c, 5, 0.42, 62.0, 40)
		1:
			# broadsides: standing slanted walls, set off one after another in turned directions
			var n := _due(a, "wall", u, 0.0, 1.4 if u < 8.0 else 1.15)
			if n >= 0:
				var sd := -1.0 if n % 2 == 0 else 1.0
				var m: Vector2 = pen.gun(sd)
				for w in 4:
					var o := Vector2(180.0 + (w - 1.5) * 128.0, 285.0 + 56.0 * ((w + n) % 2))
					var lean := Vector2.from_angle(sd * 0.62)
					for r in (2 if u < 9.0 else 3):
						for j in 7:
							var q := o + lean * (j - 3) * 21.0 + Vector2(0, 22.0 * r)
							_lay(m.x, m.y, q, 2.5 + (w if sd > 0.0 else 3 - w) * 0.28, PI / 2.0 + sd * 0.62 * (1.0 if w % 2 == 0 else -0.5), 92.0, 0, 60.0, j == 3 and r == 1 and w % 2 == 1 and g.mercy_t <= 0.0)
			pen.fan("eye", 1.7, c, 6, 0.40, 60.0, 40)
			if u > 12.0 and g.shots.size() > 150 and _due(a, "tide", u, 14.0, 99.0) >= 0: _tide()
		2:
			# the flood: ink, a field laid between it that closes on you with one side open, and rain
			pen.ribbons("ink3", dt, c, 9, 0.29, 80.0, 0.34, 0.13, 5.0, 14, 5)
			var n := _due(a, "field", u, 1.5, 3.7)
			if n >= 0:
				a.mode = 2 if n % 2 == 0 else 0
				a.fi = 0
				a.set_at = u + 2.7
				a.c = Vector2(clampf(g.pos.x, 0.0, 360.0), clampf(g.pos.y, 260.0, 560.0))
				a.open = n * 2.2 + 0.6
			if a.has("fi"): _field(a, u, [[0, {"x": pen.gun(-1.0).x, "y": e.y}], [1, {"x": pen.gun(1.0).x, "y": e.y}]], 10, 7, 4)
			if u > 5.0 and _due(a, "rain", u, 5.0, 0.42) >= 0:
				for j in 7: _drop(-75.0 + j * 84.0 + 48.0 * sin(u * 1.3), 20.0, PI / 2.0, 40.0, 116.0)
			if g.shots.size() > 170 and _due(a, "tide", u, 8.0, 8.5) >= 0: _tide()
