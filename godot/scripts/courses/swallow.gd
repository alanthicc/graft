extends "res://scripts/courses/course.gd"
# SWALLOW: "You are not climbing; you are being swallowed upward."
# The one new thing: the pink comes from BELOW. Long living strands rise past you from the bottom edge. Red only ever falls from ABOVE.
# A full shell eats no more of it, and then the throat carries you up toward the red: throw and sink back down, or hold on for Overgrowth.
#
# A Strand is one written line: every seed keeps its place along it (d0) and is steered to where the line is now, 30 times a second; between
# two looks the seeds fly straight, which the engine does cheaply. One number, `tide`, moves every strand: 1 up, 0 hanging, -1 sinking.
# (Seeds are born at y 664: the engine lets go of a shot past H + 40.)
const BOT := 664.0
const TOP := -40.0
const TELL := 0.85                     # s a strand glows at the bottom edge before its first seed
const SHY := 46.0                      # px: a strand never starts nearer to you than this
const LUMP := 190.0                    # px from one swallowed lump to the next
const LIFT := 27.0                     # px/s a full shell is carried up
const PINK := Color(1.0, 0.45, 0.74)

class Strand:
	var x0 := 0.0                      # where it stands now; it drifts to home
	var home := 0.0
	var amp := 26.0
	var k := 0.0242                    # its curve, rad per px
	var ph := 0.0
	var w := 0.55                      # and how fast the curve itself moves
	var v := 68.0
	var gap := 15.0
	var bot := BOT
	var top := TOP
	var t := 0.0
	var tt := 0.0
	var D := 0.0                       # how far it has risen
	var nd := 0.0                      # place of the next seed at the bottom
	var td := 0.0                      # place of the topmost
	var both := false                  # sinking, it is fed from the top as well
	var fed := false                   # it has reached the top once
	var laid := false                  # a wake: a ship writes it, not the edge
	var maw := false                   # it bends into the boss's mouth
	var feed := true
	var n := 0
	var seeds: Array = []
	var ds: Array = []

var strands: Array = []
var tide := 1.0
var tide_to := 1.0
var tide_rate := 0.85
var stp := 0
var was_alive := true
var lift := 0.0
var blow := 0.0                        # the same threads show the boss's breath pushing you off its brow
var breath := -1.0                     # the breath: s since it was asked for; it waits for a screen worth holding
var rp := 0.0                          # s between ambient red strings; 0 = none
var rt := 0.0
var lanes_used: Array = []
var comers: Array = []                 # what is about to come up from below: {x, t, dur, w}
var mids: Array = []                   # ships the strands bend round
var flip := {}
# the boss
var e = null
var ph := 0
var pt := 0.0
var under := 1.0                       # 1 = a shadow beneath you, 0 = really here
var gape := 0.0
var arc_t := 0.0
var arc_n := 0
var sink_x := 180.0
var swaps := 0
var step_n := 0
var boss_t := 0.0
const HP := 3500.0
const FLOOR := [1.0, 0.70, 0.45, 0.0]
const HIGH := 96.0
const LOW := 716.0
const MAW := Vector2(0, 10)

# it paces itself; the clock never runs ahead of the strands
func busy() -> bool: return true

func ready() -> void:
	st.pop_quiet = 999.0
	for a in OS.get_cmdline_user_args():      # tests only: --from=60 starts the running order there
		if a.begins_with("--from="):
			ct = float(a.substr(7))
			while bi < list.size() and list[bi][0] < ct: bi += 1

