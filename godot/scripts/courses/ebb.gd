extends "res://scripts/courses/course.gd"
# EBB. Every few seconds the tide turns, and every bullet slides back up the way it came.
# The one rule: g.tide_k is the bullets' clock. It runs, slackens to a stop (the warning), runs backwards, slackens, and runs again. A pattern
# is met twice, once each way; pink you missed comes back past you and can be grafted then; what piled up below you rises through you.
# Nothing is fired into the ebb. What had already left the bottom of the screen stays gone. The stars run backwards with it.
const FLOW := 5.0
const SLACK := 0.5                    # s to slow to a stop, the same again to get going
const STILL := 0.25
const EBB := 1.35
const BACK := -0.95

var tt := -99.0                        # s into this tide; the first one waits for the first bullets
var flow_len := FLOW
var ebb_len := EBB
var turned := 0
var going := true                      # which way it last ran
var pen = null
var boss_e = null
var mt := 0.0                          # writing time: stands still while the tide is out

func beats() -> Array:
	return [
		[0.0, "THE FIRST TIDE", func(): _curtain(7, 1.0, 15)],
		[2.0, "", func(): st.supply_pod(90.0, {"drop": "core"})],
		[9.5, "", func(): _wave(1.0)],
		[11.0, "HOOKS", func(): _hooks([80.0, 280.0])],
		[15.0, "", func(): st.supply_pod(270.0, {"drop": "core"})],
		[19.0, "", func(): _curtain(7, 0.0, 12)],
		[24.0, "", func(): _hooks([50.0, 180.0, 310.0])],
		[27.0, "", func(): _wave(-1.0)],
		[33.0, "THE LOOM", func(): _loom()],
		[37.0, "", func(): _wave(1.0)],
		[41.0, "", func(): _wave(-1.0)],
		[45.0, "THE LANTERN BEARER", _mid],
		[50.0, "", func(): _curtain(5, 1.0, 9)],
		[55.0, "", func(): _hooks([40.0, 320.0])],
		[59.0, "", func(): _wave(1.0)],
		[64.0, "SPRING TIDE", func(): _loom()],
		[66.0, "", func(): _pickets(2)],
		[69.0, "", func(): _curtain(7, 0.0, 14)],
		[73.0, "", func(): _hooks([50.0, 180.0, 310.0])],
		[78.0, "", func(): st.supply_pod(180.0, {"drop": "core"})],
		[77.0, "", func(): _wave(-1.0)],
		[80.0, "", func(): _wave(1.0)],
		[80.5, "", func(): _hooks([80.0, 280.0])],
		[82.0, "", func(): _curtain(5, 0.0, 9)],
		[88.0, "THE GUNSHIP", _boss],
	]

func ready() -> void:
	pen = load("res://scripts/family/gunshipStorm.gd").new()
	pen.st = st
	pen.g = g

# ------------------------------------------------------------------------------------------------ the tide

func _k(u: float) -> float:
	if u < flow_len: return 1.0
	u -= flow_len
	if u < SLACK: return 1.0 - smoothstep(0.0, 1.0, u / SLACK)
	u -= SLACK
	if u < STILL: return 0.0
	u -= STILL
	if u < SLACK: return BACK * smoothstep(0.0, 1.0, u / SLACK)
	u -= SLACK
	if u < ebb_len: return BACK
	u -= ebb_len
	if u < SLACK: return BACK * (1.0 - smoothstep(0.0, 1.0, u / SLACK))
	u -= SLACK
	return smoothstep(0.0, 1.0, u / SLACK) if u < SLACK else 2.0

# drifters: slow giants that are always there, so you see which way the water runs
var drift := 0.0
var drift_n := 0
func _drifters() -> void:
	if mt < drift or done: return
	drift = mt + (2.6 if boss_e == null else 4.5)
	drift_n += 1
	var b = g.fire(180.0 + 150.0 * sin(drift_n * 2.4), -20.0, PI / 2.0, 42.0, false, 2)
	pen.big(b, 41)
	if b != null: b.life = 30.0

