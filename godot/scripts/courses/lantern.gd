extends "res://scripts/courses/course.gd"
# LANTERN TIDE. "Your throw lights one lantern and the fire jumps across the whole sky."
# Lanterns are big slow pink bullets hung in strings. Skim one and it is plates like any pink; fly into its heart and it kills you. They
# never burst by themselves. A throw's wave or a plate lights one, and the fire JUMPS to every lantern within JUMP px, and on from there:
# one jump for every six plates thrown, a full shell runs everywhere. The faint lines are the way the fire can go: where two strings hang
# close enough a line joins them. So: light it now, or wait until the strings join?
# What the fire takes counts into the throw's Chain. Burning lanterns kill small ships and hurt big ones, and let a few seeds fall, never
# as many as the throw cost (seeds: see on_throw), so a tap cannot feed itself.
# Handwriting: strings 58 px apart drifting at 34, seeds falling at 60, red in single-file beads at 90 that the fire spares.
const JUMP := 75.0
const GAP := 58.0
const DRIFT := 34.0
const T_JUMP := 0.13
const BURN := 1.0
const NEAR := 40.0                     # a burning lantern kills small ships this close
const LANTERN_CAP := 60
const WEEP := 1.15

var strings: Array = []                # {t, pos: Callable(i, t) -> Vector2, n: [{b, st, p}]}: st 0 not on yet, 1 hanging, 2 gone
var owner := {}                        # Shot -> its node
var live: Array = []                   # nodes hanging now
var flames: Array = []                 # {x, y, gen, hv, t, st}
var arcs: Array = []                   # [from, to, age]
var ways: Array = []                   # [node, node, same string]: where the fire could go, refreshed a few times a second
var way_n := 0
var fill_t := 1.0                      # the small squads that keep crossing
var fill_n := 0
var fill_on := true
var hang_t := 12.0                       # and the strings (see _filler)
var hang_n := 0
var still_t := 0.0                       # no squads before this game time
var calm_t := 0.0                        # and no strings before this one
var longest := 0

func ready() -> void:
	g.FV.big_look = 3.0                  # the see-through cell: kept for "a later stage", this one

func beats() -> Array:
	return [
		[0.0, "FIRST LIGHT", _first],
		[4.6, "", func(): _train([Vector2(470, 40), Vector2(330, 95), Vector2(200, 150), Vector2(60, 110), Vector2(-110, 60)], 8, 2.8, 5)],
		[8.0, "", func(): _beader(180.0, 10)],
		[9.5, "", func(): _train([Vector2(-110, 30), Vector2(40, 80), Vector2(180, 60), Vector2(320, 110), Vector2(470, 70)], 9, 2.8, 5)],
		[15.0, "FOUR LINES", _lines],
		[20.0, "", func(): _beader(180.0, 14)],
		[25.0, "THE BRIDGE", func(): _train([Vector2(-110, 190), Vector2(20, 150), Vector2(180, 190), Vector2(330, 145), Vector2(470, 180)], 9, 3.0, 5)],
		[31.0, "", func(): calm_t = g.t + 12.0; _beader(88.0, 12); _beader(272.0, 12)],      # no new strings: the S has the sky to itself
		[38.0, "THE WEAVE", _weave],
		[46.0, "", func(): _beader(70.0, 14); _beader(180.0, 18); _beader(290.0, 14)],
		[54.0, "BREATH", _breath],
		[58.0, "THE HANGER", _mid],
		[86.0, "BOSS", _boss],
	]

# ---------------------------------------------------------------- strings

# n lanterns placed by at(i, t). The first time one is inside the field it is hung
func _string(n: int, at: Callable, ghost: float = 0.0) -> Dictionary:
	var S := {"t": 0.0, "pos": at, "n": [], "ghost": ghost}
	for i in n: S.n.append({"b": null, "st": 0, "p": Vector2.ZERO, "i": i, "s": S, "w": 2.4 + i * 0.16})
	strings.append(S)
	return S

# a string on the move: it swoops in along a line behind the ships that tow it, slows down, then hangs and drifts as one garland
func _curve(pts: Array) -> Curve2D:
	var c := Curve2D.new()
	for i in pts.size():
		var a: Vector2 = pts[maxi(0, i - 1)]
		var b: Vector2 = pts[mini(pts.size() - 1, i + 1)]
		c.add_point(pts[i], (a - b) / 6.0, (b - a) / 6.0)
	return c

