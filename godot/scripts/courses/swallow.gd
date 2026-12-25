extends "res://scripts/courses/course.gd"
# SWALLOW: it all comes from below and from the sides. Squadrons overtake you from behind and turn their guns back; streams rise from the bottom
# edge; crossfire from both walls; the boss comes up from underneath you. A full shell is carried slowly upward, nothing more to know.
#
# Four tools make every pattern here:
#   squad()   small ships, one path for all of them, each firing its own little hand
#   em()      a pattern on a beat for so many seconds
#   under()   a stream from the bottom edge; it glows there TELL s before its first bullet, and x may move (that is what makes a snake)
#   comers    amber chevrons: something is about to come up here
const EDGE := 655.0                    # bullets from below are born here, 15 px under the screen
const TELL := 0.85
const LIFT := 27.0                     # px/s a full shell is carried up
const PINK := Color(1.0, 0.45, 0.74)

var ems: Array = []                    # {t, dur, every, next, k, fn}
var unders: Array = []                 # {t, dur, gap, next, k, x, v, look}
var floor_t := 0.0                     # the whole bottom edge glows this much longer: rows are coming up
var floor_k := 0.0
var comers: Array = []                 # what is about to come up from below: {x, t, dur, w}
var stp := 0
var answer := Callable()               # what comes in from the edges when a big throw has opened the screen: the next volley is already on its way
var answer_t := 0.0
var lift := 0.0
var blow := 0.0                        # the boss's breath pushes you off its brow
var flip := {}
# the boss
var e = null
var ph := 0
var pt := 0.0
var under_k := 1.0                     # 1 = a shadow beneath you, 0 = really here
var gape := 0.0
var arc_t := 0.0
var arc_n := 0
var sink_x := 180.0
var step_n := 0
var boss_t := 0.0
const HP := 3500.0
const FLOOR := [1.0, 0.66, 0.42, 0.0]
const HIGH := 96.0
const LOW := 716.0
const MAW := Vector2(0, 10)

func busy() -> bool: return true       # it paces itself; the clock never runs ahead

func ready() -> void:
	name = "SWALLOW"
	st.pop_quiet = 999.0
	for a in OS.get_cmdline_user_args():      # tests only: --from=60 starts the running order there
		if a.begins_with("--from="):
			ct = float(a.substr(7))
			while bi < list.size() and list[bi][0] < ct: bi += 1

func crafted() -> Array:
	return [
		{"level": 1, "name": "WAKES", "secs": 18.0, "go": _wakes},
		{"level": 2, "name": "CROSSFIRE", "secs": 20.0, "go": _crossfire},
		{"level": 3, "name": "PINCERS", "secs": 22.0, "go": _pincers},
		{"level": 4, "name": "UNDERCURRENT", "secs": 24.0, "go": _undercurrent},
		{"level": 5, "name": "SNAKE PIT", "secs": 26.0, "go": _snakes},
	]

func beats() -> Array:
	return [
		[0.0, "OPENING", _opening],
		[12.0, "1 WAKES", _wakes],
		[30.0, "SWARM: LOOPS", _loops],
		[39.5, "2 CROSSFIRE", _crossfire],
		[58.0, "SWARM: ARCS", _arcs_swarm],
		[68.5, "MID BOSS", _warden],
		[70.0, "3 PINCERS", _pincers],
		[91.5, "SWARM: CROSSING LINES", _lines],
		[101.5, "4 UNDERCURRENT", _undercurrent],
		[125.5, "BREATH", func(): st.supply_pod(180.0, {"core": true})],
		[128.0, "5 SNAKE PIT", _snakes],
		[154.0, "BOSS", _boss],
	]

# ---------------------------------------------------------------- the ordinary waves: from below and from the walls, like all of it here. Light ships
# that overtake you, bigger ones that slide out of a wall, fire a few times and slide back in

func waves() -> Array:
	return [
		[30.0, 10.0, "WAVE 1", _wv1],
		[58.0, 11.0, "WAVE 2", _wv2],
		[91.5, 11.0, "WAVE 3", _wv3],
		[125.5, 12.0, "WAVE 4", _wv4],
	]

func passes() -> Array: return [[42.0, 54.0, 3.0, _pass_by], [74.0, 87.0, 3.2, _pass_by], [105.0, 121.0, 4.0, _pass_by], [132.0, 148.0, 5.2, _pass_by]]

func _down(e, _k) -> void: fan(e.x, e.y + 12.0, PI / 2.0, 2, 0.34, 74.0)

# a V that comes up from under you, hangs over your head and drops away to the sides
func _rise(x: float, n: int, late: float = 0.0) -> void:
	squad(n, 0.0, 4.4, func(u, i):
		var o: float = i - (n - 1) / 2.0
		return Vector2(x + o * 36.0 + signf(o) * 260.0 * smo((u - 0.62) / 0.38), 700.0 + absf(o) * 30.0 - 560.0 * smo(u / 0.5) + 60.0 * smo((u - 0.6) / 0.4)),
		{"late": late, "hp": 3.0, "every": 1.1, "from": 1.9, "fire": _down})

# a file that runs up one wall and turns in over the top
func _climb(sd: float, n: int, late: float = 0.0) -> void:
	squad(n, 0.17, 3.8, func(u, _i): return Vector2(180.0 + sd * (165.0 - 330.0 * smo((u - 0.42) / 0.58)), 700.0 - 590.0 * smo(u / 0.62) - 170.0 * smo((u - 0.7) / 0.3)),
		{"late": late, "hp": 3.0, "every": 0.8, "from": 1.2, "fire": _down})

# out of a wall, a few volleys, and back into it
func _side(body: String, sd: float, y: float, deep: float, stay: float, hp: float, late: float, hand: Callable) -> void:
	st.later(late, func(): st.warn(sd, y, 0.8))
	st.later(late + 0.7, func():
		if done: return
		var f = guest(body, Vector2(180.0 + sd * 300.0, y - 30.0), Vector2(180.0 + sd * deep, y), stay, hp, 1.35, hand, Vector2(sd, -0.15))
		f.touch = false)

func _spit(e, k: int) -> void: fan(e.x, e.y + 34.0, g.aim(e.x, e.y + 34.0), 3 + k % 2, 0.2, 92.0, 1)
func _burst(e, k: int) -> void:
	for i in 14: shot(e.x, e.y + 20.0, (i + 0.5 * (k % 2)) * TAU / 14.0, 66.0, 2 if i % 2 == 0 else 0)

func _wv1() -> void:
	_rise(120.0, 5)
	_side("spear", -1.0, 120.0, 105.0, 4.4, 24.0, 0.8, _spit)
	_climb(1.0, 7, 1.6)
	_side("spear", 1.0, 150.0, 105.0, 4.4, 24.0, 3.0, _spit)
	_rise(250.0, 5, 3.6)
	_climb(-1.0, 7, 5.2)
	_rise(180.0, 7, 6.8)

