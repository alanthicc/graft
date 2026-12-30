extends RefCounted
# Bone Warden, wave form (HTML wardenWave in 11a2-bioarmour.js + wardenUpdate in
# 11a7-bio-waves.js). A regular heavy (Pat, Dec 16): no boss ceremony, no banner,
# no white wash, no bullet cancel, no shake. Numbers are the HTML's: hp 300,
# score 8000, ty 130, 18 s life then it climbs away, arms tear off at the health
# thirds, three acts. Drawn with the HTML's bio_r1 bank frames (k0..k6) until the
# Kagura-standard package lands.
# Hooks (Dec 18): tag "warden" holds the 'W' gate (stage.gd); hit_at counts the
# damage each arm takes (HTML wardenHitAt: a strike on an arm counts in full, a
# body strike off-centre a third to that side), so what you shoot is what
# breaks: an arm with 25% of the health in its own damage tears at once, and
# at the health thirds the more-shot arm goes first. after_die pays the kill.

const EYE := Vector2(-3, 21)          # art (86, 137) in bio_r1 (178 x 232), as the HTML bioAt
const MUZ := {"L": Vector2(-67, 110), "R": Vector2(63, 110)}
const STUMP := {"L": Vector2(-65, 30), "R": Vector2(64, 30)}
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
	st.sweep_line(-1.0, 7, 200.0)
	st.later(1.5, func(): st.sweep_line(1.0, 7, 235.0))
	for sd in ["L", "R"]:
		var b: Vector3 = ARM_BOX[sd]
		g.mark(func(): return {"x": f.x + b.x, "y": f.y + b.y, "r": minf(b.z, 26.0),
			"live": f.d.arms[sd] and not f.dead and not f.dying and not f.gone, "broke": not f.d.arms[sd],
			"hit": false, "ready": not f.invuln and (f.d.lock or f.t > 2.5)}, 0.3)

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

# the kill payoff: two slow seed rings to graft (0.6 s / 1.4 s). No hidden fast-kill bonus (Pat, Dec 28)
func _paid(st, f) -> void:
	var g = st.g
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
	if not e.d.arms.L and not e.d.arms.R and st.g.menus != null and st.g.menus.bounties != null:
		st.g.menus.bounties.note_warden_arms(st.g, e.t)   # DISARMED: both arms off, seconds since it came on (HTML e.t)
	st.g.sfx.play("bio_tear", 1.0, 0.0, 1.0, 400)
	st.g.sfx.play("sx_big_enemy", 0.9, 0.06, 1.1, 70)   # the arm blows off with a blast too (Pat's notes, Dec 18)
	e.boxes = e.boxes.filter(func(b): return b != ARM_BOX[sd])
	e.d.quiet = 1.2
	e.d.once = {}
	e.d.cyc0 = e.tt + 1.2
	var s := -1.0 if sd == "L" else 1.0
	e.d.falls.append({"sd": sd, "dx": 0.0, "dy": 0.0, "vx": s * 40.0, "vy": -30.0, "t": 0.0, "k": "bio_r1_k%d" % (3 + int(e.bk))})

# THE RED LADDER (reds pass, Dec 30): the whole number on screen, asked as each volley leaves (1 while you blink back in): x1 to x6
# are steps 1 to 6, and the climb adds one for every two (x8, x10, x12: 7, 8, 9), as the storms do (gunshipStorm.gd ladder).
# Each step up a little more of its hand is red; at x1 it fights as it did
func _lad(g) -> int: return 1 if g.mercy_t > 0.0 else g.whole_step() + clampi(int(g.dare / 2.0 + 0.0001), 0, 3)

func _red(g, x: float, y: float, a: float, spd: float) -> void:
	if g.stage != null and not g.stage.in_view_x(x):      # never a red from off screen: then it stays pink
		g.fire(x, y, a, spd, false, 1)
		return
	var b = g.fire(x, y, a, spd, true, 30)
	if b != null: b.face = a