func _train(pts: Array, n: int, secs: float, ships: int, keep: float = 0.0) -> Dictionary:
	var c := _curve(pts)
	var full: float = c.get_baked_length()
	var whole: float = (n - 1) * GAP
	var stop: float = minf(full, whole + (full - whole) * 0.5)      # the middle of the line is where it comes to rest
	var ph: float = g.rng.randf() * TAU
	var reach := func(t: float) -> float:
		var u := minf(1.0, t / secs)
		return stop * (1.0 - (1.0 - u) * (1.0 - u))
	var S := _string(n, func(i: int, t: float) -> Vector2:
		var q: float = reach.call(t) - i * GAP
		if q <= 0.0: return Vector2(-999, 0)
		var sw := minf(1.0, t / secs)
		return c.sample_baked(q) + Vector2(12.0 * sw * sin(t * 1.0 + ph + i * 0.32), DRIFT * maxf(0.0, t - secs * 0.6) + 5.0 * sw * sin(t * 1.5 + i * 0.5) - keep))
	# the tow: the ships run ahead on the same line and leave by its far end
	for k in ships:
		var lead := 46.0 + k * 40.0
		st.flier(func(s: float) -> Vector2:
			var q: float = reach.call(minf(s, secs * 0.55)) + lead + 300.0 * maxf(0.0, s - secs * 0.55)
			if q <= full: return c.sample_baked(q)
			var e: Vector2 = c.sample_baked(full)
			return e + (e - c.sample_baked(full - 20.0)).normalized() * (q - full), secs * 0.55 + full / 300.0 + 0.6, 0.0, secs * 0.45 + k * 0.1, _seeds, 4.0)
	return S

# a string that comes down from the top edge: base points, the drop in, then the drift
func _hang(pts: Array, drop: float, sway: float = 12.0) -> Dictionary:
	var ph: float = g.rng.randf() * TAU
	return _string(pts.size(), func(i: int, t: float) -> Vector2:
		return pts[i] + Vector2(sway * minf(1.0, t) * sin(t * 1.0 + ph + i * 0.3), drop * (1.0 - exp(-t * 0.9)) + DRIFT * t))

# cut loose: from here on it only drifts, wherever it is
func _loose(S: Dictionary) -> void:
	for q in S.n:
		if q.st == 0: q.st = 2
	var at0: float = S.t
	var from: Array = S.n.map(func(q): return q.p)
	S.pos = func(i: int, t: float) -> Vector2:
		return from[i] + Vector2(10.0 * sin((t - at0) * 1.1 + i * 0.3) - 10.0 * sin(i * 0.3), DRIFT * (t - at0))

func _tick_strings(dt: float) -> void:
	live.clear()
	for S in strings:
		S.t += dt
		for q in S.n:
			if q.st == 2: continue
			var p: Vector2 = S.pos.call(q.i, S.t)
			if q.st == 0:
				if g.alive and p.x > -100.0 and p.x < 460.0 and p.y > -48.0 and p.y < 560.0 and owner.size() < LANTERN_CAP:
					var b = g.fire(p.x, p.y, PI / 2.0, DRIFT, false, 2)
					if b == null: continue
					b.look = 41 if q.i % 4 == 2 else 40      # every fourth is a big one: three plates and a wider heart
					b.r = 19.0 if b.look == 41 else 11.0
					b.life = 40.0
					b.tag = "lantern"
					b.wait = maxf(b.wait, S.ghost)
					q.b = b
					q.st = 1
					q.p = p
					owner[b] = q
				continue
			var b = q.b
			if b.tag == "" or b.seen < g.sim_n:      # skimmed, wiped, or gone with the ship
				_drop(q)
				continue
			var v: Vector2 = (p - q.p) / maxf(dt, 0.0001) + (q.p - Vector2(b.x, b.y)) * 6.0
			v = v.limit_length(330.0)
			b.vx = v.x
			b.vy = v.y
			q.p = p
			if b.y > -20.0: live.append(q)
			# they weep: one seed each, in turn along the string, so it falls as a slanting curtain. The longer you leave them, the
			# more is in the air; the hotter you run, the oftener
			q.w -= dt * (1.0 + 0.8 * g.heat)
			if q.w <= 0.0:
				q.w += WEEP
				if b.y > 10.0 and b.y < 420.0 and b.wait <= 0.0 and _clear_of(b.x, b.y):
					var w = g.fire(b.x, b.y + b.r, PI / 2.0, 60.0, false, 0)
					if w != null: w.life = 14.0
	strings = strings.filter(func(S): return S.n.any(func(q): return q.st != 2))

func _drop(q: Dictionary) -> void:
	q.st = 2
	if q.b != null:
		owner.erase(q.b)
		q.b.tag = ""
	q.b = null

func on_graft(b) -> void:
	if owner.has(b): _drop(owner[b])

# ---------------------------------------------------------------- the fire

func on_throw(n: int, og: bool, hv) -> void:
	if hv == null: return
	hv["jumps"] = 99 if og or n >= 30 else int(n / 6)
	hv["seeds"] = mini(20, int(n * 0.45))      # what falls back out of the fire, at most: never as much as was thrown
	hv["lit"] = 0
	hv["og"] = og