func _wv2() -> void:
	_side("shell", -1.0, 150.0, 70.0, 6.0, 60.0, 0.0, _burst)
	_climb(1.0, 6, 0.6)
	_rise(230.0, 5, 2.0)
	for sd in [-1.0, 1.0]: _climb(sd, 6, 4.0)
	_side("spear", 1.0, 110.0, 120.0, 4.0, 24.0, 4.4, _spit)
	_rise(180.0, 7, 6.6)

func _wv3() -> void:
	for sd in [-1.0, 1.0]: _side("spear", sd, 130.0, 120.0, 5.0, 28.0, 0.0, _spit)
	_rise(180.0, 7, 0.8)
	_climb(-1.0, 7, 2.6)
	_side("shell", 1.0, 170.0, 60.0, 5.5, 60.0, 3.6, _burst)
	_climb(1.0, 7, 4.4)
	_rise(90.0, 5, 6.0)
	_rise(270.0, 5, 6.8)

func _wv4() -> void:
	_side("shell", -1.0, 130.0, 95.0, 7.0, 60.0, 0.0, _burst)
	_side("shell", 1.0, 175.0, 95.0, 7.0, 60.0, 1.0, _burst)
	_rise(180.0, 7, 1.0)
	for sd in [-1.0, 1.0]: _climb(sd, 7, 3.0)
	_side("spear", -1.0, 230.0, 140.0, 3.6, 28.0, 4.6, _spit)
	_side("spear", 1.0, 230.0, 140.0, 3.6, 28.0, 5.2, _spit)
	_rise(120.0, 5, 6.0)
	_rise(240.0, 5, 7.0)

# through a pattern: a file that slips by with its guns shut
func _pass_by(k: int) -> void:
	var sd := -1.0 if k % 2 == 0 else 1.0
	if k % 3 == 2: squad(6, 0.18, 3.2, func(u, _i): return Vector2(180.0 + sd * lerpf(250.0, -250.0, u), 230.0 - 60.0 * sin(u * PI)), {"hp": 3.0})
	else: squad(6, 0.18, 3.6, func(u, _i): return Vector2(180.0 + sd * (120.0 * cos(u * PI * 0.9)), 700.0 - 780.0 * u), {"hp": 3.0})

# ---------------------------------------------------------------- the tools

func em(dur: float, every: float, fn: Callable, late: float = 0.0) -> void:
	ems.append({"t": -late, "dur": dur, "every": every, "next": 0.0, "k": 0, "fn": fn})

# x: where on the edge it stands, from the stream's own time
func under(x: Callable, dur: float, gap: float, v: float, look: int = 2, late: float = 0.0) -> void:
	unders.append({"t": -TELL - late, "dur": dur, "gap": gap, "next": 0.0, "k": 0, "x": x, "v": v, "look": look})

func shot(x: float, y: float, a: float, v: float, look: int = 2):
	var was: bool = g._rec_firing            # after a comeback the boss gives way for a moment, not for three seconds
	if g.fire_hold < 1.7: g._rec_firing = true
	var b = g.fire(x, y, a, v, false, look)
	g._rec_firing = was
	if b != null: b.life = 16.0
	return b

# from the bottom edge: it does not wait for a boss's recovery phrase
func up(x: float, a: float, v: float, look: int = 2):
	if g.pos.y > 604.0 and absf(x - g.pos.x) < 20.0: return null      # down on the edge itself nothing is born under your keel
	g._rec_firing = true
	var b = shot(x, EDGE, a, v, look)
	g._rec_firing = false
	return b

func fan(x: float, y: float, a: float, n: int, gap: float, v: float, look: int = 0) -> void:
	for i in n: shot(x, y, a + (i - (n - 1) / 2.0) * gap, v, look)

func left() -> float: return g.cam_x()              # the edges of what you see
func right() -> float: return g.cam_x() + 360.0

# red: a short slanted dash of five that falls between things. None just after a comeback
func string(x: float, y: float, way: float, n: int = 5) -> void:
	if g.mercy_t > 1.5: return
	var a := atan2(8.0, 11.0 * way)
	for i in n:
		var b = g.fire(x + (i - (n - 1) / 2.0) * 11.0 * way, y + (i - (n - 1) / 2.0) * 8.0, PI / 2.0, 92.0, true, 30)
		if b == null: continue
		b.face = a
		b.life = 14.0
		b.seq = i

func red(x: float, y: float, a: float, v: float):
	if g.mercy_t > 1.5: return null
	var b = g.fire(x, y, a, v, true)
	if b != null: b.life = 14.0
	return b

# n small ships one after another down one path. path(u, i) -> where ship i is at u (0..1) of dur seconds
# o: hp, every, from, till, fire(f, k), late, all (they come together, not in file)
func squad(n: int, gap: float, dur: float, path: Callable, o: Dictionary = {}) -> void:
	var fm: Dictionary = st.form(n, "swarm")
	var late: float = o.get("late", 0.0)
	for i in n:
		var p0: Vector2 = path.call(0.0, i)
		var w: float = late + i * gap
		if p0.y > 640.0:
			st.later(w, func(): comers.append({"x": p0.x, "t": 0.0, "dur": 0.95, "w": 15.0}))
			w += 0.95
		elif i == 0 and (p0.x < 0.0 or p0.x > 360.0):
			st.later(w, func(): st.warn(-1.0 if p0.x < 0.0 else 1.0, p0.y))
		if p0.y <= 640.0: w += 0.8
		st.later(w, func(): _ship(path, dur, i, o, fm))

func _ship(path: Callable, dur: float, i: int, o: Dictionary, fm: Dictionary) -> void:
	var p0: Vector2 = path.call(0.0, i)
	var f = g.new_foe(st.DIVER_KEY, p0.x, p0.y, float(o.get("hp", 5.0)), 220)
	f.banked = true
	f.form = fm
	f.touch = false
	f.boxes = [Vector3(0, 0, 15), Vector3(-20, 0, 8), Vector3(20, 0, 8)]
	f.after_die = no_drops
	var every: float = o.get("every", 1.0)
	f.d = {"at": float(o.get("from", 0.8)) + (i * 0.37 * every if o.get("ripple", true) else 0.0), "k": 0, "vy": 0.0, "i": i}
	var fire: Callable = o.get("fire", Callable())
	var till: float = o.get("till", dur - 0.5)
	f.upd = func(q, dt):
		var u: float = q.t / dur
		if u >= 1.0:
			q.gone = true
			return
		var p: Vector2 = path.call(u, i)
		var vx: float = (p.x - q.x) / maxf(dt, 0.001)
		q.d.vy = lerpf(q.d.vy, (p.y - q.y) / maxf(dt, 0.001), minf(1.0, dt * 8.0))
		q.x = p.x
		q.y = p.y
		q.bk = st.bank_idx(q, vx, 0.03, 3, dt)
		q.touch = q.y < g.pos.y - 34.0          # what comes up from behind goes by beneath you
		q.drw = _draw_up if q.d.vy < -12.0 else Callable()
		if not fire.is_valid(): return
		if q.d.at < till: q.d.tells = [[q.d.at, 0.0, 10.0, 8.0]]
		if q.t >= q.d.at and q.t < till:
			q.d.at += every
			q.d.k += 1
			if q.y > 6.0 and q.y < 625.0 and q.x > left() - 24.0 and q.x < right() + 24.0 and Vector2(q.x, q.y).distance_squared_to(g.pos) > 8100.0: fire.call(q, q.d.k)      # never at your elbow

