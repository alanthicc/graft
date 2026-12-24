extends RefCounted
# THE STORM: the Gunship's minute as a true bullet hell (Pat, Dec 23 3:49 PM: "The screen is filled with patterns and shapes of bullets
# of different sizes and you are weaving and dodging and shooting and the music is building, and you're caught in that one moment you
# dont think you escape and you clear the screen ... and it buys you a little breathing room and you're right back again").
# Fever only, FV.storm (0 = helixGunship.gd as it was). The ship, its art and its swarms are the same.
# The rules it is written by:
#   many and slow. 55 to 100 px/s, never aimed fast. It looks impossible and it is not.
#   three sizes at three speeds: ribbons of ink you slalom between, big eyes that drift, giants you go round. No red bars across them.
#   grafting carves a way through it, it does not empty it.
#   a big throw buys BREATH seconds in which nothing is fired, then it comes back a step thicker (s.lv).
# ITS HAND (Pat, Dec 23: "you dont have to put EVERY bullet type into one enemies bullet patterns ... it would get boring"): ink and halos, and red
# beads you slip between. Seeds are the Ossuary's, rice and lances the Admiral's; the cell (FV.big_look 3) is kept for a later stage.
# Five movements: 0 open, 1 the weave, 2 the lattice, 3 the squeeze (the song thins out), 4 everything (the song slams back in).
const CX := 180.0
const TY := 118.0
const BREATH := 1.1
const LEN := [8.0, 15.0, 16.0, 7.0, 24.0]          # s: the longest each movement lasts
const FLOOR := [0.84, 0.62, 0.38, 0.30, 0.0]       # share of its health at which it moves on (after MIN s); it cannot drop below it before
const MIN := [6.0, 11.0, 12.0, 7.0, 13.0]

var st
var g
var e
var mv := -1
var mt := 0.0
var T := 0.0
var lv := 0                             # one step for each big throw
var rel := 0
var breath := 0.0
var tm := {}
var pens := {}
var over := false
var wave := 0
var veins := false
var by := 66.0                          # how far under its middle the bar leaves

func spawn(stage, _a: Array) -> void:
	st = stage
	g = st.g
	st.hold_timeline = true
	st.pop_quiet = maxf(st.pop_quiet, 80.0)
	g.bg.rush = 1.0
	e = st.gunship(CX, {"hold": 90.0, "hp": 1900.0, "ty": TY, "mute": true, "tur_hp": 60.0})
	rel = g.stats.releases
	var base: Callable = e.upd
	e.upd = func(_e, dt):
		base.call(e, dt)
		if e.gone:
			_end()
			return
		if not e.d.arrived or e.t > e.hold: return
		if g.FV.flow > 0.0:                  # it flies with you: long slow reaches across the sky, not a parking place
			var u: float = minf(1.0, e.tt / 4.0)
			e.x = CX + 46.0 * u * sin(e.tt * 0.46)
			e.y = TY + 10.0 * u * sin(e.tt * 0.92)
			if st.lean_on: e.bk = clampi(roundi(cos(e.tt * 0.46) * 2.3), -2, 2)      # the art has two leans each way; a third drew nothing at all (Pat, Dec 23)
		else:
			e.x = CX + 9.0 * sin(e.tt * 0.8)
			e.y = TY + 4.0 * sin(e.tt * 1.7)
			if st.lean_on: e.bk = clampi(roundi(cos(e.tt * 0.8) * 2.3), -2, 2)
		if e.tt > 0.5: _play(dt)
	e.after_die = func(_e):
		g.clear_shots()                     # you outlasted it: every bullet on the screen turns to gold
		if g.mode == "bot": print("STORM killed at %.1f" % T)
		_end()

func _end() -> void:
	if over: return
	over = true
	g.bg.rush = 0.0
	if g.FV.flow > 0.0:                      # the next wave is already coming in while it burns
		st.pop_quiet = 0.0
		st.hold_timeline = false
		return
	st.pop_quiet = 2.0
	st.later(1.2, func(): st.hold_timeline = false)

func _go(n: int) -> void:
	mv = n
	veins = n > 0
	mt = 0.0
	tm.clear()
	pens.clear()
	if g.mode == "bot": print("STORM movement %d at %.1f hp %.0f lv %d" % [n, T, e.hp, lv])
	if n == 3: g.sfx.hush()
	elif n == 4: g.sfx.drop()

