extends RefCounted
# The held breath (Pat, Dec 22): one crafted encounter, whole: FILL on a river of pink, a SWARM forms, the world hangs, you
# THROW. The hang belongs to the swarm (Pat, 8:39 AM): it comes when the formation locks, never from the song's clock,
# and the swarm's own volley is what hangs. Any throw is the drop, at any moment. Wait too long and the six in the middle come for you.
# spawn args: [{"river": true}] ; without the river it is only the swarm and its hang.
const C := Vector2(180.0, 172.0)
const RIVER := 8.4
const HANG_MAX := 3.0
# One breath (Pat, Dec 24: "What if they hang, then lift up slowly like someone inhaling, then rush forward like someone exhaling"):
# STILL, then every bullet lifts and draws in while the rings swell like a chest, a moment at the top, then it all rushes out, the lowest
# first, and slows as it spreads. The lift is the warning, and it makes the room you need. A throw at any point is still the drop
const STILL := 0.7
const INHALE := 1.9                    # the rest of the hang is the moment at the top
const MOUTH := Vector2(180.0, -90.0)   # it is breathed out from up here, so the gaps open on the way down
const RUSH := 310.0
const DRIFT := 120.0
const SLIP := 13.0

func spawn(st, a: Array) -> void:
	var g = st.g
	var o: Dictionary = a[0] if a.size() > 0 and a[0] is Dictionary else {}
	st.hold_timeline = true
	st.pop_quiet = maxf(st.pop_quiet, 24.0)
	var s := {"t0": g.t, "go": false, "locked": false, "thrown": false, "ships": [], "br": 0.0}
	var t := 0.0
	if o.get("river", true):
		_river(st, s)
		t = RIVER + 0.4
	for r in [[0.0, 6, 46.0, 1.0], [0.8, 12, 92.0, -1.0], [1.6, 18, 138.0, 1.0]]:
		st.later(t + r[0], func(): _ring(st, s, r[1], r[2], r[3]))
	# the band thins out as the swarm forms and would come back by itself just as an unthrown hang lets go
	st.later(t, func(): if g.sfx != null: g.sfx.hush())
	# the flower opens out of the swarm's middle while the rings close round it
	for k in 11:
		st.later(t + 0.3 + k * 0.2, func():
			for i in 8: g.fire(C.x, C.y + 20.0, k * 0.1 + i * TAU / 8.0, 104.0, false, 0))
	st.later(t + 2.55, func(): _lock(st, s))

# two ferries weave down and leave a river with a lane to fly in, as in the showpiece
func _river_x(t: float) -> float:
	return 180.0 + 92.0 * sin(t * TAU / 6.4) + 26.0 * sin(t * TAU / 3.2 + 0.8)

func _river(st, s: Dictionary) -> void:
	var g = st.g
	for side in [-1.0, 1.0]:
		var f = g.new_foe(st.DIVER_KEY, 180.0 + side * 22.0, -60.0, 1100.0, 1500)
		f.banked = true
		f.boxes = [Vector3(0, 6, 15)]
		f.d = {"shot": true, "nodrop": true, "n": 0}
		f.upd = func(e, dt):
			var u: float = g.t - s.t0
			var x: float = _river_x(u) + side * 22.0
			e.bk = st.bank_idx(e, (x - e.x) / maxf(dt, 0.001), 0.02, 3, dt)
			e.x = x
			e.y = lerpf(-60.0, 64.0, minf(1.0, e.t / 0.7)) if u < RIVER else e.y - 260.0 * dt
			if e.y < -90.0: e.gone = true
			while e.d.n < int(u * 10.0):
				e.d.n += 1
				if u > RIVER or e.y < 20.0: continue
				g.fire(e.x, e.y + 16.0, PI / 2.0, 138.0, false, 1)
				g.fire(e.x + side * 11.0, e.y + 6.0, PI / 2.0, 138.0, false, 1)
				if e.d.n % 4 == 0: g.fire(e.x + side * 24.0, e.y, PI / 2.0, 138.0, false, 0)
	st.later(2.2, func(): st.sweep_line(-1.0, 6, 110.0))
	st.later(4.6, func(): st.sweep_line(1.0, 6, 110.0))
	st.later(6.6, func(): st.diver_v(180.0, 5, 0.0))

