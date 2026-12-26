extends RefCounted
# The held breath (Pat, Dec 22): one crafted encounter, whole: FILL on a river of pink, a SWARM forms, the world hangs, you
# THROW. The hang belongs to the swarm (Pat, 8:39 AM): it comes when the formation locks, never from the song's clock,
# and the swarm's own volley is what hangs. Any throw is the drop, at any moment. Wait too long and the six in the middle come for you.
# spawn args: [{"river": true}] ; without the river it is only the swarm and its hang.
const C := Vector2(180.0, 172.0)
const RIVER := 8.4
const HANG_MAX := 3.0
# One breath (Pat, Dec 24: "What if they hang, then lift up slowly like someone inhaling, then rush forward like someone exhaling"):
# STILL, then every bullet lifts and draws in while the rings swell like a chest, a moment at the top, then it is all shot at you, the lowest
# first. The lift is the warning, and it makes the room you need. A throw at any point is still the drop
const STILL := 0.7
const INHALE := 1.9                    # the rest of the hang is the moment at the top
const RUSH := 640.0                    # twice what it was, and it no longer slows as it spreads
const VOLLEYS := 5
const VOLLEY_GAP := 0.17
const WIDTH := 0.95                    # how wide the cloud still is when it reaches you
const SLIP := 13.0
# THE ONE DESPERATE ESCAPE (Pat, Dec 25, said yes to the stage's rhythm: a held breath, overwhelming fire, one desperate escape, then near
# silence). It is this one. While the swarm locks, two ropes of seeds run down from its middle and close round wherever you are; then the
# whole sky stops, and the rope draws in. The rope is pink: fly its edge and you load up. Your throw breaks everything on the screen, and
# after it there is nothing: no ships, no bullets, no song, until he comes. The rope leaves a door underneath, for whoever will not throw
const ROPE_N := 21                     # seeds a side
const ROPE_R := 104.0
const ROPE_IN := 66.0                  # how close it has drawn by the end of the hang
const ROPE_T := 1.75                   # s to close
const ROPE_DOOR := 0.36                # half the gap underneath, rad
const BREAK_ALL := 18                  # plates in hand that break the whole sky; fewer reach less far
const BREAK_T := 0.55
const STILLNESS := 2.8                 # s from the throw to his warning

func spawn(st, a: Array) -> void:
	var g = st.g
	var o: Dictionary = a[0] if a.size() > 0 and a[0] is Dictionary else {}
	st.hold_timeline = true
	st.pop_quiet = maxf(st.pop_quiet, 24.0)
	var s := {"t0": g.t, "go": false, "locked": false, "thrown": false, "ships": [], "br": 0.0, "rope": [], "rt": 0.0, "R": ROPE_R, "P": Vector2.ZERO, "cut": false, "hung": -1.0}
	var t := 0.0
	if o.get("river", true):
		_river(st, s)
		t = RIVER + 0.4
	for r in [[0.0, 6, 46.0, 1.0], [0.8, 12, 92.0, -1.0], [1.6, 18, 138.0, 1.0]]:
		st.later(t + r[0], func(): _ring(st, s, r[1], r[2], r[3]))
	# the band thins out as the swarm forms and would come back by itself just as an unthrown hang lets go
	st.later(t, func(): if g.sfx != null: g.sfx.hush())
	# the flower opens out of the swarm's middle while the rings close round it
	for k in 13:
		st.later(t + 0.2 + k * 0.18, func():
			for i in 14: g.fire(C.x, C.y + 20.0, k * 0.075 + i * TAU / 14.0, 108.0, false, 0))
	st.later(t + 2.55 - ROPE_T, func(): _rope(st, s))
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
		var f = g.new_foe(st.DIVER_KEY, 180.0 + cos(a0) * 420.0, -120.0, 22.0, 200)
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
				if n == 6 and not s.thrown:
					# the six come in behind it, straight for you, and gather speed all the way
					if not e.d.has("run"):
						e.d.run = (g.pos + Vector2(cos(a) * 46.0, 0.0) - Vector2(e.x, e.y)).normalized()
						e.d.v = 160.0
					e.d.v = minf(620.0, e.d.v + 900.0 * dt)
					e.x += e.d.run.x * e.d.v * dt
					e.y += maxf(0.35, e.d.run.y) * e.d.v * dt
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
	for f in up:
		for r in 3: g.fire(f.x, f.y, atan2(f.y - C.y, f.x - C.x), 176.0 - 46.0 * r, false, 0)
	st.later(0.35, func():
		s.hung = g.t
		g.radio.say("breath")
		g.hang(HANG_MAX, func(thrown: bool):
			s.thrown = thrown
			s.cut = true
			g.radio.cut()
			if thrown:
				g.shock(g.pos.x, g.pos.y, 3.2, 1.3)
				g.shake = maxf(g.shake, 0.8)
				g.hush_song = true
				_break(st, s, clampf(float(g.plate_count()) / BREAK_ALL, 0.0, 1.0))
			else: _exhale(st, s)
			st.later(0.9 if thrown else 1.3, func(): s.go = true)
			_leave(st, s, STILLNESS if thrown else 1.8), _inhale.bind(st, s)))

