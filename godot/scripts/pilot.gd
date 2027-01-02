extends RefCounted
# The human-like pilot (Pat, Dec 21 10:04 PM: "build a bot or tool that plays like a person"). --pilot[=skill 0..1] flies
# any bot or --autoplay/--framedir run with it; without the flag the old check bot flies, so gcheck does not move.
# It sees the screen REACT seconds late and carries what it saw forward in straight lines (a curling shot fools it, as it
# fools us), decides 15 times a second, holds real keys (8 ways, Focus, release), and misjudges by a pixel or two.
# What it wants: fill the shell on pink, hold the plates until there is a crowd, throw, and dump them to save its life.
var g
var skill := 0.75
var rng := RandomNumberGenerator.new() # its own dice: the stage's stream is not touched
var seen: Array = []                   # snapshots of the enemy fire: [time, PackedFloat32Array x,y,vx,vy,kill radius,red]
var next_t := 0.0
var goal := Vector2(180, 520)
var goal_t := 0.0
var wall := false
var goal_w := 0.012                    # pull of the goal, per pixel
var mv := Vector2.ZERO
var foc := false
var rel_t := 0.0                       # the release key is down this much longer
var was_alive := true
var rel_wait := 0.0                    # no second throw before this time
# how it spends plates, to test scoring rules: --style=tiny (any 6, at once), greedy (holds for a near-full shell), dare (holds full to the
# dare's top or 12 s), else as a person
var style := ""
# --who: a kind of player. [skill, how much a graft tempts it, plates it wants before a throw, enemies it wants in front of it,
# how much danger makes it throw to live (lower = sooner)]. pat plays by Pat's own words (Dec 22 6:53 PM): when he cannot dodge it,
# when there is a crowd, and for the growing sound
const WHO := {"novice": [0.0, 0.25, 6, 3, 130.0], "beginner": [0.35, 0.25, 6, 4, 150.0], "careful": [0.70, 0.35, 12, 5, 200.0], "pat": [0.75, 0.60, 14, 6, 280.0], "expert": [0.95, 0.85, 26, 5, 420.0],
	# one pair of hands, four ways to play (encounter screening): shoots and takes no notice of pink; rides pink and throws only a near-full
	# shell; stays out of everything and never throws by choice; goes for the small ships and side parts first
	"shooter": [0.75, 0.05, 18, 3, 280.0], "greedy": [0.75, 0.95, 33, 1, 420.0], "dodger": [0.75, 0.0, 99, 99, 200.0], "hunter": [0.75, 0.35, 10, 2, 280.0]}
var who := ""
var diary = null
var reader := false                    # --reader: with Overgrowth ready, waits for a full screen (250 bullets) before letting go
var dare_t := -1.0                     # --style=dare: when the shell was first full since the last throw
var hold_at := 0                       # --hold=N: throws at N plates, no matter what (is the bet real? compare the Ns)
var log_n := {"steps": 0, "plates": 0.0, "p6": 0, "p18": 0, "panic": 0, "throws": [], "deaths": []}
const DIRS := [Vector2(0, 0), Vector2(1, 0), Vector2(-1, 0), Vector2(0, 1), Vector2(0, -1), Vector2(0.7071, 0.7071), Vector2(-0.7071, 0.7071), Vector2(0.7071, -0.7071), Vector2(-0.7071, -0.7071)]
const T1 := 0.2
const T2 := 0.45

func _init(game, sk: float = 0.75) -> void:
	g = game
	skill = clampf(sk, 0.0, 1.0)
	var args := OS.get_cmdline_user_args()
	for a in args:
		if a.begins_with("--style="): style = a.substr(8)
		elif a.begins_with("--who="): who = a.substr(6)
		elif a == "--reader": reader = true
		elif a.begins_with("--hold="): hold_at = int(a.substr(7))
	if WHO.has(who): skill = WHO[who][0]
	wall = args.has("--wall")
	if args.has("--diary"): diary = preload("res://scripts/playtest.gd").new(g, who)