# 6, 12, 18: the same three rings as your plates
func _ring(st, s: Dictionary, n: int, r: float, way: float) -> void:
	var g = st.g
	for i in n:
		var a0 := TAU * i / n
		var f = g.new_foe(st.DIVER_KEY, 180.0 + cos(a0) * 420.0, -120.0, 16.0, 200)
		f.banked = true
		f.boxes = [Vector3(0, 0, 15)]
		f.d = {"shot": true, "nodrop": true}
		s.ships.append(f)
		f.upd = func(e, dt):
			var k := 1.0 - pow(1.0 - minf(1.0, e.t / 0.75), 3.0)
			# they close up tight as they lock: the tell that the breath is coming
			var rr: float = r * (1.0 - 0.10 * (1.0 if s.locked else 0.0) + 0.20 * s.br) + (1.0 - k) * 330.0
			e.d.r = lerpf(e.d.get("r", rr), rr, minf(1.0, dt * 14.0))
			var a: float = a0 + (g.t - s.t0) * 0.34 * way
			var q: Vector2 = C + Vector2(cos(a), sin(a)) * e.d.r - Vector2(0, 14.0 * s.br)
			e.bk = clampi(int(round(-cos(a) * 2.0)), -3, 3)
			if s.go:
				# the shape breaks: the six in the middle come down at you if you never threw, the rest scatter outward
				if n == 6 and not s.thrown: e.y += 300.0 * dt
				else:
					e.x += cos(a) * 380.0 * dt
					e.y += (sin(a) - 0.35) * 380.0 * dt
			else:
				e.x = q.x
				e.y = q.y
			if e.y > g.H + 60.0 or (s.go and (e.y < -80.0 or absf(e.x - 180.0) > 320.0)): e.gone = true

func _alive(s: Dictionary) -> Array:
	return s.ships.filter(func(f): return not (f.dead or f.gone))

# the formation locks: one volley outward from every ship still flying, and it hangs
func _lock(st, s: Dictionary) -> void:
	var g = st.g
	var up: Array = _alive(s)
	if up.size() < 8:                       # you broke the swarm before it could form: no breath, on with the stage
		s.go = true
		_leave(st, s, 0.6)
		return
	s.locked = true
	for f in up: g.fire(f.x, f.y, atan2(f.y - C.y, f.x - C.x), 150.0, false, 0)
	st.later(0.35, func():
		g.hang(HANG_MAX, func(thrown: bool):
			s.thrown = thrown
			if thrown:
				g.flash = maxf(g.flash, 0.35)
				g.shock(g.pos.x, g.pos.y, 2.4, 1.1)
				g.shake = maxf(g.shake, 0.8)
			else: _exhale(st, s)
			st.later(1.6 if thrown else 1.3, func(): s.go = true)
			_leave(st, s, 1.8), _inhale.bind(st, s)))

func _inhale(at: float, _dt: float, st, s: Dictionary) -> void:
	var u := clampf((at - STILL) / INHALE, 0.0, 1.0)
	if u <= 0.0: return
	if not s.has("air"):
		s.air = []
		for b in st.g.shots: s.air.append([b, b.y])
		s.was = 0.0
	var e := 0.5 - 0.5 * cos(PI * u)
	var d: float = e - s.was
	s.was = e
	s.br = e
	for q in s.air:                         # lower ones have further to come: the whole cloud is drawn up and in
		var b = q[0]
		b.y -= (30.0 + 0.32 * maxf(0.0, q[1])) * d
		b.x -= (b.x - 180.0) * 0.20 * d
		# the air flows round you: what rises from below slides by just outside the heart, near enough to graft, and never through it
		var o: Vector2 = Vector2(b.x, b.y) - st.g.pos
		if o.length_squared() < SLIP * SLIP:
			var side := 1.0 if o.x >= 0.0 else -1.0
			b.x = st.g.pos.x + side * sqrt(maxf(0.0, SLIP * SLIP - o.y * o.y))

func _exhale(st, s: Dictionary) -> void:
	var g = st.g
	g.shock(C.x, C.y, 1.5, 0.9)              # the air moves with it
	var low := 1.0
	for b in g.shots: low = maxf(low, b.y)
	for b in g.shots:
		var k := clampf(b.y / low, 0.0, 1.0)
		var a := (Vector2(b.x, b.y) - MOUTH).angle()
		b.vx = cos(a) * 20.0
		b.vy = sin(a) * 20.0
		b.av = 0.0
		b.acc = 0.0
		# the ones already on top of you go last and gather speed slower: a rush you can see coming, never one from inside your ring
		var near: bool = Vector2(b.x, b.y).distance_to(g.pos) < 140.0
		var w: float = 0.34 * (1.0 - k) + (0.30 if near else 0.0)
		st.later(w, func():
			b.life = maxf(b.life, 6.0)
			b.mins = 20.0
			b.maxs = RUSH * (0.80 + 0.30 * k)      # the front of the breath is the fastest, so it stretches as it comes
			b.acc = 420.0 if near else 900.0)
		st.later(w + 0.70, func():
			b.mins = DRIFT
			b.acc = -300.0)
	for i in 24:
		var u := (i + 1) / 24.0
		st.later(u * 0.7, func(): s.br = 1.0 - 1.35 * sin(u * PI * 0.5) + 0.35 * u)

# the clock runs again as soon as the swarm is gone, so the next thing arrives out of the smoke
func _leave(st, s: Dictionary, wait: float) -> void:
	st.later(wait, func():
		if _alive(s).is_empty() or st.g.t - s.t0 > 24.0: st.hold_timeline = false
		else: _leave(st, s, 0.2))