func beats() -> Array:
	return [
		# one strand, slow, beside you, the wrong way up. A pod with a core so the gun speaks
		[0.0, "THE THREAD", func():
			st.supply_pod(196.0, {"core": true})
			rise(104.0, 46.0, {"amp": 20.0})],
		[2.4, "", func():
			for i in 3:
				overtake([36.0, 20.0, 54.0][i], true, i * 0.42)
				overtake([324.0, 340.0, 306.0][i], true, 0.21 + i * 0.42)],
		[9.5, "", func(): rise(262.0, 58.0, {"amp": 22.0})],
		# two lines that braid, and the first red
		[13.5, "THE BRAID", func():
			close()
			braid(180.0, 36.0, 66.0)
			rp = 1.6
			rt = 1.6],
		[16.0, "", func(): st.supply_pod(92.0, {"core": true})],
		[18.0, "", func(): overtake(30.0, true); overtake(330.0, true, 0.5)],
		[22.5, "", func(): dropper(1.0, 0.0); dropper(-1.0, 0.5)],
		[26.0, "", func():
			for S in strands: if S.feed: S.home = 112.0
			braid(262.0, 30.0, 72.0)
			rp = 1.5],
		[29.5, "", func(): overtake(186.0, false); overtake(18.0, true, 0.6); overtake(344.0, true, 0.9)],
		[33.5, "", func(): dropper(1.0, 0.0); overtake(186.0, false, 0.8)],
		# everything rises
		[37.0, "THE TIDE", func():
			close()
			rp = 0.0
			full_tide()
			overtake(12.0, false); overtake(348.0, false, 0.3)],
		[40.0, "", func():
			for i in 4: dropper(-1.0 if i % 2 == 0 else 1.0, i * 0.45)
			rp = 1.8
			rt = 2.0],
		[45.0, "", func(): st.supply_pod(210.0, {"core": true}); overtake(84.0, false); overtake(276.0, false, 0.5)],
		[50.0, "", func():
			for i in 3: dropper(1.0 if i % 2 == 0 else -1.0, i * 0.5)
			overtake(150.0, false, 1.0); overtake(210.0, false, 1.5)],
		[56.0, "", func(): overtake(84.0, false); overtake(276.0, false, 0.3); overtake(18.0, false, 0.8); overtake(342.0, false, 1.1)],
		# it stops, hangs, and sinks back past you
		[61.0, "THE BREATH", func():
			hold = true
			breath = 0.0],
		[61.1, "THE CLIMBER", func():
			climber(76.0)
			rp = 1.9
			rt = 2.6],
		[64.5, "", func(): overtake(300.0, false); overtake(334.0, false, 0.4)],
		[69.5, "", func(): st.supply_pod(270.0, {"core": true}); dropper(1.0, 0.0); overtake(336.0, false, 0.8)],
		[74.5, "", func(): climber(284.0)],
		[78.5, "", func(): overtake(24.0, false); overtake(60.0, false, 0.4); dropper(-1.0, 1.0)],
		[83.5, "", func(): overtake(24.0, false); overtake(150.0, false, 0.5); overtake(336.0, false, 1.0)],
		[88.5, "", func():
			close()
			rp = 0.0
			for i in 4: rise([92.0, 268.0, 30.0, 330.0][i], 74.0, {"late": i * 0.3, "ph": i * 1.4})
			overtake(110.0, false, 0.3); overtake(250.0, false, 0.6)],
		[91.0, "SWALLOWED", _boss],
	]

# ---------------------------------------------------------------- strands

func rise(x: float, v: float, o: Dictionary = {}) -> Strand:
	var S := Strand.new()
	S.x0 = x
	S.home = x
	S.v = v
	for q in o: S.set(q, o[q])
	S.t = -float(o.get("late", 0.0))
	strands.append(S)
	return S

func braid(x: float, amp: float, v: float) -> void:
	for i in 2: rise(x, v, {"amp": amp, "ph": PI * i, "gap": 14.0, "w": 0.4, "k": 0.0215})

func full_tide() -> void:
	var X := [180.0, 120.0, 240.0, 48.0, 312.0, -26.0, 386.0]
	for i in 7: rise(X[i], 70.0, {"late": i * 0.5, "ph": 0.55 * X[i] / 60.0, "amp": 24.0 if i < 3 else 26.0, "gap": 13.5 if i < 3 else 16.0})

# they stop being fed; what is on the screen rises on and out
func close() -> void:
	for S in strands: S.feed = false

func where(S: Strand, y: float) -> float:
	var x: float = S.x0 + S.amp * sin(S.k * y + S.ph + S.w * S.tt)
	if S.maw and e != null:
		var q := clampf((420.0 - y) / (420.0 - S.top), 0.0, 1.0)
		q = q * q * (3.0 - 2.0 * q)
		x = lerpf(x, e.x + MAW.x, q)
	for m in mids:
		var big: bool = m == e
		var u: float = (y - m.y - 6.0) / (280.0 if big else 225.0)
		if absf(u) >= 1.0: continue
		var room: float = (138.0 if big else 98.0) * minf(1.0, (1.0 - u * u) * (1.0 - u * u) * 1.3)
		var sd := 1.0 if S.x0 >= m.x else -1.0
		var off: float = (x - m.x) * sd
		if off < 250.0: x = m.x + sd * (room + maxf(0.0, off) * (1.0 - room / 250.0))      # pressed together, in order, none laid on another
	return x

func lump(S: Strand, d0: float) -> float: return d0 / LUMP * TAU + S.tt * 1.5

func sow(S: Strand, d0: float, at_x: float = NAN, first: bool = false) -> void:
	S.n += 1
	var y := S.bot - (S.D - d0)
	g._rec_firing = true                       # the tide does not wait for a boss's recovery phrase
	var b = g.fire(where(S, y) if is_nan(at_x) else at_x, y, -PI / 2.0, S.v, false, 0)
	g._rec_firing = false
	if b == null: return
	b.life = 60.0
	b.tag = "strand"
	b.seq = int(d0 / S.gap)
	b.wt = 0.3
	var i := 0 if first else S.seeds.size() - 1
	if S.seeds.size() > 0 and not first and S.seeds[i].seen >= g.sim_n - 8: b.link = S.seeds[i]
	if first:
		if S.seeds.size() > 0: S.seeds[0].link = b
		S.seeds.push_front(b)
		S.ds.push_front(d0)
	else:
		S.seeds.append(b)
		S.ds.append(d0)

