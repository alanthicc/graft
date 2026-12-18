extends RefCounted
# Bone Warden, wave form (HTML wardenWave in 11a2-bioarmour.js + wardenUpdate in
# 11a7-bio-waves.js). A regular heavy (Pat, Dec 16): no boss ceremony, no banner,
# no white wash, no bullet cancel, no shake. Numbers are the HTML's: hp 300,
# score 8000, ty 130, 18 s life then it climbs away, arms tear off at the health
# thirds, three acts. bio_r1 art is not in godot/art yet, so the draw is a bone
# placeholder at the HTML boxes; swap in the sprite when the package lands.
# Hooks (Dec 18): tag "warden" holds the 'W' gate (stage.gd); hit_at counts the
# damage each arm takes (HTML wardenHitAt: a strike on an arm counts in full, a
# body strike off-centre a third to that side), so what you shoot is what
# breaks: an arm with 25% of the health in its own damage tears at once, and
# at the health thirds the more-shot arm goes first. after_die pays the kill.

const EYE := Vector2(-3, 30)
const MUZ := {"L": Vector2(-65, 119), "R": Vector2(65, 119)}
const STUMP := {"L": Vector2(-64, 39), "R": Vector2(64, 39)}
const ARM_BOX := {"L": Vector3(-62, 82, 16), "R": Vector3(62, 82, 16)}
const LIFE := 18.0

func spawn(st, a: Array) -> void:
	var g = st.g
	var cx: float = st.spread_x(float(a[0]) if a.size() > 0 else 180.0, 110.0)
	var f = g.new_foe("bio_r1", cx, -140.0, 300.0, 8000)
	f.big = true
	f.heavy = 1.0
	f.hold = LIFE
	f.boxes = [Vector3(-2, 18, 34), Vector3(0, -40, 38), ARM_BOX.L, ARM_BOX.R]
	f.tag = "warden"
	f.d = {"arms": {"L": true, "R": true}, "ad": {"L": 0.0, "R": 0.0}, "falls": [], "act": 0, "quiet": 0.0,
		"lock": false, "leaving": false, "cyc0": 0.0, "spin": 0.0, "spin2": 0.0,
		"sw": 0.0, "ph": 0.0, "flare": 0.0, "once": {}, "fan_n": -1, "bleed_n": -1, "dart_n": -1}
	var self_ref = self
	f.upd = func(e, dt): self_ref._update(st, e, dt, cx)
	f.drw = func(e): self_ref._draw(g, e)
	f.hit_at = func(e, hx, hy, dmg): self_ref._hit_at(e, hx, hy, dmg)
	f.after_die = func(e): self_ref._paid(st, e)

func _hit_at(e, hx: float, hy: float, dmg: float) -> void:
	if dmg <= 0.0: return
	var hit := ""
	for sd in ["L", "R"]:
		var b: Vector3 = ARM_BOX[sd]
		if e.d.arms[sd] and Vector2(hx - (e.x + b.x), hy - (e.y + b.y)).length() < b.z + 10.0: hit = sd
	if hit != "": e.d.ad[hit] += dmg
	elif absf(hx - e.x) > 10.0: e.d.ad["L" if hx < e.x else "R"] += dmg / 3.0

func _more(e) -> String:
	if e.d.arms.L and e.d.arms.R: return "R" if e.d.ad.R > e.d.ad.L else "L"
	return "L" if e.d.arms.L else "R"

# the kill payoff: fast-kill bonus, then two slow seed rings to graft (0.6 s / 1.4 s)
func _paid(st, f) -> void:
	var g = st.g
	var left: float = maxf(0.0, LIFE - f.t)
	if left > 0.5:
		g.add_score(round(left) * 1000.0)
	for ring in [[0.6, 20, 62.0, 0.0], [1.4, 24, 74.0, 0.5]]:
		var d: float = ring[0]
		var n: int = ring[1]
		var sp: float = ring[2]
		var o: float = ring[3]
		st.later(d, func():
			for q in n:
				g.fire(f.x, f.y + 20.0, PI / 2.0 + (q + o) * TAU / n, sp, false, 0))

