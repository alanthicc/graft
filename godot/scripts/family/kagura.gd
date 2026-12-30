extends RefCounted
# Kagura: Codex's rigged hull (issue #15), a one-off first-half heavy in place of the first split shell (Pat, Dec 18:
# "a unique 1st half enemy with more hit points and bullet patterns"; it no longer opens like the shell). It sinks in,
# dwells at authored anchors and transits between phrases (note 30), and fights in three acts by health, each
# with its own pattern; the two belled chains swing and are guns.
# The look is the rig: a banking atlas of 21 pre-rendered poses (-30..+30 deg) with two cloth strips and two belled
# chains on sockets, a 9-node rope each. Port of the HTML rigStep / rigDraw (src/game/09e-rig.js, Modern look at
# 1 art px = 1 game unit); the rope runs on a fixed 60 Hz step with the same constants Codex tuned in the lab.

const STEP := 1.0 / 60.0
const HP := 180.0
const LIFE := 24.0          # then it climbs away (stage.gd gate "K" holds the next wave up to 8 s of it)
# points on the 1.5x whole hull at the source's proportions (198 x 210, pivot 99, 105)
const MUZ := Vector2(-6, 92)        # hull art (93, 197)
const CROWN := Vector2(-6, -29)     # (93, 76)
const DARTS := [Vector2(-54, -80), Vector2(52, -80)]   # (45, 25), (151, 25)

func spawn(st, a: Array) -> void:
	var g = st.g
	var o: Dictionary = a[1] if a.size() > 1 else {}
	var cx: float = st.spread_x(float(a[0]) if a.size() > 0 else 180.0, 80.0)
	var f = g.new_foe("bio_r5", cx, -120.0, o.get("hp", HP), 6000)
	f.big = true
	f.heavy = 1.0
	f.hold = LIFE
	f.tag = "kagura"
	f.boxes = [Vector3(0, 0, 54), Vector3(0, 52, 26), Vector3(-63, -8, 30), Vector3(63, -8, 30)]
	f.draw_kind = ""
	var ty: float = o.get("ty", 120.0)
	var R: Dictionary = _rig(g)
	var s := {"x": f.x, "y": f.y, "vx": 0.0, "vy": 0.0, "bank": 0.0, "hp": f.hp, "pose": 10, "chains": [], "acc": 0.0}
	f.d = {"rig": s, "op": 0.0, "act": 1, "quiet": 0.0, "spin": 0.0, "sweep": 0.0, "n": {},
		"anch_from": Vector2(cx, ty), "anch_to": Vector2(cx, ty), "anch_key": -1, "anch_next": 1}
	f.upd = func(e, dt):
		_update(st, R, e, dt, cx, ty)
		s.acc += dt
		while s.acc >= STEP:
			s.acc -= STEP
			_step(R, s, e)
	f.drw = func(e): _draw(g, R, s, e)

func _bell(R: Dictionary, e, i: int) -> Vector2:
	# the tip of chain i (2 left, 3 right): its bell swings, and it fires from there
	var s: Dictionary = e.d.rig
	if s.chains.size() <= i: return Vector2(e.x + (-30.0 if i == 2 else 30.0), e.y + 40.0)
	var p: Array = s.chains[i][s.chains[i].size() - 1]
	return Vector2(roundf(e.x) + p[0], roundf(e.y) + p[1])

# THE RED LADDER (reds pass, Dec 30): the whole number on screen, asked as each volley leaves (1 while you blink back in): x1 to x6
# are steps 1 to 6, and the climb adds one for every two (x8, x10, x12: 7, 8, 9), as the storms do (gunshipStorm.gd ladder).
# Each step up a little more of her hand is red; at x1 she fights as she did
func _lad(g) -> int: return 1 if g.mercy_t > 0.0 else g.whole_step() + clampi(int(g.dare / 2.0 + 0.0001), 0, 3)

func _red(g, x: float, y: float, a: float, spd: float) -> void:
	if g.stage != null and not g.stage.in_view_x(x):      # never a red from off screen: then it stays pink
		g.fire(x, y, a, spd, false, 1)
		return
	var b = g.fire(x, y, a, spd, true, 30)
	if b != null: b.face = a