# the rope: every seed of it leaves the swarm at once and runs along the same line, down to the top of the circle and round one side of it,
# each to its own place, so it is drawn by its two running ends. It follows you until it has nearly closed
func _rope(st, s: Dictionary) -> void:
	var g = st.g
	if s.go or _alive(s).size() < 8: return
	s.P = _hold_at(g)
	for sd in [-1.0, 1.0]:
		for j in ROPE_N:
			var b = g.fire(C.x, C.y + 20.0, PI / 2.0, 100.0, false, 0)
			if b == null: continue
			b.wait = 0.0
			b.vx = 0.0
			b.vy = 0.0
			b.life = 14.0
			b.tag = "rope"
			s.rope.append([b, sd, (j + 0.5) / ROPE_N])
	var h = g.new_foe("bio_dv_k", C.x, -300.0, 1.0, 0)      # nothing you can see or hit: the hand that moves the rope
	h.touch = false
	h.invuln = true
	h.boxes = []
	h.draw_kind = "none"
	h.upd = func(q, dt): _rope_step(g, s, q, dt)

func _hold_at(g) -> Vector2: return Vector2(clampf(g.pos.x, -40.0, 400.0), clampf(g.pos.y, 250.0, 556.0))

func _rope_step(g, s: Dictionary, q, dt: float) -> void:
	if s.cut or s.go or not g.alive:
		# the rope is let go: each seed flies on the way it was running, off and away from the middle
		if not s.has("loose"):
			s.loose = true
			for o in s.rope:
				var b = o[0]
				var out: Vector2 = (Vector2(b.x, b.y) - s.P).normalized()
				var v: Vector2 = (Vector2(-out.y, out.x) * -o[1] + out * 0.8).normalized() * 130.0
				b.vx = v.x
				b.vy = v.y
				b.life = 6.0
		q.gone = true
		return
	s.rt += dt
	var u := clampf(s.rt / ROPE_T, 0.0, 1.0)
	if u < 0.8: s.P = s.P.lerp(_hold_at(g), minf(1.0, dt * 6.0))
	elif s.hung >= 0.0: s.P = s.P.lerp(_hold_at(g), minf(1.0, dt * 1.1))      # it closes on you, not on where you were
	if s.hung >= 0.0: s.R = lerpf(ROPE_R, ROPE_IN, smoothstep(0.3, HANG_MAX, g.t - s.hung))
	var from := Vector2(C.x, C.y + 20.0)
	var top: Vector2 = s.P - Vector2(0.0, s.R)
	var lead := from.distance_to(top)
	var arc: float = (PI - ROPE_DOOR) * s.R
	var run := 1.0 - pow(1.0 - u, 1.7)
	for o in s.rope:
		var d: float = run * (lead + o[2] * arc)
		var p: Vector2
		if d < lead: p = from.lerp(top, d / maxf(1.0, lead)) + Vector2(o[1] * 9.0 * (1.0 - d / maxf(1.0, lead)), 0.0)
		else:
			var a: float = -PI / 2.0 + o[1] * (d - lead) / s.R
			p = s.P + Vector2(cos(a), sin(a)) * s.R
		var b = o[0]                       # its true speed too, so what flies the test runs can see it coming
		if o.size() > 3: b.vx = (p.x - o[3].x) / maxf(dt, 0.001) / maxf(0.05, g.shot_speed())
		if o.size() > 3: b.vy = (p.y - o[3].y) / maxf(dt, 0.001) / maxf(0.05, g.shot_speed())
		if o.size() > 3: o[3] = p
		else: o.append(p)
		b.x = p.x
		b.y = p.y

