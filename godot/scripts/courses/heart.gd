extends "res://scripts/courses/course.gd"
# SECOND HEART. Something up here is flying your flight, two and a half seconds late.
# THE ECHO retraces the player's own path LATE s behind and writes it in pink ink. Weave and it writes a thicket, fly calm and it writes
# a line; double back through it to feed. When you throw, it throws back: LATE s later, from the spot where you let go.
# The hand of this place: ink is only ever your own path. Everyone else fires round seeds, slow, in small plain shapes. Red is only the answer.
const LATE := 2.5
const HZ := 60                         # samples of your flight a second
const GAP := 14.0                      # px of travel from one touch of ink to the next
const DRY := 2.4                       # s until the ink is gone
const SLIDE := 35.0
const WET := 0.5                       # s a touch of ink is only a ghost of itself, before it can feed or hurt
const CLEAR := 60.0                    # it never writes this near to where you are now
const STROKE := 5                      # touches in a stroke, then a DOOR of as many left out
const DOOR := 5
const RIM := Color(1.0, 0.43, 0.75)
const BODY := Color(0.13, 0.015, 0.07)
const BOSS_Y := 176.0                 # under the health bar
const BOSS_SC := 1.25
const FLOOR := [0.70, 0.40, 0.0]
const MIN := [16.0, 17.0, 0.0]

class Ghost:
	var mir := false                   # flies your flight left for right
	var on := false
	var a := 0.0                       # how much of it is there, 0..1
	var p := Vector2(180, 700)
	var key := "hb0_p0"
	var live := false                  # there was a ship on this part of the path
	var lp := Vector2.INF              # where the pen last touched
	var n := 0
	var last = null
	var dir := 0.0
	var flare := 0.0                   # it has just thrown

var H: Array = []                      # your flight: [x, y, bank, flying, writing]
var tick_n := 0
var late := LATE
var e1 := Ghost.new()
var e2 := Ghost.new()
var inks: Array = []                   # [bullet, its first weight]
var ans: Array = []                    # throws still to be answered
var calm := 0.0                        # a planned breath: the clock does not run ahead
var masks := {}
var flips := {}
var was_alive := true
var boss = null
var ph := -1
var pt := 0.0
var split := 0.0

func ready() -> void:
	e2.mir = true
	for i in range(-6, 7): _bake(_key(i / 6.0))

# Pat, Dec 24 6:46 PM: "I just need the bones of stages built. Swarms, bosses. Firing patterns". Everything here is made of circles; the
# echo is in the background. Each formation and pattern is met once
func crafted() -> Array: return [
	{"level": 1, "name": "TURNING RING", "secs": 20.0, "go": _turning},
	{"level": 2, "name": "FLOWER BURSTS", "secs": 22.0, "go": _flowers},
	{"level": 3, "name": "FIVE RINGS", "secs": 23.0, "go": _five},
	{"level": 4, "name": "DOUBLE SPIRAL", "secs": 25.0, "go": _double},
	{"level": 5, "name": "THE WHEEL", "secs": 27.0, "go": _wheel}]

func beats() -> Array:
	return [
		[0.0, "OPENING", _opening],
		[14.0, "TURNING RING", _turning],
		[34.0, "CURLS", _curls],
		[46.0, "FLOWER BURSTS", _flowers],
		[68.0, "CAROUSEL", _carousel],
		[80.0, "GUNSHIP", _mid],
		[110.0, "FIVE RINGS", _five],
		[133.0, "FIGURE EIGHT", _eight],
		[146.0, "DOUBLE SPIRAL", _double],
		[171.5, "BREATH", _breath],
		[174.5, "THE WHEEL", _wheel],
		[202.0, "BOSS", _boss],
	]

# THE ORDINARY WAVES. Everything here goes round something: escorts round a bigger ship, files round nothing, little rings
func waves() -> Array:
	return [
		[34.0, 9.0, "WAVE 1", _wv1],
		[68.0, 10.0, "WAVE 2", _wv2],
		[133.0, 10.0, "WAVE 3", _wv3],
		[171.5, 11.0, "WAVE 4", _wv4],
	]

func passes() -> Array: return [[17.0, 31.0, 3.0, _by], [50.0, 64.0, 4.0, _by], [113.0, 129.0, 3.6, _by], [150.0, 167.0, 4.2, _by], [180.0, 197.0, 5.2, _by]]

func _small(e, _k) -> void: ring(Vector2(e.x, e.y), 7, 70.0, e.t)

# a bigger ship with a wheel of light ones round it. The wheel comes in with it and flies apart when its time is up
func _court(body: String, x: float, y: float, n: int, r: float, way: float, stay: float, hp: float) -> void:
	guest(body, Vector2(x, -120.0), Vector2(x, y), stay, hp, 1.5, func(e, k):
		var open: float = g.aim(e.x, e.y)
		ring(Vector2(e.x, e.y + 14.0), 22, 72.0, open + PI / 22.0 * (k % 2), 0, open + (0.7 if k % 2 == 0 else -0.7), 0.35))
	file(n, 0.0, stay + 2.4, func(s, i):
		var u: float = maxf(0.0, 1.0 - s)
		var out: float = maxf(0.0, s - stay - 0.6)
		return Vector2(x, lerpf(y, -120.0, u * u * u)) + Vector2.from_angle(i * TAU / n + way * s * 1.5) * (r + 300.0 * out * out), {"at": [1.6, 3.4], "hand": _small})

# a file that comes in, goes once round and leaves the way it was going
func _round(sd: float, n: int, y: float, r: float) -> void:
	file(n, 0.18, 4.6, func(s, _i):
		var a: float = clampf((s - 1.1) / 1.7, 0.0, 1.0) * TAU
		var run: float = minf(s, 1.1) + maxf(0.0, s - 2.8)
		return Vector2(180.0 + sd * (270.0 - 245.0 * run) - sd * r * sin(a), y + r * (1.0 - cos(a))), {"warn": sd, "at": [1.5, 2.4], "hand": _small})