# the gate's gap with red posts either side, one more a side each two steps from x2: go through the middle, graze the pink beyond
func _gate(g, p: Vector2, gap: float, spd: float) -> void:
	var posts: int = clampi(_lad(g) / 2, 0, 3)
	for j in range(-6, 7):
		var a := j * 0.15
		var d := absf(a - gap)
		if d < 0.2: continue
		if d < 0.2 + 0.15 * posts: _red(g, p.x, p.y, PI / 2.0 + a, spd)
		else: g.fire(p.x, p.y, PI / 2.0 + a, spd, false, 1)

func _once(e, id: String, q: float, at: float, n: int, fn: Callable) -> void:
	if q >= at and e.d.n.get(id, -1) != n:
		e.d.n[id] = n
		fn.call()

func _update(st, R: Dictionary, e, dt: float, cx: float, ty: float) -> void:
	var g = st.g
	if e.t >= LIFE:
		e.d["leaving"] = true
		e.y -= minf(260.0, (e.t - LIFE) * 300.0) * dt
		if e.y < -140.0: e.gone = true
		return
	# acts by health; between acts it rests a moment and its shoulders vent
	var hf: float = e.hp / e.hp0
	var act := 1 if hf > 0.66 else (2 if hf > 0.33 else 3)
	if act != e.d.act:
		e.d.act = act
		e.d.quiet = 1.1
		e.d.n = {}
		e.tt = 0.0
		e.d.anch_from = Vector2(e.x, e.y)   # hold wherever she is through the vent; no snap to the old anchor
		e.d.anch_to = Vector2(e.x, e.y)
		e.d.anch_key = -1
		for key in e.d.keys():
			if str(key).begins_with("em_"): e.d.erase(key)
		for sx in [-38.0, 38.0]: g.explode(e.x + sx, e.y - 6.0, 0.5)
	var apos := _anchor_pos(e, cx, ty, act)
	e.x = apos.x
	e.y += minf(380.0 * dt, (apos.y - e.y) * minf(1.0, dt * 2.5))   # the sink-in, then a soft settle onto the anchor's height
	if e.y < ty - 24.0: return
	if e.d.quiet > 0.0:
		e.d.quiet -= dt
		return
	e.tt += dt
	var m := Vector2(e.x, e.y)
	if act == 1:   # 3.0 s: twin rice spirals and the sliding-gap gate on alternate cycles, the bells' fans, a crown ring
		var q := fmod(e.tt, 3.0)
		var n := int(e.tt / 3.0)
		if q < 1.4 and n % 2 == 0:
			st.every(e, "k1", 0.12, 0.0, func():
				e.d.spin += 0.23
				for s in [1.0, -1.0]:
					for k in 2: g.fire(m.x + MUZ.x, m.y + MUZ.y, PI / 2.0 + s * e.d.spin + k * PI, 88.0, false, 1))
		elif q < 1.4:
			# note 30: the B6 gate starts here, not in act 2 — Pat killed her before act 2's gate ever showed.
			# Same read as act 2's (rows of rice, one gap sliding across), a touch slower and sparser for act 1.
			st.every(e, "k1g", 0.34, 0.0, func():
				var gap: float = lerpf(-0.7, 0.7, q / 1.4) * (1.0 if n % 4 == 1 else -1.0)
				_gate(g, m + MUZ, gap, 106.0))
		else:
			e.d["em_k1"] = e.tt
			e.d["em_k1g"] = e.tt
		_once(e, "bell", q, 1.8, n, func():
			for i in [2, 3]:
				var b := _bell(R, e, i)
				var a0: float = g.aim(b.x, b.y)
				for j in 3:
					var rd: bool = st.sour(j, 3)      # Fever
					g.fire(b.x, b.y, a0 + (j - 1) * 0.16, 104.0, rd, 3 if rd else 0))
		_once(e, "ring", q, 2.4, n, func():
			var reds: int = clampi(_lad(g) - 2, 0, 7)      # from x3 red blades in the crown ring, one more each step, every other one at most
			for k in 14:
				var a: float = PI / 2.0 + (k + (n % 2) * 0.5) * TAU / 14.0
				if reds > 0 and posmod(k * reds, 14) < reds: _red(g, m.x + CROWN.x, m.y + CROWN.y, a, 62.0)
				else: g.fire(m.x + CROWN.x, m.y + CROWN.y, a, 62.0, false, 0))
	elif act == 2:   # 3.2 s: a weaving rice curtain swept side to side, red darts, a seed ring from each bell
		var q := fmod(e.tt, 3.2)
		var n := int(e.tt / 3.2)
		if q < 1.7 and n % 2 == 0:
			st.every(e, "k2", 0.07, 0.0, func():
				e.d.sweep += 0.07
				var w := sin(e.d.sweep * 3.2) * 0.95
				# from x3 the left-hand stream runs red in stretches that lengthen each step: ride the right one
				var c: int = int(e.d.sweep / 0.07 + 0.5)
				var run: int = mini(2 * (_lad(g) - 2), 9)
				for s in [1.0, -1.0]:
					if s < 0.0 and run > 0 and posmod(c, 14) < run: _red(g, m.x + MUZ.x, m.y + MUZ.y, PI / 2.0 + s * w, 104.0)
					else: g.fire(m.x + MUZ.x, m.y + MUZ.y, PI / 2.0 + s * w, 104.0, false, 1))
		elif q < 1.7:
			# the middle register (consensus B6, Dec 19), every other cycle in place of the weaving curtain: a gate.
			# Rows of rice fanned across the lane with one gap that slides from one side to the other, so the
			# question is "where is the way through", read at a glance and answered by moving, not by density.
			st.every(e, "k2g", 0.3, 0.0, func():
				var gap: float = lerpf(-0.75, 0.75, q / 1.7) * (1.0 if n % 4 == 1 else -1.0)
				_gate(g, m + MUZ, gap, 112.0))
		else:
			e.d["em_k2"] = e.tt
			e.d["em_k2g"] = e.tt
		_once(e, "dart", q, 2.0, n, func():
			for dp in DARTS:
				var p: Vector2 = m + dp
				for k in 2:
					st.later(k * 0.1, func():
						if not e.dead: g.fire(p.x, p.y, g.aim(p.x, p.y), 210.0, true, 3)))
		_once(e, "bells", q, 2.6, n, func():
			for i in [2, 3]:
				var b := _bell(R, e, i)
				var reds: int = 0 if _lad(g) < 4 else (2 if _lad(g) < 7 else 4)      # red in the bells' rings from x4, every other seed from x8
				for k in 8:
					var a: float = PI / 2.0 + (k + 0.5 * (i - 2)) * TAU / 8.0
					if reds > 0 and posmod(k * reds, 8) < reds: _red(g, b.x, b.y, a, 70.0)
					else: g.fire(b.x, b.y, a, 70.0, false, 0))
	else:   # 2.6 s: a fast three-arm spiral with seed bursts, then both bells fire five-way fans
		var q := fmod(e.tt, 2.6)
		var n := int(e.tt / 2.6)
		if q < 1.8:
			st.every(e, "k3", 0.1, 0.0, func():
				e.d.spin += 0.29
				var L: int = _lad(g)
				var reds: int = 0 if L < 3 else (1 if L < 8 else 2)      # one arm red from x3, two from x10: slip the red arm, ride the pink
				for k in 3:
					if k < reds: _red(g, m.x + MUZ.x, m.y + MUZ.y, k * TAU / 3.0 + e.d.spin, 96.0)
					else: g.fire(m.x + MUZ.x, m.y + MUZ.y, k * TAU / 3.0 + e.d.spin, 96.0, false, 1))
			st.every(e, "k3b", 0.6, 0.3, func():
				var every: int = 0 if _lad(g) < 5 else 3      # from x5 every third seed of the burst is red
				for k in 12:
					var a: float = (k + 0.5) * TAU / 12.0 - e.d.spin
					if every > 0 and k % every == 0: _red(g, m.x + CROWN.x, m.y + CROWN.y, a, 66.0)
					else: g.fire(m.x + CROWN.x, m.y + CROWN.y, a, 66.0, false, 0))
		else:
			e.d["em_k3"] = e.tt
			e.d["em_k3b"] = e.tt + 0.3
		_once(e, "fan", q, 2.1, n, func():
			for i in [2, 3]:
				var b := _bell(R, e, i)
				var a0: float = g.aim(b.x, b.y)
				for j in 5:
					var rd: bool = st.sour(j, 5)      # Fever
					g.fire(b.x, b.y, a0 + (j - 2) * 0.13, 112.0, rd, 3 if rd else 1))

