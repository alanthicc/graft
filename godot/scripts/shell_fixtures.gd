extends RefCounted
# Split Shell encounter fixtures: the cases Muse's tools/agent/split_shell_spec.json leaves to a real run (#17, C1/M1).
# The real stage.shell fights through sim(). Run from game.gd _run_fixtures. With --shelldump=PATH the pairs' bullets are
# also written out, for tools/agent/shell_corridor.py.

static func _shots_new(g, seen: Dictionary) -> Array:
	var out := []
	for b in g.shots:
		if not seen.has(b.get_instance_id()):
			seen[b.get_instance_id()] = b
			out.append(b)
	return out

static func _part(g, sd: String):
	for f in g.foes: if f.d.get("side", "") == sd and not f.dead and not f.gone: return f
	return null

# the ship's own guns must not end the fight being measured
static func _tough(g) -> void:
	for f in g.foes: f.invuln = true

static func _hit(g, f, d: float) -> void:
	f.invuln = false
	g.damage(f, d)
	if not f.dead: f.invuln = true

static func _clean(g) -> void:
	g._reset()
	g.stage.reset()
	g.mode = "play"
	g.autoplay = false
	g.pos = Vector2(180, 540)

static func run(g, check: Callable) -> void:
	var real_mode: String = g.mode
	var god0: bool = g.god
	g.god = true
	# --- the cycle, the spray and the ring
	_clean(g)
	var e = g.stage.shell(180.0, {"ty": 125.0})
	_tough(g)
	var seen := {}
	var rings := {}
	var sprays := []
	var frac := false
	var gmax := 0.0
	var shut_ok := true
	while e.t < 6.99:
		g.shots.clear()
		g.sim(g.STEP)
		var gap: float = _part(g, "R").x - e.x - 44.0
		if absf(gap - round(gap)) > 0.001: frac = true
		gmax = maxf(gmax, gap)
		if e.d.arrived and e.tt > 0.3 and fmod(e.tt - 0.3, 2.6) > 2.05 and gap > 0.0: shut_ok = false
		var n := 0
		for b in g.shots:
			if b.red: continue
			if b.look == 0: n += 1
			elif b.look == 1: sprays.append(e.tt)
		if n > 0: rings[snappedf(e.tt, 0.01)] = n
	check.call("shell: halves slide whole pixels, 18 at most, and shut every cycle", not frac and is_equal_approx(gmax, 18.0) and shut_ok)
	var in_win := sprays.all(func(q): return fmod(q - 0.6 + 0.02, 2.6) < 1.36)
	check.call("shell: spray only in its open window (%d shots)" % sprays.size(), sprays.size() >= 20 and in_win)
	check.call("shell: one ring of 8 a cycle (%s)" % str(rings), rings.size() == 2 and rings.values().all(func(q): return q == 8))
	# --- it leaves, and a new one is whole
	while not e.gone and e.t < 12.0: g.sim(g.STEP)
	g.sim(g.STEP)
	check.call("shell: leaves after 7 s and takes its halves with it (%.1f s)" % e.t, e.gone and e.t < 9.0 and _part(g, "L") == null and _part(g, "R") == null)
	# --- damage: plates counted off one side only, then the half goes
	_clean(g)
	e = g.stage.shell(180.0, {"ty": 125.0})
	_tough(g)
	while e.t < 2.0: g.sim(g.STEP)
	var h = _part(g, "L")
	var order := true
	for i in 19:
		_hit(g, h, 1.0)
		g.sim(g.STEP)
		var due := 15.0 * (i + 1) / 20.0            # a share that lands exactly on a plate may round either way
		if e.d.pl.L < mini(14, int(floor(due - 0.001))) or e.d.pl.L > mini(14, int(floor(due + 0.001))): order = false
	check.call("shell: a hurt half loses one plate a fifteenth, never the last (%d)" % e.d.pl.L, order and e.d.pl.L == 14 and e.d.pl.R == 0 and not e.d.brk.L)
	_hit(g, h, 5.0)
	g.sim(g.STEP)
	check.call("shell: the half goes whole and the hull lives", e.d.brk.L and not e.d.brk.R and e.d.pl.L == 15 and not e.dead and _part(g, "L") == null and _part(g, "R") != null)
	var left_red := 0
	var right_red := 0
	var orb := 0
	while e.t < 6.99:
		g.shots.clear()
		g.sim(g.STEP)
		for b in g.shots:
			if b.red:
				if b.x < e.x: left_red += 1
				else: right_red += 1
			elif b.look == 1 and b.y < e.y - 1.0: orb += 1
	check.call("shell: a lost half stops its darts, the other keeps firing (%d / %d)" % [left_red, right_red], left_red == 0 and right_red > 0)
	check.call("shell: the bared orbs answer in aimed pairs (%d)" % orb, orb >= 8 and orb % 4 == 0)
	# --- the hull dies: nothing is left firing
	_clean(g)
	e = g.stage.shell(180.0, {"ty": 125.0})
	_tough(g)
	while e.t < 2.0: g.sim(g.STEP)
	_hit(g, e, 999.0)
	g.sim(g.STEP)
	g.sim(g.STEP)
	g.shots.clear()
	for i in 360: g.sim(g.STEP)
	check.call("shell: hull death takes the halves and every gun", _part(g, "L") == null and _part(g, "R") == null and g.shots.is_empty())
	# --- retry: a reset leaves nothing behind and the next one is whole
	g.stage.shell(180.0, {})
	for i in 200: g.sim(g.STEP)
	_clean(g)
	e = g.stage.shell(180.0, {})
	_tough(g)
	g.sim(g.STEP)
	check.call("shell: whole again after a retry", g.foes.size() == 3 and e.d.pl.L == 0 and e.d.pl.R == 0 and not e.d.brk.L and e.d.ring == -1)
	# --- parked under the pairs, mortal, starting bare
	g.god = false
	var dump := ""
	for a in OS.get_cmdline_user_args(): if a.begins_with("--shelldump="): dump = a.substr(12)
	var rec := {}
	g.god = dump != ""                      # the dump wants the whole pattern, and a death would clear it
	for pr in [["pair 49.4", [90.0, {}], [270.0, {"ty": 150, "phase": 1.3}]], ["pair 80.4", [80.0, {"ty": 120}], [280.0, {"ty": 145, "phase": 1.3}]]]:
		for sx in [40.0, 180.0, 320.0]:
			_clean(g)
			g.stage.shell(pr[1][0], pr[1][1])
			g.stage.shell(pr[2][0], pr[2][1])
			_tough(g)
			var rows := []
			for i in int(10.0 / g.STEP):
				g.pos = Vector2(sx, 540)
				g.sim(g.STEP)
				if i % 6 == 0:
					var r := []
					for b in g.shots: r.append([snappedf(b.x, 0.1), snappedf(b.y, 0.1), snappedf(b.r, 0.1), 1 if b.red else 0])
					rows.append(r)
			rec["%s x%d" % [pr[0], sx]] = rows
			print("SHELL CAMP %s x=%d deaths=%d grafts=%d plates=%d" % [pr[0], sx, g.stats.deaths, g.stats.grafts, g.plate_count()])
			if dump == "": check.call("shell: %s, parked at %d is not a free ride" % [pr[0], sx], g.stats.deaths > 0)
	if dump != "": FileAccess.open(dump, FileAccess.WRITE).store_string(JSON.stringify({"dt": 6.0 * g.STEP, "runs": rec}))
	g.god = god0
	g.mode = real_mode
	g._reset()
