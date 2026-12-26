extends RefCounted
# A NEW STAGE'S BONES (Pat, Dec 24 3:59 PM: "use placeholders where you need to thats fine, lets whip up the bones of some new stages").
# One file per stage in scripts/courses/, extending this one. While g.stage.course is set the main stage's timeline and popcorn stand still
# and the course runs instead: its own clock, waves and boss. The main stage never sees any of it.
#
# Override what you need:
#   beats()            -> [[seconds, section or "", Callable], ...]  the running order; the clock runs ahead 5x when the screen is empty
#   step(dt)           every sim step, for the rule of this place
#   on_throw(n, og, hv)  the player lets go of n plates, before the wave clears anything; og = Overgrowth
#   on_wiped(b, hv)    a throw cleared this bullet (b.tag tells you what it was)
#   on_graft(b)        this bullet became a plate
#   draw_back(), draw_front()   under the enemies / over the enemies, under the player's shots and every bullet
# Use: st.spear(), st.fighter() and the rest of stage.gd's cast, g.new_foe, g.fire(x, y, angle, speed, red, r100), st.later(dt, fn).
var g
var st
var ct := 0.0                          # this stage's clock
var bi := 0
var list: Array = []
var hold := false                      # true: the clock waits (the boss, or a set piece that must finish)
var idle := 0.0
var done := false
var name := "NEW STAGE"

func begin(stage) -> void:
	st = stage
	g = stage.g
	list = _seeded(beats(), waves(), passes())
	ready()
	if g.craft_n > 0: _solo(g.craft_n)

func ready() -> void: pass

# THE CRAFTED ENCOUNTERS (Pat, Dec 24: "unique patterns and not repeats", "of escalating difficulty 1 - 5 so we can craft the stages around
# them"). Five for each stage, easiest first: {"level": 1, "name": "THE COMB", "secs": 24.0, "go": Callable}. go() starts it and owns
# everything in it; secs is how long it lasts. beats() calls the same go. --course=ID --craft=N flies one by itself
func crafted() -> Array: return []

var solo_end := -1.0
func _solo(n: int) -> void:
	var all := crafted()
	if n == all.size() + 1:              # one past the last encounter: the boss by itself, played to its end (tests)
		for b in list: if b[1] == "BOSS":
			list = [[0.0, "LEAD-IN", func(): g.drop_core(180.0, 330.0)], [3.0, "BOSS", b[2]]]
			return
	if n > all.size(): return
	var c: Dictionary = all[n - 1]
	solo_end = 3.0 + float(c.secs)
	list = [[0.0, "LEAD-IN", func(): g.drop_core(180.0, 330.0)],
		[0.6, "", func(): for k in 12: g.fire(70.0 + k * 20.0, -10.0, PI / 2.0, 95.0, false, 0)],      # something to graft first
		[3.0, str(c.name), c.go]]

func beats() -> Array: return []

# ORDINARY ENEMIES (Pat, Dec 25: "normal enemy waves", "we need to seed the levels properly"). The crafted patterns were nearly all there was:
# one new ship a second against High Orbit's three, and all of them the same small one. So a stage also has:
#   waves()   -> [[at, secs, "NAME", Callable], ...]   a mixed wave put in at that second of beats(); what comes later moves back by secs
#   passes()  -> [[from, till, every, Callable(k)], ...]   small ships that cross while a pattern runs, in the seconds of beats()
# Encounters flown one at a time (--craft) stay as they were written. The tools for both: file() and guest()
func waves() -> Array: return []
func passes() -> Array: return []

func _seeded(base: Array, W: Array, P: Array) -> Array:
	var moved := func(t: float, own: bool) -> float:      # a beat at the very second of a wave comes after it; a pass that ends there does not move
		var add := 0.0
		for w in W: if t > w[0] + 0.01 or own and t >= w[0] - 0.01: add += float(w[1])
		return t + add
	var out := []
	for b in base: out.append([moved.call(b[0], true), b[1], b[2]])
	for w in W: out.append([moved.call(w[0], false), w[2], w[3]])
	for q in P:
		var k := 0
		var t: float = q[0]
		while t <= q[1]:
			var n := k
			var fn: Callable = q[3]
			out.append([moved.call(t, true), "", func(): fn.call(n)])
			k += 1
			t += q[2]
	out.sort_custom(func(a, b): return a[0] < b[0])
	return out

# n light ships gap s apart along path(s, i), s in seconds. o: hp (3), at: [seconds at which each may fire], hand: Callable(e, k), warn: side
func file(n: int, gap: float, dur: float, path: Callable, o: Dictionary = {}) -> void:
	var fm: Dictionary = st.form(n, "SQUADRON")
	var at: Array = o.get("at", [])
	var hand: Callable = o.get("hand", Callable())
	if o.has("warn"): st.warn(o.warn, clampf(path.call(0.7, 0).y, 60.0, 560.0), 0.8)
	for i in n:
		var wait: float = i * gap + (0.5 if o.has("warn") else 0.0)
		var f = st._join(st.flier(func(s: float) -> Vector2: return path.call(s, i), dur, wait, -1.0, Callable(), float(o.get("hp", 3.0))), fm)
		if at.is_empty() or not hand.is_valid(): continue
		var fly: Callable = f.upd
		f.d["k"] = 0
		f.upd = func(e, dt):
			fly.call(e, dt)
			if e.gone or e.d.k >= at.size() or e.t - wait < float(at[e.d.k]): return
			e.d.k += 1
			if st.in_view(e.x, e.y, -10.0) and Vector2(e.x, e.y).distance_squared_to(g.pos) > 9000.0: hand.call(e, e.d.k - 1)