func _arm_off(st, e, sd: String) -> void:
	e.d.arms[sd] = false
	st.g.sfx.play("bio_tear", 1.0, 0.0, 1.0, 400)
	e.boxes = e.boxes.filter(func(b): return b != ARM_BOX[sd])
	e.d.quiet = 1.2
	e.d.once = {}
	e.d.cyc0 = e.tt + 1.2
	var s := -1.0 if sd == "L" else 1.0
	e.d.falls.append({"sd": sd, "dx": 0.0, "dy": 0.0, "vx": s * 40.0, "vy": -30.0, "t": 0.0})

func _lane(st, e, src: Vector2, n: int, spd: float) -> void:
	# bioLane: paired rice straddling the aim line, 7 volleys 0.09 s apart
	var g = st.g
	var dist: float = maxf(60.0, src.distance_to(g.pos))
	var off := atan2(12.0, dist)
	var a0: float = g.aim(src.x, src.y)
	for k in n:
		st.later(k * 0.09, func():
			if e.dead or e.gone:
				return
			var p := Vector2(e.x, e.y) + EYE
			for s in [-1.0, 1.0]:
				g.fire(p.x, p.y, a0 + s * off, spd, false, 1))

func _held_breath(st, e, eye: Vector2, n: int, cycle: int) -> void:
	# stopAim: a 14-seed bloom that brakes to a hang, then re-aims at Wren at once
	var g = st.g
	var before: int = g.shots.size()
	for q in n:
		g.fire(eye.x, eye.y, PI / 2.0 + (cycle % 2) * 0.22 + q * TAU / n, 104.0, false, 0)
	var mine: Array = g.shots.slice(before)
	for step in 6:
		st.later(0.12 * (step + 1), func():
			for b in mine:
				if is_instance_valid(b):
					b.vx *= 0.55
					b.vy *= 0.55)
	st.later(0.95, func():
		for b in mine:
			if is_instance_valid(b) and g.alive:
				var a: float = atan2(g.pos.y - b.y, g.pos.x - b.x)
				b.vx = cos(a) * 132.0
				b.vy = sin(a) * 132.0)

