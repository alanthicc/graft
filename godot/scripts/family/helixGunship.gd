extends RefCounted
# The Gunship's duel (Pat, Dec 22 9:25 AM). A chunky ship that is a fight of its own, at speed, while swarms thread the
# pattern it writes. Every shot here belongs to a drawing:
#   PINK IS INK    one unbroken stroke, thick on the outside of a bend and thin where it crosses. You ride it.
#   RED IS THE BLADE   straight, cuts across the ink, always with one door. You go through the door, or stay out.
# 1 the helix: two strands wind down with red rungs, swarms run the same curve between them
# 2 the lash: its two guns throw long whips in turn, that writhe as they fall and cross over you
# 3 the helix again, tighter and faster, until one of you is done
# (a lotus of petals stood between the two; Pat turned the flower down, Dec 22 10:59 AM: 80dbf032)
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
	g.bg.rush = 1.0
	var f = st.gunship(CX, {"hold": 40.0, "hp": 450.0, "ty": TY, "mute": true, "tur_hp": 34.0})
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
		if st.lean_on: e.bk = clampi(roundi(cos(e.tt * 1.1) * 2.3), -2, 2)      # and it rocks with that drift, slow and heavy (Pat, Dec 22 5:41 PM)
		_write(st, s, e, dt)
	# it dies like every other enemy: the shared blast, sized by its health (Pat, Dec 22 12:54 PM: no unique effects on only
	# some enemies). Only the stage has to hear that the fight is over
	f.after_die = func(_e): _end(st, s)

func _turn(s: Dictionary, T: float, to: int) -> void:
	s.page = to
	s.ax = 0.0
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
	# it turns the page when it is hurt enough, or has said its piece: helix, then the fast helix
	var hf: float = e.hp / e.hp0
	if s.page == 0 and T - s.at > 7.0 and (hf < 0.60 or T - s.at > 12.0): _turn(s, T, 1)
	elif s.page == 1 and T - s.at > 6.0 and (hf < 0.30 or T - s.at > 9.0): _turn(s, T, 2)
	var P: float = T - s.at
	if s.page == 0: _helix(st, s, e, dt, 3.5, 146.0)
	elif s.page == 1: _lash(st, s, e, P)
	elif P > 1.2: _helix(st, s, e, dt, 2.7, 182.0)
	# the swarms: placed on the drawing, and they hold their fire. The Gunship is the one writing
	var g = st.g
	if P >= s.next:
		s.wave += 1
		s.next += 3.3
		var way := -1.0 if s.wave % 2 == 0 else 1.0
		if s.wave % 3 != 0:
			# down the middle of the helix on the strands' own curve, half a breath behind
			for i in 8:
				st.flier(func(u): return Vector2(CX + 40.0 * way * sin(u * 2.6), -40.0 + 215.0 * u), 3.4, i * 0.17, -1.0, Callable(), 3.0)
		else:
			# two wings cross in mirror, under the drawing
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
const ECHO := 30.0                     # px between a strand and its echo at the widest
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
	# Fever: the page leans. Fly out past the widest bend and the axis tips after you until that bend falls 13 px from the ship.
	# Inside it nothing changes. It tips slowly, so the stroke never tears
	var ax := 0.0
	if g.fever_on and g.FV.lean > 0.0:
		var dx: float = g.pos.x - CX
		var past: float = signf(dx) * maxf(0.0, absf(dx) - (AMP + 13.0))
		# and since Dec 23 it does not stop beside you, it comes for you: a ship parked outside finds the strand crossing its lane,
		# lean_in px inside the bend (0 = as it was). Nearly half the duel was spent out there with nothing to graft
		if g.FV.lean_in > 0.0 and g.mercy_t <= 0.0 and absf(dx) > AMP + 4.0: past = signf(dx) * (absf(dx) - (AMP - g.FV.lean_in))
		var fall: float = maxf(0.8, (g.pos.y - y0) / v)
		s.ax = move_toward(float(s.get("ax", 0.0)), clampf(past / fall, -g.FV.lean_max, g.FV.lean_max), g.FV.lean_rate * dt)
		ax = s.ax
	# FEVER's answer (ChatGPT's echo, for Pat's next flight): from a fifth sick each strand has a thinner one beside it, inside
	# the bend, so there is a pocket to ride with ink on both sides; in the last third the red rungs come twice as often. It is asked
	# only where the strands cross, so the echo unspools from the line it belongs to and nothing already on screen changes
	if int(floor(a0 / PI)) != int(s.get("half", -1)):
		s.half = int(floor(a0 / PI))
		s.band = g.fever_band() if g.fever_on and g.FV.echo > 0.0 and g.mercy_t <= 0.0 else 0
		if g.mode == "bot" and g.fever_on: print("GUNSHIP sick %.2f plates %d band %d" % [g.heat, g.plate_count(), s.band])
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
			b.hvx = ax
			b.seq = s.i
			b.link = s.get("last%d" % k)
			s["last%d" % k] = b
			if int(s.band) > 0:
				var q = ink(g, CX + (AMP - ECHO) * sin(a), y0, PI / 2.0, spd, 0.6 * pow(absf(sin(a)), 1.4), atan2(v, -slope))
				if q != null:
					q.hw = w
					q.hk = om
					q.ha = a
					q.hr = AMP - ECHO
					q.hcx = CX
					q.hvx = ax
					q.seq = s.i
					q.link = s.get("echo%d" % k)
				s["echo%d" % k] = q
			else: s["echo%d" % k] = null
	# the rungs turn with it: a bar swings shut as it comes edge-on and opens again the other way round
	s.rt = s.get("rt", 0.9) - dt
	if s.rt <= 0.0:
		s.rt += period * (0.25 if int(s.band) > 1 else 0.5)
		if g.mercy_t > 0.0: return      # just back from a death: ink to ride, no blade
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
					b.hvx = ax
					b.seq = int(x / 13.0)
			x += 13.0

# a whip: thirty-eight touches run out of one gun, heavy at the head and thinning to nothing, a red barb leading. The wave
# in it keeps travelling, so it writhes; the two guns throw to opposite sides and the whips cross
func _lash(st, s: Dictionary, e, P: float) -> void:
	var g = st.g
	var n := int(floor((P - 0.7) / 1.15))
	if n < s.bloom: return
	s.bloom = n + 1
	var side := -1.0 if n % 2 == 0 else 1.0
	var spd := 168.0
	var w := -side * 3.1
	var k := side * 5.4
	var aim: float = clampf((g.pos.x - e.x) * 0.10, -14.0, 14.0)
	var last := [null]
	for i in 41:
		st.later(i * 0.036, func():
			if e.dead or e.gone: return
			var x: float = e.x + side * 63.0
			var y: float = e.y + 34.0
			var barb: bool = i < 3
			var b = g.fire(x, y, PI / 2.0, spd, barb, 30 if barb else 20)
			if b == null: return
			var u := (i - 3) / 37.0
			b.hw = w
			b.hk = k
			b.ha = side * 0.4 + (k + w) * i * 0.036
			b.hr = 44.0
			b.hcx = x
			b.hvx = -side * 40.0 + aim
			b.hgr = 0.9
			b.seq = i
			if barb: return
			b.wt = clampf(1.05 * pow(1.0 - u, 0.7), 0.05, 1.0)
			b.r = lerpf(2.8, 4.4, b.wt)
			b.link = last[0]
			last[0] = b)