func _wv1() -> void:
	calm = 0.6
	_court("spear", 180.0, 130.0, 6, 64.0, 1.0, 4.5, 28.0)
	cue(2.0, func(): _round(-1.0, 7, 110.0, 50.0))
	cue(3.8, func(): _round(1.0, 7, 150.0, 56.0))
	cue(5.6, func():
		_court("pod", 85.0, 140.0, 5, 50.0, 1.0, 3.0, 14.0)
		_court("pod", 275.0, 140.0, 5, 50.0, -1.0, 3.0, 14.0))

func _wv2() -> void:
	_court("shell", 180.0, 140.0, 8, 92.0, -1.0, 6.0, 65.0)
	cue(2.0, func(): _round(1.0, 7, 100.0, 60.0))
	cue(3.4, func(): _round(-1.0, 7, 180.0, 46.0))
	cue(5.6, func(): for sd in [-1.0, 1.0]: _court("spear", 180.0 + sd * 105.0, 120.0, 5, 58.0, sd, 3.4, 26.0))
	cue(7.2, func(): _round(1.0, 8, 170.0, 54.0))

func _wv3() -> void:
	for sd in [-1.0, 1.0]: _court("spear", 180.0 + sd * 95.0, 125.0, 6, 62.0, sd, 5.0, 28.0)
	cue(1.6, func(): _round(-1.0, 8, 200.0, 60.0))
	cue(3.4, func(): _round(1.0, 8, 120.0, 60.0))
	cue(5.0, func(): _court("shell", 180.0, 150.0, 9, 96.0, 1.0, 4.4, 65.0))
	cue(7.4, func(): for sd in [-1.0, 1.0]: _round(sd, 6, 170.0, 50.0))

func _wv4() -> void:
	_court("shell", 100.0, 135.0, 7, 84.0, 1.0, 7.0, 65.0)
	cue(0.8, func(): _court("shell", 265.0, 165.0, 7, 84.0, -1.0, 7.0, 65.0))
	cue(2.6, func(): for sd in [-1.0, 1.0]: _round(sd, 7, 120.0, 56.0))
	cue(5.2, func(): _court("spear", 180.0, 110.0, 8, 70.0, 1.0, 4.0, 30.0))
	cue(7.2, func(): _round(-1.0, 8, 190.0, 60.0))

# through a pattern: a file on a wide curve, guns shut
func _by(k: int) -> void:
	var sd := -1.0 if k % 2 == 0 else 1.0
	var r: float = 130.0 + 34.0 * (k % 3)
	file(6, 0.17, 3.2, func(s, _i): return Vector2(180.0 + sd * (60.0 + r * 1.35 * cos(s * 1.1)), -30.0 + (r + 60.0) * sin(minf(PI, s * 1.05))), {})

# the ink of your own path does not count as something to do
func busy() -> bool:
	if calm > 0.0: return true
	for f in g.foes:
		if not f.dead and not f.gone and not f.cache and not f.invuln: return true
	var n := 0
	for b in g.shots:
		if b.tag != "echo" and b.y < 520.0 and b.y > 0.0: n += 1
	return n >= 34

# on the stage's own clock, so a formation shot down early never leaves half of itself behind for the next
var cues: Array = []
func cue(dt: float, fn: Callable) -> void: cues.append([ct + dt, fn])

# ---------------------------------------------------------------- the echo

func step(dt: float) -> void:
	calm = maxf(0.0, calm - dt)
	for q in cues.duplicate():
		if q[0] <= ct:
			cues.erase(q)
			q[1].call()
	tick_n += 1
	if g.mode == "bot" and tick_n % 60 == 0:
		var n := 0
		for b in g.shots:
			if b.x > 0.0 and b.x < 360.0 and b.y > 0.0 and b.y < 640.0: n += 1
		print("L %.1f %s %d %d" % [g.t, st.section.replace(" ", "_"), n, g.shots.size()])
	if tick_n % (120 / HZ) == 0:
		H.append([g.pos.x, g.pos.y, g.bank, g.alive, g.alive and g.enter_t <= 0.0])
		if H.size() > int(LATE * HZ) + 4: H.pop_front()
	if was_alive and not g.alive: ans.clear()      # a ship that died owes nothing
	was_alive = g.alive
	_fly(e1, dt)
	_fly(e2, dt)
	for q in ans.duplicate():
		if g.t - q.t0 < late: continue
		ans.erase(q)
		_answer(q)
	if tick_n % 6 == 0: _dry()

func _fly(e: Ghost, dt: float) -> void:
	e.flare = maxf(0.0, e.flare - dt * 1.6)
	var i := H.size() - 1 - int(round(late * HZ))
	var h = H[i] if i >= 0 else null
	e.live = h != null and h[3]
	e.a = move_toward(e.a, 1.0 if e.on and e.live else 0.0, dt / 0.6)
	if h == null: return
	e.p = Vector2(360.0 - h[0] if e.mir else h[0], h[1])
	e.key = _key(-h[2] if e.mir else h[2])
	if not (e.on and h[4]):
		e.lp = Vector2.INF
		e.last = null
		return
	if e.lp == Vector2.INF or e.p.distance_squared_to(e.lp) > 6400.0:
		e.lp = e.p
		e.last = null
	var d := e.p - e.lp
	if d.length_squared() < GAP * GAP: return
	var way := d.angle()
	var bend := absf(angle_difference(e.dir, way)) if e.last != null else 0.0
	e.dir = way
	e.lp = e.p
	var k := e.n % (STROKE + DOOR)
	e.n += 1
	if k >= STROKE or e.p.distance_to(g.pos) < CLEAR:
		e.last = null
		return
	var w := clampf(0.48 + bend * 0.9, 0.0, 0.95)
	if k == 0 or k == STROKE - 1: w = 0.28
	var b = pink(e.p.x, e.p.y, PI / 2.0, SLIDE / quick(), w, way)
	if b == null: return
	b.tag = "echo"
	b.wait = WET
	b.life = DRY + 1.6 * g.heat            # the hotter you run, the longer your path stays
	b.ext = 20
	b.seq = e.n
	b.link = e.last
	e.last = b
	inks.append([b, w, b.life])