func smo(u: float) -> float:
	u = clampf(u, 0.0, 1.0)
	return u * u * (3.0 - 2.0 * u)

# ---------------------------------------------------------------- the swarms between

# two files from behind that peel off outward; a sine stream from the left; a wedge up the middle
func _opening() -> void:
	answer = _rows2
	st.later(9.6, _rows2)
	st.supply_pod(180.0, {"core": true})
	var back := func(q, _k): fan(q.x, q.y + 14.0, PI / 2.0, 3, 0.45, 66.0, 2)
	for sd in [-1.0, 1.0]:
		squad(4, 0.5, 5.2, func(u, _i):
			var w: float = u * u
			return Vector2(180.0 + sd * (66.0 + 230.0 * smo((u - 0.55) / 0.45)), lerpf(690.0, 110.0, smo(u / 0.8)) - 30.0 * w), {"every": 0.62, "from": 1.3, "fire": back})
	squad(7, 0.32, 5.6, func(u, _i): return Vector2(lerpf(-40.0, 400.0, u), 130.0 + 58.0 * sin(u * TAU * 1.5)),
		{"late": 3.4, "every": 0.55, "from": 0.6, "fire": func(q, k): fan(q.x, q.y + 12.0, PI / 2.0, 1 + k % 2, 0.4, 74.0, 0)})
	squad(7, 0.0, 6.0, func(u, i):
		var o: float = i - 3
		return Vector2(180.0 + o * 44.0, 700.0 + absf(o) * 34.0 - 560.0 * smo(u / 0.6) - 320.0 * smo((u - 0.72) / 0.28)),
		{"late": 6.4, "every": 0.7, "from": 1.6, "fire": func(q, _k): fan(q.x, q.y + 12.0, PI / 2.0, 3, 0.42, 66.0, 2)})

# from both walls at once, each flies one full loop and leaves over the top
func _loops() -> void:
	answer = _rows2
	st.supply_pod(180.0, {"core": true})
	for r in 4:
		for sd in [-1.0, 1.0]:
			squad(6, 0.25, 5.0, func(u, _i):
				var yy: float = 235.0 - r * 34.0
				if u < 0.3: return Vector2(180.0 + sd * lerpf(240.0, 78.0, u / 0.3), yy)
				if u < 0.72:
					var a: float = (u - 0.3) / 0.42 * TAU
					return Vector2(180.0 + sd * (78.0 - 62.0 * sin(a)), yy - 62.0 + 62.0 * cos(a))
				var w: float = (u - 0.72) / 0.28
				return Vector2(180.0 + sd * (78.0 - 90.0 * w), yy - 300.0 * w * w),
				{"late": r * 2.0 + (0.5 if sd > 0.0 else 0.0), "every": 0.5, "from": 0.35, "fire": func(q, k): fan(q.x, q.y + 10.0, PI / 2.0 + 0.3 * sin(k * 1.9 + q.d.i), 3, 0.3, 72.0, 0)})

# out of a bottom corner, up the wall, over the top and down the other side, both ways at once; they let go to both sides of their track
func _arcs_swarm() -> void:
	answer = _rows2
	_rows2()
	st.supply_pod(110.0, {"core": true})
	for r in 4:
		var sd := -1.0 if r % 2 == 0 else 1.0
		squad(8, 0.24, 5.0, func(u, _i):
			var a: float = u * PI
			return Vector2(180.0 + sd * (205.0 + 10.0 * (r % 2)) * cos(a), 700.0 - (610.0 - r * 26.0) * pow(sin(a), 0.62)),
			{"late": r * 1.7, "hp": 8.0, "ripple": false, "every": 0.26, "from": 0.35, "fire": func(q, _k):
				var a := atan2(q.vel.y, q.vel.x)
				for s in [-1.0, 1.0]: shot(q.x, q.y, a + s * 1.75, 52.0, 2)})

# single file, wall to wall, at three heights, from alternate sides; and five up the middle behind them
func _lines() -> void:
	answer = _rows2
	st.supply_pod(250.0, {"core": true})
	for r in 5:
		var sd := -1.0 if r % 2 == 0 else 1.0
		squad(7, 0.3, 4.4, func(u, _i): return Vector2(180.0 + sd * lerpf(235.0, -235.0, u), 78.0 + (r * 2 % 5) * 40.0 + 14.0 * sin(u * 26.0)),
			{"late": r * 1.3, "every": 0.42, "from": 0.3, "fire": func(q, k): fan(q.x, q.y + 12.0, PI / 2.0 + sd * 0.25, 2 + k % 2, 0.26, 78.0, 0)})
	squad(6, 0.0, 5.4, func(u, i): return Vector2(55.0 + i * 50.0, 690.0 - 480.0 * smo(u / 0.5) - 330.0 * smo((u - 0.6) / 0.4)),
		{"late": 1.6, "every": 0.6, "from": 1.3, "fire": func(q, _k): fan(q.x, q.y + 12.0, PI / 2.0, 3, 0.5, 62.0, 2)})

# ---------------------------------------------------------------- 1 WAKES: each ship that passes you leaves a widening V

func _wakes() -> void:
	answer = _rows2
	var wake := func(X: Array, late: float, gap: float):
		squad(X.size(), gap, 5.6, func(u, i): return Vector2(X[i] + 9.0 * sin(u * 9.0 + i), 690.0 - 800.0 * (0.62 * u + 0.38 * u * u)),
			{"late": late, "every": 0.15, "from": 0.25, "ripple": false, "hp": 9.0, "till": 5.0, "fire": func(q, k):
				for s in [-1.0, 1.0]: shot(q.x + s * 8.0, q.y + 16.0, PI / 2.0 + s * 1.12, 44.0, 2 if k % 3 == 0 else 0)})
	var X: Array = [[64.0, 296.0], [180.0, 28.0, 332.0], [250.0, 110.0], [20.0, 180.0, 340.0], [100.0, 260.0, 180.0], [40.0, 140.0, 220.0, 320.0], [180.0, 80.0, 280.0], [20.0, 100.0, 180.0, 260.0, 340.0]]
	for w in X.size(): wake.call(X[w], w * 1.62, 0.3)
	st.later(5.0, func(): st.supply_pod(70.0, {"core": true}))

# ---------------------------------------------------------------- 2 CROSSFIRE: waving rows fired flat from both walls