func _strands(dt: float) -> void:
	stp += 1
	var look := stp % 4 == 0
	var h := dt * 4.0
	var hot: float = 1.0 + 0.15 * g.heat
	if not g.alive: hot = 2.6                  # nobody is there to hurt: the tide is back up before you are
	var me: float = g.pos.x if g.alive else 180.0
	var low: bool = g.pos.y > 330.0 or not g.alive or g.enter_t > 0.0
	var keep: Array = []
	for S in strands:
		S.t += dt
		S.tt += dt * (0.2 + 0.8 * absf(tide))
		if S.t < TELL and not S.laid:
			# it is shy: the glow slides aside until it is not under you, and only then does the strand come
			var bx := where(S, S.bot)
			if low and absf(bx - me) < SHY:
				S.x0 += (1.0 if bx >= me else -1.0) * 150.0 * dt
				S.t = minf(S.t, TELL - 0.25)
			if S.feed: keep.append(S)
			continue
		S.x0 = move_toward(S.x0, S.home, 15.0 * dt)
		var dv: float = S.v * tide * hot * dt
		S.D += dv
		if S.feed and not S.laid:
			if tide > 0.0:
				while S.nd <= S.D:
					sow(S, S.nd)
					S.nd += S.gap
			elif tide < 0.0:
				while S.nd - S.gap > S.D + 14.0: S.nd -= S.gap
			if S.both:
				var hi: float = S.D - (S.bot - S.top)
				if S.D > S.bot - S.top: S.fed = true
				if tide > 0.0:
					while S.td + S.gap < hi - 4.0: S.td += S.gap
				elif tide < 0.0 and S.fed:
					while S.td - S.gap > hi:
						S.td -= S.gap
						sow(S, S.td, NAN, true)
		if look: _steer(S, h, dv / dt)
		if S.feed or S.seeds.size() > 0 or (S.laid and S.t < 14.0): keep.append(S)
	strands = keep

func _steer(S: Strand, h: float, vel: float) -> void:
	var i := 0
	var dead := 0
	for b in S.seeds:
		if b.seen < g.sim_n - 6 or b.life < 0.0:
			S.seeds[i] = null
			dead += 1
			i += 1
			continue
		var d0: float = S.ds[i]
		if b.wait > 0.0:                       # still a ghost at the muzzle: it takes its place in the line when it goes
			S.ds[i] = S.D - (S.bot - b.y)
			i += 1
			continue
		var l := lump(S, d0)
		var m := 0.5 - 0.5 * cos(l)
		var y: float = S.bot - (S.D + vel * h - d0) + 11.0 * sin(l + 1.5 * h)
		if S.maw and y < S.top + 6.0 and tide > 0.0:      # swallowed
			b.life = -1.0
			b.ext = 99
			gape = minf(1.0, gape + 0.10)
			i += 1
			continue
		var x := where(S, y)
		if S.laid: x = lerpf(b.p0, x, minf(1.0, b.age / 2.2)) if b.age < 2.2 else x
		b.vx = clampf((x - b.x) / h, -62.0, 62.0)      # it is shouldered aside, never whipped
		b.vy = clampf((y - b.y) / h, -150.0, 150.0)
		# the lump that travels up it: orbs in the middle, small beads where it is thin
		b.look = 2 if m > 0.70 else (0 if m > 0.16 else 22)
		b.r = 4.4 if m > 0.70 else 3.8
		b.wt = 0.10 + 0.85 * m
		b.face = -PI / 2.0
		i += 1
	if dead > 0:
		var s2: Array = []
		var d2: Array = []
		for j in S.seeds.size():
			if S.seeds[j] != null:
				s2.append(S.seeds[j])
				d2.append(S.ds[j])
		S.seeds = s2
		S.ds = d2

# the whole tide slows to a stop, hangs, sinks back past you, hangs, and comes on again. It waits up to 7 s for ink to have risen past you
func _breathe(dt: float) -> void:
	if breath < 1.0:
		breath += dt / 7.0
		var up := 0
		for S in strands: for b in S.seeds: if b.y < 330.0: up += 1
		if up >= 70: breath = 1.0
		if breath < 1.0: return
		breath = 1.0
		rp = 0.0
		tide_to = 0.0
		if g.mode == "bot": print("SWALLOW breath t=%.1f ink=%d" % [g.t, up])
	breath += dt
	if breath > 2.8 and breath < 4.7: tide_to = -1.0
	elif breath >= 4.7 and breath < 5.4: tide_to = 0.0
	elif breath >= 5.4:
		tide_to = 1.0
		breath = -1.0
		hold = false