func quick() -> float: return 1.0 + float(g.FV.speed) * g.heat + g.dare_spd()

func pink(x: float, y: float, a: float, v: float, w: float, dir: float):
	var b = g.fire(x, y, a, v, false, 20 if w > 0.70 else (21 if w > 0.30 else 22))
	if b != null:
		b.face = dir
		b.wt = w
		b.r = 4.4 if w > 0.70 else (3.6 if w > 0.30 else 2.8)
	return b

# ink thins as it dries, so you see which part of your path is about to go
func _dry() -> void:
	inks = inks.filter(func(q): return q[0].seen >= g.sim_n)
	for q in inks:
		var u: float = clampf(1.0 - q[0].life / 1.6, 0.0, 1.0)
		q[0].wt = q[1] * (1.0 - 0.85 * u)

# ---------------------------------------------------------------- the answer

func on_throw(n: int, og: bool, _hv) -> void:
	if n < 8: return
	for e in [e1, e2]:
		if e.on or (e == e1 and boss != null and not boss.dying): ans.append({"x": 360.0 - g.pos.x if e.mir else g.pos.x, "y": g.pos.y, "n": n, "og": og, "t0": g.t, "e": e})

# it throws back: one ring, from where you let go
func _answer(q: Dictionary) -> void:
	var c := Vector2(q.x, q.y)
	q.e.flare = 1.0
	g.sfx.play("sx_release", 0.5, 0.0, 0.62)
	var m: int = 12 + int(q.n) / 3
	for i in m:
		var a: float = (i + 0.5) * TAU / m + (g.pos - c).angle()      # you are always between two of them
		var p := c + Vector2.from_angle(a) * 14.0
		if p.distance_to(g.pos) < 40.0: continue
		var b = g.fire(p.x, p.y, a, 80.0, false, 0)
		if b != null:
			b.tag = "answer"
			b.wait = maxf(b.wait, 0.3)

# ---------------------------------------------------------------- what the formations are made of

# a ring of n bullets from p, every reds-th of them red. open: the middle of an opening, half: how far it reaches either side
func ring(p: Vector2, n: int, v: float, a0: float, look: int = 0, open: float = 0.0, half: float = 0.0, reds: int = 0) -> Array:
	var out := []
	for i in n:
		var a: float = a0 + i * TAU / n
		if half > 0.0 and absf(angle_difference(a, open)) < half: continue
		var rd: bool = reds > 0 and i % reds == 0
		var b = g.fire(p.x + cos(a) * 12.0, p.y + sin(a) * 12.0, a, v, rd, 3 if rd else (0 if look >= 40 else look))
		if b == null: continue
		if look >= 40:
			b.look = look
			b.r = 11.0
			b.life = 16.0
		out.append(b)
	return out

# a circle that closes on where you are, with one opening. It stands still first; after the middle it runs on outward
func noose(open: float) -> void:
	if not g.alive: return
	var c: Vector2 = g.pos
	for i in 46:
		var a: float = i * TAU / 46.0
		if absf(angle_difference(a, open)) < 0.36: continue
		var b = g.fire(c.x + cos(a) * 150.0, c.y + sin(a) * 150.0, a + PI, 54.0, false, 2)
		if b != null: b.wait = 0.7

# speed that swells n times round the circle: it opens as a flower
func flower(p: Vector2, n: int, petals: int, v: float, a0: float, curl: float = 0.0, deep: float = 0.42) -> void:
	for i in n:
		var u: float = i * TAU / n
		var b = g.fire(p.x + cos(a0 + u) * 10.0, p.y + sin(a0 + u) * 10.0, a0 + u, v * (1.0 - deep * absf(sin(u * petals / 2.0))), false, 0)
		if b != null and curl != 0.0:
			b.av = curl
			b.av_t = 2.0

# n small ships along one path, gap s apart. At each of `times` a ship that is on view does fn
func wing(n: int, gap: float, dur: float, path: Callable, times: Array, fn: Callable, hp: float = 9.0) -> void:
	var fm: Dictionary = st.form(n, "SQUADRON")
	for i in n:
		var w := i * gap
		var f = st.flier(path, dur, w, -1.0, Callable(), hp)
		st._join(f, fm)
		var base: Callable = f.upd
		f.d["k"] = 0
		f.upd = func(e, dt):
			base.call(e, dt)
			if e.gone or e.d.k >= times.size() or e.t - w < times[e.d.k]: return
			e.d.k += 1
			if st.in_view(e.x, e.y): fn.call(e)