func _play(dt: float) -> void:
	T += dt
	mt += dt
	if mv < 0: _go(0)
	if mv < 4:
		if e.hp < e.hp0 * FLOOR[mv]: e.hp = e.hp0 * FLOOR[mv]
		if mt >= LEN[mv] or (mt >= MIN[mv] and e.hp <= e.hp0 * FLOOR[mv] + 0.5): _go(mv + 1)
	elif mt < MIN[4] and e.hp < e.hp0 * 0.06: e.hp = e.hp0 * 0.06      # one lucky throw does not end the last movement
	elif mt >= LEN[4]:
		e.hold = e.t
		return
	var hush := beat(dt)
	_swarm()
	if hush: return
	var calm: bool = g.mercy_t > 0.0            # just back from a death: the ribbons go on, the rest waits
	var gl := gun(-1.0)
	var gr := gun(1.0)
	var m := gun(0.0)
	match mv:
		0:
			# rings of halos, wide apart, and the first few strokes
			ring("eye", 1.2, m, 18 + lv, 68.0, 40)
			ribbons("a", dt, m, 7, 0.32, 88.0, 0.12, 0.13, 4.8, 12, 6)
		1:
			# the weave: channels that swing from side to side. Ride one down, the halos come through the middle of it
			ribbons("a", dt, m, 11 + lv, 0.225 - 0.007 * lv, 92.0, 0.20, 0.12, 4.4, 0, 0)
			if not calm: fan("eye", 1.5, m, 6, 0.43, 60.0, 40)
		2:
			# the lattice: both guns write across each other in long dashes, a door wherever two dashes miss
			ribbons("l", dt, gl, 9 + lv / 2, 0.23, 80.0, 0.26, 0.12, 6.2, 12, 5)
			ribbons("r", dt, gr, 9 + lv / 2, 0.23, 80.0, -0.26, 0.12, 6.2, 12, 5)
			if not calm: fan("giant", 2.2, m, 4, 0.55, 52.0, 41)
		3:
			# the squeeze: curtains of ink lean in from both sides, and between you and them falls a picket of red, broken by gaps
			# that swap sides. Halos make the middle no place to stay: slip a gap and ride the ink, or hold and thread the halos
			# (two solid red beams stood here. Pat, Dec 23: "a solid barrier keeping you from the pink bullets where you could opt to
			# ride them or not ... of no consequence or benefit". Red is the price of the pink, never a wall in front of it)
			var u := clampf(mt / 5.5, 0.0, 1.0)
			var half: float = lerpf(150.0, 66.0, u * u * (3.0 - 2.0 * u))
			walls(half + 34.0)
			if not calm: pickets(half)
			if not calm: fan("eye", 0.95 - 0.35 * u, m, 3, 0.22, 74.0, 40)
		4:
			# everything
			ribbons("a", dt, m, 11 + lv, 0.215 - 0.007 * lv, 84.0, 0.17, 0.13, 5.0, 15, 4)
			ring("eye", 1.35 - 0.07 * lv, m, 22 + lv, 62.0, 40)
			if not calm: fan("giant", 3.2, m, 5, 0.46, 50.0, 41)
			ribbons("l", dt, gl, 4, 0.34, 104.0, 0.20, 0.12, 3.9, 9, 9)
			ribbons("r", dt, gr, 4, 0.34, 104.0, -0.20, 0.12, 3.9, 9, 9)

# shared with the other storms (ossuaryStorm.gd): counts the throws, keeps the beads pointing along their strokes. True = hold fire
func beat(dt: float) -> bool:
	if g.stats.releases > rel:
		rel = g.stats.releases
		if g.stats.rel_last >= 12:
			breath = BREATH
			if g.FV.strain <= 0.0: lv = mini(lv + 1, 5)
	breath = maxf(0.0, breath - dt)
	if g.FV.strain > 0.0: lv = int(g.strain)      # how thick a storm is written is the infection's doing
	# every bead points along its stroke, wherever the wave has carried it
	if g.sim_n % 4 == 0:
		for b in g.shots:
			if b.link != null and b.link.seen >= g.sim_n - 1 and (b.look == 20 or b.look == 21):
				var to := Vector2(b.link.x - b.x, b.link.y - b.y)
				if to.length_squared() < 700.0: b.face = to.angle()
	if breath > 0.0 or not g.alive:
		for k in pens: pens[k] = null           # the stroke is broken off, not joined across the gap
		return true
	return false

func gun(sd: float) -> Vector2: return Vector2(e.x + sd * 63.0, e.y + (34.0 if sd != 0.0 else 58.0))

func due(k: String, every: float) -> bool:
	if mt < tm.get(k, 0.35): return false
	tm[k] = maxf(mt, tm.get(k, 0.0)) + every
	return true