func step(dt: float) -> void:
	_drifters()
	if tt < 0.0:
		if tt < -50.0 and g.shots.size() >= 6: tt = 1.0
		mt += dt
		return
	tt += dt
	var k := _k(tt)
	if k > 1.5:
		tt = 0.0
		k = 1.0
	if going and k < 0.0: _turn(false)
	elif not going and k > 0.0: _turn(true)
	g.tide_k = k
	if g.bg != null: g.bg.scroll += (k - 1.0) * g.bg.scroll_v * dt
	if k > 0.2: mt += dt * k
	if k < 0.0:
		for i in range(g.shots.size() - 1, -1, -1):      # back in the muzzle it came from
			if g.shots[i].age <= 0.03: g.shots.remove_at(i)

func _turn(out: bool) -> void:
	going = out
	turned += 1
	for i in range(g.shots.size() - 1, -1, -1):
		var b = g.shots[i]
		if not out and b.y > 630.0:
			g.shots.remove_at(i)
			continue
		if not b.red:                        # it goes by again, so it can be caught again
			b.inside = false
			b.dmin = 1e9
	g.sfx.play("bio_cancel", 0.18, 0.0, 0.55 if not out else 0.8)

# ------------------------------------------------------------------------------------------------ the ships

# one ship on a path: at(t) gives where it is; fire(e) is asked every `every` seconds of writing time while the tide runs
func _ship(key: String, hp: float, value: int, life: float, at: Callable, every: float, first: float, write: Callable):
	var p0: Vector2 = at.call(0.0)
	var f = g.new_foe(key, p0.x, p0.y, hp, value)
	f.banked = true
	var small := key == "bio_dv_k"
	f.boxes = [Vector3(0, 6, 17), Vector3(-20, -6, 9), Vector3(20, -6, 9)] if small else [Vector3(0, -10, 24), Vector3(0, 34, 16)]
	f.d = {"n": 0, "next": mt + first}
	f.upd = func(e, dt):
		var p: Vector2 = at.call(e.t)
		e.bk = st.bank_idx(e, (p.x - e.x) / maxf(dt, 0.0001), 0.02, 3, dt)
		e.x = p.x
		e.y = p.y
		if e.t > life:
			e.gone = true
			return
		if every > 0.0 and mt >= e.d.next and g.tide_k > 0.5 and st.in_view(e.x, e.y):
			e.d.next = mt + every
			write.call(e, int(e.d.n))
			e.d.n += 1
	return f

func _ink(x: float, y: float, a: float, spd: float, look: int = 0):
	var b = g.fire(x, y, a, spd, false, look)
	if b != null: b.life = 16.0
	return b

# a row of small ships crosses slowly and hangs a curtain: whole lines of seeds, one door, a step to the side each line. Coming down it asks
# for a walk to the right; going back up it asks for the same walk to the left
func _curtain(n: int, side: float, lines: int) -> void:
	var fm: Dictionary = st.form(n, "SQUADRON")
	for i in n:
		var x0 := 180.0 + (i - (n - 1) / 2.0) * (340.0 / n)
		var i0 := i
		var f = _ship("bio_dv_k", 16.0, 300, 2.4 + lines * 0.34, func(t: float) -> Vector2:
			var y := lerpf(-40.0, 66.0 + 14.0 * sin(i0 * 1.1), smoothstep(0.0, 1.0, t / 1.1))
			var out := 1.4 + lines * 0.34
			if t > out: y -= 260.0 * (t - out)
			return Vector2(x0 + 16.0 * sin(t * 0.9 + i0 * 0.5), y), 0.0, 0.0, Callable())
		f.form = fm
	var c := {"n": 0}
	for k in lines:
		st.later(1.4 + k * 0.34, func():
			if g.tide_k < 0.5: return
			var up: Array = g.foes.filter(func(f): return f.form == fm and not f.dead and not f.gone)
			if up.is_empty(): return
			var door := 180.0 + 120.0 * sin(c.n * 0.42 + (0.0 if side > 0.0 else PI))
			c.n += 1
			for e in up:                       # each ship writes its own stretch: shoot it and there is a second door
				for j in 4:
					var x: float = e.x + (j - 1.5) * 340.0 / n / 4.0
					if absf(x - door) > 34.0: _ink(x, 86.0, PI / 2.0, 88.0))