func _lane(st, e, src: Vector2, n: int, spd: float) -> void:
	# bioLane: paired rice straddling the aim line, 7 volleys 0.09 s apart
	var g = st.g
	var dist: float = maxf(60.0, src.distance_to(g.pos))
	var off := atan2(12.0, dist)
	var a0: float = g.aim(src.x, src.y)
	# from x4 the middle of the lane comes red, a volley more each step (four at most): step out of it, graze the pink head and tail
	var reds: int = clampi(_lad(g) - 3, 0, 4)
	for k in n:
		var red: bool = absf(k - (n - 1) / 2.0) < reds / 2.0
		st.later(k * 0.09, func():
			if e.dead or e.gone:
				return
			var p := Vector2(e.x, e.y) + EYE
			for s in [-1.0, 1.0]:
				if red: _red(g, p.x, p.y, a0 + s * off, spd)
				else: g.fire(p.x, p.y, a0 + s * off, spd, false, 1))

func _held_breath(st, e, eye: Vector2, n: int, cycle: int) -> void:
	# stopAim: a 14-seed bloom that brakes to a hang, then re-aims at Wren at once
	var g = st.g
	var before: int = g.shots.size()
	var reds: int = clampi(_lad(g) - 3, 0, n / 2)      # from x4 red blades in the bloom, one more each step, every other one at most
	for q in n:
		var a: float = PI / 2.0 + (cycle % 2) * 0.22 + q * TAU / n
		if reds > 0 and posmod(q * reds, n) < reds: _red(g, eye.x, eye.y, a, 104.0)
		else: g.fire(eye.x, eye.y, a, 104.0, false, 0)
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
	# Pat, Dec 23, playing: "Few seconds of nothing happening before the Warden". He drifted in for 2.4 s, then waited 1.4 more. Now
	# he drops in, speaks at once, and a swarm crosses under him
	e.y += (130.0 - e.y) * minf(1.0, dt * 3.4)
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
		e.d.cyc0 = e.tt + 0.4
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
				var reds: int = 0 if _lad(g) < 3 else (1 if _lad(g) < 8 else 2)      # one arm red from x3, two from x10
				for k in 3:
					if k < reds: _red(g, eye.x, eye.y, k * TAU / 3.0 + e.d.spin, 88.0)
					else: g.fire(eye.x, eye.y, k * TAU / 3.0 + e.d.spin, 88.0, false, 1))
		else:
			e.d.em_sp = e.tt
		if q >= 2.3 and e.d.fan_n != n:
			e.d.fan_n = n
			var m: Vector2 = Vector2(e.x, e.y) + MUZ[keep]
			var a0: float = g.aim(m.x, m.y)
			var L: int = _lad(g)
			var edge: int = 5 if L < 2 else (4 if L < 5 else (3 if L < 8 else 2))      # the fan's edges red from x2, closing in at x5 and x10
			for j in range(-4, 5):
				if absi(j) >= edge: _red(g, m.x, m.y, a0 + j * 0.14, 96.0)
				else: g.fire(m.x, m.y, a0 + j * 0.14, 96.0, false, 1)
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
				var reds: int = 0 if _lad(g) < 4 else (1 if _lad(g) < 9 else 2)      # one arm red from x4, two at x12
				for k in 3:
					if k < reds: _red(g, eye.x, eye.y, k * TAU / 3.0 + e.d.spin, 92.0)
					else: g.fire(eye.x, eye.y, k * TAU / 3.0 + e.d.spin, 92.0, false, 1))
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

# bio_r1 bank frames (178 x 233 art px), drawn as the HTML wardenDraw: a torn arm is cut out of the frame and falls
# away as the same pixels moved whole (no rotation); seams open in glowing cracks as it is hurt
const W := 178.0
const H := 233.0
const ART_ARM := {"L": Rect2(0, 143, 45, 92), "R": Rect2(133, 143, 45, 92)}
const SEAMS := [[0.8, [[38, 92], [45, 97], [52, 98], [58, 105], [64, 111]]], [0.8, [[139, 92], [132, 97], [125, 98], [119, 105], [113, 111]]],
	[0.55, [[70, 44], [74, 52], [71, 60], [76, 68], [74, 76]]], [0.55, [[107, 44], [103, 52], [106, 60], [101, 68], [103, 76]]],
	[0.55, [[56, 150], [62, 157], [66, 166], [63, 176]]], [0.55, [[121, 150], [115, 157], [111, 166], [114, 176]]],
	[0.3, [[73, 120], [69, 128], [71, 138], [77, 147]]], [0.3, [[104, 120], [108, 128], [106, 138], [100, 147]]],
	[0.3, [[30, 108], [22, 116], [14, 121]]], [0.3, [[147, 108], [155, 116], [163, 121]]]]