func _crossfire() -> void:
	answer = func():                         # eight rows at once from each wall
		em(1.5, 0.2, func(_k): for i in 6:
			shot(left() - 8.0, 150.0 + i * 84.0, 0.0, 70.0, 1)
			shot(right() + 8.0, 192.0 + i * 84.0, PI, 70.0, 0))
	var column := func(sd: float, n: int, y0: float, dy: float, late: float, dur: float, every: float):
		squad(n, 0.12, dur, func(u, i):
			var t: float = u * dur
			var y: float = y0 + i * dy + 25.0 * sin(t * 1.25 + (0.0 if sd < 0.0 else PI * 0.5))
			y += (720.0 - y0) * (1.0 - smo(t / 1.7)) - 760.0 * smo((t - dur + 1.5) / 1.5)
			return Vector2((left() + 13.0) if sd < 0.0 else (right() - 13.0), y),
			{"late": late, "every": every, "from": 1.8, "till": dur - 1.4, "ripple": false, "hp": 38.0, "fire": func(q, _k):
				shot(q.x - sd * 12.0, q.y, 0.0 if sd < 0.0 else PI, 64.0, 1 if sd < 0.0 else 0)})
	column.call(-1.0, 6, 118.0, 86.0, -0.4, 10.6, 0.2)      # a fresh column is climbing as the old one leaves, so a throw never empties a wall for long
	column.call(1.0, 6, 161.0, 86.0, 2.0, 9.2, 0.2)
	column.call(-1.0, 6, 118.0, 86.0, 7.8, 10.8, 0.18)
	column.call(1.0, 6, 161.0, 86.0, 9.2, 9.6, 0.18)
	# over it, from the top: a slow three way now and then, so standing in one row is not enough
	squad(3, 0.5, 10.5, func(u, i): return Vector2(90.0 + i * 90.0 + 26.0 * sin(u * 12.0 + i), 720.0 - 640.0 * smo(u * 4.6) - 200.0 * smo((u - 0.88) / 0.12)),
		{"late": 6.5, "every": 0.95, "from": 1.8, "hp": 18.0, "fire": func(q, _k): fan(q.x, q.y + 12.0, PI / 2.0, 4, 0.3, 70.0, 2)})

# ---------------------------------------------------------------- 3 PINCERS: two arms climb the walls, and walls of bullets hook in and close

func _wall(sd: float, door: int, v: float = 50.0) -> void:
	var x := left() - 8.0 if sd < 0.0 else right() + 8.0
	for i in 25:
		if absi(i - door) <= 1: continue
		var a := -0.34 if sd < 0.0 else PI + 0.34
		var u: float = (i - 12) / 12.0           # a bow, its tips ahead: two of them close like tongs
		var b = shot(x + sd * 74.0 * (1.0 - u * u) * 0.95, 104.0 + i * 23.0, a, v, 2 if absf(u) < 0.5 else 0)
		if b == null: continue
		b.av = -sd * 0.11                   # climbs in, levels, bears down
		b.av_t = 6.0

func _pincers() -> void:
	answer = func():
		_wall(-1.0, 15, 66.0)
		_wall(1.0, 19, 66.0)
	var arm := func(sd: float, late: float, dur: float):
		squad(5, 0.3, dur, func(u, i):
			var t: float = u * dur
			var y: float = lerpf(700.0, 110.0 + i * 62.0, smo(t / 2.2)) + 12.0 * sin(t * 1.6 + i) - 560.0 * smo((t - dur + 1.4) / 1.4)
			var inn: float = 16.0 + (34.0 - i * 8.0) * (0.5 - 0.5 * cos(t * 0.9))
			return Vector2(left() + inn if sd < 0.0 else right() - inn, y),
			{"late": late, "every": 1.15, "from": 2.1, "ripple": false, "till": dur - 1.3, "hp": 20.0, "fire": func(q, k):
				var a0: float = 0.35 if sd < 0.0 else PI - 0.35
				for j in 3:
					var b = shot(q.x, q.y, a0 + (j - 1) * 0.42, 62.0, 0 if k % 2 == 0 else 1) if j != 1 or k % 2 == 0 else red(q.x, q.y, a0, 78.0)
					if b != null:
						b.av = -sd * 0.22 * (1.0 if j > 0 else -0.6)
						b.av_t = 3.0})
	for sd in [-1.0, 1.0]:
		arm.call(sd, 0.0, 9.0)
		arm.call(sd, 7.0, 8.6)
		arm.call(sd, 13.6, 7.8)
	st.later(4.0, func(): st.supply_pod(200.0, {"core": true}))
	var D: Array = [17, 13, 19, 11, 16, 20, 14, 18]
	st.later(3.0, func(): _wall(-1.0, D[0]))
	st.later(5.0, func(): _wall(1.0, D[1]))
	for w in 4:                              # both sides, two deep: it shuts. A throw opens it, and the next pair is on its way
		for r in 2:
			st.later(6.6 + w * 3.3 + r * 1.2, func():
				_wall(-1.0, D[(w * 2 + r + 2) % 8])
				_wall(1.0, D[(w * 2 + r + 5) % 8]))

# ---------------------------------------------------------------- 4 UNDERCURRENT: slanted rows rise, a swaying line above fires back down

# a row laid across the bottom edge in half a second, one end first, with a door
func _row(way: float, door: float, wide: float, gap: float, v: float, secs: float = 0.6) -> void:
	floor_t = maxf(floor_t, 0.9)
	var n := int(548.0 / gap)
	for i in n:
		var x := 180.0 + way * (-272.0 + (i + 0.5) * gap)
		if absf(x - door) < wide: continue
		st.later(TELL + secs * i / n, func(): up(x, -PI / 2.0, v, 2 if i % 2 == 0 else 0))

# a swell: the same row bent into a long wave, thick set, with a door in each half of the field
func _swell(k: int, gap: float, v: float, lean: float) -> void:
	floor_t = maxf(floor_t, 1.6)
	var n := int(548.0 / gap)
	var d1: float = [60.0, 150.0, 90.0, 20.0, 120.0, 170.0][k % 6]
	for i in n:
		var x := -94.0 + (i + 0.5) * gap
		if absf(x - d1) < 27.0 or absf(x - d1 - 205.0) < 27.0: continue
		st.later(TELL + 0.5 + 0.5 * sin(x * 0.0195 + k * 1.15), func(): up(x, -PI / 2.0 + lean, v, 2 if k % 2 == 0 else 0))