# a ship with a post: it flies in from `from`, stands where at(tt) says, does fire(e) every step, and leaves upward after stay s
func ship(key: String, from: Vector2, at: Callable, stay: float, hp: float, fire: Callable, boxes: Array, value: int = 400):
	var f = g.new_foe(key, from.x, from.y, hp, value)
	f.banked = true
	f.big = hp > 60.0
	f.boxes = boxes
	f.upd = func(e, dt):
		var was: float = e.x
		if e.t < 1.2:
			var u: float = 1.0 - e.t / 1.2
			var p: Vector2 = from.lerp(at.call(0.0), 1.0 - u * u * u)
			e.x = p.x
			e.y = p.y
		elif e.tt < stay:
			e.tt += dt
			var p: Vector2 = at.call(e.tt)
			e.x = p.x
			e.y = p.y
			e.d["tells"] = [[e.t + e.d.em_a - e.tt, 0.0, 6.0, 13.0]] if e.d.has("em_a") else []
			fire.call(e)
		else:
			e.d["tells"] = []
			e.d["go"] = float(e.d.get("go", 0.0)) + 420.0 * dt
			e.y -= e.d.go * dt
			if e.y < -120.0: e.gone = true
		e.bk = st.bank_idx(e, (e.x - was) / maxf(dt, 0.001) if e.t > dt else 0.0, 0.03, 2, dt)
	return f

const SMALL := [Vector3(0, 12, 15), Vector3(-22, -8, 8), Vector3(22, -8, 8)]
const SPEAR := [Vector3(0, -10, 24), Vector3(0, -45, 13), Vector3(0, 24, 14)]
const POD := [Vector3(0, 0, 17)]

# its place is taken again `back` s after it is shot down, until the clock says till
func post(make: Callable, back: float, till: float) -> void:
	var f = make.call(till - ct - 1.2)
	f.after_die = func(_e): cue(back, func(): if ct < till - 4.0: post(make, back, till))

# ---------------------------------------------------------------- the swarms

func _opening() -> void:
	calm = 3.0
	e1.on = true
	st.supply_pod(78.0, {"drop": "core"})
	st.later(3.5, func(): st.supply_pod(286.0, {"drop": "core"}))
	# along the rim of a big circle that hangs into the screen, then back along a smaller one
	var arc := func(s: float, r: float, dur: float) -> Callable:
		return func(t: float) -> Vector2: return Vector2(180.0 - s * r * cos(PI * t / dur), -40.0 + r * 1.05 * sin(PI * t / dur))
	wing(7, 0.32, 4.2, arc.call(1.0, 205.0, 4.2), [1.3, 2.7], func(e): ring(Vector2(e.x, e.y), 10, 72.0, e.t))
	cue(4.4, func(): wing(8, 0.30, 3.8, arc.call(-1.0, 150.0, 3.8), [1.0, 1.9, 2.8], func(e): ring(Vector2(e.x, e.y), 10, 72.0, e.t)))
	# two files down the middle that part like a fountain
	cue(8.2, func():
		for s in [-1.0, 1.0]:
			var path := func(t: float) -> Vector2: return Vector2(180.0 + s * (16.0 + 9.0 * t * t * t * 0.55), -40.0 + 300.0 * sin(PI * minf(1.0, t / 3.6)))
			wing(6, 0.34, 3.6, path, [0.8, 1.5, 2.2], func(e): ring(Vector2(e.x, e.y), 12, 74.0, e.t)))

# files that fly in loops
func _curls() -> void:
	var loops := func(d: float, y: float) -> Callable:
		return func(t: float) -> Vector2: return Vector2(180.0 + d * (-236.0 + 88.0 * t + 48.0 * sin(2.6 * t)), y + 48.0 * cos(2.6 * t))
	st.warn(-1.0, 120.0, 0.8)
	wing(9, 0.34, 5.6, loops.call(1.0, 120.0), [1.0, 1.9, 2.8, 3.7, 4.6], func(e): ring(Vector2(e.x, e.y), 11, 72.0, e.t), 14.0)
	cue(3.2, func():
		st.warn(1.0, 190.0, 0.8)
		wing(9, 0.34, 5.6, loops.call(-1.0, 190.0), [1.0, 1.9, 2.8, 3.7, 4.6], func(e): ring(Vector2(e.x, e.y), 11, 72.0, e.t), 14.0))
	cue(6.6, func():
		for s in [-1.0, 1.0]:
			var path := func(t: float) -> Vector2: return Vector2(180.0 + s * (118.0 + 34.0 * sin(3.1 * t)), -40.0 + 250.0 * sin(PI * t / 4.6))
			wing(6, 0.36, 4.6, path, [0.8, 1.6, 2.4, 3.2], func(e): ring(Vector2(e.x, e.y), 12, 74.0, e.t), 14.0))

# round and round the screen, a second circle inside the first the other way
func _carousel() -> void:
	var turn := func(s: float, r: float, w: float) -> Callable:
		var t1 := 240.0 / (r * w)
		return func(t: float) -> Vector2:
			if t < t1: return Vector2(180.0 + s * r, 200.0 - (t1 - t) * r * w)
			var a: float = (t - t1) * w
			if a < TAU + PI: return Vector2(180.0 + s * r * cos(a), 200.0 + r * sin(a))
			return Vector2(180.0 - s * r, 200.0 - (a - TAU - PI) * r)
	var spit := func(e):
		var c := Vector2(e.x - 180.0, e.y - 200.0).angle()
		for j in 7: g.fire(e.x, e.y, c + (j - 3.0) * 0.28, 72.0, false, 0)
	wing(12, 0.36, 9.0, turn.call(1.0, 132.0, 1.55), [1.2, 1.9, 2.6, 3.3, 4.0, 4.7, 5.4, 6.1], spit, 34.0)
	cue(2.6, func(): wing(9, 0.38, 7.6, turn.call(-1.0, 70.0, 2.0), [2.0, 2.8, 3.6, 4.4, 5.2],
		func(e): ring(Vector2(e.x, e.y), 12, 70.0, e.t), 30.0))

