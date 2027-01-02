extends RefCounted
# Screening for the Encounter Composer (docs/lab/composer-screening.md): one test pilot flies one encounter in the real game and this writes
# down what happened, as one JSON line. Measured facts only; tools/agent/screen.py turns them into warnings and an order.
# Started by lab.gd with --lab-screen --pilot --who=novice|beginner|careful|pat|expert.
const NEAR := 110.0                      # a bullet this close and coming asks something of the player
const EVERY := 12                        # steps between samples: ten a second
var g
var lab

func _init(game, runner) -> void:
	g = game
	lab = runner

func up(f) -> bool: return not (f.dead or f.gone) and f.y > -10.0 and f.y < 560.0 and f.x > g.cam_x() - 10.0 and f.x < g.cam_x() + 370.0

# how wide the widest hole is on the player's row, in pixels
func hole() -> float:
	var xs := [0.0, 360.0]
	for b in g.shots:
		if absf(b.y - g.pos.y) < 14.0:
			var x: float = b.x - g.cam_x()
			if x > 0.0 and x < 360.0: xs.append(x)
	xs.sort()
	var w := 0.0
	for i in range(1, xs.size()): w = maxf(w, xs[i] - xs[i - 1])
	return w

func run() -> Dictionary:
	var still := OS.get_cmdline_user_args().has("--lab-still")
	g.lives = 999                         # it dies and comes back, and every death is counted
	var out := {"id": lab.name, "secs": lab.duration / 120.0, "who": g.pilot.who if g.pilot != null else "", "seed": g.run_seed,
		"deaths": [], "throws": [], "line": [], "first_shot": -1.0, "first_graft": -1.0, "point_blank": 0, "stacked": 0, "tight": 0, "close": 0}
	var seen := {}
	var born := {}      # pairs of ships on one spot, since when
	var peak := 0
	var pink := 0
	var blue := 0
	var was := {"deaths": 0, "releases": 0, "grafts": 0}
	var close_t := -9.0
	var t0 := Time.get_ticks_usec()
	for i in lab.duration:
		var now: float = i / 120.0
		if still: g.in_move = Vector2.ZERO      # --lab-still: a ship that only sits there, to see that the fight can kill at all
		else: g._bot_input()
		g.sim(g.STEP)
		peak = maxi(peak, g.shots.size())
		if g.stats.deaths > was.deaths: out.deaths.append(snappedf(now, 0.1))
		if g.stats.releases > was.releases: out.throws.append(snappedf(now, 0.1))
		if g.stats.grafts > 0 and out.first_graft < 0.0: out.first_graft = snappedf(now, 0.1)
		was = {"deaths": g.stats.deaths, "releases": g.stats.releases, "grafts": g.stats.grafts}
		# every shot and every ship, once, as it appears
		for b in g.shots:
			if b.age > 0.02: continue
			var id: int = b.get_instance_id()
			if seen.has(id) and now - seen[id] < 0.1: continue
			seen[id] = now
			if out.first_shot < 0.0: out.first_shot = snappedf(now, 0.1)
			if b.red: blue += 1
			else: pink += 1
			if g.alive and Vector2(b.x, b.y).distance_to(g.pos) < 60.0: out.point_blank += 1
		if g.alive and now - close_t > 0.5:      # lived through by less than 4 px
			for b in g.shots:
				var gap: float = Vector2(b.x, b.y).distance_to(g.pos) - (b.r * 0.55 + 1.6)
				if gap < 4.0 and gap > 0.0:
					close_t = now
					out.close += 1
					break
		if i % EVERY != 0: continue
		var here := []      # two ships that share one spot for 0.3 s or longer look like one ship
		for id in lab.actors:
			var f = lab.actors[id].foe
			if not f.dead and not f.gone and f.y > 0.0 and f.x > g.cam_x() and f.x < g.cam_x() + 360.0: here.append([id, Vector2(f.x, f.y)])
		for a in here.size():
			for b in range(a + 1, here.size()):
				var pair: String = str(here[a][0]) + "|" + str(here[b][0])
				if here[a][1].distance_to(here[b][1]) >= 16.0: born.erase(pair)
				elif not born.has(pair): born[pair] = now
				elif born[pair] > 0.0 and now - born[pair] >= 0.3:
					out.stacked += 1
					born[pair] = -1.0      # counted once
		var near := 0
		for b in g.shots:
			var d := Vector2(g.pos.x - b.x, g.pos.y - b.y)
			if d.length() < NEAR and d.dot(Vector2(b.vx, b.vy)) > 0.0: near += 1
		var foes := 0
		for f in g.foes: if up(f): foes += 1
		var h := hole()
		if h < 26.0: out.tight += 1
		out.line.append([snappedf(now, 0.1), g.shots.size(), near, foes, g.plate_count(), int(h), 1 if g.alive else 0])
	out.merge({"peak": peak, "pink": pink, "blue": blue, "died_to": g.pilot.log_n.deaths if g.pilot != null else [], "panic": g.pilot.log_n.panic if g.pilot != null else 0, "grafts": g.stats.grafts, "kills": g.stats.kills, "score": g.score,
		"actors": lab.actors.size(), "lost_bursts": lab.lost_bursts, "refused": g.cap_shots,
		"us_step": (Time.get_ticks_usec() - t0) / lab.duration})
	return out