static func smooth(u: float) -> float:
	return 0.0 if u <= 0.0 else (1.0 if u >= 1.0 else u * u * (3.0 - 2.0 * u))

# Pat note 30: no sine weave ("stays still and waits to be shot" — the weave read as stillness). She dwells at an
# authored anchor through each act's main phrase, leans toward the next in the cycle's tail, and transits across
# the last 0.9 s, settling as the next cycle opens; the rig's bank follows the transit, level on the dwell. The
# token events (bells, ring, fan) still fire in the tail, from a hull visibly on the move. Stateful from/to, so
# an act change mid-transit holds position (above) instead of jumping. Anchor steps stay under ~80 px, so the
# transit peaks near 130 px/s: weighty, not a slide. Act 3 presses lower and wider.
func _anchor_pos(e, cx: float, ty: float, act: int) -> Vector2:
	var per: float = [3.0, 3.2, 2.6][act - 1]
	var seqs := {1: [Vector2(0, 0), Vector2(-44, 8), Vector2(32, 0), Vector2(-32, 12), Vector2(44, 4)],
		2: [Vector2(-38, 6), Vector2(38, 6), Vector2(0, 16), Vector2(-44, 0), Vector2(20, 10)],
		3: [Vector2(0, 18), Vector2(-40, 10), Vector2(36, 18), Vector2(0, 24)]}
	var seq: Array = seqs[act]
	var n := int(e.tt / per)
	var q := fmod(e.tt, per)
	var key := act * 1000 + n
	if q >= per - 1.15 and e.d.anch_key != key:
		e.d.anch_key = key
		e.d.anch_from = Vector2(e.x, e.y)
		var off: Vector2 = seq[e.d.anch_next % seq.size()]
		e.d.anch_to = Vector2(cx + off.x, ty + off.y)
		e.d.anch_next += 1
	if q < per - 1.15: return e.d.anch_to
	if q < per - 0.9: return e.d.anch_from.lerp(e.d.anch_to, 0.06 * smooth((q - (per - 1.15)) / 0.25))
	return e.d.anch_from.lerp(e.d.anch_to, 0.06 + 0.94 * smooth((q - (per - 0.9)) / 0.9))