# a figure eight, and pods falling through it that go off as rings
func _eight() -> void:
	st.supply_pod(60.0, {"drop": "core"})
	var path := func(t: float) -> Vector2:
		var k := clampf(1.0 - t / 1.2, 0.0, 1.0)
		var o := clampf(t - 7.4, 0.0, 9.0)
		return Vector2(180.0 + 138.0 * sin(1.25 * t), 165.0 + 72.0 * sin(2.5 * t) - 260.0 * k * k - 190.0 * o * o)
	wing(13, 0.385, 8.8, path, [1.3, 2.2, 3.1, 4.0, 4.9, 5.8, 6.7], func(e): ring(Vector2(e.x, e.y), 10, 72.0, e.t), 26.0)
	for i in 8:
		cue(1.0 + i * 1.2, func(): _seed_pod(50.0 + 260.0 * fposmod(i * 0.382, 1.0), 130.0 + 40.0 * (i % 3)))

func _seed_pod(x: float, y1: float) -> void:
	var f = g.new_foe("bio_pod_k", x, -45.0, 30.0, 250)
	f.banked = true
	f.boxes = POD
	var burst := func(e): for k in 2: ring(Vector2(e.x, e.y), 22, 86.0 - 22.0 * k, k * PI / 22.0)
	f.after_die = burst
	f.upd = func(e, dt):
		e.y += 88.0 * dt
		e.d["tells"] = [[(y1 + 45.0) / 88.0, 0.0, 0.0, 15.0]]
		if e.y >= y1:
			burst.call(e)
			g.explode(e.x, e.y, 0.6)
			e.gone = true

func _breath() -> void:
	calm = 2.6
	e1.on = false
	st.supply_pod(180.0, {"drop": "core"})
	st.later(2.6, func(): e1.on = true)

# ---------------------------------------------------------------- the five

# 1. three spearheads. A ring at a time, each with a wide opening that has turned a step since the last
func _turning() -> void:
	var till := ct + 20.0
	var P := [Vector2(180, 118), Vector2(78, 168), Vector2(282, 168)]
	for i in 3:
		cue([0.0, 5.0, 5.0][i], func():
			post(func(stay):
				var at := func(t: float) -> Vector2: return P[i] + Vector2(12.0 * sin(t * 0.9 + i), 5.0 * sin(t * 1.3))
				return ship(st.spear_key(), Vector2(P[i].x, -110.0), at, stay, 420.0 if i == 0 else 230.0, func(e):
					st.every(e, "a", 1.3 if i == 0 else 2.6, 0.3 if i < 2 else 1.6, func():
						var open: float = PI / 2.0 + 0.75 * sin(ct * 0.7 + i * 2.1)
						ring(Vector2(e.x, e.y + 20.0), 50 if i == 0 else 40, 76.0, open, 0, open, 0.42)
						if ct > till - 10.0: ring(Vector2(e.x, e.y + 20.0), 20, 54.0, open, 2)), SPEAR, 900)
				, 3.0, till))

# 2. fighters that drop in together, open two flowers each and go; another set is there before the last petals are
func _flowers() -> void:
	var sets := [[90, 270], [180], [55, 180, 305], [110, 250], [50, 137, 223, 310], [90, 270], [60, 180, 300], [40, 110, 180, 250, 320]]
	for k in sets.size():
		cue([0.0, 2.6, 4.8, 7.4, 9.8, 12.4, 14.4, 16.6][k], func():
			var S: Array = sets[k]
			for i in S.size():
				var y: float = 115.0 + (55.0 if (i + k) % 2 == 0 else 0.0)
				var at := func(t: float) -> Vector2: return Vector2(S[i], y + 10.0 * sin(t * 2.0))
				ship(st.DIVER_KEY, Vector2(180.0 + (S[i] - 180.0) * 1.7, -60.0), at, 2.9, 60.0, func(e):
					st.every(e, "a", 1.3, 0.25 + 0.2 * i, func():
						var a0: float = PI / 2.0 + e.tt * 0.4
						flower(Vector2(e.x, e.y), 35, 5, 90.0, a0)
						if k >= 5: flower(Vector2(e.x, e.y), 10, 5, 64.0, a0, 0.55 if i % 2 == 0 else -0.55, 0.25)), SMALL))

# 3. five pods in an arc. They fire on one beat, so the rings run through each other
func _five() -> void:
	var till := ct + 23.0
	var t0 := ct
	for i in 5:
		var u: float = (i - 2) / 2.0
		var home := Vector2(180.0 + 140.0 * u, 175.0 - 70.0 * (1.0 - u * u))
		cue(absi(i - 2) * 0.2, func():
			post(func(stay):
				var at := func(t: float) -> Vector2: return home + Vector2(0.0, 8.0 * sin(t * 1.1 + i))
				return ship("bio_pod_k", Vector2(home.x, -60.0), at, stay, 170.0, func(e):
					var q: float = ct - t0
					var n := int(q / 1.2)
					if n == e.d.get("n", int((q - 0.1) / 1.2)): return
					e.d["n"] = n
					e.d["em_a"] = e.tt + 1.2
					ring(Vector2(e.x, e.y), 24 if q < 12.0 else 32, 74.0, PI / 2.0 + (PI / 26.0 if n % 2 == 0 else 0.0), 0, 0.0, 0.0, 4 if q > 8.0 and (n + i) % 2 == 0 else 0)
					if q > 9.0 and (i == n % 5 or (q > 15.0 and i == (n + 2) % 5)): ring(Vector2(e.x, e.y), 20, 58.0, n * 0.3, 40), POD, 700)
				, 2.0, till))