# a bigger ship that calls: "spear", "shell" or "pod". It flies in from a to b, sways there for stay s, fires hand(e, k) every `every` s and
# leaves along out. Light enough to be shot down in passing
func guest(body: String, a: Vector2, b: Vector2, stay: float, hp: float, every: float, hand: Callable, out: Vector2 = Vector2.UP):
	var e = g.new_foe({"spear": "bio_r4_k", "pod": "bio_pod_k", "shell": "bio_r5"}[body], a.x, a.y, hp, {"spear": 600, "pod": 300, "shell": 2000}[body])
	e.big = body != "pod"
	e.heavy = {"spear": 0.34, "pod": 0.0, "shell": 0.8}[body]
	e.hold = 1.0 + stay
	e.banked = body != "shell"
	e.d = {"k": 0}
	match body:
		"spear": e.boxes = [Vector3(0, -10, 24), Vector3(0, -45, 13), Vector3(0, 24, 14)]
		"pod":
			e.boxes = [Vector3(0, -4, 22)]
			e.drw = func(q): st._draw_pod(q, 1.0, 9999.0)
		"shell":
			e.boxes = [Vector3(0, 0, 38), Vector3(-44, 0, 22), Vector3(44, 0, 22)]
			e.d = {"k": 0, "op": 0.0, "brk": {"L": false, "R": false}, "pl": {"L": 0, "R": 0}, "falls": []}
			e.drw = func(q): st._draw_shell(q)
	e.upd = func(q, dt):
		var was: float = q.x
		if q.t < 1.0:
			var u: float = 1.0 - q.t
			var p := a.lerp(b, 1.0 - u * u * u)
			q.x = p.x
			q.y = p.y
		elif q.t < 1.0 + stay:
			q.tt += dt
			q.x = b.x + 12.0 * sin(q.tt * 1.1)
			q.y = b.y + 6.0 * sin(q.tt * 1.7)
			if body == "shell": q.d.op = clampf(q.tt * 2.0, 0.0, 1.0)
			var next: float = 0.35 + q.d.k * every
			q.d["tells"] = [[q.t + next - q.tt, 0.0, 30.0 if body != "pod" else 0.0, 12.0]]
			if q.tt >= next:
				q.d.k += 1
				if g.alive and Vector2(q.x, q.y).distance_squared_to(g.pos) > 9000.0: hand.call(q, q.d.k - 1)
		else:
			q.d["tells"] = []
			var v: float = minf(420.0, (q.t - 1.0 - stay) * 460.0)
			q.x += out.x * v * dt
			q.y += out.y * v * dt
			if q.y < -130.0 or q.y > 760.0 or q.x < -190.0 or q.x > 550.0: q.gone = true
		if body != "shell": q.bk = st.bank_idx(q, (q.x - was) / maxf(dt, 0.001) if q.t > dt else 0.0, 0.05, 3, dt)
	return e
func step(_dt: float) -> void: pass
func on_throw(_n: int, _og: bool, _hv) -> void: pass
func on_wiped(_b, _hv) -> void: pass
func on_graft(_b) -> void: pass
func draw_back() -> void: pass
func draw_front() -> void: pass

func busy() -> bool:
	for f in g.foes:
		if not f.dead and not f.gone and not f.cache and not f.invuln: return true
	var ink := 0
	for b in g.shots:
		if b.y < 560.0 and b.y > 0.0: ink += 1
	return ink >= 12

func tick(dt: float) -> void:
	if done: return
	step(dt)
	if solo_end > 0.0:                     # by the game's own seconds: the clock never runs ahead of a crafted encounter
		ct += dt if not hold else 0.0
		solo_end -= dt
		if solo_end <= 0.0:
			hold = true
			if g.mode == "bot":
				print("CRAFT %s deaths=%d grafts=%d thrown=%d broken=%d" % [name, g.stats.deaths, g.stats.grafts, g.stats.plates_thrown, g.stats.broken])
			for f in g.foes: f.gone = true
			g.boss = null
			done = true
			if g.mode == "bot": st.over = true
			else: g._again()
			return
		while bi < list.size() and list[bi][0] <= ct:
			bi += 1
			if list[bi - 1][1] != "": st.section = list[bi - 1][1]
			list[bi - 1][2].call()
		return
	if g.boss != null: g.song_boss = true
	if hold: return
	idle = 0.0 if busy() else idle + dt
	ct += dt * (6.0 if idle > 0.15 else 1.0)
	st.stage_t = minf(88.0, ct * 0.5)        # only the scenery reads this here
	while bi < list.size() and list[bi][0] <= ct and not hold:
		var b: Array = list[bi]
		bi += 1
		if b[1] != "":
			st.section = b[1]
			if g.mode == "bot": print("COURSE %s t=%.1f beat=%s deaths=%d" % [name, g.t, b[1], g.stats.deaths])
		if b[2].is_valid(): b[2].call()

# the boss has fallen at x, y: the same ending as the main stage
func finish(x: float, y: float, fight: float = 60.0) -> void:
	if done: return
	done = true
	g.clear_shots()
	g.explode(x, y, 3.0)
	st.later(0.02, func(): g.boss = null)      # a step later, or the kill is paid as an ordinary one
	g.drop_medals(x, y, 22, 170.0)
	st.over = true
	if g.mode == "bot": print("COURSE %s CLEAR t=%.1f deaths=%d" % [name, g.t, g.stats.deaths])
	g.start_victory(x, y, fight)