func drive(dt: float) -> void:
	if diary != null: diary.tick()
	if log_n.steps == 0: rng.seed = g.run_seed * 31 + 7
	var n: int = g.plate_count()
	log_n.steps += 1
	log_n.plates += n
	if n >= 6: log_n.p6 += 1
	if n >= 18: log_n.p18 += 1
	if was_alive and not g.alive:
		dare_t = -1.0
		var near := 1e9
		var what := "?"
		for b in g.shots:
			var d: float = Vector2(b.x, b.y).distance_to(g.pos)
			if d < near:
				near = d
				what = "%s look%d v%d" % ["red" if b.red else "pink", b.look, int(Vector2(b.vx, b.vy).length())]
		log_n.deaths.append("%.1f %s @%d,%d focus=%s" % [g.t, what if near < 9.0 else "hull/beam", g.pos.x, g.pos.y, g.focus])
	was_alive = g.alive
	if g.t >= next_t:
		next_t = g.t + 1.0 / 15.0
		_look()
		if g.alive: _decide(n)
	if rel_t > 0.0: rel_t -= dt
	g.in_move = mv
	g.in_focus = foc
	g.in_release = rel_t > 0.0

func _look() -> void:
	var a := PackedFloat32Array()
	var sk: float = g.shot_speed()   # it sees them slow down
	for b in g.shots:
		if b.x < -40.0 or b.x > g.W + 40.0: continue
		a.append_array([b.x, b.y, b.vx * sk, b.vy * sk, b.r * 0.55 + 1.6, 1.0 if b.red else 0.0])
	seen.append([g.t, a])
	var react := lerpf(0.28, 0.14, skill) if who != "novice" else 0.5      # novice: first time at a bullet hell, sees late, presses late (encounter screening)
	while seen.size() > 1 and g.t - seen[1][0] >= react: seen.pop_front()

func _decide(n: int) -> void:
	var p: Vector2 = g.pos
	var S: PackedFloat32Array = seen[0][1]
	var lag: float = g.t - seen[0][0]
	# what is near enough to matter, moved up to now
	var near := PackedFloat32Array()
	var i := 0
	while i < S.size():
		var bx := S[i] + S[i + 2] * lag
		var by := S[i + 1] + S[i + 3] * lag
		var reach := 105.0 + maxf(absf(S[i + 2]), absf(S[i + 3])) * (T1 + T2)
		if absf(bx - p.x) < reach and absf(by - p.y) < reach:
			near.append_array([bx - p.x, by - p.y, S[i + 2], S[i + 3], S[i + 4], S[i + 5]])
		i += 6
	var crowd := _crowd()
	if g.t >= goal_t:
		goal_t = g.t + 0.2 + rng.randf() * 0.15
		_pick_goal(n, crowd, S, lag)
	# try each key for a moment, then a few ways to carry on
	var full := n >= 36
	var pay: float = (0.55 if not full else 0.3) if not WHO.has(who) else float(WHO[who][1]) * (1.0 if not full else 0.55)        # what one graft is worth
	var slack := lerpf(2.6, 2.0, skill)
	var best := 1e18
	var bd := Vector2.ZERO
	var bf := false
	for f in [false, true]:
		var sp: float = g.SPEED * (g.weapons.focus_k() if f else 1.0)
		for d1 in DIRS:
			var v1: Vector2 = d1 * sp
			var base := 0.0
			if d1 != mv: base += 0.22               # fingers do not dance for nothing
			if f != foc: base += 0.25
			var p1: Vector2 = v1 * T1
			for k in 4:
				var d2: Vector2 = d1 if k == 0 else (Vector2.ZERO if k == 1 else (Vector2(-d1.y, d1.x) if k == 2 else Vector2(d1.y, -d1.x)))
				if d1 == Vector2.ZERO and k > 0: break
				var v2: Vector2 = d2 * sp
				var c := base
				var e: Vector2 = p + p1 + v2 * T2
				if e.x < 8.0 or e.x > g.W - 8.0: c += 6.0
				if e.y > 622.0 or e.y < 130.0: c += 3.0
				c += Vector2(clampf(e.x, 8.0, g.W - 8.0), clampf(e.y, 130.0, 622.0)).distance_to(goal) * goal_w
				var j := 0
				while j < near.size():
					# closest pass over both legs, exactly (straight lines against straight lines)
					var rx := near[j]
					var ry := near[j + 1]
					var ux := near[j + 2] - v1.x
					var uy := near[j + 3] - v1.y
					var uu := ux * ux + uy * uy
					var s := clampf(-(rx * ux + ry * uy) / uu, 0.0, T1) if uu > 0.01 else 0.0
					var qx := rx + ux * s
					var qy := ry + uy * s
					var m1 := qx * qx + qy * qy
					rx += ux * T1
					ry += uy * T1
					ux = near[j + 2] - v2.x
					uy = near[j + 3] - v2.y
					uu = ux * ux + uy * uy
					s = clampf(-(rx * ux + ry * uy) / uu, 0.0, T2) if uu > 0.01 else 0.0
					qx = rx + ux * s
					qy = ry + uy * s
					var m2 := qx * qx + qy * qy
					var kr := near[j + 4]
					var red := near[j + 5] > 0.5
					var safe := kr + slack + (0.0 if f else 1.6)
					var sf2 := safe * safe
					if m1 < sf2: c += 900.0 if m1 < (kr + 0.8) * (kr + 0.8) else 120.0
					if m2 < sf2: c += 300.0 if m2 < (kr + 0.8) * (kr + 0.8) else 45.0
					var m := minf(m1, m2)
					if red:
						if n > 0 and m < 1100.0: c += 0.8          # reds chew the shell
					elif m >= sf2 and m < 289.0: c -= pay * (1.0 if m2 < 289.0 and m1 >= 289.0 else 1.25)
					j += 6
					if c > best: break
				if c >= best: continue
				c += _solid(p + p1, T1) + _solid(e, T1 + T2)
				# a sweeping beam is met between two looks as well as at them (Dec 22: most of the Admiral's kills were this)
				if not g.lasers.is_empty(): c += _beam(p + v1 * 0.08, 0.08) + _beam(p + v1 * 0.14, 0.14) + _beam(p + p1 + v2 * T2 * 0.33, T1 + T2 * 0.33) + _beam(p + p1 + v2 * T2 * 0.66, T1 + T2 * 0.66)
				if c < best:
					best = c
					bd = d1
					bf = f
	if rng.randf() < (lerpf(0.10, 0.02, skill) if who != "novice" else 0.5): return    # a beat late now and then
	mv = bd
	foc = bf
	_throw(n, crowd, best)