# 4. two spearheads and an escort turning round each. One spiral runs clockwise and one against it
func _double() -> void:
	var till := ct + 25.0
	var t0 := ct
	for s in [-1.0, 1.0]:
		var at := func(t: float) -> Vector2: return Vector2(180.0 + s * (84.0 + 14.0 * sin(t * 0.5)), 140.0 + 12.0 * sin(t * 0.8))
		post(func(stay): return ship(st.spear_key(), Vector2(180.0 + s * 84.0, -110.0), at, stay, 900.0, func(e):
			var q: float = ct - t0
			st.every(e, "m", 0.125, 0.0, func():
				var p := Vector2(e.x, e.y + 16.0)
				ring(p, 4 if q < 5.0 else 6, 80.0, PI / 2.0 + s * e.tt * 0.85)
				if q < 11.0: return
				e.d["k"] = int(e.d.get("k", 0)) + 1
				var a: float = PI / 2.0 - s * e.tt * 0.55
				if e.d.k % 7 == 0: ring(p, 4, 66.0, a, 40)
				else: ring(p, 4, 66.0, a, 2, 0.0, 0.0, 1 if e.d.k % 7 in [3, 4] else 0)), SPEAR, 1500), 3.0, till)
		for i in 3:
			cue(3.0 + i * 0.2, func():
				post(func(stay):
					var orb := func(t: float) -> Vector2:
						var c: Vector2 = at.call(t + 3.0)
						return c + Vector2.from_angle(s * t * 1.2 + i * TAU / 3.0) * 62.0
					return ship(st.DIVER_KEY, Vector2(180.0 + s * 230.0, 60.0), orb, stay, 110.0, func(e):
						st.every(e, "a", 2.4, 0.6 + i * 0.8, func(): ring(Vector2(e.x, e.y), 12, 66.0, e.tt)), SMALL)
					, 5.0, till))

# 5. six ships on the rim of a wheel. Every ship is two of its arms; the wheel turns, stops, turns back, and rings run out between
func _wheel() -> void:
	var till := ct + 26.5
	var t0 := ct
	var c := Vector2(180, 178)
	var phi := func() -> float: return 1.15 * sin((ct - t0) * TAU / 11.0)
	post(func(stay): return ship(st.spear_key(), Vector2(180, -110), func(_t): return c, stay, 1800.0, func(e):
		var q: float = ct - t0
		if q > 8.0: st.every(e, "noose", 4.2, 0.0, func(): noose(-PI / 2.0 + (1.1 if int(q / 4.2) % 2 == 0 else -1.1)))
		if q > 2.0:
			st.every(e, "a", 1.5 if q < 11.0 else 1.05, e.tt + 0.4, func():
				var open: float = PI / 2.0 + 0.8 * sin(q * 0.9)
				ring(c, 72, 68.0, open, 0, open, 0.15, 4 if q > 9.0 else 0)
				if q > 15.0: ring(c, 26, 50.0, open + PI / 26.0, 40)), SPEAR, 3000), 4.0, till)
	for i in 6:
		cue(i * 0.12, func():
			post(func(stay):
				var at := func(_t: float) -> Vector2: return c + Vector2.from_angle(phi.call() + i * TAU / 6.0) * 98.0
				return ship(st.DIVER_KEY, Vector2(180.0 + 260.0 * cos(i * TAU / 6.0), -70.0), at, stay, 330.0, func(e):
					st.every(e, "m", 0.15, 0.2, func():
						var a: float = phi.call() + i * TAU / 6.0
						for j in ([0.0] if ct - t0 < 2.0 else ([-0.26, 0.26] if ct - t0 < 11.0 else [-0.35, 0.0, 0.35])):
							g.fire(e.x, e.y, a + j, 74.0, false, 0)), SMALL, 500)
				, 2.0, till))

# ---------------------------------------------------------------- the big ship

func _mid() -> void:
	st.supply_pod(300.0, {"drop": "core"})
	var f = st.gunship(180.0, {"hold": 29.0, "hp": 2500.0, "ty": 150.0, "mute": true})
	var base: Callable = f.upd
	f.upd = func(e, dt):
		base.call(e, dt)
		if e.gone or not e.d.arrived or e.t > e.hold: return
		e.x = 180.0 + 60.0 * minf(1.0, e.tt / 3.0) * sin(e.tt * 0.55)
		e.bk = clampi(roundi(cos(e.tt * 0.55) * 2.3), -2, 2)
		if e.hp > e.hp0 * 0.5 and e.tt < 13.0:
			st.every(e, "hoop", 0.42, 0.4, func():
				e.d["k"] = int(e.d.get("k", 0)) + 1
				var s: float = -1.0 if e.d.k % 2 == 0 else 1.0
				hoop(Vector2(e.x + s * 63.0, e.y + 34.0), PI / 2.0 - s * (0.62 - 0.31 * (int(e.d.k / 2) % 5)), 20, s))
		else:
			if not e.d.has("two"): e.d["two"] = e.tt + 0.8
			var m := Vector2(e.x, e.y + 40.0)
			st.every(e, "slow", 1.6, e.d.two, func(): ring(m, 24, 50.0, e.tt, 40))
			st.every(e, "quick", 0.7, e.d.two + 0.9, func(): ring(m, 40, 92.0, PI / 2.0 + 0.078 * (int(e.tt / 0.7) % 2)))

# a whole circle that travels, widening and turning
func hoop(p: Vector2, a: float, n: int, spin: float) -> void:
	var v := Vector2.from_angle(a) * 78.0 * quick()
	var F := {"x": p.x, "y": p.y, "rot": 0.0, "k": 0.15, "at": -1, "step": Callable()}
	F.step = func(q, dt):
		q.x += v.x * dt
		q.y += v.y * dt
		q.rot += spin * 0.7 * dt
		q.k = minf(1.0, q.k + 0.42 * dt)
	for i in n:
		var b = g.fire(p.x, p.y, a, 78.0, false, 0)
		if b == null: continue
		b.wait = 0.0
		b.fig = F
		b.fa = i * TAU / n
		b.fr = 58.0