# ---------------------------------------------------------------- red: slanted strings that fall between the strands

func lane() -> float:
	var X: Array = []
	for S in strands: if S.feed and not S.laid and S.x0 > -40.0 and S.x0 < 400.0: X.append(S.home)
	X.sort()
	var L: Array = []
	var last := -34.0
	for x in X + [394.0]:
		if x - last >= 52.0: L.append((x + last) / 2.0)
		last = x
	L = L.filter(func(q): return q > 12.0 and q < 348.0)
	if L.is_empty(): L = [40.0, 110.0, 180.0, 250.0, 320.0]
	L.sort_custom(func(a, b): return lanes_used.rfind(snappedf(a, 1.0)) < lanes_used.rfind(snappedf(b, 1.0)))
	var x: float = L[g.rng.randi() % mini(2, L.size())]
	lanes_used.append(snappedf(x, 1.0))
	if lanes_used.size() > 8: lanes_used.pop_front()
	return x

func string(x: float, y: float, way: float, n: int = 5) -> void:
	if g.mercy_t > 2.5: return
	var a := atan2(8.0, 11.0 * way)
	for i in n:
		var b = g.fire(x + (i - (n - 1) / 2.0) * 11.0 * way, y + (i - (n - 1) / 2.0) * 8.0, PI / 2.0, 98.0, true, 30)
		if b == null: continue
		b.face = a
		b.life = 14.0
		b.seq = i
		b.tag = "string"

# ---------------------------------------------------------------- ships

# the same diver, belly up: a mirror, not a rotation
func up_tex(k: String):
	if not flip.has(k):
		var im: Image = g.tex[k].get_image()
		if im.is_compressed(): im.decompress()
		im.flip_y()
		flip[k] = ImageTexture.create_from_image(im)
	return flip[k]

func _draw_up(f) -> void:
	var k: String = f.key + str(f.bk + 3)
	if not g.tex.has(k): return
	var d: Dictionary = g.dims[k]
	for i in 3: g.glow(Vector2(f.x, f.y + 20.0 + i * 7.0), 9.0 - i * 2.0, Color(1.0, 0.75, 0.45, 0.4))
	g.draw_texture_rect(up_tex(k), Rect2(Vector2(round(f.x - d.w / 2.0), round(f.y - d.h / 2.0)), Vector2(d.w, d.h)), false, g.foe_mod * g.white_k)

# a ship shot down beside you drops loose seeds (game.gd damage). Here they would be single shots out of nowhere, under your nose: none
func no_drops(q) -> void:
	while not g.shots.is_empty() and g.shots[-1].age == 0.0 and g.shots[-1].x == q.x and g.shots[-1].y == q.y: g.shots.pop_back()

# a fighter comes up from below, warned at the edge, passes you and slows above, where you can shoot it. With a wake it leaves a strand
# what comes up from below never kills by touch: it goes by beneath you and its bow wave shoulders you out of the way
func shove(q, half: float, reach: float, dt: float) -> void:
	if not g.alive or g.enter_t > 0.0 or not g.victory.is_empty(): return
	var dx: float = g.pos.x - q.x
	var dy: float = q.y - g.pos.y
	if absf(dx) >= half or dy < -reach * 0.5 or dy > reach: return
	g.pos.x += (1.0 if dx >= 0.0 else -1.0) * 230.0 * (1.0 - absf(dx) / half * 0.7) * dt

func overtake(x: float, wake: bool, late: float = 0.0) -> void:
	st.later(late, func():
		if absf(x - g.pos.x) < 52.0: x += 84.0 if x < 180.0 else -84.0
		comers.append({"x": x, "t": 0.0, "dur": 1.05, "w": 15.0})
		st.later(1.05, func(): _fighter(x, wake)))

func _fighter(x: float, wake: bool) -> void:
	var f = g.new_foe(st.DIVER_KEY, x, 690.0, 5.0, 220)
	f.banked = true
	f.boxes = [Vector3(0, -8, 14), Vector3(-20, 8, 8), Vector3(20, 8, 8)]
	f.drw = _draw_up
	var S: Strand = null
	if wake:
		S = rise(x, 40.0, {"laid": true, "amp": 17.0, "gap": 25.0, "feed": false, "ph": x * 0.1, "k": 0.03})
		S.t = 9.0
	f.d = {"ly": 690.0}
	f.touch = false
	f.after_die = no_drops
	var sd := 1.0 if x < 180.0 else -1.0
	f.upd = func(q, dt):
		var sp := 190.0 if q.y > 300.0 else lerpf(62.0, 190.0, clampf((q.y - 90.0) / 210.0, 0.0, 1.0))
		q.y -= sp * dt
		shove(q, 30.0, 60.0, dt)
		var vx: float = sd * 34.0 * sin(q.t * 1.7)
		if not wake: q.x += vx * dt
		q.bk = st.bank_idx(q, vx, 0.03, 2, dt)
		if q.y < -50.0: q.gone = true
		if S != null and q.y < 640.0 and q.y > 60.0 and q.d.ly - q.y >= S.gap:
			q.d.ly = q.y
			var d0: float = S.D - (S.bot - q.y - 26.0)
			sow(S, d0, q.x)
			if S.seeds.size() > 0: S.seeds[-1].p0 = q.x