func _rect_pts(r: Rect2) -> Array:
	return [[r.position.x, r.position.y], [r.end.x, r.position.y], [r.end.x, r.end.y], [r.position.x, r.end.y]]

func _draw(g, e) -> void:
	var c := Vector2(round(e.x), round(e.y))
	var tl := Vector2(round(c.x - W / 2.0), round(c.y - H / 2.0))
	var k := "bio_r1_k%d" % (3 + int(e.bk))
	# the engine wash behind its crest, flaring as it withdraws
	g.glow(tl + Vector2(87, 30), (34.0 if e.d.leaving else 22.0) + 3.0 * sin(g.t * 9.0), Color(1.0, 0.67, 0.31, 0.55 if e.d.leaving else 0.35))
	var gl := Color(1, 1, 1, clampf(0.8 + 0.5 * sin(e.t * 4.0), 0.0, 1.0))
	if e.d.arms.L and e.d.arms.R:
		g._spr(k, c)
		g._spr(k + "_glow", c, 1.0, gl)
	else:
		var x0 := 0.0 if e.d.arms.L else 45.0
		var x1 := W if e.d.arms.R else 133.0
		for kk in [[k, Color.WHITE], [k + "_glow", gl]]:
			g.spr_poly(kk[0], c, _rect_pts(Rect2(0, 0, W, 143)), Vector2.ZERO, kk[1])
			g.spr_poly(kk[0], c, _rect_pts(Rect2(x0, 143, x1 - x0, H - 143)), Vector2.ZERO, kk[1])
	for q in e.d.falls:
		g.spr_poly(q.get("k", k), c, _rect_pts(ART_ARM[q.sd]), Vector2(q.dx, q.dy), Color(1, 1, 1, clampf((1.6 - q.t) * 1.5, 0.0, 1.0)))
	# seams, opened as it is hurt
	var hf: float = clampf(e.hp / e.hp0, 0.0, 1.0)
	for sm in SEAMS:
		if hf >= sm[0]: continue
		var kk2: float = minf(1.0, (sm[0] - hf) / 0.12)
		var pts: Array = sm[1]
		var pulse := 0.75 + 0.25 * sin(g.t * 6.0 + pts[0][0])
		for i in range(1, pts.size()):
			var a := tl + Vector2(pts[i - 1][0], pts[i - 1][1])
			var b := tl + Vector2(pts[i][0], pts[i][1])
			g.draw_line(a, b, Color(Color8(26, 4, 6), 0.8 * kk2), 2.0)
			g.draw_line(a, b, Color(1.0, 0.85, 0.54, 0.6 * kk2 * pulse), 1.0)
		for p in pts: g.glow(tl + Vector2(p[0] + 0.5, p[1] + 0.5), 4.0, Color(1.0, 0.59, 0.2, 0.3 * kk2 * pulse))
	for sd in ["L", "R"]:
		if not e.d.arms[sd]:
			g.glow(c + STUMP[sd] + Vector2(0, 2), 12.0 + 3.0 * sin(g.t * 13.0), Color(1.0, 0.55, 0.16, 0.6))
			g.glow(c + STUMP[sd] + Vector2(0, 2), 4.0, Color(1.0, 0.88, 0.67, 0.8))
	if e.d.act >= 2 or e.d.flare > 0.0:
		g.glow(c + EYE, 14.0 + 3.0 * sin(g.t * 14.0) + 40.0 * e.d.flare, Color(1.0, 0.6, 0.16, 0.55 + 0.4 * minf(1.0, e.d.flare * 2.0)))