# the throw breaks it: a white moment, and a front runs out from you that takes every hanging bullet and the ships after them
func _break(st, s: Dictionary, k: float) -> void:
	var g = st.g
	var from: Vector2 = g.pos
	var far := lerpf(190.0, 780.0, k)
	g.flash = maxf(g.flash, 0.45 + 0.4 * k)
	st.later(0.01, func():
		var hv = g.one_hv                  # this throw's own count: it all belongs to one Chain
		if hv == null: return
		hv.left += 1
		for i in 12:
			st.later(BREAK_T * i / 11.0, func():
				var r := lerpf(60.0, far, i / 11.0)
				g._halo_sweep(from.x, from.y, r, hv)
				g._hv = hv
				for f in s.ships:
					if not f.dead and not f.gone and Vector2(f.x, f.y).distance_to(from) < r: g.damage(f, 999.0)
				g._hv = null
				if i == 11: hv.left -= 1))

func _inhale(at: float, _dt: float, st, s: Dictionary) -> void:
	var u := clampf((at - STILL) / INHALE, 0.0, 1.0)
	if u <= 0.0: return
	if not s.has("air"):
		s.air = []
		for b in st.g.shots:
			if b.tag != "rope": s.air.append([b, b.y])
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
	# It is SHOT at you (Pat, Dec 26: "much faster instead of just falling down at you"): the whole cloud goes off in five volleys, the
	# lowest first, each aimed at where you are as it leaves. Its columns stay as wide apart as they hung, so the gaps come with it
	var air: Array = g.shots.filter(func(b): return b.tag != "rope")
	air.sort_custom(func(a, b): return a.y > b.y)
	for i in air.size():
		var b = air[i]
		var volley := i * VOLLEYS / maxi(1, air.size())
		b.vx = 0.0
		b.vy = 0.0
		b.av = 0.0
		b.acc = 0.0
		b.wait = 0.0
		st.later(0.10 + volley * VOLLEY_GAP, func():
			var to := Vector2(g.pos.x + (b.x - 180.0) * WIDTH, maxf(g.pos.y, b.y + 90.0))
			var a := (to - Vector2(b.x, b.y)).angle()
			# one that hangs right on top of you gathers its speed slower: a shot you can see coming, never one from inside your ring
			var near: bool = Vector2(b.x, b.y).distance_to(g.pos) < 140.0
			b.look = 1                       # a seed no longer: a dart, pointing the way it flies
			b.vx = cos(a) * 60.0
			b.vy = sin(a) * 60.0
			b.life = maxf(b.life, 5.0)
			b.mins = 60.0
			b.maxs = RUSH * (0.7 if near else 1.0)
			b.acc = 700.0 if near else 2600.0)
	for v in VOLLEYS: st.later(0.10 + v * VOLLEY_GAP, func(): g.sfx.play("bio_snap_big", 0.5, 0.03, 1.15 + 0.05 * v))
	for i in 24:
		var u := (i + 1) / 24.0
		st.later(u * 0.7, func(): s.br = 1.0 - 1.35 * sin(u * PI * 0.5) + 0.35 * u)

# the clock runs again as soon as the swarm is gone, so the next thing arrives out of the smoke
func _leave(st, s: Dictionary, wait: float) -> void:
	st.later(wait, func():
		if _alive(s).is_empty() or st.g.t - s.t0 > 24.0: st.hold_timeline = false
		else: _leave(st, s, 0.2))