func _beam(q: Vector2, ahead: float) -> float:
	var c := 0.0
	for h in g.lasers:
		if h.src.dead or h.src.gone or h.t + ahead < h.warn - 0.1 or h.t + ahead > h.warn + h.burn: continue
		var a0: float = h.a
		h.a = a0 + h.av * (maxf(0.0, h.t + ahead - h.warn) - maxf(0.0, h.t - h.warn))
		var e: PackedVector2Array = g.beam_ends(h)
		h.a = a0
		if q.distance_to(g.seg_near(q, e[0], e[1])) < h.w * 0.65 + 5.1: c += 700.0
	return c

# beams and hulls at a point, this long from now
func _solid(q: Vector2, ahead: float) -> float:
	var c := 0.0
	for h in g.lasers:
		if h.src.dead or h.src.gone or h.t + ahead > h.warn + h.burn: continue
		var a0: float = h.a
		h.a = a0 + h.av * (maxf(0.0, h.t + ahead - h.warn) - maxf(0.0, h.t - h.warn))
		var e: PackedVector2Array = g.beam_ends(h)
		h.a = a0
		var d: float = q.distance_to(g.seg_near(q, e[0], e[1]))
		var kr: float = h.w * 0.65 + 1.6
		if h.t + ahead > h.warn - 0.1:
			if d < kr + 3.5: c += 700.0
			elif not h.red and d < h.w + 9.0: c -= 1.2           # ride the edge
		elif d < kr + 3.5: c += 6.0
	for f in g.foes:
		if not f.dead and f.touch and f.y > -20.0 and absf(f.x - q.x) < 150.0 and absf(f.y - q.y) < 150.0 and g.hits(f, q.x, q.y, 11.0): c += 500.0
	return c