func _rig(g) -> Dictionary:
	if g.has_meta("kagura_rig"): return g.get_meta("kagura_rig")
	var R: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/kagura_rig.json"))
	var tx := {}
	var d: String = g.LOOK_DIR[g.look]   # the pixel look picked with F2 (game.gd set_look)
	for k in ["atlas", "left", "right", "link", "bell"]:
		var q := "res://art/rig/look/%s/kagura_%s.png" % [d, k]
		# lit form (game.gd lit_rig): bullets and blasts light her through kagura_<part>_n.png (Pat, Dec 18 lit hulls)
		tx[k] = g.lit_rig(load(q) if d != "" and ResourceLoader.exists(q) else load("res://art/rig/kagura_%s.png" % k), "res://art/rig/kagura_%s_n.png" % k)
	R["tex"] = tx
	g.set_meta("kagura_rig", R)
	return R

func _boxes(e) -> Array:
	var out := []
	for b in e.boxes: out.append(b)
	return out

func _step(R: Dictionary, s: Dictionary, e) -> void:
	var spec: Dictionary = R.spec
	var dx: float = e.x - s.x
	var dy: float = e.y - s.y
	var ax: float = s.vx - dx
	var ay: float = s.vy - dy
	var hit: bool = e.hp < s.hp
	s.bank += 0.16 * (clampf(dx * 100.0, -30.0, 30.0) - s.bank)
	s.x = e.x; s.y = e.y; s.vx = dx; s.vy = dy; s.hp = e.hp
	s.pose = clampi(int(roundf((s.bank + 30.0) / 3.0)), 0, R.angles.size() - 1)
	var w: float = spec.runtime[0]
	var h: float = spec.runtime[1]
	var boxes := _boxes(e)
	var mats: Array = spec.materials
	for i in mats.size():
		var m: Dictionary = mats[i]
		var side: float = m.side
		var length: float = m.length
		var width: float = m.width
		var pendant: bool = m.has("pendant")
		var sock: Array = R.anchors_normalized[s.pose][int(m.index)]
		var x: float = (sock[0] - R.pivot[0]) * w
		var y: float = (sock[1] - R.pivot[1]) * h
		if s.chains.size() <= i:
			var init := []
			for j in 9: init.append([x + side * j * 3.0, y - j * length, x + side * j * 3.0, y - j * length])
			s.chains.append(init)
		var pts: Array = s.chains[i]
		pts[0] = [x, y, x, y]
		for j in range(1, pts.size()):
			var p: Array = pts[j]
			var weight := j / 8.0
			var drag := 0.92 if pendant else 0.87
			var fx: float = ax * 0.36 - dx * 0.1 + side * (0.04 if pendant else 0.16) + (side * weight * 1.7 if hit else 0.0)
			var fy: float = ay * 0.38 - dy * 0.12 - 0.32 + (weight * 1.5 if hit else 0.0)
			pts[j] = [p[0] + drag * (p[0] - p[2]) + fx, p[1] + drag * (p[1] - p[3]) + fy, p[0], p[1]]
		for ps in 18:
			for j in range(1, pts.size()):
				var pa: Array = pts[j - 1]
				var pb: Array = pts[j]
				var X: float = pb[0] - pa[0]
				var Y: float = pb[1] - pa[1]
				var dl := sqrt(X * X + Y * Y)
				if dl == 0.0: dl = 1.0
				var k: float = (1.0 - length / dl) * (1.0 if j == 1 else 0.5)
				if j > 1:
					pa[0] += X * k; pa[1] += Y * k
				pb[0] -= X * k; pb[1] -= Y * k
				if j > 1 and ps < 5:
					var pp: Array = pts[j - 2]
					pb[0] += 0.06 * (2.0 * pa[0] - pp[0] - pb[0])
					pb[1] += 0.06 * (2.0 * pa[1] - pp[1] - pb[1])
				if j >= 5:
					for bx in boxes:
						var U: float = pb[0] - bx.x
						var V: float = pb[1] - bx.y
						var d := sqrt(U * U + V * V)
						var lim: float = bx.z + width / 2.0
						if d < lim:
							if d == 0.0: d = 1.0
							pb[0] = bx.x + U * lim / d; pb[1] = bx.y + V * lim / d
		for j in range(1, pts.size()):   # finish from the socket outward with exact link lengths
			var pa: Array = pts[j - 1]
			var pb: Array = pts[j]
			var an := atan2(pb[1] - pa[1], pb[0] - pa[0])
			pb[0] = pa[0] + length * cos(an); pb[1] = pa[1] + length * sin(an)