# four of these hang high and let red strings go into the lanes between the strands. Shoot one and its lane is quiet
func dropper(side: float, late: float) -> void:
	st.later(late, func():
		var f = g.new_foe(st.DIVER_KEY, 180.0 - side * 250.0, 60.0, 14.0, 400)
		f.banked = true
		f.boxes = [Vector3(0, 12, 15), Vector3(-22, -8, 8), Vector3(22, -8, 8)]
		f.after_die = no_drops
		f.d = {"tx": lane(), "at": 1.7, "n": 0, "ty": 62.0 + 18.0 * (g.rng.randi() % 3), "x": 180.0 - side * 250.0}
		f.upd = func(q, dt):
			if q.t > 11.0:
				q.y -= 130.0 * dt
				q.d.tells = []
				if q.y < -50.0: q.gone = true
				return
			var px: float = q.x
			q.x = lerpf(q.x, q.d.tx, 1.0 - exp(-dt * 2.6))
			q.y = lerpf(q.y, q.d.ty + 6.0 * sin(q.t * 1.8), 1.0 - exp(-dt * 3.0))
			q.bk = st.bank_idx(q, (q.x - px) / maxf(dt, 0.001), 0.02, 3, dt)
			q.d.tells = [[q.d.at, 0.0, 30.0, 11.0]]
			if q.t >= q.d.at:
				q.d.at = q.t + 2.3
				q.d.n += 1
				if tide > 0.5: string(q.x, q.y + 34.0, 1.0 if q.d.n % 2 == 0 else -1.0)
				q.d.tx = lane())

# THE CLIMBER: a Warden comes up along one edge, brakes high and hangs there while the strands bend round it
func climber(x: float) -> void:
	comers.append({"x": x, "t": 0.0, "dur": 1.7, "w": 62.0})
	st.later(1.7, func():
		var f = g.new_foe("bio_r1_k3", x, 780.0, 260.0, 6000)
		f.big = true
		f.boxes = [Vector3(-2, 18, 34), Vector3(0, -40, 38), Vector3(-62, 60, 14), Vector3(62, 60, 14)]
		f.d = {"at": 6.8, "n": 0}
		f.touch = false
		mids.append(f)
		f.upd = func(q, dt):
			if q.t < 12.5: q.y -= minf(165.0, maxf(0.0, (q.y - 138.0) * 1.7)) * dt
			else: q.y -= minf(170.0, (q.t - 12.5) * 160.0) * dt
			q.x = x + 7.0 * sin(q.t * 0.8)
			if q.y > 200.0: shove(q, 88.0, 130.0, dt)
			elif not q.touch and g.pos.distance_to(Vector2(q.x, q.y)) > 130.0: q.touch = true
			if q.y < -190.0: q.gone = true
			q.d.tells = [[q.d.at, -65.0, 112.0, 14.0], [q.d.at, 65.0, 112.0, 14.0]] if q.t < 12.0 else []
			if q.t >= q.d.at and q.t < 12.0:
				q.d.at += 1.9
				q.d.n += 1
				var w := 1.0 if q.d.n % 2 == 0 else -1.0
				string(q.x - 65.0, q.y + 120.0, w)
				string(q.x + 65.0, q.y + 120.0, w)
		f.after_die = func(q):                # what it had swallowed spills out, slowly
			for i in 22: g.fire(q.x, q.y + 10.0, i * TAU / 22.0, 58.0, false, 0))

# ---------------------------------------------------------------- the boss: it comes up from underneath you

func _boss() -> void:
	hold = true
	e = g.new_foe("bio_b4", 180.0, 860.0, HP, 40000)
	e.big = true
	e.touch = false
	e.invuln = true
	e.boxes = [Vector3(0, -30, 60), Vector3(-72, -60, 34), Vector3(72, -60, 34), Vector3(0, 60, 34)]
	e.d = {"name": "SWALLOW", "bar": 1.0, "bare": true}
	e.draw_kind = "none"
	e.upd = _boss_tick
	e.drw = _draw_boss
	e.hit_at = func(q, _x, _y, dmg):      # a phase is fought, not skipped
		var fl: float = HP * (FLOOR[clampi(ph, 0, 3)] if ph < 3 else 0.10)
		if (ph < 3 or pt < 20.0) and q.hp - dmg < fl: q.hp = fl + dmg + 0.01
	e.on_die = _fall
	g.boss = e
	mids.append(e)                       # the strands part round the shadow as it climbs
	_go(0)