func on_wiped(b, hv) -> void:                # already cleared, counted and paid by the wave itself
	if not owner.has(b): return
	_drop(owner[b])
	if hv == null: return
	# the wave reaches far in one step, so the near ones go up first and the fire is seen to run out from you. Overgrowth takes them all
	_light(b.x, b.y, 0, hv, maxf(0.0, Vector2(b.x, b.y).distance_to(g.pos) - 40.0) / 560.0, b.look)

func _light(x: float, y: float, gen: int, hv, wait: float, look: int = 40) -> void:
	hv.left += 1                             # the throw's count stays open while anything of it burns
	flames.append({"x": x, "y": y, "gen": gen, "hv": hv, "t": -wait, "st": 0, "look": look})

func _take(q: Dictionary, gen: int, hv, wait: float) -> void:
	var b = q.b
	g.shots.erase(b)
	_drop(q)
	g._fever_coin(b, hv)
	g._fever_wiped(1, hv)
	_light(b.x, b.y, gen, hv, wait, b.look)

func _tick_fire(dt: float) -> void:
	# a plate in flight lights what it passes through
	if not g.shards.is_empty() and g.sim_n % 2 == 0:
		for s in g.shards:
			if s.hv == null or s.home: continue
			for q in live:
				if q.st != 1: continue
				var dx: float = q.b.x - s.x
				var dy: float = q.b.y - s.y
				if dx * dx + dy * dy < 256.0: _take(q, 0, s.hv, 0.0)
	var i := 0
	while i < flames.size():
		var f: Dictionary = flames[i]
		i += 1
		f.t += dt
		if f.st == 0 and f.t >= 0.0:
			f.st = 1
			_burst(f)
		if f.st == 1 and f.t >= T_JUMP * 0.5:
			f.st = 2
			if f.gen < int(f.hv.get("jumps", 0)):
				for q in live:
					if q.st != 1: continue
					var dx: float = q.b.x - f.x
					var dy: float = q.b.y - f.y
					if dx * dx + dy * dy > JUMP * JUMP: continue
					arcs.append([Vector2(f.x, f.y), Vector2(q.b.x, q.b.y), 0.0])
					_take(q, f.gen + 1, f.hv, T_JUMP * 0.5)
		if f.st == 2 and f.t >= 0.5:
			f.st = 3
			_embers(f)
			f.hv.left -= 1
			if f.hv.left == 0: g._hv_done(f.hv)
	flames = flames.filter(func(f): return f.t < BURN)
	for a in arcs: a[2] += dt
	arcs = arcs.filter(func(a): return a[2] < 0.8)

func _burst(f: Dictionary) -> void:
	var hv: Dictionary = f.hv
	hv["lit"] = int(hv.get("lit", 0)) + 1
	longest = maxi(longest, hv.lit)
	var k: int = hv.lit
	g.sfx.play("sx_graft", 0.8, 0.0, pow(2.0, minf(19.0, k * 0.75) / 12.0), 30)      # each one a step higher, so you hear it run
	if k % 5 == 1: g.sfx.play("bio_snap", 0.55, 0.05, 0.8, 90)
	g.part(f.x, f.y, 0.0, 0.0, 0.26, 21.0, "bloom", Color(1.0, 0.56, 0.24, 0.55))
	g.part(f.x, f.y, 0.0, 0.0, 0.14, 11.0, "bloom", Color(1.0, 0.95, 0.82, 0.95))
	g.spark(f.x, f.y, 5, Color(1.0, 0.78, 0.45), 95.0)
	if k == 16 or k == 30: g.shock(f.x, f.y, 0.7, 0.5)
	g._hv = hv                               # what the fire kills belongs to the throw
	for e in g.foes.duplicate():
		if e.dead or e.gone or e.dying or e.invuln or e.y < -20.0: continue
		var d := Vector2(e.x - f.x, e.y - f.y).length()
		if e == g.boss:
			if d < 128.0: _scorch(e, f)
		elif e.big:
			if d < 90.0: g.damage(e, 60.0)
		elif d < NEAR + 6.0: g.damage(e, 99.0)
	g._hv = null

func _embers(f: Dictionary) -> void:
	var hv: Dictionary = f.hv
	for j in 3:
		if int(hv.get("seeds", 0)) <= 0 or f.y > 520.0: return
		if j > 0 and int(hv.lit) > 8: return      # a long fire spreads its seeds along the whole of it
		hv["seeds"] = int(hv.seeds) - 1
		if not _clear_of(f.x, f.y): continue
		var b = g.fire(f.x + (j - 1) * 9.0 * (1.0 if j != 0 else 0.0), f.y - absf(j - 1) * 5.0, PI / 2.0 + (j - 1) * 0.10, 60.0, false, 0)
		if b != null: b.life = 14.0

