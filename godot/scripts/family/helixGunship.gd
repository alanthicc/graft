extends RefCounted
# The Gunship's duel (Pat, Dec 22 9:25 AM). A chunky ship that is a fight of its own, at speed, while swarms thread the
# pattern it writes. Every shot here belongs to a drawing:
#   PINK IS INK    one unbroken stroke, thick on the outside of a bend and thin where it crosses. You ride it.
#   RED IS THE BLADE   straight, cuts across the ink, always with one door. You go through the door, or stay out.
# 1 the helix: two strands wind down with red rungs, swarms run the same curve between them
# 2 the lotus: five petals open out of its throat, red spokes stand between them, wings cross in mirror pairs
# 3 the helix again, tighter and faster, until one of you is done
# --oldgun = the Gunship as it was
const OLD := "--oldgun"
const CX := 180.0
const AMP := 94.0
const TY := 128.0

func spawn(st, _a: Array) -> void:
	var g = st.g
	if OS.get_cmdline_user_args().has(OLD):
		st.gunship(180.0, {})
		return
	st.hold_timeline = true
	st.pop_quiet = maxf(st.pop_quiet, 40.0)
	g.weight_on()
	g.bg.rush = 1.0
	var f = st.gunship(CX, {"hold": 40.0, "hp": 450.0, "ty": TY, "mute": true, "tur_hp": 34.0})
	f.d["weight"] = true
	var s := {"n": 0, "ph": 0.0, "side": 1.0, "bloom": 0, "nt": 0.0, "wave": 0, "over": false, "gap": 0.0, "page": 0, "at": 0.0, "next": 2.0}
	var base: Callable = f.upd
	f.upd = func(e, dt):
		base.call(e, dt)
		if e.gone:
			_end(st, s)
			return
		if not e.d.arrived or e.t > e.hold: return
		e.x = CX + 7.0 * sin(e.tt * 1.1)               # it stands and writes; the page is what moves
		e.y = TY + 4.0 * sin(e.tt * 1.9)
		_write(st, s, e, dt)
	var od: Callable = f.on_die
	f.on_die = func(e):
		if od.is_valid(): od.call(e)
		else:
			g.explode(e.x, e.y, 2.4)
			g.chips(e.x, e.y, 16, 250.0)
		g.flash = maxf(g.flash, 0.45)
		g.clear_shots()                                 # the ink turns to gold as the hand that wrote it dies
		g.stop_t = maxf(g.stop_t, 0.16)
		g.shake = 1.0
		g.shock(e.x, e.y, 2.6, 1.2)
		for k in 6: st.later(k * 0.09, func(): g.juice.burst(e.x + sin(k * 2.4) * 60.0, e.y + cos(k * 1.7) * 60.0, 2.6))
		_end(st, s)

func _turn(s: Dictionary, T: float, to: int) -> void:
	s.page = to
	s.at = T
	s.ph = 0.0
	s.bloom = 0
	s.next = 2.0

func _end(st, s: Dictionary) -> void:
	if s.over: return
	s.over = true
	st.g.bg.rush = 0.0
	st.pop_quiet = 2.0
	st.later(1.2, func(): st.hold_timeline = false)

func _write(st, s: Dictionary, e, dt: float) -> void:
	var T: float = e.tt
	if T < 0.6: return
	# it turns the page when it is hurt enough, or has said its piece: helix, flowers, helix again
	var hf: float = e.hp / e.hp0
	if s.page == 0 and T - s.at > 7.0 and (hf < 0.68 or T - s.at > 10.0): _turn(s, T, 1)
	elif s.page == 1 and T - s.at > 6.6 and (hf < 0.34 or T - s.at > 9.4): _turn(s, T, 2)
	var P: float = T - s.at
	if s.page == 0: _helix(st, s, e, dt, 3.5, 146.0)
	elif s.page == 1: _lotus(st, s, e, P)
	elif P > 1.4: _helix(st, s, e, dt, 2.7, 182.0)
	# the swarms: placed on the drawing, and they hold their fire. The Gunship is the one writing
	var g = st.g
	if P >= s.next:
		s.wave += 1
		s.next += 3.3
		var way := -1.0 if s.wave % 2 == 0 else 1.0
		if s.page != 1:
			# down the middle of the helix on the strands' own curve, half a breath behind
			for i in 8:
				st.flier(func(u): return Vector2(CX + 40.0 * way * sin(u * 2.6), -40.0 + 215.0 * u), 3.4, i * 0.17, -1.0, Callable(), 3.0)
		else:
			# two wings cross in mirror, over and under the flower
			for i in 6:
				for d in [-1.0, 1.0]:
					st.flier(func(u): return Vector2(CX + d * (230.0 - 190.0 * u), 330.0 - 150.0 * sin(u * 1.35)), 2.5, i * 0.16, -1.0, Callable(), 3.0)

# one touch of the brush: w 0..1 is how hard it presses, dir the way the stroke runs
func ink(g, x: float, y: float, a: float, spd: float, w: float, dir: float):
	var b = g.fire(x, y, a, spd, false, 20 if w > 0.70 else (21 if w > 0.30 else 22))
	if b != null:
		b.face = dir
		b.wt = w
		b.r = 4.4 if w > 0.70 else (3.6 if w > 0.30 else 2.8)
	return b