# n strokes side by side, step rad apart, the whole hand swinging amp rad either way in per seconds: on the page they are waves with
# a lane between each two. on/off: beads written and left out, in turn from stroke to stroke, so there are doors (0 = unbroken)
func ribbons(k: String, _dt: float, p: Vector2, n: int, step: float, spd: float, amp: float, every: float, per: float, on: int, off: int) -> void:
	if not due(k, every): return
	var c: int = int(tm.get(k + "#", 0))
	tm[k + "#"] = c + 1
	var sw := amp * sin(mt * TAU / per)
	for i in n:
		var pk := k + str(i)
		if on > 0 and posmod(c + (i % 2) * ((on + off) / 2), on + off) >= on:
			pens[pk] = null
			continue
		var a := PI / 2.0 + (i - (n - 1) / 2.0) * step + sw
		if red_at(c + i * 11, i):
			vein(p, a, spd, c)
			pens[pk] = null
			continue
		var w := 0.45 + 0.45 * absf(cos(mt * TAU / per))
		var b = g.fire(p.x, p.y, a, spd, false, 20 if w > 0.70 else 21)
		if b == null: continue
		b.wt = w
		b.r = 4.2 if w > 0.70 else 3.6
		b.life = 14.0
		b.seq = c
		b.face = a
		b.link = pens.get(pk)
		pens[pk] = b

# the ink runs red for six beads in every twenty-seven: ride the pink, step off for the blade. Not in the opening, not after a death
func red_at(c: int, _i: int) -> bool:
	return g.FV.vein > 0.0 and veins and g.mercy_t <= 0.0 and posmod(c, 27) < 6

func vein(p: Vector2, a: float, spd: float, c: int) -> void:
	var b = g.fire(p.x, p.y, a, spd, true, 30)
	if b == null: return
	b.face = a
	b.life = 14.0
	b.seq = c

# THE PALETTE (Pat, Dec 23: "I want to use all shapes, and dont be afraid to mix in lasers too"). Each shape has one job:
#   petals and drops, linked = ink: slow, you ride it          eyes and giants = stones: slowest, you go round them
#   round seeds = a turning rosette, small and many             rice = rain: the quickest pink, always straight, always in a sheet
#   red veins in the ink = blades, step off                     red darts = the one thing aimed at you: three, after a flash
#   a pink beam = ride its edge for plates                      a red beam = a wall
func seeds(k: String, p: Vector2, n: int, spd: float, w: float, every: float) -> void:
	if not due(k, every): return
	var c: int = int(tm.get(k + "#", 0))
	tm[k + "#"] = c + 1
	var a0: float = float(tm.get(k + "a", 0.0)) + w * every
	tm[k + "a"] = a0
	if posmod(c, 13) > 8: return             # it turns in bursts, so there are ways through
	for i in n:
		var b = g.fire(p.x, p.y, a0 + i * TAU / n, spd, false, 0)
		if b != null: b.life = 14.0

func rice(k: String, every: float, p: Vector2, n: int, step: float, spd: float) -> void:
	if not due(k, every): return
	var c: int = int(tm.get(k + "#", 0))
	tm[k + "#"] = c + 1
	var lean := 0.16 * sin(c * 1.9)
	for r in 2:                              # a sheet is two rows deep, the second in the gaps of the first
		for i in n - r:
			var a := PI / 2.0 + (i - (n - 1 - r) / 2.0) * step + lean
			var b = g.fire(p.x - cos(a) * 15.0 * r, p.y - sin(a) * 15.0 * r, a, spd, false, 1)
			if b != null: b.life = 12.0

func darts(k: String, every: float, p: Vector2) -> void:
	if not due(k, every): return
	g.spark(p.x, p.y, 10, Color8(255, 120, 90), 120.0)
	var o := p - Vector2(e.x, e.y)
	st.later(0.42, func():
		if e.dead or e.gone or not g.alive: return
		var q := Vector2(e.x, e.y) + o
		var a: float = g.aim(q.x, q.y)
		for r in 3:
			for s in ([0.0] if r != 1 else [-0.10, 0.10]):
				g.fire(q.x - cos(a) * 14.0 * r, q.y - sin(a) * 14.0 * r, a + s, 178.0, true, 3))

# a beam from each gun, starting wide and swinging in to the middle
func beams(k: String, every: float, warn: float, burn: float, wide: float, av: float, red: bool) -> void:
	if not due(k, every): return
	for sd in [-1.0, 1.0]:
		var o := gun(sd)
		g.laser(e, o.x - e.x, o.y - e.y, PI / 2.0 - sd * wide, sd * av, warn, burn, 4.0, red)

# the pickets: a file of red down the inside of each curtain, five beads and then a gap the ship fits through with room (about 95 px).
# The two sides take turns, so the way out on the left is open while the right is shut
func pickets(half: float) -> void:
	if not due("pk", 0.10): return
	var c: int = int(tm.get("pk#", 0))
	tm["pk#"] = c + 1
	for sd in [-1.0, 1.0]:
		if posmod(c + (7 if sd > 0.0 else 0), 14) >= 5: continue
		var b = g.fire(CX + sd * half + 12.0 * sin(mt * 2.6), e.y + 40.0, PI / 2.0, 108.0, true, 30)
		if b == null: continue
		b.face = PI / 2.0
		b.life = 14.0
		b.seq = c