func _scorch(e, f: Dictionary) -> void:
	arcs.append([Vector2(f.x, f.y), Vector2(e.x, e.y + 30.0), 0.0])
	e.d["burn"] = minf(1.6, float(e.d.get("burn", 0.0)) + 0.35)
	e.d["burnt"] = int(e.d.get("burnt", 0)) + 1
	g.damage(e, BOSS_SCORCH)

# strings in the sky are something to do: the clock only runs ahead when there are neither ships nor lanterns
func busy() -> bool: return live.size() >= 4 or super()

func step(dt: float) -> void:
	_tick_strings(dt)
	_tick_fire(dt)
	way_n += 1
	if way_n % 6 == 0:
		ways.clear()
		for i in live.size():
			var a: Dictionary = live[i]
			if a.st != 1: continue
			for j in range(i + 1, live.size()):
				var b: Dictionary = live[j]
				if b.st != 1: continue
				var dx: float = a.p.x - b.p.x
				var dy: float = a.p.y - b.p.y
				if dx * dx + dy * dy < JUMP * JUMP: ways.append([a, b, is_same(a.s, b.s) and absi(a.i - b.i) == 1])
	_filler(dt)

# ---------------------------------------------------------------- drawing

func draw_front() -> void:
	for w in ways:                           # the way the fire can go
		if w[0].st != 1 or w[1].st != 1: continue
		var p := Vector2(w[0].b.x, w[0].b.y)
		var q := Vector2(w[1].b.x, w[1].b.y)
		if w[2]:
			var m: Vector2 = (p + q) * 0.5 + Vector2(0, 5)      # the cord sags a little
			g.draw_polyline([p, m, q], Color(0.34, 0.07, 0.24, 0.85), 3.0)
			g.draw_polyline([p, m, q], Color(0.93, 0.50, 0.74, 0.62), 1.0)
		else:                                  # two strings touching: a live thread between them
			var k := 0.45 + 0.35 * sin(g.t * 9.0 + p.x)
			g.draw_line(p, q, Color(1.0, 0.86, 0.80, k), 1.0)
	for a in arcs:
		var u: float = clampf(a[2] / (T_JUMP * 0.5), 0.0, 1.0)
		var al: float = clampf(1.0 - (a[2] - 0.2) / 0.6, 0.0, 1.0)
		var to: Vector2 = a[0].lerp(a[1], u)
		g.draw_line(a[0], to, Color(1.0, 0.42, 0.20, 0.55 * al), 5.0)
		g.draw_line(a[0], to, Color(1.0, 0.93, 0.80, al), 1.0 + al)
	for f in flames:
		if f.t < 0.0:
			g._spr(g._big_key(f.look, 0), Vector2(f.x, f.y))      # caught, not alight yet
			continue
		var u: float = f.t / BURN
		var c := Vector2(f.x, f.y - 5.0 * u)
		var fl := 1.0 + 0.12 * sin(g.t * 23.0 + f.x)
		g.glow(c, (38.0 if f.look == 41 else 28.0) * (1.0 - 0.55 * u) * fl, Color(1.0, 0.50, 0.18, 0.8 * (1.0 - u)))
		g.glow(c, (17.0 if f.look == 41 else 12.0) * (1.0 - 0.8 * u), Color(1.0, 0.92, 0.72, 0.95 * (1.0 - u * u)))
	if boss_e != null and not boss_e.gone and float(boss_e.d.get("burn", 0.0)) > 0.0:
		var bk: float = minf(1.0, boss_e.d.burn)
		for j in 5:
			var a: float = j * TAU / 5.0 + g.t * 1.3
			g.glow(Vector2(boss_e.x + cos(a) * 46.0, boss_e.y + 12.0 + sin(a) * 38.0), 24.0 + 5.0 * sin(g.t * 17.0 + j), Color(1.0, 0.5, 0.18, 0.5 * bk))

# ---------------------------------------------------------------- the small ships and the red

# nothing is let fall right on top of the ship: what drops has room to be seen first
func _clear_of(x: float, y: float) -> bool: return Vector2(x, y).distance_squared_to(g.pos) > 8100.0

func _seeds(e) -> void:                     # a short file of seeds, falling slowly
	if not _clear_of(e.x, e.y): return
	var n := 3 + int(g.heat * 2.5)
	for r in n: g.fire(e.x, e.y - 11.0 * r, PI / 2.0, 60.0, false, 0)