# The helix turns as it falls, so its bends sink slowly while the ink runs through them: hold a bend and the stroke
# pours into you. TURN is how much of the shape's fall the spin takes back (0 = a sticker sliding down)
const TURN := 0.62
func _helix(st, s: Dictionary, e, dt: float, period: float, spd: float) -> void:
	var g = st.g
	var om := TAU / period
	var v: float = spd * (1.0 + 0.28 * g.heat)
	var w: float = -om * TURN                          # the page turns against the hand: the shape sinks at (1 - TURN) of the ink
	var y0: float = e.y + 62.0
	s.nt -= dt
	var p0: float = s.ph
	s.ph += dt * om * (1.0 - TURN)                     # the hand moves less, the page's own turn does the rest
	var a0: float = s.ph
	while s.nt <= 0.0:
		s.nt += 9.0 / v
		s.i = s.get("i", 0) + 1
		for k in 2:
			var a: float = a0 + k * PI
			var slope: float = AMP * om * cos(a)
			var b = ink(g, CX + AMP * sin(a), y0, PI / 2.0, spd, pow(absf(sin(a)), 1.4), atan2(v, -slope))
			if b == null: continue
			b.hw = w
			b.hk = om
			b.ha = a
			b.hr = AMP
			b.hcx = CX
			b.seq = s.i
			b.link = s.get("last%d" % k)
			s["last%d" % k] = b
	# the rungs turn with it: a bar swings shut as it comes edge-on and opens again the other way round
	s.rt = s.get("rt", 0.9) - dt
	if s.rt <= 0.0:
		s.rt += period * 0.5
		s.gap = -s.gap if s.gap != 0.0 else -0.36
		var x := -AMP + 20.0
		while x <= AMP - 20.0:
			if absf(x - s.gap * AMP) > 27.0:
				var b = g.fire(CX + x * sin(a0), y0, PI / 2.0, spd, true, 30)
				if b != null:
					b.face = 0.0
					b.hw = w
					b.ha = a0
					b.hr = x
					b.hcx = CX
					b.seq = int(x / 13.0)
			x += 13.0

# five petals, each one stroke out and back. The flower opens to its full size, stands a moment, then falls whole: you
# fly down between the petals, and the red spokes say which gaps are shut
const OPEN := 0.85
func _lotus(st, s: Dictionary, e, P: float) -> void:
	var g = st.g
	var n := int(floor((P - 0.9) / 1.9))
	if n < s.bloom: return
	s.bloom = n + 1
	var way := -1.0 if n % 2 == 0 else 1.0
	var from := Vector2(e.x, e.y + 36.0)
	var to := from + Vector2(way * 62.0, 46.0)
	# one living figure: it springs open past its size and settles, turns, breathes, then falls turning faster
	var F := {"x": from.x, "y": from.y, "rot": 0.0, "k": 0.02, "at": -1, "a": 0.0, "vy": 0.0}
	F.step = func(q: Dictionary, dt: float) -> void:
		q.a += dt
		var u: float = clampf(q.a / OPEN, 0.0, 1.0)
		var o: float = 1.0 - pow(1.0 - u, 3.0)
		if u < 1.0:
			q.x = lerpf(from.x, to.x, o)
			q.y = lerpf(from.y, to.y, o)
		q.k = maxf(0.02, o * (1.0 + 0.16 * sin(u * PI)) + (0.07 * sin((q.a - OPEN) * 5.2) if u >= 1.0 else 0.0))
		q.rot += way * dt * lerpf(2.6, 0.55, o) * (1.0 + 0.9 * clampf((q.a - OPEN - 0.3) * 0.7, 0.0, 1.0))
		if q.a > OPEN + 0.3: q.vy = minf(150.0, q.vy + 190.0 * dt)
		q.y += q.vy * dt
		q.x += way * -14.0 * dt * clampf(q.a - OPEN, 0.0, 1.0)
	var turn := PI / 2.0 + (n % 2) * PI / 5.0
	for p in 5:
		var a0 := turn + p * TAU / 5.0
		var last = null
		for i in 25:
			var u := i / 24.0
			var q := _petal(a0, u)
			var b = ink(g, from.x, from.y, 0.0, 1.0, sin(u * PI), 0.0)
			_place(b, F, q, (_petal(a0, u + 0.02) - q).angle())
			if b == null: continue
			b.seq = i + p * 5
			b.link = last
			last = b
		if p % 2 == n % 2: continue            # these gaps are open
		var ar := a0 + PI / 5.0
		for j in 3:
			var b = g.fire(from.x, from.y, 0.0, 1.0, true, 30)
			_place(b, F, Vector2.from_angle(ar) * (34.0 + j * 23.0), ar)
			if b != null: b.seq = j * 4

func _petal(a0: float, u: float) -> Vector2:
	return Vector2.from_angle(a0 + 0.50 * sin(u * TAU)) * (20.0 + 84.0 * sin(clampf(u, 0.0, 1.0) * PI))

func _place(b, F: Dictionary, q: Vector2, face: float) -> void:
	if b == null: return
	b.fig = F
	b.fr = q.length()
	b.fa = q.angle()
	b.ff = face