func big(b, look: int) -> void:
	if b == null: return
	b.look = look
	b.r = 11.0 if look == 40 else 19.0
	b.life = 16.0

# n strokes that turn all the way round, w rad/s: a slow pinwheel of ink
func spiral(k: String, p: Vector2, n: int, spd: float, w: float, every: float) -> void:
	if not due(k, every): return
	var c: int = int(tm.get(k + "#", 0))
	tm[k + "#"] = c + 1
	var a0: float = float(tm.get(k + "a", 0.6)) + w * every
	tm[k + "a"] = a0
	for i in n:
		var pk := k + str(i)
		if red_at(c + i * 11, i):
			vein(p, a0 + i * TAU / n, spd, c)
			pens[pk] = null
			continue
		var u := 0.62 + 0.33 * sin(c * 0.21 + i)
		var b = g.fire(p.x, p.y, a0 + i * TAU / n, spd, false, 20 if u > 0.70 else 21)
		if b == null: continue
		b.wt = u
		b.r = 4.2 if u > 0.70 else 3.6
		b.life = 14.0
		b.seq = c
		b.face = a0 + i * TAU / n
		b.link = pens.get(pk)
		pens[pk] = b

func ring(k: String, every: float, p: Vector2, n: int, spd: float, look: int) -> void:
	if not due(k, every): return
	var c: int = int(tm.get(k + "#", 0))
	tm[k + "#"] = c + 1
	for i in n: big(g.fire(p.x, p.y, PI / 2.0 + (i + 0.5 * (c % 2)) * TAU / n, spd, false, 2), look)

func fan(k: String, every: float, p: Vector2, n: int, step: float, spd: float, look: int) -> void:
	if not due(k, every): return
	var c: int = int(tm.get(k + "#", 0))
	tm[k + "#"] = c + 1
	for i in n: big(g.fire(p.x, p.y, PI / 2.0 + (i - (n - 1) / 2.0 + (0.5 if c % 2 == 1 else 0.0) - 0.25) * step, spd, false, 2), look)

# NOT USED IN THE STORMS. Pat, Dec 23 (v26): they "break up the beauty of the firing patterns"; only for an encounter built round them,
# with dozens. The blade: one straight red bar from wall to wall with one wide door, never far from the last
func bar(k: String, every: float, spd: float) -> void:
	if not due(k, every): return
	var d: float = tm.get(k + "x", CX)
	d = clampf(d + g.rng.randf_range(-90.0, 90.0), 70.0, 290.0)
	tm[k + "x"] = d
	var row: Array = []
	var x := -92.0
	while x <= 452.0:
		if absf(x - d) > 40.0:
			var b = g.fire(x, e.y + by, PI / 2.0, spd, true, 30)
			if b != null:
				b.face = 0.0
				b.seq = int(x / 13.0)
				b.life = 14.0
				row.append(b)
		x += 13.0
	var w := 0.0                            # a blade is straight: it leaves all at once
	for b in row: w = maxf(w, b.wait)
	for b in row: b.wait = w

# curtains: four strokes a side, hung from the edge of the field inward, swaying together
func walls(half: float) -> void:
	if not due("w", 0.10): return
	for sd in [-1.0, 1.0]:
		for q in 4:
			var pk := "w%d%d" % [int(sd), q]
			var b = g.fire(CX + sd * (half + 34.0 * q) + 12.0 * sin(mt * 2.6), e.y + 40.0, PI / 2.0, 108.0, false, 20)
			if b == null: continue
			b.wt = 0.95 - 0.18 * q
			b.r = 4.4 - 0.4 * q
			b.face = PI / 2.0
			b.seq = int(mt * 10.0) + q * 4
			b.link = pens.get(pk)
			pens[pk] = b

# the same two swarms as before, holding their fire: something to shoot, and something for a throw to hit
func _swarm() -> void:
	if (mv == 3 and g.FV.flow <= 0.0) or not due("swarm", 4.2 if g.FV.flow <= 0.0 else 3.4): return
	wave += 1
	var way := -1.0 if wave % 2 == 0 else 1.0
	if wave % 2 == 1:
		for i in 7: st.flier(func(u): return Vector2(CX + 120.0 * way * sin(u * 1.9), -40.0 + 190.0 * sin(u * 0.95)), 3.4, i * 0.17, -1.0, Callable(), 3.0)
	else:
		for i in 5:
			for d in [-1.0, 1.0]: st.flier(func(u): return Vector2(CX + d * (230.0 - 190.0 * u), 300.0 - 130.0 * sin(u * 1.35)), 2.5, i * 0.16, -1.0, Callable(), 3.0)