# ---------------------------------------------------------------- the boss: your own ghost, made solid

func _boss() -> void:
	hold = true
	e1.on = false      # the one that followed you has become the one in front of you
	e2.on = false
	var f = g.new_foe("hb0_p0", e1.p.x, e1.p.y, 2400.0, 5000)   # it dashes, so many shots miss: at 5000 the bots needed 135 s and more, at 2400 about 95 (Dec 26)
	boss = f
	f.big = true
	f.touch = false
	f.invuln = true
	f.boxes = [Vector3(0, 0, 26), Vector3(-24, -6, 14), Vector3(24, -6, 14)]
	f.d = {"name": "SECOND HEART", "bar": 1.0, "y0": e1.p.y, "nx": 0.0, "k": 0, "die": -1.0, "tells": []}
	f.drw = _draw_boss
	f.upd = _boss_upd
	f.on_die = func(e):
		e.dead = false
		e.dying = true
		e.d.die = g.t
		e.d.tells = []
		e1.on = false
		e2.on = false
		ans.clear()

func _boss_upd(f, dt: float) -> void:
	f.d.bar = maxf(0.0, f.hp / f.hp0)
	if f.dying:                              # it stops copying. One second, quite still
		if g.t - f.d.die >= 1.0 and not done:
			f.dead = true
			finish(f.x, f.y, f.t)
		return
	if ph < 0:                               # it lifts off your trail and goes up to stand in front of you
		var u := clampf(f.t / 1.5, 0.0, 1.0)
		u = u * u * (3.0 - 2.0 * u)
		f.x = e1.p.x
		f.y = lerpf(f.d.y0, BOSS_Y, u)
		if f.t < 1.7: return
		f.invuln = false
		f.touch = true
		g.boss = f
		_phase(f, 0)
	pt += dt
	split = move_toward(split, 1.0 if ph == 1 else 0.0, dt / 0.7)
	f.boxes = [Vector3(0, 0, 26), Vector3(-24, -6, 14), Vector3(24, -6, 14)]
	if split > 0.6:
		var o := off(f)
		f.boxes.append_array([Vector3(o.x, o.y, 26), Vector3(o.x - 24, o.y - 6, 14), Vector3(o.x + 24, o.y - 6, 14)])
	if ph < 2:
		f.hp = maxf(f.hp, f.hp0 * FLOOR[ph] + 1.0)
		if pt >= MIN[ph] and f.hp <= f.hp0 * FLOOR[ph] + 2.0: _phase(f, ph + 1)
	f.tt = pt
	match ph:
		0: _strafe(f, dt)
		1: _dance(f, dt)
		2: _corona(f, dt)

# 1. it dashes from side to side and drops a string of rings behind it; where it stops, a wide one with an opening
func _strafe(f, dt: float) -> void:
	const STOPS := [180.0, 62.0, 298.0, 120.0, 240.0, 40.0, 320.0]
	var leg := 1.75
	var k := int(pt / leg)
	var u: float = clampf((pt - k * leg - 0.75) / 0.8, 0.0, 1.0)
	var to := lerpf(STOPS[k % 7], STOPS[(k + 1) % 7], u * u * (3.0 - 2.0 * u))
	f.x = move_toward(f.x, to, 600.0 * dt)
	f.y = lerpf(f.y, BOSS_Y - 34.0 + 34.0 * sin(k * 2.0 + u * PI), minf(1.0, dt * 5.0))
	f.d.tells = [[f.t + (k + (1 if u > 0.0 else 0)) * leg + 0.3 - pt, 0.0, 34.0, 13.0]]
	if u > 0.0 and u < 1.0:
		st.every(f, "drop", 0.15, 0.0, func(): ring(Vector2(f.x, f.y + 20.0), 15, 78.0, pt * 1.3))
	st.every(f, "stop", leg, 0.3, func():
		var open: float = g.aim(f.x, f.y) + (0.5 if k % 2 == 0 else -0.5)
		ring(Vector2(f.x, f.y + 20.0), 44, 66.0, open, 2, open, 0.3, 5))

# 2. it and its mirror circle each other, each trailing five curved streams
func _dance(f, dt: float) -> void:
	var a := pt * 0.8
	var home := Vector2(180.0 + 92.0 * sin(a), BOSS_Y - 14.0 - 46.0 * cos(a))
	var p := Vector2(f.x, f.y).move_toward(home, 330.0 * dt)
	f.x = p.x
	f.y = p.y
	if pt < 1.4: return
	st.every(f, "str", 0.15, 1.4, func():
		for s in [-1.0, 1.0]:
			var c := Vector2(f.x, f.y) + (off(f) if s > 0.0 else Vector2.ZERO)
			for b in ring(c, 6, 80.0, s * pt * 0.55):
				b.av = s * 0.32
				b.av_t = 2.6)
	st.every(f, "both", 1.9, 5.0, func():
		for o in [Vector2.ZERO, off(f)]: ring(Vector2(f.x, f.y) + o, 30, 64.0, pt, 2, 0.0, 0.0, 5))

# 3. from the middle: rings whose halves curl away from each other, and three arms of big bullets turning through them
func _corona(f, dt: float) -> void:
	var p := Vector2(f.x, f.y).move_toward(Vector2(180.0 + 26.0 * sin(pt * 0.7), BOSS_Y - 26.0), 200.0 * dt)
	f.x = p.x
	f.y = p.y
	if pt < 1.2: return
	var gap := lerpf(0.95, 0.68, clampf(pt / 18.0, 0.0, 1.0))
	f.d.tells = [[f.t + float(f.d.get("em_cor", 1.2)) - pt, 0.0, 20.0, 15.0]]
	st.every(f, "cor", gap, 1.2, func():
		f.d.k += 1
		var s: float = 1.0 if f.d.k % 2 == 0 else -1.0
		for b in ring(p, 72, 76.0, PI / 2.0 + f.d.k * 0.06, 0, 0.0, 0.0, 6 if f.d.k % 2 == 0 else 0):
			b.av = (0.24 if b.vx > 0.0 else -0.24) * s
			b.av_t = 3.0)
	st.every(f, "noose", 5.0, 7.0, func(): noose(-PI / 2.0 + (1.1 if int(pt / 5.0) % 2 == 0 else -1.1)))
	st.every(f, "arm", 0.5, 3.0, func(): ring(p, 3, 56.0, pt * 0.62, 40))