func _update(st, e, dt: float, cx: float) -> void:
	var g = st.g
	for q in e.d.falls:
		q.t += dt
		q.vy += 420.0 * dt
		q.dx += q.vx * dt
		q.dy += q.vy * dt
	e.d.falls = e.d.falls.filter(func(q): return q.t < 1.6)
	var late: bool = e.d.act == 3
	var sway := 62.0 if late else 44.0
	var sf := 0.75 if late else 0.45
	e.bk = st.bank_idx(e, 0.0 if e.t > LIFE else cos(e.t * sf) * sway * sf * minf(1.0, e.t / 3.0), 0.10, 3, dt)
	if e.t > LIFE:
		e.d.leaving = true
		e.y -= minf(140.0, (e.t - LIFE) * 150.0) * dt
		if e.y < -180.0:
			e.gone = true
		return
	e.y += (130.0 - e.y) * minf(1.0, dt * 1.1)
	e.d.sw += (sway - e.d.sw) * minf(1.0, dt)
	e.d.ph += dt * sf
	e.x = cx + sin(e.d.ph) * e.d.sw * minf(1.0, e.t / 3.0)
	if e.y < 110.0:
		return
	if not e.d.lock:
		e.d.lock = true
		e.d.flare = 0.6
		for ring in [[0.25, 18, 72.0, 0.0], [0.5, 18, 88.0, 0.5]]:
			var d: float = ring[0]
			var n: int = ring[1]
			var sp: float = ring[2]
			var o: float = ring[3]
			st.later(d, func():
				if e.dead:
					return
				var eye := Vector2(e.x, e.y) + EYE
				for q in n:
					g.fire(eye.x, eye.y, PI / 2.0 + (q + o) * TAU / n, sp, false, 0))
		e.d.cyc0 = e.tt + 1.4
	e.d.flare = maxf(0.0, e.d.flare - dt)
	e.tt += dt
	var hf: float = e.hp / e.hp0
	for sd in ["L", "R"]:
		if e.d.arms[sd] and e.d.ad[sd] >= e.hp0 * 0.25:
			_arm_off(st, e, sd)
	if e.d.arms.L and e.d.arms.R and hf < 0.66:
		_arm_off(st, e, _more(e))
	if (e.d.arms.L or e.d.arms.R) and hf < 0.33:
		if e.d.arms.L and e.d.arms.R:
			_arm_off(st, e, _more(e))
		_arm_off(st, e, _more(e))
	e.d.act = 1 + (0 if e.d.arms.L else 1) + (0 if e.d.arms.R else 1)
	e.d.quiet -= dt
	if e.d.quiet > 0.0 or e.tt < e.d.cyc0:
		return
	if not e.d.has("em_sp"):
		e.d.em_sp = e.tt
		e.d.em_sp2 = e.tt + 0.09
	var eye := Vector2(e.x, e.y) + EYE
	var c: float = e.tt - e.d.cyc0
	if e.d.act == 1:
		var q := fmod(c, 3.2)
		var n := int(floor(c / 3.2))
		_once(e, "dl", q, 0.0, n, func(): _darts(st, e, "L"))
		_once(e, "ln", q, 0.8, n, func(): _lane(st, e, eye, 7, 118.0))
		_once(e, "dr", q, 1.6, n, func(): _darts(st, e, "R"))
		_once(e, "rg", q, 2.4, n, func(): _held_breath(st, e, eye, 14, n))
	elif e.d.act == 2:
		var keep := "L" if e.d.arms.L else "R"
		var gone := "R" if keep == "L" else "L"
		var q := fmod(c, 3.4)
		var n := int(floor(c / 3.4))
		var dir := -1.0 if n % 2 == 1 else 1.0
		if q < 2.0:
			_every(e, "em_sp", 0.14, func():
				e.d.spin += 0.24 * dir
				for k in 3:
					g.fire(eye.x, eye.y, k * TAU / 3.0 + e.d.spin, 88.0, false, 1))
		else:
			e.d.em_sp = e.tt
		if q >= 2.3 and e.d.fan_n != n:
			e.d.fan_n = n
			var m: Vector2 = Vector2(e.x, e.y) + MUZ[keep]
			var a0: float = g.aim(m.x, m.y)
			for j in range(-4, 5):
				g.fire(m.x, m.y, a0 + j * 0.14, 96.0, false, 1)
		if q >= 2.9 and e.d.bleed_n != n:
			e.d.bleed_n = n
			var m2: Vector2 = Vector2(e.x, e.y) + STUMP[gone]
			for k in 10:
				g.fire(m2.x, m2.y, PI / 2.0 + k * TAU / 10.0, 58.0, false, 0)
	else:
		var q := fmod(c, 3.2)
		var n := int(floor(c / 3.2))
		if q < 2.0:
			_every(e, "em_sp", 0.18, func():
				e.d.spin += 0.3
				for k in 3:
					g.fire(eye.x, eye.y, k * TAU / 3.0 + e.d.spin, 92.0, false, 1))
			_every(e, "em_sp2", 0.36, func():
				e.d.spin2 -= 0.38
				for k in 2:
					g.fire(eye.x, eye.y, k * PI + e.d.spin2, 66.0, false, 0))
		else:
			e.d.em_sp = e.tt
			e.d.em_sp2 = e.tt
		if q >= 2.4 and e.d.dart_n != n:
			e.d.dart_n = n
			for sd in ["L", "R"]:
				var m: Vector2 = Vector2(e.x, e.y) + STUMP[sd]
				for k in 2:
					st.later(k * 0.1, func():
						if not e.dead:
							g.fire(m.x, m.y, g.aim(m.x, m.y), 160.0, true, 3))