func _undercurrent() -> void:
	answer = func(): for r in 3: st.later(r * 0.4, func(): _swell(stp / 5 + r, 17.0, 86.0, 0.0))
	var line := func(late: float, dur: float, y0: float, hand: int):
		squad(7, 0.0, dur, func(u, i):
			var t: float = u * dur
			var o: float = i - 3
			return Vector2(180.0 + o * 47.0 + 44.0 * sin(t * 0.8) * smo((t - 2.0) / 2.0), lerpf(700.0 + absf(o) * 22.0, y0 + absf(o) * 7.0, smo(t / 2.6)) - 260.0 * smo((t - dur + 1.2) / 1.2)),
			{"late": late, "every": 1.0, "from": 1.7, "ripple": false, "till": dur - 1.0, "hp": 18.0, "fire": func(q, k):
				fan(q.x, q.y + 13.0, lerpf(PI / 2.0, g.aim(q.x, q.y), 0.75 if k % 2 == 0 else 0.0), hand, 0.27, 92.0, 0)
				if (k + q.d.i) % 3 == 0: red(q.x, q.y + 16.0, g.aim(q.x, q.y) + 0.135 * (hand % 2 - 1), 104.0)})
	line.call(0.0, 9.4, 92.0, 3)
	line.call(7.6, 8.6, 118.0, 4)
	line.call(14.4, 8.8, 92.0, 5)
	em(8.0, 0.95, func(k): _swell(k, 18.0, 70.0, 0.0))
	em(13.6, 0.72, func(k): _swell(k + 7, 17.0, 76.0, 0.17 if k % 2 == 0 else -0.17), 8.2)      # then they lean, one left, one right, and run through each other
	em(15.0, 0.8, func(k): string(left() + [70.0, 290.0, 180.0, 110.0, 250.0][k % 5], -20.0, 1.0 if k % 2 == 0 else -1.0), 8.0)

# ---------------------------------------------------------------- 5 SNAKE PIT: snaking streams from below, a slithering chain above, then snakes from the walls

func _snakes() -> void:
	answer = func():                         # a knot of short ones from both walls, low
		em(1.9, 0.17, func(k): for i in 4:
			var yy: float = 330.0 + i * 78.0 + 26.0 * sin(k * 0.45 + i)
			if i % 2 == 0: shot(left() - 6.0, yy, 0.0, 84.0, 1)
			else: shot(right() + 6.0, yy, PI, 84.0, 1))
	var chain := func(late: float, sd: float):
		squad(10, 0.23, 9.6, func(u, _i): return Vector2(180.0 - sd * 150.0 * cos(u * TAU * 1.6) * minf(1.0, u * 6.0) - sd * 240.0 * maxf(0.0, 1.0 - u * 6.0), 205.0 - 130.0 * u + 24.0 * sin(u * TAU * 3.2) - 260.0 * smo((u - 0.88) / 0.12)),
			{"late": late, "every": 0.7, "from": 0.6, "hp": 12.0, "fire": func(q, k): fan(q.x, q.y + 12.0, g.aim(q.x, q.y) + 0.12 * sin(k * 2.1), 4, 0.3, 94.0, 0)})
	chain.call(0.0, 1.0)
	chain.call(8.4, -1.0)
	chain.call(16.4, 1.0)
	# seven snakes from below; their curves start alike and drift apart, so the lanes narrow and shut and open again
	for i in 9:
		var x0 := 180.0 + (i - 4) * 61.0
		under(func(t): return x0 + 27.0 * sin(t * 1.85 + i * minf(2.4, 0.11 * t)), 23.0 - absf(i - 4) * 0.2, 0.18, 80.0, 2 if i % 2 == 0 else 0, absf(i - 4) * 0.2)
	# from the walls
	em(17.5, 0.23, func(k):
		var t: float = k * 0.23
		shot(left() - 6.0, 300.0 + 34.0 * sin(t * 2.0), 0.10, 74.0, 1)
		shot(right() + 6.0, 470.0 + 34.0 * sin(t * 2.0 + 1.6), PI - 0.02, 74.0, 1), 5.5)
	em(12.0, 0.23, func(k):
		var t: float = k * 0.23
		shot(right() + 6.0, 385.0 + 30.0 * sin(t * 2.0 + 3.0), PI + 0.04, 74.0, 1)
		shot(left() - 6.0, 555.0 + 30.0 * sin(t * 2.0 + 4.5), -0.03, 74.0, 1), 11.5)
	em(17.5, 0.8, func(k): string(left() + [250.0, 90.0, 320.0, 180.0, 40.0, 130.0, 290.0][k % 7], -20.0, 1.0 if k % 2 == 0 else -1.0), 5.5)
	st.later(3.0, func(): st.supply_pod(300.0, {"core": true}))

# ---------------------------------------------------------------- ships

# the same diver, belly up: a mirror, not a rotation
func up_tex(k: String):
	if not flip.has(k):
		var im: Image = g.tex[k].get_image()
		if im.is_compressed(): im.decompress()
		im.flip_y()
		flip[k] = ImageTexture.create_from_image(im)
	return flip[k]

func _draw_up(f) -> void:
	var k: String = f.key + str(f.bk + 3)
	if not g.tex.has(k): return
	var d: Dictionary = g.dims[k]
	for i in 3: g.glow(Vector2(f.x, f.y + 20.0 + i * 7.0), 9.0 - i * 2.0, Color(1.0, 0.75, 0.45, 0.4))
	g.draw_texture_rect(up_tex(k), Rect2(Vector2(round(f.x - d.w / 2.0), round(f.y - d.h / 2.0)), Vector2(d.w, d.h)), false, g.foe_mod * g.white_k)

# a ship shot down beside you drops loose seeds (game.gd damage). Here they would be single shots out of nowhere, under your nose: none
func no_drops(q) -> void:
	while not g.shots.is_empty() and g.shots[-1].age == 0.0 and g.shots[-1].x == q.x and g.shots[-1].y == q.y: g.shots.pop_back()

# ---------------------------------------------------------------- the mid boss: a Warden comes up along one wall

func _warden() -> void:
	answer = _rows2
	st.later(0.6, _rows2)
	hold = true
	comers.append({"x": 66.0, "t": 0.0, "dur": 1.6, "w": 62.0})
	st.later(1.6, _warden_in)

