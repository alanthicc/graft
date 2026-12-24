extends RefCounted
# THE OSSUARY'S THREE STORMS (Dec 23, FV.flow). The same bone ship and the same three things to break, written the way the Gunship's
# storm is (gunshipStorm.gd is the pen), each in its own hand:
#   1 THE SPINE (its four guns): a backbone comes down the screen link by link, a pair of ribs on every one, a door in each rib. Every
#     fourth pair is red. A side with both guns shot off loses every other rib.
#   2 MARROW (its two arms): giants are thrown out, slow, stop, and burst into rings of ink with the eyes riding inside.
#   3 REQUIEM (its faces): a pinwheel of ink from the middle face, waves from the two beside it, eyes and blades through the lot.
var os
var g
var st
var pen
var n := 0
var ph := 0

func setup(o) -> void:
	os = o
	g = o.g
	st = o.st
	pen = load("res://scripts/family/gunshipStorm.gd").new()
	pen.st = st
	pen.g = g
	pen.e = o.e
	pen.rel = g.stats.releases
	pen.by = 40.0

func start(p: int) -> void:
	ph = p
	pen.veins = true
	n = 0
	pen.mt = 0.0
	pen.tm.clear()
	pen.pens.clear()

func tick(dt: float, F: Array) -> void:
	pen.mt += dt
	_escort()
	if pen.beat(dt): return
	var calm: bool = g.mercy_t > 0.0
	var lv: int = pen.lv
	var m: Vector2 = os.at(os.MOUTH[0], os.MOUTH[1])
	match ph:
		1:
			if pen.due("spine", 0.66 - 0.02 * lv): _link(m, calm)
			# marrow light leaks out between the ribs: eyes drifting down the flanks, slower than the bones
			if not calm: pen.fan("eye", 2.2 - 0.07 * lv, m, 7, 0.36, 56.0, 40)
			# loose marrow: round seeds shed in a slow turn out of the mouth, and its lower guns throw darts
			pen.seeds("sd", m, 6, 70.0, 0.5, 0.15)
			if not calm and (os.live("BL") or os.live("BR")): pen.darts("dt", 2.9, _gun_at())
		2:
			if pen.due("arm", (1.15 if os.live("AL") and os.live("AR") else 0.95) - 0.04 * lv): _marrow(calm)
			pen.ribbons("a", dt, m, 7 + lv / 2, 0.30, 80.0, 0.16, 0.13, 5.4, 13, 5)
			if not calm: _arm_beams()
		3:
			var f: float = os.e.hp / os.e.hp0
			var w := 0.46 if int(pen.mt / 6.5) % 2 == 0 else -0.46
			pen.spiral("s", F[1], 8 + lv / 2, 80.0, w, 0.115)
			pen.ribbons("l", dt, F[0], 3, 0.33, 92.0, 0.18, 0.12, 4.3, 10, 7)
			pen.ribbons("r", dt, F[2], 3, 0.33, 92.0, -0.18, 0.12, 4.3, 10, 7)
			pen.ring("eye", 1.9 if f > 0.4 else 1.4, F[1], 18 + lv, 60.0, 40)
			if not calm: pen.fan("giant", 4.0, F[1], 3, 0.55, 50.0, 41)
			pen.rice("rc", 1.6, F[0] if int(pen.mt / 1.6) % 2 == 0 else F[2], 9, 0.17, 130.0)
			if not calm: _cross(F[1])
			if not calm: pen.darts("dt", 4.1, F[1])
			if not calm: pen.bar("bar", 4.4, 90.0)

# one link of the backbone with its two ribs: one rigid drawing. It hangs on a line that sways, so the whole spine snakes as it falls
func _link(m: Vector2, calm: bool) -> void:
	n += 1
	var red: bool = n % 4 == 0 and not calm
	var t0: float = pen.mt
	var F := {"x": m.x, "y": m.y, "rot": 0.0, "k": 0.1, "at": -1, "t": 0.0, "step": Callable()}
	var v := 80.0 * (1.0 + 0.2 * float(g.heat))
	F.step = func(o, dt):
		o.t += dt
		var u: float = os.smooth(o.t / 0.8)
		o.k = 0.1 + 0.9 * u
		o.x = lerpf(m.x, 180.0 + 52.0 * sin(t0 * 0.55 + o.t * 0.42), u)
		o.y = m.y - 10.0 + v * o.t
	var hub = g.fire(m.x, m.y, PI / 2.0, v, false, 2)
	if hub != null:
		pen.big(hub, 40)
		hub.fig = F
	for sd in [-1.0, 1.0]:
		# a side with no guns left still grows its ribs, but broken: only every other one
		if n % 2 == 0 and not (os.live("TL" if sd < 0.0 else "TR") or os.live("BL" if sd < 0.0 else "BR")): continue
		# the door is near the spine on one side and far out on the other, and swaps with every link
		var door: float = 62.0 if (n % 2 == 0) == (sd > 0.0) else 142.0
		var last = null
		for i in 15:
			var x := 26.0 + 14.5 * i
			if absf(x - door) < (34.0 if red else 29.0):
				last = null
				continue
			var q := x / 215.0
			var o := Vector2(sd * x, -26.0 * sin(PI * minf(1.0, q * 1.3)) + 46.0 * q * q)
			var b = g.fire(m.x, m.y, PI / 2.0, v, red, 30 if red else (20 if q < 0.6 else 21))
			if b == null: continue
			var sl := Vector2(sd, (-26.0 * PI * 1.3 / 215.0 * cos(PI * minf(1.0, q * 1.3)) if q < 0.77 else 0.0) + 92.0 * q / 215.0)
			b.fig = F
			b.fr = o.length()
			b.fa = o.angle()
			b.ff = sl.angle()
			b.face = b.ff
			b.life = 14.0
			b.seq = i
			if red: continue
			b.wt = 0.95 - 0.55 * q
			b.r = 4.2 if b.wt > 0.7 else 3.6
			b.link = last
			last = b