func _go(p: int) -> void:
	ph = p
	pt = 0.0
	step_n = 0
	arc_t = 2.2
	if g.mode == "bot": print("SWALLOW boss step %d t=%.1f hp=%.0f deaths=%d" % [p, g.t, e.hp, g.stats.deaths])

static func smooth(u: float) -> float:
	u = clampf(u, 0.0, 1.0)
	return u * u * (3.0 - 2.0 * u)

func _show(on: bool) -> void:
	e.invuln = not on
	e.draw_kind = "" if on else "none"

func once(at: float, n: int) -> bool:
	if pt < at or step_n != n: return false
	step_n += 1
	return true

func _boss_tick(q, dt: float) -> void:
	if q.dying: return
	pt += dt
	boss_t += dt
	q.d.bar = clampf(q.hp / HP, 0.0, 1.0)
	gape = maxf(0.0, gape - dt * 0.8)
	var at_floor: bool = ph in [1, 2] and q.hp <= HP * FLOOR[ph] + 1.0
	match ph:
		0:      # the shadow: it climbs past beneath you and touches nothing, then it is above you
			q.y = lerpf(860.0, HIGH, smooth(pt / 5.0))
			under = 1.0 - smooth((pt - 4.6) / 0.9)
			if once(4.6, 0):
				mids.erase(e)
				for S in strands:        # and then they lean in: it drinks
					S.maw = true
					S.top = HIGH + MAW.y
				g.shock(q.x, q.y + 40.0, 1.6, 1.0)
				g.sfx.play("sx_big_enemy", 0.9, 0.0, 0.7, 100)
				_show(true)
			if pt > 5.4: _go(1)
		1:      # it drinks: four strands run up into its mouth, and it gives them back as slow arcs with a door
			q.x = 180.0 + 20.0 * sin(pt * 0.5)
			q.y = HIGH + 5.0 * sin(pt * 0.9)
			if once(0.0, 0):
				rise(180.0, 76.0, {"maw": true, "top": HIGH + MAW.y, "amp": 24.0})
				st.supply_pod(300.0, {"core": true})
			if once(6.0, 1): overtake(20.0, false); overtake(340.0, false, 0.4)
			if once(12.5, 2): overtake(20.0, false); overtake(340.0, false, 0.4); overtake(180.0, false, 0.9)
			if pt > 4.0: _arcs(2.5)
			rp = 1.7 if pt > 5.0 else 0.0
			if pt > 21.0 or (at_floor and pt > 13.0): _go(2)
		2: _beneath(q, at_floor)
		3: _both(q)

# phase 2: it goes down past you on the side you are not on, and pours itself up from below. Your gun cannot reach it; your plates can
func _beneath(q, at_floor: bool) -> void:
	if once(0.0, 0):
		close()
		for S in strands: S.maw = false
		rp = 0.0
		sink_x = 52.0 if g.pos.x > 180.0 else 308.0
		comers.append({"x": sink_x, "t": 0.0, "dur": 1.5, "w": 92.0, "down": true})
		_show(false)
	if pt < 1.3:
		under = smooth(pt / 0.8) * 0.75
		q.x = lerpf(q.x, sink_x, 0.03)
	elif pt < 3.2: q.y = lerpf(HIGH, LOW, smooth((pt - 1.3) / 1.9))
	elif pt < 4.0: q.x = lerpf(sink_x, 180.0, smooth((pt - 3.2) / 0.8))
	if once(2.6, 1): dropper(1.0, 0.0); dropper(-1.0, 0.4)
	if once(3.6, 2):
		_show(true)
		e.boxes = [Vector3(0, -120, 40), Vector3(-72, -92, 36), Vector3(72, -92, 36)]
		for sd in [-1.0, 1.0]:
			for i in 3: rise(180.0 + sd * 78.0, 74.0, {"bot": 612.0, "amp": 25.0, "ph": i * TAU / 3.0 + sd, "k": 0.027, "gap": 17.0, "w": 0.5})
	if pt > 4.0 and pt < 90.0:
		under = move_toward(under, 0.0, 0.01)
		q.x = 180.0 + 34.0 * sin((pt - 4.0) * 0.55)
		for S in strands:
			if S.bot < BOT and S.feed: S.home = q.x + (78.0 if S.home > q.x else -78.0)
	if once(5.0, 3): rp = 1.6
	if once(9.0, 4): dropper(1.0, 0.0); st.supply_pod(180.0, {"core": true})
	if once(13.0, 5): dropper(-1.0, 0.0); dropper(1.0, 0.4)
	if pt < 90.0 and (pt > 19.0 or (at_floor and pt > 11.0)):
		pt = 100.0
		close()
		for i in 5: rise([180.0, 110.0, 250.0, 38.0, 322.0][i], 72.0, {"late": i * 0.25, "ph": i * 1.1})      # the last tide is already coming up round it
		mids.append(e)
		rp = 0.0
		_show(false)
	# and it always comes back
	if pt >= 100.0:
		under = move_toward(under, 1.0, 0.012)
		q.y = lerpf(LOW, HIGH, smooth((pt - 100.4) / 3.2))
		q.x = lerpf(q.x, 180.0, 0.01)
		if pt > 103.0:
			under = 1.0 - smooth((pt - 103.0) / 0.7)
			q.boxes = [Vector3(0, -30, 60), Vector3(-72, -60, 34), Vector3(72, -60, 34), Vector3(0, 60, 34)]
			_show(true)
			mids.erase(e)
			g.shock(q.x, q.y + 40.0, 1.3, 0.9)
			_go(3)