func _warden_in() -> void:
	var f = g.new_foe("bio_r1_k3", 66.0, 780.0, 1150.0, 9000)
	f.big = true
	f.boxes = [Vector3(-2, 18, 34), Vector3(0, -40, 38), Vector3(-62, 60, 14), Vector3(62, 60, 14)]
	f.touch = false
	f.d = {"two": -1.0, "n": 0, "at": 3.0, "x": 66.0}
	f.hit_at = func(q, _x, _y, dmg):          # both attacks are seen
		var fl := 0.5 if q.d.two < 0.0 else 0.03
		if (q.t < 12.0 or (q.d.two >= 0.0 and q.t - q.d.two < 11.0)) and q.hp - dmg < q.hp0 * fl: q.hp = q.hp0 * fl + dmg + 0.01
	f.upd = func(q, dt):
		q.touch = q.y < g.pos.y - 110.0 and q.t > 2.5
		if q.t > 34.0:                         # out of time: it climbs away
			q.y -= 180.0 * dt
			if q.y < -170.0: q.gone = true
			return
		if q.d.two < 0.0:                      # A, BROADSIDE: up and down the wall, wide fans across the screen
			var ty: float = 225.0 + 105.0 * sin(maxf(0.0, q.t - 2.2) * 0.8)
			q.y = lerpf(780.0, ty, smo(q.t / 2.6))
			q.d.tells = [[q.d.at, 40.0, 0.0, 15.0]]
			if q.t >= q.d.at:
				q.d.at += 0.38
				q.d.n += 1
				var c: int = 11 if q.d.n % 2 == 0 else 10
				for i in c: shot(q.x + 34.0, q.y, 0.32 + (i - (c - 1) / 2.0) * 0.225, 60.0, 2 if q.d.n % 4 < 2 else 0)
			if q.t > 14.5 or (q.t > 12.0 and q.hp <= q.hp0 * 0.5 + 1.0):
				q.d.two = q.t
				q.d.at = q.t + 1.3
				q.d.n = 0
		else:                                  # B, OVERSPILL: thrown up out of its back, bending over, down on both flanks
			var v: float = q.t - q.d.two
			q.x = lerpf(q.x, 180.0 + 46.0 * sin(v * 0.7), 1.0 - exp(-dt * 1.8))
			q.y = lerpf(q.y, 150.0, 1.0 - exp(-dt * 1.8))
			q.d.tells = [[q.d.at, -44.0, -34.0, 13.0], [q.d.at, 44.0, -34.0, 13.0]]
			if q.t >= q.d.at:
				q.d.at += 0.34
				q.d.n += 1
				for s in [-1.0, 1.0]:
					for i in 6:
						var b = shot(q.x + s * 44.0, q.y - 34.0, -PI / 2.0 + s * (0.35 + 0.10 * sin(q.d.n * 0.6)), 52.0 + i * 25.0 + 12.0 * (q.d.n % 2), 2 if i % 2 == 0 else 0)
						if b == null: continue
						b.av = s * 1.35
						b.av_t = 2.05
						b.acc = -26.0
						b.mins = 60.0
				if q.d.n % 2 == 0: fan(q.x, q.y + 60.0, PI / 2.0 + 0.09 * (q.d.n % 4 - 1), 10, 0.17, 68.0, 0)      # and under it is no shelter
	f.after_die = func(q):
		for i in 30: shot(q.x, q.y + 10.0, i * TAU / 30.0, 54.0 + 14.0 * (i % 2), 2)
	# small ones keep it company from the other wall
	for r in 7:
		squad(5, 0.3, 4.8, func(u, _i): return Vector2(400.0 - (100.0 + 55.0 * (r % 3)) * sin(u * PI * (1.0 + 0.5 * (r % 2))), (560.0 - 640.0 * u) if r % 2 == 0 else (-40.0 + 420.0 * sin(u * PI))),
			{"late": 0.6 + r * 4.4, "every": 0.7, "from": 0.6, "fire": func(q, _k): fan(q.x, q.y, PI * 0.72, 3, 0.35, 66.0, 0)})
	mid = f

var mid = null

# ---------------------------------------------------------------- the boss: it comes up from underneath you

func _boss() -> void:
	answer = func():
		if ph == 1: for r in 4: st.later(r * 0.28, func(): _inhale(r))
		elif ph == 3: for r in 3: st.later(r * 0.4, func(): _swell(stp / 5 + r, 18.0, 80.0, 0.0))
		else: _rows2()
	hold = true
	e = g.new_foe("bio_b4", 180.0, 860.0, HP, 40000)
	e.big = true
	e.touch = false
	e.invuln = true
	e.boxes = [Vector3(0, -30, 60), Vector3(-72, -60, 34), Vector3(72, -60, 34), Vector3(0, 60, 34)]
	e.d = {"name": "SWALLOW", "bar": 1.0, "bare": true}
	e.draw_kind = "none"
	e.upd = _boss_tick
	e.drw = _draw_boss
	e.hit_at = func(q, _x, _y, dmg):      # a phase is fought, not skipped
		var fl: float = HP * (FLOOR[clampi(ph, 0, 3)] if ph < 3 else 0.08)
		if (ph < 3 or pt < 22.0) and q.hp - dmg < fl: q.hp = fl + dmg + 0.01
	e.on_die = _fall
	g.boss = e
	_go(0)

func _go(p: int) -> void:
	ph = p
	pt = 0.0
	step_n = 0
	arc_t = 2.2
	if g.mode == "bot": print("SWALLOW boss step %d t=%.1f hp=%.0f deaths=%d" % [p, g.t, e.hp, g.stats.deaths])

func _show(on: bool) -> void:
	e.invuln = not on
	e.draw_kind = "" if on else "none"

func once(at: float, n: int) -> bool:
	if pt < at or step_n != n: return false
	step_n += 1
	return true

func _boss_tick(q, dt: float) -> void:
	if q.dying: return
	pt += dt
	boss_t += dt
	q.d.bar = clampf(q.hp / HP, 0.0, 1.0)
	gape = maxf(0.0, gape - dt * 0.8)
	match ph:
		0:      # the shadow: it climbs past beneath you and touches nothing, then it is above you
			q.y = lerpf(860.0, HIGH, smo(pt / 4.4))
			under_k = 1.0 - smo((pt - 4.0) / 0.8)
			if once(0.2, 0): em(19.4, 0.5, _inhale)      # the first of it is already on its way up behind the shadow
			if once(4.0, 1):
				g.shock(q.x, q.y + 40.0, 1.6, 1.0)
				g.sfx.play("sx_big_enemy", 0.9, 0.0, 0.7, 100)
				_show(true)
			if pt > 4.7: _go(1)
		1:      # INHALE: everything from below and both walls runs into its mouth; slow arcs with a door come back out
			q.x = 180.0 + 26.0 * sin(pt * 0.5)
			q.y = HIGH + 5.0 * sin(pt * 0.9)
			if once(1.0, 0): st.supply_pod(300.0, {"core": true})
			_arcs(2.7)
			if pt > 16.5: _go(2)
		2: _beneath(q)
		3: _undertow(q)

func _inhale(k: int) -> void:
	var m := Vector2(e.x if ph > 0 else 180.0, HIGH + MAW.y)
	var off := 18.0 if k % 2 == 0 else 0.0
	var P: Array = []
	for i in 15: P.append(Vector2(-78.0 + i * 36.0 + off, EDGE))
	for i in 5:
		P.append(Vector2(-96.0, 610.0 - i * 66.0 - off * 1.8))
		P.append(Vector2(456.0, 610.0 - i * 66.0 - off * 1.8))
	floor_t = maxf(floor_t, 0.4)
	g._rec_firing = true
	for p in P:
		var b = shot(p.x, p.y, atan2(m.y - p.y, m.x - p.x), 76.0, 2 if k % 2 == 0 else 0)
		if b != null: b.tag = "in"
	g._rec_firing = false