# small squads never stop crossing: between the strings, over them, through them
func _filler(dt: float) -> void:
	if boss_e == null and not fill_on and g.t > still_t: fill_on = true
	# the sky is never without a string: burn it all and the next one is already on its way in
	hang_t -= dt
	if boss_e == null and not done and g.t > calm_t and hang_t <= 0.0 and owner.size() < 17:
		hang_t = 3.2
		hang_n += 1
		var h := -1.0 if hang_n % 2 == 0 else 1.0
		var y: float = [70.0, 120.0, 95.0][hang_n % 3]
		var dip: float = [90.0, -45.0, 60.0][hang_n % 3]
		_train([Vector2(180 + h * 295, y - 30), Vector2(180 + h * 160, y + dip * 0.5), Vector2(180, y + dip), Vector2(180 - h * 160, y + dip * 0.4), Vector2(180 - h * 295, y)], 9, 2.8, 4)
	if not fill_on: return
	fill_t -= dt
	if fill_t > 0.0: return
	var small := 0
	for f in g.foes:
		if not f.big and not f.dead and not f.cache: small += 1
	if small > 8:
		fill_t = 0.5
		return
	fill_t = 2.0 if boss_e == null else 4.0
	fill_n += 1
	if boss_e == null and ct > 16.0 and (fill_n % 3 == 1 or (ct > 38.0 and fill_n % 3 == 2)): _beader(180.0 + [-100.0, 90.0, 0.0][fill_n % 3], 11 + int(g.heat * 8.0))
	var sd := 1.0 if fill_n % 2 == 0 else -1.0
	match fill_n % 3:
		0:                                      # across, on a slow wave
			for i in 5:
				st.flier(func(s): return Vector2(180.0 - sd * (310.0 - 185.0 * s), 150.0 + 45.0 * sin(s * 2.2)), 3.4, i * 0.2, 0.9 + 0.32 * i, _seeds, 3.0)
		1:                                      # down one side, round, and away across the middle
			for i in 5:
				st.flier(func(s): return Vector2(180.0 + sd * (175.0 - 60.0 * s * s), -30.0 + 270.0 * sin(minf(PI, s * 1.05))), 3.0, i * 0.2, 0.5 + 0.3 * i, _seeds, 3.0)
		2:                                      # a V that dips and climbs
			for i in 5:
				var k := i - 2.0
				st.flier(func(s): return Vector2(180.0 + sd * 70.0 + k * 44.0 * (1.0 + 0.25 * s), -30.0 - absf(k) * 22.0 + 290.0 * sin(minf(PI, s * 1.15))), 2.8, 0.0, 0.8 + 0.14 * absf(k), _seeds, 3.0)

# a file leans toward where you were when it began, once, and is slow: it makes you move, it does not chase
func _lean(x: float, y: float) -> float: return clampf(g.aim(x, y), PI / 2.0 - 0.7, PI / 2.0 + 0.7)

# a spearhead at the top writes one winding file of red beads. Shoot it and the file stops
func _beader(x: float, n: int) -> void:
	var e = st.spear(180.0 + (x - 180.0) / 1.504, {"hold": 1.6 + n * 0.16, "hp": 22.0, "ty": 62.0, "hand": {"at": g.t + 1.35}})
	var sw := (0.22 if g.pos.x > x else -0.22)      # the file winds as it comes
	for k in n:
		st.later(1.35 + k * 0.16, func():
			if e.dead or e.gone or g.mercy_t > 0.0 or not g.alive: return
			if k == 0 or not e.d.has("lean"): e.d["lean"] = _lean(e.x, e.y + 66.0)
			g.fire(e.x, e.y + 66.0, e.d.lean + sw * sin(k * 0.42), 112.0, true, 3))

# ---------------------------------------------------------------- the beats

func _first() -> void:
	fill_t = 1.8
	g.drop_core(180.0, 330.0)                # something to throw
	_train([Vector2(-110, 90), Vector2(20, 170), Vector2(180, 225), Vector2(340, 175), Vector2(470, 100)], 7, 2.6, 5)
	st.supply_pod(300.0, {"drop": "core"})

# four long lines from the top of the sky to the bottom, pods riding in the middle two. Too far apart for the fire, until one string comes
# through all of them at once
func _lines() -> void:
	for c in [-1.5, -0.5, 0.5, 1.5]:
		var sd := signf(c)
		var pts := []
		for i in 8: pts.append(Vector2(180.0 + c * 96.0, -60.0 - i * GAP - (GAP * 0.5 if absf(c) > 1.0 else 0.0)))
		var S := _hang(pts, 270.0, 7.0)
		if absf(c) > 1.0: continue
		for i in [1, 3, 5]:
			var e = g.new_foe("bio_pod_k", pts[i].x + sd * 34.0, -120.0, 7.0, 250)
			e.banked = true
			e.boxes = [Vector3(0, -4, 20)]
			e.drw = func(q): st._draw_pod(q, 1.0, 9999.0)
			e.upd = func(q, _dt):
				var p: Vector2 = S.pos.call(i, S.t)
				q.x = p.x + sd * 34.0
				q.y = p.y
				if q.y > 700.0: q.gone = true