# phase 3: the whole tide runs into it. Every nine seconds everything stops together and trades direction
func _both(q) -> void:
	under = move_toward(under, 0.0, 0.012)
	q.x = 180.0 + 16.0 * sin(pt * 0.5) * minf(1.0, pt / 3.0)
	q.y = lerpf(q.y, HIGH + 5.0 * sin(pt * 0.9), 0.03)
	if once(0.0, 0):
		tide_rate = 3.6
		for S in strands:
			S.maw = true
			S.both = true
			S.top = HIGH + MAW.y
		swaps = 0
	var c := fmod(pt - 1.0, 9.0)
	var n := int((pt - 1.0) / 9.0)
	if n > swaps:
		swaps = n
		tide_to = 0.0
		gape = 1.0
		g.shock(q.x, q.y + 20.0, 0.9, 0.8)
		if n % 2 == 0: overtake(20.0, false, 1.0); overtake(340.0, false, 1.4)
		if n % 3 == 1: st.supply_pod(60.0 if g.pos.x > 180.0 else 300.0, {"core": true})
	if n > 0 and c > 0.8: tide_to = 1.0 if n % 2 == 0 else -1.0
	rp = 1.4 if tide > 0.9 and pt > 3.0 else 0.0
	if tide > 0.9 and pt > 3.5: _arcs(3.4)

# what it swallowed comes back: a slow arc of ink with one door
func _arcs(every: float) -> void:
	arc_t -= 1.0 / 120.0
	if arc_t < 0.55: gape = maxf(gape, 1.0 - arc_t / 0.55)
	if arc_t > 0.0: return
	arc_t = every
	arc_n += 1
	if g.mercy_t > 3.0: return
	var m: Vector2 = Vector2(e.x, e.y) + MAW
	var c := 23
	var door := [5, 14, 9, 17, 3, 11][arc_n % 6] as int
	var last = null
	for i in c:
		if i >= door and i < door + 4:
			last = null
			continue
		var a := PI / 2.0 + (i - (c - 1) / 2.0) * 0.112
		var b = g.fire(m.x + cos(a) * 24.0, m.y + sin(a) * 24.0, a, 60.0, false, 20)
		if b == null: continue
		b.wt = 0.9 - 0.5 * absf(i - (c - 1) / 2.0) / 11.0
		b.r = 4.0
		b.life = 14.0
		b.seq = i
		b.face = a + PI / 2.0
		b.link = last
		last = b

func _fall(q) -> void:
	q.dying = true
	q.dead = false
	q.hp = 1.0
	close()
	rp = 0.0
	tide_to = 1.0
	g.clear_shots()
	strands.clear()
	g.hold("phase")
	for i in 7:
		st.later(i * 0.2, func(): g.explode(e.x + [-70, 60, 10, -40, 80, -10, 0][i], e.y + [-60, 20, -110, 60, -90, 80, 0][i], 1.5 + 0.15 * i))
	st.later(1.6, func():
		e.dying = false
		e.dead = true
		finish(e.x, e.y, boss_t))

# ---------------------------------------------------------------- the rule of the place, every step