func _crowd() -> int:
	var c := 0
	for f in g.foes:
		if not (f.dead or f.gone or f.invuln or f.dying) and f.y > 10.0 and f.y < 500.0 and f.x > 0.0 and f.x < g.W: c += 1
	return c

func _pick_goal(n: int, _crowd_n: int, S: PackedFloat32Array, lag: float) -> void:
	var p: Vector2 = g.pos
	var tgt = null
	for f in g.foes:
		if f.dead or f.dying or f.invuln or f.y < 0.0 or f.y > 470.0 or f.x < 5.0 or f.x > g.W - 5.0: continue
		if tgt == null or f.y - absf(f.x - p.x) * 0.5 > tgt.y - absf(tgt.x - p.x) * 0.5: tgt = f
	if who == "hunter":      # the weakest thing in reach, not the nearest
		for f in g.foes:
			if f.dead or f.dying or f.invuln or f.y < 0.0 or f.y > 470.0 or f.x < 5.0 or f.x > g.W - 5.0: continue
			if tgt == null or f.hp + absf(f.x - p.x) * 0.2 < tgt.hp + absf(tgt.x - p.x) * 0.2: tgt = f
	elif who == "dodger": tgt = null
	goal = Vector2(180.0, 520.0)
	goal_w = 0.012
	if tgt != null: goal = Vector2(clampf(tgt.x, 16.0, g.W - 16.0), clampf(tgt.y + 230.0, 380.0, 560.0))
	# hungry: go where the most pink is about to be
	if n < 36 and who != "shooter" and who != "dodger":
		var pts := PackedVector2Array()
		var i := 0
		while i < S.size() and pts.size() < 70:
			if S[i + 5] < 0.5:
				var q := Vector2(S[i] + S[i + 2] * (lag + 0.55), S[i + 1] + S[i + 3] * (lag + 0.55))
				if q.x > 6.0 and q.x < g.W - 6.0 and q.y > 250.0 and q.y < 630.0: pts.append(q)
			i += 6
		var bs := 1.2
		var pick := Vector2.INF
		for k in mini(12, pts.size()):
			var q := pts[rng.randi() % pts.size()]
			var s := 0.0
			for r in pts:
				if q.distance_squared_to(r) < 1500.0: s += 1.0
			s = minf(s, 6.0) - q.distance_to(p) / 60.0 - (absf(q.x - tgt.x) / 120.0 if tgt != null else 0.0)
			if s > bs:
				bs = s
				pick = q
		if pick != Vector2.INF:
			goal = pick
			goal_w = 0.02
	# --style=park (test, an exploit try): full, it holds like dare but goes where slow bullets sit thickest (Ebb's standing tide), aims at nothing
	if style == "park" and n >= 36:
		var sl := PackedVector2Array()
		var j := 0
		while j < S.size():
			if S[j + 2] * S[j + 2] + S[j + 3] * S[j + 3] < 3600.0 and S[j + 1] > 150.0 and S[j + 1] < 630.0: sl.append(Vector2(S[j], S[j + 1]))
			j += 6
		var bp := Vector2.INF
		var bsc := 2.0
		for q in sl:
			var sc := 0.0
			for r in sl: if q.distance_squared_to(r) < 6400.0: sc += 1.0
			sc -= q.distance_to(p) / 200.0
			if sc > bsc: bsc = sc; bp = q
		if bp != Vector2.INF:
			goal = bp + Vector2(0.0, 30.0)
			goal_w = 0.03
			return
	# cores on the way
	var md := 95.0
	for m in g.cores:
		var q := Vector2(m.x, m.y)
		var d := p.distance_to(q)
		if m.y > 210.0 and m.y < 620.0 and d < md:
			md = d
			goal = q
			goal_w = 0.018
	var hint: Vector2 = g.show.lead(p) if g.show != null else Vector2.INF
	if hint != Vector2.INF:
		goal = hint + Vector2(rng.randfn(0.0, 1.5), rng.randfn(0.0, 4.0))
		goal_w = 0.06
		goal_t = g.t + 0.08
		return
	goal += Vector2(rng.randfn(0.0, 5.0), rng.randfn(0.0, 5.0))