# twelve fighters on the very line the lanterns hang on, over and over: light it and the whole flight goes
func _weave() -> void:
	var pts := [Vector2(480, 60), Vector2(330, 75), Vector2(150, 95), Vector2(10, 145), Vector2(60, 225), Vector2(200, 235), Vector2(330, 270), Vector2(350, 350), Vector2(210, 385), Vector2(40, 390), Vector2(-120, 380)]
	var S := _train(pts, 14, 4.2, 0)
	var c := _curve(pts)
	var full: float = c.get_baked_length()
	for w in 2:
		for i in 12:
			var wait := 1.6 + w * 7.5 + i * 0.24
			st.flier(func(s: float) -> Vector2:
				var lag: float = DRIFT * maxf(0.0, S.t - 2.5) * 0.8
				return c.sample_baked(minf(full, 190.0 * s)) + Vector2(20.0 * sin(s * 5.0), lag), full / 190.0, wait, 1.2 + 0.1 * i, _seeds if i % 3 == 0 else Callable(), 5.0)
	fill_on = false
	still_t = g.t + 9.0

# four seconds of nothing but seeds coming down like the last sparks, and a core
func _breath() -> void:
	fill_on = false
	g.drop_core(180.0, 200.0)
	for r in 9:
		for k in 5:
			st.later(r * 0.4 + k * 0.05, func():
				var b = g.fire(-20.0 + k * 100.0 + 36.0 * sin(r * 0.9 + k * 1.7), -10.0, PI / 2.0, 60.0, false, 0)
				if b != null: b.life = 14.0)
	still_t = g.t + 3.0
	calm_t = g.t + 3.0

# the ship that hangs them: a garland from each side in turn, and one file of red between
func _mid() -> void:
	var e = g.new_foe("bio_lc_k", 180.0, -120.0, 2300.0, 4000)
	e.banked = true
	e.big = true
	e.heavy = 1.0
	e.boxes = [Vector3(0, -38, 28), Vector3(-19, 18, 11), Vector3(19, 18, 11), Vector3(-19, 55, 11), Vector3(19, 55, 11), Vector3(-19, 80, 11), Vector3(19, 80, 11)]
	e.d = {"n": 0, "next": 1.0, "red": 4.0}
	e.after_die = func(_f): ct = maxf(ct, 82.0)      # she is what this part is: once she falls the last one comes
	e.upd = func(f, dt):
		if f.t > 27.0:
			f.y -= minf(300.0, (f.t - 27.0) * 300.0) * dt
			if f.y < -160.0: f.gone = true
			return
		f.y += minf(260.0 * dt, (96.0 - f.y) * minf(1.0, dt * 3.0))
		f.x = 180.0 + 70.0 * sin(f.t * 0.55)
		f.bk = st.bank_idx(f, 38.0 * cos(f.t * 0.55), 0.10, 3, dt)
		f.d["tells"] = [[f.t + f.d.red - f.t, 0.0, 88.0, 11.0]]
		if f.t >= f.d.next:
			f.d.next += 3.6
			var sd := -1.0 if f.d.n % 2 == 0 else 1.0
			f.d.n += 1
			var y: float = 120.0 + 25.0 * (f.d.n % 3)
			_train([Vector2(180 + sd * 300, y - 50), Vector2(180 + sd * 170, y + 10), Vector2(180 + sd * 40, y + 95), Vector2(180 - sd * 120, y + 60), Vector2(180 - sd * 290, y - 30)], 10, 3.0, 3)
		if f.t >= f.d.red:
			f.d.red += 4.0
			var way := _lean(f.x, f.y + 88.0)
			for k in 12 + int(g.heat * 6.0):
				st.later(k * 0.16, func():
					if f.dead or f.gone or g.mercy_t > 0.0 or not g.alive: return
					for sd in [-1.0, 1.0]: g.fire(f.x + sd * 19.0, f.y + 88.0, way - sd * (0.30 * sin(k * 0.30)), 112.0, true, 3))

# ---------------------------------------------------------------- the boss: Kagura, hung with lights

const BOSS_HP := 6200.0
const BOSS_SCORCH := 110.0
const B_FLOOR := [0.70, 0.36, 0.0]
const B_MIN := [9.0, 12.0, 14.0]
const B_LEN := [17.0, 22.0, 60.0]
var boss_e = null
var bph := 0
var bt := 0.0                            # time in this phase
var bT := 0.0
var bs := {}