func step(dt: float) -> void:
	tide = move_toward(tide, tide_to, dt * tide_rate)
	if was_alive and not g.alive:              # the screen was wiped: every strand waits for you, and glows again before it comes
		for S in strands:
			S.seeds.clear()
			S.ds.clear()
			S.fed = false
			S.t = minf(S.t, 0.0)
			S.D = 0.0
			S.nd = 0.0
			S.td = 0.0
	was_alive = g.alive
	_strands(dt)
	for q in comers: q.t += dt
	comers = comers.filter(func(q): return q.t < q.dur)
	mids = mids.filter(func(m): return not m.dead and not m.gone)
	if breath >= 0.0: _breathe(dt)
	if rp > 0.0 and tide > 0.5:
		rt -= dt
		if rt <= 0.0:
			rt = rp
			string(lane(), -22.0, 1.0 if g.rng.randf() < 0.5 else -1.0)
	# the strings hang and trade direction with everything else in the last phase
	if ph == 3 and stp % 4 == 0:
		for b in g.shots: if b.red and b.tag == "string": b.vy = 98.0 * tide if tide >= 0.0 else 74.0 * tide
	# full: the throat carries you up, toward the red
	var full: bool = g.alive and g.enter_t <= 0.0 and g.plate_count() >= 36 and tide > 0.2 and g.victory.is_empty()
	lift = move_toward(lift, 1.0 if full else 0.0, dt * (1.2 if full else 4.0))
	if g.alive and g.enter_t <= 0.0 and g.victory.is_empty():
		if lift > 0.0 and g.pos.y > 270.0: g.pos.y -= LIFT * lift * dt
		# it breathes out: you cannot sit on its brow
		if ph == 2 and pt > 4.0 and pt < 90.0 and g.pos.y > 505.0:
			blow = clampf((g.pos.y - 505.0) / 35.0, 0.0, 1.0)
			g.pos.y -= 185.0 * blow * dt
		else: blow = move_toward(blow, 0.0, dt * 3.0)

# ---------------------------------------------------------------- drawing

func _draw_boss(q) -> void:
	var c := Vector2(q.x, q.y)
	var k := 1.0 - under
	if under > 0.02:      # a rim of light round the shadow, so its shape reads against the dark
		for o in [Vector2(-3, 0), Vector2(3, 0), Vector2(0, -3), Vector2(0, 3)]: g._spr("bio_b4", c + o, 1.0, Color(6.0, 1.7, 3.6, 0.30 * under))
	g._spr("bio_b4", c, 1.0, Color(lerpf(0.42, 1.0, k), lerpf(0.14, 1.0, k), lerpf(0.30, 1.0, k), 1.0))
	g._spr("bio_b4_glow", c, 1.0, Color(1, 1, 1, 0.25 + 0.5 * maxf(gape, under)))
	if gape > 0.02:
		g.glow(c + MAW, 20.0 + 26.0 * gape, Color(PINK, 0.35 * gape + 0.1))
		g.glow(c + MAW, 8.0 + 8.0 * gape, Color(1.0, 0.88, 0.95, 0.5 * gape))

func draw_back() -> void:
	if e != null and not e.dead and e.draw_kind == "none":
		var c := Vector2(e.x, e.y)
		for q in [Vector2(-50, -70), Vector2(50, -70), Vector2(0, 40)]: g.glow(c + q, 120.0, Color(PINK, 0.10 + 0.03 * sin(g.t * 3.0)))
		_draw_boss(e)
	var up := maxf(lift, blow)
	if up > 0.02:      # the pull, seen: threads of light running up round you
		for i in 12:
			var x: float = g.pos.x + (i - 5.5) * 9.0
			var y: float = g.pos.y + 90.0 - fposmod(g.t * 150.0 + i * 47.0, 190.0)
			var a: float = up * 0.55 * (1.0 - absf(y - g.pos.y) / 105.0)
			if a > 0.0: g.draw_rect(Rect2(round(x), round(y), 1.0, 13.0), Color(1.0, 0.74, 0.86, a))

func draw_front() -> void:
	for S in strands:
		if S.laid or S.t < 0.0 or not S.feed: continue
		var u := clampf(S.t / TELL, 0.0, 1.0)
		var x := where(S, S.bot)
		var y: float = minf(S.bot, 640.0)
		var a := 0.55 * smooth(u * 1.4) if S.t < TELL + 0.6 else 0.26 + 0.08 * sin(g.t * 4.0 + S.ph)
		g.glow(Vector2(x, y), 26.0 + 22.0 * smooth(u), Color(PINK, a))
		g.glow(Vector2(x, y), 9.0 + 7.0 * u, Color(1.0, 0.86, 0.94, a))
	for q in comers:
		if int(q.t * 8.0) % 2 == 1: continue
		var down: bool = q.has("down")
		for k in 3:
			var y: float = 634.0 - k * 10.0 if not down else 300.0 + k * 22.0
			var s := 7.0 if not down else -14.0
			var pts := PackedVector2Array([Vector2(q.x - q.w * 0.72, y + s), Vector2(q.x, y - s * 0.4), Vector2(q.x + q.w * 0.72, y + s)])
			g.draw_polyline(pts, g.C_INK, 6.0)
			g.draw_polyline(pts, g.C_AMBER, 3.0)