# UPWELLING: it goes down past you on the side you are not on and pours itself up from below. Your gun has its small ships; your plates reach it
func _beneath(q) -> void:
	if once(0.0, 0):
		sink_x = 52.0 if g.pos.x > 180.0 else 308.0
		comers.append({"x": sink_x, "t": 0.0, "dur": 1.4, "w": 92.0, "down": true})
		_show(false)
		for b in g.shots:                      # nothing drinks them now: they let go and bend straight up
			if b.tag == "in":
				b.tag = ""
				b.av = wrapf(-PI / 2.0 - atan2(b.vy, b.vx), -PI, PI) / 1.4      # slowly, so you see where it is going
				b.av_t = b.age + 1.4
	if pt < 1.0:
		under_k = smo(pt / 0.8) * 0.75
		q.x = lerpf(q.x, sink_x, 0.03)
	elif pt < 2.7: q.y = lerpf(HIGH, LOW, smo((pt - 1.0) / 1.7))
	elif pt < 3.4: q.x = lerpf(sink_x, 180.0, smo((pt - 2.7) / 0.7))
	if once(0.3, 1):
		em(3.6, 0.7, func(k): _row(1.0 if k % 2 == 0 else -1.0, 70.0 + 75.0 * (k % 4), 40.0, 36.0, 62.0))
		for r in 4:
			var sd := -1.0 if r % 2 == 0 else 1.0
			squad(6, 0.3, 6.4, func(u, _i): return Vector2(180.0 + sd * lerpf(240.0, -240.0, u), 96.0 + 44.0 * cos(u * TAU)),
				{"late": r * 4.0, "every": 0.95, "from": 0.7, "hp": 5.0, "fire": func(s, _k): fan(s.x, s.y + 12.0, PI / 2.0, 3, 0.4, 66.0, 0)})
	if once(3.0, 2):
		_show(true)
		e.boxes = [Vector3(0, -120, 40), Vector3(-72, -92, 36), Vector3(72, -92, 36)]
		em(14.4, 0.14, func(k):                # three spouts in turn, each fan swinging
			var s: float = k % 3 - 1
			var a := -PI / 2.0 + 0.62 * sin(k * 0.14 * 1.15 + s * 2.1)
			for j in 6:
				g._rec_firing = true
				shot(e.x + s * 76.0, 616.0, a + (j - 2.5) * 0.22, 70.0, 2 if j % 2 == 0 else 0)
				g._rec_firing = false)
		em(10.0, 0.4, func(k):                 # and from the walls
			shot(left() - 6.0, 210.0 + 90.0 * (k % 4), 0.18, 58.0, 1)
			if k % 2 == 0: red(left() - 6.0 if k % 4 == 0 else right() + 6.0, 180.0 + 80.0 * (k / 2 % 5), 0.1 if k % 4 == 0 else PI - 0.1, 74.0)
			shot(right() + 6.0, 255.0 + 90.0 * (k % 4), PI - 0.18, 58.0, 1), 4.4)
	if pt > 3.4 and pt < 90.0:
		under_k = move_toward(under_k, 0.0, 0.01)
		q.x = 180.0 + 34.0 * sin((pt - 3.4) * 0.55)
	if once(8.0, 3): st.supply_pod(180.0, {"core": true})
	if pt < 90.0 and pt > 17.6:
		pt = 100.0
		_show(false)
		em(3.4, 0.62, func(k): _row(1.0 if k % 2 == 0 else -1.0, 90.0 + 60.0 * (k % 4), 40.0, 40.0, 60.0))
	if pt >= 100.0:                            # and it always comes back
		under_k = move_toward(under_k, 1.0, 0.012)
		q.y = lerpf(LOW, HIGH, smo((pt - 100.2) / 2.8))
		q.x = lerpf(q.x, 180.0, 0.01)
		if pt > 102.7:
			under_k = 1.0 - smo((pt - 102.7) / 0.6)
			if pt > 103.3:
				q.boxes = [Vector3(0, -30, 60), Vector3(-72, -60, 34), Vector3(72, -60, 34), Vector3(0, 60, 34)]
				_show(true)
				g.shock(q.x, q.y + 40.0, 1.3, 0.9)
				_go(3)

# UNDERTOW: from both shoulders a dense stream sweeps from the wall in to the middle, again and again, over rows that rise
func _undertow(q) -> void:
	under_k = move_toward(under_k, 0.0, 0.012)
	q.x = 180.0 + 16.0 * sin(pt * 0.5) * minf(1.0, pt / 3.0)
	q.y = lerpf(q.y, HIGH + 5.0 * sin(pt * 0.9), 0.03)
	if once(0.0, 0):
		em(999.0, 0.045, func(k):
			var c := fmod(k * 0.045, 4.2)
			if c > 3.6: return
			var a := lerpf(1.25, -0.12, c / 3.6)
			for s in [-1.0, 1.0]:
				shot(e.x + s * 72.0, e.y + 8.0, PI / 2.0 - s * a, [72.0, 86.0, 100.0][k % 3], [0, 2, 0][k % 3]), 0.4)
		em(999.0, 1.05, func(k): _swell(k, 21.0, 74.0, 0.0 if pt < 9.0 else (0.14 if k % 2 == 0 else -0.14)))
	if once(6.0, 1): em(999.0, 0.72, func(k): string(e.x + [-130.0, 60.0, 130.0, -50.0, 0.0][k % 5], e.y + 60.0, 1.0 if k % 2 == 0 else -1.0))
	if fmod(pt, 13.0) < 0.009 and pt > 1.0: st.supply_pod(60.0 if g.pos.x > 180.0 else 300.0, {"core": true})
	if pt > 4.0: _arcs(4.2 if pt < 12.0 else 3.2)

# what it swallowed comes back: a slow arc of ink with one door
func _arcs(every: float) -> void:
	arc_t -= 1.0 / 120.0
	if arc_t < 0.55: gape = maxf(gape, 1.0 - arc_t / 0.55)
	if arc_t > 0.0: return
	arc_t = every
	arc_n += 1
	if g.mercy_t > 3.0: return
	var m: Vector2 = Vector2(e.x, e.y) + MAW
	var c := 23
	var door := [5, 14, 9, 17, 3, 11][arc_n % 6] as int
	var last = null
	for i in c:
		if i >= door and i < door + 3:
			last = null
			continue
		var a := PI / 2.0 + (i - (c - 1) / 2.0) * 0.112
		var b = g.fire(m.x + cos(a) * 24.0, m.y + sin(a) * 24.0, a, 76.0, false, 20)
		if b == null: continue
		b.wt = 0.9 - 0.5 * absf(i - (c - 1) / 2.0) / 11.0
		b.r = 4.0
		b.life = 14.0
		b.seq = i
		b.face = a + PI / 2.0
		b.link = last
		last = b