func _once(e, id: String, q: float, at: float, n: int, fn: Callable) -> void:
	if q >= at and e.d.once.get(id, -1) != n:
		e.d.once[id] = n
		fn.call()

func _every(e, key: String, period: float, fn: Callable) -> void:
	if e.tt >= e.d[key]:
		fn.call()
		e.d[key] += period

func _darts(st, e, sd: String) -> void:
	var g = st.g
	var m: Vector2 = Vector2(e.x, e.y) + MUZ[sd]
	for k in 5:
		st.later(k * 0.07, func():
			if not e.dead and not e.gone:
				g.fire(m.x, m.y, g.aim(m.x, m.y), 150.0, true, 3))

func _draw(g, e) -> void:
	# bone placeholder until bio_r1 lands in godot/art (see header)
	var c := Vector2(round(e.x), round(e.y))
	var bone := Color8(216, 205, 184)
	var dark := Color8(58, 50, 46)
	g.glow(c + Vector2(0, -77), 22.0 + 3.0 * sin(g.t * 9.0), Color(1.0, 0.67, 0.31, 0.35))
	g.draw_colored_polygon(PackedVector2Array([
		c + Vector2(-46, -78), c + Vector2(46, -78), c + Vector2(58, 30),
		c + Vector2(30, 96), c + Vector2(-30, 96), c + Vector2(-58, 30)]), dark)
	g.draw_colored_polygon(PackedVector2Array([
		c + Vector2(-38, -70), c + Vector2(38, -70), c + Vector2(48, 24),
		c + Vector2(24, 88), c + Vector2(-24, 88), c + Vector2(-48, 24)]), bone)
	for sd in ["L", "R"]:
		var s := -1.0 if sd == "L" else 1.0
		if e.d.arms[sd]:
			g.draw_colored_polygon(PackedVector2Array([
				c + Vector2(s * 44, 36), c + Vector2(s * 84, 44),
				c + Vector2(s * 78, 128), c + Vector2(s * 50, 122)]), bone)
		else:
			g.glow(c + STUMP[sd] + Vector2(0, 2), 12.0 + 3.0 * sin(g.t * 13.0), Color(1.0, 0.55, 0.16, 0.6))
	for q in e.d.falls:
		var s2 := -1.0 if q.sd == "L" else 1.0
		var o := Vector2(round(q.dx), round(q.dy))
		g.draw_colored_polygon(PackedVector2Array([
			c + o + Vector2(s2 * 44, 36), c + o + Vector2(s2 * 84, 44),
			c + o + Vector2(s2 * 78, 128), c + o + Vector2(s2 * 50, 122)]),
			Color(bone, clampf((1.6 - q.t) * 1.5, 0.0, 1.0)))
	var hf: float = clampf(e.hp / e.hp0, 0.0, 1.0)
	if hf < 0.8:
		g.draw_line(c + Vector2(-40, -15), c + Vector2(-18, 4), Color8(255, 150, 50), 1.0)
		g.draw_line(c + Vector2(40, -15), c + Vector2(18, 4), Color8(255, 150, 50), 1.0)
	if hf < 0.55:
		g.draw_line(c + Vector2(-14, -63), c + Vector2(-8, -31), Color8(255, 150, 50), 1.0)
		g.draw_line(c + Vector2(14, -63), c + Vector2(8, -31), Color8(255, 150, 50), 1.0)
	if e.d.act >= 2 or e.d.flare > 0.0:
		g.glow(c + EYE, 14.0 + 3.0 * sin(g.t * 14.0) + 40.0 * e.d.flare, Color(1.0, 0.6, 0.16, 0.6))
	g.glow(c + EYE, 5.0, Color(1.0, 0.85, 0.6, 0.9))