func _boss() -> void:
	hold = true
	g.song_boss = true
	var K = load("res://scripts/family/kagura.gd").new()
	var R: Dictionary = K._rig(g)
	var e = g.new_foe("bio_r5", 180.0, -130.0, BOSS_HP, 12000)
	boss_e = e
	e.big = true
	e.boxes = [Vector3(0, 0, 54), Vector3(0, 52, 26), Vector3(-63, -8, 30), Vector3(63, -8, 30)]
	e.invuln = true
	var s := {"x": e.x, "y": e.y, "vx": 0.0, "vy": 0.0, "bank": 0.0, "hp": e.hp, "pose": 10, "chains": [], "acc": 0.0}
	e.d = {"name": "KAGURA", "bar": 1.0, "rig": s, "act": 1, "quiet": 0.0, "n": {}, "burn": 0.0}
	g.boss = e
	e.upd = func(f, dt):
		_boss_step(f, dt)
		s.acc += dt
		while s.acc >= K.STEP:
			s.acc -= K.STEP
			K._step(R, s, f)
	e.drw = func(f): K._draw(g, R, s, f)
	e.on_die = func(f):
		f.dead = false
		f.dying = true
		f.touch = false
		f.d["fall"] = 0.0
		f.d.bar = 0.0
		fill_on = false
		still_t = 1e9
		calm_t = 1e9

func _boss_step(e, dt: float) -> void:
	e.d.burn = maxf(0.0, e.d.burn - dt)
	if e.dying:
		_boss_fall(e, dt)
		return
	bT += dt
	e.y += (118.0 - e.y) * minf(1.0, dt * 1.7)
	e.x = 180.0 + 34.0 * minf(1.0, bT / 4.0) * sin(bT * 0.5)
	if bT < 1.6: return
	e.invuln = false
	bt += dt
	if bph < 2:
		var fl: float = e.hp0 * B_FLOOR[bph]
		if e.hp < fl: e.hp = fl
		if bt >= B_LEN[bph] or (bt >= B_MIN[bph] and e.hp <= fl + 0.5): _boss_next()
	elif bt < B_MIN[2]: e.hp = maxf(e.hp, e.hp0 * 0.10)
	elif bt > B_LEN[2]: e.hp -= e.hp0 * 0.03 * dt      # she burns down by herself in the end; nobody sits here all night
	if e.hp <= 0.0 and not e.dying: g.damage(e, 1.0)
	e.d.bar = maxf(0.0, e.hp) / e.hp0
	match bph:
		0: _arms(e)
		1: _spiral(e)
		2: _tide(e)

func _boss_next() -> void:
	bph += 1
	bt = 0.0
	for S in strings: _loose(S)
	bs.clear()
	if g.mode == "bot": print("KAGURA phase %d at %.1f burnt %d" % [bph + 1, bT, int(boss_e.d.get("burnt", 0))])

func _due(k: String, every: float, first: float = 0.4) -> bool:
	if bt < float(bs.get(k, first)): return false
	bs[k] = maxf(bt, float(bs.get(k, first))) + every
	return true

func _hanging(S) -> int:
	if S == null: return 0
	var n := 0
	for q in S.n: if q.st != 2: n += 1
	return n

# a ribbon of red beads from her: angle by the caller
func _bead(e, dx: float, a: float) -> void:
	if g.mercy_t > 0.0 or not g.alive: return
	g.fire(e.x + dx, e.y + 78.0, a, 112.0, true, 3)

# 1: two long arms of light swing from her shoulders, and between them, seeds
func _arms(e) -> void:
	for sd in [-1.0, 1.0]:
		var k := "arm" + str(sd)
		if _hanging(bs.get(k)) <= 2 and _due(k + "t", 2.4, 0.2):
			if bs.get(k) != null: _loose(bs[k])
			var born := bT
			bs[k] = _string(8, func(i: int, t: float) -> Vector2:
				var out: float = minf(76.0 + i * 54.0, 40.0 + 110.0 * t)
				var a: float = PI / 2.0 - sd * 0.30 + 0.36 * sin((born + t) * 0.62 - i * 0.16 + (0.0 if sd < 0.0 else 0.9)) * minf(1.0, t / 2.0)
				return Vector2(e.x + sd * 46.0 + cos(a) * out, e.y + sin(a) * out), 0.5)
	if _due("sd", 0.4, 1.0):
		var c: int = int(bs.get("sd#", 0))
		bs["sd#"] = c + 1
		if c % 8 < 6:
			for sd in [-1.0, 1.0]:
				var b = g.fire(e.x + sd * 52.0, e.y - 20.0, PI / 2.0 - sd * (0.15 + 0.2 * (c % 8)), 62.0, false, 0)
				if b != null: b.life = 14.0
	if _due("rd", 2.2, 2.4):
		var a: float = clampf(g.aim(e.x, e.y + 78.0), PI / 2.0 - 0.7, PI / 2.0 + 0.7)      # it leans to where you were, and winds
		for k in 14: st.later(k * 0.16, func(): if not e.dying: _bead(e, 0.0, a + 0.16 * sin(k * 0.5)))