func off(f) -> Vector2: return Vector2(360.0 - 2.0 * f.x, 2.0 * (BOSS_Y - 14.0 - f.y)) * split

func _phase(f, n: int) -> void:
	ph = n
	pt = 0.0
	f.d.k = 0
	f.d.tells = []
	for k in f.d.keys(): if str(k).begins_with("em_"): f.d.erase(k)
	if n > 0:
		g.shock(f.x, f.y, 1.2, 0.8)
		g.sfx.play("sx_release", 0.7, 0.0, 0.5)
	if g.mode == "bot": print("HEART phase %d at %.1f" % [n, g.t])

# ---------------------------------------------------------------- how it is drawn: your ship, gone dark, with a pink edge

func _key(bank: float) -> String:
	var a: float = floor(clampf(bank, -1.0, 1.0) * 6.0 + 0.5) * 7.5
	var k := absf(a)
	return "hb0_%s%s" % ["m" if a < 0.0 else "p", str(int(k)) if k == floor(k) else "%d_5" % int(k)]

func _bake(k: String) -> void:
	if masks.has(k) or not g.tex.has(k): return
	var im: Image = g.tex[k].get_image()
	if im.is_compressed(): im.decompress()
	im.convert(Image.FORMAT_RGBA8)
	var all := Rect2i(Vector2i.ZERO, im.get_size())
	var w := Image.create(all.size.x, all.size.y, false, Image.FORMAT_RGBA8)
	w.fill(Color.WHITE)
	var m := Image.create(all.size.x, all.size.y, false, Image.FORMAT_RGBA8)
	m.blit_rect_mask(w, im, all, Vector2i.ZERO)
	masks[k] = ImageTexture.create_from_image(m)
	var fl: Image = im.duplicate()
	fl.flip_y()
	m.flip_y()
	flips[k] = [ImageTexture.create_from_image(m), ImageTexture.create_from_image(fl)]

func _ship(p: Vector2, k: String, a: float, hot: float, solid: bool) -> void:
	if a <= 0.01 or not masks.has(k): return
	var d: Dictionary = g.dims[k]
	var sc := BOSS_SC if solid else 1.0
	var sz := Vector2(round(d.w * sc), round(d.h * sc))
	var c := Vector2(d.get("px", 0.0), d.get("py", 0.0)) * sc
	if solid: c.y = -c.y
	var tl := (p - sz / 2.0 - c).round()
	var mask: Texture2D = flips[k][0] if solid else masks[k]
	var skin: Texture2D = flips[k][1] if solid else g.tex[k]
	var rim := RIM.lerp(Color.WHITE, hot * 0.6)
	for o in [Vector2(-2, 0), Vector2(2, 0), Vector2(0, -2), Vector2(0, 2)]:
		g.draw_texture_rect(mask, Rect2(tl + o, sz), false, Color(rim, (0.34 + 0.4 * hot) * a))
	g.draw_texture_rect(mask, Rect2(tl, sz), false, Color(BODY, (1.0 if solid else 0.9) * a))
	g.draw_texture_rect(skin, Rect2(tl, sz), false, Color(0.78 + hot, 0.17 + hot, 0.31 + hot, (0.95 if solid else 0.6) * a))

func draw_front() -> void:
	for q in ans:
		var u := clampf((g.t - q.t0) / late, 0.0, 1.0)
		var c := Vector2(q.x, q.y)
		var big: float = 0.4 + 0.6 * q.n / 36.0
		g.glow(c, (8.0 + 40.0 * u * u) * big, Color(1.0, 0.2, 0.42, 0.18 + 0.5 * u))
		g.glow(c, (3.0 + 14.0 * u) * big, Color(1.0, 0.75, 0.88, 0.3 + 0.6 * u))
		g.hunter._px_arc(round(c.x), round(c.y), 10.0 + 70.0 * big * (1.0 - u), 2, Color(RIM, 0.2 + 0.7 * u))
	for e in [e2, e1]:
		var near: float = clampf(e.p.distance_to(g.pos) / 70.0, 0.25, 1.0) if g.alive else 1.0
		var a: float = e.a * near * (0.55 if ph >= 0 else 1.0)
		if a > 0.05:
			for s in [-7.0, 7.0]: g.glow(e.p + Vector2(s, 54.0 + 2.0 * sin(g.t * 40.0)), 6.0, Color(RIM, 0.55 * a))
		_ship(e.p, e.key, a, e.flare, false)

func _draw_boss(f) -> void:
	var still: float = clampf((g.t - f.d.die) / 1.0, 0.0, 1.0) if f.dying else 0.0
	var hot: float = maxf(0.16 if g.t - f.hit_t < 0.035 else 0.0, still * still)
	var k: String = e1.key if not f.dying else "hb0_p0"
	var c := Vector2(f.x, f.y)
	if split > 0.0: _ship(c + off(f), _key(0.0), split, hot, true)
	g.glow(c + Vector2(0, -8), 20.0 + 26.0 * still, Color(1.0, 0.25, 0.5, 0.3 + 0.5 * still))
	_ship(c, k, 1.0, hot, true)