func _gun_at() -> Vector2:
	var k := "BL" if (os.live("BL") and int(pen.mt / 2.9) % 2 == 0) or not os.live("BR") else "BR"
	return os.at(os.CL[k][2], os.CL[k][3])

# the arms cross two pink beams under the burst marrow, open them, and shut off: ride an edge for plates
func _arm_beams() -> void:
	if not pen.due("ab", 5.6): return
	for k in ["AL", "AR"]:
		if not os.live(k): continue
		var o: Vector2 = os.at(os.ARM[k][2], os.ARM[k][3]) - Vector2(os.e.x, os.e.y)
		var sd := -1.0 if k == "AL" else 1.0
		g.laser(os.e, o.x, o.y, PI / 2.0 + sd * 0.75, -sd * 0.30, 1.1, 2.7, 4.0, false)

# two red beams out of the middle face, a quarter turn apart, that turn together: stay in your quarter and walk with it
func _cross(c: Vector2) -> void:
	if not pen.due("cr", 8.2): return
	var way := 1.0 if int(pen.mt / 8.2) % 2 == 0 else -1.0
	for i in 2: g.laser(os.e, c.x - os.e.x, c.y - os.e.y, PI / 2.0 + (0.8 if i == 0 else -0.8) - way * 0.30, way * 0.17, 1.5, 3.2, 4.0, true)

func _marrow(calm: bool) -> void:
	n += 1
	var k := "AL" if n % 2 == 1 else "AR"
	if not os.live(k): k = "AR" if k == "AL" else "AL"
	if not os.live(k): return
	var m: Vector2 = os.at(os.ARM[k][2], os.ARM[k][3])
	os.kick[k] = 1.0
	# thrown to a different part of the sky each time, never at you
	var to := Vector2([70.0, 290.0, 180.0, 40.0, 320.0, 130.0, 230.0][n % 7], [300.0, 330.0, 380.0, 400.0, 360.0][n % 5])
	if absf(to.x - g.pos.x) < 80.0 and absf(to.y - g.pos.y) < 110.0: to.x = to.x + (-150.0 if g.pos.x > 180.0 else 150.0) * (1.0 if absf(to.x - 180.0) < 90.0 else signf(180.0 - to.x) * (-1.0 if g.pos.x > 180.0 else 1.0))
	to.x = clampf(to.x, 30.0, 330.0)
	var b = g.fire(m.x, m.y, (to - m).angle(), 60.0, false, 2)
	if b == null: return
	pen.big(b, 41)
	var T := 1.7
	var F := {"x": m.x, "y": m.y, "rot": 0.0, "k": 1.0, "at": -1, "t": 0.0, "step": Callable()}
	F.step = func(o, dt):
		o.t += dt
		var u: float = 1.0 - pow(1.0 - minf(1.0, o.t / T), 2.2)
		o.x = lerpf(m.x, to.x, u)
		o.y = lerpf(m.y, to.y, u)
	b.fig = F
	b.pop = T + 0.25
	var lv: int = pen.lv
	var kind := n % 3
	b.on_pop = func(q):
		g.spark(q.x, q.y, 14, Color8(255, 156, 200), 160.0)
		if kind == 1:                        # rice: a star of six sheets
			for i in 6:
				for j in 5:
					var a1: float = n * 0.4 + i * TAU / 6.0 + (j - 2) * 0.09
					g.fire(q.x, q.y, a1, 112.0 - 9.0 * absf(j - 2), false, 1)
			return
		if kind == 2:                        # round seeds: two rings, the second slower and half a step round
			for r in 2:
				for i in 18 + lv: g.fire(q.x, q.y, (i + 0.5 * r) * TAU / (18 + lv), 84.0 - 26.0 * r, false, 0)
			return
		var c := 26 + 2 * lv
		var a0: float = n * 0.7
		var first = null
		var last = null
		for i in c:
			var a := a0 + i * TAU / c
			if i % (c / 2) < 3: # two doors, facing each other
				last = null
				continue
			var s = g.fire(q.x, q.y, a, 74.0, false, 20)
			if s == null: continue
			s.wt = 0.85
			s.r = 4.2
			s.life = 12.0
			s.seq = i
			s.face = a + PI / 2.0
			s.link = last
			last = s
		if not calm:
			for i in 7: pen.big(g.fire(q.x, q.y, a0 + (i + 0.5) * TAU / 7.0, 46.0, false, 2), 40)

# the fleet never stops for it: a squad crosses every few seconds, under the storm
func _escort() -> void:
	if not pen.due("esc", 3.3): return
	pen.wave += 1
	match int(pen.wave) % 4:
		0: st.sweep_line(-1.0, 6, 210.0)
		1: st.loop_chain(290.0, 5, 1.0)
		2: st.sweep_line(1.0, 6, 240.0)
		3: st.loop_chain(70.0, 5, -1.0)