func _fall(q) -> void:
	q.dying = true
	q.dead = false
	q.hp = 1.0
	ems.clear()
	unders.clear()
	comers.clear()
	floor_t = 0.0
	g.clear_shots()
	g.hold("phase")
	for i in 7:
		st.later(i * 0.2, func(): g.explode(e.x + [-70, 60, 10, -40, 80, -10, 0][i], e.y + [-60, 20, -110, 60, -90, 80, 0][i], 1.5 + 0.15 * i))
	st.later(1.6, func():
		e.dying = false
		e.dead = true
		finish(e.x, e.y, boss_t))

# ---------------------------------------------------------------- every step

func on_throw(n: int, _og: bool, _hv) -> void:
	if n < 12 or answer_t > 0.0 or done or (solo_end > 0.0 and solo_end < 2.0): return
	answer_t = 3.0
	if answer.is_valid(): st.later(0.25, answer)

func _rows2() -> void:
	for r in 3: st.later(r * 0.55, func(): _row(1.0 if r % 2 == 0 else -1.0, 60.0 + 100.0 * ((stp / 7 + r * 2) % 3), 36.0, 26.0, 74.0, 0.4))

func step(dt: float) -> void:
	stp += 1
	if g.mode == "bot" and stp % 60 == 0:      # tests: bullets on the screen, twice a second
		var ink := 0
		for b in g.shots: if b.y > 0.0 and b.y < 640.0 and b.x > left() and b.x < right(): ink += 1
		print("INK %.1f %d" % [g.t, ink])
	for q in ems.duplicate():
		q.t += dt
		while q.t >= q.next and q.t < q.dur:
			q.next += q.every
			q.k += 1
			q.fn.call(q.k - 1)
	ems = ems.filter(func(q): return q.t < q.dur)
	for q in unders:
		q.t += dt
		while q.t >= q.next and q.t < q.dur:
			q.next += q.gap
			q.k += 1
			up(q.x.call(q.t), -PI / 2.0, q.v, q.look)
	unders = unders.filter(func(q): return q.t < q.dur)
	for q in comers: q.t += dt
	comers = comers.filter(func(q): return q.t < q.dur)
	answer_t = maxf(0.0, answer_t - dt)
	floor_t = maxf(0.0, floor_t - dt)
	floor_k = move_toward(floor_k, 1.0 if floor_t > 0.0 else 0.0, dt * 2.5)
	if mid != null and (mid.dead or mid.gone):      # the big ship is gone: the clock runs again
		mid = null
		hold = false
		if g.mode == "bot": print("SWALLOW mid over t=%.1f deaths=%d" % [g.t, g.stats.deaths])
	if e != null and stp % 6 == 0:                   # swallowed
		for b in g.shots:
			if b.tag == "in" and b.y < e.y + 46.0 and absf(b.x - e.x) < 60.0 and ph != 2:
				b.life = -1.0
				b.ext = 99
				gape = minf(1.0, gape + 0.06)
	# full: carried slowly up
	var full: bool = g.alive and g.enter_t <= 0.0 and g.plate_count() >= 36 and g.victory.is_empty()
	lift = move_toward(lift, 1.0 if full else 0.0, dt * (1.2 if full else 4.0))
	if g.alive and g.enter_t <= 0.0 and g.victory.is_empty():
		if lift > 0.0 and g.pos.y > 270.0: g.pos.y -= LIFT * lift * dt
		if ph == 2 and pt > 1.4 and pt < 90.0 and g.pos.y > 505.0:      # you cannot sit on its brow
			blow = clampf((g.pos.y - 505.0) / 35.0, 0.0, 1.0)
			g.pos.y -= 185.0 * blow * dt
		else: blow = move_toward(blow, 0.0, dt * 3.0)

# ---------------------------------------------------------------- drawing

func _draw_boss(q) -> void:
	var c := Vector2(q.x, q.y)
	var k := 1.0 - under_k
	if under_k > 0.02:      # a rim of light round the shadow, so its shape reads against the dark
		for o in [Vector2(-3, 0), Vector2(3, 0), Vector2(0, -3), Vector2(0, 3)]: g._spr("bio_b4", c + o, 1.0, Color(6.0, 1.7, 3.6, 0.30 * under_k))
	g._spr("bio_b4", c, 1.0, Color(lerpf(0.42, 1.0, k), lerpf(0.14, 1.0, k), lerpf(0.30, 1.0, k), 1.0))
	g._spr("bio_b4_glow", c, 1.0, Color(1, 1, 1, 0.25 + 0.5 * maxf(gape, under_k)))
	if gape > 0.02:
		g.glow(c + MAW, 20.0 + 26.0 * gape, Color(PINK, 0.35 * gape + 0.1))
		g.glow(c + MAW, 8.0 + 8.0 * gape, Color(1.0, 0.88, 0.95, 0.5 * gape))

func draw_back() -> void:
	if e != null and not e.dead and e.draw_kind == "none":
		var c := Vector2(e.x, e.y)
		for q in [Vector2(-50, -70), Vector2(50, -70), Vector2(0, 40)]: g.glow(c + q, 120.0, Color(PINK, 0.10 + 0.03 * sin(g.t * 3.0)))
		_draw_boss(e)
	var up := maxf(lift, blow)
	if up > 0.02:      # the pull, seen: threads of light running up round you
		for i in 12:
			var x: float = g.pos.x + (i - 5.5) * 9.0
			var y: float = g.pos.y + 90.0 - fposmod(g.t * 150.0 + i * 47.0, 190.0)
			var a: float = up * 0.55 * (1.0 - absf(y - g.pos.y) / 105.0)
			if a > 0.0: g.draw_rect(Rect2(round(x), round(y), 1.0, 13.0), Color(1.0, 0.74, 0.86, a))

func draw_front() -> void:
	if floor_k > 0.02:
		for i in 9: g.glow(Vector2(-60.0 + i * 60.0, 642.0), 38.0, Color(PINK, floor_k * (0.30 + 0.08 * sin(g.t * 4.0 + i))))
	for q in unders:
		var u: float = clampf(1.0 + q.t / TELL, 0.0, 1.0)
		if u <= 0.0: continue
		var c := Vector2(q.x.call(q.t), 640.0)
		var a: float = 0.6 * u if q.t < 0.5 else 0.34
		g.glow(c, 18.0 + 18.0 * u, Color(PINK, a))
		g.glow(c, 7.0 + 6.0 * u, Color(1.0, 0.86, 0.94, a))
	for q in comers:
		if int(q.t * 8.0) % 2 == 1: continue
		var down: bool = q.has("down")
		for k in 3:
			var y: float = 634.0 - k * 10.0 if not down else 300.0 + k * 22.0
			var s := 7.0 if not down else -14.0
			var pts := PackedVector2Array([Vector2(q.x - q.w * 0.72, y + s), Vector2(q.x, y - s * 0.4), Vector2(q.x + q.w * 0.72, y + s)])
			g.draw_polyline(pts, g.C_INK, 6.0)
			g.draw_polyline(pts, g.C_AMBER, 3.0)
