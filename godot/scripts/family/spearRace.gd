extends RefCounted
# THE RACE (trial, Jan 1 2027): in the fast stretch over the storm three Spears fall in ahead of you and hold your speed. They weave
# round each other and every one trails a stroke of ink, so the three of them plait a braid down the whole screen, and you fly in it.
# Three parts, no stop between: the braid (wide, slow, doors in the strokes), the rope (they close up and spin tight down the middle), the dive (they let go and drop past you one after the other).
# The drawing is made by the ships' own flight, so a ship shot down takes its stroke with it: the braid loses a strand and you have room.
# Hand: ink, stones, and one long red cast at a time, straight down the thrower's own lane after a flash.
const WIDE := 10.0                      # s of braid
const ROPE := 7.0                       # s of rope
const INK := 104.0                      # px/s: many and slow
const HP := 500.0

var st
var g
var ships: Array = []
var T := -1.0                           # s since the three are in place
var ph := 0.0
var over := false
var c := 0                              # beads written
var tm := {}
var turn := 0.0
var cast := {}                          # who throws next, and when

func spawn(stage, _a: Array) -> void:
	st = stage
	g = st.g
	st.hold_timeline = true
	st.pop_quiet = maxf(st.pop_quiet, 30.0)
	g.bg.rush = 1.0
	var fm = st.form(3, "WING", 1200)
	for i in 3:
		var f = st._join(st.spear(180.0 + (i - 1) * 90.0, {"ty": 100.0, "hp": HP, "hold": 90.0, "hand": {"at": 1e9}}), fm)
		f.d.pen = null
		var base: Callable = f.upd
		f.upd = func(e, dt):
			if e.t >= e.hold or T < 0.0:
				base.call(e, dt)
				return
			var was: float = e.x
			var q: Vector2 = place(i)
			var k := 1.0 - exp(-dt * 9.0)
			e.x = lerpf(e.x, q.x, k)
			e.y = lerpf(e.y, q.y, k)
			e.tt += dt
			e.bk = st.bank_idx(e, (e.x - was) / maxf(dt, 0.0001), 0.036, 3, dt)
			e.d.tells = [[cast.at, 0.0, 65.0, 15.0]] if cast.get("who") == e and cast.at > e.t else []
		ships.append(f)
	_run()

# one clock for the three of them, carried by the first that is still flying
func _run() -> void:
	var last := [g.t]
	var step := [Callable()]
	step[0] = func():
		if over: return
		var dt: float = g.t - last[0]
		last[0] = g.t
		_tick(dt)
		if not over: st.later(0.0, step[0])
	st.later(1.0, step[0])

func amp() -> float:      # wide, then tight
	return lerpf(108.0, 40.0, smoothstep(WIDE, WIDE + 1.6, T))

func place(i: int) -> Vector2:
	var a := ph + i * TAU / 3.0
	var open := smoothstep(0.0, 1.2, T)
	return Vector2(180.0 + lerpf((i - 1) * 90.0, amp() * sin(a), open), 96.0 + 24.0 * cos(a) * open)

func up(f) -> bool: return not f.dead and not f.gone and f.t < f.hold

func due(k: String, every: float) -> bool:
	if T < tm.get(k, 0.3): return false
	tm[k] = maxf(T, tm.get(k, 0.0)) + every
	return true

func _tick(dt: float) -> void:
	var left := ships.filter(func(f): return not f.dead and not f.gone)
	if left.is_empty():
		_end()
		return
	if T < 0.0:
		T = 0.0
	T += dt
	var rope := smoothstep(WIDE, WIDE + 1.6, T)
	ph += TAU / lerpf(6.6, 3.0, rope) * dt
	if T >= WIDE + ROPE:
		# the dive: one after the other, from the outside in
		var n := 0
		for f in left:
			if f.t < f.hold:
				f.hold = f.t + 0.05 + n * 0.55
				n += 1
		_end()
		return
	var calm: bool = g.mercy_t > 0.0
	if due("ink", 0.105): _ink(rope)
	_brush(rope)
	if not calm and T > 2.4 and T < WIDE + ROPE - 1.2 and due("cast", 2.6): _cast()

func mouth(f) -> Vector2: return Vector2(f.x, f.y + 65.0)

func _ink(rope: float) -> void:
	c += 1
	var lad: int = g.boss_ladder()
	for i in 3:
		var f = ships[i]
		if not up(f): continue
		# doors: each strand leaves four beads out of sixteen, each at its own height
		if posmod(c + i * 5, 16) >= 12:
			f.d.pen = null
			continue
		var m := mouth(f)
		# a hotter run turns a stretch of one strand red: the blade in the braid
		if lad > 1 and g.mercy_t <= 0.0 and posmod(c / 16 + i, 3) == 0 and posmod(c + i * 5, 16) < mini(2 + lad, 7):
			var r = g.fire(m.x, m.y, PI / 2.0, INK, true, 30)
			if r != null:
				r.face = PI / 2.0
				r.seq = c
				r.life = 14.0
			f.d.pen = null
			continue
		var w := 0.55 + 0.40 * absf(cos(ph + i * TAU / 3.0)) * (1.0 - 0.3 * rope)      # thick where it crosses the middle, thin on the bend
		var b = g.fire(m.x, m.y, PI / 2.0, INK, false, 20 if w > 0.70 else 21)
		if b == null: continue
		b.wt = w
		b.r = 4.2 if w > 0.70 else 3.6
		b.life = 14.0
		b.seq = c
		b.face = PI / 2.0
		b.link = f.d.pen
		f.d.pen = b

# two of them brush past each other at every crossing of the braid, and a ring of stones bursts off the spot. Shoot ships down and the
# crossings go with them: the last one flying alone throws none
func _brush(rope: float) -> void:
	for i in 3:
		var p = ships[i]
		var q = ships[(i + 1) % 3]
		if not up(p) or not up(q): continue
		var s := signf(p.x - q.x)
		var k := "b%d" % i
		var was: float = tm.get(k, s)
		if s != 0.0: tm[k] = s
		if s == was or T < 1.4 or g.mercy_t > 0.0: continue
		var n := 10 if rope < 0.5 else 7
		var m := Vector2((p.x + q.x) / 2.0, maxf(p.y, q.y) + 20.0)
		turn += 0.5
		for j in n:
			var b = g.fire(m.x, m.y, PI / 2.0 + (j + turn) * TAU / n, 72.0, false, 2)
			if b == null: continue
			b.look = 40
			b.r = 11.0
			b.life = 16.0

# the cast: the one nearest you in line flashes, then its long gun throws one straight red stroke down its own lane
func _cast() -> void:
	var best = null
	for f in ships:
		if up(f) and (best == null or absf(f.x - g.pos.x) < absf(best.x - g.pos.x)): best = f
	if best == null: return
	cast = {"who": best, "at": best.t + 0.75}
	st.later(0.75, func():
		if over or not up(best) or g.mercy_t > 0.0: return
		var m := mouth(best)
		for j in 8:
			var b = g.fire(m.x, m.y - j * 9.0, PI / 2.0, 205.0, true, 30)
			if b == null: continue
			b.face = PI / 2.0
			b.seq = j
			b.wait = 0.0)

func _end() -> void:
	if over: return
	over = true
	g.bg.rush = 0.0
	st.pop_quiet = 0.0
	st.hold_timeline = false