# 2: one string wound twice round her, its loose end toward you, and six ships circling inside it
func _spiral(e) -> void:
	if _hanging(bs.get("sp")) <= 5 and _due("spt", 4.0, 0.3):
		if bs.get("sp") != null: _loose(bs.sp)
		var place := []
		var th := 0.0
		for i in 18:
			var r: float = 84.0 + 88.0 * th / TAU
			place.append(Vector2(r, th))
			th += GAP / r
		var dir := 1.0 if int(bs.get("sp#", 0)) % 2 == 0 else -1.0
		bs["sp#"] = int(bs.get("sp#", 0)) + 1
		var a0 := PI / 2.0 - th                 # it starts with the loose end hanging straight below her
		var cx := 180.0
		bs["sp"] = _string(18, func(i: int, t: float) -> Vector2:
			var u := clampf(t / 2.6, 0.0, 1.0)
			var q: Vector2 = place[i]
			var r: float = lerpf(50.0, q.x, 1.0 - (1.0 - u) * (1.0 - u))
			var a: float = PI / 2.0 + dir * (q.y + a0 - PI / 2.0 + t * 0.15)
			return Vector2(cx + (e.x - cx) * 0.5 + cos(a) * r, e.y + 22.0 + sin(a) * r), 0.5)
		for i in 6:
			st.flier(func(s: float) -> Vector2:
				var a: float = -PI / 2.0 + dir * s * 0.95      # in from the top in single file, then round and round
				var r: float = lerpf(300.0, 128.0, minf(1.0, s / 1.5))
				return Vector2(cx + cos(a) * r, e.y + 22.0 + sin(a) * r), 11.0, 0.4 + i * 1.1, 2.4, _seeds, 8.0)
	if _due("rd", 2.4, 2.6):
		var way := _lean(e.x, e.y + 78.0)
		for sd in [-1.0, 1.0]:
			for k in 12: st.later(k * 0.16, func(): if not e.dying: _bead(e, sd * 40.0, way + sd * (0.30 - 0.05 * k)))
	if _due("sd", 1.5, 1.0):
		for k in 5: g.fire(e.x + (k - 2) * 58.0, e.y + 66.0 - 9.0 * absf(k - 2), PI / 2.0, 60.0, false, 0)

# 3: the tide: string over string from one side of the sky to the other, breathing, touching here and there and letting go again.
# Two arcs of red cross in front of it
func _tide(e) -> void:
	# the first four slide down together and the whole sky is hung in three seconds; after that one more every time the tide has moved a row
	var n := 0
	if not bs.has("row#"): n = 4
	elif live.filter(func(q): return q.p.y < 430.0).size() < 38 and _due("row", 2.75, 3.4): n = 1      # there is always one at her feet for the fire to climb
	for j in n:
		var c: int = int(bs.get("row#", 0))
		bs["row#"] = c + 1
		var drop: float = (3 - j) * 94.0 if n == 4 else 0.0
		var born := bT
		bs["r%d" % c] = _string(9, func(i: int, t: float) -> Vector2:
			var x := -52.0 + i * GAP
			return Vector2(x + 8.0 * sin(t * 0.9 + i * 0.3), -46.0 + drop * smoothstep(0.0, 3.0, t) + DRIFT * t + (24.0 if c % 2 == 0 else -24.0) * sin(i * 0.8 + (born + t) * 0.55) * minf(1.0, t * 0.5) + 4.0 * sin(t * 1.4)))
	if _due("rd", 2.6, 2.4):
		var way := _lean(e.x, e.y + 78.0)      # they cross in front of you, wherever you are
		for sd in [-1.0, 1.0]:
			for k in 22:
				st.later(k * 0.13, func(): if not e.dying: _bead(e, sd * 30.0, way + sd * (0.75 - k * 0.07)))
	if _due("sd", 1.4, 1.0):
		for k in 4: g.fire(e.x + (k - 1.5) * 70.0, e.y + 60.0, PI / 2.0, 60.0, false, 0)

# she goes up with everything that still hangs
func _boss_fall(e, dt: float) -> void:
	var was: float = e.d.fall
	e.d.fall += dt
	e.d.burn = 1.4
	e.y += 10.0 * dt
	if was == 0.0:
		var hv: Dictionary = g._hv if g._hv != null else g._hv_new(0)
		hv["jumps"] = 99
		hv["seeds"] = 0
		for q in live.duplicate():
			if q.st == 1: _take(q, 0, hv, Vector2(q.b.x - e.x, q.b.y - e.y).length() / 420.0)
	for k in [0.05, 0.5, 0.9, 1.25]:
		if was < k and e.d.fall >= k: g.explode(e.x + 60.0 * sin(k * 9.0), e.y + 36.0 * cos(k * 13.0), 1.6)
	if e.d.fall >= 1.7:
		e.gone = true
		boss_e = null
		if g.mode == "bot": print("KAGURA down at %.1f burnt %d longest fire %d" % [bT, int(e.d.get("burnt", 0)), longest])
		finish(e.x, e.y, bT)
