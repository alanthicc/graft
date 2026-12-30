extends RefCounted
# ITS HAND: bone (rigid ribs and a pinwheel of ink) and marrow (round seeds, by the hundred). Two red beams, once, at the end. Halos, rice and
# darts belong to others (Pat, Dec 23: not every bullet in every enemy).
# THE OSSUARY'S THREE STORMS (Dec 23). The same bone ship and the same three things to break, written the way the Gunship's
# storm is (gunshipStorm.gd is the pen), each in its own hand:
#   1 THE SPINE (its four guns): a backbone comes down the screen link by link, a pair of ribs on every one, a door in each rib. Every
#     fourth pair is red. A side with both guns shot off loses every other rib.
#   2 MARROW (its two arms): giants are thrown out, slow, stop, and burst into rings of ink and of seeds.
#   3 REQUIEM (its faces): a pinwheel of ink from the middle face, waves from the two beside it, seeds turning the other way.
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

func start(p: int) -> void:
	ph = p
	pen.veins = true
	n = 0
	pen.mt = 0.0
	pen.tm.clear()
	pen.pens.clear()

var choke := 0.0                       # s her faces hold their fire: as one of them breaks in the last phase (startOssuaryMid.gd _faces_to)

func tick(dt: float, F: Array) -> void:
	if choke > 0.0:
		choke -= dt
		_escort()
		return
	pen.mt += dt
	_escort()
	if pen.beat(dt): return
	var calm: bool = g.mercy_t > 0.0
	var lv: int = pen.lv
	var m: Vector2 = os.at(os.MOUTH[0], os.MOUTH[1])
	match ph:
		1:
			if pen.due("spine", 0.66 - 0.02 * lv): _link(m, calm)
			# loose marrow: round seeds shed in a slow turn out of the mouth
			pen.seeds("sd", m, 7, 70.0, 0.5, 0.12)
		2:
			if pen.due("arm", (1.15 if os.live("AL") and os.live("AR") else 0.95) - 0.04 * lv): _marrow(calm)
			pen.ribbons("a", dt, m, 9 + lv / 2, 0.235, 80.0, 0.16, 0.13, 5.4, 13, 5)
		3:
			var f: float = os.e.hp / os.e.hp0
			var w := 0.46 if int(pen.mt / 6.5) % 2 == 0 else -0.46
			pen.spiral("s", F[1], 8 + lv / 2, 80.0, w, 0.115)
			pen.ribbons("l", dt, F[0], 3, 0.33, 92.0, 0.18, 0.12, 4.3, 10, 7)
			pen.ribbons("r", dt, F[2], 3, 0.33, 92.0, -0.18, 0.12, 4.3, 10, 7)
			pen.seeds("sd", F[1], 9 + lv / 2, 66.0, -w * 0.8, 0.13 if f > 0.4 else 0.11, 0 if calm else clampi(pen.ladder() - 3, 0, 3))
			if not calm: _cross(F[1])

# one link of the backbone with its two ribs: one rigid drawing. It hangs on a line that sways, so the whole spine snakes as it falls
func _link(m: Vector2, calm: bool) -> void:
	n += 1
	# a whole red pair every 4th link, as before. Up the ladder the links between get one red rib, the side swapping each time: every
	# other link from x3, every one from x8. Graze the pink rib, take the red one's door
	var L: int = pen.ladder()
	var red: bool = n % 4 == 0 and not calm
	var half: float = 0.0                  # -1 / 1: this side's rib alone is red
	if not red and not calm and L >= 3 and (L >= 7 or n % 2 == 1): half = -1.0 if (n if L >= 7 else n / 2) % 2 == 0 else 1.0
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
		var rr: bool = red or half == sd
		var last = null
		for i in 15:
			var x := 26.0 + 14.5 * i
			if absf(x - door) < (34.0 if rr else 29.0):
				last = null
				continue
			var q := x / 215.0
			var o := Vector2(sd * x, -26.0 * sin(PI * minf(1.0, q * 1.3)) + 46.0 * q * q)
			var b = g.fire(m.x, m.y, PI / 2.0, v, rr, 30 if rr else (20 if q < 0.6 else 21))
			if b == null: continue
			var sl := Vector2(sd, (-26.0 * PI * 1.3 / 215.0 * cos(PI * minf(1.0, q * 1.3)) if q < 0.77 else 0.0) + 92.0 * q / 215.0)
			b.fig = F
			b.fr = o.length()
			b.fa = o.angle()
			b.ff = sl.angle()
			b.face = b.ff
			b.life = 14.0
			b.seq = i
			if rr: continue
			b.wt = 0.95 - 0.55 * q
			b.r = 4.2 if b.wt > 0.7 else 3.6
			b.link = last
			last = b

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
	var kind := n % 2
	b.on_pop = func(q):
		g.spark(q.x, q.y, 14, Color8(255, 156, 200), 160.0)
		if kind == 1:                        # three rings of round seeds, each slower and a third of a step round
			# up the ladder the first, fastest ring carries red: every third seed from x5. The slow rings stay pink
			var every: int = 0 if calm or pen.ladder() < 5 else 3
			for r in 3:
				for i in 18 + lv:
					var a: float = (i + r / 3.0) * TAU / (18 + lv)
					if r == 0 and every > 0 and i % every == 0:
						pen.sharp(q.x, q.y, a, 88.0)
					else: g.fire(q.x, q.y, a, 88.0 - 20.0 * r, false, 0)
			return
		# a ring of ink with two doors, facing each other, and seeds riding inside it
		var c := 26 + 2 * lv
		var a0: float = n * 0.7
		var last = null
		var posts: int = clampi((pen.ladder() - 1) / 2, 0, 3) if not calm else 0      # red posts either side of both doors: one from x3, two from x5, three from x8
		for i in c:
			var a := a0 + i * TAU / c
			var j: int = i % (c / 2)
			if j < 3:
				last = null
				continue
			if posts > 0 and (j < 3 + posts or j >= c / 2 - posts):
				last = null
				var rb = pen.sharp(q.x, q.y, a, 74.0)
				if rb != null: rb.life = 12.0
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
			for i in 14: g.fire(q.x, q.y, a0 + (i + 0.5) * TAU / 14.0, 46.0, false, 0)

# the fleet never stops for it: a squad crosses every few seconds, under the storm
func _escort() -> void:
	if not pen.due("esc", 3.3): return
	pen.wave += 1
	match int(pen.wave) % 4:
		0: st.sweep_line(-1.0, 6, 210.0)
		1: st.loop_chain(290.0, 5, 1.0)
		2: st.sweep_line(1.0, 6, 240.0)
		3: st.loop_chain(70.0, 5, -1.0)