func _throw(n: int, crowd: int, danger: float) -> void:
	if rel_t > 0.0 or g.t < rel_wait or n == 0: return
	if danger > (280.0 if not WHO.has(who) else float(WHO[who][4])) and rng.randf() < 0.45 + 0.5 * skill:
		rel_t = 0.05                                            # boxed in: a tap to live
		rel_wait = g.t + 0.7
		log_n.panic += 1
		log_n.throws.append("p%d" % n)
		return
	if g.show != null:                                          # the showpiece is built round two throws
		if g.show.throw_now():
			rel_t = g.HOLD_ALL + 0.1
			rel_wait = g.t + 2.0
			log_n.throws.append("S%d/%d" % [n, crowd])
		return
	var boss_up: bool = g.boss != null and not g.boss.dead and not g.boss.dying and not g.boss.invuln
	if hold_at > 0:
		var near_pink := 0
		if wall:      # waits for a wall of pink to close in before it throws
			for b in g.shots:
				if not b.red and Vector2(b.x, b.y).distance_to(g.pos) < 70.0: near_pink += 1
		if n >= hold_at and (not wall or near_pink * 2 >= n):
			rel_t = g.HOLD_ALL + 0.08
			rel_wait = g.t + 1.0
			log_n.throws.append("%d/%d" % [n, crowd])
		return
	if reader and n == 36:
		if g.full_t < g.OVERGROW_HOLD + 0.3 or not (g.shots.size() >= 250 or (g.full_t > 14.0 and g.shots.size() > 100)): return
		rel_t = g.HOLD_ALL + 0.08
		rel_wait = g.t + 1.0
		log_n.throws.append("%d/%d" % [n, crowd])
		return
	if WHO.has(who):
		var w: Array = WHO[who]
		# a person holds on while the pink keeps coming, and lets go when the ride dries up or the shell is full
		var riding: bool = g.streak >= 4 and n < 36 and w[1] >= 0.5
		if who == "dodger": return
		if (n >= w[2] and crowd >= w[3] and not riding) or (n == 36 and (boss_up or crowd >= 2)) or (boss_up and n >= int(w[2]) + 6 and not riding):
			rel_t = g.HOLD_ALL + 0.08
			rel_wait = g.t + 1.0
			log_n.throws.append("%d/%d" % [n, crowd])
		return
	if style == "dare" or style == "park":      # test (economy swarm): fills, holds at the top, and lets go at the dare's top or 14 s after it was first full
		if n == 36 and dare_t < 0.0: dare_t = g.t
		if n < 30 or dare_t < 0.0 or not (g.dare >= g.FV.dare_max - 0.01 or g.t - dare_t >= 14.0): return
		dare_t = -1.0
		rel_t = g.HOLD_ALL + 0.08
		rel_wait = g.t + 1.0
		log_n.throws.append("%d/%d" % [n, crowd])
		return
	if style == "tiny" and n >= 6:
		rel_t = 0.05
		rel_wait = g.t + 0.4
		log_n.throws.append("%d/%d" % [n, crowd])
		return
	if style == "greedy" and not ((n >= 30 and crowd >= 3) or (n == 36 and (boss_up or g.heat > 0.95))): return
	if (n >= 18 and crowd >= 4) or (n >= 30 and crowd >= 2) or (boss_up and n >= 24) or (n >= 8 and crowd >= 7) or style == "greedy":
		rel_t = g.HOLD_ALL + 0.08
		rel_wait = g.t + 1.2
		log_n.throws.append("%d/%d" % [n, crowd])

func report() -> String:
	var s: float = maxf(1.0, log_n.steps)
	if diary != null: print(diary.report())
	return "HIGH ORBIT PILOT skill=%.2f plates mean=%.1f time>=6 %d%% >=18 %d%% panics=%d best_chain=%d throws(plates/crowd)=%s deaths=%s" % [skill, log_n.plates / s, 100.0 * log_n.p6 / s, 100.0 * log_n.p18 / s, log_n.panic, int(g.stats.get("clear_best", 0)), " ".join(log_n.throws), str(log_n.deaths)]