# hooks: each of these ships throws two curls that bend apart and in again. Backwards they wind themselves up
func _hooks(xs: Array) -> void:
	var fm: Dictionary = st.form(xs.size(), "WING", 300)
	for x in xs:
		var x0: float = x
		var f = _ship("bio_r4_k", 70.0, 900, 9.5, func(t: float) -> Vector2:
			var y := lerpf(-90.0, 104.0, smoothstep(0.0, 1.0, t / 1.0))
			if t > 8.0: y -= 300.0 * (t - 8.0)
			return Vector2(x0 + 10.0 * sin(t * 1.1 + x0), y), 0.12, 1.0, func(e, n: int):
			if n % 16 > 12: return
			for sd in [-1.0, 1.0]:
				var b = _ink(e.x, e.y + 44.0, PI / 2.0 - sd * 1.15, 92.0, 20 if n % 16 in [4, 5, 6] else 21)
				if b == null: continue
				b.av = sd * 0.72
				b.av_t = 3.4
				b.wt = 0.4 + 0.5 * sin(PI * (n % 16) / 12.0)
				b.seq = n
			if n % 2 == 0: _ink(e.x, e.y + 50.0, PI / 2.0, 70.0))
		f.form = fm

# a file of fighters crosses high and leaves its path behind it: a long wave that falls in one piece, and is lifted in one piece
func _wave(side: float) -> void:
	st.warn(side, 120.0, 0.9)
	var fm: Dictionary = st.form(5, "FLIGHT", 120)
	for i in 5:
		var i0 := i
		var f = _ship("bio_dv_k", 5.0, 200, 5.4, func(t: float) -> Vector2:
			var u := t - 0.9 - i0 * 0.16
			return Vector2(180.0 + side * (250.0 - 118.0 * u), 104.0 + 42.0 * sin(u * 2.3)), 0.09, 0.9 + i * 0.16, func(e, _n: int):
			_ink(e.x, e.y + 8.0, PI / 2.0, 58.0 + i0 * 5.0))
		f.form = fm

# the loom: two ships in the corners lay threads across each other; the holes are where the threads are not
func _loom() -> void:
	var fm: Dictionary = st.form(2, "PAIR", 500)
	for sd in [-1.0, 1.0]:
		var s0: float = sd
		var f = _ship("bio_r4_k", 130.0, 1500, 11.0, func(t: float) -> Vector2:
			var y := lerpf(-90.0, 84.0, smoothstep(0.0, 1.0, t / 1.0))
			if t > 9.6: y -= 300.0 * (t - 9.6)
			return Vector2(180.0 + s0 * (138.0 + 8.0 * sin(t)), y), 0.17, 1.0, func(e, n: int):
			for j in 7:
				if (n + j * 3) % 10 < 7: _ink(e.x, e.y + 40.0, PI / 2.0 + s0 * (0.03 + j * 0.18), 80.0))
		f.form = fm

# files of red, five beads and a hole you fit through. The hole you used comes back up to you
func _pickets(n: int) -> void:
	for k in 60:
		st.later(k * 0.13, func():
			if g.tide_k < 0.5 or g.mercy_t > 0.0 or done: return
			for j in n:
				if posmod(k + j * 7, 14) >= 5: continue
				var x := 180.0 + (j - (n - 1) / 2.0) * 150.0
				var b = g.fire(x + 10.0 * sin(k * 0.3), -8.0, PI / 2.0, 104.0, true, 30)
				if b != null:
					b.face = PI / 2.0
					b.life = 16.0
					b.seq = k)

# ------------------------------------------------------------------------------------------------ the big ones