static func _quad(g, tex: Texture2D, o: Vector2, ux: Vector2, uy: Vector2, r: Rect2, src: Rect2) -> void:
	# a textured rectangle r (local, in the frame spanned by ux, uy at o) sampling src (texture pixels)
	var ts := tex.get_size()
	var pts := PackedVector2Array([o + ux * r.position.x + uy * r.position.y, o + ux * r.end.x + uy * r.position.y,
		o + ux * r.end.x + uy * r.end.y, o + ux * r.position.x + uy * r.end.y])
	var uv := PackedVector2Array([src.position / ts, Vector2(src.end.x, src.position.y) / ts, src.end / ts,
		Vector2(src.position.x, src.end.y) / ts])
	g.draw_colored_polygon(pts, Color.WHITE, uv, tex)

func _draw(g, R: Dictionary, s: Dictionary, e) -> void:
	var spec: Dictionary = R.spec
	var tx: Dictionary = R.tex
	var c := Vector2(roundf(e.x), roundf(e.y))
	var mats: Array = spec.materials
	for i in mats.size():   # cloth and chains hang behind the hull
		if s.chains.size() <= i: break
		var m: Dictionary = mats[i]
		var pts: Array = s.chains[i]
		var w: float = m.width
		var tex: Texture2D = tx[m.texture]
		var tw: float = tex.get_width()
		var th: float = tex.get_height()
		for j in range(1, pts.size()):
			var a := Vector2(pts[j - 1][0], pts[j - 1][1])
			var b := Vector2(pts[j][0], pts[j][1])
			var ln := a.distance_to(b)
			var an := (b - a).angle()
			var ux := Vector2.from_angle(an)
			var uy := ux.orthogonal()
			if m.has("pendant"):
				_quad(g, tex, c + a, ux, uy, Rect2(-0.5, -w / 2.0, ln + 1.0, w), Rect2(0, 0, tw, th))
				if j == pts.size() - 1:
					var bt: Texture2D = tx[m.pendant]
					var rx := Vector2.from_angle(an - PI / 2.0)
					_quad(g, bt, c + b, rx, rx.orthogonal(), Rect2(spec.pendantRect[0], spec.pendantRect[1], spec.pendantRect[2], spec.pendantRect[3]), Rect2(Vector2.ZERO, bt.get_size()))
			else:
				var nb := Vector2(pts[j + 1][0], pts[j + 1][1]) if j + 1 < pts.size() else b * 2.0 - a
				var turn := (nb - b).angle() - an
				var seam := 0.8 + absf(sin(turn / 2.0)) * w * 0.5
				_quad(g, tex, c + a, ux, uy, Rect2(-0.6, -w / 2.0, ln + 0.6 + seam, w), Rect2((j - 1) * tw / 8.0, 0, tw / 8.0, th))
	# the hull: the pose's frame drawn whole (Codex's kagura-large has no shell split; Kagura no longer opens)
	var fw: float = spec.runtime[0]
	var fh: float = spec.runtime[1]
	var k: int = s.pose
	var sx: float = (k % int(R.columns)) * fw
	var sy: float = floorf(k / float(R.columns)) * fh
	var o := Vector2(roundf(c.x), roundf(c.y)) - Vector2(fw / 2.0, fh / 2.0)
	g.draw_texture_rect_region(tx.atlas, Rect2(o, Vector2(fw, fh)), Rect2(sx, sy, fw, fh), g.foe_mod * g.white_k)
	if not e.dead and e.t < LIFE: _tells(g, e, c)