func _mid() -> void:
	var f = _ship("bio_lc_k", 620.0, 5000, 21.0, func(t: float) -> Vector2:
		var y := lerpf(-130.0, 128.0, smoothstep(0.0, 1.0, t / 1.4))
		if t > 19.0: y -= 260.0 * (t - 19.0)
		return Vector2(180.0 + 62.0 * sin(t * 0.52), y), 0.95, 1.5, func(e, n: int):
		for i in 15: _ring_seed(e.x, e.y + 20.0, PI / 2.0 + (i + 0.5 * (n % 2)) * TAU / 15.0, 64.0)
		if n % 2 == 1:
			for i in 5: _ink(e.x, e.y + 60.0, PI / 2.0 + (i - 2) * 0.24, 100.0, 1))
	f.big = true
	f.heavy = 1.0
	f.boxes = [Vector3(0, -38, 28), Vector3(-19, 18, 11), Vector3(19, 18, 11), Vector3(-19, 55, 11), Vector3(19, 55, 11)]

func _ring_seed(x: float, y: float, a: float, spd: float) -> void:
	pen.big(g.fire(x, y, a, spd, false, 2), 40)

func _boss() -> void:
	hold = true
	var e = st.gunship(180.0, {"hold": 999.0, "hp": 3000.0, "ty": 118.0, "mute": true, "tur_hp": 60.0})
	e.d["name"] = "EBB"
	g.boss = e
	boss_e = e
	pen.e = e
	var base: Callable = e.upd
	var T := {"t": 0.0, "mv": 0, "lead": 0.0}
	e.upd = func(_e, dt):
		base.call(e, dt)
		if not e.d.arrived: return
		var u: float = minf(1.0, e.tt / 4.0)
		e.x = 180.0 + 50.0 * u * sin(e.tt * 0.44)
		e.y = 118.0 + 10.0 * u * sin(e.tt * 0.9)
		e.bk = clampi(roundi(cos(e.tt * 0.44) * 2.3), -2, 2)
		T.t += dt
		var share: float = e.hp / e.hp0
		# each phase is seen for a while, however strong you are
		var fl: float = 0.66 if T.t < 13.0 else (0.33 if T.t < 28.0 else 0.0)
		e.hp = maxf(e.hp, e.hp0 * fl)
		var mv := 0 if share > 0.67 and T.t < 30.0 else (1 if share > 0.34 and T.t < 60.0 else 2)
		if T.t > 105.0: g.damage(e, e.hp0 * dt / 25.0)      # he cannot be farmed
		if mv != T.mv:
			T.mv = mv
			T.lead = 1.2
			pen.pens.clear()
			if g.mode == "bot": print("EBB BOSS phase %d at %.1f" % [mv + 1, T.t])
		T.lead -= dt
		# the tide itself is his weapon: 1 as you know it, 2 it runs out for longer, 3 it turns twice as often
		flow_len = [5.0, 4.4, 3.0][mv]
		ebb_len = [1.35, 2.2, 0.9][mv]
		if T.lead > 0.0 or e.tt < 0.6 or g.tide_k < 0.5: return
		pen.mt = mt
		var c := Vector2(e.x, e.y + 50.0)
		if mv != 1: pen.ribbons("ink%d" % mv, dt, c, 9 if mv == 0 else 8, 0.27 if mv == 0 else 0.30, 84.0, 0.34, 0.12, 5.2, 0, 0)
		if mv >= 1:
			pen.ring("halo%d" % mv, 1.0 if mv == 1 else 1.7, c, 18 if mv == 1 else 14, 62.0, 40)
		if mv == 1:
			pen.seeds("ros", Vector2(e.x - 62.0, e.y + 30.0), 5, 82.0, 0.8, 0.22)
			pen.seeds("ros2", Vector2(e.x + 62.0, e.y + 30.0), 5, 82.0, -0.8, 0.22)
	e.after_die = func(_e):
		g.tide_k = 1.0
		tt = -1.0
		finish(e.x, e.y, T.t)