# the amber before each gun fires (game.gd tell), not the bells (Pat, Dec 22 5:07 PM), from the same clock as _update: [where, when in the cycle, how long it fires]
const GUNS := [[3.0, [["muz", 0.0, 1.4], ["crown", 2.4, 0.0]]],
	[3.2, [["muz", 0.0, 1.7], ["dart", 2.0, 0.1]]],
	[2.6, [["muz", 0.0, 1.8], ["crown", 0.3, 0.0], ["crown", 0.9, 0.0], ["crown", 1.5, 0.0]]]]
func _tells(g, e, c: Vector2) -> void:
	var per: float = GUNS[e.d.act - 1][0]
	var lit := {}
	for q in GUNS[e.d.act - 1][1]:
		var k := 0.0
		if e.d.quiet > 0.0: k = smooth(1.0 - e.d.quiet / g.TELL_T) if q[1] == 0.0 else 0.0
		elif e.tt > 0.0: k = g.tell_k(fmod(e.tt, per), q[1], q[2], per)
		lit[q[0]] = maxf(lit.get(q[0], 0.0), k)
	# drawn on the tip and on the chest gem, never on her face (the ring itself still leaves from her crown)
	g.tell(c + Vector2(-2, 95), lit.get("muz", 0.0), 15.0)
	g.tell(c + Vector2(-6, 35), lit.get("crown", 0.0), 12.0)
	for p in DARTS: g.tell(c + p, lit.get("dart", 0.0), 9.0)
